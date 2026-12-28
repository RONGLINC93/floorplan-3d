#!/bin/bash
# ============================================================
# 户型装修设计 安装/升级回调公共函数库
# 被 cmd/install_callback 与 cmd/upgrade_callback 通过 source 引入。
# 应用基础目录探测、UI 软链接、manifest 同步、数据目录权限修复。
# ============================================================

# 应用基础目录随安装位置不同（/var/apps、/volN/@appcenter、/usr/local/apps/@appcenter…），不能写死
fp3d_resolve_bases() {
    local app_name="$1"
    local d
    for d in "/var/apps/${app_name}" "/usr/local/apps/@appcenter/${app_name}" \
             "/usr/trim/apps/${app_name}" "/var/lib/fnos/apps/${app_name}" \
             /vol*/@appcenter/"${app_name}"; do
        if [ -f "$d/manifest" ] || [ -d "$d/cmd" ]; then
            echo "$d"
        fi
    done
}

# 创建桌面 UI 软链接（fnOS 不会自动把 ui 解压到应用基础目录）
fp3d_link_ui() {
    local app_name="$1"
    local app_dest="$2"
    local bases
    bases="$(fp3d_resolve_bases "$app_name")"
    if [ -z "$bases" ] && [ -n "$app_dest" ]; then
        bases="${app_dest%/}"
    fi
    for base in $bases; do
        if [ -d "${app_dest}/ui" ] && [ ! -e "${base}/ui" ]; then
            ln -s "${app_dest}/ui" "${base}/ui" 2>/dev/null || true
        fi
    done
}

# 同步 manifest 到应用目录：取各基础目录中版本最高的一份覆盖
# （app.py 的 app_version() 优先读 $TRIM_APPDEST/manifest，旧版残留会导致版本号错误）
fp3d_sync_manifest() {
    local app_name="$1"
    local app_dest="$2"
    local bases
    bases="$(fp3d_resolve_bases "$app_name")"
    if [ -z "$bases" ] && [ -n "$app_dest" ]; then
        bases="${app_dest%/}"
    fi
    local best_mf=""; best_ver=""
    for base in $bases; do
        local mf="${base}/manifest"
        [ -f "$mf" ] || continue
        local v
        v="$(sed -n 's/^[[:space:]]*version[[:space:]]*=[[:space:]]*"\?\([0-9][0-9.]*\)"\?.*/\1/p' "$mf" | head -n1)"
        [ -n "$v" ] || continue
        if [ -z "$best_mf" ] || [ "$(printf '%s\n%s\n' "$best_ver" "$v" | sort -V | tail -n1)" = "$v" ]; then
            best_mf="$mf"; best_ver="$v"
        fi
    done
    if [ -n "$best_mf" ]; then
        cp -f "$best_mf" "${app_dest}/manifest" 2>/dev/null || true
    fi
}

# 升级后修复包用户对数据目录与程序的可读写/可执行权限
# （fnOS 升级解包可能重置属主；包用户写不了 app.pid / app.log 就会启动失败）
fp3d_fix_permissions() {
    local app_name="$1"
    local app_dest="$2"
    local app_user="${TRIM_USERNAME:-$app_name}"
    [ -n "${TRIM_PKGVAR:-}" ] && mkdir -p "${TRIM_PKGVAR}/plans" 2>/dev/null || true
    chmod +x "${app_dest}/app.py" 2>/dev/null || true
    if [ -n "${TRIM_PKGVAR:-}" ]; then
        chown -R "${app_user}:${app_user}" "${TRIM_PKGVAR}" 2>/dev/null || true
    fi
    # 应用内更新时包用户需要同步 manifest / 图标到注册目录，否则应用中心版本号停在旧版
    if command -v setfacl >/dev/null 2>&1; then
        for mf in "/var/apps/${app_name}/manifest" "/usr/trim/apps/${app_name}/manifest" \
                  "/var/apps/${app_name}/ICON.PNG" "/var/apps/${app_name}/ICON_256.PNG"; do
            [ -f "$mf" ] && setfacl -m "u:${app_user}:rw" "$mf" 2>/dev/null || true
        done
    fi
}
