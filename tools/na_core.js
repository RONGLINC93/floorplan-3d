/* === NA BUILD START === */
    /* ======================= 新增建筑工具族（NA） =======================
       全部构件统一挂载 state.extras，复用 2D / 3D / 属性面板 / 框选 / 手柄 / 撤销 / 楼层 / 幽灵层通用管线。
       kind: 'point' 点式点击放置 | 'rect' 两次点击定对角点 | 'line' 两次点击定起终点（默认直角，Shift 锁轴）。
       act: 3D 可交互状态字段；设计态点击 = 动作 + 选中，预览态只动作，漫游瞄准按 E / 点按只动作。 */
    const NA_F = {
      w: ['宽 / 直径', 'Width / ⌀', 30, 20000, 10], d: ['进深', 'Depth', 30, 20000, 10],
      h: ['高度', 'Height', 20, 12000, 10], z: ['底标高', 'Base level', -3000, 12000, 10],
      rot: ['旋转角', 'Rotation', -360, 375, 15], cell: ['分格宽', 'Module width', 200, 6000, 50],
      pitch: ['俯仰角', 'Pitch', -90, 90, 5], spacing: ['间距', 'Spacing', 50, 1000, 10], n: ['片数 / 数量', 'Count', 1, 24, 1],
      rows: ['排数', 'Rows', 1, 12, 1], cols: ['列数', 'Columns', 1, 12, 1],
      open: ['开合比例 (%)', 'Opening (%)', 0, 100, 5], drop: ['下降比例 (%)', 'Drop (%)', 0, 100, 5],
      r: ['保护 / 覆盖半径', 'Radius', 100, 30000, 100]
    };
    const NA_FLABEL = {
      'fireDoor.w': ['门宽', 'Door width'], 'fireDoor.h': ['门高', 'Door height'],
      'fireShutter.w': ['卷箱厚', 'Box thickness'], 'fireShutter.h': ['门洞高', 'Opening height'],
      'smokeDet.w': ['探测器直径', 'Detector ⌀'], 'smokeDet.h': ['本体高', 'Body height'], 'smokeDet.z': ['吸顶标高', 'Ceiling level'],
      'fireAlarm.w': ['面板宽', 'Panel width'], 'fireAlarm.h': ['面板高', 'Panel height'], 'fireAlarm.z': ['安装高度', 'Mount height'],
      'exitLight.w': ['灯箱宽', 'Box width'], 'exitLight.h': ['灯箱高', 'Box height'], 'exitLight.z': ['安装高度', 'Mount height'],
      'fireTank.h': ['有效高度', 'Tank height'],
      'curtainWall.w': ['幕墙厚', 'Wall thickness'], 'curtainWall.h': ['幕墙高', 'Wall height'],
      'foundation.h': ['基础高', 'Foundation height'], 'foundation.z': ['基础顶标高', 'Top level'],
      'roofPv.h': ['支架高', 'Stand height'], 'roofPv.z': ['屋面标高', 'Roof level'],
      'wallClad.w': ['保温 / 饰面厚', 'Cladding thickness'], 'wallClad.h': ['饰面高', 'Cladding height'],
      'curtain.w': ['窗帘盒宽', 'Pelmet width'], 'curtain.h': ['垂高', 'Drop height'], 'curtain.z': ['盒底标高', 'Pelmet level'],
      'skirting.w': ['踢脚厚', 'Thickness'], 'skirting.h': ['踢脚高', 'Height'],
      'featureWall.w': ['墙板厚', 'Panel thickness'], 'featureWall.h': ['墙板高', 'Panel height'],
      'cornice.w': ['线脚宽', 'Cornice width'], 'cornice.h': ['线脚高', 'Cornice height'], 'cornice.z': ['顶标高', 'Top level'],
      'showerGlass.h': ['玻璃高', 'Glass height'],
      'hvacDuct.w': ['风管宽', 'Duct width'], 'hvacDuct.h': ['风管高', 'Duct height'], 'hvacDuct.z': ['管底标高', 'Base level'],
      'hvacVent.w': ['风口宽', 'Vent width'], 'hvacVent.h': ['风口高', 'Vent height'], 'hvacVent.z': ['安装标高', 'Mount level'],
      'radiator.w': ['总宽', 'Total width'], 'radiator.h': ['片高', 'Fin height'], 'radiator.z': ['离地高度', 'Base level'],
      'floorHeat.h': ['管径', 'Pipe ⌀'], 'floorHeat.z': ['埋深', 'Cover depth'], 'floorHeat.spacing': ['盘管间距', 'Coil spacing'],
      'roofPv.pitch': ['组件倾角', 'Panel tilt'], 'hvacVent.pitch': ['叶片倾角', 'Louver tilt'],
      'paSpeaker.pitch': ['号角俯仰', 'Horn tilt'], 'fountain.pitch': ['喷头仰角', 'Jet angle'],
      'curtain.pitch': ['百叶倾角', 'Slat tilt'],
      'cableTray.w': ['桥架宽', 'Tray width'], 'cableTray.h': ['桥架高', 'Tray height'], 'cableTray.z': ['底标高', 'Base level'],
      'switchgear.d': ['柜体进深', 'Cabinet depth'], 'switchgear.h': ['柜体高', 'Cabinet height'],
      'lightningRod.w': ['杆径', 'Rod ⌀'], 'lightningRod.h': ['针高', 'Rod height'], 'lightningRod.z': ['屋面标高', 'Roof level'],
      'accessCtrl.w': ['面板宽', 'Panel width'], 'accessCtrl.h': ['面板高', 'Panel height'], 'accessCtrl.z': ['安装高度', 'Mount height'],
      'paSpeaker.w': ['扬声器直径', 'Speaker ⌀'], 'paSpeaker.z': ['安装标高', 'Mount height'],
      'irBeam.w': ['立杆径', 'Post ⌀'], 'irBeam.h': ['安装高', 'Mount height'],
      'doorWinTable.w': ['表宽', 'Table width'], 'doorWinTable.d': ['表高', 'Table height'],
      'areaTable.w': ['表宽', 'Table width'], 'areaTable.d': ['表高', 'Table height'],
      'legendTable.w': ['表宽', 'Table width'], 'legendTable.d': ['表高', 'Table height'],
      'scaleBar.w': ['标尺总长', 'Bar length'], 'scaleBar.d': ['标尺高', 'Bar height'],
      'fountain.h': ['池壁高', 'Wall height'], 'fountain.n': ['喷头数', 'Nozzles'],
      'hedge.h': ['绿篱高', 'Hedge height'], 'hedge.d': ['绿篱宽', 'Hedge width'],
      'bench.w': ['座长', 'Seat length'], 'bench.d': ['座深', 'Seat depth'], 'bench.h': ['座高', 'Seat height']
    };
    const naLabel = (t, k) => { const o = NA_FLABEL[t + '.' + k], b = NA_F[k]; return o ? [tr(o[0], o[1])] : [tr(b[0], b[1])]; };
    const NA_DEF = {
      /* 消防与安全 */
      fireDoor: { zh: '防火门', en: 'Fire door', kind: 'point', act: 'open',
        def: { w: 1000, d: 220, h: 2100, z: 0, rot: 0, style: 'a', open: false, color: '#b44334' },
        opts: { style: [['a', '甲级 · 1.5h', 'Class A · 1.5h'], ['b', '乙级 · 1.0h', 'Class B · 1.0h'], ['c', '丙级 · 0.5h', 'Class C · 0.5h']] },
        chks: [['open', '门扇开启（3D 点击 / 漫游 E）', 'Door open (click / E)']],
        fields: ['w', 'h', 'z', 'rot'], tip: ['防火门：点击放置，甲乙丙级可分设；3D 点击门扇 / 漫游按 E 开合，门态写回方案可撤销。', 'Fire door: click to place; Class A/B/C; click the leaf or press E in walk to open/close.'] },
      fireShutter: { zh: '防火卷帘', en: 'Fire shutter', kind: 'line', act: 'drop',
        def: { w: 240, h: 3000, z: 2400, drop: 0, style: 'steel' },
        opts: { style: [['steel', '钢质卷帘', 'Steel shutter'], ['inorganic', '无机布卷帘', 'Inorganic fabric']] },
        fields: ['h', 'w', 'z', 'drop'], tip: ['防火卷帘：点起点、终点沿墙布置，底标高 / 卷帘高 / 下降比例可在右侧改；3D 点击帘体或漫游按 E 升降。', 'Fire shutter: click start and end; edit height / level / drop; click or press E in walk to raise/lower.'] },
      smokeDet: { zh: '烟感 / 温感探测器', en: 'Smoke / heat detector', kind: 'point', act: 'alarm',
        def: { w: 120, h: 60, z: 2800, style: 'smoke', alarm: false },
        opts: { style: [['smoke', '感烟探测器', 'Smoke detector'], ['heat', '感温探测器', 'Heat detector'], ['combo', '烟温复合', 'Combined']] },
        chks: [['alarm', '报警测试（3D 点击 / 漫游 E）', 'Alarm test (click / E)']],
        fields: ['w', 'h', 'z'], tip: ['烟感 / 温感探测器：点击吸顶放置，3D 点击或漫游按 E 切换报警测试（红灯闪烁）。', 'Smoke / heat detector: click to mount on ceiling; click or press E to test the alarm.'] },
      fireAlarm: { zh: '手报 + 声光报警器', en: 'Manual call point & strobe', kind: 'point', act: 'alarm',
        def: { w: 160, h: 220, z: 1400, rot: 0, alarm: false },
        chks: [['alarm', '报警触发（3D 点击 / 漫游 E）', 'Alarm triggered (click / E)']],
        fields: ['w', 'h', 'z', 'rot'], tip: ['手动报警按钮 + 声光报警器：点击放置，3D 点击或漫游按 E 触发 / 复位报警。', 'Manual call point with strobe: click to place; click or press E to trigger / reset.'] },
      exitLight: { zh: '应急照明 / 疏散指示', en: 'Emergency & exit light', kind: 'point', act: 'on',
        def: { w: 600, h: 220, z: 2400, rot: 0, style: 'exit', on: true },
        opts: { style: [['exit', '疏散指示牌', 'Exit sign'], ['light', '应急照明灯', 'Emergency light'], ['dual', '双向指示 + 照明', 'Dual exit + light']] },
        chks: [['on', '应急点亮（3D 点击 / 漫游 E）', 'Emergency on (click / E)']],
        fields: ['w', 'h', 'z', 'rot'], tip: ['消防应急照明灯与疏散指示牌：点击放置，3D 点击或漫游按 E 切换应急点亮。', 'Emergency light / exit sign: click to place; click or press E to toggle.'] },
      fireTank: { zh: '消防水池 / 高位水箱', en: 'Fire tank / water cistern', kind: 'rect',
        def: { w: 4000, d: 3000, h: 2000, z: 0, rot: 0, style: 'pool' },
        opts: { style: [['pool', '地下消防水池', 'Underground tank'], ['roof', '屋顶高位水箱', 'Rooftop cistern']] },
        fields: ['w', 'd', 'h', 'z', 'rot'], tip: ['消防水池 / 高位水箱：两次点击对角点；宽 / 深 / 有效高 / 底标高 / 旋转角可改，右侧显示容积。', 'Fire tank / cistern: click two opposite corners; edit size / height / level / rotation; volume shown in panel.'] },
      /* 围护与结构 */
      curtainWall: { zh: '玻璃幕墙', en: 'Curtain wall', kind: 'line',
        def: { w: 120, h: 3600, z: 0, cell: 1500, style: 'unit' },
        opts: { style: [['unit', '单元式幕墙', 'Unitized'], ['stick', '框架式幕墙', 'Stick system'], ['spider', '点支式幕墙', 'Spider glazing']] },
        fields: ['h', 'w', 'z', 'cell'], tip: ['玻璃幕墙：点起点、终点沿外墙布置，可设单元分格宽 / 高度 / 标高与结构形式。', 'Curtain wall: click start and end; edit module width / height / level / system.'] },
      foundation: { zh: '独立 / 条形基础', en: 'Foundation', kind: 'rect',
        def: { w: 1200, d: 1200, h: 600, z: -600, rot: 0, style: 'isolated' },
        opts: { style: [['isolated', '独立基础', 'Isolated footing'], ['strip', '条形基础', 'Strip footing'], ['raft', '筏板基础', 'Raft slab']] },
        fields: ['w', 'd', 'h', 'z', 'rot'], tip: ['独立 / 条形基础：两次点击对角点；可切换独立、条形、筏板，尺寸 / 高 / 顶标高 / 旋转角可改。', 'Foundation: click two opposite corners; choose isolated / strip / raft and edit size / level / rotation.'] },
      roofPv: { zh: '屋面光伏板阵列', en: 'Rooftop PV array', kind: 'rect',
        def: { w: 4000, d: 2500, h: 120, z: 2800, rows: 2, cols: 4, pitch: 25, rot: 0 },
        fields: ['w', 'd', 'z', 'h', 'rows', 'cols', 'pitch', 'rot'], tip: ['屋面光伏板阵列：两次点击对角点；行列数、组件俯仰角（倾角）、旋转角（朝向）、支架高与屋面标高可改。', 'Rooftop PV array: click two opposite corners; edit rows / columns / panel tilt / rotation / stand height.'] },
      wallClad: { zh: '外墙保温 / 饰面分格', en: 'Wall cladding', kind: 'line',
        def: { w: 80, h: 2800, z: 0, cell: 600, style: 'stone' },
        opts: { style: [['stone', '石材分格', 'Stone panels'], ['tile', '外墙砖', 'Exterior tile'], ['insul', '保温板', 'Insulation board']] },
        fields: ['h', 'w', 'z', 'cell'], tip: ['外墙保温与饰面分格：沿外墙点起点、终点；分格宽 / 厚度 / 高度 / 饰面样式可改。', 'Wall cladding: click start and end along the wall; edit module / thickness / finish.'] },
      /* 室内装修细部 */
      curtain: { zh: '窗帘 / 窗帘盒', en: 'Curtain & pelmet', kind: 'line', act: 'open',
        def: { w: 200, h: 2600, z: 2400, open: 0, pitch: 0, style: 'drape' },
        opts: { style: [['drape', '布艺窗帘', 'Fabric drape'], ['blind', '卷帘 / 百叶', 'Roller / blind'], ['box', '仅窗帘盒', 'Pelmet only']] },
        fields: ['h', 'w', 'z', 'open', 'pitch'], tip: ['窗帘 / 窗帘盒：沿窗洞点起点、终点；开合比例、百叶俯仰角与样式（布艺 / 卷帘 / 仅盒）在右侧改，3D 点击可开合。', 'Curtain & pelmet: click start and end; edit opening / slat tilt / style; click in 3D to draw.'] },
      skirting: { zh: '踢脚线', en: 'Skirting', kind: 'line',
        def: { w: 20, h: 100, z: 0, style: 'wood' },
        opts: { style: [['wood', '木质踢脚', 'Wood'], ['stone', '石材踢脚', 'Stone'], ['metal', '金属踢脚', 'Metal']] },
        fields: ['h', 'w', 'z'], tip: ['踢脚线：沿墙点起点、终点；高度 / 厚度 / 材质可改，3D 贴墙生成实体线条。', 'Skirting: click start and end along the wall; edit height / thickness / material.'] },
      featureWall: { zh: '背景墙 / 装饰墙板', en: 'Feature wall panel', kind: 'line',
        def: { w: 60, h: 2600, z: 0, cell: 600, style: 'panel' },
        opts: { style: [['panel', '护墙板', 'Wall panels'], ['slat', '格栅背景墙', 'Slatted wall'], ['stone', '石材背景墙', 'Stone wall']] },
        fields: ['h', 'w', 'z', 'cell'], tip: ['背景墙 / 装饰墙板：沿墙点起点、终点；分格宽 / 高度 / 厚度 / 样式可改。', 'Feature wall: click start and end; edit module / height / thickness / finish.'] },
      cornice: { zh: '石膏线 / 灯槽', en: 'Cornice & cove light', kind: 'line', act: 'on',
        def: { w: 120, h: 120, z: 2700, on: true, style: 'cove' },
        opts: { style: [['cove', '暗藏灯槽', 'Cove light'], ['plain', '石膏线脚', 'Plain cornice']] },
        chks: [['on', '灯带点亮（3D 点击 / 漫游 E）', 'Cove light on (click / E)']],
        fields: ['w', 'h', 'z'], tip: ['石膏线 / 灯槽：沿墙顶点起点、终点；可开合暗藏灯带，尺寸 / 标高可改。', 'Cornice / cove light: click start and end; toggle the cove light, edit size / level.'] },
      showerGlass: { zh: '淋浴玻璃隔断', en: 'Shower glass screen', kind: 'rect', act: 'open',
        def: { w: 1200, d: 900, h: 2000, z: 0, rot: 0, open: false, style: 'frame' },
        opts: { style: [['frame', '有框玻璃', 'Framed'], ['frameless', '无框玻璃', 'Frameless']] },
        chks: [['open', '淋浴门打开（3D 点击 / 漫游 E）', 'Shower door open (click / E)']],
        fields: ['w', 'd', 'h', 'z', 'rot'], tip: ['淋浴玻璃隔断：两次点击对角点；旋转角可改，3D 点击门扇或漫游按 E 开合，门态写回方案。', 'Shower screen: click two opposite corners; edit rotation; click the door or press E in walk to open.'] },
      /* 暖通与电气末端 */
      hvacDuct: { zh: '中央空调风管', en: 'HVAC duct', kind: 'line',
        def: { w: 400, h: 250, z: 2600, style: 'supply' },
        opts: { style: [['supply', '送风管', 'Supply duct'], ['return', '回风管', 'Return duct'], ['exhaust', '排风管', 'Exhaust duct']] },
        fields: ['w', 'h', 'z'], tip: ['中央空调风管：点起点、终点；管宽 / 高 / 底标高与送 / 回 / 排风类型可改，3D 带法兰与风口。', 'HVAC duct: click start and end; edit width / height / level / system.'] },
      hvacVent: { zh: '送 / 回风口', en: 'Supply / return grille', kind: 'point',
        def: { w: 300, h: 300, z: 2700, rot: 0, pitch: 0, style: 'supply' },
        opts: { style: [['supply', '送风口', 'Supply grille'], ['return', '回风口', 'Return grille'], ['linear', '条形风口', 'Linear diffuser']] },
        fields: ['w', 'h', 'z', 'rot', 'pitch'], tip: ['送 / 回风口：点击吸顶放置，尺寸 / 标高 / 旋转角 / 叶片俯仰角 / 风口类型可改。', 'Air grille: click to mount on ceiling; edit size / level / rotation / louver tilt / type.'] },
      radiator: { zh: '暖气片', en: 'Radiator', kind: 'point',
        def: { w: 900, h: 600, z: 300, rot: 0, n: 8 },
        fields: ['w', 'h', 'z', 'n', 'rot'], tip: ['暖气片：点击放置，片数 / 宽 / 高 / 离地高度可改，3D 按片数生成散热片。', 'Radiator: click to place; edit fins / width / height / base level.'] },
      floorHeat: { zh: '地暖盘管', en: 'Underfloor heating', kind: 'rect',
        def: { w: 4000, d: 3000, h: 20, z: 50, spacing: 200, rot: 0 },
        fields: ['w', 'd', 'spacing', 'h', 'z', 'rot'], tip: ['地暖盘管：两次点击对角点；盘管间距 / 管径 / 埋深 / 旋转角可改，2D 与 3D 同步画蛇形盘管。', 'Underfloor heating: click two opposite corners; edit coil spacing / pipe ⌀ / cover depth / rotation.'] },
      cableTray: { zh: '电缆桥架 / 线槽', en: 'Cable tray', kind: 'line',
        def: { w: 200, h: 100, z: 2600, style: 'tray' },
        opts: { style: [['tray', '梯式桥架', 'Ladder tray'], ['solid', '槽式线槽', 'Solid trunking'], ['mesh', '网式桥架', 'Mesh tray']] },
        fields: ['w', 'h', 'z'], tip: ['电缆桥架 / 线槽：点起点、终点；宽 / 高 / 底标高与桥架类型可改。', 'Cable tray: click start and end; edit width / height / level / type.'] },
      switchgear: { zh: '配电柜 / 变压器', en: 'Switchgear / transformer', kind: 'point', act: 'open',
        def: { w: 800, d: 600, h: 2000, z: 0, rot: 0, style: 'cabinet', open: false },
        opts: { style: [['cabinet', '配电柜', 'Switchgear cabinet'], ['transformer', '干式变压器', 'Dry transformer'], ['gen', '柴油发电机', 'Generator']] },
        chks: [['open', '柜门 / 防护门打开（3D 点击 / 漫游 E）', 'Door open (click / E)']],
        fields: ['w', 'd', 'h', 'z', 'rot'], tip: ['配电柜 / 干式变压器 / 柴油发电机：点击放置；配电柜含观察窗、指示灯、母排与断路器，干式变压器含三相环氧绕组、瓷瓶套管、冷却风机与防护栅栏，发电机含发动机、交流发电机、散热水箱与排烟消声器；3D 点击柜门或漫游按 E 开合。', 'Switchgear / dry transformer / diesel generator: click to place; detailed 3D models; click the door or press E in walk to open.'] },
      lightningRod: { zh: '避雷针与防雷接地', en: 'Lightning rod', kind: 'point',
        def: { w: 100, h: 2500, z: 2800, r: 5000 },
        fields: ['h', 'w', 'z', 'r'], tip: ['避雷针与防雷接地：点击屋面放置；针高 / 杆径 / 屋面标高 / 保护半径可改，2D 显示保护圈。', 'Lightning rod: click on the roof; edit height / rod ⌀ / level / protection radius.'] },
      accessCtrl: { zh: '门禁 / 人脸识别', en: 'Access control', kind: 'point', act: 'open',
        def: { w: 180, h: 320, z: 1400, rot: 0, style: 'face', open: false },
        opts: { style: [['face', '人脸识别', 'Face recognition'], ['card', '刷卡门禁', 'Card reader'], ['qr', '二维码门禁', 'QR reader']] },
        chks: [['open', '放行 / 开锁（3D 点击 / 漫游 E）', 'Access granted (click / E)']],
        fields: ['w', 'h', 'z', 'rot'], tip: ['门禁 / 人脸识别：点击放置，3D 点击或漫游按 E 切换放行状态（绿灯 / 红灯）。', 'Access control: click to place; click or press E to toggle granted / denied.'] },
      paSpeaker: { zh: '广播扬声器', en: 'PA speaker', kind: 'point', act: 'on',
        def: { w: 220, h: 180, z: 2700, rot: 0, pitch: 0, style: 'ceiling', on: true },
        opts: { style: [['ceiling', '吸顶喇叭', 'Ceiling speaker'], ['wall', '壁挂音箱', 'Wall speaker'], ['horn', '室外号角', 'Horn speaker']] },
        chks: [['on', '广播开启（3D 点击 / 漫游 E）', 'Broadcast on (click / E)']],
        fields: ['w', 'h', 'z', 'rot', 'pitch'], tip: ['广播扬声器：点击放置，吸顶 / 壁挂 / 号角可选；壁挂与号角可设旋转角与俯仰角，3D 点击或漫游按 E 切换广播状态。', 'PA speaker: click to place; ceiling / wall / horn; set rotation & tilt for wall / horn; click or press E to toggle.'] },
      irBeam: { zh: '周界红外对射', en: 'Perimeter IR beam', kind: 'line', act: 'alarm',
        def: { w: 120, h: 1800, z: 0, alarm: false },
        chks: [['alarm', '布防报警（3D 点击 / 漫游 E）', 'Intrusion alarm (click / E)']],
        fields: ['h', 'w', 'z'], tip: ['周界红外对射：点起点、终点成对布设；两端立杆与红外光束，3D 点击或漫游按 E 切换布防报警。', 'Perimeter IR beam: click start and end; click or press E to toggle alarm state.'] },
      /* 制图与景观 */
      doorWinTable: { zh: '门窗表', en: 'Door & window schedule', kind: 'rect', no3d: true,
        def: { w: 1800, d: 1200, h: 0, z: 0 },
        fields: ['w', 'd'], tip: ['门窗表：两次点击对角点放置，自动统计当前方案中的门、窗、洞口数量与规格，随方案实时更新（2D 专用）。', 'Door & window schedule: click two opposite corners; auto-counts openings in the plan (2D only).'] },
      areaTable: { zh: '面积明细表', en: 'Area schedule', kind: 'rect', no3d: true,
        def: { w: 1800, d: 1400, h: 0, z: 0 },
        fields: ['w', 'd'], tip: ['面积明细表：两次点击对角点放置，自动列出各房间面积与套内合计，随房间改动实时更新（2D 专用）。', 'Area schedule: click two opposite corners; lists room areas and total (2D only).'] },
      legendTable: { zh: '图例表', en: 'Legend', kind: 'rect', no3d: true,
        def: { w: 1600, d: 1000, h: 0, z: 0 },
        fields: ['w', 'd'], tip: ['图例表：两次点击对角点放置，展示墙体 / 门窗 / 柱 / 楼梯 / 管线 / 消防 / 电气常用图例（2D 专用）。', 'Legend: click two opposite corners; shows common architectural symbols (2D only).'] },
      scaleBar: { zh: '比例尺图元', en: 'Drawing scale bar', kind: 'rect', no3d: true,
        def: { w: 2000, d: 300, h: 0, z: 0 },
        fields: ['w', 'd'], tip: ['比例尺图元：两次点击对角点放置，按标尺实际长度分格并随缩放显示当前图纸比例（2D 专用）。', 'Scale bar: click two opposite corners; segmented bar with live drawing scale (2D only).'] },
      fountain: { zh: '水景 / 喷泉', en: 'Water feature / fountain', kind: 'rect', act: 'on',
        def: { w: 3000, d: 2000, h: 600, z: 0, n: 4, pitch: 0, rot: 0, on: true, style: 'jet' },
        opts: { style: [['jet', '涌泉喷头', 'Jet fountain'], ['pool', '静水景池', 'Reflecting pool'], ['cascade', '跌水叠池', 'Cascade']] },
        chks: [['on', '喷水运行（3D 点击 / 漫游 E）', 'Fountain running (click / E)']],
        fields: ['w', 'd', 'h', 'z', 'n', 'pitch', 'rot'], tip: ['水景 / 喷泉：两次点击对角点；池壁高 / 喷头数 / 喷头仰角 / 旋转角 / 样式可改，3D 点击或漫游按 E 开关喷泉水柱。', 'Fountain: click two opposite corners; edit wall height / nozzles / jet angle / rotation; click or press E in walk to toggle jets.'] },
      hedge: { zh: '绿篱 / 灌木球', en: 'Hedge / shrub', kind: 'rect',
        def: { w: 2000, d: 600, h: 900, z: 0, rot: 0, style: 'hedge' },
        opts: { style: [['hedge', '修剪绿篱', 'Trimmed hedge'], ['ball', '球形灌木', 'Topiary ball'], ['row', '灌木带', 'Shrub row']] },
        fields: ['w', 'd', 'h', 'z', 'rot'], tip: ['绿篱 / 灌木球：两次点击对角点；样式（绿篱 / 球灌木 / 灌木带）、高度与旋转角可改，3D 占位挡路。', 'Hedge / shrub: click two opposite corners; choose hedge / ball / row and edit height / rotation.'] },
      bench: { zh: '庭院座椅', en: 'Garden bench', kind: 'point',
        def: { w: 1500, d: 500, h: 450, z: 0, rot: 0, style: 'wood' },
        opts: { style: [['wood', '木质长椅', 'Wooden bench'], ['stone', '石凳', 'Stone bench'], ['metal', '金属座椅', 'Metal bench']] },
        fields: ['w', 'd', 'h', 'z', 'rot'], tip: ['庭院座椅：点击放置；木质 / 石材 / 金属可选，座长 / 座深 / 座高 / 朝向可改。', 'Garden bench: click to place; choose wood / stone / metal and edit size / heading.'] }
    };
    const NA_KEYS = Object.keys(NA_DEF);
    const NA_LINE = new Set(NA_KEYS.filter(k => NA_DEF[k].kind === 'line'));
    const NA_POINT = new Set(NA_KEYS.filter(k => NA_DEF[k].kind === 'point'));
    const NA_LINE_KEYS = NA_KEYS.filter(k => NA_DEF[k].kind === 'line');
    const NA_POINT_KEYS = NA_KEYS.filter(k => NA_DEF[k].kind === 'point');
    const NA_RECT_KEYS = NA_KEYS.filter(k => NA_DEF[k].kind === 'rect');
    const NA_NAMES = Object.fromEntries(NA_KEYS.map(k => [k, [NA_DEF[k].zh, NA_DEF[k].en]]));
    const NA_UNIT = '#c9a86b';
    const naHex = e => /^#[0-9a-fA-F]{6}$/.test(e.color || '') ? e.color : null;
    const naActTip = (t, on) => {
      const d = NA_DEF[t], f = d.act;
      if (f === 'open') return on ? d.zh + tr('已打开', ' opened') : tr('打开', 'Open ') + d.zh;
      if (f === 'drop') return on ? tr('升起', 'Raise ') + d.zh : tr('降下', 'Drop ') + d.zh;
      if (f === 'alarm') return on ? tr('复位', 'Reset ') + d.zh : tr('测试报警', 'Test ') + d.zh;
      if (f === 'on') return on ? tr('关闭', 'Turn off ') + d.zh : tr('开启', 'Turn on ') + d.zh;
      return tr('切换', 'Toggle ') + d.zh;
    };
    /* 点式新增工具落点吸附：与现有壁装 / 吸顶构件的放置语义一致 */
    function naSnapOnPlace(t, q) {
      if (['fireAlarm', 'exitLight', 'accessCtrl', 'radiator', 'hvacVent'].includes(t)) {
        const w = wallAt(q); if (w) {
          q.x = Math.round(w.x / 10) * 10; q.y = Math.round(w.y / 10) * 10;
          q.dir = Math.round(Math.atan2(w.B[1] - w.A[1], w.B[0] - w.A[0]) * 180 / Math.PI);
        }
      }
    }
    /* ---------------- 2D 符号：线性 / 点式 / 矩形 ---------------- */
    function na2DLine(e, C) {
      const { col, on, A1, B1, A2, B2, P, L, ux, uy, nx, ny, w, T } = C;
      const d = NA_DEF[e.type], f = /^#[0-9a-fA-F]{6}$/.test(e.color || '') ? e.color : null;
      const st = f || (e.type === 'fireShutter' ? '#b44334' : e.type === 'curtain' ? '#7d8fa8' : e.type === 'skirting' ? '#8a6d4b'
        : e.type === 'featureWall' ? '#9c7e5c' : e.type === 'cornice' ? '#b9aa8c' : e.type === 'hvacDuct' ? '#6f9cb2'
          : e.type === 'cableTray' ? '#c28b4a' : e.type === 'curtainWall' ? '#62a3c4' : e.type === 'wallClad' ? '#a89a82' : '#7a6a4f');
      const poly = [A1, B1, B2, A2].map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');
      const ln = (t1, s1, t2, s2, c, sw = 1, dash = '', op = 1) => {
        const p1 = P(t1, s1), p2 = P(t2, s2);
        return `<line x1="${p1[0].toFixed(1)}" y1="${p1[1].toFixed(1)}" x2="${p2[0].toFixed(1)}" y2="${p2[1].toFixed(1)}" stroke="${c}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ''} stroke-opacity="${op}" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
      };
      const hit = `<polygon points="${[P(0, -Math.max(w, 120)), P(1, -Math.max(w, 120)), P(1, Math.max(w, 120)), P(0, Math.max(w, 120))].map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="transparent" stroke="none"/>`;
      let s = hit + `<polygon points="${poly}" fill="${st}" fill-opacity="${e.type === 'curtainWall' || e.type === 'showerGlass' ? '.22' : '.16'}" stroke="${col}" stroke-width="${on ? 2 : 1.3}" vector-effect="non-scaling-stroke"/>`;
      const cell = Math.max(100, +e.cell || 600), n = Math.max(1, Math.min(80, Math.round(L / cell)));
      if (e.type === 'curtainWall' || e.type === 'wallClad' || e.type === 'featureWall') {
        const stl = e.style || (e.type === 'curtainWall' ? 'unit' : e.type === 'wallClad' ? 'stone' : 'panel');
        const nd = stl === 'tile' || stl === 'slat' || stl === 'stick' ? n * 2 : n;
        for (let i = 1; i < nd; i++) s += ln(i / nd, -w, i / nd, w, st, stl === 'slat' ? 1.6 : 1.1, '', .85);
        s += ln(0, 0, 1, 0, st, .9, '', .6);
        if (e.type === 'curtainWall') {
          s += ln(0, -w * .5, 1, -w * .5, '#d9edf6', 1, '', .7) + ln(0, w * .5, 1, w * .5, '#d9edf6', 1, '', .7);
          if (stl === 'spider') for (let i = 0; i <= n; i++) {
            const p = P(i / n, 0);
            s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${Math.max(35, w * .25).toFixed(1)}" fill="#8d959c" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
          }
        } else if (stl === 'insul') {
          for (let i = 1; i * 450 < L; i++) s += ln((i * 450 / L) % 1, -w, Math.min(1, (i * 450 / L) % 1 + w / L), w, st, .7, '', .55);
        } else if (stl === 'stone') {
          for (let i = 1; i * 700 < L; i++) s += ln(i * 700 / L, -w * .5, i * 700 / L, w * .5, st, .8, '', .5);
        }
      } else if (e.type === 'fireShutter') {
        const drop = Math.max(0, Math.min(100, +e.drop || 0)) / 100;
        s += `<polygon points="${[P(0, -w * (1 - drop * .7)), P(1, -w * (1 - drop * .7)), P(1, w * (1 - drop * .7)), P(0, w * (1 - drop * .7))].map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="#d6d2c8" fill-opacity=".75" stroke="${st}" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
        for (let i = 1; i * (e.style === 'inorganic' ? 400 : 250) < L; i++) {
          const tt = i * (e.style === 'inorganic' ? 400 : 250) / L;
          s += e.style === 'inorganic'
            ? ln(tt, -w * .85, tt, w * .85, st, .9, '80 60', .6)
            : ln(tt, -w, tt, w, st, .8, '', .55);
        }
        if (drop > 0) s += ln(0, 0, 1, 0, '#b44334', 2.4, '120 80');
      } else if (e.type === 'curtain') {
        const open = Math.max(0, Math.min(100, +e.open || 0)) / 100 * .45, stl = e.style || 'drape';
        s += ln(0, -w, 1, -w, '#5f5347', 2) + ln(0, w, 1, w, '#5f5347', 2);
        if (stl === 'box') s += ln(0, 0, 1, 0, st, 1.2, '', .7);
        else if (stl === 'blind') {
          const slats = Math.max(3, Math.round(L / 200));
          for (let i = 1; i < slats; i++) s += ln(i / slats, -w * .85, i / slats, w * .85, st, 1.1, '', .85);
        } else {
          const folds = Math.max(4, Math.round(L / 140));
          for (let i = 0; i <= folds; i++) {
            const t = i / folds;
            if (t > .5 - open && t < .5 + open) continue;
            s += ln(t, -w * .85, t, w * .85, st, 1, '', .8);
          }
        }
      } else if (e.type === 'skirting') {
        const stl = e.style || 'wood';
        s += ln(0, -w * .35, 1, -w * .35, st, 1.2) + ln(0, w * .35, 1, w * .35, st, 1.2);
        if (stl === 'stone') s += ln(0, -w * .5, 1, w * .5, st, .8, '', .7);
        else if (stl === 'metal') s += ln(0, 0, 1, 0, '#c2cbd2', 1.6, '140 80');
      } else if (e.type === 'cornice') {
        if ((e.style || 'cove') === 'cove') s += ln(0, 0, 1, 0, e.on !== false ? '#ffe08a' : st, e.on !== false ? 2.6 : 1.4, e.on !== false ? '' : '120 80');
        else s += ln(0, -w * .3, 1, -w * .3, st, 1.3) + ln(0, w * .3, 1, w * .3, st, 1.3);
        for (let i = 1; i * 600 < L; i++) s += ln(i * 600 / L, -w, i * 600 / L, w, st, .8, '', .5);
      } else if (e.type === 'hvacDuct' || e.type === 'cableTray') {
        for (let i = 1; i * 1200 < L; i++) s += ln(i * 1200 / L, -w, i * 1200 / L, w, st, 1.2, '', .7);
        if (e.type === 'cableTray') {
          const stl = e.style || 'tray';
          if (stl === 'tray') s += ln(0, -w * .45, 1, -w * .45, st, .9, '160 120') + ln(0, w * .45, 1, w * .45, st, .9, '160 120');
          else if (stl === 'solid') s += ln(0, -w * .45, 1, -w * .45, st, 2) + ln(0, w * .45, 1, w * .45, st, 2);
          else for (let i = 1; i * 350 < L; i++) s += ln(i * 350 / L, -w * .45, i * 350 / L, w * .45, st, .7, '', .65);
        } else {
          s += `<circle cx="${P(.5, 0)[0].toFixed(1)}" cy="${P(.5, 0)[1].toFixed(1)}" r="${Math.max(60, w * .35).toFixed(1)}" fill="#e8f2f6" stroke="${st}" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
          const dlabel = e.style === 'return' ? '回风' : e.style === 'exhaust' ? '排风' : '送风';
          s += T((A1[0] + B2[0]) / 2, (A1[1] + B2[1]) / 2 + 130, dlabel, st, 150);
        }
      } else if (e.type === 'irBeam') {
        const a1 = P(0, 0), a2 = P(1, 0);
        s += `<circle cx="${a1[0].toFixed(1)}" cy="${a1[1].toFixed(1)}" r="${Math.max(70, w)}" fill="${st}" stroke="${col}" stroke-width="1.2" vector-effect="non-scaling-stroke"/>
          <circle cx="${a2[0].toFixed(1)}" cy="${a2[1].toFixed(1)}" r="${Math.max(70, w)}" fill="${st}" stroke="${col}" stroke-width="1.2" vector-effect="non-scaling-stroke"/>
          <line x1="${a1[0].toFixed(1)}" y1="${a1[1].toFixed(1)}" x2="${a2[0].toFixed(1)}" y2="${a2[1].toFixed(1)}" stroke="${e.alarm ? '#e5484d' : '#3cc46e'}" stroke-width="${e.alarm ? 2.6 : 1.4}" stroke-dasharray="180 90" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
      }
      const nl = e.type === 'curtain' && e.style === 'box' ? ' 仅窗帘盒'
        : e.type === 'curtain' && e.style === 'blind' ? ` 百叶${e.pitch ? ` ${Math.round(e.pitch)}°` : ''}` : '';
      return s + (ui.layers.notes === false ? '' : T((A1[0] + B2[0]) / 2, (A1[1] + B2[1]) / 2 - 130, d.zh + nl, col, 170));
    }
    function na2DPoint(e, col, on, T) {
      const d = NA_DEF[e.type], f = naHex(e), x = e.x, y = e.y;
      const r = Math.max(90, (+e.w || 100) / 2), a = ((+e.rot || +e.dir || 0) % 360) * Math.PI / 180;
      const ca = Math.cos(a), sa = Math.sin(a);
      const rotP = (dx, dy) => `${(x + dx * ca - dy * sa).toFixed(1)},${(y + dx * sa + dy * ca).toFixed(1)}`;
      const rect = (ww, dd, stroke, fill, op = .2, sw = 1.3) => `<polygon points="${rotP(-ww / 2, -dd / 2)} ${rotP(ww / 2, -dd / 2)} ${rotP(ww / 2, dd / 2)} ${rotP(-ww / 2, dd / 2)}" fill="${fill}" fill-opacity="${op}" stroke="${stroke}" stroke-width="${sw}" vector-effect="non-scaling-stroke"/>`;
      const circ = (rr, stroke, fill, op = .16, sw = 1.3) => `<circle cx="${x}" cy="${y}" r="${rr.toFixed(1)}" fill="${fill}" fill-opacity="${op}" stroke="${stroke}" stroke-width="${sw}" vector-effect="non-scaling-stroke"/>`;
      const hit = `<circle cx="${x}" cy="${y}" r="${Math.max(140, r * 1.5).toFixed(1)}" fill="transparent" stroke="none"/>`;
      let s = hit;
      if (e.type === 'fireDoor') {
        const ww = Math.max(300, +e.w || 1000), dd = Math.max(120, +e.d || 220), gr = e.style || 'a';
        s += rect(ww, dd, col, f || '#b44334', gr === 'a' ? .34 : gr === 'b' ? .24 : .14, on ? 2 : 1.4);
        if (gr === 'a') s += rect(ww * .86, dd * .58, col, f || '#b44334', .14, .9);
        const hx = x - ww / 2 * ca, hy = y - ww / 2 * sa;
        const tipx = e.open ? hx + ww * Math.cos(a + 1.25) : x + ww / 2 * ca, tipy = e.open ? hy + ww * Math.sin(a + 1.25) : y + ww / 2 * sa;
        s += `<line x1="${hx.toFixed(1)}" y1="${hy.toFixed(1)}" x2="${tipx.toFixed(1)}" y2="${tipy.toFixed(1)}" stroke="${f || '#b44334'}" stroke-width="2.4" vector-effect="non-scaling-stroke" pointer-events="none"/>
          <circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="30" fill="${f || '#b44334'}" stroke="#fff" stroke-width="8" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        if (gr === 'a') s += circ(38, col, f || '#b44334', .6, 1);
        s += T(x, y + dd / 2 + 130, `${({ a: '甲', b: '乙', c: '丙' })[gr] || '甲'}${e.open ? '·开' : ''}`, col, 170);
        return s;
      }
      if (e.type === 'smokeDet') {
        const st = e.style || 'smoke';
        s += circ(r, col, f || '#d94b3e', e.alarm ? .55 : .22, on ? 2 : 1.3);
        if (st === 'heat') {
          const d1 = r * .46;
          s += `<polygon points="${rotP(-d1, 0)} ${rotP(0, -d1)} ${rotP(d1, 0)} ${rotP(0, d1)}" fill="#e5484d" fill-opacity=".75" stroke="${col}" stroke-width="1.3" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        } else {
          s += circ(r * .55, '#7d8489', '#fff', .8, 1);
          for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2; s += `<line x1="${(x + Math.cos(t) * r * .6).toFixed(1)}" y1="${(y + Math.sin(t) * r * .6).toFixed(1)}" x2="${(x + Math.cos(t) * r * 1.25).toFixed(1)}" y2="${(y + Math.sin(t) * r * 1.25).toFixed(1)}" stroke="${e.alarm ? '#e5484d' : col}" stroke-width="1.3" vector-effect="non-scaling-stroke" pointer-events="none"/>`; }
          if (st === 'combo') s += circ(r * .84, '#e5484d', '#e5484d', 0, 1.2);
        }
        if (e.alarm) s += circ(r * 1.55, '#e5484d', '#e5484d', .05, 2);
        return s + (ui.layers.notes === false ? '' : T(x, y - r * 1.8, st === 'heat' ? '温感' : st === 'combo' ? '烟温' : '烟感', col, 160));
      }
      if (e.type === 'fireAlarm') {
        s += rect(Math.max(140, e.w || 160), Math.max(180, e.h || 220), col, f || '#d94b3e', e.alarm ? .55 : .25, on ? 2 : 1.3);
        s += `<circle cx="${x}" cy="${y - 35}" r="${Math.max(30, r * .45).toFixed(1)}" fill="${e.alarm ? '#ff5548' : '#e5484d'}" stroke="#fff" stroke-width="8" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        return s + (ui.layers.notes === false ? '' : T(x, y + r * 1.6, e.alarm ? '报警' : '手报', col, 160));
      }
      if (e.type === 'exitLight') {
        const ww = Math.max(400, e.w || 600), dd = Math.max(140, e.h || 220), st = e.style || 'exit';
        s += rect(ww, dd, col, f || (e.on !== false ? '#2e8b57' : '#8a9198'), .3, on ? 2 : 1.3);
        if (st === 'light') {
          const lr = Math.max(30, dd * .26);
          [-ww * .3, ww * .3].forEach(lx => {
            s += `<circle cx="${(x + lx).toFixed(1)}" cy="${y.toFixed(1)}" r="${lr.toFixed(1)}" fill="#e8f7ee" fill-opacity=".9" stroke="${col}" stroke-width="1.4" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
          });
        } else {
          const ax = x - ww * .3, ay = y, al = ww * .58, ah = Math.min(90, dd * .38);
          s += `<line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${(ax + al).toFixed(1)}" y2="${ay.toFixed(1)}" stroke="#fff" stroke-width="2.2" vector-effect="non-scaling-stroke" pointer-events="none"/>
            <path d="M ${(ax + al - ah).toFixed(1)} ${(ay - ah * .7).toFixed(1)} L ${(ax + al).toFixed(1)} ${ay.toFixed(1)} L ${(ax + al - ah).toFixed(1)} ${(ay + ah * .7).toFixed(1)}" fill="none" stroke="#fff" stroke-width="2.2" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        }
        if (st === 'dual') {
          const lr = Math.max(25, dd * .2);
          s += `<circle cx="${(x + ww * .38).toFixed(1)}" cy="${y.toFixed(1)}" r="${lr.toFixed(1)}" fill="#e8f7ee" stroke="${col}" stroke-width="1.2" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        }
        return s + (ui.layers.notes === false ? '' : T(x, y, st === 'light' ? '应急照明' : st === 'dual' ? '疏散+照明' : '→ 疏散', e.on !== false ? '#146c43' : '#6b7280', Math.min(180, ww / Math.max(3, st === 'light' ? 2 : 4))));
      }
      if (e.type === 'hvacVent') {
        const ww = Math.max(200, e.w || 300), dd = Math.max(200, e.h || 300), stl = e.style || 'supply';
        const sl = stl === 'linear' ? dd * .3 : dd;
        s += rect(ww, sl, col, f || '#6f9cb2', .2, on ? 2 : 1.3);
        if (stl === 'return') {
          s += rect(ww * .78, sl * .66, col, '#8d959c', .12, 1);
          for (let i = -3; i <= 3; i++) s += `<line x1="${(x + i * ww * .11 * ca - sl * .38 * sa).toFixed(1)}" y1="${(y + i * ww * .11 * sa + sl * .38 * ca).toFixed(1)}" x2="${(x + i * ww * .11 * ca + sl * .38 * sa).toFixed(1)}" y2="${(y + i * ww * .11 * sa - sl * .38 * ca).toFixed(1)}" stroke="${col}" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        } else {
          for (let i = -2; i <= 2; i++) s += `<line x1="${(x + i * ww * .15 * ca - sl * .42 * sa).toFixed(1)}" y1="${(y + i * ww * .15 * sa + sl * .42 * ca).toFixed(1)}" x2="${(x + i * ww * .15 * ca + sl * .42 * sa).toFixed(1)}" y2="${(y + i * ww * .15 * sa - sl * .42 * ca).toFixed(1)}" stroke="${col}" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        }
        return s + (ui.layers.notes === false ? '' : T(x, y + dd / 2 + 130, (stl === 'return' ? '回风' : stl === 'linear' ? '条形风口' : '送风') + (e.pitch ? ` ${Math.round(e.pitch)}°` : ''), col, 160));
      }
      if (e.type === 'radiator') {
        const ww = Math.max(300, e.w || 900), dd = Math.max(120, e.d || 140), n = Math.max(2, Math.min(24, +e.n || 8));
        s += rect(ww, dd, col, f || '#b98a62', .18, on ? 2 : 1.3);
        for (let i = 0; i < n; i++) { const dx = -ww / 2 + (i + .5) * ww / n; s += `<line x1="${(x + dx * ca - dd * .45 * sa).toFixed(1)}" y1="${(y + dx * sa + dd * .45 * ca).toFixed(1)}" x2="${(x + dx * ca + dd * .45 * sa).toFixed(1)}" y2="${(y + dx * sa - dd * .45 * ca).toFixed(1)}" stroke="${col}" stroke-width="1.2" vector-effect="non-scaling-stroke" pointer-events="none"/>`; }
        return s + (ui.layers.notes === false ? '' : T(x, y + dd / 2 + 130, `暖气片 ${n}片`, col, 160));
      }
      if (e.type === 'switchgear') {
        const ww = Math.max(300, e.w || 800), dd = Math.max(300, e.d || 600), stl = e.style || 'cabinet';
        const fc = f || (stl === 'transformer' ? '#8b9298' : stl === 'gen' ? '#c2a23d' : '#5c646b');
        const seg = (dx1, dy1, dx2, dy2, c = col, sw = 1, dash = '') => {
          const a = rotP(dx1, dy1).split(','), b = rotP(dx2, dy2).split(',');
          return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ''} vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        };
        const dot = (dx, dy, rr, fill, op = .65) => {
          const p = rotP(dx, dy).split(',');
          return `<circle cx="${p[0]}" cy="${p[1]}" r="${rr.toFixed(1)}" fill="${fill}" fill-opacity="${op}" stroke="${col}" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        };
        s += rect(ww, dd, col, fc, .22, on ? 2 : 1.4);
        if (stl === 'transformer') {
          [-ww * .28, 0, ww * .28].forEach(dx => s += dot(dx, 0, Math.max(30, Math.min(ww, dd) * .13), '#b87844', .5));
          const box = (dx, dy, bw, bd, stroke, fill, op = .2, sw = 1) =>
            `<polygon points="${rotP(dx - bw / 2, dy - bd / 2)} ${rotP(dx + bw / 2, dy - bd / 2)} ${rotP(dx + bw / 2, dy + bd / 2)} ${rotP(dx - bw / 2, dy + bd / 2)}" fill="${fill}" fill-opacity="${op}" stroke="${stroke}" stroke-width="${sw}" vector-effect="non-scaling-stroke"/>`;
          [-dd * .18, dd * .18].forEach(dy => {
            [-ww * .28, 0, ww * .28].forEach(dx => s += box(dx, dy, ww * .06, dd * .06, col, '#e4e8ea', .9, .8));
          });
          for (let i = 1; i < 8; i++) s += seg(-ww * .42 + i * ww * .12, dd * .36, -ww * .42 + i * ww * .12, dd * .46, col, .8);
        } else if (stl === 'gen') {
          s += seg(-ww * .02, -dd * .44, -ww * .02, dd * .44, col, 1.3);
          for (let i = 1; i < 6; i++) s += seg(-ww * .42 + i * ww * .07, -dd * .34, -ww * .42 + i * ww * .07, dd * .34, col, .8);
          s += rect(ww * .42, dd * .7, col, '#a9d8ea', .35, 1);
          s += dot(-ww * .3, -dd * .3, Math.max(30, dd * .08), '#4a5258', .9);
          s += seg(-ww * .3, -dd * .3, -ww * .3, -dd * .5, col, 1.6);
        } else {
          /* 柜内布置：三相母排 / 主断路器 / 仪表 / 端子排（开门时以实线显示，关门时透过观察窗可见轮廓） */
          const inner = e.open ? col : '#7d8890';
          for (let i = 0; i < 3; i++) s += seg(-ww * .36, -dd * .34 + i * dd * .07, ww * .36, -dd * .34 + i * dd * .07, ['#e8b530', '#3cc46e', '#e5484d'][i], e.open ? 1.4 : .8);
          for (let i = -1; i <= 1; i++) s += `<polygon points="${rotP(i * ww * .24 - ww * .075, -dd * .08)} ${rotP(i * ww * .24 + ww * .075, -dd * .08)} ${rotP(i * ww * .24 + ww * .075, dd * .1)} ${rotP(i * ww * .24 - ww * .075, dd * .1)}" fill="#2b3238" fill-opacity="${e.open ? .55 : .22}" stroke="${inner}" stroke-width=".8" vector-effect="non-scaling-stroke"/>`;
          s += rect(ww * .88, dd * .13, '#d9dde0', '#d9dde0', .9, 1);
          s += rect(ww * .7, dd * .11, col, '#a9d8ea', .5, 1);
          s += dot(ww * .34, -dd * .2, Math.max(18, dd * .04), '#3cc46e', .95);
          s += dot(ww * .34, -dd * .06, Math.max(18, dd * .04), '#e5484d', .95);
          for (let i = 0; i < 4; i++) s += seg(-ww * .3, dd * .2 + i * dd * .05, ww * .3, dd * .2 + i * dd * .05, col, .8);
        }
        if (e.open) s += seg(-ww / 2, dd / 2, -ww / 2 - dd * .85 * sa, dd / 2 + dd * .85 * ca, col, 2);
        return s + (ui.layers.notes === false ? '' : T(x, y + dd / 2 + 130, ({ cabinet: '配电柜', transformer: '干式变压器', gen: '柴油发电机' })[stl], col, 170));
      }
      if (e.type === 'lightningRod') {
        const rr = Math.max(400, +e.r || 5000);
        s += circ(rr, '#5b8ba3', '#5b8ba3', .04, 1) + circ(r, col, f || '#7d8489', .3, on ? 2 : 1.4);
        for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; s += `<line x1="${(x + Math.cos(t) * r).toFixed(1)}" y1="${(y + Math.sin(t) * r).toFixed(1)}" x2="${(x + Math.cos(t) * r * 1.5).toFixed(1)}" y2="${(y + Math.sin(t) * r * 1.5).toFixed(1)}" stroke="${col}" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`; }
        return s + (ui.layers.notes === false ? '' : T(x, y - rr * .55, `避雷针 R${(rr / 1000).toFixed(1)}m`, col, 170));
      }
      if (e.type === 'accessCtrl') {
        const ww = Math.max(140, e.w || 180), hh = Math.max(200, e.h || 320), stl = e.style || 'face';
        s += rect(ww, hh, col, f || '#4c8fbf', .28, on ? 2 : 1.3);
        if (stl === 'face') s += rect(ww * .68, hh * .3, col, '#182a38', .85, 1) + circ(Math.max(20, r * .16), col, '#7fb2cc', .9, 1);
        else if (stl === 'card') s += rect(ww * .62, hh * .1, col, '#182a38', .9, 1) + rect(ww * .42, hh * .14, col, '#d9dde0', .7, .9);
        else {
          const qr = Math.min(ww, hh) * .42, qd = qr * .2;
          s += rect(qr, qr, col, '#fff', .92, 1);
          for (let i = -1; i <= 1; i++) {
            const dx = i * qr * .28, dy = i * qr * .22;
            s += `<polygon points="${rotP(dx - qd / 2, dy - qd / 2)} ${rotP(dx + qd / 2, dy - qd / 2)} ${rotP(dx + qd / 2, dy + qd / 2)} ${rotP(dx - qd / 2, dy + qd / 2)}" fill="#182a38" fill-opacity=".9" stroke="none" pointer-events="none"/>`;
          }
        }
        s += circ(Math.max(25, r * .32), e.open ? '#3cc46e' : '#e5484d', e.open ? '#3cc46e' : '#e5484d', .95, 1);
        return s + (ui.layers.notes === false ? '' : T(x, y + r * 1.6, e.open ? '已放行' : (stl === 'face' ? '人脸门禁' : stl === 'card' ? '刷卡门禁' : '二维码门禁'), col, 160));
      }
      if (e.type === 'paSpeaker') {
        const stl = e.style || 'ceiling';
        if (stl === 'ceiling') {
          s += circ(r, col, f || '#7a8c99', .22, on ? 2 : 1.3) + circ(r * .62, col, '#fff', .9, 1);
          for (let i = 1; i <= 2; i++) s += circ(r * (1 + i * .25), e.on !== false ? '#c28b4a' : '#9aa1a8', '#c28b4a', 0, 1);
        } else if (stl === 'horn') {
          const hw = r * 2, hd = r * 1.35;
          s += `<polygon points="${rotP(-hw * .5, -hd * .35)} ${rotP(hw * .5, -hd * .35)} ${rotP(hw * .25, hd * .5)} ${rotP(-hw * .25, hd * .5)}" fill="${f || '#7a8c99'}" fill-opacity=".3" stroke="${col}" stroke-width="${on ? 2 : 1.3}" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
          const p1 = rotP(0, -hd * .35).split(','), p2 = rotP(0, hd * .5).split(',');
          s += `<line x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}" stroke="${col}" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        } else {
          s += rect(r * 2, r * 1.3, col, f || '#7a8c99', .28, on ? 2 : 1.3) + rect(r * 1.4, r * .7, col, '#fff', .85, 1);
        }
        return s + (ui.layers.notes === false ? '' : T(x, y + r * 1.7, '广播' + (e.pitch ? ` ${Math.round(e.pitch)}°` : ''), col, 160));
      }
      if (e.type === 'bench') {
        const ww = Math.max(600, e.w || 1500), dd = Math.max(300, e.d || 500), stl = e.style || 'wood';
        s += rect(ww, dd, col, f || (stl === 'stone' ? '#c6c0b4' : stl === 'metal' ? '#7f8a92' : '#8a6d4b'), .28, on ? 2 : 1.3) + rect(ww, dd * .22, col, f || '#8a6d4b', .45, 1);
        if (stl === 'wood') for (let i = 1; i < 5; i++) {
          const bx = (x - ww / 2 + i * ww / 5).toFixed(1);
          s += `<line x1="${bx}" y1="${(y - dd / 2).toFixed(1)}" x2="${bx}" y2="${(y + dd / 2).toFixed(1)}" stroke="${col}" stroke-width=".9" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        }
        else if (stl === 'metal') s += `<line x1="${(x - ww / 2).toFixed(1)}" y1="${(y - dd * .1).toFixed(1)}" x2="${(x + ww / 2).toFixed(1)}" y2="${(y - dd * .1).toFixed(1)}" stroke="#d6dde2" stroke-width="1.5" stroke-dasharray="90 50" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        return s + (ui.layers.notes === false ? '' : T(x, y + dd / 2 + 130, '座椅', col, 160));
      }
      return s + circ(r, col, f || '#7a6a4f', .2, on ? 2 : 1.3) + (ui.layers.notes === false ? '' : T(x, y - r * 1.5, d.zh, col, 160));
    }
    /* 2D 矩形与图纸表格：表格类直接统计 state，随方案实时更新 */
    function na2DTable(e, col, on, T) {
      const x0 = e.x - e.w / 2, y0 = e.y - e.d / 2, w = e.w, d = e.d, fs = Math.max(80, Math.min(190, d / 11));
      const rows = [];
      if (e.type === 'doorWinTable') {
        const cnt = {};
        (state.openings || []).forEach(o => { const k = o.kind || 'door'; cnt[k] = (cnt[k] || 0) + 1; });
        const names = { door: '房门', dble: '双开门', zimu: '子母门', sd: '推拉门', fold: '折叠门', slid: '落地推拉门', auto: '自动门', roller: '卷帘门', elev: '电梯门', win: '窗户', hwin: '高窗', swin: '推拉窗', fwin: '落地窗', dwin: '门连窗', bay: '飘窗', louver: '百叶窗', cwin: '圆窗', strip: '带形窗', arch: '拱形门洞', yak: '垭口', hole: '预留洞', venthole: '排风口' };
        rows.push([tr('类型', 'Type'), tr('数量', 'Qty')]);
        Object.keys(cnt).forEach(k => rows.push([names[k] || k, String(cnt[k])]));
        if (rows.length < 2) rows.push([tr('暂无门窗', 'No openings'), '0']);
      } else if (e.type === 'areaTable') {
        rows.push([tr('房间', 'Room'), tr('面积 m²', 'Area m²')]);
        const rs = allRooms().filter(r => r.counted !== false && state.rooms[r.id]);
        rs.forEach(r => rows.push([state.rooms[r.id].name || r.name || '', area(r.poly).toFixed(2)]));
        const tot = rs.reduce((a, r) => a + area(r.poly), 0);
        rows.push([tr('套内合计', 'Total'), tot.toFixed(2)]);
      } else if (e.type === 'legendTable') {
        rows.push([tr('图例', 'Symbol'), tr('说明', 'Description')]);
        [['#a7a195', tr('墙体', 'Wall')], ['#b5653a', tr('门开启', 'Door swing')], ['#7fb2cc', tr('窗户', 'Window')],
         ['#8f897d', tr('柱 / 构造柱', 'Column')], ['#8a9aa8', tr('楼梯', 'Stair')], ['#2a667c', tr('给排水', 'Plumbing')],
         ['#b5544a', tr('消防', 'Fire')], ['#c28b4a', tr('电气 / 桥架', 'Electrical')]].forEach(r => rows.push(r));
      } else if (e.type === 'scaleBar') {
        const seg = 4, sw = w / seg, hh = Math.min(120, d * .45);
        let s = `<rect x="${x0}" y="${y0}" width="${w}" height="${d}" fill="#fff" fill-opacity=".7" stroke="${col}" stroke-width="${on ? 2 : 1.2}" vector-effect="non-scaling-stroke"/>`;
        for (let i = 0; i < seg; i++) s += `<rect x="${x0 + i * sw}" y="${y0 + d * .28}" width="${sw}" height="${hh}" fill="${i % 2 ? '#fff' : '#3f3a33'}" stroke="#3f3a33" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
        for (let i = 0; i <= seg; i++) s += `<text x="${(x0 + i * sw).toFixed(1)}" y="${(y0 + d * .18).toFixed(1)}" font-size="${Math.max(70, fs * .65)}" text-anchor="middle" fill="#3f3a33" pointer-events="none">${(i * sw / 1000).toFixed(sw < 1000 ? 1 : 0)}m</text>`;
        const sc = view?.s ? Math.round(1 / (view.s * .0254)) : 0;   // 屏幕 px/mm → 1:n（近似按 96dpi）
        return s + `<text x="${e.x}" y="${y0 + d * .92}" font-size="${Math.max(70, fs * .7)}" text-anchor="middle" fill="#3f3a33" pointer-events="none">${tr('比例', 'Scale')} 1:${sc || '—'}</text>`;
      }
      const maxR = Math.max(2, Math.floor((d - 80) / fs));
      const show = rows.slice(0, maxR);
      let s = `<rect x="${x0}" y="${y0}" width="${w}" height="${d}" fill="#fffdf8" fill-opacity=".94" stroke="${col}" stroke-width="${on ? 2 : 1.2}" vector-effect="non-scaling-stroke"/>
        <rect x="${x0}" y="${y0}" width="${w}" height="${fs * 1.4}" fill="#efe9dc" fill-opacity=".9" stroke="none" pointer-events="none"/>
        <text x="${e.x}" y="${(y0 + fs * .7).toFixed(1)}" font-size="${fs}" text-anchor="middle" dominant-baseline="central" fill="#4a4238" font-weight="600" pointer-events="none">${naLabel(e.type, 'w') && NA_DEF[e.type].zh}</text>`;
      const rh = (d - fs * 1.4) / Math.max(1, show.length);
      show.forEach((r, i) => {
        const yy = y0 + fs * 1.4 + i * rh;
        s += `<line x1="${x0}" y1="${yy.toFixed(1)}" x2="${x0 + w}" y2="${yy.toFixed(1)}" stroke="#d6d0c3" stroke-width=".8" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        s += `<text x="${(x0 + w * .08).toFixed(1)}" y="${(yy + rh / 2).toFixed(1)}" font-size="${Math.min(fs * .85, rh * .72).toFixed(1)}" dominant-baseline="central" fill="#4a4238" pointer-events="none">${esc(String(r[0]))}</text>`;
        s += `<text x="${(x0 + w * .92).toFixed(1)}" y="${(yy + rh / 2).toFixed(1)}" font-size="${Math.min(fs * .85, rh * .72).toFixed(1)}" text-anchor="end" dominant-baseline="central" fill="#4a4238" pointer-events="none">${esc(String(r[1]))}</text>`;
      });
      return s;
    }
    function na2DRect(e, col, on, T) {
      if (NA_DEF[e.type].no3d) return na2DTable(e, col, on, T);
      const x0 = e.x - e.w / 2, y0 = e.y - e.d / 2, w = e.w, d = e.d, f = naHex(e);
      const rr = (dx, dy, ww, dd, fill, op, st, sw = 1) => {
        const p = [[-ww / 2, -dd / 2], [ww / 2, -dd / 2], [ww / 2, dd / 2], [-ww / 2, dd / 2]]
          .map(([a, b]) => `${(e.x + dx + a).toFixed(1)},${(y0 + d / 2 + dy + b).toFixed(1)}`).join(' ');
        return `<polygon points="${p}" fill="${fill}" fill-opacity="${op}" stroke="${st}" stroke-width="${sw}" vector-effect="non-scaling-stroke"/>`;
      };
      let s = `<rect x="${x0}" y="${y0}" width="${w}" height="${d}" fill="${f || '#7a6a4f'}" fill-opacity="${e.type === 'showerGlass' ? '.14' : '.16'}" stroke="${col}" stroke-width="${on ? 2 : 1.3}" vector-effect="non-scaling-stroke"/>`;
      if (e.type === 'foundation') {
        const stl = e.style || 'isolated';
        if (stl === 'raft') {
          s += `<rect x="${x0 + 60}" y="${y0 + 60}" width="${Math.max(100, w - 120)}" height="${Math.max(100, d - 120)}" fill="${col}" fill-opacity=".14" stroke="${col}" stroke-width="1.2" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
          for (let i = 1; i < 4; i++) s += `<line x1="${(x0 + i * w / 4).toFixed(1)}" y1="${y0 + 60}" x2="${(x0 + i * w / 4).toFixed(1)}" y2="${y0 + d - 60}" stroke="${col}" stroke-width=".8" stroke-dasharray="60 60" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        } else {
          s += `<rect x="${x0 + Math.min(120, w * .12)}" y="${y0 + Math.min(120, d * .12)}" width="${Math.max(100, w - Math.min(240, w * .24))}" height="${Math.max(100, d - Math.min(240, d * .24))}" fill="none" stroke="${col}" stroke-width="1" stroke-dasharray="90 60" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
          if (stl === 'strip') s += `<line x1="${x0}" y1="${e.y}" x2="${x0 + w}" y2="${e.y}" stroke="${col}" stroke-width="1.2" stroke-dasharray="120 80" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        }
      } else if (e.type === 'roofPv') {
        const rows = Math.max(1, Math.min(12, Math.round(+e.rows || 2))), cols = Math.max(1, Math.min(12, Math.round(+e.cols || 4)));
        const cw = w / cols, cd = d / rows, gap = Math.min(60, Math.min(cw, cd) * .07), pv = f || '#1d3d63';
        for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
          const px = x0 + j * cw + gap / 2, py = y0 + i * cd + gap / 2, pw = cw - gap, pd = cd - gap;
          s += `<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="${pd.toFixed(1)}" fill="${pv}" fill-opacity=".42" stroke="#2f6ea3" stroke-width="1.1" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
          for (let a = 1; a <= 2; a++) s += `<line x1="${(px + a * pw / 3).toFixed(1)}" y1="${py.toFixed(1)}" x2="${(px + a * pw / 3).toFixed(1)}" y2="${(py + pd).toFixed(1)}" stroke="#b9d6ea" stroke-width=".55" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
          for (let b = 1; b <= 2; b++) s += `<line x1="${px.toFixed(1)}" y1="${(py + b * pd / 3).toFixed(1)}" x2="${(px + pw).toFixed(1)}" y2="${(py + b * pd / 3).toFixed(1)}" stroke="#b9d6ea" stroke-width=".55" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
          if (j === 0) {
            const ax = px + pw * .5, ay1 = py + pd * .26, ay2 = py + pd * .74, ah = Math.min(55, pd * .14);
            s += `<line x1="${ax.toFixed(1)}" y1="${ay1.toFixed(1)}" x2="${ax.toFixed(1)}" y2="${ay2.toFixed(1)}" stroke="#e8f4ff" stroke-width=".9" vector-effect="non-scaling-stroke" pointer-events="none"/>`
              + `<path d="M ${(ax - ah * .55).toFixed(1)} ${(ay2 - ah).toFixed(1)} L ${ax.toFixed(1)} ${ay2.toFixed(1)} L ${(ax + ah * .55).toFixed(1)} ${(ay2 - ah).toFixed(1)}" fill="none" stroke="#e8f4ff" stroke-width=".9" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
          }
        }
      } else if (e.type === 'fireTank') {
        const roof = (e.style || 'pool') === 'roof';
        if (roof) {
          [[x0 + 120, y0 + 120], [x0 + w - 120, y0 + 120], [x0 + 120, y0 + d - 120], [x0 + w - 120, y0 + d - 120]]
            .forEach(([cx, cy]) => s += `<rect x="${(cx - 55).toFixed(1)}" y="${(cy - 55).toFixed(1)}" width="110" height="110" fill="#8d959c" stroke="#5a6268" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`);
          s += `<rect x="${x0 + 80}" y="${y0 + 80}" width="${Math.max(60, w - 160)}" height="${Math.max(60, d - 160)}" fill="#6fa3bd" fill-opacity=".25" stroke="#4a7fb5" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        } else {
          s += `<rect x="${x0 + 80}" y="${y0 + 80}" width="${Math.max(60, w - 160)}" height="${Math.max(60, d - 160)}" fill="none" stroke="#4a7fb5" stroke-width="1.2" stroke-dasharray="90 60" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
          s += `<rect x="${x0 + w * .26}" y="${y0 + d * .3}" width="${Math.max(80, w * .18)}" height="${Math.max(80, d * .18)}" fill="#6fa3bd" fill-opacity=".3" stroke="#4a7fb5" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        }
        s += `<text x="${e.x}" y="${e.y}" font-size="${Math.max(120, Math.min(240, d / 5))}" text-anchor="middle" dominant-baseline="central" fill="#3c6d8c" pointer-events="none">${Math.round(w * d * (e.h || 2000) / 1e9)} m³</text>`;
      } else if (e.type === 'showerGlass') {
        const framed = (e.style || 'frame') === 'frame';
        s += `<line x1="${x0}" y1="${y0}" x2="${x0 + w}" y2="${y0 + d}" stroke="#62a3c4" stroke-width="${framed ? 2 : 1.2}" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        if (framed) s += `<line x1="${x0 + 60}" y1="${y0 + 60}" x2="${x0 + w - 60}" y2="${y0 + d - 60}" stroke="#8d959c" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        s += `<circle cx="${e.x}" cy="${e.y}" r="${Math.max(70, Math.min(w, d) * .14)}" fill="none" stroke="${col}" stroke-width="1" stroke-dasharray="60 40" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
      } else if (e.type === 'floorHeat') {
        const pitch = Math.max(80, +e.spacing || 200), n = Math.max(1, Math.min(60, Math.floor(d / pitch)));
        let path = '';
        for (let i = 0; i < n; i++) {
          const yy = y0 + (i + .5) * d / n, px1 = i % 2 ? x0 + w * .9 : x0 + w * .1, px2 = i % 2 ? x0 + w * .1 : x0 + w * .9;
          path += `M ${px1.toFixed(1)} ${yy.toFixed(1)} L ${px2.toFixed(1)} ${yy.toFixed(1)} `;
          if (i < n - 1) path += `Q ${(px2 + (i % 2 ? -w * .06 : w * .06)).toFixed(1)} ${(yy + d / n / 2).toFixed(1)} ${px2.toFixed(1)} ${(yy + d / n).toFixed(1)} `;
        }
        s += `<path d="${path}" fill="none" stroke="#c65b3a" stroke-width="1.6" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
      } else if (e.type === 'fountain') {
        const stl = e.style || 'jet';
        s += `<rect x="${x0 + 90}" y="${y0 + 90}" width="${Math.max(60, w - 180)}" height="${Math.max(60, d - 180)}" fill="#6fa3bd" fill-opacity=".45" stroke="#4a7fb5" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        const n = Math.max(1, Math.min(12, +e.n || 4));
        if (stl === 'jet') {
          for (let i = 0; i < n; i++) { const px = x0 + w * (i + 1) / (n + 1), py = e.y; s += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${Math.max(25, Math.min(w, d) * .05).toFixed(1)}" fill="${e.on !== false ? '#dff3fa' : '#9aa1a8'}" stroke="#4a7fb5" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`; }
        } else if (stl === 'pool') {
          for (let k = 1; k <= 3; k++) s += `<circle cx="${e.x}" cy="${e.y}" r="${(Math.min(w, d) * .12 * k).toFixed(1)}" fill="none" stroke="#4a7fb5" stroke-opacity="${(.6 - k * .12).toFixed(2)}" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        } else {
          for (let k = 1; k <= 2; k++) s += `<rect x="${(x0 + 90 + k * w * .12).toFixed(1)}" y="${(y0 + 90 + k * d * .12).toFixed(1)}" width="${Math.max(60, w - 180 - k * w * .24).toFixed(1)}" height="${Math.max(60, d - 180 - k * d * .24).toFixed(1)}" fill="none" stroke="#4a7fb5" stroke-width="1.2" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        }
      } else if (e.type === 'hedge') {
        const stl = e.style || 'hedge';
        if (stl === 'ball' || stl === 'row') {
          const n = stl === 'row' ? Math.max(2, Math.min(16, Math.round(w / Math.max(200, d * .8)))) : Math.max(1, Math.min(12, Math.round(w / Math.max(300, d))));
          const rad = stl === 'row' ? Math.min(d, w / n) * .46 : Math.min(d, w / n) * .45;
          for (let i = 0; i < n; i++) s += `<circle cx="${(x0 + (i + .5) * w / n).toFixed(1)}" cy="${e.y}" r="${rad.toFixed(1)}" fill="#6b8f5e" fill-opacity=".55" stroke="#4f7045" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        } else {
          for (let i = 0; i < 12; i++) s += `<circle cx="${(x0 + w * ((i * 37 % 100) / 100 + .01)).toFixed(1)}" cy="${(y0 + d * ((i * 61 % 100) / 100 + .01)).toFixed(1)}" r="${Math.max(25, Math.min(w, d) * .08).toFixed(1)}" fill="#6b8f5e" fill-opacity=".45" pointer-events="none"/>`;
        }
      }
      const tagText = e.type === 'roofPv'
        ? `${NA_DEF[e.type].zh} ${Math.max(1, Math.min(12, Math.round(+e.rows || 2)))}×${Math.max(1, Math.min(12, Math.round(+e.cols || 4)))} ${Math.max(0, Math.min(60, Math.round(+e.pitch || 25)))}°`
        : NA_DEF[e.type].zh + (e.pitch ? ` ${Math.round(e.pitch)}°` : '');
      const tag = (ui.layers.notes === false ? '' : T(e.x, y0 - 120, tagText, col, 170));
      const rdeg = norm(e.rot || 0);
      return rdeg ? `<g transform="rotate(${rdeg} ${e.x} ${e.y})">${s}${tag}</g>` : s + tag;
    }

    /* ---------------- 3D 构件：统一入口，全部打 pick3d = { kind:'extra', id } 与 naAct ---------------- */
    function na3D(e, px, pz, H, colliders) {
      if (NA_DEF[e.type].no3d) return;
      const d = NA_DEF[e.type], act = d.act ? { id: e.id, field: d.act } : null;
      const M = v => Math.max(.002, (+v || 0) / 1000);
      const base = M(e.z || 0), h = M(e.h || 2000), w = M(e.w || 300);
      const naMat = (hex, opts) => { const m = mat(hex, opts).clone(); m.naMatId = e.id; return m; };
      const naAnim = (get, apply, speed = 5) => {
        const v = get(e);
        naAnims.push({ id: e.id, get, apply, cur: v, speed });
        apply(v, e, performance.now());
      };
      const naToggleCol = (ci, closed0, closed1, k) => {
        ci[4] = k > .65 ? closed1 + 10 : closed0;
        ci[5] = k > .65 ? closed1 + 10.1 : closed1;
      };
      const mk = (o, pick = true) => { o.castShadow = o.receiveShadow = true; if (pick) { o.userData.pick3d = { kind: 'extra', id: e.id }; if (act) o.userData.naAct = act; } archUp.add(o); return o; };
      const B = (bw, bh, bd, x, y, z, m, ry = 0, pick = true) => {
        const o = new THREE.Mesh(new THREE.BoxGeometry(Math.max(.004, bw), Math.max(.004, bh), Math.max(.004, bd)), m);
        o.position.set(x, y, z); o.rotation.y = ry; return mk(o, pick);
      };
      const C = (rt, rb, ch, x, y, z, m, rz = 0, pick = true) => {
        const o = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(.002, rt), Math.max(.002, rb), Math.max(.004, ch), 14), m);
        o.position.set(x, y, z); o.rotation.z = rz; return mk(o, pick);
      };
      const col = (x0, z0, x1, z1, y0, y1) => colliders.push([x0, z0, x1, z1, y0, y1]);
      const colRot = (cx, cz, bw, bd, y0, y1, deg) => {
        const a = (deg || 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
        const hx = bw / 2 * c + bd / 2 * s, hz = bw / 2 * s + bd / 2 * c;
        col(cx - hx, cz - hz, cx + hx, cz + hz, y0, y1);
      };
      const grpRot = (cx, cz, ang) => { const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = -(ang * Math.PI / 180); archUp.add(g); return g; };
      const G = (geo, m, x, y, z, g, pick = true) => {
        const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
        if (pick) { o.userData.pick3d = { kind: 'extra', id: e.id }; if (act) o.userData.naAct = act; }
        g.add(o); return o;
      };
      const GB = (bw, bh, bd, x, y, z, m, g, pick = true) => G(new THREE.BoxGeometry(Math.max(.004, bw), Math.max(.004, bh), Math.max(.004, bd)), m, x, y, z, g, pick);
      const GC = (rt, rb, ch, x, y, z, m, g, pick = true) => G(new THREE.CylinderGeometry(Math.max(.002, rt), Math.max(.002, rb), Math.max(.004, ch), 14), m, x, y, z, g, pick);

      /* ---------- 线性构件：局部 +X 沿 a→b，局部 +Z 为厚度方向 ---------- */
      if (NA_LINE.has(e.type)) {
        const a = e.a || [e.x, e.y], b = e.b || [e.x + 1000, e.y];
        const x0 = wx(a[0]), z0 = wz(a[1]), x1 = wx(b[0]), z1 = wz(b[1]);
        const L = Math.hypot(x1 - x0, z1 - z0); if (L < .02) return;
        const ang = Math.atan2(z1 - z0, x1 - x0) * 180 / Math.PI;
        const g = grpRot((x0 + x1) / 2, (z0 + z1) / 2, ang);
        const th = M(e.w || 100), z = base;
        const red = naMat('#b44334', { roughness: .55 }), dark = mat('#3d444b', { metalness: .4, roughness: .5 });
        if (e.type === 'fireShutter') {
          GB(L, .28, Math.max(.18, th * 1.3), 0, z + h + .14, 0, dark, g);                        // 顶部卷箱
          [-L / 2, L / 2].forEach(xx => GB(.06, h, th * 1.15, xx, z + h / 2, 0, dark, g));       // 两侧导轨
          const sh = h - .06;
          const sheet = GB(L - .08, sh, .05, 0, z + h - sh / 2, 0, naMat(e.style === 'inorganic' ? '#dedbd0' : '#b7bec4', { metalness: .2, roughness: .6 }), g);
          const bar = GB(L - .08, .06, .08, 0, z + h - .03, 0, red, g);                           // 底梁
          col(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), z, z + h);
          const ciSh = colliders[colliders.length - 1];
          naAnim(x => Math.max(0, Math.min(100, +x.drop || 0)) / 100, k => {
            const ch = Math.max(.02, sh * k);
            sheet.scale.y = Math.max(.02, k); sheet.position.y = z + h - ch / 2;
            bar.position.y = z + h - ch;
            ciSh[4] = k > .02 ? z + h - ch : z + h + 10; ciSh[5] = z + h;
          }, 4);
        } else if (e.type === 'curtainWall') {
          const stl = e.style || 'unit';
          const glass = mat('#9ad0e6', { transparent: true, opacity: stl === 'spider' ? .34 : .42, roughness: .12, metalness: .12, side: THREE.DoubleSide });
          const frame = naMat('#5b6670', { metalness: .6, roughness: .35 });
          GB(L, h, .022, 0, z + h / 2, 0, glass, g, false);
          const cell = Math.max(.3, M(e.cell || 1500)), n = Math.max(1, Math.round(L / cell));
          if (stl === 'spider') {
            for (let i = 0; i <= n; i++) [h * .2, h * .8].forEach(yy => {
              const xx = -L / 2 + i * L / n;
              GB(.09, .09, th * .9, xx, z + yy, 0, frame, g, false);
              GC(.026, .026, th * 1.2, xx, z + yy, 0, frame, g, false).rotation.x = Math.PI / 2;
            });
          } else {
            const nv = stl === 'stick' ? n * 2 : n;
            for (let i = 0; i <= nv; i++) GB(.045, h, th, -L / 2 + i * L / nv, z + h / 2, 0, frame, g);
            (stl === 'stick' ? [0, h / 3, h * 2 / 3, h] : [0, h / 2, h]).forEach(yy => GB(L, .05, th, 0, z + yy, 0, frame, g));
          }
          col(Math.min(x0, x1) - th / 2, Math.min(z0, z1) - th / 2, Math.max(x0, x1) + th / 2, Math.max(z0, z1) + th / 2, z, z + h);
        } else if (e.type === 'wallClad' || e.type === 'featureWall') {
          const cell = Math.max(.2, M(e.cell || 600)), n = Math.max(1, Math.round(L / cell));
          const face = e.type === 'featureWall' ? naMat(e.style === 'slat' ? '#8a6b4a' : e.style === 'stone' ? '#c9c4b8' : '#b59a78', { roughness: .75 })
            : naMat(e.style === 'tile' ? '#d6cbb8' : e.style === 'insul' ? '#e8d9a8' : '#c6bfb1', { roughness: .8 });
          GB(L, h, th, 0, z + h / 2, 0, face, g);
          for (let i = 1; i < n; i++) GB(.012, h, th + .014, -L / 2 + i * L / n, z + h / 2, 0, mat('#6b6458'), g, false);
          if (e.type === 'featureWall' && (e.style || 'panel') === 'slat')
            for (let i = 0; i < n; i++) GB(.035, h * .96, th + .05, -L / 2 + (i + .5) * L / n, z + h / 2, th * .55, mat('#6e5338'), g, false);
          if (e.type === 'featureWall') col(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), z, z + h);
        } else if (e.type === 'curtain') {
          const pelmet = naMat('#6b5c4b', { roughness: .8 }), cloth = naMat('#d6d0c4', { roughness: .95 });
          GB(L, .14, Math.max(.16, th * 1.2), 0, z + .07, 0, pelmet, g);
          if ((e.style || 'drape') !== 'box') {
            if (e.style === 'blind') {
              const bh = Math.max(.1, M(e.h || 2600));
              const pr = Math.max(-75, Math.min(75, +e.pitch || 0)) * Math.PI / 180;
              const slats = Math.max(2, Math.round(bh / .06));
              const sg = new THREE.Group(); sg.position.set(0, z, 0); g.add(sg);
              for (let s = 0; s < slats; s++) {
                const sl = GB(L, bh / slats * .86, .025, 0, -(s + .5) * bh / slats, 0, cloth, sg, s === slats - 1);
                sl.rotation.x = pr;
              }
              naAnim(x => Math.max(0, Math.min(100, +x.open || 0)) / 100, k => { sg.scale.y = Math.max(.02, 1 - k); }, 4);
            } else {
              const dh = Math.max(.2, M(e.h || 2600)), folds = 12;
              const sides = [-1, 1].map(s => {
                const hg = new THREE.Group(); hg.position.set(s * L / 2, 0, 0); g.add(hg);
                for (let i = 0; i < folds; i++) GB(L / 2 / folds * .92, dh, .03 + (i % 2) * .02, -s * (i + .5) * L / 2 / folds, z - dh / 2, 0, cloth, hg, i === folds - 1);
                return hg;
              });
              naAnim(x => Math.max(0, Math.min(100, +x.open || 0)) / 100, k => sides.forEach(hg => hg.scale.x = Math.max(.06, 1 - k * .9)), 4);
            }
          }
        } else if (e.type === 'skirting') {
          const stl = e.style || 'wood', sh = Math.max(.03, M(e.h || 100));
          GB(L, sh, Math.max(.012, M(e.w || 20)), 0, z + sh / 2, 0,
            naMat(naHex(e) || (stl === 'stone' ? '#c6bfb1' : stl === 'metal' ? '#9aa2a8' : '#8a6d4b'), { roughness: stl === 'metal' ? .3 : .75, metalness: stl === 'metal' ? .65 : .05 }), g);
          if (stl === 'metal') GB(L, .012, Math.max(.014, M(e.w || 20) * 1.2), 0, z + sh + .006, 0, mat('#d6dde2', { metalness: .7 }), g, false);
        } else if (e.type === 'cornice') {
          const gy = z + M(e.h || 120) / 2;
          GB(L, M(e.h || 120), Math.max(.04, th * .6), 0, gy, 0, naMat('#f0ece2', { roughness: .9 }), g);
          if ((e.style || 'cove') === 'cove') {
            const strip = mat('#ffe4a0', { emissive: '#ffcf70', emissiveIntensity: 1.1 });
            GB(L, .025, .03, 0, z - .02, th * .55, strip, g, false);
            naAnim(x => x.on !== false ? 1 : 0, k => {
              strip.color.set('#9aa1a8').lerp(new THREE.Color('#ffe4a0'), k);
              strip.emissiveIntensity = 1.1 * k;
            }, 5);
          }
        } else if (e.type === 'hvacDuct') {
          const ductM = naMat(e.style === 'return' ? '#8aa8b8' : e.style === 'exhaust' ? '#b1a798' : '#9fbccb', { metalness: .35, roughness: .55 });
          GB(L, h, th, 0, z + h / 2, 0, ductM, g);
          const flange = mat('#5a6670', { metalness: .5, roughness: .5 }), seg = Math.max(1, Math.round(L / 1.2));
          for (let i = 0; i <= seg; i++) GB(.025, h + .05, th + .05, -L / 2 + i * L / seg, z + h / 2, 0, flange, g, false);
          GB(Math.min(.35, L * .3), .04, th * .8, 0, z + .02, 0, mat('#d6dde2'), g, false);
        } else if (e.type === 'cableTray') {
          const stl = e.style || 'tray', tray = naMat('#9aa2a8', { metalness: .55, roughness: .45 }), steps = Math.max(1, Math.round(L / .35));
          GB(L, .02, th, 0, z + .01, 0, stl === 'solid' ? tray : mat('#596168', { metalness: .5 }), g);
          [-th / 2, th / 2].forEach(zz => GB(L, h, .02, 0, z + h / 2, zz, tray, g));
          if (stl === 'mesh') {
            const fine = Math.max(2, Math.round(L / .12));
            for (let i = 0; i <= fine; i++) GB(.008, h * .92, th, -L / 2 + i * L / fine, z + h / 2, 0, tray, g, false);
            for (let k = 1; k < 4; k++) GB(L, .008, th, 0, z + h * k / 4, 0, tray, g, false);
          } else for (let i = 0; i <= steps; i++) GB(.02, h * .7, th, -L / 2 + i * L / steps, z + h * .35, 0, tray, g, false);
        } else if (e.type === 'irBeam') {
          const postM = naMat('#5c646b', { metalness: .45 });
          [-L / 2, L / 2].forEach(xx => { GC(.045, .05, h, xx, z + h / 2, 0, postM, g); GB(.12, .2, .12, xx, z + h, 0, mat(e.alarm ? '#e5484d' : '#3cc46e', { emissive: e.alarm ? '#e5484d' : '#3cc46e', emissiveIntensity: .6 }), g); });
          const beamM = naMat('#3cc46e', { emissive: '#3cc46e', emissiveIntensity: 1 });
          const ray = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, L, 8), beamM);
          ray.rotation.z = Math.PI / 2; ray.position.set(0, z + h, 0); g.add(ray);
          naAnim(x => x.alarm ? 1 : 0, (k, x, now) => {
            const blink = x.alarm && Math.sin(now * .012) > 0;
            beamM.color.set(blink ? '#e5484d' : '#3cc46e');
            beamM.emissive.copy(beamM.color);
            beamM.emissiveIntensity = blink ? 1.8 : .9;
          }, 8);
        }
        return;
      }

      /* ---------- 点式 / 矩形构件 ---------- */
      const rot = ((+e.rot || +e.dir || 0) % 360) * Math.PI / 180;
      if (e.type === 'fireDoor') {
        const g = grpRot(px, pz, (+e.rot || 0));
        const ww = M(e.w || 1000), hh = h, dd = M(e.d || 220);
        const fm = mat('#5a6268', { metalness: .45, roughness: .5 });
        GB(.055, hh + .08, dd + .04, -ww / 2, hh / 2, 0, fm, g);
        GB(.055, hh + .08, dd + .04, ww / 2, hh / 2, 0, fm, g);
        GB(ww + .11, .06, dd + .04, 0, hh + .03, 0, fm, g);
        const gr = e.style || 'a', dep = gr === 'a' ? .075 : gr === 'b' ? .055 : .04;
        const doorM = naMat(naHex(e) || (gr === 'a' ? '#b44334' : gr === 'b' ? '#c2583c' : '#b9744c'), { roughness: .55, metalness: .15 });
        const hinge = new THREE.Group(); hinge.position.set(-ww / 2, 0, 0); g.add(hinge);
        const leaf = GB(ww - .02, hh - .02, dep, ww / 2, hh / 2, 0, doorM, hinge);
        GB(ww * .22, hh * .24, dep + .01, ww * .6, hh * .72, 0, mat('#c9dde8', { transparent: true, opacity: .6 }), hinge, false);
        GB(.16, .04, .04, ww * .78, hh - .12, dep / 2 + .03, mat('#8f969c', { metalness: .6 }), hinge, false);
        if (gr === 'a') GB(.14, .07, .07, ww * .72, hh - .22, dep / 2 + .045, mat('#5a6268', { metalness: .6 }), hinge, false);
        leaf.userData.pick3d = { kind: 'extra', id: e.id }; if (act) leaf.userData.naAct = act;
        colRot(px, pz, ww, dd, base, base + hh, e.rot);
        const ciDoor = colliders[colliders.length - 1];
        naAnim(x => x.open ? 1 : 0, k => { hinge.rotation.y = -1.45 * k; naToggleCol(ciDoor, base, base + hh, k); }, 4.5);
        return;
      }
      if (e.type === 'smokeDet') {
        const st = e.style || 'smoke';
        const body = naMat(st === 'heat' ? '#e8d5cf' : '#e9e6de', { roughness: .7 });
        C(w / 2 * .9, w / 2, .035, px, base - .02, pz, body);
        C(w / 2 * .72, w / 2 * .78, h, px, base - h / 2, pz, body);
        if (st === 'heat') B(.035, .035, .035, px, base - h - .015, pz, naMat('#c85a3a', { roughness: .4 }), 0, false);
        else {
          for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; B(.012, .024, .012, px + Math.cos(a) * w * .35, base - h * .5, pz + Math.sin(a) * w * .35, mat('#8d959c'), 0, false); }
          if (st === 'combo') C(w / 2 * .18, w / 2 * .18, .025, px, base - h - .018, pz, naMat('#c85a3a', { roughness: .4 }), 0, false);
        }
        const led = naMat('#7d8489', { emissive: '#000000', emissiveIntensity: 0 });
        C(w / 2 * .16, w / 2 * .16, .02, px, base - h - .01, pz, led);
        const halo = C(w, w, .012, px, base - h - .02, pz, mat('#e5484d', { transparent: true, opacity: .35, emissive: '#e5484d', emissiveIntensity: 1 }), 0, false);
        halo.visible = false;
        naAnim(x => x.alarm ? 1 : 0, (k, x, now) => {
          const on = x.alarm && Math.sin(now * .012) > 0;
          led.color.set(on ? '#ff4438' : '#7d8489'); led.emissive.set(on ? '#ff4438' : '#000000');
          led.emissiveIntensity = on ? 1.6 : 0; halo.visible = on;
        }, 8);
        return;
      }
      if (e.type === 'fireAlarm') {
        const g = grpRot(px, pz, (+e.rot || 0));
        const ww = M(e.w || 160), hh = M(e.h || 220);
        GB(ww, hh, .07, 0, base + hh / 2, 0, naMat('#d94b3e', { roughness: .55 }), g);
        GB(ww * .55, hh * .35, .02, 0, base + hh * .38, .04, mat('#f5f2ea'), g, false);
        const strobe = naMat('#d94b3e', { emissive: '#000000', emissiveIntensity: 0 });
        C(ww * .16, ww * .16, .09, 0, base + hh + .04, 0, strobe, 0, false);
        naAnim(x => x.alarm ? 1 : 0, (k, x, now) => {
          const on = x.alarm && Math.sin(now * .012) > 0;
          strobe.color.set(on ? '#ff4034' : '#d94b3e'); strobe.emissive.set(on ? '#ff4034' : '#000000');
          strobe.emissiveIntensity = on ? 1.8 : 0;
        }, 8);
        return;
      }
      if (e.type === 'exitLight') {
        const g = grpRot(px, pz, (+e.rot || 0));
        const ww = M(e.w || 600), hh = M(e.h || 220);
        GB(ww, hh, .09, 0, base + hh / 2, 0, naMat('#3d464c', { metalness: .3 }), g);
        const panel = naMat('#20a060', { emissive: '#1fd07a', emissiveIntensity: 1.2 });
        GB(ww * .9, hh * .72, .02, 0, base + hh / 2, .05, panel, g);
        const st = e.style || 'exit';
        if (st === 'light') {
          [-ww * .32, ww * .32].forEach(xx => {
            const head = GC(ww * .12, ww * .12, .07, xx, base + hh / 2, .08, panel, g, false);
            head.rotation.x = Math.PI / 2;
          });
        } else {
          GB(ww * .22, hh * .12, .026, ww * .15, base + hh / 2, .065, mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: .6 }), g, false);
          if (st === 'dual') {
            GB(ww * .22, hh * .12, .026, -ww * .15, base + hh / 2, .065, mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: .6 }), g, false);
            GC(ww * .11, ww * .11, .06, ww * .36, base + hh / 2, .08, panel, g, false).rotation.x = Math.PI / 2;
          }
        }
        naAnim(x => x.on !== false ? 1 : 0, k => {
          panel.color.set('#5a6962').lerp(new THREE.Color('#20a060'), k);
          panel.emissiveIntensity = 1.2 * k;
        }, 5);
        return;
      }
      if (e.type === 'fireTank') {
        const ww = M(e.w || 4000), dd = M(e.d || 3000), hh = M(e.h || 2000), t = .16;
        const roof = (e.style || 'pool') === 'roof', lift = roof ? .6 : 0, y0 = base + lift;
        const conc = naMat('#b8b4aa', { roughness: .95 }), g = grpRot(px, pz, (+e.rot || 0));
        [[0, -dd / 2, ww, t], [0, dd / 2, ww, t], [-ww / 2, 0, t, dd], [ww / 2, 0, t, dd]].forEach(([ox, oz, bw, bd]) => GB(bw, hh, bd, ox, y0 + hh / 2, oz, conc, g));
        GB(ww, .06, dd, 0, y0 + hh * .72, 0, mat('#5d9cb8', { transparent: true, opacity: .72, roughness: .15 }), g, false);
        if (roof) {
          [[-ww * .42, -dd * .42], [ww * .42, -dd * .42], [-ww * .42, dd * .42], [ww * .42, dd * .42]]
            .forEach(([xx, zz]) => GB(.08, lift + .02, .08, xx, base + lift / 2, zz, conc, g, false));
          const lad = mat('#7d8489', { metalness: .55 });
          [-.16, .16].forEach(dx => GB(.03, hh + lift, .03, ww / 2 + .08 + dx, y0 + hh / 2, -dd * .2, lad, g, false));
          for (let s = 0; s < 6; s++) GB(.36, .025, .025, ww / 2 + .08, y0 + (s + .5) * hh / 6, -dd * .2, lad, g, false);
          GB(ww * .18, .04, dd * .18, ww * .28, y0 + hh + .02, -dd * .25, lad, g, false);
        } else {
          GB(ww, .06, dd, 0, y0 + hh + .03, 0, conc, g, false);
          GB(ww * .18, .04, dd * .18, ww * .28, y0 + hh + .06, -dd * .25, mat('#7d8489', { metalness: .5 }), g, false);
        }
        colRot(px, pz, ww, dd, base, y0 + hh, e.rot);
        return;
      }
      if (e.type === 'foundation') {
        const ww = M(e.w || 1200), dd = M(e.d || 1200), hh = M(e.h || 600), top = base + hh, stl = e.style || 'isolated';
        const conc = naMat('#b4b0a6', { roughness: .95 }), g = grpRot(px, pz, (+e.rot || 0));
        if (stl === 'raft') {
          GB(ww, hh, dd, 0, top - hh / 2, 0, conc, g);
          GB(ww + .08, .12, .12, 0, top - .06, -dd / 2, mat('#9d998f', { roughness: .95 }), g, false);
          GB(ww + .08, .12, .12, 0, top - .06, dd / 2, mat('#9d998f', { roughness: .95 }), g, false);
        } else if (stl === 'strip') GB(ww, hh, dd, 0, top - hh / 2, 0, conc, g);
        else { GB(ww, hh * .55, dd, 0, top - hh * .275, 0, conc, g); GB(ww * .62, hh * .45, dd * .62, 0, top - hh * .775, 0, conc, g); }
        return;
      }
      if (e.type === 'roofPv') {
        const ww = M(e.w || 4000), dd = M(e.d || 2500);
        const rows = Math.max(1, Math.min(12, Math.round(+e.rows || 2))), cols = Math.max(1, Math.min(12, Math.round(+e.cols || 4)));
        const tilt = Math.max(0, Math.min(60, +e.pitch || 25)) * Math.PI / 180, stand = M(e.h || 120);
        const frame = mat('#8d959c', { metalness: .55, roughness: .4 }), rail = mat('#6f777e', { metalness: .5, roughness: .45 });
        const cell = naMat(naHex(e) || '#1d3d63', { metalness: .35, roughness: .22 }), bus = mat('#b4c9da', { metalness: .4, roughness: .35 });
        const g = grpRot(px, pz, (+e.rot || 0));
        const stepX = ww / cols, stepZ = dd / rows;
        const gapX = Math.min(.06, stepX * .06), gapZ = Math.min(.08, stepZ * .08);
        const pw = Math.max(.06, stepX - gapX), pdProj = Math.max(.06, stepZ - gapZ);
        const pd = pdProj / Math.cos(tilt), rise = pd * Math.sin(tilt), yMid = base + stand + rise / 2;
        const detail = rows * cols <= 48, nLeg = Math.max(2, Math.min(cols + 1, Math.round(ww / 1.2) + 1));
        for (let i = 0; i < rows; i++) {
          const cz = (i - (rows - 1) / 2) * stepZ;
          GB(ww, .035, .035, 0, base + stand + .02, cz + pdProj / 2, rail, g, false);
          GB(ww, .035, .035, 0, base + stand + rise + .02, cz - pdProj / 2, rail, g, false);
          for (let k = 0; k < nLeg; k++) {
            const lx = -ww / 2 + ww * k / (nLeg - 1);
            GB(.04, stand + .02, .04, lx, base + stand / 2, cz + pdProj * .42, frame, g, false);
            GB(.04, stand + rise + .02, .04, lx, base + (stand + rise) / 2, cz - pdProj * .42, frame, g, false);
          }
          for (let j = 0; j < cols; j++) {
            const cx = (j - (cols - 1) / 2) * stepX;
            const pg = new THREE.Group(); pg.position.set(cx, yMid, cz); pg.rotation.x = tilt; g.add(pg);
            GB(pw + .02, .035, pd + .02, 0, 0, 0, frame, pg, false);
            const face = GB(pw - .03, .012, pd - .03, 0, .024, 0, cell, pg, true);
            face.userData.pick3d = { kind: 'extra', id: e.id };
            if (detail) {
              [-pw / 6, pw / 6].forEach(bx => GB(.008, .006, pd - .05, bx, .033, 0, bus, pg, false));
              [-pd / 4, 0, pd / 4].forEach(bz => GB(pw - .05, .006, .008, 0, .033, bz, bus, pg, false));
            } else GB(.008, .006, pd - .05, 0, .033, 0, bus, pg, false);
          }
        }
        colRot(px, pz, ww, dd, base, base + stand + rise + .06, e.rot);
        return;
      }
      if (e.type === 'showerGlass') {
        const ww = M(e.w || 1200), dd = M(e.d || 900), hh = h;
        const glass = mat('#a9d3e4', { transparent: true, opacity: .38, roughness: .1, side: THREE.DoubleSide });
        const frame = naMat('#9aa1a6', { metalness: .65, roughness: .35 });
        const g = grpRot(px, pz, (+e.rot || 0));
        GB(ww, hh, .018, 0, base + hh / 2, -dd / 2, glass, g);
        GB(.018, hh, dd, -ww / 2, base + hh / 2, 0, glass, g);
        const hinge = new THREE.Group(); hinge.position.set(ww / 2, 0, -dd / 2); g.add(hinge);
        GB(dd, hh, .018, -dd / 2, base + hh / 2, 0, glass, hinge);
        if ((e.style || 'frame') === 'frame') {
          GB(dd, .03, .03, -dd / 2, base + hh, 0, frame, hinge, false);
          [-ww / 2, ww / 2].forEach(xx => { const o = GB(.025, hh, .025, xx, base + hh / 2, -dd / 2, frame, g, false); o.userData.pick3d = { kind: 'extra', id: e.id }; if (act) o.userData.naAct = act; });
        } else [hh * .25, hh * .75].forEach(yy => GB(.09, .07, .09, ww / 2, base + yy, -dd / 2, frame, g, false));
        colRot(px, pz, ww, dd, base, base + hh, e.rot);
        const ciGlass = colliders[colliders.length - 1];
        naAnim(x => x.open ? 1 : 0, k => { hinge.rotation.y = 1.45 * k; naToggleCol(ciGlass, base, base + hh, k); }, 4.5);
        return;
      }
      if (e.type === 'hvacVent') {
        const g = grpRot(px, pz, (+e.rot || 0)), ww = M(e.w || 300), dd = M(e.h || 300), stl = e.style || 'supply';
        const vd = stl === 'linear' ? dd * .3 : dd;
        const pr = Math.max(-75, Math.min(75, +e.pitch || 0)) * Math.PI / 180;
        GB(ww, .05, vd, 0, base + .025, 0, naMat('#cfd5d8', { metalness: .35 }), g);
        if (stl === 'return') {
          GB(ww * .85, .012, vd * .82, 0, base + .055, 0, mat('#4d565c'), g, false);
          for (let i = 1; i < 8; i++) GB(ww * .86, .012, vd / 14, 0, base + .065, -vd / 2 + i * vd / 8, mat('#8d959c'), g, false).rotation.x = pr;
        } else {
          for (let i = 1; i < 6; i++) GB(ww * .86, .012, Math.max(.05, vd / 7), 0, base + .055, -vd / 2 + i * vd / 6, mat('#8d959c'), g, false).rotation.x = pr;
          if (stl === 'supply') [-ww * .25, ww * .25].forEach(xx => GB(ww * .18, .016, vd * .55, xx, base + .072, 0, mat('#b8c0c6'), g, false).rotation.x = pr);
        }
        return;
      }
      if (e.type === 'radiator') {
        const g = grpRot(px, pz, (+e.rot || 0)), ww = M(e.w || 900), hh = h, n = Math.max(2, Math.min(24, +e.n || 8));
        const radM = naMat('#d8d3c8', { metalness: .15, roughness: .55 });
        for (let i = 0; i < n; i++) GB(ww / n * .72, hh, .09, -ww / 2 + (i + .5) * ww / n, base + hh / 2, 0, radM, g);
        GB(ww, .022, .022, 0, base + hh * .9, .055, mat('#8d959c'), g, false);
        GB(ww, .022, .022, 0, base + hh * .1, .055, mat('#8d959c'), g, false);
        colRot(px, pz, ww, .16, base, base + hh, e.rot);
        return;
      }
      if (e.type === 'floorHeat') {
        const ww = M(e.w || 4000), dd = M(e.d || 3000), pitch = Math.max(.08, M(e.spacing ?? e.pitch ?? 200)), r = Math.max(.006, M(e.h || 20) / 2), yy = base + M(e.z || 50);
        const pipe = naMat('#c46342', { roughness: .6 }), n = Math.max(1, Math.min(60, Math.floor(dd / pitch)));
        const g = grpRot(px, pz, (+e.rot || 0));
        for (let i = 0; i < n; i++) {
          const zz = -dd / 2 + (i + .5) * dd / n;
          const o = GB(ww * .9, r * 2, r * 2, 0, yy, zz, pipe, g, false); o.userData.pick3d = { kind: 'extra', id: e.id };
          if (i < n - 1) {
            const arc = GC(r, r, dd / n, (i % 2 ? -ww * .45 : ww * .45), yy, zz + dd / n / 2, pipe, g, false);
            arc.rotation.z = Math.PI / 2;
          }
        }
        GB(ww, .02, dd, 0, yy - r - .01, 0, mat('#ded9cf', { transparent: true, opacity: .35 }), g, false);
        return;
      }
      if (e.type === 'switchgear') {
        const g = grpRot(px, pz, (+e.rot || 0)), ww = M(e.w || 800), dd = M(e.d || 600), hh = h, stl = e.style || 'cabinet';
        const body = naMat(naHex(e) || (stl === 'transformer' ? '#8b9298' : stl === 'gen' ? '#c2a23d' : '#5c646b'), { metalness: .35, roughness: .55 });
        const steel = mat('#4a5258', { metalness: .6, roughness: .45 }), dark = mat('#2b3238', { metalness: .35, roughness: .6 });
        const copper = mat('#b87844', { metalness: .72, roughness: .3 }), glass = mat('#a9d8ea', { transparent: true, opacity: .58, roughness: .12 });
        const plinth = .08, y0 = base + plinth, bodyH = hh - plinth;
        const pick = o => { o.userData.pick3d = { kind: 'extra', id: e.id }; if (act) o.userData.naAct = act; return o; };
        const hinge = new THREE.Group(); hinge.position.set(-ww / 2, 0, dd / 2); g.add(hinge);
        GB(ww + .04, plinth, dd + .04, 0, base + plinth / 2, 0, steel, g, false);
        if (stl === 'transformer') {
          [-1, 0, 1].forEach(i => {
            const cx = i * ww * .28, rad = Math.min(dd * .28, ww * .13);
            const coil = GC(rad, rad, bodyH * .7, cx, y0 + bodyH * .44, 0, naMat('#d9d2c4', { roughness: .7 }), g, i === 0);
            if (i === 0) pick(coil);
            GC(rad * .52, rad * .52, bodyH * .72, cx, y0 + bodyH * .44, 0, copper, g, false);   // 硅钢铁芯柱
            for (let k = 0; k < 5; k++) GC(rad * 1.01, rad * 1.01, .012, cx, y0 + bodyH * (.18 + k * .12), 0, mat('#c9c0ae', { roughness: .75 }), g, false);  // 环氧浇注绕组层纹
            [-dd * .14, dd * .14].forEach(zz => {
              GC(.04, .055, .16, cx, y0 + bodyH * .88, zz, mat('#e4e8ea', { roughness: .4 }), g, false);
              for (let k = 0; k < 3; k++) GC(.058, .058, .016, cx, y0 + bodyH * .84 + k * .045, zz, mat('#eef1f2'), g, false);
            });
            GB(.03, .03, dd * .34, cx, y0 + bodyH * .93, 0, copper, g, false);                  // 三相高压连接排
          });
          GB(ww * .92, .06, dd * .68, 0, y0 + bodyH * .82, 0, steel, g, false);                 // 上铁轭 / 夹件
          GB(ww * .92, .06, dd * .68, 0, y0 + bodyH * .08, 0, steel, g, false);                 // 下铁轭 / 夹件
          GB(.05, bodyH * .72, .03, -ww * .46, y0 + bodyH * .45, 0, steel, g, false);           // 左侧夹件螺杆柱
          GB(.05, bodyH * .72, .03, ww * .46, y0 + bodyH * .45, 0, steel, g, false);            // 右侧夹件螺杆柱
          [-ww * .46, ww * .46].forEach(xx => GB(.018, bodyH * .76, .018, xx, y0 + bodyH * .45, 0, copper, g, false));
          for (let i = -1; i <= 1; i++) {
            const fan = GC(.09, .09, .05, i * ww * .28, y0 + .04, dd * .34, steel, g, false); fan.rotation.x = Math.PI / 2;
          }
          GB(.06, bodyH * .16, dd * .22, ww / 2 + .035, y0 + bodyH * .52, 0, mat('#f0ece2'), g, false);
          GB(.02, bodyH * .08, dd * .13, ww / 2 + .07, y0 + bodyH * .52, 0, mat('#f2c94c'), g, false);
          const shield = mat(naHex(e) || '#8b9298', { transparent: true, opacity: .24, side: THREE.DoubleSide }).clone();
          shield.naMatId = e.id;
          pick(GB(ww * .94, bodyH * .9, .018, ww / 2, y0 + bodyH / 2, 0, shield, hinge));
          for (let i = 0; i < 12; i++) GB(.014, bodyH * .86, .02, ww * .04 + i * ww * .084, y0 + bodyH / 2, .012, steel, hinge, false);
          [.2, .5, .8].forEach(t => GB(ww * .94, .02, .02, ww / 2, y0 + bodyH * t, .012, steel, hinge, false));
        } else if (stl === 'gen') {
          pick(GB(ww, bodyH * .13, dd, 0, y0 + bodyH * .065, 0, body, g));           // 公共底架 / 油箱
          GB(ww * .44, bodyH * .5, dd * .76, -ww * .24, y0 + bodyH * .4, 0, body, g, false);   // 柴油机缸体
          GB(ww * .4, bodyH * .08, dd * .8, -ww * .24, y0 + bodyH * .69, 0, steel, g, false);  // 缸盖
          for (let i = 0; i < 4; i++) GB(.018, bodyH * .34, dd * .78, -ww * .4 + i * ww * .1, y0 + bodyH * .4, dd * .4, dark, g, false);
          const alt = GC(dd * .3, dd * .3, ww * .36, ww * .22, y0 + bodyH * .42, 0, body, g, false); alt.rotation.z = Math.PI / 2;
          for (let i = 0; i < 6; i++) GC(dd * .31, dd * .31, .012, ww * .06 + i * ww * .06, y0 + bodyH * .42, 0, steel, g, false).rotation.z = Math.PI / 2;
          GB(ww * .34, bodyH * .54, .07, -ww * .24, y0 + bodyH * .4, dd * .44, steel, g, false); // 散热水箱
          for (let i = 0; i < 6; i++) GB(ww * .3, .012, .08, -ww * .24, y0 + bodyH * (.18 + i * .08), dd * .45, dark, g, false);
          GC(.045, .045, bodyH * .42, -ww * .28, y0 + bodyH * .84, -dd * .28, steel, g, false);  // 排烟管
          GC(.11, .11, bodyH * .22, -ww * .28, y0 + bodyH * 1.08, -dd * .28, steel, g, false);  // 消声器
          pick(GB(ww * .46, bodyH * .68, .025, ww * .75, y0 + bodyH * .5, .015, body, hinge));   // 控制屏检修门
          GB(ww * .3, bodyH * .15, .03, ww * .75, y0 + bodyH * .68, .035, glass, hinge, false);
          for (let i = 0; i < 3; i++) GB(.03, .03, .035, ww * .66 + i * ww * .09, y0 + bodyH * .42, .035,
            mat(i === 0 ? '#e5484d' : '#3cc46e', { emissive: i === 0 ? '#e5484d' : '#3cc46e', emissiveIntensity: .8 }), hinge, false);
        } else {
          /* 空心柜壳：背板 / 左右侧板 / 顶底板，正面完全敞开，开门后可见全套柜内元件 */
          const t = .025, backZ = -dd / 2 + t / 2;
          pick(GB(ww, bodyH, t, 0, y0 + bodyH / 2, backZ, body, g));
          GB(t, bodyH, dd, -(ww - t) / 2, y0 + bodyH / 2, 0, body, g, false);
          GB(t, bodyH, dd, (ww - t) / 2, y0 + bodyH / 2, 0, body, g, false);
          GB(ww, t, dd, 0, y0 + bodyH - t / 2, 0, body, g, false);
          GB(ww, t, dd, 0, y0 + t / 2, 0, body, g, false);
          GB(ww + .04, .04, dd + .04, 0, y0 + bodyH + .02, 0, steel, g, false);
          GB(ww * .88, bodyH * .92, .012, 0, y0 + bodyH / 2, backZ + t / 2 + .006, mat('#dfe4e7', { roughness: .75 }), g, false);  // 仪表安装板
          GB(ww * .62, .014, .022, 0, y0 + bodyH * .96, dd * .08, mat('#fff6d8', { emissive: '#fff6d8', emissiveIntensity: 1.4 }), g, false);  // 柜内照明灯条
          /* 顶部三相水平母排 + 支柱绝缘子（黄 / 绿 / 红相色标识） */
          const phase = ['#e8b530', '#3cc46e', '#e5484d'];
          for (let i = 0; i < 3; i++) {
            const py = y0 + bodyH * (.9 - i * .045), pz = -dd * .22;
            GB(ww * .78, .018, .032, 0, py, pz, i === 1 ? copper : phase[i], g, false);
            [-ww * .32, 0, ww * .32].forEach(xx => GC(.022, .028, .045, xx, py - .03, pz, mat('#e6e9eb'), g, false));
          }
          /* 三相主断路器：壳体 + 灭弧罩 + 分合闸手柄 + 上下接线端子 */
          for (let i = 0; i < 3; i++) {
            const cx = (i - 1) * ww * .27, cy = y0 + bodyH * .55, cz = dd * .1;
            GB(ww * .2, bodyH * .19, dd * .3, cx, cy, cz, dark, g, false);
            GB(ww * .16, bodyH * .045, dd * .32, cx, cy + bodyH * .09, cz, steel, g, false);
            GB(ww * .05, bodyH * .07, .035, cx, cy + bodyH * .03, cz + dd * .17, mat('#c8453a'), g, false);
            [-bodyH * .1, bodyH * .1].forEach(dy => GB(ww * .15, .02, .03, cx, cy + dy, cz + dd * .16, copper, g, false));
          }
          /* 仪表区：电流表 / 电压表 / 功率因数表 + 指示灯与按钮 */
          for (let i = 0; i < 3; i++) {
            const cx = (i - 1) * ww * .24, cy = y0 + bodyH * .76;
            GB(ww * .17, bodyH * .075, .035, cx, cy, dd * .22, dark, g, false);
            GB(ww * .135, bodyH * .055, .01, cx, cy, dd * .24, mat('#f5f7f8', { emissive: '#dcebf5', emissiveIntensity: .18 }), g, false);
            GB(.006, bodyH * .04, .014, cx + ww * .02, cy, dd * .25, mat('#2b3238'), g, false);
          }
          [-ww * .04, 0, ww * .04].forEach((dx, i) => {
            const c = i === 0 ? '#e5484d' : i === 1 ? '#f0b429' : '#3cc46e';
            GC(.015, .015, .02, ww * .3 + dx, y0 + bodyH * .67, dd * .24, mat(c, { emissive: c, emissiveIntensity: .9 }), g, false).rotation.x = Math.PI / 2;
          });
          GC(.018, .018, .025, -ww * .3, y0 + bodyH * .67, dd * .24, mat('#c8453a'), g, false).rotation.x = Math.PI / 2;  // 急停按钮
          /* 下部端子排 / 零排地排 / 垂直线槽 / 进出线电缆 */
          GB(.05, bodyH * .64, .045, -ww * .43, y0 + bodyH * .36, dd * .08, mat('#cfd5d8'), g, false);
          for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) {
            GB(.022, .036, .04, -ww * .34 + i * ww * .082, y0 + bodyH * (.2 + r * .06), dd * .14, mat(r ? '#3d444b' : '#b87844', { metalness: .45 }), g, false);
          }
          GB(ww * .74, .02, .025, 0, y0 + bodyH * .1, dd * .06, copper, g, false);       // 零排 / 地排
          for (let i = -1; i <= 1; i++) GC(.014, .014, .12, i * ww * .24, y0 + .06, dd * .06, dark, g, false);
          /* 柜门：观察窗 + 铭牌 + 指示灯 + 把手 + 百叶 */
          const door = pick(GB(ww * .96, bodyH * .94, .025, ww / 2, y0 + bodyH / 2, .015, body, hinge));
          GB(ww * .46, bodyH * .16, .03, ww * .52, y0 + bodyH * .74, .035, glass, hinge, false);
          GB(ww * .22, bodyH * .045, .03, ww * .28, y0 + bodyH * .88, .035, mat('#f2f4f5'), hinge, false);
          [-ww * .02, 0, ww * .02].forEach((dx, i) => {
            const c = i === 0 ? '#e5484d' : i === 1 ? '#f0b429' : '#3cc46e';
            GB(.035, .035, .035, ww * .82 + dx, y0 + bodyH * .7, .04, mat(c, { emissive: c, emissiveIntensity: .8 }), hinge, false);
          });
          GB(.03, bodyH * .1, .05, ww * .92, y0 + bodyH * .45, .045, steel, hinge, false);
          for (let i = 0; i < 4; i++) GB(ww * .7, .012, .03, ww * .48, y0 + bodyH * (.12 + i * .025), .035, dark, hinge, false);
          if (act) door.userData.naAct = act;
        }
        naAnim(x => x.open ? 1 : 0, k => { hinge.rotation.y = -1.4 * k; }, 4.5);
        colRot(px, pz, ww, dd, base, base + hh + (stl === 'gen' ? .2 : 0), e.rot);
        return;
      }
      if (e.type === 'lightningRod') {
        const steel = mat('#7d8489', { metalness: .6, roughness: .4 });
        const arm = Math.max(.25, w * 2), gx = px + arm;
        C(w * .5, w * .55, .05, px, base + .025, pz, steel);                     // 屋面底座法兰
        C(w * .13, w * .3, h * .88, px, base + h * .44, pz,
          naMat(naHex(e) || '#9aa2a8', { metalness: .65, roughness: .35 }));     // 锥形杆身：下粗上细
        C(.002, w * .15, h * .12, px, base + h * .94, pz,
          mat('#d9dde0', { metalness: .7, roughness: .25 }));                    // 尖锥针尖
        B(arm, .02, .02, px + arm / 2, base + .04, pz, steel, 0, false);         // 屋面接地横担
        B(.03, .08, .03, gx, base + .04, pz, steel, 0, false);                   // 接地端子
        C(.006, .006, base, gx, base / 2, pz, mat('#5b636a', { metalness: .5 }), 0, false); // 侧边引下线
        return;
      }
      if (e.type === 'accessCtrl') {
        const g = grpRot(px, pz, (+e.rot || 0)), ww = M(e.w || 180), hh = M(e.h || 320), stl = e.style || 'face';
        GB(ww, hh, .06, 0, base + hh / 2, 0, naMat('#4c8fbf', { metalness: .3, roughness: .45 }), g);
        GB(ww * .7, hh * .32, .02, 0, base + hh * .7, .04, mat('#182a38'), g, false);
        if (stl === 'face') GC(ww * .11, ww * .11, .02, 0, base + hh * .9, .05, mat('#2b3b4a', { metalness: .5 }), g, false).rotation.x = Math.PI / 2;
        else if (stl === 'card') GB(ww * .6, .035, .03, 0, base + hh * .55, .045, mat('#2b3b4a'), g, false);
        else {
          GB(ww * .52, hh * .24, .016, 0, base + hh * .4, .045, mat('#f2f4f5', { emissive: '#dbeef8', emissiveIntensity: .3 }), g, false);
          for (let i = -1; i <= 1; i++) GB(ww * .1, hh * .05, .006, i * ww * .12, base + hh * .4 + i * hh * .04, .055, mat('#2b3b4a'), g, false);
        }
        const led = naMat('#e5484d', { emissive: '#e5484d', emissiveIntensity: 1 });
        GB(ww * .3, .03, .02, 0, base + hh * .3, .04, led, g);
        naAnim(x => x.open ? 1 : 0, k => {
          led.color.set('#e5484d').lerp(new THREE.Color('#3cc46e'), k);
          led.emissive.copy(led.color);
        }, 5);
        return;
      }
      if (e.type === 'paSpeaker') {
        const grille = naMat('#d9dde0', { roughness: .6 });
        const pr = Math.max(-90, Math.min(90, +e.pitch || 0)) * Math.PI / 180;
        const led = naMat('#3cc46e', { emissive: '#3cc46e', emissiveIntensity: 1 });
        if ((e.style || 'ceiling') === 'ceiling') {
          C(w / 2, w / 2 * .9, .05, px, base - .025, pz, grille);
          C(w / 2 * .55, w / 2 * .55, .015, px, base - .055, pz, mat('#6b7278'), 0, false);
          C(w / 2 * .12, w / 2 * .12, .012, px + w * .3, base - .055, pz, led, 0, false);
        } else {
          const g = grpRot(px, pz, (+e.rot || 0));
          const pivot = new THREE.Group(); g.add(pivot);
          if (e.style === 'horn') {
            pivot.position.set(0, base + .42, 0); pivot.rotation.x = pr;
            GB(.08, .35, .08, 0, -.3, 0, mat('#6b7278'), pivot);
            const cone = G(new THREE.CylinderGeometry(w / 2, w / 2 * .35, .32, 14), grille, 0, 0, 0, pivot);
            cone.rotation.x = Math.PI / 2;
            GC(.015, .015, .012, 0, -.06, .1, led, pivot, false);
          } else {
            pivot.position.set(0, base + h / 2, 0); pivot.rotation.x = pr;
            GB(w, h, .12, 0, 0, 0, grille, pivot);
            GB(.03, .03, .015, 0, -h * .25, .07, led, pivot, false);
          }
        }
        naAnim(x => x.on !== false ? 1 : 0, (k, x, now) => {
          const pulse = k * (.55 + .45 * Math.sin(now * .008));
          led.color.set('#6b7278').lerp(new THREE.Color('#3cc46e'), pulse);
          led.emissive.copy(led.color); led.emissiveIntensity = 1.4 * pulse;
        }, 5);
        return;
      }
      if (e.type === 'fountain') {
        const ww = M(e.w || 3000), dd = M(e.d || 2000), hh = M(e.h || 600), t = .14;
        const stone = naMat('#c9c4b8', { roughness: .9 }), g = grpRot(px, pz, (+e.rot || 0));
        const pr = Math.max(0, Math.min(80, +e.pitch || 0)) * Math.PI / 180;
        [[0, -dd / 2, ww, t], [0, dd / 2, ww, t], [-ww / 2, 0, t, dd], [ww / 2, 0, t, dd]].forEach(([ox, oz, bw, bd]) => GB(bw, hh, bd, ox, base + hh / 2, oz, stone, g));
        GB(ww - t * 2, .05, dd - t * 2, 0, base + hh * .68, 0, mat('#5fa8c8', { transparent: true, opacity: .78, roughness: .12 }), g, false);
        const stl = e.style || 'jet', n = Math.max(1, Math.min(12, +e.n || 4));
        const jet = mat('#c9ecfa', { transparent: true, opacity: .78, emissive: '#8fd2ee', emissiveIntensity: .25 });
        const jets = [];
        if (stl === 'jet') {
          for (let i = 0; i < n; i++) {
            const jx = -ww / 2 + ww * (i + 1) / (n + 1), jl = hh * .85;
            const jm = G(new THREE.CylinderGeometry(.012, .03, jl, 8), jet, jx + jl / 2 * Math.sin(pr), base + hh * .7 + jl / 2 * Math.cos(pr), 0, g, false);
            jm.rotation.z = -pr; jets.push({ m: jm, jx, jl });
            GC(.04, .05, .05, jx, base + hh * .7, 0, mat('#7d8489'), g, false);
          }
        } else if (stl === 'cascade') {
          const iw = ww * .56, id = dd * .56, step = hh * .42;
          [[0, -id / 2, iw, .09], [0, id / 2, iw, .09], [-iw / 2, 0, .09, id], [iw / 2, 0, .09, id]]
            .forEach(([ox, oz, bw, bd]) => GB(bw, step, bd, ox, base + hh + step / 2, oz, stone, g, false));
          GB(iw - .1, .04, id - .1, 0, base + hh + step * .8, 0, mat('#5fa8c8', { transparent: true, opacity: .78, roughness: .12 }), g, false);
          const sheet = GB(ww * .24, .03, dd - t * 2, 0, base + hh * .95, 0, jet, g, false);
          jets.push({ m: sheet, jx: 0, jl: .01, sheet: true });
        }
        naAnim(x => x.on !== false ? 1 : 0, (k, x, now) => {
          jets.forEach((q, i) => {
            const s = Math.max(.02, k * (1 + .1 * Math.sin(now * .006 + i * 1.3)));
            q.m.visible = k > .02;
            if (q.sheet) { q.m.scale.y = Math.max(.02, k); q.m.position.y = base + hh * .95; }
            else { q.m.scale.y = s; q.m.position.set(q.jx + q.jl / 2 * Math.sin(pr) * s, base + hh * .7 + q.jl / 2 * Math.cos(pr) * s, 0); }
          });
        }, 4);
        colRot(px, pz, ww, dd, base, base + hh, e.rot);
        return;
      }
      if (e.type === 'hedge') {
        const ww = M(e.w || 2000), dd = M(e.d || 600), hh = h, stl = e.style || 'hedge', leaf = naMat('#5f8652', { roughness: .95 });
        const g = grpRot(px, pz, (+e.rot || 0));
        if (stl === 'ball' || stl === 'row') {
          const n = stl === 'row' ? Math.max(2, Math.min(16, Math.round(ww / Math.max(.2, dd * .8)))) : Math.max(1, Math.min(12, Math.round(ww / Math.max(.3, dd))));
          const rad = stl === 'row' ? Math.min(dd, ww / n) * .46 : Math.min(dd, ww / n) * .45;
          for (let i = 0; i < n; i++) {
            const o = G(new THREE.SphereGeometry(rad, 12, 10), leaf, -ww / 2 + (i + .5) * ww / n, base + rad, 0, g);
            o.castShadow = o.receiveShadow = true;
          }
        } else GB(ww, hh, dd, 0, base + hh / 2, 0, leaf, g);
        colRot(px, pz, ww, dd, base, base + hh, e.rot);
        return;
      }
      if (e.type === 'bench') {
        const g = grpRot(px, pz, (+e.rot || 0)), ww = M(e.w || 1500), dd = M(e.d || 500), hh = M(e.h || 450);
        const seat = naMat(e.style === 'stone' ? '#c6c0b4' : e.style === 'metal' ? '#7f8a92' : '#9d784f', { roughness: .75 });
        GB(ww, .05, dd * .7, 0, base + hh, 0, seat, g);
        GB(ww, hh * .55, .04, 0, base + hh + hh * .28, -dd * .32, seat, g);
        [-ww * .4, ww * .4].forEach(xx => [-dd * .25, dd * .25].forEach(zz => GB(.05, hh, .05, xx, base + hh / 2, zz, mat('#4a4c4e', { metalness: .5 }), g, false)));
        colRot(px, pz, ww, dd, base, base + hh + hh * .55, e.rot);
        return;
      }
    }

    /* ---------------- 属性面板与实时绑定（颜色遵循实时选色模式） ---------------- */
    const naFLim = (type, k) => {
      const f = NA_F[k] || ['值', 'Value', 0, 12000, 10];
      return (type === 'roofPv' && k === 'pitch') ? [f[0], f[1], 0, 60, f[4]] : f;
    };
    function naPanel(e) {
      const d = NA_DEF[e.type], nm = extraName(e);
      let rows = '';
      if (d.opts && d.opts.style) rows += `<label>${tr('样式', 'Style')}<select id="na_style">${d.opts.style.map(([v, zh, en]) => `<option value="${v}" ${(e.style || d.opts.style[0][0]) === v ? 'selected' : ''}>${tr(zh, en)}</option>`).join('')}</select></label>`;
      (d.fields || []).forEach(k => {
        const lb = naLabel(e.type, k), f = naFLim(e.type, k);
        const val = e[k] != null ? Math.round(+e[k]) : Math.round(f[2]);
        rows += `<label>${lb[0]} (${k === 'rot' || k === 'pitch' ? '°' : k === 'open' || k === 'drop' ? '%' : 'mm'})<input type="number" id="na_${k}" value="${val}" min="${f[2]}" max="${f[3]}" step="${f[4]}"></label>`;
      });
      if (d.kind === 'rect') {
        rows += `<label>${tr('宽', 'Width')} (mm)<input type="number" id="na_w" value="${Math.round(e.w || 0)}" min="100" max="60000" step="10"></label>
          <label>${tr('进深', 'Depth')} (mm)<input type="number" id="na_d" value="${Math.round(e.d || 0)}" min="100" max="60000" step="10"></label>`;
        if (e.type === 'fireTank') rows += `<div class="full muted" style="font-size:11px">${tr('有效容积', 'Capacity')}: <b>${Math.round((e.w || 0) * (e.d || 0) * (e.h || 0) / 1e9 * 100) / 100} m³</b></div>`;
      } else if (d.kind === 'point') {
        rows += `<label>${tr('宽 / 直径', 'Width / ⌀')} (mm)<input type="number" id="na_w" value="${Math.round(e.w || 0)}" min="30" max="20000" step="10"></label>`;
        if (['fireDoor', 'switchgear', 'bench'].includes(e.type)) rows += `<label>${tr('进深', 'Depth')} (mm)<input type="number" id="na_d" value="${Math.round(e.d || 0)}" min="30" max="10000" step="10"></label>`;
      }
      (d.chks || []).forEach(([k, zh, en]) => {
        rows += `<label class="chk"><input type="checkbox" id="na_chk_${k}" ${e[k] ? 'checked' : ''}> ${tr(zh, en)}</label>`;
      });
      rows += `<label title="${tr('自由选色，2D 符号与 3D 构件同步实时换色', 'Custom colour, 2D and 3D update live')}">${tr('颜色', 'Colour')}<input type="color" id="na_color" value="${naHex(e) || '#7a6a4f'}"></label>`;
      rows += `<label>${tr('位置', 'Position')} X (mm)<input type="number" id="exX" value="${e.a ? Math.round((e.a[0] + e.b[0]) / 2) : Math.round(e.x)}" step="10"></label>
        <label>${tr('位置', 'Position')} Y (mm)<input type="number" id="exY" value="${e.a ? Math.round((e.a[1] + e.b[1]) / 2) : Math.round(e.y)}" step="10"></label>`;
      const tip = tr(d.tip[0], d.tip[1]);
      return `<section><h3>${nm}</h3>
    <div class="form">${nameField(e, nm + ' ' + objNo(state.extras, e, q => q.type))}${rows}</div>
    <div class="muted" style="margin-top:8px">${tip}</div>
    <div class="actions"><button class="btn danger" id="aDel">${tr('删除', 'Delete')}</button><button class="btn" id="back">${tr('← 返回', '← Back')}</button></div></section>`;
    }
    function naBind(id) {
      const d0 = (state.extras || []).find(x => x.id === id); if (!d0) return;
      const d = NA_DEF[d0.type], getE = () => (state.extras || []).find(x => x.id === id);
      const setNum = (bid, fn, min, max, live = false) => {
        const el = $('#' + bid); if (!el) return;
        el.onchange = () => { const v = parseFloat(el.value); if (!isFinite(v)) return;
          (live ? mutateLive3D : mutate)(() => { const e = getE(); if (e) fn(e, Math.max(min, Math.min(max, Math.round(v)))); }); };
      };
      const sty = $('#na_style'); if (sty) sty.onchange = () => mutate(() => { const e = getE(); if (e) e.style = sty.value; });
      (d.fields || []).forEach(k => { const f = naFLim(d0.type, k); setNum('na_' + k, (e, v) => e[k] = v, f[2], f[3], k === d.act); });
      setNum('na_w', (e, v) => e.w = v, 30, 60000);
      setNum('na_d', (e, v) => e.d = v, 30, 60000);
      (d.chks || []).forEach(([k]) => {
        const el = $('#na_chk_' + k); if (el) el.onchange = () => mutateLive3D(() => { const e = getE(); if (e) e[k] = el.checked; });
      });
      const bc = $('#na_color'); if (bc) {
        let before = null;
        bc.oninput = () => {
          const e = getE(); if (!e) return;
          if (!before) before = snap();
          e.color = bc.value; markDirty(); scheduleAutoSave(); renderNotes(); renderSel();
          const sc = window.View3D?.__dbg?.scene;
          if (sc) sc.traverse(o => { const m = o.material; if (m && m.naMatId === id) m.color.set(bc.value); });
        };
        bc.onchange = () => { if (before) { commit(before); before = null; } };
      }
      const move = (bid, axis) => {
        const el = $('#' + bid); if (!el) return;
        el.onchange = () => { const v = parseFloat(el.value); if (!isFinite(v)) return;
          mutate(() => { const e = getE(); if (!e) return;
            if (e.a && e.b) { const dx = axis === 'x' ? v - e.a[0] : 0, dy = axis === 'y' ? v - e.a[1] : 0; e.a = [e.a[0] + dx, e.a[1] + dy]; e.b = [e.b[0] + dx, e.b[1] + dy]; }
            else e[axis] = Math.round(v);
          }); };
      };
      move('exX', 'x'); move('exY', 'y');
      $('#aDel').onclick = () => { ui.sel = { kind: 'extra', id }; deleteSel(); };
      $('#back').onclick = () => { ui.sel = null; renderSel(); renderPanel(); };
    }
    /* 3D 交互：设计态 = 动作 + 选中；预览态 / 漫游 = 只动作（写回方案，进撤销历史，2D/3D 同步） */
    function naAction(id, sel = true) {
      const e = (state.extras || []).find(x => String(x.id) === String(id)); if (!e) return;
      const d = NA_DEF[e.type], f = d.act; if (!f) return;
      const next = (f === 'drop' || (f === 'open' && e.type === 'curtain'))
        ? (+e[f] > 0 ? 0 : 100) : !(e[f] === true || (f === 'on' && e.on !== false));
      mutateLive3D(() => { const cur = (state.extras || []).find(x => String(x.id) === String(id)); if (cur) cur[f] = next; });
      toast(naActTip(e.type, next));
      if (sel) window.select?.({ kind: 'extra', id: e.id });
    }
    const naToast = t => { const d = NA_DEF[t]; return d ? [d.tip[0], d.tip[1]] : null; };
    /* 工具按钮：按用途分组追加到左侧「建筑工具」选项夹，沿用现有 .dtg / .dth / .btn.chip 样式与图标集 */
    const NA_GROUPS = [
      ['消防与安全', 'Fire & safety', ['fireDoor', 'fireShutter', 'smokeDet', 'fireAlarm', 'exitLight', 'fireTank']],
      ['围护与结构', 'Envelope & structure', ['curtainWall', 'foundation', 'roofPv', 'wallClad']],
      ['室内装修细部', 'Interior details', ['curtain', 'skirting', 'featureWall', 'cornice', 'showerGlass']],
      ['机电末端与安防', 'MEP & security', ['hvacDuct', 'hvacVent', 'radiator', 'floorHeat', 'cableTray', 'switchgear', 'lightningRod', 'accessCtrl', 'paSpeaker', 'irBeam']],
      ['制图与景观', 'Drafting & landscape', ['doorWinTable', 'areaTable', 'legendTable', 'scaleBar', 'fountain', 'hedge', 'bench']]
    ];
    const NA_ICONS = {
      fireDoor: 'door-closed', fireShutter: 'blinds', smokeDet: 'circle-dot', fireAlarm: 'triangle-alert', exitLight: 'signpost', fireTank: 'container',
      curtainWall: 'layout-grid', foundation: 'layers', roofPv: 'sun-medium', wallClad: 'brick-wall',
      curtain: 'blinds', skirting: 'minus', featureWall: 'columns-3', cornice: 'panels-top-left', showerGlass: 'separator-horizontal',
      hvacDuct: 'wind', hvacVent: 'air-vent', radiator: 'activity', floorHeat: 'flame', cableTray: 'cable', switchgear: 'server',
      lightningRod: 'zap', accessCtrl: 'scan-face', paSpeaker: 'volume-x', irBeam: 'scan-line',
      doorWinTable: 'file-text', areaTable: 'grid-3x3', legendTable: 'align-justify', scaleBar: 'ruler', fountain: 'waves', hedge: 'sprout', bench: 'armchair'
    };
    (function () {
      const host = document.getElementById('designTools'); if (!host) return;
      NA_GROUPS.forEach(([zh, en, keys]) => {
        const g = document.createElement('div'); g.className = 'dtg';
        const hd = document.createElement('div'); hd.className = 'dth'; hd.dataset.en = en; hd.textContent = zh; g.appendChild(hd);
        keys.forEach(k => {
          const d = NA_DEF[k], b = document.createElement('button');
          b.className = 'btn chip'; b.dataset.dt = k; b.dataset.en = d.en;
          b.title = d.zh + '：' + d.tip[0]; b.dataset.enTitle = d.en + ': ' + d.tip[1];
          const i = document.createElement('i'); i.dataset.lucide = NA_ICONS[k] || 'box'; b.appendChild(i);
          b.appendChild(document.createTextNode(d.zh)); g.appendChild(b);
        });
        host.appendChild(g);
      });
      refreshIcons?.();
    })();
