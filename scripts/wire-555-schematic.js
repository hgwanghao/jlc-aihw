// 锂电 555 呼吸灯板 —— 原理图连线（Source API）
// 策略：每个网络一条水平主干（trunk），每个引脚拉一条独立 x 偏移的支路，
//       全局唯一偏移量避免不同网络的垂直段重叠导致短路；
//       垂直段跨过其它网络的主干只是交叉，不连接。
const P = {
  J1: { A4B9: [115, 695], B4A9: [115, 605], A1B12: [115, 705], B1A12: [115, 595], A5: [115, 675], B5: [115, 615] },
  U1: { VCC: [360, 710], CE: [360, 680], CHRG: [360, 650], GND: [420, 570], EP: [480, 675], TEMP: [480, 650], BAT: [480, 710] },
  C1: { 2: [330, 580], 1: [330, 540] },
  C2: { 2: [540, 750], 1: [540, 710] },
  R1: { 1: [230, 560], 2: [270, 560] },
  R2: { 1: [230, 520], 2: [270, 520] },
  R3: { 1: [520, 560], 2: [560, 560] },
  R4: { 1: [400, 790], 2: [440, 790] },
  R5: { 1: [620, 730], 2: [660, 730] },
  R6: { 1: [930, 560], 2: [970, 560] },
  R7: { 1: [930, 720], 2: [970, 720] },
  R8: { 1: [1130, 720], 2: [1170, 720] },
  R9: { 1: [930, 420], 2: [970, 420] },
  D1: { K: [310, 780], A: [350, 780] },
  D2: { K: [1030, 420], A: [1070, 420] },
  U2: { OD: [660, 660], VM: [660, 650], OC: [660, 640], TD: [740, 640], VCC: [740, 650], GND: [740, 660] },
  U3: { S1: [810, 650], G1: [830, 680], D12a: [850, 680], D12b: [850, 620], G2: [870, 620], S2: [890, 660] },
  U4: { RESET: [990, 635], TRIG: [990, 655], OUT: [990, 645], GND: [990, 665], CONT: [1110, 635], VDD: [1110, 665], DISCH: [1110, 655], THRES: [1110, 645] },
  C3: { 1: [620, 790], 2: [660, 790] },
  C4: { 1: [1030, 790], 2: [1070, 790] },
  C5: { 2: [1150, 810], 1: [1150, 770] },
  C6: { 1: [1130, 560], 2: [1170, 560] },
  J2: { 1: [410, 405], 2: [410, 395] }
};

// 网络 -> 引脚列表（[位号, 引脚名]）
const NETS = [
  ['VBUS',   [['J1','A4B9'],['J1','B4A9'],['U1','VCC'],['U1','CE'],['C1','2']]],
  ['GND',    [['J1','A1B12'],['J1','B1A12'],['U1','GND'],['U1','EP'],['U1','TEMP'],['C1','1'],['C2','1'],['R1','2'],['R2','2'],['D1','K'],['D2','K'],['U4','GND'],['C4','2'],['C5','1'],['C6','2']]],
  ['CC1',    [['J1','A5'],['R1','1']]],
  ['CC2',    [['J1','B5'],['R2','1']]],
  ['CHRG_N', [['U1','CHRG'],['R4','2']]],
  ['LED1_A', [['D1','A'],['R4','1']]],
  ['BAT',    [['J2','1'],['U1','BAT'],['C2','2'],['R5','1']]],
  ['DW_VCC', [['U2','VCC'],['R5','2'],['C3','1']]],
  ['B_MINUS',[['J2','2'],['U2','GND'],['U2','TD'],['U3','S1'],['C3','2']]],
  ['P_MINUS',[['U3','S2'],['U2','VM']]],
  ['G1',     [['U2','OD'],['U3','G1']]],
  ['G2',     [['U2','OC'],['U3','G2']]],
  ['V3V3',   [['U4','VDD'],['U4','RESET'],['R6','1'],['C6','1']]],
  ['DISCH',  [['U4','DISCH'],['R6','2'],['R7','1']]],
  ['TMR',    [['U4','TRIG'],['U4','THRES'],['R7','2'],['C4','1']]],
  ['OUT_N',  [['U4','OUT'],['R9','1'],['R8','1']]],
  ['CONT',   [['U4','CONT'],['R8','2'],['C5','2']]],
  ['LED2_A', [['R9','2'],['D2','A']]]
];

const log = { wires: 0, errors: [], nets: [], opened: null };
try {
  // 等工程加载完成（open --path 后需要时间）
  let info = null;
  for (let i = 0; i < 15; i++) {
    try { info = await eda.dmt_Project.getCurrentProjectInfo(); } catch (e) { info = null; }
    if (info) break;
    await new Promise(r => setTimeout(r, 1000));
  }
  log.waited = true;
  if (!info) {
    const teams = await eda.dmt_Team.getAllTeamsInfo() || [];
    let target = null;
    for (const t of teams) {
      const uuids = await eda.dmt_Project.getAllProjectsUuid(t.uuid) || [];
      for (const u of uuids) {
        const pi = await eda.dmt_Project.getProjectInfo(u);
        const nm = (pi && (pi.friendlyName || pi.name)) || '';
        log.errors.push('found: ' + nm + ' @ ' + t.uuid);
        if (nm.indexOf('555') >= 0 || nm.indexOf('呼吸') >= 0) target = u;
      }
    }
    if (!target) throw new Error('未找到目标工程');
    await eda.dmt_Project.openProject(target);
    await new Promise(r => setTimeout(r, 3000));
    info = await eda.dmt_Project.getCurrentProjectInfo();
    log.opened = target;
  }
  const board = info.data[0];
  const identity = { projectId: info.uuid, schematicName: board.schematic.name, pageName: board.schematic.page[0].name };

  let counter = 0;
  for (const [netName, pins] of NETS) {
    const netIdx = NETS.findIndex(n => n[0] === netName);
    const trunkY = 340 - netIdx * 7;
    const trunkX = 95 + netIdx * 6;
    const added = [];
    for (const [des, pinName] of pins) {
      const coord = P[des] && P[des][pinName];
      if (!coord) { log.errors.push(netName + ' 缺引脚坐标 ' + des + '.' + pinName); continue; }
      const [x, y] = coord;
      const dx = x + 6 + counter * 4;   // 全局唯一纵向支路 x
      counter++;
      const r = await eda.sch_SourcePrimitiveWire.add({
        ...identity,
        line: [[x, y], [dx, y], [dx, trunkY], [trunkX, trunkY]],
        net: netName
      });
      if (!r.ok) log.errors.push(netName + ' ' + des + '.' + pinName + ' -> ' + JSON.stringify(r.error));
      else { log.wires++; added.push(des + '.' + pinName); }
    }
    log.nets.push({ net: netName, pins: pins.length, wired: added.length, trunkY, trunkX });
  }

  if (eda.sch_SourceDocument && eda.sch_SourceDocument.waitForPersistReady) {
    const w = await eda.sch_SourceDocument.waitForPersistReady({ projectId: identity.projectId, timeoutMs: 90000 });
    log.persist = w.ok ? 'ok' : JSON.stringify(w.error);
  }
  const drc = await eda.sch_Drc.check(false, false, false).catch(e => 'ERR ' + e.message);
  log.drc = drc;
} catch (e) { log.errors.push('FATAL: ' + e.message); }
return log;
