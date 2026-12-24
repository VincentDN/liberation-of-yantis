// LoYa town defence (98d): an operation with `defend` is fought as a hold-the-town mission. The right map and brief, green flags, nobody
// about at the start, op.strength men in three waves and no more, the vehicle with the last; clearing them holds the place and the square
// takes you home; an empty square falls to them and the ways out open; dying loses it; an ordinary raid afterwards is an ordinary raid.
// Headless, muted. node tools/dev/efc/test-loya-defence.mjs
import { openGame } from './harness.mjs';

const fails = [], want = (ok, what, got) => { if (!ok) fails.push(`${what}: ${JSON.stringify(got)}`); };
const { browser, page, errors } = await openGame({ noMap: true, settings: { map: 'roadblock', mode: 'raid', difficulty: 1 } });

await page.evaluate(() => {
  EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true;
  window.tough = 0; efcOn('damage', (d, v) => (v === PL.ent ? d * window.tough : undefined));
  window.step = (s, until) => { for (let i = 0; i < 30 * s && !(until && until()); i++) matchTick(1 / 30, false); };
  window.begin = async (more) => {
    efcSumHide(); if (MATCH.state !== 'menu') toMenu(); // as a player does between two raids: the map is rebuilt with nobody on it
    const op = Object.assign({ id: 'op-def', region: 'agia-marina', op: 'ambush', level: 'hilltop', map: 'roadblock', defend: 'Marezha', strength: 12, night: false, seed: 5, rebel: { id: 'player', name: 'Ana', perks: {} },
      allies: [{ id: 'mila', name: 'Mila', class: 'marksman', level: 2 }, { id: 'dragan', name: 'Dragan', class: 'machinegunner', level: 2 }] }, more);
    efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; await mapEnsure(op.map); startMatch({}); step(0.1); return op;
  };
  window.foes = () => entities.filter((e) => e.alive && !e.off && e.squad === 'w');
  window.square = () => { const S = EFC_DEF; PL.ent.pos.copy(S.at0); PL.ent.vel.set(0, 0, 0); };
});

// held, by breaking the attack
const a = await page.evaluate(async () => {
  const op = await begin(), S = EFC_DEF, o = {};
  o.map = [op.map, MAPL.id, S.built, EFC_LC_FLAG.color === EFC_LC_FLAG.ours, TOILES.filter((t) => t.mesh.material.map === (TEX.efcSeahorse || {}).map).length > 0]; o.brief = efcLoyaBrief(op);
  o.start = { foes: foes().length, inSquare: PL.ent.pos.distanceTo(S.at0), allies: EFC_ALLY.on.map((b) => b.pos.distanceTo(PL.ent.pos) < 8), out: efcRaidExtracts().length, list: efcAmbList().map((l) => l[0]) };
  o.waves = S.waves.map((w) => w.men.length); o.car = S.car && [S.car.kind, S.car.root.visible];
  o.seen = []; o.calls = []; const h0 = hudMsg; hudMsg = (t, ...r) => { o.calls.push(t); return h0(t, ...r); };
  for (const w of S.waves) {
    S.t0 = MATCH.time - w.at + 10; S.endAt = S.t0 + S.hold; step(12, () => w.out);
    o.seen.push([foes().length, Math.round(Math.min(...foes().map((b) => b.pos.distanceTo(S.at0))))]);
    step(4); for (const b of foes()) applyDamage(b, 999, PL.ent, WEAPONS.ak74m); step(0.2);
  }
  o.carOn = S.car.root.visible; o.before = S.phase; { // W36: its gunner is as blind in smoke and under a Molotov as any other
    const C = S.car, me = PL.ent, was = me.pos.clone(), n = 12; me.pos.set(C.x + C.ux * n, 0, C.z + C.uz * n); me.pos.y = groundHeight(me.pos.x, me.pos.z, 2); o.look = [efcVehLook(C, me)];
    const real = smokeBlocks; smokeBlocks = () => true; o.look.push(efcVehLook(C, me)); smokeBlocks = real; me.pos.copy(was);
    const hp = C.hp, shots = C.shots; efcMolotovBurst(new V3(C.x, C.y + C.K.h, C.z), me, me.spawnAt); step(3); o.fire = [C.shots - shots, C.tgt, Math.round((hp - C.hp) / C.K.hp * 100)]; }
  efcVehKill(S.car, PL.ent); step(0.2); o.after = S.phase;
  o.shut = efcRaidExtracts().map((x) => [x.id, x.open]); step(30, () => EFC_RAID.state !== 'live');
  hudMsg = h0; o.state = EFC_RAID.state; o.res = EFC_LOYA_RAID.result; o.title = $('efcSumTitle').textContent; return o;
});
console.log('held', JSON.stringify(a));
want(a.map.join() === 'roadblock,roadblock,true,true,true', 'map and green seahorse flags', a.map);
want(/^Defend Marezha: hold the square/.test(a.brief), 'brief', a.brief);
want(a.start.foes === 0 && a.start.inSquare < 2 && a.start.allies.join() === 'true,true' && a.start.out === 0 && /^Get ready/.test(a.start.list[0]), 'the start', a.start);
want(a.waves.join() === '4,5,3' && a.car && a.car.join() === 'mrap,false', 'waves', [a.waves, a.car]);
want(a.seen.every(([n, d], i) => n === a.waves[i] && d > 25), 'each wave comes whole, from outside', a.seen);
want(a.calls.length >= 4 && !a.calls.some((t) => /[{}]|undefined/.test(t)), 'the calls', a.calls);
want(a.carOn && a.before === 'fight' && a.after === 'held', 'men and vehicle gone = held', [a.carOn, a.before, a.after]);
want(a.look.join() === 'true,false' && a.fire[0] === 0 && a.fire[1] === null && a.fire[2] > 8 && a.fire[2] < 16, 'smoke and fire on its vehicle', [a.look, a.fire]);
want(JSON.stringify(a.shut) === '[["square",false]]' && a.state === 'out', 'home from the square', [a.shut, a.state]);
want(a.res && a.res.defence === 'held' && a.res.outcome === 'extracted' && a.title === 'Marezha held', 'result', [a.res, a.title]);

// fallen, by leaving the square to them; you may still get out
const b = await page.evaluate(async () => {
  await begin({ seed: 9, strength: 6 }); const S = EFC_DEF, o = {}; o.car = S.car && S.car.kind !== 'mrap';
  for (const e of EFC_ALLY.on) { e.off = true; e.alive = false; }
  const m = S.waves[0]; S.t0 = MATCH.time - m.at + 1; S.endAt = S.t0 + S.hold; step(3, () => m.out);
  const w = S.sides.map((_, i) => i).filter((i) => !S.waves.some((q) => q.sides.includes(i)))[0], far = S.sides[w ?? 3], p = efcDefFloor(far.x, far.z);
  const away = () => { PL.ent.pos.copy(p); PL.ent.vel.set(0, 0, 0); return S.phase !== 'fight'; };
  step(140, away); o.phase = S.phase; o.owner = S.sq.owner; o.t = Math.round(MATCH.time - S.t0 - m.at);
  o.sq = [S.sq.v, S.sq.n.join('/')]; o.men = foes().map((e) => [e.tactic, Math.round(e.pos.distanceTo(S.at0)), Math.round(e.pos.distanceTo(PL.ent.pos))]);
  const x = efcRaidExtracts(); o.out = x.map((q) => q.open); if (x[0]) efcRaidExtract(x[0]); step(1);
  o.res = EFC_LOYA_RAID.result; o.title = $('efcSumTitle').textContent; return o;
});
console.log('fallen', JSON.stringify(b));
want(b.car, 'a small column brings an APC', b.car);
want(b.phase === 'fallen' && b.owner === 1, 'an empty square falls', b);
want(b.out.length > 0 && b.out.every(Boolean), 'the ways out open', b.out);
want(b.res && b.res.defence === 'fallen' && b.res.outcome === 'extracted' && b.title === 'Marezha has fallen', 'result', [b.res, b.title]);

// time up with some left: held, and they go
const c = await page.evaluate(async () => {
  await begin({ seed: 2 }); const S = EFC_DEF, o = {};
  S.t0 = MATCH.time - S.at[2] + 1; S.endAt = MATCH.time + 6; step(8, () => S.phase === 'held'); o.phase = S.phase; o.left = foes().length;
  step(1); o.rout = foes().every((e) => e.efcRout); window.tough = 1;
  efcRaidExtract({ name: 'The square' }); step(0.5); o.res = EFC_LOYA_RAID.result.defence;
  await begin({ seed: 3 }); applyDamage(PL.ent, 9999, PL.ent, WEAPONS.ak74m); step(1); applyDamage(PL.ent, 9999, PL.ent, WEAPONS.ak74m); step(60, () => EFC_LOYA_RAID.result);
  o.dead = EFC_LOYA_RAID.result && [EFC_LOYA_RAID.result.outcome, EFC_LOYA_RAID.result.defence]; return o;
});
console.log('time up, death', JSON.stringify(c));
want(c.phase === 'held' && c.left > 0 && c.rout && c.res === 'held', 'time up with men left', c);
want(c.dead && c.dead.join() === 'killed,fallen', 'death loses the place', c.dead);

// each wave counts its own dead (40h 'break:wave'): the first wave's dead do not send the second running, its own do
const e = await page.evaluate(async () => {
  window.tough = 0; await begin({ seed: 4 }); const S = EFC_DEF, o = {}, [one, two] = S.waves;
  for (const w of [one, two]) { S.t0 = MATCH.time - w.at + 1; S.endAt = S.t0 + S.hold; step(12, () => w.out); }
  const tick = () => { EFC_BRK.contact = MATCH.time; EFC_BRK.next = 0; for (const b of [...one.men, ...two.men]) efcBrkJoin(b); efcBrkTick(); return two.men.filter((b) => b.alive && b.efcFall).length; };
  const kill = (b) => applyDamage(b, 9999, PL.ent, WEAPONS.ak74m);
  o.n = [one.men.length, two.men.length]; tick(); for (const b of one.men) kill(b); kill(two.men[0]); o.first = tick();
  for (const b of two.men.slice(1, 4)) kill(b); o.own = tick(); return o;
});
console.log('waves', JSON.stringify(e));
want(e.first === 0 && e.own > 0, 'a wave runs for its own dead only', e);

// an ordinary raid on the same map
const d = await page.evaluate(async () => {
  const op = await begin({ id: 'op-road', op: 'checkpoint', level: 'roadblock', defend: null, strength: undefined }), o = {};
  o.on = EFC_DEF.on; o.map = [MAPL.id, EFC_DEF.built, EFC_LC_FLAG.color === EFC_LC_FLAG.theirs, !TEX.efcSeahorse]; o.foes = foes().length; o.out = efcRaidExtracts().length; o.list = efcAmbList().length; o.state = efcCall('defence:state');
  o.brief = efcLoyaBrief(op); efcRaidExtract(efcRaidExtracts()[0]); step(0.5); o.res = 'defence' in EFC_LOYA_RAID.result; o.title = $('efcSumTitle').textContent; return o;
});
console.log('ordinary raid', JSON.stringify(d));
want(!d.on && d.map.join() === 'roadblock,false,true,true' && d.foes > 3 && d.out > 0 && !d.list && !d.state && !d.res && !/Defend/.test(d.brief) && !/held|fallen/.test(d.title), 'an ordinary raid afterwards', d);

await browser.close();
if (errors.length) fails.push(...errors.slice(0, 10));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-defence ok');
