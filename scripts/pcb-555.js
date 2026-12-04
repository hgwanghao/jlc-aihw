const log = { steps: [], errors: [] };
const UUID = '2246d1124a16ebe52651dd5f8ff8d05a454d45a916258cac6ffccfa64e5f01fa';
try {
  // 1. 打开工程
  try { await eda.dmt_Project.openProject(UUID); } catch (e) { log.errors.push('open: ' + e.message); }
  await new Promise(r => setTimeout(r, 4000));
  const schs = await eda.dmt_Schematic.getAllSchematicsInfo() || [];
  log.steps.push({ schematics: schs.map(s => s.name) });

  // 2. 找 PCB 并打开
  let pcbs = [];
  try { pcbs = await eda.dmt_Pcb.getAllPcbsInfo() || []; } catch (e) { log.errors.push('getPcbs: ' + e.message); }
  log.steps.push({ pcbCount: pcbs.length, pcbs: pcbs.map(p => ({ name: p.name, uuid: p.uuid })) });
  if (!pcbs.length) { log.errors.push('工程内没有 PCB'); return log; }

  const pcbUuid = pcbs[0].uuid;
  try {
    const tab = await eda.dmt_EditorControl.openDocument(pcbUuid);
    log.steps.push({ openedPcb: pcbUuid, tab });
  } catch (e) { log.errors.push('openDocument: ' + e.message); }
  await new Promise(r => setTimeout(r, 3000));

  // 3. 导入变更
  try {
    const r = await eda.pcb_Document.importChanges();
    log.steps.push({ importChanges: r });
  } catch (e) { log.errors.push('importChanges: ' + e.message); }
  await new Promise(r => setTimeout(r, 5000));

  // 4. 自动布局
  try {
    const r = await eda.pcb_Document.autoLayout();
    log.steps.push({ autoLayout: r });
  } catch (e) { log.errors.push('autoLayout: ' + e.message); }
  await new Promise(r => setTimeout(r, 3000));

  // 5. 自动布线
  try {
    const r = await eda.pcb_Document.autoRouting();
    log.steps.push({ autoRouting: r });
  } catch (e) { log.errors.push('autoRouting: ' + e.message); }
  await new Promise(r => setTimeout(r, 3000));

  // 6. DRC
  try {
    const d = await eda.pcb_Drc.check(true, false, false);
    log.steps.push({ drc: d });
  } catch (e) { log.errors.push('drc: ' + e.message); }
} catch (e) {
  log.errors.push('FATAL: ' + e.message);
}
return log;
