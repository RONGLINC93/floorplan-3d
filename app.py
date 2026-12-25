# 户型装修方案 · 本地服务器（纯 Python 标准库，无第三方依赖）
# 功能：托管网页界面（index.html + libs/）；方案存取 API（JSON，原子写入防损坏）
# 启动：python app.py [--port 8765] [--data-dir plans]
#       飞牛 fnOS 原生应用由 cmd/main 传入 --port 与 --data-dir（应用数据目录）
"""Floor-plan app: stdlib-only server hosting the web UI and plan storage API."""
import argparse, gzip, hashlib, json, platform, re, socket, sys, threading, time, urllib.request, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit

BASE = Path(__file__).resolve().parent
# 网页目录：脚本同级有 index.html 就用同级（本地直接运行），否则用 www/ 子目录（fnOS 应用包）
WWW = BASE if (BASE / "index.html").exists() else BASE / "www"
LIBS = WWW / "libs"
DATA_DIR = BASE / "plans"          # 可被 --data-dir 覆盖
SETTINGS_STEM = "_settings"        # 全局应用设置（与方案同目录，方案列表里不显示）
SETTINGS_NAME = SETTINGS_STEM + ".json"
CLIENTS_DIR = "_clients"           # 按设备隔离的客户端偏好（上次语言 / 上次视图），不依赖浏览器本地存储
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
            or name in {".", "..", SETTINGS_STEM} or any(ord(c) < 32 for c in name)
            or name.split(".")[0].lower() in _WINDOWS_RESERVED):
        raise ValueError("方案名不合法")
    return DATA_DIR / (name + ".json")


def client_id(handler) -> str:
    """由 IP + User-Agent 生成稳定的客户端标识：同一设备重开仍一致，且无需任何浏览器本地存储。"""
    ip = handler.client_address[0] if handler.client_address else "unknown"
    ua = handler.headers.get("User-Agent") or ""
    return hashlib.sha256((ip + "|" + ua).encode("utf-8")).hexdigest()[:12]


def client_prefs_path(cid: str) -> Path:
    return DATA_DIR / CLIENTS_DIR / (cid + ".json")


_PLAN_LOCKS = {}                     # 方案写入锁：同名方案并发保存互斥（固定 .tmp 文件名下必须串行）
_PLAN_LOCKS_GUARD = threading.Lock()


def _plan_lock(path: Path) -> threading.Lock:
    with _PLAN_LOCKS_GUARD:
        lk = _PLAN_LOCKS.get(path)
        if lk is None:
            lk = _PLAN_LOCKS[path] = threading.Lock()
        return lk


# 服务端每日定时检查 GitHub Releases：结果缓存在内存，供前端状态栏版本号提示与「更新」页使用
UPDATE_API = "https://api.github.com/repos/RONGLINC93/floorplan-3d/releases/latest"
UPDATE_DL_PREFIX = "https://github.com/RONGLINC93/floorplan-3d/releases/download/"
UPDATE_INTERVAL = 24 * 3600          # 成功检查后每 24 小时复查一次
UPDATE_RETRY = 3600                  # 网络失败时 1 小时后重试
_UPDATE_LOCK = threading.Lock()
_UPDATE_WAKE = threading.Event()      # 设置里开关「自动检查更新」时立即唤醒检查线程，不必等满 24 小时
_UPDATE_STATE = {"checkedAt": 0, "latest": "", "available": False, "assets": {}, "error": ""}


def app_version() -> str:
    """从 manifest / index.html 读取当前版本号，避免与页面 APP_VER 脱节。"""
    for path, pat in ((BASE / "manifest", r"(?m)^version=([^\s]+)"),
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


def _update_check_once():
    """请求最新 Release 并缓存版本号与 FPK 下载地址；异常静默，交给下一轮重试。"""
    ver = app_version()
    if not ver:
        return
    try:
        req = urllib.request.Request(UPDATE_API, headers={
            "Accept": "application/vnd.github+json",
            "User-Agent": "floorplan3d-update-checker/" + ver,
        })
        with urllib.request.urlopen(req, timeout=8) as resp:
            data = json.loads(resp.read(200000).decode("utf-8"))
        tag = str(data.get("tag_name") or "")
        latest = tag.lstrip("vV")
        assets = {}
        for a in data.get("assets") or []:
            name = str(a.get("name") or "")
            url = str(a.get("browser_download_url") or "")
            m = re.search(r"-fnos-(x86|arm)\.fpk$", name, re.I)
            if m and url.startswith(UPDATE_DL_PREFIX):
                assets[m.group(1).lower()] = {"name": name, "url": url}
        with _UPDATE_LOCK:
            _UPDATE_STATE.update({
                "checkedAt": time.time(), "latest": latest,
                "available": bool(latest) and _ver_tuple(latest) > _ver_tuple(ver),
                "assets": assets, "error": "",
            })
    except Exception as e:
        with _UPDATE_LOCK:
            _UPDATE_STATE["checkedAt"] = time.time()
            _UPDATE_STATE["error"] = str(e)[:200]


def auto_update_enabled() -> bool:
    """读取应用设置里的「自动检查更新」开关，默认开启。"""
    try:
        data = json.loads((DATA_DIR / SETTINGS_NAME).read_text(encoding="utf-8"))
        return data.get("autoUpdate", True) is not False
    except (OSError, ValueError):
        return True


def _update_loop():
    while True:
        if auto_update_enabled():
            _update_check_once()
        else:
            with _UPDATE_LOCK:
                _UPDATE_STATE.update({"available": False, "checkedAt": 0, "error": ""})
        with _UPDATE_LOCK:
            delay = UPDATE_RETRY if _UPDATE_STATE.get("error") else UPDATE_INTERVAL
        _UPDATE_WAKE.wait(delay)
        _UPDATE_WAKE.clear()


def start_update_checker():
    threading.Thread(target=_update_loop, name="update-checker", daemon=True).start()


class Handler(BaseHTTPRequestHandler):
    server_version = "FloorPlanServer/1.0"

    def log_message(self, fmt, *args):
        sys.stderr.write("[%s] %s\n" % (self.log_date_time_string(), fmt % args))

    def _reply(self, code, body, ctype="application/json; charset=utf-8"):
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
        self.end_headers()
        self.wfile.write(body)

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
        if self._static(path):
            return
        if path == "/api/info":
            # 供前端自动匹配 fnOS 安装包架构（x86 / ARM）并读取每日定时检查的更新结果
            machine = platform.machine().lower()
            arch = "arm" if machine.startswith(("aarch64", "arm")) else "x86"
            with _UPDATE_LOCK:
                u = dict(_UPDATE_STATE)
            self._reply(200, {
                "arch": arch, "machine": machine,
                "update": {
                    "available": u["available"],
                    "latest": u["latest"],
                    "checkedAt": u["checkedAt"],
                    "assets": u["assets"],
                },
            })
            return
        if path == "/api/settings":
            try:
                data = json.loads((DATA_DIR / SETTINGS_NAME).read_text(encoding="utf-8"))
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
            DATA_DIR.mkdir(parents=True, exist_ok=True)
            items = []
            for f in DATA_DIR.glob("*.json"):
                if f.name == SETTINGS_NAME:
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

    def do_PUT(self):
        path = urlsplit(self.path).path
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
            DATA_DIR.mkdir(parents=True, exist_ok=True)
            f = DATA_DIR / SETTINGS_NAME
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
            DATA_DIR.mkdir(parents=True, exist_ok=True)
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
        DATA_DIR.mkdir(parents=True, exist_ok=True)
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


def main():
    ap = argparse.ArgumentParser(description="户型装修方案服务器")
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--data-dir", default=str(BASE / "plans"))
    ap.add_argument("--no-browser", action="store_true")
    args = ap.parse_args()
    global DATA_DIR
    DATA_DIR = Path(args.data_dir)
    start_update_checker()
    if not args.no_browser:
        threading.Thread(target=lambda: (time.sleep(1.2), webbrowser.open(
            "http://localhost:%d/" % args.port)), daemon=True).start()
    try:
        srv = DualStackServer(("::", args.port), Handler)
        print("户型装修方案服务器: http://0.0.0.0:%d（IPv4/IPv6 双栈）  (网页目录 %s, 方案目录 %s)"
              % (args.port, WWW, DATA_DIR), flush=True)
    except OSError as e:
        srv = ThreadingHTTPServer(("0.0.0.0", args.port), Handler)
        print("户型装修方案服务器: http://0.0.0.0:%d（仅 IPv4，IPv6 不可用：%s）  (网页目录 %s, 方案目录 %s)"
              % (args.port, e, WWW, DATA_DIR), flush=True)
    srv.serve_forever()


if __name__ == "__main__":
    main()
