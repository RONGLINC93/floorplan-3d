# -*- coding: utf-8 -*-
"""将新增建筑工具族（tools/na_core.js）幂等注入 index.html。

用法：python tools/na_patch.py
每次运行先移除旧的 NA 标记块并还原锚点，再按锚点重新注入，可反复执行。
"""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
HTML = ROOT / 'index.html'
CORE = Path(__file__).resolve().parent / 'na_core.js'
START = '/* === NA BUILD START === */'
END = '/* === NA BUILD END === */'
START3 = '/* === NA BUILD 3D START === */'
END3 = '/* === NA BUILD 3D END === */'
M3_START = '/* ---------------- 3D 构件'
M3_END = '/* ---------------- 属性面板与实时绑定'

# (标签, 原始锚点, 注入后文本)
PATCHES = [
    ('DRAW_PLACE_TOOLS',
     "'floorDrain', 'ventCap', 'dpTerminal']);",
     "'floorDrain', 'ventCap', 'dpTerminal', ...NA_KEYS]);"),
    ('isExtraLin',
     "const isExtraLin = t => isRoadType(t) || ['apron', 'retain', 'gutter', 'lintel', 'seam', 'eave', 'sill', 'path', 'thresh', 'flash', 'band', 'signbd', 'dpRoute', 'facChevalRow'].includes(t);",
     "const isExtraLin = t => isRoadType(t) || ['apron', 'retain', 'gutter', 'lintel', 'seam', 'eave', 'sill', 'path', 'thresh', 'flash', 'band', 'signbd', 'dpRoute', 'facChevalRow'].includes(t) || NA_LINE.has(t);"),
    ('isExtraPt',
     "const isExtraPt = t => ['spout', 'tiecol', 'chimney', 'tree', 'flag', 'barrier', 'streetlamp', 'solarlamp', 'deskfan', 'serverrack'].includes(t) || DP_WALL_TYPES.includes(t) || DP_POINT_TYPES.includes(t) || isTraffic(t) || isSecurity(t) || isFacility(t);",
     "const isExtraPt = t => ['spout', 'tiecol', 'chimney', 'tree', 'flag', 'barrier', 'streetlamp', 'solarlamp', 'deskfan', 'serverrack'].includes(t) || DP_WALL_TYPES.includes(t) || DP_POINT_TYPES.includes(t) || isTraffic(t) || isSecurity(t) || isFacility(t) || NA_POINT.has(t);"),
    ('EXTRA_NAME',
     "camDome: ['半球摄像头', 'Dome camera'], camPTZ: ['球形摄像头', 'PTZ camera'], camBullet: ['枪型摄像头', 'Bullet camera'],\n      nvr: ['监控录像机', 'NVR recorder'], monitor: ['监控显示器', 'Monitor']\n    };",
     "camDome: ['半球摄像头', 'Dome camera'], camPTZ: ['球形摄像头', 'PTZ camera'], camBullet: ['枪型摄像头', 'Bullet camera'],\n      nvr: ['监控录像机', 'NVR recorder'], monitor: ['监控显示器', 'Monitor'],\n      ...NA_NAMES\n    };"),
    ('extraDefaults',
     "      if (isMonitor(t)) return { ...base, w: 800, h: 450, z: 400, rot: 0 };          // 显示器：屏幕宽高 + 中心标高 + 朝向\n      return base;",
     "      if (isMonitor(t)) return { ...base, w: 800, h: 450, z: 400, rot: 0 };          // 显示器：屏幕宽高 + 中心标高 + 朝向\n      if (NA_DEF[t]) return { ...base, ...deepCopy(NA_DEF[t].def) };\n      return base;"),
    ('place rect',
     "'carport', 'fuelCanopy', 'fuelTank'].includes(ui.drawTool)) {  // 扩展矩形构件：两次点击定对角点",
     "'carport', 'fuelCanopy', 'fuelTank', ...NA_RECT_KEYS].includes(ui.drawTool)) {  // 扩展矩形构件：两次点击定对角点"),
    ('place line',
     "'path', 'thresh', 'flash', 'band', 'signbd', 'facChevalRow'].includes(ui.drawTool)) {  // 其它线性扩展构件：两次点击定起终点",
     "'path', 'thresh', 'flash', 'band', 'signbd', 'facChevalRow', ...NA_LINE_KEYS].includes(ui.drawTool)) {  // 其它线性扩展构件：两次点击定起终点"),
    ('place point',
     "'serverrack'].includes(ui.drawTool) || DP_WALL_TYPES.includes(ui.drawTool) || DP_POINT_TYPES.includes(ui.drawTool) || isTraffic(ui.drawTool) || isSecurity(ui.drawTool) || isFacility(ui.drawTool)) {  // 点式扩展构件：点击放置",
     "'serverrack', ...NA_POINT_KEYS].includes(ui.drawTool) || DP_WALL_TYPES.includes(ui.drawTool) || DP_POINT_TYPES.includes(ui.drawTool) || isTraffic(ui.drawTool) || isSecurity(ui.drawTool) || isFacility(ui.drawTool)) {  // 点式扩展构件：点击放置"),
    ('place point snap',
     "          const dpLink = DP_LINK_TARGETS[kind] ? dpAutoLink(kind, q.x, q.y) : null;",
     "          if (NA_DEF[kind]) naSnapOnPlace(kind, q);   // 新增建筑工具：壁装 / 吸顶 / 贴墙等专属落点吸附\n          const dpLink = DP_LINK_TARGETS[kind] ? dpAutoLink(kind, q.x, q.y) : null;"),
    ('place point toast',
     "                                            : tr('已放雨水管 · 直径 / 高度在右侧改', 'Downspout placed · edit diameter / height in the panel'));",
     "                                            : NA_DEF[kind] ? tr(`已放${NA_DEF[kind].zh} · 尺寸与参数在右侧改`, `Placed ${NA_DEF[kind].en} · edit size and options in the panel`)\n"
     "                                              : tr('已放雨水管 · 直径 / 高度在右侧改', 'Downspout placed · edit diameter / height in the panel'));"),
    ('2D line',
     "          let inner = '', rowHit = '';\n          if (e.type === 'facChevalRow') {",
     "          if (NA_LINE.has(e.type)) { out.push(`<g data-extra=\"${e.id}\" style=\"cursor:move\">${na2DLine(e, { col, on, A1, B1, A2, B2, P, L, ux, uy, nx, ny, w, T })}</g>`); return; }\n"
     "          let inner = '', rowHit = '';\n          if (e.type === 'facChevalRow') {"),
    ('2D point',
     "        if (isExtraPt(e.type)) {                                  // 点构件：雨水管 / 构造柱 / 烟囱 / 景观树",
     "        if (NA_POINT.has(e.type)) { out.push(`<g data-extra=\"${e.id}\" style=\"cursor:move\">${na2DPoint(e, col, on, T)}</g>`); return; }\n        if (isExtraPt(e.type)) {                                  // 点构件：雨水管 / 构造柱 / 烟囱 / 景观树"),
    ('2D rect',
     "        const x0 = e.x - e.w / 2, y0 = e.y - e.d / 2, { w, d } = e;\n        let inner = '';\n        if (e.type === 'slabhole' || e.type === 'skylight' || e.type === 'dormer') {",
     "        const x0 = e.x - e.w / 2, y0 = e.y - e.d / 2, { w, d } = e;\n"
     "        if (NA_DEF[e.type]) { out.push(`<g data-extra=\"${e.id}\" style=\"cursor:move\">${na2DRect(e, col, on, T)}</g>`); return; }\n"
     "        let inner = '';\n        if (e.type === 'slabhole' || e.type === 'skylight' || e.type === 'dormer') {"),
    ('3D extras',
     "      (state.extras || []).forEach(e => {                    // 扩展构件：楼板洞口 / 设备平台 / 停车位 / 凉亭 / 天窗 / 散水 / 挡土墙 / 天沟 / 雨水管\n        const s0 = archUp.children.length, col0 = colliders.length;\n        try {\n          const T3 = e.type;",
     "      (state.extras || []).forEach(e => {                    // 扩展构件：楼板洞口 / 设备平台 / 停车位 / 凉亭 / 天窗 / 散水 / 挡土墙 / 天沟 / 雨水管\n        const s0 = archUp.children.length, col0 = colliders.length;\n        try {\n          const T3 = e.type;\n          if (NA_DEF[T3]) { na3D(e, wx(e.x), wz(e.y), H, colliders); return; }"),
    ('extraRot',
     "|| CHEVAL_TYPES.has(e.type)) ? ((+e.rot || 0) % 360) : 0;",
     "|| CHEVAL_TYPES.has(e.type) || (NA_DEF[e.type] && NA_DEF[e.type].kind === 'rect')) ? ((+e.rot || 0) % 360) : 0;"),
    ('naAnims dbg',
     "__dbg: { get doorHi() { return doorHiRef; },",
     "__dbg: { get naAnims() { return naAnims; }, get doorHi() { return doorHiRef; },"),
    ('naAnims decl',
     "    const parkAnims = [], parkLamps = new Map();",
     "    const parkAnims = [], parkLamps = new Map();\n    const naAnims = [];   // 新增建筑工具交互态动画（门扇 / 卷帘 / 窗帘 / 报警闪烁 / 喷泉等）"),
    ('naAnims buildArch reset',
     "parkAnims.length = 0; parkLamps.clear();",
     "parkAnims.length = 0; naAnims.length = 0; parkLamps.clear();"),
    ('naAnims ghost save',
     "const savedDoors = doors.length, savedGates = gateArms.length, savedGlow = lampGlowMats.length, savedParkAnims = parkAnims.length;",
     "const savedDoors = doors.length, savedGates = gateArms.length, savedGlow = lampGlowMats.length, savedParkAnims = parkAnims.length, savedNaAnims = naAnims.length;"),
    ('naAnims ghost clear',
     "doors.length = 0; gateArms.length = 0; lampGlowMats.length = 0; parkAnims.length = 0; stackOps.length = 0;",
     "doors.length = 0; gateArms.length = 0; lampGlowMats.length = 0; parkAnims.length = 0; naAnims.length = 0; stackOps.length = 0;"),
    ('naAnims ghost restore',
     "doors.length = savedDoors; gateArms.length = savedGates; lampGlowMats.length = savedGlow; parkAnims.length = savedParkAnims;",
     "doors.length = savedDoors; gateArms.length = savedGates; lampGlowMats.length = savedGlow; parkAnims.length = savedParkAnims; naAnims.length = savedNaAnims;"),
    ('naAnims step',
     "      pumpScreens.forEach((s, id) => {",
     "      naAnims.forEach(a => {                                    // 新增建筑工具：按 state 目标值逐帧插值，2D/面板/撤销/漫游 E 均自动驱动\n"
     "        const e = (state.extras || []).find(x => String(x.id) === String(a.id)); if (!e) return;\n"
     "        const tg = a.get(e); a.cur += (tg - a.cur) * Math.min(1, dt * (a.speed || 5));\n"
     "        if (Math.abs(tg - a.cur) < .001) a.cur = tg;\n"
     "        a.apply(a.cur, e, now);\n"
     "      });\n"
     "      pumpScreens.forEach((s, id) => {"),
    ('extraPanel',
     "    function extraPanel(e) {\n      const nm = extraName(e)",
     "    function extraPanel(e) {\n      if (NA_DEF[e.type]) return naPanel(e);\n      const nm = extraName(e)"),
    ('bindExtraPanel',
     "    function bindExtraPanel(id) {\n      const e0 = (state.extras || []).find(x => x.id === id);\n      if (!e0) return;",
     "    function bindExtraPanel(id) {\n      const e0 = (state.extras || []).find(x => x.id === id);\n      if (!e0) return;\n      if (NA_DEF[e0.type]) return naBind(id);"),
    ('pick naAct',
     "        if (o.userData.dpAction) return { dpAction: o.userData.dpAction, dist: h.distance, mesh: o, ...(sel || {}) };",
     "        if (o.userData.dpAction) return { dpAction: o.userData.dpAction, dist: h.distance, mesh: o, ...(sel || {}) };\n        if (o.userData.naAct) return { naAct: o.userData.naAct, dist: h.distance, mesh: o, ...(sel || {}) };"),
    ('walk tap naAct',
     "else if (h?.kind === 'facAdLightbox' && h.dist < 3.5) toggleAdLightbox(h.id); else if (carEntryId(h) != null && h.dist < 3.5)",
     "else if (h?.kind === 'facAdLightbox' && h.dist < 3.5) toggleAdLightbox(h.id); else if (h?.naAct && h.dist < 2.5) naAction(h.naAct.id, false); else if (carEntryId(h) != null && h.dist < 3.5)"),
    ('walk KeyE naAct',
     "else if (h?.kind === 'facAdLightbox' && h.dist < 3.5) toggleAdLightbox(h.id); else { walkPaintAt(h); }",
     "else if (h?.kind === 'facAdLightbox' && h.dist < 3.5) toggleAdLightbox(h.id); else if (h?.naAct && h.dist < 2.5) naAction(h.naAct.id, false); else { walkPaintAt(h); }"),
    ('preview click naAct',
     "          else if (h?.kind === 'facAdLightbox') toggleAdLightbox(h.id);   // 预览态：广告灯箱只开关灯不选中",
     "          else if (h?.kind === 'facAdLightbox') toggleAdLightbox(h.id);   // 预览态：广告灯箱只开关灯不选中\n          else if (h?.naAct) naAction(h.naAct.id, false);   // 预览态：新增建筑构件只执行动作、不选中"),
    ('orbit click naAct',
     "        else if (h?.kind === 'facAdLightbox') {                  // 广告灯箱：先选中再点已选中开关灯，Ctrl 点选走多选\n          if (e.ctrlKey) window.selectCtrl({ kind: 'extra', id: h.id }, e);\n          else toggleAdLightbox(h.id, true);\n        }",
     "        else if (h?.kind === 'facAdLightbox') {                  // 广告灯箱：先选中再点已选中开关灯，Ctrl 点选走多选\n          if (e.ctrlKey) window.selectCtrl({ kind: 'extra', id: h.id }, e);\n          else toggleAdLightbox(h.id, true);\n        }\n"
     "        else if (h?.naAct) {                                       // 设计态：动作 + 选中（Ctrl = 加选 / 减选）\n"
     "          if (e.ctrlKey) window.selectCtrl({ kind: 'extra', id: h.naAct.id }, e);\n"
     "          else naAction(h.naAct.id, true);\n"
     "        }"),
    ('orbit hover naAct',
     "        } else if (h?.dpAction) {                                      // 给排水交互构件：悬停高亮整组 + 动作提示",
     "        } else if (h?.naAct) {                                         // 新增建筑交互构件：高亮 + 动作提示\n"
     "          const exN = (state.extras || []).find(x => String(x.id) === String(h.naAct.id));\n"
     "          if (exN) {\n"
     "            if (doorHover !== h.mesh) {\n"
     "              doorHover = h.mesh;\n"
     "              if (opt.hi !== false) {\n"
     "                const bb = new THREE.Box3().setFromObject(h.mesh), sz = bb.getSize(new THREE.Vector3());\n"
     "                bb.getCenter(doorHi.position); h.mesh.worldToLocal(doorHi.position); doorHi.removeFromParent(); doorHi.visible = true;\n"
     "                doorHi.scale.set(Math.max(.05, sz.x) * 1.12, Math.max(.05, sz.y) * 1.12, Math.max(.02, sz.z) + .06);\n"
     "                h.mesh.add(doorHi);\n"
     "              }\n"
     "            }\n"
     "            cv.style.cursor = baseCur;\n"
     "            const fN = NA_DEF[exN.type].act, curN = fN === 'drop' ? (+exN.drop > 0) : fN === 'on' ? exN.on !== false : !!exN[fN];\n"
     "            doorTip.textContent = naActTip(exN.type, !curN);\n"
     "            doorTip.classList.add('open'); doorTip.style.left = e.clientX + 'px'; doorTip.style.top = e.clientY + 'px';\n"
     "          }\n"
     "        } else if (h?.dpAction) {                                      // 给排水交互构件：悬停高亮整组 + 动作提示"),
    ('walk aim naAct',
     "      } else if (h?.kind === 'lamp' && h.dist < 2.5 && doorHiRef) {    // 瞄准灯具 / 开关：高亮 + 开 / 关提示（插座无交互）",
     "      } else if (h?.naAct && h.dist < 2.5 && doorHiRef) {              // 漫游瞄准新增建筑交互构件：整体高亮 + 点按 / E 提示\n"
     "        const exN = (state.extras || []).find(x => String(x.id) === String(h.naAct.id));\n"
     "        const glN = exN && pickGroupList(exN)[0];\n"
     "        if (glN) {\n"
     "          const bb = _tipBB.makeEmpty(); pickGroupList(exN).forEach(g => g.children.forEach(c => { if (c.isMesh && !c.isSprite) bb.expandByObject(c); }));\n"
     "          if (!bb.isEmpty()) {\n"
     "            if (hiOn) {\n"
     "              const sz = bb.getSize(_tipV);\n"
     "              doorHiRef.removeFromParent(); doorHiRef.visible = true;\n"
     "              doorHiRef.scale.set(Math.max(.05, sz.x) * 1.12, Math.max(.05, sz.y) * 1.12, Math.max(.05, sz.z) * 1.12);\n"
     "              bb.getCenter(doorHiRef.position); scene.add(doorHiRef);\n"
     "            }\n"
     "            const fN = NA_DEF[exN.type].act, curN = fN === 'drop' ? (+exN.drop > 0) : fN === 'on' ? exN.on !== false : !!exN[fN];\n"
     "            walkTip.textContent = (touchWalk ? tr('点按', 'Tap to ') : tr('E ', 'Press E to ')) + naActTip(exN.type, !curN);\n"
     "            walkTip.classList.add('open');\n"
     "          } else { doorHiRef.removeFromParent(); doorHiRef.visible = false; walkTip.classList.remove('open'); }\n"
     "        } else { doorHiRef.removeFromParent(); doorHiRef.visible = false; walkTip.classList.remove('open'); }\n"
     "      } else if (h?.kind === 'lamp' && h.dist < 2.5 && doorHiRef) {    // 瞄准灯具 / 开关：高亮 + 开 / 关提示（插座无交互）"),
    ('toast',
     "      if (dt === 'equip') toast(tr('设备基础：两次点击对角点；基础厚 / 设备高 / 底标高在右侧改', 'Equipment base: click two opposite corners; edit base / unit height / base level in the panel'));",
     "      if (dt === 'equip') toast(tr('设备基础：两次点击对角点；基础厚 / 设备高 / 底标高在右侧改', 'Equipment base: click two opposite corners; edit base / unit height / base level in the panel'));\n      if (NA_DEF[dt]) toast(tr(...naToast(dt)));"),
]


def once(text, old, new, label):
    n = text.count(old)
    if n != 1:
        raise SystemExit(f'锚点不唯一或缺失 [{label}]: 命中 {n} 次\n{old[:120]}')
    return text.replace(old, new, 1)


def strip_block(text, a, b, label):
    if a not in text and b not in text:
        return text
    i, j = text.find(a), text.find(b)
    if i < 0 or j < 0 or j < i:
        raise SystemExit(f'NA 标记块不完整 [{label}]，请手工检查 index.html')
    return text[:i] + text[j + len(b):]


def strip_old(text):
    text = strip_block(text, START3, END3, '3D')
    text = strip_block(text, START, END, 'main')
    text = re.sub(r'^[ \t]*if \(NA_(?:DEF|LINE|POINT)(?:\[e\.type\]|\.has\(e\.type\))\) \{ out\.push\([^\n]*na2D(?:Line|Point|Rect)\([^\n]*\n', '', text, flags=re.M)
    for _, old, new in reversed(PATCHES):
        text = text.replace(new, old)
    return text


def main():
    html = strip_old(HTML.read_text(encoding='utf-8'))
    core = CORE.read_text(encoding='utf-8').strip()
    i, j = core.find(M3_START), core.find(M3_END)
    if i < 0 or j < 0 or j < i:
        raise SystemExit('na_core.js 中 3D 分段标记缺失')
    core_main = (core[:i] + core[j:]).strip()
    core_3d = core[i:j].strip()

    # 1) NA 模块本体：主脚本（2D / 面板 / 交互）与 3D 模块脚本（THREE / archUp / mat）分开注入
    html = once(html,
        '    /* 整体拖动类 drag.kind 白名单（svg pointermove 的轴锁判定用） */',
        START + '\n    ' + core_main + '\n\n    ' + END + '\n'
        '    /* 整体拖动类 drag.kind 白名单（svg pointermove 的轴锁判定用） */',
        'NA core')
    html = once(html,
        '    function buildArch() {',
        START3 + '\n    ' + core_3d + '\n\n    ' + END3 + '\n\n    function buildArch() {',
        'NA core 3D')

    # 2) 其余锚点注入
    for label, old, new in PATCHES:
        html = once(html, old, new, label)

    HTML.write_text(html, encoding='utf-8')
    print('已注入新增建筑工具族到 index.html')
    return 0


if __name__ == '__main__':
    sys.exit(main())
