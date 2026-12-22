// LoYa camp defence (98f over 98d, GREATEST.md W19): Oros Camp is fought on Elatos ridge round the fire, by day and by night: green banners,
// no containers, no enemy radio set, every way in joined to the fire and out of its sight, the men come on foot in three waves; left alone
// they walk in and take it; held, the fire takes you home. A camp in a town is fought on that town's map. Then an ordinary Elatos raid.
// Headless, muted. node tools/dev/efc/test-loya-camp.mjs [held|fallen|after]   one part only, so the three can run side by side
import { openGame } from './harness.mjs';

const walls = 'a prepared camp has its walls and mines, and the fire is still reached';
const part = process.argv[2] || '', run = (p) => !part || part === p;
const fails = [], want = (ok, what, got) => { if (!ok) fails.push(`${what}: ${JSON.stringify(got)}`); };
const { browser, page, errors } = await openGame({ noMap: true, settings: { map: 'elatos', mode: 'raid', difficulty: 1 } });

await page.evaluate(() => {
  EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true;
  efcOn('damage', (d, v) => (v === PL.ent ? 0 : undefined));
  window.step = (s, until) => { for (let i = 0; i < 30 * s && !(until && until()); i++) matchTick(1 / 30, false); };
  window.begin = async (more) => {
    efcSumHide(); if (MATCH.state !== 'menu') toMenu();
    const op = Object.assign({ id: 'op-camp', region: 'lithia', op: 'ambush', level: more && more.camp === null ? 'hilltop' : 'cave', map: 'simoun', camp: 'oros-camp', defend: 'Oros Camp', strength: 10, night: false, seed: 5, rebel: { id: 'player', name: 'Ana', perks: {} },
      allies: [{ id: 'mila', name: 'Mila', class: 'marksman', level: 2 }, { id: 'dragan', name: 'Dragan', class: 'machinegunner', level: 2 }] }, more);
    efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; await mapEnsure(op.map); startMatch({}); step(0.1); return op;
  };
  window.foes = () => entities.filter((e) => e.alive && !e.off && e.squad === 'w');
  window.banners = () => EFC_CAMP.flags;
});

if (run('held')) {
const a = await page.evaluate(async () => {
  const op = await begin(), S = EFC_DEF, o = {};
  o.map = [op.map, MAPL.id, S.built]; o.brief = efcLoyaBrief(op); o.boxes = EFC_W.map.size; o.radio = !!EFC_CUT.set; o.banners = banners();
  o.start = [foes().length, +PL.ent.pos.distanceTo(S.at0).toFixed(1), EFC_ALLY.on.length, efcRaidExtracts().length]; o.list = efcAmbList().map((l) => l[0]);
  const s0 = navNode(S.at0.x, S.at0.y, S.at0.z); o.main = NAV.comp[s0] === NAV.mainComp;
  o.ways = S.sides.map((w) => { const E = efcDefEntry(w), p = E[0]; return p ? { n: E.length, seen: p.seen, d: Math.round(p.far), path: !!findPath(p, S.at0, navNode(p.x, p.y, p.z)) } : null; });
  o.waves = S.waves.map((w) => [w.men.length, !!w.road]); o.car = !!S.car; o.crate = !!S.crate;
  o.calls = []; const h0 = hudMsg; hudMsg = (t, ...r) => { o.calls.push(t); return h0(t, ...r); };
  for (const w of S.waves) { S.t0 = MATCH.time - w.at + 10; S.endAt = S.t0 + S.hold; step(12, () => w.out); step(1); for (const b of foes()) applyDamage(b, 999, PL.ent, WEAPONS.ak74m); step(0.3); }
  o.phase = S.phase; o.home = efcRaidExtracts().map((x) => x.name); o.after = efcAmbList().map((l) => l[0]);
  step(30, () => EFC_RAID.state !== 'live'); hudMsg = h0; o.state = EFC_RAID.state; o.res = EFC_LOYA_RAID.result; o.title = $('efcSumTitle').textContent; return o;
});
console.log('held', JSON.stringify(a));
want(a.map.join() === 'elatos,elatos,true', 'the camp is on Elatos', a.map);
want(/^Defend Oros Camp: hold the camp/.test(a.brief), 'brief', a.brief);
want(a.boxes === 0 && !a.radio && a.banners > 0, 'your own place: no loot, no enemy radio, green banners', [a.boxes, a.radio, a.banners]);
want(a.start.join() === `0,${a.start[1]},2,0` && a.start[1] < 2 && a.main, 'the start by the fire', a.start);
want(a.ways.every((w) => w && !w.seen && w.d > 25 && w.path), 'ways in: joined to the fire, unseen, far enough', a.ways);
want(a.waves.reduce((n, w) => n + w[0], 0) === 10 && a.waves.every((w) => w[0] > 0 && !w[1]) && !a.car && !a.crate, 'waves on foot', [a.waves, a.car, a.crate]);
want(a.calls.length >= 4 && !a.calls.some((t) => /[{}]|undefined|square/i.test(t)), 'the calls', a.calls);
want(a.phase === 'held' && a.home.join() === 'Camp' && a.state === 'out' && !/square/i.test([...a.list, ...a.after].join()), 'home by the fire', a);
want(a.res && a.res.defence === 'held' && a.title === 'Oros Camp held', 'result', [a.res, a.title]);
}

// by night; every wave, nobody to stop them: they find their way to the fire from each side
if (run('fallen')) {
const b = await page.evaluate(async () => {
  const o = { sides: [] };
  for (const seed of [9, 2]) {
    await begin({ seed, night: true }); const S = EFC_DEF; o.night = efcCall('raid:night'); for (const e of EFC_ALLY.on) { e.off = true; e.alive = false; }
    const hide = efcDefFloor(-64, 62), away = () => { PL.ent.pos.copy(hide); PL.ent.vel.set(0, 0, 0); return S.phase === 'fallen'; };
    for (const w of S.waves) { w.at = 5; } S.t0 = MATCH.time; S.endAt = S.t0 + 400; step(200, away);
    o.sides.push({ seed, phase: S.phase, t: Math.round(MATCH.time - S.t0), sides: S.waves.map((w) => w.sides), far: foes().map((e) => Math.round(e.pos.distanceTo(S.at0))) });
    if (seed === 2) { const x = efcRaidExtracts(); o.out = x.map((q) => q.open); efcRaidExtract(x[0]); step(0.5); o.res = EFC_LOYA_RAID.result; o.title = $('efcSumTitle').textContent; }
  }
  // prepared: a wall towards each way in, mines on the track, every way still open
  await begin({ prepared: true, id: 'op-dug' }); { const S = EFC_DEF; o.dug = [EFC_PREP.walls.length, EFC_MINE.list.length, S.sides.every((w) => { const p = efcDefEntry(w)[0]; return !!findPath(p, S.at0, navNode(p.x, p.y, p.z)); }), PL.ent.pos.distanceTo(S.at0) < 2, EFC_PREP.on]; }
  await begin({ id: 'op-bare' }); o.bare = [EFC_PREP.walls.length, EFC_MINE.list.length];
  return o;
});
want(b.dug.join() === '4,3,true,true,false' && b.bare.join() === '0,0', walls, [b.dug, b.bare]);
console.log('fallen', JSON.stringify(b));
want(b.night, 'night', b.night);
want(b.sides.every((s) => s.phase === 'fallen'), 'left alone they take it', b.sides);
want(b.out && b.out.length === 3 && b.out.every(Boolean) && b.res.defence === 'fallen' && b.title === 'Oros Camp has fallen', 'result when lost', [b.out, b.res, b.title]);
}

if (run('after')) {
const c = await page.evaluate(async () => {
  const o = {}, op = { op: 'ambush', level: 'hilltop', defend: 'the camp at Marezha', camp: 'agia-marina', region: 'agia-marina', map: 'claudov' };
  o.town = [efcLoyaMissionMap(op), efcLoyaBrief(op)];
  await begin(); efcRaidExtract({ name: 'Camp' }); step(0.3); // straight after a camp defence, so the map is built again
  await begin({ id: 'op-hill', op: 'ambush', camp: null, defend: null, strength: undefined });
  o.on = EFC_DEF.on; o.map = [MAPL.id, EFC_DEF.built]; o.boxes = EFC_W.map.size; o.foes = foes().length; o.radio = !!EFC_CUT.set; o.banners = banners(); return o;
});
console.log('after', JSON.stringify(c));
want(c.town[0] === 'roadblock' && /^Defend the camp at Marezha: hold the square/.test(c.town[1]), 'a camp in a town', c.town);
want(!c.on && c.map.join() === 'elatos,false' && c.boxes > 20 && c.foes > 5 && c.radio && !c.banners, 'an ordinary Elatos raid afterwards', c);
}

await browser.close();
if (errors.length) fails.push(...errors.slice(0, 10));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-camp ok');
