// W110: what the island and the operation card say about mines before a raid (island/loya/minefields.js, efcMfFor in 97n) is what the raid has,
// for every kind of fight on the island. And a walk unarmed: a field seen is in the result, and marked in the next raid (99d, 99f).
// Headless, muted: node tools/dev/efc/test-loya-mines-ahead.mjs [part of 3: 1, 2 or 3]
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openGame, launchEfcBrowser, REPO } from './harness.mjs';
const { minesAhead } = await import(pathToFileURL(path.join(REPO, 'island/loya/minefields.js')).href);

const T = (region, map, op, level, o) => ({ region, map, op, level, ...o });
const ALL = [ // as opFor (island/loya/bridge.js) writes them
  ...['embruns', 'meltem', 'floreal', 'givre', 'lotissement', 'tephra', 'sable'].map((m) => T('kastro', m, 'depot', 'settlement')),
  T('agia-marina', 'claudov', 'depot', 'settlement'), T('fort-orion', 'claudov', 'outpost', 'compound'), T('vrisi', 'village', 'depot', 'village'), T('myrtia', 'village', 'depot', 'village'), T('korfos', 'simoun', 'depot', 'settlement'),
  T('oros', 'simoun', 'checkpoint', 'roadblock'), T('oros', 'claudov', 'checkpoint', 'checkpoint'), T('korfos', 'simoun', 'ambush', 'cave'), T('agia-marina', 'claudov', 'ambush', 'cave'), T('vrisi', 'village', 'ambush', 'hilltop'),
  T('vrisi', 'village', 'column', 'convoy'), T('vrisi', 'village', 'column', 'forest-road'), T('vrisi', 'village', 'ambush', 'hilltop', { patrol: true }), T('korfos', 'simoun', 'ambush', 'cave', { prepared: true }), T('korfos', 'simoun', 'depot', 'settlement', { response: 0 }),
];
const part = +process.argv[2] || 0, browser = await launchEfcBrowser(['--mute-audio']), { page, errors } = await openGame({ browser, w: 320, h: 180, settings: { map: 'claudov' } });
try {
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0; EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true;
    window.GO = async (o) => {
      efcSumHide(); if (MATCH.state === 'playing') efcCall('raid:leave'); EFC_LOYA_RAID.result = null;
      const op = efcLoyaOpMap({ id: 'w' + Math.random(), night: false, seed: 42, response: 1, rebel: { id: 'player', name: 'L', perks: {} }, allies: [], ...o }); EFC_LOYA_OP.op = op; EFC_LOYA_OP.rebel = op.rebel; const card = /<dt>Mines<\/dt>/.test(efcLoyaOpCardHtml());
      Settings.map = op.map; await mapEnsure(op.map); efcCall('loya:start', { op, rebel: op.rebel }); startMatch({}); for (let i = 0; i < 5; i++) matchTick(1 / 30, false); return { map: op.map, card, n: EFC_MF.fields.length };
    };
  });
  for (const [i, o] of ALL.entries()) {
    if (part && i % 3 !== part - 1) continue;
    const said = minesAhead({ response: 1, ...o }), r = await page.evaluate((q) => GO(q), o), name = [o.region, o.op, o.level, r.map].join(' ');
    console.log(name, JSON.stringify([said, r.card, r.n])); assert.equal(r.n > 0, said, name + ': the island'); assert.equal(r.card, said, name + ': the card');
  }
  if (!part || part === 1) {
    const s = await page.evaluate(async () => {
      const out = {}; await GO({ region: 'agia-marina', map: 'claudov', op: 'depot', level: 'settlement', scout: true, free: true, response: 2 }); efcAiSee = () => 0;
      const me = PL.ent, look = (F, d, at) => { const [x, z] = at || efcMfXZ(F, 0, d); me.pos.set(x, groundHeight(x, z, F.y + 1, 0.1), z); PL.yaw = me.yaw = Math.atan2(-(F.x - x), -(F.z - z)); PL.pitch = me.pitch = -0.05; };
      const L = EFC_MF.fields; out.n = L.length; out.before = EFC_SCT.mines.size; out.F = [L[1].i, L[1].x, L[1].z];
      const clear = Array.from({ length: 32 }, (_, k) => [L[1].x + Math.cos(k * TAU / 16) * (k < 16 ? 7 : 11), L[1].z + Math.sin(k * TAU / 16) * (k < 16 ? 7 : 11)]).filter(([x, z]) => { const y = groundHeight(x, z, L[1].y + 1, 0.1); return botSpotFree(x, z, y, false) && lineClear(new V3(x, y + 1.54, z), new V3(L[1].x, L[1].y + 1, L[1].z)); });
      out.clear = clear.length; const at = clear[0]; // a place to stand with nothing in the way
      for (let i = 0; i < 90 && !EFC_SCT.mines.size && at; i++) { look(L[1], 0, at); matchTick(1 / 30, true); } out.seen = [...EFC_SCT.mines]; out.reach = !!efcMfReach(me);
      EFC_SCT.mines.add(L[0].i); const r = {}; efcRaidExtract(efcCall('map:data').extracts[0]); for (let i = 0; i < 90 && !EFC_LOYA_RAID.result; i++) matchTick(1 / 30, false); out.result = EFC_LOYA_RAID.result && EFC_LOYA_RAID.result.scout;
      await GO({ region: 'agia-marina', map: 'claudov', op: 'depot', level: 'settlement', response: 2, scouted: { seen: [], radio: false, ways: [], mines: [1] } });
      const F = EFC_MF.fields.find((f) => f.i === 1); out.same = Math.abs(F.x - out.F[1]) + Math.abs(F.z - out.F[2]) < 0.01; out.marks = efcCall('scouted:state').marks;
      const shown = () => { matchTick(1 / 30, true); camera.updateMatrixWorld(); efcScdDraw(); return EFC_SCD.rows.filter((q) => q.style.display === 'block').map((q) => q.textContent); };
      look(F, 16); out.shown = shown(); for (const m of F.mines.slice()) efcMineDrop(m); look(F, 16); out.cleared = shown(); return out;
    });
    console.log(JSON.stringify(s));
    assert.equal(s.n, 2); assert.equal(s.before, 0); assert.deepEqual(s.seen, [1]); assert.ok(!s.reach); assert.deepEqual(s.result && s.result.mines, [0, 1]);
    assert.ok(s.same, 'the same field'); assert.deepEqual(s.marks, ['Minefield']); assert.match(s.shown.join(), /^Minefield, 1\d m$/); assert.deepEqual(s.cleared, []);
  }
  assert.deepEqual(errors, []); console.log('test-loya-mines-ahead ok');
} finally { await browser.close(); }
