// 锂电 555 呼吸灯板：单会话完成建工程 + 放器件 + 连线 + 存盘 + 校验
// 原因：该版本客户端重新打开文件夹工程后 getCurrentProjectInfo().data 为空，
//       所以所有操作必须在 createProject 后的同一会话内完成。

const PARTS = [
  { d: 'J1', q: 'TYPE-C-31-M-12',      x: 150,  y: 650, desc: 'Type-C 16P' },
  { d: 'R1', q: '0603WAF5101T5E',      x: 250,  y: 560, desc: '5.1k CC1' },
  { d: 'R2', q: '0603WAF5101T5E',      x: 250,  y: 520, desc: '5.1k CC2' },
  { d: 'U1', q: 'TP4056-42-ESOP8',     x: 420,  y: 650, desc: 'TP4056' },
  { d: 'R3', q: '0603WAF1201T5E',      x: 540,  y: 560, desc: '1.2k PROG' },
  { d: 'C1', q: 'CL21A106KAYNNNE',     x: 330,  y: 560, desc: '10uF in' },
  { d: 'C2', q: 'CL21A106KAYNNNE',     x: 540,  y: 730, desc: '10uF bat' },
  { d: 'D1', q: 'KT-0603R',            x: 330,  y: 780, desc: 'CHRG LED' },
  { d: 'R4', q: '0603WAF1001T5E',      x: 420,  y: 790, desc: '1k' },
  { d: 'U2', q: 'DW01A_C351410',       x: 700,  y: 650, desc: 'DW01A' },
  { d: 'U3', q: 'FS8205',              x: 850,  y: 650, desc: 'FS8205' },
  { d: 'R5', q: '0603WAF1000T5E',      x: 640,  y: 730, desc: '100R' },
  { d: 'C3', q: 'CC0603KRX7R9BB104',   x: 640,  y: 790, desc: '100nF' },
  { d: 'J2', q: 'WT125AL_1.25MMX2PIN', x: 430,  y: 400, desc: 'BAT conn' },
  { d: 'U4', q: 'TLC555QDRG4',         x: 1050, y: 650, desc: 'TLC555' },
  { d: 'R6', q: '0603WAF1001T5E',      x: 950,  y: 560, desc: '1k' },
  { d: 'R7', q: '0603WAF1003T5E',      x: 950,  y: 720, desc: '100k' },
  { d: 'C4', q: 'CC0603KRX7R9BB104',   x: 1050, y: 790, desc: '100nF' },
  { d: 'R8', q: '0603WAF1003T5E',      x: 1150, y: 720, desc: '100k' },
  { d: 'C5', q: 'CL21A106KAYNNNE',     x: 1150, y: 790, desc: '10uF' },
  { d: 'R9', q: '0603WAF2200T5E',      x: 950,  y: 420, desc: '220R' },
  { d: 'D2', q: 'KT-0603R',            x: 1050, y: 420, desc: 'BREATH LED' },
  { d: 'C6', q: 'CC0603KRX7R9BB104',   x: 1150, y: 560, desc: '100nF' }
];

// 网络 -> [位号, 引脚编号]
const NETS = [
  ['VBUS',    [['J1','A4B9'],['J1','B4A9'],['U1','4'],['U1','8'],['C1','2']]],
  ['GND',     [['J1','A1B12'],['J1','B1A12'],['U1','3'],['U1','9'],['U1','1'],['C1','1'],['C2','1'],['R1','2'],['R2','2'],['D1','2'],['D2','2'],['U4','1'],['C4','2'],['C5','1'],['C6','2']]],
  ['CC1',     [['J1','A5'],['R1','1']]],
  ['CC2',     [['J1','B5'],['R2','1']]],
  ['CHRG_N',  [['U1','7'],['R4','2']]],
  ['LED1_A',  [['D1','1'],['R4','1']]],
  ['BAT',     [['J2','1'],['U1','5'],['C2','2'],['R5','1']]],
  ['DW_VCC',  [['U2','5'],['R5','2'],['C3','1']]],
  ['B_MINUS', [['J2','2'],['U2','6'],['U2','4'],['U3','1'],['C3','2']]],
  ['P_MINUS', [['U3','3'],['U2','2']]],
  ['G1',      [['U2','1'],['U3','6']]],
  ['G2',      [['U2','3'],['U3','4']]],
  ['V3V3',    [['U4','8'],['U4','4'],['R6','1'],['C6','1']]],
  ['DISCH',   [['U4','7'],['R6','2'],['R7','1']]],
  ['TMR',     [['U4','2'],['U4','6'],['R7','2'],['C4','1']]],
  ['OUT_N',   [['U4','3'],['R9','1'],['R8','1']]],
  ['CONT',    [['U4','5'],['R8','2'],['C5','2']]],
  ['LED2_A',  [['R9','2'],['D2','1']]]
];

const log = { phase: 'start', placed: 0, wires: 0, errors: [], nets: [] };

try {
  // ---------- 1. 建工程 ----------
  const uuid = await eda.dmt_Project.createProject('board555', 'board555-' + Date.now(), undefined, undefined, 'Type-C + Li-ion + TLC555 breathing LED', '', undefined);
  if (!uuid) throw new Error('createProject 失败');
  await eda.dmt_Project.openProject(uuid);
  // 该版本 headless 会话下 info.data 可能始终为空，改为从 DMT_Schematic 取结构
  let info = null, schs = [];
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 1000));
    try { info = await eda.dmt_Project.getCurrentProjectInfo(); } catch (e) { info = null; }
    try { schs = await eda.dmt_Schematic.getAllSchematicsInfo() || []; } catch (e) { schs = []; }
    if (schs.length > 0) break;
  }
  if (!schs.length) {
    throw new Error('原理图结构取不到：info=' + (info ? JSON.stringify(info).slice(0, 300) : 'null'));
  }
  const sch0 = schs[0];
  const pages = await eda.dmt_Schematic.getAllSchematicPagesInfo() || [];
  const pg = pages.find(p => p.parentSchematicUuid === sch0.uuid) || (sch0.page || [])[0];
  if (!pg) throw new Error('无原理图图页');
  const identity = { projectId: uuid, schematicName: sch0.name, pageName: pg.name };
  log.identityResolved = identity;
  log.phase = 'project-ready';

  // ---------- 2. 放器件并采集引脚坐标 ----------
  const lib = await eda.lib_LibrariesList.getSystemLibraryUuid();
  const pinMap = {};   // designator -> { pinNumber: [x,y] }
  for (const p of PARTS) {
    try {
      const found = await eda.lib_Device.search(p.q, lib, undefined, undefined, 1, 1);
      if (!found || !found.length) { log.errors.push(p.d + ' 未找到'); continue; }
      const item = found[0];
      const res = await eda.sch_SourcePrimitiveComponent.add({
        ...identity, libraryUuid: lib, name: item.name, x: p.x, y: p.y, designator: p.d
      });
      if (!res.ok) { log.errors.push(p.d + ' ' + JSON.stringify(res.error)); continue; }
      log.placed++;
      const geom = await eda.sch_SourcePin.getGeometry({ ...identity, primitiveId: res.value.primitiveId });
      if (geom.ok) {
        pinMap[p.d] = {};
        for (const pin of geom.value) pinMap[p.d][pin.pinNumber] = [pin.x, pin.y];
      } else { log.errors.push(p.d + ' 几何失败'); }
    } catch (e) { log.errors.push(p.d + ' 异常: ' + e.message); }
  }
  log.phase = 'placed';

  // ---------- 3. 连线 ----------
  let counter = 0;
  for (let ni = 0; ni < NETS.length; ni++) {
    const [netName, pins] = NETS[ni];
    const trunkY = 340 - ni * 7;
    const trunkX = 95 + ni * 6;
    let wired = 0;
    for (const [des, pinNo] of pins) {
      const coord = pinMap[des] && pinMap[des][pinNo];
      if (!coord) { log.errors.push(netName + ' 缺坐标 ' + des + '.' + pinNo); continue; }
      const [x, y] = coord;
      const dx = x + 6 + counter * 4;
      counter++;
      const r = await eda.sch_SourcePrimitiveWire.add({
        ...identity,
        line: [[x, y], [dx, y], [dx, trunkY], [trunkX, trunkY]],
        net: netName
      });
      if (r.ok) { log.wires++; wired++; }
      else log.errors.push(netName + ' ' + des + '.' + pinNo + ' ' + JSON.stringify(r.error));
    }
    log.nets.push(netName + ':' + wired + '/' + pins.length);
  }
  log.phase = 'wired';

  // ---------- 4. 存盘 + 屏障 ----------
  if (eda.sch_SourceDocument && eda.sch_SourceDocument.waitForPersistReady) {
    const w = await eda.sch_SourceDocument.waitForPersistReady({ projectId: identity.projectId, timeoutMs: 90000 });
    log.persist = w.ok ? 'ok' : JSON.stringify(w.error);
  }
  log.phase = 'persisted';

  // ---------- 5. 校验 ----------
  try {
    const comps = await eda.sch_SourcePrimitiveComponent.get({ ...identity });
    log.verify = { componentCount: comps && comps.ok && comps.value ? (comps.value.length || 'obj') : 'n/a' };
  } catch (e) { log.verify = 'ERR ' + e.message; }
  try {
    const drc = await eda.sch_Drc.check(false, false, false);
    log.drc = drc;
  } catch (e) { log.drc = 'ERR ' + e.message; }

  log.phase = 'done';
  log.projectId = identity.projectId;
  log.identity = identity;
} catch (e) {
  log.errors.push('FATAL: ' + e.message);
}
return log;
