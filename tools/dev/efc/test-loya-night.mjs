// Raids at night, dusk and dawn (96b-efc-loya-night.js). A Quick raid with Time: Night loads the map moonlit with its street lamps on, and the same map by day
// afterwards is exactly the day again; an island operation's op.night does the same; hostiles' eyes are 0.6 as good, the Marksman's are not;
// day birds are silent; other maps and the range stay by day. Then a night raid runs with no page error.
// node tools/dev/efc/test-loya-night.mjs [seconds=30]
import { openGame, startSolo, simRun } from './harness.mjs';
const secs = +(process.argv[2] || 30);
const { browser, page, errors } = await openGame({ noMap: true, settings: { map: 'embruns', mode: 'raid' } });
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const snap = () => ({ atmo: JSON.stringify(MAP_DEFS.embruns.atmo), sky: JSON.stringify(MAP_DEFS.embruns.skyPhoto), sound: MAP_DEFS.embruns.sound.spots.map((s) => s.id).join() });
const day = await page.evaluate(`(${snap})()`);

// the choice on the Quick raid screen, and what it does to the operation
const ui = await page.evaluate(() => {
  const row = () => EFC_RAID_PAGES.raid().rows.find((r) => r.key === 'time'), out = {};
  out.first = row() && row().get(); out.dayOp = efcLoyaQuickOp('embruns', { free: true }).night;
  row().set('night'); out.set = row().get(); out.nightOp = efcLoyaQuickOp('embruns', { free: true }).night; out.operator = efcLoyaQuickOp('embruns').night;
  return out;
});
ok(ui.first === 'day' && ui.dayOp === false, 'Quick raids do not start by day ' + JSON.stringify(ui));
ok(ui.set === 'night' && ui.nightOp === true, 'the Night choice does not reach the operation ' + JSON.stringify(ui));
ok(ui.operator === false, 'the Operator screen (no raid) is at night');

// night map
const night = await page.evaluate(async () => {
  EFC_LOYA_RAID.test = true; // no launch: the map is built here
  efcCall('loya:start', { op: Object.assign(efcLoyaQuickOp('embruns', { free: true })) });
  const other = efcNightWant('simoun') !== 'day' || efcNightWant('range') !== 'day';
  await mapEnsure('embruns');
  const A = CURMAP.def.atmo, w = { efcMarksman: false, squad: 'w' }, m = { efcMarksman: true, squad: 'w' }, n = [efcAiSee(w, PL.ent), efcAiSee(m, PL.ent)];
  return { on: efcCall('raid:night'), other, lit: litOn(), sunI: A.sunI, dayI: EFC_NIGHT.worn.atmo.sunI, sky: SKYP.P && SKYP.P.key, lamps: LAMPS.length,
    birds: (CURMAP.def.sound.spots || []).filter((s) => /bird|dove|gull|cicadas/.test(s.id)).length, see: n[0] / efcNightSee0(w, PL.ent), mk: n[1] / efcNightSee0(m, PL.ent),
    win: WORLD.meshes.some((o) => o.material === MAT.efcNightWin), ready: mapReady('embruns') };
});
ok(night.on && night.ready && night.lit && night.sunI < night.dayI / 2, 'the night map is not moonlit ' + JSON.stringify(night));
ok(!night.other, 'another map is wanted at night');
ok(night.lamps > 0 && night.win, 'no street lamps or no lit windows ' + JSON.stringify(night));
ok(night.birds === 0, 'day birds sing at night');
ok(Math.abs(night.see - 0.6) < 1e-6 && Math.abs(night.mk - 1) < 1e-6, 'night sight ' + night.see + ' marksman ' + night.mk);
await startSolo(page);
const ran = await simRun(page, secs, 'PL.ent.health = 100;');
ok(ran >= Math.min(secs, 5), 'the night raid did not run: ' + ran);

// the same map by day, from an island operation, is a new load and the untouched day
const back = await page.evaluate(async (snapSrc) => {
  const D0 = (EFC_NIGHT.worn.sound.spots || []).length;
  toMenu(); efcCall('loya:start', { op: { id: 'op-day', region: 'oros', op: 'depot', map: 'embruns', night: false, seed: 3, rebel: { id: 'r1', name: 'Mira', perks: {} } } });
  const stale = mapReady('embruns'); await mapEnsure('embruns');
  const s = eval('(' + snapSrc + ')')(), out = { ...s, stale, on: efcCall('raid:night'), win: !!MAT.efcNightWin, see: efcAiSee({ squad: 'w' }, PL.ent) / efcNightSee0({ squad: 'w' }, PL.ent) };
  // and an island operation at night
  efcCall('loya:start', { op: { id: 'op-night', region: 'oros', op: 'depot', map: 'embruns', night: true, seed: 3, rebel: { id: 'r1', name: 'Mira', perks: {} } } });
  out.island = efcNightWant('embruns');
  // dusk and dawn, as the island sends them: the sun low, on the other side in the evening, lamps on, eyes at 0.8
  const op = (time) => ({ id: 'op-' + time, region: 'oros', op: 'depot', map: 'embruns', time, night: time === 'night', seed: 3, rebel: { id: 'r1', name: 'Mira', perks: {} } });
  for (const time of ['dusk', 'dawn']) {
    efcCall('loya:start', { op: op(time) }); const old = mapReady('embruns'); await mapEnsure('embruns'); const A = CURMAP.def.atmo, D = EFC_NIGHT.worn.atmo;
    out[time] = { old, now: efcCall('raid:time'), night: efcCall('raid:night'), lit: litOn(), low: SUN_DIR.y < 0.3, side: Math.sign(A.sun[0] * D.sun[0]), sky: SKYP.P && SKYP.P.key, birds: (A && CURMAP.def.sound.spots || []).length === D0,
      see: efcAiSee({ squad: 'w' }, PL.ent) / efcNightSee0({ squad: 'w' }, PL.ent), storm: csm.lights[0].intensity };
  }
  efcCall('loya:start', { op: op('noon') }); out.odd = efcNightWant('embruns');
  return out;
}, snap.toString());
ok(!back.stale, 'the night map passes for the day map');
ok(back.atmo === day.atmo && back.sky === day.sky && back.sound === day.sound, 'the day is not put back');
ok(!back.on && !back.win && back.see === 1, 'something of the night stays by day ' + JSON.stringify({ on: back.on, win: back.win, see: back.see }));
for (const [time, side] of [['dusk', -1], ['dawn', 1]]) {
  const q = back[time];
  ok(!q.old && q.now === time && !q.night && q.lit && q.low && q.side === side && q.birds && Math.abs(q.see - 0.8) < 1e-6 && q.sky === (time === 'dusk' ? 'qwantani_dusk_2' : 'qwantani_dawn'), time + ' ' + JSON.stringify(q));
}
ok(back.odd === 'day', 'an unknown time of day is not the day');
ok(back.island === 'night', 'an island operation at night is not at night');
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 8));
console.log(JSON.stringify({ ui, night, ran, dusk: back.dusk, dawn: back.dawn }));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-night ok');
