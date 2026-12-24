// W39: the raid fields the convoy the island shows. A supply or fuel convoy (op.column.armour false) has no APC and no rear truck, is won with
// the MRAP alone and never has more men than its escort; the armoured column keeps everything. Headless, muted.
// node tools/dev/efc/test-loya-convoy-light.mjs [convoy|forest]
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';
const MAP = process.argv[2] || 'convoy';
const { browser, page, errors } = await openGame({ settings: { map: MAP, mode: 'raid', difficulty: 1 } });
try {
  await page.evaluate(() => { EFC.loya.test = true; EFC_LOYA_RAID.test = true; window.N = 0; });
  const play = (column, men) => page.evaluate(async ([column, men]) => {
    const op = { id: 'light-' + ++N, op: 'column', level: Settings.map === 'forest' ? 'forest-road' : 'convoy', map: Settings.map, seed: 7, column, men, force: 1, allies: [{ id: 'mila', name: 'Mila', level: 1, class: 'volunteer' }], cargo: { tools: 2 }, rebel: { id: 'r1', name: 'Mira', perks: {} } };
    efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({});
    const A = EFC_AMB, box = PL.ent.pos.clone(), step = (s, f) => { for (let i = 0; i < s * 30 && MATCH.state === 'playing' && !(f && f()); i++) { PL.ent.pos.copy(box); PL.ent.health = 100; matchTick(1 / 30, false); } };
    step(0.2); const o = { cars: Object.keys(A.veh), lines: efcAmbList().map((l) => l[0]), brief: efcLoyaBrief(op) }, men0 = () => entities.filter((b) => b.squad === 'w' && ((b.alive && !b.off) || b.efcHeld)).length;
    o.men = men0(); o.reserve = efcEscPool().length; A.goAt = MATCH.time; step(45, () => A.sprung); o.msg = $('msg').textContent; step(15, () => !A.held.length); o.sprung = A.sprung; o.held = A.held.length;
    if (A.veh.apc) { efcVehHit(A.veh.apc, 9999, PL.ent, 'side'); step(0.2); o.early = !!A.done; }
    efcVehHit(A.veh.mrap, 9999, PL.ent, 'side'); step(0.2); o.won = !!A.done && EFC_OBJ.done; o.end = efcAmbList().map((l) => l[0]);
    efcRaidExtract(efcCall('map:data').extracts[0]); step(3); efcSumLeave('hideout'); await new Promise((q) => setTimeout(q, 50)); return o;
  }, [column, men]);
  const fuel = await play({ vehicles: 2, armour: false }, 9), full = await play({ vehicles: 4, armour: true }, 18), old = await play({ vehicles: 3 }, null);
  console.log(JSON.stringify({ fuel, full, old }));
  assert.deepEqual(fuel.cars, ['lead', 'guns', 'mrap']); assert.ok(!fuel.lines.concat(fuel.end).some((l) => /APC/.test(l)) && !/APC/.test(fuel.brief + ' ' + fuel.msg), 'it still speaks of an APC');
  assert.ok(fuel.lines.includes('Destroy the MRAP') && fuel.end.some((l) => /crates/.test(l)), 'its lines: ' + fuel.lines + ' / ' + fuel.end);
  assert.ok(fuel.sprung && fuel.held === 0 && fuel.won, 'the light ambush does not run to its end');
  assert.ok(fuel.men >= 3 && fuel.men + fuel.reserve <= 9, `${fuel.men} men and ${fuel.reserve} in reserve for an escort of 9`);
  assert.ok(full.men + full.reserve <= 18, `${full.men} + ${full.reserve} for an escort of 18`);
  for (const r of [full, old]) { assert.deepEqual(r.cars, ['lead', 'apc', 'guns', 'mrap', 'rear']); assert.ok(r.early === false && r.won && /the (APC|half-track) and the MRAP/.test(r.brief)); }
  assert.deepEqual(errors, []);
  console.log('ok');
} finally { await browser.close(); }
