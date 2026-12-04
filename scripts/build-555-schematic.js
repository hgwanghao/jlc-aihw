// 锂电池供电 555 呼吸灯板 —— 原理图建板（Source API）
// 注意：坐标单位为 0.01inch（10mil）
const SKIP = true;

const log = { steps: [], parts: [], errors: [] };
function rec(o) { log.steps.push(o); }

// 器件表：designator / 搜索关键字 / 期望立创号 / 位置
const PARTS = [
  { d: 'J1',  q: 'TYPE-C-31-M-12',        lcsc: 'C165948',      x: 150,  y: 650, desc: 'Type-C 16P' },
  { d: 'R1',  q: '0603WAF5101T5E',        lcsc: '',             x: 250,  y: 560, desc: '5.1k CC1' },
  { d: 'R2',  q: '0603WAF5101T5E',        lcsc: '',             x: 250,  y: 520, desc: '5.1k CC2' },
  { d: 'U1',  q: 'TP4056-42-ESOP8',       lcsc: 'C16581',       x: 420,  y: 650, desc: 'TP4056 充电' },
  { d: 'R3',  q: '0603WAF1201T5E',        lcsc: 'C22765',       x: 540,  y: 560, desc: '1.2k PROG' },
  { d: 'C1',  q: 'CL21A106KAYNNNE',       lcsc: 'C15850',       x: 330,  y: 560, desc: '10uF 输入' },
  { d: 'C2',  q: 'CL21A106KAYNNNE',       lcsc: 'C15850',       x: 540,  y: 730, desc: '10uF 输出' },
  { d: 'D1',  q: 'KT-0603R',              lcsc: 'C2286',        x: 330,  y: 780, desc: '充电指示 LED' },
  { d: 'R4',  q: '0603WAF1001T5E',        lcsc: 'C21190',       x: 420,  y: 790, desc: '1k 指示限流' },
  { d: 'U2',  q: 'DW01A_C351410',         lcsc: 'C351410',      x: 700,  y: 650, desc: 'DW01A 保护' },
  { d: 'U3',  q: 'FS8205',                lcsc: 'C32254',       x: 850,  y: 650, desc: 'FS8205 双 MOS' },
  { d: 'R5',  q: '0603WAF1000T5E',        lcsc: '',             x: 640,  y: 730, desc: '100R' },
  { d: 'C3',  q: 'CC0603KRX7R9BB104',     lcsc: 'C14663',       x: 640,  y: 790, desc: '100nF' },
  { d: 'J2',  q: 'WT125AL_1.25MMX2PIN',   lcsc: 'C9900020374',  x: 430,  y: 400, desc: '电池座' },
  { d: 'U4',  q: 'TLC555QDRG4',           lcsc: 'C7707',        x: 1050, y: 650, desc: 'TLC555' },
  { d: 'R6',  q: '0603WAF1001T5E',        lcsc: 'C21190',       x: 950,  y: 560, desc: '1k' },
  { d: 'R7',  q: '0603WAF1003T5E',        lcsc: 'C25803',       x: 950,  y: 720, desc: '100k' },
  { d: 'C4',  q: 'CC0603KRX7R9BB104',     lcsc: 'C14663',       x: 1050, y: 790, desc: '100nF 定时' },
  { d: 'R8',  q: '0603WAF1003T5E',        lcsc: 'C25803',       x: 1150, y: 720, desc: '100k 积分' },
  { d: 'C5',  q: 'CL21A106KAYNNNE',       lcsc: 'C15850',       x: 1150, y: 790, desc: '10uF 积分' },
  { d: 'R9',  q: '0603WAF2200T5E',        lcsc: '',             x: 950,  y: 420, desc: '220R 限流' },
  { d: 'D2',  q: 'KT-0603R',              lcsc: 'C2286',        x: 1050, y: 420, desc: '呼吸 LED' },
  { d: 'C6',  q: 'CC0603KRX7R9BB104',     lcsc: 'C14663',       x: 1150, y: 560, desc: '100nF 去耦' }
];

try {
  const projectName = 'li-ion-555-breathing';
  const uuid = await eda.dmt_Project.createProject('锂电555呼吸灯', projectName, undefined, undefined, 'Type-C 充电 + 锂电保护 + 555 呼吸灯', '', undefined);
  rec({ step: 'createProject', uuid });
  if (!uuid) throw new Error('createProject 返回空');

  const opened = await eda.dmt_Project.openProject(uuid);
  rec({ step: 'openProject', ok: !!opened });
  await new Promise(r => setTimeout(r, 2500));

  const info = await eda.dmt_Project.getCurrentProjectInfo();
  const board = info.data[0];
  const identity = { projectId: info.uuid, schematicName: board.schematic.name, pageName: board.schematic.page[0].name };
  rec({ step: 'identity', identity });

  const lib = await eda.lib_LibrariesList.getSystemLibraryUuid();

  for (const p of PARTS) {
    try {
      const found = await eda.lib_Device.search(p.q, lib, undefined, undefined, 1, 1);
      if (!found || !found.length) { log.errors.push(p.d + ' 未找到: ' + p.q); continue; }
      const item = found[0];
      const res = await eda.sch_SourcePrimitiveComponent.add({
        ...identity,
        libraryUuid: lib,
        name: item.name,
        x: p.x, y: p.y,
        designator: p.d
      });
      if (!res.ok) { log.errors.push(p.d + ' add 失败: ' + JSON.stringify(res.error)); continue; }

      const geom = await eda.sch_SourcePin.getGeometry({ ...identity, primitiveId: res.value.primitiveId });
      log.parts.push({
        designator: p.d,
        desc: p.desc,
        deviceName: item.name,
        lcsc: item.supplierId,
        primitiveId: res.value.primitiveId,
        pins: geom.ok ? geom.value.map(x => ({ n: x.pinNumber, name: x.pinName, x: x.x, y: x.y, side: x.side })) : []
      });
    } catch (e) { log.errors.push(p.d + ' 异常: ' + e.message); }
  }

  // 等持久化落盘
  if (eda.sch_SourceDocument && eda.sch_SourceDocument.waitForPersistReady) {
    const w = await eda.sch_SourceDocument.waitForPersistReady({ projectId: identity.projectId, timeoutMs: 60000 });
    rec({ step: 'persist', ok: w.ok, value: w.value || w.error });
  }

  rec({ step: 'done', placed: log.parts.length, errors: log.errors.length });
} catch (e) {
  log.errors.push('FATAL: ' + e.message);
}
return log;
