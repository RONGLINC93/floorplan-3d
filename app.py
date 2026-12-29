# 户型装修方案 · 本地服务器（纯 Python 标准库，无第三方依赖）
# 功能：托管网页界面（index.html + libs/）；方案存取 API（JSON，原子写入防损坏）
# 启动：python app.py [--port 8765] [--data-dir data]
#       端口可用 FLOORPLAN_PORT 指定；未显式指定且默认端口被占用时自动顺延
#       飞牛 fnOS 原生应用由 cmd/main 传入 --port 与 --data-dir（应用数据目录）
"""Floor-plan app: stdlib-only server hosting the web UI and plan storage API."""
import argparse, errno, gzip, hashlib, hmac, html, io, json, os, platform, re, secrets, shutil, socket, subprocess, sys, tarfile, tempfile, threading, time, urllib.request, webbrowser, zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, quote, unquote, urlsplit

BASE = Path(__file__).resolve().parent
# 网页目录：脚本同级有 index.html 就用同级（本地直接运行），否则用 www/ 子目录（fnOS 应用包）
WWW = BASE if (BASE / "index.html").exists() else BASE / "www"
LIBS = WWW / "libs"
DATA_DIR = BASE / "data"           # 应用数据根目录，可被 --data-dir 覆盖
PLANS_DIR = DATA_DIR / "plans"     # 方案 JSON、同名 PNG 缩略图与自动草稿
SETTINGS_DIR = DATA_DIR / "settings"  # 全局设置、登录凭据、更新状态与设备偏好
SETTINGS_STEM = "_settings"        # 全局应用设置
SETTINGS_NAME = SETTINGS_STEM + ".json"
AUTH_STEM = "_auth"                # 登录开关与凭据哈希，独立于 SETTINGS，避免前端设置读写到密码哈希
AUTH_NAME = AUTH_STEM + ".json"
UPDATE_STATUS_STEM = "_update_status"   # 更新检查状态
UPDATE_STATUS_NAME = UPDATE_STATUS_STEM + ".json"   # 更新状态持久化到数据目录（重启后仍显示上次检查 / 已下载路径）
CLIENTS_DIR = "clients"            # 位于 SETTINGS_DIR 下：按设备隔离的客户端偏好（上次语言 / 上次视图）
SYSTEM_STEMS = frozenset({SETTINGS_STEM, UPDATE_STATUS_STEM, AUTH_STEM})
LEGACY_SETTINGS_KEYS = ("autoTarget", "autoKeep", "mode", "lastLang")

CTYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
          ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
          ".json": "application/json; charset=utf-8", ".png": "image/png",
          ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon",
          ".wasm": "application/wasm", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8",
          ".md": "text/markdown; charset=utf-8"}


_WINDOWS_RESERVED = {"con", "prn", "aux", "nul"} | {f"com{i}" for i in range(1, 10)} | {f"lpt{i}" for i in range(1, 10)}


def plan_path(name: str) -> Path:
    """校验方案名（防路径穿越），返回对应的 JSON 文件路径。"""
    name = name.strip()
    # 拦 / \ ..、Windows 盘符冒号（PureWindowsPath 遇 'C:x' 会整体换盘符逃出数据目录）、
    # 控制字符与 Windows 保留设备名（con / nul / com1 …）
    if (not name or len(name) > 80 or "/" in name or "\\" in name or ":" in name
            or name in {".", ".."} or name in SYSTEM_STEMS or any(ord(c) < 32 for c in name)
            or name.split(".")[0].lower() in _WINDOWS_RESERVED):
        raise ValueError("方案名不合法")
    return PLANS_DIR / (name + ".json")


def client_id(handler) -> str:
    """由 IP + User-Agent 生成稳定的客户端标识：同一设备重开仍一致，且无需任何浏览器本地存储。"""
    ip = handler.client_address[0] if handler.client_address else "unknown"
    ua = handler.headers.get("User-Agent") or ""
    return hashlib.sha256((ip + "|" + ua).encode("utf-8")).hexdigest()[:12]


def client_prefs_path(cid: str) -> Path:
    return SETTINGS_DIR / CLIENTS_DIR / (cid + ".json")


_PLAN_LOCKS = {}                     # 方案写入锁：同名方案并发保存互斥（固定 .tmp 文件名下必须串行）
_PLAN_LOCKS_GUARD = threading.Lock()


def _plan_lock(path: Path) -> threading.Lock:
    with _PLAN_LOCKS_GUARD:
        lk = _PLAN_LOCKS.get(path)
        if lk is None:
            lk = _PLAN_LOCKS[path] = threading.Lock()
        return lk


# ---------------------------------------------------------------- 登录保护
# 凭据哈希独立存于 data/settings/_auth.json（不进 _settings.json，避免前端设置读写触碰密码哈希）；
# 会话 token 只存内存 + HttpOnly Cookie，重启服务后需重新登录。
AUTH_COOKIE = "fp_auth"
AUTH_TTL = 7 * 24 * 3600          # 会话有效期 7 天，请求时滑动续期
AUTH_PBKDF2_ROUNDS = 150000
AUTH_MAX_FAILS = 5
AUTH_LOCK_SECS = 60
_AUTH_LOCK = threading.Lock()
_AUTH_SESSIONS = {}               # token -> {"user": str, "exp": float}
_AUTH_FAILS = {}                  # client ip -> (fails, lock_until)


def _auth_path() -> Path:
    return SETTINGS_DIR / AUTH_NAME


def _read_auth() -> dict:
    try:
        d = json.loads(_auth_path().read_text(encoding="utf-8"))
        return d if isinstance(d, dict) else {}
    except (OSError, ValueError):
        return {}


def _write_auth(cfg: dict):
    SETTINGS_DIR.mkdir(parents=True, exist_ok=True)
    f = _auth_path()
    with _plan_lock(f):
        tmp = f.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding="utf-8")
        tmp.replace(f)


def _auth_enabled() -> bool:
    """登录保护已开启（含尚未设置密码的待初始化状态）。"""
    return _read_auth().get("enabled") is True


def _auth_setup_needed(cfg: dict = None) -> bool:
    """已开启登录保护但还没有密码哈希：需要跳转到设置密码页。"""
    c = cfg if cfg is not None else _read_auth()
    return c.get("enabled") is True and not c.get("hash")


def _auth_new_session(username: str) -> str:
    token = secrets.token_urlsafe(32)
    with _AUTH_LOCK:
        _AUTH_SESSIONS[token] = {"user": username, "exp": time.time() + AUTH_TTL}
    return token


def _hash_password(password: str, salt: str = None):
    salt = salt or secrets.token_hex(16)
    h = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"),
                            bytes.fromhex(salt), AUTH_PBKDF2_ROUNDS).hex()
    return salt, h


def _verify_password(password: str, cfg: dict) -> bool:
    try:
        _, h = _hash_password(password, cfg.get("salt", ""))
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(h, cfg.get("hash", ""))


def _cookie_value(handler, name: str) -> str:
    for part in (handler.headers.get("Cookie") or "").split(";"):
        k, _, v = part.strip().partition("=")
        if k == name:
            return v
    return ""


def _auth_cookie_header(token: str, max_age: int = None) -> str:
    age = "" if max_age is None else "; Max-Age=%d" % max_age
    return "%s=%s; Path=/; HttpOnly; SameSite=Lax%s" % (AUTH_COOKIE, token, age)


def _auth_session(handler) -> str:
    """返回当前登录用户名；未登录 / 过期返回空串。"""
    token = _cookie_value(handler, AUTH_COOKIE)
    if not token:
        return ""
    now = time.time()
    with _AUTH_LOCK:
        s = _AUTH_SESSIONS.get(token)
        if not s or s["exp"] <= now:
            _AUTH_SESSIONS.pop(token, None)
            return ""
        s["exp"] = now + AUTH_TTL
        return s["user"]


def _auth_clear_sessions():
    with _AUTH_LOCK:
        _AUTH_SESSIONS.clear()


def _auth_fail_lock(ip: str) -> int:
    with _AUTH_LOCK:
        _, until = _AUTH_FAILS.get(ip, (0, 0))
        if until and until <= time.time():
            _AUTH_FAILS.pop(ip, None)
            return 0
        return max(0, int(until - time.time()))


def _auth_fail_record(ip: str) -> int:
    """记录一次失败，返回剩余可尝试次数（0 表示已锁定）。"""
    now = time.time()
    with _AUTH_LOCK:
        fails, until = _AUTH_FAILS.get(ip, (0, 0))
        if until and until <= now:      # 只在锁定到期后清零，未锁定时要持续累计失败次数
            fails = 0
        fails += 1
        _AUTH_FAILS[ip] = (fails, now + AUTH_LOCK_SECS if fails >= AUTH_MAX_FAILS else 0)
        return max(0, AUTH_MAX_FAILS - fails)


def _auth_login_page() -> str:
    """未登录时返回的独立登录页：零外部依赖，不加载主应用与方案数据。"""
    return """<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>登录 · 户型装修设计</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;
background:#f6f2ec;color:#3a2f26;font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif}
.card{width:100%;max-width:360px;background:#fff;border:1px solid #e6ddd2;border-radius:14px;padding:28px 26px;box-shadow:0 16px 44px rgba(60,40,20,.10)}
.logo{width:44px;height:44px;border-radius:11px;background:#b5653a;color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700;margin-bottom:14px}
h1{margin:0 0 4px;font-size:20px}.sub{margin:0 0 20px;color:#85776a;font-size:13px}
label{display:block;margin:12px 0 5px;font-weight:600;font-size:13px}
input{width:100%;padding:10px 12px;border:1px solid #ddd2c5;border-radius:8px;font-size:14px;outline:none}
input:focus{border-color:#b5653a;box-shadow:0 0 0 3px rgba(181,101,58,.12)}
button{width:100%;margin-top:18px;padding:11px;border:0;border-radius:8px;background:#b5653a;color:#fff;font-size:15px;font-weight:600;cursor:pointer}
button:hover{background:#9f5530}button:disabled{opacity:.6;cursor:wait}
.err{min-height:20px;margin-top:10px;color:#c0392b;font-size:13px}
</style></head><body><div class="card"><div class="logo">⌂</div><h1 id="t">登录</h1><p class="sub" id="s">请输入账号密码以访问户型装修设计</p>
<form id="f"><label id="lu" for="u">用户名</label><input id="u" autocomplete="username" maxlength="32" required>
<label id="lp" for="p">密码</label><input id="p" type="password" autocomplete="current-password" required>
<div class="err" id="e"></div><button id="b" type="submit">登录</button></form></div><script>
const en=!/^zh/i.test(navigator.language||'zh');
if(en){document.documentElement.lang='en';document.title='Sign in · Floor Plan Designer';
document.getElementById('t').textContent='Sign in';document.getElementById('s').textContent='Enter your credentials to access Floor Plan Designer';
document.getElementById('lu').textContent='Username';document.getElementById('lp').textContent='Password';document.getElementById('b').textContent='Sign in';}
document.getElementById('u').focus();
document.getElementById('f').addEventListener('submit',async ev=>{ev.preventDefault();
const e=document.getElementById('e'),b=document.getElementById('b');e.textContent='';b.disabled=true;
try{const r=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},
body:JSON.stringify({username:document.getElementById('u').value.trim(),password:document.getElementById('p').value})});
const d=await r.json().catch(()=>({}));if(r.ok&&d.ok){location.href='/';return;}
e.textContent=d.detail||(en?'Sign in failed':'登录失败');}
catch(err){e.textContent=en?'Network error, please retry':'网络错误，请重试';}
b.disabled=false;});
</script></body></html>"""


def _auth_setup_page(default_user: str) -> str:
    """首次开启登录保护但尚未设置密码时返回的「设置密码」页。"""
    return """<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>设置密码 · 户型装修设计</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;
background:#f6f2ec;color:#3a2f26;font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif}
.card{width:100%;max-width:360px;background:#fff;border:1px solid #e6ddd2;border-radius:14px;padding:28px 26px;box-shadow:0 16px 44px rgba(60,40,20,.10)}
.logo{width:44px;height:44px;border-radius:11px;background:#b5653a;color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700;margin-bottom:14px}
h1{margin:0 0 4px;font-size:20px}.sub{margin:0 0 20px;color:#85776a;font-size:13px}
label{display:block;margin:12px 0 5px;font-weight:600;font-size:13px}
input{width:100%;padding:10px 12px;border:1px solid #ddd2c5;border-radius:8px;font-size:14px;outline:none}
input:focus{border-color:#b5653a;box-shadow:0 0 0 3px rgba(181,101,58,.12)}
button{width:100%;margin-top:18px;padding:11px;border:0;border-radius:8px;background:#b5653a;color:#fff;font-size:15px;font-weight:600;cursor:pointer}
button:hover{background:#9f5530}button:disabled{opacity:.6;cursor:wait}
.err{min-height:20px;margin-top:10px;color:#c0392b;font-size:13px}
</style></head><body><div class="card"><div class="logo">⌂</div><h1 id="t">设置登录密码</h1><p class="sub" id="s">已开启登录保护，请先设置管理员账号与密码（至少 6 位）</p>
<form id="f"><label id="lu" for="u">用户名</label><input id="u" autocomplete="username" maxlength="32" required value="__DEFAULT_USER__">
<label id="lp" for="p">新密码（至少 6 位）</label><input id="p" type="password" autocomplete="new-password" minlength="6" required>
<label id="lp2" for="p2">确认新密码</label><input id="p2" type="password" autocomplete="new-password" minlength="6" required>
<div class="err" id="e"></div><button id="b" type="submit">设置密码并进入</button></form></div><script>
const en=!/^zh/i.test(navigator.language||'zh');
if(en){document.documentElement.lang='en';document.title='Set password · Floor Plan Designer';
document.getElementById('t').textContent='Set sign-in password';document.getElementById('s').textContent='Sign-in protection is on. Choose an administrator username and password (at least 6 characters)';
document.getElementById('lu').textContent='Username';document.getElementById('lp').textContent='New password (at least 6 characters)';
document.getElementById('lp2').textContent='Confirm new password';document.getElementById('b').textContent='Save password & continue';}
document.getElementById('u').focus();
document.getElementById('f').addEventListener('submit',async ev=>{ev.preventDefault();
const e=document.getElementById('e'),b=document.getElementById('b'),u=document.getElementById('u'),p=document.getElementById('p'),p2=document.getElementById('p2');
if(p.value!==p2.value){e.textContent=en?'Passwords do not match':'两次输入的密码不一致';return;}
if(p.value.length<6){e.textContent=en?'Password must be at least 6 characters':'密码至少需要 6 位';return;}
e.textContent='';b.disabled=true;
try{const r=await fetch('/api/auth/setup',{method:'POST',headers:{'Content-Type':'application/json'},
body:JSON.stringify({username:u.value.trim(),password:p.value})});
const d=await r.json().catch(()=>({}));if(r.ok&&d.ok){location.href='/';return;}
if(r.status===403){location.reload();return;}
e.textContent=d.detail||(en?'Setup failed':'设置失败');}
catch(err){e.textContent=en?'Network error, please retry':'网络错误，请重试';}
b.disabled=false;});
</script></body></html>""".replace("__DEFAULT_USER__", html.escape(default_user or "admin", quote=True))


# 服务端每日定时检查 GitHub Releases：结果缓存在内存，供前端状态栏版本号提示与「更新」页使用
UPDATE_API = "https://api.github.com/repos/RONGLINC93/floorplan-3d/releases/latest"
UPDATE_DL_PREFIX = "https://github.com/RONGLINC93/floorplan-3d/releases/download/"
UPDATE_INTERVAL = 24 * 3600          # 成功检查后每 24 小时复查一次
UPDATE_RETRY = 3600                  # 网络失败时 1 小时后重试
UPDATE_CHECK_CACHE = 30 * 60         # /api/update/check 检查结果缓存 30 分钟（与 fnmonitorpro 一致）
# 自动更新沿用自动检测更新的检查节奏（UPDATE_INTERVAL），检测发现新版本即自动下载安装
_UPDATE_LOCK = threading.Lock()
_UPDATE_WAKE = threading.Event()      # 设置里开关「自动检查 / 自动更新」时立即唤醒检查线程，不必等满周期
_UPDATE_STATE = {"checkedAt": 0, "latest": "", "available": False, "assets": {}, "error": "",
                 "notes": "", "publishedAt": "", "htmlUrl": "https://github.com/RONGLINC93/floorplan-3d/releases/latest",
                 "lastCheckStr": "", "downloading": False, "downloadedFile": "", "downloadDir": ""}
# 应用内更新任务的实时进度：下载百分比与安装（解包 + 覆盖）百分比分开记录，供前端轮询显示
_UPDATE_JOB = {"active": False, "phase": "idle", "ok": False, "error": "", "version": "",
               "dlDone": 0, "dlTotal": 0, "dlPct": 0, "dlStage": "", "dlSpeed": 0, "dlElapsed": 0,
               "dlAttempt": 0, "instPct": 0, "fileDone": 0, "fileTotal": 0}
FNOS_APPDEST = os.environ.get("TRIM_APPDEST", "")     # fnOS 应用运行目录（程序文件）；仅原生应用环境存在
FNOS_PKGVAR = os.environ.get("TRIM_PKGVAR", "")       # fnOS 应用持久化数据目录（方案 / 临时更新包）
# 下载兜底镜像：直连优先，失败后依次尝试公共镜像
GH_MIRRORS = ("https://gh-proxy.com/", "https://ghfast.top/", "https://ghproxy.net/", "https://gh.llkk.cc/", "")


def _job(**kw):
    """更新任务进度读写：下载与安装两阶段分别更新，前端通过 /api/update/progress 轮询。"""
    with _UPDATE_LOCK:
        _UPDATE_JOB.update(kw)
        return dict(_UPDATE_JOB)


def app_version() -> str:
    """从 manifest / index.html 读取当前版本号，避免与页面 APP_VER 脱节。"""
    for path, pat in ((BASE / "manifest", r"(?m)^\s*version\s*=\s*([0-9][0-9.]*)"),
                      (WWW / "index.html", r"const APP_VER\s*=\s*'([^']+)'")):
        try:
            m = re.search(pat, path.read_text(encoding="utf-8"))
            if m:
                return m.group(1).strip().lstrip("vV")
        except OSError:
            pass
    return ""


def _ver_tuple(s: str):
    return tuple(int(x) for x in re.findall(r"\d+", s or ""))


def _save_update_status():
    """把更新状态（上次检查、已下载路径等）原子写入数据目录，重启服务后仍可见。"""
    try:
        with _UPDATE_LOCK:
            st = {k: _UPDATE_STATE.get(k) for k in
                  ("latest", "available", "notes", "publishedAt", "htmlUrl",
                   "lastCheckStr", "downloadedFile", "downloadDir")}
        SETTINGS_DIR.mkdir(parents=True, exist_ok=True)
        f = SETTINGS_DIR / UPDATE_STATUS_NAME
        tmp = f.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(st, ensure_ascii=False, indent=2), encoding="utf-8")
        tmp.replace(f)
    except OSError:
        pass


def _load_update_status():
    """启动时恢复上次持久化的更新状态。"""
    try:
        st = json.loads((SETTINGS_DIR / UPDATE_STATUS_NAME).read_text(encoding="utf-8"))
        if isinstance(st, dict):
            with _UPDATE_LOCK:
                for k in ("latest", "available", "notes", "publishedAt", "htmlUrl",
                          "lastCheckStr", "downloadedFile", "downloadDir"):
                    if k in st:
                        _UPDATE_STATE[k] = st[k]
    except (OSError, ValueError):
        pass


def _fallback_assets(tag: str) -> dict:
    """API 限流时按官方 Release 资产命名构造下载地址（无 digest，下载时 fail-closed 不复用缓存）。"""
    prefix = UPDATE_DL_PREFIX + "v" + tag + "/"
    names = {
        "x86": f"floorplan3d-{tag}-fnos-x86.fpk",
        "arm": f"floorplan3d-{tag}-fnos-arm.fpk",
        "windows": f"floorplan3d-{tag}-windows.zip",
        "linux": f"floorplan3d-{tag}-linux.tar.gz",
        "macos": f"floorplan3d-{tag}-macos.tar.gz",
    }
    return {k: {"name": n, "url": prefix + n, "digest": "", "size": 0}
            for k, n in names.items()}


def _update_check_from_atom() -> str:
    """GitHub API 匿名限流时改读 Release Atom 订阅（不消耗 API 配额）。"""
    url = "https://github.com/RONGLINC93/floorplan-3d/releases.atom"
    req = urllib.request.Request(url, headers={"User-Agent": "floorplan3d-update-checker"})
    with urllib.request.urlopen(req, timeout=12) as resp:
        txt = resp.read(100000).decode("utf-8", "replace")
    m = re.search(r"releases/tag/v?([0-9][0-9.]*)\b", txt)
    if not m:
        raise ValueError("无法从 Release 订阅解析最新版本号")
    return m.group(1)


def _update_check_once(force=False):
    """请求最新 Release 并缓存版本号、Release 说明与各平台安装包；30 分钟内复用缓存，force=True 强制刷新。"""
    with _UPDATE_LOCK:
        if (not force and _UPDATE_STATE.get("checkedAt")
                and time.time() - _UPDATE_STATE["checkedAt"] < UPDATE_CHECK_CACHE
                and not _UPDATE_STATE.get("error")):
            return dict(_UPDATE_STATE)
    ver = app_version()
    if not ver:
        return dict(_UPDATE_STATE)
    try:
        req = urllib.request.Request(UPDATE_API, headers={
            "Accept": "application/vnd.github+json",
            "User-Agent": "floorplan3d-update-checker/" + ver,
        })
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read(200000).decode("utf-8", "replace"))
        tag = str(data.get("tag_name") or "")
        latest = tag.lstrip("vV")
        assets = {}
        for a in data.get("assets") or []:
            name = str(a.get("name") or "")
            url = str(a.get("browser_download_url") or "")
            if not url.startswith(UPDATE_DL_PREFIX):
                continue
            # digest（sha256）与 size 来自 GitHub API，用于整包完整性校验，防 CDN 截断或镜像篡改
            info = {"name": name, "url": url,
                    "digest": str(a.get("digest") or "").replace("sha256:", "").lower(),
                    "size": int(a.get("size") or 0)}
            m = re.search(r"-fnos-(x86|arm)\.fpk$", name, re.I)
            if m:
                assets[m.group(1).lower()] = info
            elif name.endswith("-windows.zip"):
                assets["windows"] = info
            elif name.endswith("-macos.tar.gz"):
                assets["macos"] = info
            elif name.endswith("-linux.tar.gz"):
                assets["linux"] = info
        with _UPDATE_LOCK:
            _UPDATE_STATE.update({
                "checkedAt": time.time(), "latest": latest,
                "available": bool(latest) and _ver_tuple(latest) > _ver_tuple(ver),
                "assets": assets, "error": "",
                "notes": str(data.get("body") or "")[:3000],
                "publishedAt": str(data.get("published_at") or ""),
                "htmlUrl": str(data.get("html_url") or _UPDATE_STATE["htmlUrl"]),
                "lastCheckStr": time.strftime("%Y-%m-%d %H:%M:%S"),
            })
            st = dict(_UPDATE_STATE)
        _save_update_status()
        return st
    except Exception as e:
        low = str(e).lower()
        if "403" in low or "429" in low or "rate limit" in low:
            try:
                latest = _update_check_from_atom()
                ver = app_version()
                with _UPDATE_LOCK:
                    _UPDATE_STATE.update({
                        "checkedAt": time.time(), "latest": latest,
                        "available": bool(latest) and _ver_tuple(latest) > _ver_tuple(ver),
                        "assets": _fallback_assets(latest), "error": "",
                        "notes": "GitHub API 暂时限流，已通过 Release 订阅获取最新版本；发布说明请查看发布页。",
                        "htmlUrl": "https://github.com/RONGLINC93/floorplan-3d/releases/tag/v" + latest,
                        "lastCheckStr": time.strftime("%Y-%m-%d %H:%M:%S"),
                    })
                    st = dict(_UPDATE_STATE)
                _save_update_status()
                return st
            except Exception as e2:
                err = "GitHub API 限流且订阅解析失败：" + str(e2)[:120]
        else:
            err = str(e)[:200]
        with _UPDATE_LOCK:
            _UPDATE_STATE["checkedAt"] = time.time()
            _UPDATE_STATE["error"] = err
            st = dict(_UPDATE_STATE)
        _save_update_status()
        return st


_SERVER = None                               # 当前 HTTP 服务实例，供 Windows 直接更新时先关闭监听再重启


def current_platform() -> str:
    """识别当前运行平台：fnos / windows / macos / linux。"""
    if FNOS_APPDEST:
        return "fnos"
    if sys.platform.startswith("win"):
        return "windows"
    return "macos" if sys.platform == "darwin" else "linux"


def _update_root() -> Path:
    """程序文件根目录：fnOS 为 $TRIM_APPDEST，桌面平台为脚本所在目录。"""
    return Path(FNOS_APPDEST) if FNOS_APPDEST else BASE


def _current_target() -> str:
    """当前平台对应的安装包标识：fnOS 区分 x86 / arm，其余直接返回平台名。"""
    if current_platform() == "fnos":
        machine = platform.machine().lower()
        return "arm" if machine.startswith(("aarch64", "arm")) else "x86"
    return current_platform()


def update_dir() -> Path:
    """安装包默认下载目录：fnOS 用持久化数据目录，桌面平台用数据目录。"""
    base = Path(FNOS_PKGVAR) if FNOS_PKGVAR and Path(FNOS_PKGVAR).is_dir() else DATA_DIR
    return base / "update"


def _gh_open(url: str, timeout=30):
    """打开 GitHub 资源：直连失败后依次尝试加速镜像（与 fnmonitorpro 同款镜像池）。"""
    last = None
    for m in GH_MIRRORS:
        try:
            return urllib.request.urlopen(
                urllib.request.Request(m + url if m else url,
                                       headers={"User-Agent": "floorplan3d-updater/" + app_version()}),
                timeout=timeout)
        except Exception as e:
            last = e
    raise last


def update_status_info() -> dict:
    """fnmonitorpro 同款 /api/update/check 返回结构，同时附带全平台 assets。"""
    with _UPDATE_LOCK:
        u = dict(_UPDATE_STATE)
    target = _current_target()
    return {
        "ok": not bool(u.get("error")), "current": app_version(), "arch": target,
        "latest": u.get("latest", ""), "has_update": bool(u.get("available")),
        "notes": u.get("notes", ""), "published_at": u.get("publishedAt", ""),
        "html_url": u.get("htmlUrl", ""), "asset": (u.get("assets") or {}).get(target),
        "assets": u.get("assets", {}), "error": u.get("error", ""),
        "last_check": u.get("lastCheckStr", ""), "downloading": bool(u.get("downloading")),
        "downloaded_file": u.get("downloadedFile", ""), "download_dir": u.get("downloadDir", ""),
        "download_path": str(update_dir()), "can_install": _direct_update_ready(),
        "auto_update_install": auto_install_enabled(),
    }


def download_to_nas(asset: dict, dest_dir=None):
    """把安装包下载到指定目录（默认 update/），经镜像加速与 SHA256 校验；返回 (成功?, 路径/错误)。"""
    dest = dest_dir or str(update_dir())
    if not os.path.isabs(dest) or "\x00" in dest:
        return False, "请填写以 / 开头的绝对路径（如 /vol1/更新包）"
    try:
        ddir = Path(dest)
        ddir.mkdir(parents=True, exist_ok=True)
        name = Path(asset.get("name") or "update.pkg").name
        final, tmp = ddir / name, ddir / (name + ".tmp")
        if not _cached_package_ok(final, asset):
            def on_prog(**_kw):
                with _UPDATE_LOCK:
                    _UPDATE_STATE["downloading"] = True
            try:
                _download_update_package(asset, final, tmp, on_prog)
            finally:
                with _UPDATE_LOCK:
                    _UPDATE_STATE["downloading"] = False
        with _UPDATE_LOCK:
            _UPDATE_STATE["downloadedFile"] = str(final)
            _UPDATE_STATE["downloadDir"] = str(ddir)
        _save_update_status()
        return True, str(final)
    except Exception as e:
        with _UPDATE_LOCK:
            _UPDATE_STATE["downloading"] = False
        return False, str(e)[:200]


def _direct_update_ready() -> bool:
    """程序目录可写时，支持服务端下载、解包覆盖并自重启。"""
    root = _update_root()
    return bool(root.is_dir() and os.access(root, os.W_OK))


def _safe_rel(name: str):
    """解包路径安全校验：拒绝绝对路径、盘符、路径穿越。"""
    name = name.replace("\\", "/").lstrip("./")
    if not name or name.startswith("/") or ":" in name or ".." in Path(name).parts:
        return None
    return name


def _extract_update(fp: Path, staging: Path, progress=None) -> Path:
    """把 FPK / Windows zip / macOS·Linux tar.gz 安全解包到 staging，返回程序文件根。
    progress(done, total) 用于逐文件回报解包进度。"""
    if fp.suffix == ".fpk":
        with tarfile.open(fp, "r:gz") as outer:
            names = outer.getnames()
            app_name = next((n for n in names if n == "app.tgz" or n.endswith("/app.tgz")), None)
            man_name = next((n for n in names if n == "manifest" or n.endswith("/manifest")), None)
            if not app_name:
                raise ValueError("安装包结构不正确（缺少 app.tgz）")
            raw_app = outer.extractfile(app_name).read()
            man_txt = outer.extractfile(man_name).read().decode("utf-8", "replace") if man_name else ""
            # 同时保留 FPK 顶层的 manifest / 图标 / config 等包级文件，供应用内更新同步版本号
            pkg_root = staging / "_pkg"
            pkg_root.mkdir(parents=True, exist_ok=True)
            for info in outer.getmembers():
                rel = _safe_rel(info.name)
                if not rel or rel == "app.tgz" or rel.startswith("_pkg/") or info.issym() or info.islnk():
                    continue
                dst = pkg_root / rel
                if info.isdir():
                    dst.mkdir(parents=True, exist_ok=True)
                elif info.isfile():
                    dst.parent.mkdir(parents=True, exist_ok=True)
                    with outer.extractfile(info) as src, open(dst, "wb") as out:
                        shutil.copyfileobj(src, out)
        m = re.search(r"(?m)^checksum\s*=\s*([0-9a-fA-F]{32})", man_txt)
        if m and hashlib.md5(raw_app).hexdigest().lower() != m.group(1).lower():
            raise ValueError("安装包校验失败（checksum 不匹配）")
        with tarfile.open(fileobj=io.BytesIO(raw_app), mode="r:gz") as inner:
            members = inner.getmembers()
            total = sum(1 for i in members if i.isfile())
            done = 0
            for info in members:
                rel = _safe_rel(info.name)
                if not rel or info.issym() or info.islnk():
                    raise ValueError("安装包包含不安全路径")
                dst = staging / rel
                if info.isdir():
                    dst.mkdir(parents=True, exist_ok=True)
                elif info.isfile():
                    dst.parent.mkdir(parents=True, exist_ok=True)
                    with inner.extractfile(info) as src, open(dst, "wb") as out:
                        shutil.copyfileobj(src, out)
                    done += 1
                    if progress:
                        progress(done, total)
        return staging if (staging / "app.py").exists() else (staging / "app" if (staging / "app" / "app.py").exists() else staging)
    if fp.suffix == ".zip":
        with zipfile.ZipFile(fp) as z:
            names = z.namelist()
            total = sum(1 for n in names if not n.endswith("/"))
            done = 0
            for name in names:
                rel = _safe_rel(name)
                if not rel:
                    raise ValueError("安装包包含不安全路径")
                dst = staging / rel
                if name.endswith("/"):
                    dst.mkdir(parents=True, exist_ok=True)
                else:
                    dst.parent.mkdir(parents=True, exist_ok=True)
                    with z.open(name) as src, open(dst, "wb") as out:
                        shutil.copyfileobj(src, out)
                    done += 1
                    if progress:
                        progress(done, total)
    else:
        with tarfile.open(fp, "r:gz") as z:
            members = z.getmembers()
            total = sum(1 for i in members if i.isfile())
            done = 0
            for info in members:
                rel = _safe_rel(info.name)
                if not rel or info.issym() or info.islnk():
                    raise ValueError("安装包包含不安全路径")
                dst = staging / rel
                if info.isdir():
                    dst.mkdir(parents=True, exist_ok=True)
                elif info.isfile():
                    dst.parent.mkdir(parents=True, exist_ok=True)
                    with z.extractfile(info) as src, open(dst, "wb") as out:
                        shutil.copyfileobj(src, out)
                    done += 1
                    if progress:
                        progress(done, total)
    if (staging / "app.py").exists():
        return staging
    subs = [p for p in staging.iterdir() if p.is_dir() and (p / "app.py").exists()]
    return subs[0] if len(subs) == 1 else staging


def _restart_service():
    """延迟重启：fnOS 先关监听再拉起新进程并写入 app.pid；其它 POSIX 用 execv；Windows 先关监听再拉起。"""
    def log_err(msg):
        try:
            sys.stderr.write(f"[update] 重启失败：{msg}\n")
            sys.stderr.flush()
            pkgvar = Path(FNOS_PKGVAR) if FNOS_PKGVAR else None
            if pkgvar and pkgvar.is_dir():
                with open(pkgvar / "app.log", "ab") as out:
                    out.write(f"[update] 重启失败：{msg}\n".encode("utf-8"))
        except Exception:
            pass

    def run():
        time.sleep(1.0)
        root = _update_root()
        entry = str((root / "app.py").resolve())
        args = [sys.executable, entry] + sys.argv[1:]
        if current_platform() == "fnos":
            pkgvar = Path(FNOS_PKGVAR) if FNOS_PKGVAR else None
            if pkgvar and pkgvar.is_dir():
                try:
                    # 先释放 8765 监听避免新进程 bind 冲突；再以独立会话拉起并改写 app.pid，
                    # 让 fnOS 的 cmd/main status 立即识别新进程，不经过 cmd/main restart 的停/启竞态
                    with open(pkgvar / "app.log", "ab") as out:
                        out.write("[update] 正在重启服务...\n".encode("utf-8"))
                        out.flush()
                        if _SERVER:
                            _SERVER.shutdown()
                            _SERVER.server_close()
                        p = subprocess.Popen(args, cwd=str(root), env=os.environ.copy(),
                                             stdin=subprocess.DEVNULL, stdout=out, stderr=out,
                                             start_new_session=True, close_fds=True)
                        time.sleep(0.6)
                        rc = p.poll()
                        if rc is not None:
                            raise OSError(f"新进程启动后立即退出（code={rc}）")
                        (pkgvar / "app.pid").write_text(str(p.pid) + "\n", encoding="utf-8")
                        out.write(("[update] 已拉起新服务进程 pid=%s\n" % p.pid).encode("utf-8"))
                        out.flush()
                    os._exit(0)
                except Exception as e:
                    log_err(str(e))
        if os.name == "nt":
            try:
                if _SERVER:
                    threading.Thread(target=lambda: (_SERVER.shutdown(), _SERVER.server_close()), daemon=True).start()
                    time.sleep(0.8)
                subprocess.Popen(args, cwd=str(_update_root()),
                                 creationflags=subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP)
                time.sleep(0.4)
                os._exit(0)
            except Exception as e:
                log_err(str(e))
        try:
            if _SERVER:
                _SERVER.shutdown()
                _SERVER.server_close()
            os.execv(sys.executable, args)
        except Exception as e:
            log_err(str(e))
            os._exit(1)
    # 非 daemon：shutdown() 会让主线程的 serve_forever() 返回，若本线程是 daemon 会被解释器提前杀死，
    # 导致 Popen 还没执行就退出进程，新服务永远起不来
    threading.Thread(target=run, daemon=False).start()


def _sync_fnos_app_base(appdest: Path):
    """fnOS 应用中心从 /var/apps/{TRIM_APPNAME}/manifest 读版本号；同步新版 manifest 与图标。"""
    if current_platform() != "fnos":
        return
    app_name = os.environ.get("TRIM_APPNAME", "")
    base = Path("/var/apps") / app_name if app_name else None
    if not base or not base.is_dir() or base.resolve() == appdest.resolve():
        return
    for name in ("manifest", "ICON.PNG", "ICON_256.PNG"):
        src = appdest / name
        if src.is_file():
            try:
                shutil.copyfile(src, base / name)
            except OSError:
                pass


def _update_asset(target: str):
    """取当前平台安装包地址；缓存没有时立即刷新一次 Release 信息。"""
    with _UPDATE_LOCK:
        asset = (_UPDATE_STATE.get("assets") or {}).get(target)
    if not asset or not str(asset.get("url", "")).startswith(UPDATE_DL_PREFIX):
        _update_check_once()
        with _UPDATE_LOCK:
            asset = (_UPDATE_STATE.get("assets") or {}).get(target)
    return asset if asset and str(asset.get("url", "")).startswith(UPDATE_DL_PREFIX) else None


def _sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def _cached_package_ok(path: Path, asset: dict) -> bool:
    """复用已下载包须同时匹配官方 SHA256 与大小；缺 digest 时 fail-closed 重新下载。"""
    if not path.is_file():
        return False
    expect = str(asset.get("digest") or "").lower().replace("sha256:", "")
    api_size = int(asset.get("size") or 0)
    if not expect or (api_size and path.stat().st_size != api_size):
        return False
    try:
        return _sha256_file(path) == expect
    except OSError:
        return False


def _download_update_package(asset: dict, fp: Path, tmp: Path, progress=None) -> int:
    """下载安装包并按 GitHub 官方 SHA256 校验；直连失败自动重试、必要时换镜像，避免一次截断就回退手动安装。
    progress 传入时回调进度（安装任务传 _job；仅下载到 NAS / 代理浏览器时可不传）。"""
    progress = progress or (lambda **_kw: None)
    url = str(asset.get("url") or "")
    expect = str(asset.get("digest") or "").lower().replace("sha256:", "")
    api_size = int(asset.get("size") or 0)
    urls = [m + url for m in GH_MIRRORS if m and url.startswith("https://github.com/")] + [url]
    last_err = ""
    for attempt, u in enumerate(urls, 1):
        progress(phase="download", dlStage="connecting", dlAttempt=attempt, dlSpeed=0, dlElapsed=0,
                 dlDone=0, dlTotal=0, dlPct=0, instPct=0)
        total = done = 0
        t_start = time.time()
        try:
            req = urllib.request.Request(u, headers={"User-Agent": "floorplan3d-updater/" + app_version()})
            with urllib.request.urlopen(req, timeout=12) as resp, open(tmp, "wb") as out:
                try:
                    total = max(0, int(resp.headers.get("Content-Length") or 0))
                except ValueError:
                    total = 0
                total = total or api_size
                t_rate, last_done, speed = time.time(), 0, 0
                progress(dlStage="downloading", dlDone=0, dlTotal=total, dlPct=0 if total else -1,
                         dlSpeed=0, dlElapsed=0, instPct=0)
                while True:
                    chunk = resp.read(65536)
                    if not chunk:
                        break
                    out.write(chunk)
                    done = out.tell()
                    if done > 200 * 1024 * 1024:
                        raise ValueError("安装包超过 200MB")
                    now = time.time()
                    if now - t_rate >= 1.0:
                        speed = int((done - last_done) / (now - t_rate))
                        t_rate, last_done = now, done
                    progress(dlDone=done, dlTotal=total, dlSpeed=speed, dlElapsed=int(now - t_start),
                             dlPct=min(100, int(done * 100 / total)) if total else -1)
            if total and done != total:
                raise ValueError(f"安装包下载不完整（{done}/{total} 字节）")
            if expect and _sha256_file(tmp) != expect:
                raise ValueError("安装包 SHA256 校验失败（下载不完整或被篡改）")
            tmp.replace(fp)
            progress(dlPct=100, dlDone=done, dlTotal=total or done, dlStage="", dlSpeed=0)
            return done
        except Exception as e:
            last_err = str(e)[:160]
            try:
                tmp.unlink(missing_ok=True)
            except OSError:
                pass
            sys.stderr.write(f"[update] 第 {attempt}/{len(urls)} 次下载失败：{last_err}\n")
    raise ValueError(f"安装包下载失败（已尝试 {len(urls)} 次）：{last_err}")


def _install_update(target: str, asset: dict = None) -> dict:
    """后台下载当前平台安装包 → 校验版本 → 解包覆盖程序文件 → 自重启；实时回报下载 / 安装进度。"""
    try:
        if asset is None:
            plat = current_platform()
            allowed = {"x86", "arm"} if plat == "fnos" else {plat}
            if target not in allowed:
                raise ValueError("安装包与当前平台不匹配")
            if not _direct_update_ready():
                raise ValueError("程序目录不可写，请下载安装包手动更新")
            asset = _update_asset(target)
            if not asset:
                raise ValueError("暂无当前平台的可下载安装包")

        base = Path(FNOS_PKGVAR) if FNOS_PKGVAR and Path(FNOS_PKGVAR).is_dir() else Path(tempfile.gettempdir())
        work = base / "_update"
        work.mkdir(parents=True, exist_ok=True)
        ext = Path(asset["name"]).suffix if target in ("x86", "arm") else (".zip" if target == "windows" else ".tar.gz")
        fp, tmp = work / ("update-" + target + ext), work / ("update-" + target + ext + ".tmp")
        # 复用「下载到 NAS / 代理下载」已 SHA256 校验过的安装包，避免重复走 GitHub 慢链路
        cached = update_dir() / Path(asset["name"]).name
        if _cached_package_ok(cached, asset):
            shutil.copyfile(cached, fp)
            done = fp.stat().st_size
        else:
            done = _download_update_package(asset, fp, tmp, _job)
        _job(dlPct=100, dlDone=done, dlTotal=done, phase="extract", instPct=0, dlStage="", dlSpeed=0)

        staging = work / ("staging-" + target)
        if staging.exists():
            shutil.rmtree(staging)
        staging.mkdir(parents=True)

        def on_extract(d, t):
            _job(phase="extract", fileDone=d, fileTotal=t, instPct=min(40, int(40 * d / max(t, 1))))

        root = _extract_update(fp, staging, on_extract)
        www = root if (root / "index.html").exists() else root / "www"
        m = None
        try:
            m = re.search(r"const APP_VER\s*=\s*'([^']+)'", (www / "index.html").read_text(encoding="utf-8"))
        except OSError:
            pass
        new_ver = m.group(1).strip().lstrip("vV") if m else ""
        if not new_ver or _ver_tuple(new_ver) <= _ver_tuple(app_version()):
            raise ValueError("安装包版本不高于当前版本")

        appdest = _update_root()
        skip = {"plans", "data", "_settings.json", "_clients", "_pkg"}
        files = [src for src in root.rglob("*")
                 if src.is_file() and src.relative_to(root).parts[0] not in skip]
        # 覆盖前整体备份程序文件（不含用户数据）；备份放在可写的数据目录下，避免程序目录父级只读
        backup = work / ("backup-" + target)
        if backup.exists():
            shutil.rmtree(backup, ignore_errors=True)
        shutil.copytree(appdest, backup, ignore=lambda d, names: set(skip) if Path(d) == appdest else set())
        installed = []
        try:
            n = len(files)
            for i, src in enumerate(files, 1):
                rel = src.relative_to(root)
                dst = appdest / rel
                dst.parent.mkdir(parents=True, exist_ok=True)
                dst_tmp = dst.with_name(dst.name + ".update.tmp")
                shutil.copyfile(src, dst_tmp)
                dst_tmp.replace(dst)
                installed.append(rel)
                _job(phase="install", fileDone=i, fileTotal=n, instPct=40 + int(55 * i / max(n, 1)))
            # FPK 顶层 manifest / 图标 / config 同步到程序目录，避免应用中心版本号停在旧版
            pkg = root / "_pkg"
            if pkg.is_dir() and current_platform() == "fnos":
                for src in pkg.rglob("*"):
                    if not src.is_file():
                        continue
                    rel = src.relative_to(pkg)
                    if rel.parts[0] in {"cmd", "wizard"}:
                        continue   # 系统分区目录由 fnOS 安装/升级流程管理，包用户无写权限
                    dst = appdest / rel
                    dst.parent.mkdir(parents=True, exist_ok=True)
                    dst_tmp = dst.with_name(dst.name + ".update.tmp")
                    shutil.copyfile(src, dst_tmp)
                    dst_tmp.replace(dst)
                    installed.append(dst.relative_to(appdest))
            pycache = appdest / "__pycache__"
            if pycache.is_dir():
                shutil.rmtree(pycache, ignore_errors=True)
            import py_compile
            py_compile.compile(str(appdest / "app.py"), doraise=True)
            _sync_fnos_app_base(appdest)
        except Exception:
            for rel in installed:
                if not (backup / rel).exists():
                    (appdest / rel).unlink(missing_ok=True)
            for src in backup.rglob("*"):
                if src.is_file():
                    rel = src.relative_to(backup)
                    dst = appdest / rel
                    dst.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copyfile(src, dst)
            raise
        finally:
            shutil.rmtree(backup, ignore_errors=True)
        _job(phase="done", ok=True, version=new_ver, instPct=100, active=False)
        if FNOS_PKGVAR:
            try:
                with open(Path(FNOS_PKGVAR) / "app.log", "ab") as out:
                    out.write(("[update] 新版本 v%s 已安装，正在重启服务...\n" % new_ver).encode("utf-8"))
            except OSError:
                pass
        _restart_service()
        return {"ok": True, "version": new_ver, "restarting": True}
    except Exception as e:
        detail = str(e)[:200]
        _job(active=False, phase="error", ok=False, error=detail)
        return {"ok": False, "code": "error", "detail": detail}


def _start_update(target: str) -> dict:
    """同步校验平台与安装包后启动后台更新线程，避免请求阻塞使前端无法轮询进度。"""
    plat = current_platform()
    allowed = {"x86", "arm"} if plat == "fnos" else {plat}
    if target not in allowed:
        return {"ok": False, "code": "bad_target", "detail": "安装包与当前平台不匹配"}
    if not _direct_update_ready():
        return {"ok": False, "code": "not_writable", "detail": "程序目录不可写，请下载安装包手动更新"}
    asset = _update_asset(target)
    if not asset:
        return {"ok": False, "code": "no_asset", "detail": "暂无当前平台的可下载安装包"}
    with _UPDATE_LOCK:
        if _UPDATE_JOB.get("active"):
            return {"ok": False, "code": "busy", "detail": "已有更新正在安装"}
        _UPDATE_JOB.update({"active": True, "phase": "download", "ok": False, "error": "", "version": "",
                            "dlDone": 0, "dlTotal": 0, "dlPct": 0, "dlStage": "connecting",
                            "dlSpeed": 0, "dlElapsed": 0, "dlAttempt": 1, "instPct": 0,
                            "fileDone": 0, "fileTotal": 0})
    threading.Thread(target=_install_update, args=(target, asset), daemon=True).start()
    return {"ok": True, "started": True}


def auto_update_enabled() -> bool:
    """读取应用设置里的「自动检查更新」开关，默认开启。"""
    try:
        data = json.loads((SETTINGS_DIR / SETTINGS_NAME).read_text(encoding="utf-8"))
        return data.get("autoUpdate", True) is not False
    except (OSError, ValueError):
        return True


def auto_install_enabled() -> bool:
    """读取应用设置里的「自动更新」开关（须同时开启「自动检查更新」，默认关）。"""
    if not auto_update_enabled():
        return False
    try:
        data = json.loads((SETTINGS_DIR / SETTINGS_NAME).read_text(encoding="utf-8"))
        return data.get("autoUpdateInstall") is True
    except (OSError, ValueError):
        return False


def _update_loop():
    while True:
        auto_check = auto_update_enabled()
        auto_install = auto_install_enabled()
        if auto_check or auto_install:
            _update_check_once()
            if auto_install:
                with _UPDATE_LOCK:
                    available = bool(_UPDATE_STATE.get("available"))
                    active = bool(_UPDATE_JOB.get("active"))
                    check_ok = not _UPDATE_STATE.get("error")
                # 自动检测更新成功后，发现新版本即自动下载、解包安装并重启
                if check_ok and available and not active and _direct_update_ready():
                    try:
                        res = _start_update(_current_target())
                        sys.stderr.write(("[update] 自动更新已启动\n" if res.get("ok")
                                          else f"[update] 自动更新未启动：{res.get('detail')}\n"))
                    except Exception as e:
                        sys.stderr.write(f"[update] 自动更新异常：{str(e)[:200]}\n")
        else:
            with _UPDATE_LOCK:
                _UPDATE_STATE.update({"available": False, "checkedAt": 0, "error": ""})
        with _UPDATE_LOCK:
            delay = UPDATE_RETRY if _UPDATE_STATE.get("error") else UPDATE_INTERVAL
        _UPDATE_WAKE.wait(delay)
        _UPDATE_WAKE.clear()


def start_update_checker():
    _load_update_status()
    threading.Thread(target=_update_loop, name="update-checker", daemon=True).start()


class Handler(BaseHTTPRequestHandler):
    server_version = "FloorPlanServer/1.0"

    def log_message(self, fmt, *args):
        sys.stderr.write("[%s] %s\n" % (self.log_date_time_string(), fmt % args))

    def _reply(self, code, body, ctype="application/json; charset=utf-8", extra_headers=None):
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False).encode("utf-8")
        elif isinstance(body, str):
            body = body.encode("utf-8")
        self.send_response(code)
        # 文本类响应超 1.4KB 时 gzip 压缩：index.html 有 1.6MB，局域网手机 / 弱网首次加载明显提速（压缩比约 5:1）
        if (len(body) > 1400 and "gzip" in (self.headers.get("Accept-Encoding") or "").lower()
                and (ctype.startswith("text/") or "json" in ctype or ctype == "image/svg+xml")):
            body = gzip.compress(body, 6)
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        for k, v in (extra_headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def _guard_auth(self):
        """登录保护：当前会话放行；未设密码时跳转设置密码页，未登录时页面返回登录页、API 返回 401；返回 True 表示放行。"""
        path = urlsplit(self.path).path
        if path in ("/api/auth/status", "/api/auth/setup", "/api/login", "/api/logout"):
            return True
        cfg = _read_auth()
        if not cfg.get("enabled"):
            return True
        if _auth_session(self):
            return True
        if _auth_setup_needed(cfg):
            if path.startswith("/api/"):
                self._reply(403, {"detail": "请先设置登录密码", "authSetupRequired": True})
            else:
                self._reply(200, _auth_setup_page(cfg.get("username", "")), "text/html; charset=utf-8")
            return False
        if path.startswith("/api/"):
            self._reply(401, {"detail": "未登录或登录已过期", "authRequired": True})
        else:
            self._reply(200, _auth_login_page(), "text/html; charset=utf-8")
        return False

    def _handle_auth_setup(self):
        """首次开启登录保护时设置管理员密码；已有密码后此接口不再开放。"""
        cfg = _read_auth()
        if cfg.get("hash"):
            self._reply(403, {"detail": "登录密码已设置，请勿重复初始化"}); return
        if not cfg.get("enabled"):
            self._reply(400, {"detail": "请先开启登录保护"}); return
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            n = 0
        if n <= 0 or n > 4096:
            self._reply(400, {"detail": "请求体大小异常"}); return
        try:
            data = json.loads(self.rfile.read(n).decode("utf-8"))
        except Exception:
            self._reply(400, {"detail": "请求体不是合法 JSON"}); return
        if not isinstance(data, dict):
            self._reply(400, {"detail": "请求数据格式不正确"}); return
        username = str(data.get("username") or cfg.get("username") or "admin").strip()
        password = str(data.get("password") or "")
        if not (1 <= len(username) <= 32) or any(ord(c) < 32 for c in username):
            self._reply(400, {"detail": "用户名需为 1~32 个字符"}); return
        if len(password) < 6:
            self._reply(400, {"detail": "密码至少需要 6 个字符"}); return
        cfg["username"] = username
        cfg["salt"], cfg["hash"] = _hash_password(password)
        cfg["enabled"] = True
        _auth_clear_sessions()
        _write_auth(cfg)
        token = _auth_new_session(username)
        self._reply(200, {"ok": True, "username": username},
                    extra_headers={"Set-Cookie": _auth_cookie_header(token, AUTH_TTL)})

    def _handle_login(self):
        cfg = _read_auth()
        if _auth_setup_needed(cfg):
            self._reply(403, {"detail": "请先设置登录密码", "authSetupRequired": True}); return
        if not cfg.get("enabled") or not cfg.get("hash"):
            self._reply(200, {"ok": True, "enabled": False}); return
        ip = self.client_address[0] if self.client_address else "unknown"
        lock = _auth_fail_lock(ip)
        if lock > 0:
            self._reply(429, {"detail": "尝试过于频繁，请 %d 秒后再试" % lock}); return
        try:
            n = int(self.headers.get("Content-Length") or 0)
            data = json.loads(self.rfile.read(n).decode("utf-8")) if 0 < n <= 4096 else {}
        except Exception:
            data = {}
        username = str((data or {}).get("username") or "").strip()
        password = str((data or {}).get("password") or "")
        ok_user = hmac.compare_digest(username.encode("utf-8"), str(cfg.get("username") or "").encode("utf-8"))
        if ok_user and _verify_password(password, cfg):
            with _AUTH_LOCK:
                _AUTH_FAILS.pop(ip, None)
                token = secrets.token_urlsafe(32)
                _AUTH_SESSIONS[token] = {"user": username, "exp": time.time() + AUTH_TTL}
            self._reply(200, {"ok": True, "username": username},
                        extra_headers={"Set-Cookie": _auth_cookie_header(token, AUTH_TTL)})
        else:
            left = _auth_fail_record(ip)
            msg = "用户名或密码错误" + (("，还可尝试 %d 次" % left) if left else "，请 60 秒后再试")
            self._reply(401, {"detail": msg})

    def _handle_logout(self):
        token = _cookie_value(self, AUTH_COOKIE)
        if token:
            with _AUTH_LOCK:
                _AUTH_SESSIONS.pop(token, None)
        self._reply(200, {"ok": True},
                    extra_headers={"Set-Cookie": _auth_cookie_header("", 0)})

    def _handle_auth_settings(self):
        """设置页保存登录开关 / 用户名 / 密码；修改凭据或关闭登录时旧会话全部失效。"""
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            n = 0
        if n <= 0 or n > 8192:
            self._reply(400, {"detail": "请求体大小异常"}); return
        try:
            data = json.loads(self.rfile.read(n).decode("utf-8"))
        except Exception:
            self._reply(400, {"detail": "请求体不是合法 JSON"}); return
        if not isinstance(data, dict) or not isinstance(data.get("enabled"), bool):
            self._reply(400, {"detail": "登录设置格式不正确"}); return
        cfg = _read_auth()
        enabled = data["enabled"]
        username, password = data.get("username"), data.get("password")
        changed = False
        if username is not None:
            username = str(username).strip()
            if not (1 <= len(username) <= 32) or any(ord(c) < 32 for c in username):
                self._reply(400, {"detail": "用户名需为 1~32 个字符"}); return
            if username != cfg.get("username"):
                cfg["username"] = username
                changed = True
        if password:
            password = str(password)
            if len(password) < 6:
                self._reply(400, {"detail": "密码至少需要 6 个字符"}); return
            cfg["salt"], cfg["hash"] = _hash_password(password)
            changed = True
        was_enabled = cfg.get("enabled") is True
        if enabled and not cfg.get("username"):
            cfg["username"] = "admin"
        cfg["enabled"] = enabled
        need_setup = enabled and not cfg.get("hash")
        if changed or not enabled or need_setup:
            _auth_clear_sessions()
        _write_auth(cfg)
        # 开启登录或改动凭据后不打断当前页面：签发仅当前浏览器会话有效的宽限会话，
        # 关闭浏览器 / 重启服务 / 新开标签页后失效，下次打开才要求设置密码或登录。
        if not enabled:
            headers = {"Set-Cookie": _auth_cookie_header("", 0)} if (changed or was_enabled) else None
        elif changed or need_setup or not was_enabled:
            token = _auth_new_session(cfg.get("username", ""))
            headers = {"Set-Cookie": _auth_cookie_header(token)}
        else:
            headers = None
        self._reply(200, {"ok": True, "enabled": enabled, "needSetup": need_setup}, extra_headers=headers)

    def _serve_file(self, path: Path):
        try:
            body = path.read_bytes()
        except OSError:
            self._reply(404, {"detail": "文件不存在"})
            return
        self._reply(200, body, CTYPES.get(path.suffix.lower(), "application/octet-stream"))

    def _static(self, url_path: str):
        if url_path == "/":
            self._serve_file(WWW / "index.html")
            return True
        if url_path.startswith("/libs/"):
            f = (LIBS / unquote(url_path[len("/libs/"):])).resolve()
            if LIBS.resolve() not in f.parents and f != LIBS.resolve():
                self._reply(403, {"detail": "路径不合法"})
            elif f.is_file():
                self._serve_file(f)
            else:
                self._reply(404, {"detail": "文件不存在"})
            return True
        # 站点根目录下的图标（favicon / manifest 图标等）：只放行单层文件名 + 图片类扩展名，防止读到别的东西
        name = url_path.lstrip("/")
        if name and "/" not in name and Path(name).suffix.lower() in (".png", ".jpg", ".jpeg", ".ico", ".svg", ".webmanifest", ".txt", ".md"):
            f = (WWW / name).resolve()
            if f.parent == WWW.resolve() and f.is_file():
                self._serve_file(f)
                return True
        return False

    def _plan_name(self, thumbnail=False):
        name = urlsplit(self.path).path[len("/api/plans/"):]
        if thumbnail:
            name = name[:-len("/thumbnail")]
        return plan_path(unquote(name))

    def do_GET(self):
        path = urlsplit(self.path).path
        if not self._guard_auth():
            return
        if path == "/api/auth/status":
            cfg = _read_auth()
            on = cfg.get("enabled") is True
            need_setup = _auth_setup_needed(cfg)
            user = _auth_session(self)
            self._reply(200, {"enabled": on, "needSetup": need_setup,
                              "authenticated": (not on) or bool(user),
                              "username": user if on else ""})
            return
        if self._static(path):
            return
        if path == "/api/update/progress":
            # 前端轮询应用内更新的下载 / 安装实时进度；
            # 终态只回报一次即复位，否则每次刷新页面都会重新读到旧 error 而重复触发浏览器下载
            with _UPDATE_LOCK:
                job = dict(_UPDATE_JOB)
                if job.get("phase") in ("error", "done") and not job.get("active"):
                    if job.get("phase") == "error":
                        sys.stderr.write(f"[update] 安装失败：{str(job.get('error') or '')[:200]}\n")
                    _UPDATE_JOB.update({
                        "active": False, "phase": "idle", "ok": False, "error": "", "version": "",
                        "dlDone": 0, "dlTotal": 0, "dlPct": 0, "dlStage": "", "dlSpeed": 0,
                        "dlElapsed": 0, "dlAttempt": 0, "instPct": 0, "fileDone": 0, "fileTotal": 0,
                    })
            self._reply(200, job)
            return
        if path == "/api/update/check":
            # fnmonitorpro 同款检查接口：30 分钟缓存，force=1 立即查询 GitHub Releases
            qs = parse_qs(urlsplit(self.path).query)
            force = (qs.get("force") or ["0"])[0].lower() in ("1", "true", "yes")
            _update_check_once(force=force)
            self._reply(200, update_status_info())
            return
        if path == "/api/update/download":
            # 经 NAS 下载安装包：to=nas 存到指定目录，to=browser 由 NAS 代理流式下载到本电脑
            qs = parse_qs(urlsplit(self.path).query)
            to = (qs.get("to") or ["nas"])[0]
            asset = _update_asset(_current_target())
            if not asset:
                _update_check_once(force=True)
                asset = _update_asset(_current_target())
            if not asset:
                self._reply(400, {"ok": False, "error": "Release 中未找到当前平台安装包"})
                return
            if to == "browser":
                try:
                    ok, res = download_to_nas(asset)
                    if not ok:
                        self._reply(500, {"ok": False, "error": res}); return
                    fp = Path(res)
                    self.send_response(200)
                    self.send_header("Content-Type", "application/octet-stream")
                    self.send_header("Content-Length", str(fp.stat().st_size))
                    self.send_header("Content-Disposition", 'attachment; filename="%s"' % fp.name.replace('"', ""))
                    self.send_header("Cache-Control", "no-store")
                    self.end_headers()
                    with open(fp, "rb") as f:
                        while True:
                            chunk = f.read(65536)
                            if not chunk:
                                break
                            self.wfile.write(chunk)
                except (BrokenPipeError, ConnectionResetError):
                    pass
                except Exception as e:
                    sys.stderr.write(f"[update] 代理下载到浏览器失败：{str(e)[:200]}\n")
                return
            dest = (qs.get("path") or [""])[0].strip()
            ok, res = download_to_nas(asset, dest_dir=dest or None)
            note = ("已保存到 NAS，可在飞牛文件管理中查看；点「更新」时会直接复用这份已校验的安装包"
                    if ok else "")
            self._reply(200 if ok else 400, {
                "ok": ok, "path": res, "file": Path(res).name if ok else "",
                "error": "" if ok else res, "note": note,
            })
            return
        if path == "/api/info":
            # 供前端自动匹配 fnOS 安装包架构（x86 / ARM）并读取定时检查的更新结果
            machine = platform.machine().lower()
            arch = _current_target()
            with _UPDATE_LOCK:
                u = dict(_UPDATE_STATE)
            self._reply(200, {
                "arch": arch, "machine": machine, "platform": current_platform(),
                "canInstall": _direct_update_ready(),
                "autoUpdateInstall": auto_install_enabled(),
                "update": {
                    "available": u["available"], "latest": u["latest"],
                    "checkedAt": u["checkedAt"], "assets": u["assets"],
                    "notes": u["notes"], "lastCheck": u["lastCheckStr"],
                    "error": u["error"], "htmlUrl": u["htmlUrl"],
                    "downloadedFile": u["downloadedFile"], "downloadDir": u["downloadDir"],
                    "downloadPath": str(update_dir()),
                },
            })
            return
        if path == "/api/settings":
            try:
                data = json.loads((SETTINGS_DIR / SETTINGS_NAME).read_text(encoding="utf-8"))
            except (OSError, ValueError):
                data = {}
            self._reply(200, data if isinstance(data, dict) else {})
            return
        if path == "/api/client":
            cid = client_id(self)
            try:
                prefs = json.loads(client_prefs_path(cid).read_text(encoding="utf-8"))
            except (OSError, ValueError):
                prefs = {}
            if not isinstance(prefs, dict):
                prefs = {}
            self._reply(200, {"id": cid, "prefs": {
                "lastLang": prefs.get("lastLang") if prefs.get("lastLang") in ("zh", "zht", "en") else "zh",
                "mode": "3d" if prefs.get("mode") == "3d" else "2d"
            }})
            return
        if path == "/api/plans":
            PLANS_DIR.mkdir(parents=True, exist_ok=True)
            items = []
            for f in PLANS_DIR.glob("*.json"):
                if f.stem in SYSTEM_STEMS:
                    continue
                try:
                    st = f.stat()
                except OSError:
                    continue
                item = {"name": f.stem, "size": st.st_size, "mtime": st.st_mtime}
                try:
                    thumb = f.with_suffix(".png")
                    if thumb.is_file():
                        item["thumbnail"] = "/api/plans/" + quote(f.stem, safe="") + "/thumbnail?v=" + str(thumb.stat().st_mtime_ns)
                except OSError:
                    pass
                items.append(item)
            items.sort(key=lambda x: -x["mtime"])
            self._reply(200, items)
        elif path.startswith("/api/plans/") and path.endswith("/thumbnail"):
            try:
                p = self._plan_name(True).with_suffix(".png")
            except ValueError as e:
                self._reply(400, {"detail": str(e)}); return
            self._serve_file(p)
        elif path.startswith("/api/plans/"):
            try:
                p = self._plan_name()
            except ValueError as e:
                self._reply(400, {"detail": str(e)}); return
            if not p.exists():
                self._reply(404, {"detail": "方案不存在"})
            else:
                self._serve_file(p)
        else:
            self._reply(404, {"detail": "接口不存在"})

    def do_POST(self):
        if not self._guard_auth():
            return
        path = urlsplit(self.path).path
        if path == "/api/auth/setup":
            self._handle_auth_setup(); return
        if path == "/api/login":
            self._handle_login(); return
        if path == "/api/logout":
            self._handle_logout(); return
        if path != "/api/update/install":
            self._reply(404, {"detail": "接口不存在"}); return
        try:
            n = int(self.headers.get("Content-Length") or 0)
            data = json.loads(self.rfile.read(n).decode("utf-8")) if 0 < n <= 4096 else {}
        except Exception:
            data = {}
        target = (data.get("target") or data.get("arch") or current_platform()) if isinstance(data, dict) else current_platform()
        try:
            res = _start_update(str(target))
            self._reply(200 if res.get("ok") else 400, res)
        except Exception as e:
            self._reply(500, {"ok": False, "code": "error", "detail": str(e)[:200]})

    def do_PUT(self):
        path = urlsplit(self.path).path
        if not self._guard_auth():
            return
        if path == "/api/auth":
            self._handle_auth_settings(); return
        if path == "/api/client":
            try:
                n = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                n = 0
            if n <= 0 or n > 4096:
                self._reply(400, {"detail": "请求体大小异常"}); return
            try:
                data = json.loads(self.rfile.read(n).decode("utf-8"))
            except Exception:
                self._reply(400, {"detail": "请求体不是合法 JSON"}); return
            if not isinstance(data, dict):
                self._reply(400, {"detail": "客户端偏好格式不正确"}); return
            cid = client_id(self)
            f = client_prefs_path(cid)
            try:
                f.parent.mkdir(parents=True, exist_ok=True)
                with _plan_lock(f):
                    prev = {}
                    try:
                        old = json.loads(f.read_text(encoding="utf-8"))
                        if isinstance(old, dict):
                            prev = old
                    except (OSError, ValueError):
                        pass
                    if data.get("lastLang") in ("zh", "zht", "en"):
                        prev["lastLang"] = data["lastLang"]
                    if data.get("mode") in ("2d", "3d"):
                        prev["mode"] = data["mode"]
                    tmp = f.with_suffix(".json.tmp")
                    tmp.write_text(json.dumps(prev, ensure_ascii=False, indent=2), encoding="utf-8")
                    tmp.replace(f)
            except OSError:
                self._reply(500, {"detail": "客户端偏好写入失败（磁盘 / 权限）"}); return
            self._reply(200, {"ok": True, "id": cid}); return
        if path == "/api/settings":
            try:
                n = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                n = 0
            if n <= 0 or n > 64 * 1024:
                self._reply(400, {"detail": "请求体大小异常"}); return
            try:
                data = json.loads(self.rfile.read(n).decode("utf-8"))
            except Exception:
                self._reply(400, {"detail": "请求体不是合法 JSON"}); return
            if not isinstance(data, dict):
                self._reply(400, {"detail": "设置数据格式不正确"}); return
            SETTINGS_DIR.mkdir(parents=True, exist_ok=True)
            f = SETTINGS_DIR / SETTINGS_NAME
            try:
                with _plan_lock(f):
                    prev = {}
                    try:
                        old = json.loads(f.read_text(encoding="utf-8"))
                        if isinstance(old, dict):
                            prev = old
                    except (OSError, ValueError):
                        pass
                    prev.update(data)                      # 合并写入：旧版本客户端只推局部字段时不会抹掉其它设置
                    if prev.get("autoUpdate") is False:    # 自动检查关闭时不允许开启自动更新
                        prev["autoUpdateInstall"] = False
                    for k in LEGACY_SETTINGS_KEYS:         # 清掉旧版全局设置里的本地保存偏好与客户端状态，避免残留
                        prev.pop(k, None)
                    tmp = f.with_suffix(".json.tmp")
                    tmp.write_text(json.dumps(prev, ensure_ascii=False, indent=2), encoding="utf-8")
                    tmp.replace(f)
            except OSError:
                self._reply(500, {"detail": "设置写入失败（磁盘 / 权限）"}); return
            _UPDATE_WAKE.set()                          # 自动检查开关变化时立即生效
            self._reply(200, {"ok": True}); return
        if not path.startswith("/api/plans/"):
            self._reply(404, {"detail": "接口不存在"}); return
        thumbnail = path.endswith("/thumbnail")
        try:
            p = self._plan_name(thumbnail)
        except ValueError as e:
            self._reply(400, {"detail": str(e)}); return
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            n = 0
        if n <= 0 or n > (2 * 1024 * 1024 if thumbnail else 64 * 1024 * 1024):
            self._reply(400, {"detail": "请求体大小异常"}); return
        if thumbnail:
            if self.headers.get("Content-Type", "").split(";", 1)[0].strip().lower() != "image/png":
                self._reply(400, {"detail": "缩略图必须是 PNG"}); return
            data = self.rfile.read(n)
            if not data.startswith(b"\x89PNG\r\n\x1a\n"):
                self._reply(400, {"detail": "缩略图不是合法 PNG"}); return
            if not p.is_file():
                self._reply(404, {"detail": "方案不存在"}); return
            PLANS_DIR.mkdir(parents=True, exist_ok=True)
            try:
                with _plan_lock(p):
                    thumb = p.with_suffix(".png")
                    tmp = thumb.with_suffix(".png.tmp")
                    tmp.write_bytes(data)
                    tmp.replace(thumb)
            except OSError:
                self._reply(500, {"detail": "缩略图写入失败（磁盘 / 权限）"}); return
            self._reply(200, {"ok": True}); return
        try:
            data = json.loads(self.rfile.read(n).decode("utf-8"))
        except Exception:
            self._reply(400, {"detail": "请求体不是合法 JSON"}); return
        if not isinstance(data, dict) or not isinstance(data.get("furniture"), list):
            self._reply(400, {"detail": "方案数据不完整"}); return
        PLANS_DIR.mkdir(parents=True, exist_ok=True)
        try:
            with _plan_lock(p):
                tmp = p.with_suffix(".json.tmp")    # 先写临时文件再原子替换，避免写一半损坏（同名并发由 _plan_lock 串行化）
                tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
                tmp.replace(p)
        except OSError:
            self._reply(500, {"detail": "方案写入失败（磁盘 / 权限）"}); return
        try:
            p.with_suffix(".png").unlink()   # 覆盖方案后清除旧图，等待本次保存上传新缩略图
        except OSError:
            pass
        self._reply(200, {"ok": True})

    def do_DELETE(self):
        if not self._guard_auth():
            return
        if not urlsplit(self.path).path.startswith("/api/plans/"):
            self._reply(404, {"detail": "接口不存在"}); return
        try:
            p = self._plan_name()
        except ValueError as e:
            self._reply(400, {"detail": str(e)}); return
        try:
            if p.exists():
                p.unlink()
            p.with_suffix(".png").unlink()
        except OSError:
            pass
        self._reply(200, {"ok": True})


class DualStackServer(ThreadingHTTPServer):
    """:: 监听并关闭 IPV6_V6ONLY，同一端口同时接受 IPv4 与 IPv6（双栈）。"""
    address_family = socket.AF_INET6

    def server_bind(self):
        try:
            self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
        except OSError:
            pass
        super().server_bind()


def _port_in_use(port: int) -> bool:
    """探测 IPv4/IPv6 环回是否已有服务占用该端口。

    Windows 下 :: 双栈绑定可与已占用 IPv4 端口共存，仅靠 bind 成功会漏判冲突
    （IPv4 客户端仍会连到旧服务），因此绑定前先探测。
    """
    for host in ("127.0.0.1", "::1"):
        try:
            with socket.create_connection((host, port), timeout=0.2):
                return True
        except OSError:
            pass
    return False


def _bind_server(port: int):
    """在指定端口建服务器：优先 IPv4/IPv6 双栈，IPv6 不可用时回退仅 IPv4。返回 (srv, ipv6, ipv6_err)。"""
    try:
        return DualStackServer(("::", port), Handler), True, None
    except OSError as e:
        return ThreadingHTTPServer(("0.0.0.0", port), Handler), False, e


def _migrate_move(src: Path, dst: Path):
    """把旧位置的运行时文件迁到新位置；目标已存在时保留较新的内容并清理旧副本。"""
    try:
        dst.parent.mkdir(parents=True, exist_ok=True)
        if dst.exists():
            if src.stat().st_mtime > dst.stat().st_mtime:
                shutil.copy2(str(src), str(dst))
            src.unlink()
        else:
            shutil.move(str(src), str(dst))
        sys.stdout.write(f"[data] 迁移 {src.name} -> {dst}\n")
        sys.stdout.flush()
    except OSError as e:
        sys.stderr.write(f"[data] 迁移 {src.name} 失败：{e}\n")


def _migrate_data_dir():
    """兼容旧版把方案与设置混放同一数据目录的布局，升级后自动归位避免配置丢失。

    旧版三处数据来源：
      1. 默认安装：程序目录下 plans/（方案、_settings.json、_auth.json、_clients/ 混放）
      2. 飞牛 fnOS：--data-dir "$PKGVAR/plans"，新版改为 "$PKGVAR"，旧文件落在新版 PLANS_DIR
      3. 自定义 --data-dir：旧版直接把方案与设置写在该目录根下
    统一迁移：方案 JSON / 同名 PNG -> PLANS_DIR；系统文件与 _clients/ -> SETTINGS_DIR。
    """
    old_root = BASE / "plans"
    sources = []
    if DATA_DIR == BASE / "data" and old_root.is_dir():
        sources.append(old_root)
    if DATA_DIR.is_dir() and DATA_DIR != PLANS_DIR and DATA_DIR not in sources:
        sources.append(DATA_DIR)
    if PLANS_DIR.is_dir() and PLANS_DIR not in sources:
        sources.append(PLANS_DIR)
    if not sources:
        return

    def move_sys(src: Path):
        for name in (SETTINGS_NAME, AUTH_NAME, UPDATE_STATUS_NAME):
            f = src / name
            if f.is_file():
                _migrate_move(f, SETTINGS_DIR / name)
        old_clients = src / "_clients"
        if old_clients.is_dir():
            for f in list(old_clients.iterdir()):
                if f.is_file():
                    _migrate_move(f, SETTINGS_DIR / CLIENTS_DIR / f.name)
            if not any(old_clients.iterdir()):
                try:
                    old_clients.rmdir()
                except OSError:
                    pass

    def move_plans(src: Path):
        for f in list(src.glob("*.json")):
            if f.stem in SYSTEM_STEMS:
                continue
            _migrate_move(f, PLANS_DIR / f.name)
            thumb = f.with_suffix(".png")
            if thumb.is_file():
                _migrate_move(thumb, PLANS_DIR / thumb.name)

    try:
        PLANS_DIR.mkdir(parents=True, exist_ok=True)
        SETTINGS_DIR.mkdir(parents=True, exist_ok=True)
        for src in sources:
            if src != PLANS_DIR:
                move_plans(src)
            move_sys(src)
        if DATA_DIR == BASE / "data" and old_root.is_dir() and not any(old_root.iterdir()):
            old_root.rmdir()
    except OSError as e:
        sys.stderr.write(f"[data] 旧数据目录迁移失败：{e}\n")


def main():
    ap = argparse.ArgumentParser(description="户型装修方案服务器")
    ap.add_argument("--port", type=int, default=None,
                    help="监听端口（默认取 FLOORPLAN_PORT，否则 8765；未显式指定且被占用时自动顺延）")
    ap.add_argument("--data-dir", default=str(BASE / "data"),
                    help="应用数据根目录（下含 plans/ 与 settings/；默认 data）")
    ap.add_argument("--no-browser", action="store_true")
    args = ap.parse_args()
    env_port = os.environ.get("FLOORPLAN_PORT") or os.environ.get("PORT")
    explicit = args.port is not None or bool(env_port)
    try:
        port = args.port if args.port is not None else (int(env_port) if env_port else 8765)
    except ValueError:
        sys.exit("错误：端口环境变量必须是数字（FLOORPLAN_PORT=%s）" % env_port)
    if not (1 <= port <= 65535):
        sys.exit("错误：端口 %d 不在有效范围 1~65535" % port)

    global DATA_DIR, PLANS_DIR, SETTINGS_DIR, _SERVER
    DATA_DIR = Path(args.data_dir)
    PLANS_DIR = DATA_DIR / "plans"
    SETTINGS_DIR = DATA_DIR / "settings"
    PLANS_DIR.mkdir(parents=True, exist_ok=True)
    SETTINGS_DIR.mkdir(parents=True, exist_ok=True)
    _migrate_data_dir()
    start_update_checker()

    # 端口占用错误码：Linux EADDRINUSE/EACCES，Windows WSAEADDRINUSE/WSAEACCES
    busy_errnos = {errno.EADDRINUSE, errno.EACCES, 10048, 10013}
    candidates = [port] if explicit else list(range(port, min(port + 20, 65536)))
    srv = None
    ipv6 = False
    ipv6_err = None
    last_err = None
    for candidate in candidates:
        if _port_in_use(candidate):
            last_err = OSError(errno.EADDRINUSE, "端口已被占用")
            if not explicit and candidate != candidates[-1]:
                print("端口 %d 已被占用，自动改用 %d ..." % (candidate, candidate + 1), flush=True)
            continue
        try:
            srv, ipv6, ipv6_err = _bind_server(candidate)
            break
        except OSError as e:
            if e.errno not in busy_errnos:
                sys.exit("错误：无法监听端口 %d：%s" % (candidate, e))
            last_err = e
            if not explicit and candidate != candidates[-1]:
                print("端口 %d 已被占用，自动改用 %d ..." % (candidate, candidate + 1), flush=True)
    if srv is None:
        next_port = port + 1 if port < 65535 else 8765
        sys.exit("错误：端口 %d 已被占用，请换一个端口启动，例如：\n"
                 "    python app.py --port %d\n"
                 "    或设置环境变量 FLOORPLAN_PORT=%d\n"
                 "（详细原因：%s）" % (port, next_port, next_port, last_err))

    actual_port = srv.server_address[1]
    _SERVER = srv
    if not args.no_browser:
        threading.Thread(target=lambda: (time.sleep(1.2), webbrowser.open(
            "http://localhost:%d/" % actual_port)), daemon=True).start()
    mode = "IPv4/IPv6 双栈" if ipv6 else "仅 IPv4，IPv6 不可用：%s" % ipv6_err
    print("户型装修方案服务器 v%s: http://0.0.0.0:%d（%s）  (网页目录 %s, 方案目录 %s)"
          % (app_version() or "dev", actual_port, mode, WWW, DATA_DIR), flush=True)
    srv.serve_forever()


if __name__ == "__main__":
    main()
