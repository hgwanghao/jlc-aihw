const out = { tries: [] };
let info = null;
for (let i = 0; i < 12; i++) {
  try { info = await eda.dmt_Project.getCurrentProjectInfo(); } catch (e) { out.err = e.message; }
  if (info) break;
  await new Promise(r => setTimeout(r, 1000));
}
if (!info) return { ok: false, note: 'no project' };
out.keys = Object.keys(info);
out.sample = JSON.stringify(info).slice(0, 1800);
try {
  out.schematics = (await eda.dmt_Schematic.getAllSchematicsInfo() || []).map(s => ({ name: s.name, pages: (s.page || []).map(p => p.name) }));
} catch (e) { out.schErr = e.message; }
try {
  out.boards = (await eda.dmt_Board.getAllBoardsInfo() || []).map(b => ({ name: b.name }));
} catch (e) { out.boardErr = e.message; }
return out;
