// LoYa: hunters who catch the band in the open (98q over 98d, GREATEST.md W59): the fight is a hilltop on Elatos ridge with nobody else about,
// you start below it, can be up there well inside the 30 seconds and take it; three waves on foot from every side, each way in joined to the
// top; held, you leave from the top; left alone they take it. Dug in first it is still the prepared ambush. Headless, muted.
// node tools/dev/efc/test-loya-hilltop.mjs [held|fallen|after]   one part only, so the three can run side by side
import { openGame } from './harness.mjs';

const part = process.argv[2] || '', run = (p) => !part || part === p;
const fails = [], want = (ok, what, got) => { if (!ok) fails.push(`${what}: ${JSON.stringify(got)}`); };
const { browser, page, errors } = await openGame({ noMap: true, settings: { map: 'elatos', mode: 'raid', difficulty: 1 } });

await page.evaluate(() => {
  EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true;
  efcOn('damage', (d, v) => (v === PL.ent ? 0 : undefined));
  window.step = (s, until) => { for (let i = 0; i < 30 * s && !(until && until()); i++) matchTick(1 / 30, false); };
  window.begin = async (more) => {
    efcSumHide(); if (MATCH.state !== 'menu') toMenu();
    const op = Object.assign({ id: 'op-hill', region: 'lithia', op: 'ambush', level: 'hilltop', map: 'simoun', camp: null, hill: true, defend: 'the hilltop', strength: 18, night: false, seed: 5, rebel: { id: 'player', name: 'Ana', perks: {} },
      allies: [{ id: 'mila', name: 'Mila', class: 'marksman', level: 2 }, { id: 'dragan', name: 'Dragan', class: 'machinegunner', level: 2 }] }, more);
    efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; await mapEnsure(op.map); startMatch({}); step(0.1); return op;
  };
  window.foes = () => entities.filter((e) => e.alive && !e.off && e.squad === 'w');
  window.top_ = () => { PL.ent.pos.copy(EFC_DEF.at0); PL.ent.vel.set(0, 0, 0); };
});

if (run('held')) {
  const a = await page.evaluate(async () => {
    const op = await begin(), S = EFC_DEF, o = {};
    o.map = [op.map, MAPL.id, S.built, EFC_CAMP.flags, !!EFC_CUT.set]; o.brief = efcLoyaBrief(op); o.boxes = [...EFC_W.map.values()].map((c) => Math.round(hyp(c.x - S.at0.x, c.z - S.at0.z)));
    const way = findPath(PL.ent.pos, S.at0), len = way ? way.reduce((n, p, i) => n + (i ? p.distanceTo(way[i - 1]) : 0), 0) : null;
    o.start = { foes: foes().length, allies: EFC_ALLY.on.length, exits: efcRaidExtracts().length, climb: +(S.at0.y - PL.ent.pos.y).toFixed(1), len: len && Math.round(len), owner: S.sq.owner }; o.list = efcAmbList().map((l) => l[0]);
    o.ways = S.sides.map((w) => { const E = efcDefEntry(w), p = E[0]; return p ? { n: E.length, seen: p.seen, d: Math.round(p.far), path: !!findPath(p, S.at0, navNode(p.x, p.y, p.z)) } : null; });
    o.waves = S.waves.map((w) => [w.at, w.men.length, w.sides.length, !!w.road]); o.hold = S.endAt - S.t0; o.car = !!S.car || !!S.crate;
    o.calls = []; const h0 = hudMsg; hudMsg = (t, ...r) => { o.calls.push(t); return h0(t, ...r); };
    top_(); step(20, () => S.sq.owner === 0); o.taken = [S.sq.owner, Math.round(MATCH.time - S.t0)];
    for (const w of S.waves) { S.t0 = MATCH.time - w.at + 10; S.endAt = S.t0 + S.hold; step(12, () => w.out); o.sent = (o.sent || []).concat(foes().length); step(1); for (const b of foes()) applyDamage(b, 999, PL.ent, WEAPONS.ak74m); step(0.3); }
    o.phase = S.phase; o.home = efcRaidExtracts().map((x) => x.name); o.after = efcAmbList().map((l) => l[0]);
    top_(); step(30, () => EFC_RAID.state !== 'live'); hudMsg = h0; o.state = EFC_RAID.state; o.res = EFC_LOYA_RAID.result; o.title = $('efcSumTitle').textContent; return o;
  });
  console.log('held', JSON.stringify(a));
  want(a.map.join() === 'elatos,elatos,bare,0,false', 'on Elatos, without flags or an Occupier radio', a.map);
  want(/^Hunters have caught you in the open/.test(a.brief), 'brief', a.brief);
  want(a.boxes.length > 0 && a.boxes.every((d) => d < 8), 'only what lies on the hilltop', a.boxes);
  want(a.start.foes === 0 && a.start.allies === 2 && a.start.exits === 0 && a.start.owner === -1 && a.start.climb > 3 && a.start.len > 25 && a.start.len < 60, 'the start below the hilltop', a.start);
  want(/^Take the hilltop, they come in 0:(29|30)/.test(a.list[0]), 'the first line', a.list);
  want(a.ways.length === 4 && a.ways.every((w) => w && !w.seen && w.d > 25 && w.path), 'ways in: joined to the top, unseen, far enough', a.ways);
  want(a.waves.map((w) => w.join('/')).join() === '30/5/1/false,113/7/2/false,195/6/4/false' && a.hold === 255 && !a.car, 'three waves on foot', [a.waves, a.hold]);
  want(a.taken[0] === 0 && a.taken[1] < 20, 'you take it', a.taken); want(a.sent.join() === '5,7,6', 'men on the map', a.sent);
  want(a.calls.includes('The hilltop is ours') && a.calls.includes('They are coming from everywhere!') && !a.calls.some((t) => /[{}]|undefined|square/i.test(t)), 'the calls', a.calls);
  want(a.phase === 'held' && a.home.join() === 'Hilltop' && a.state === 'out' && !/square/i.test([...a.list, ...a.after].join()), 'home from the top', a);
  want(a.res && a.res.defence === 'held' && a.title === 'The hilltop held', 'result', [a.res, a.title]);
}

// nobody up there: from every side they find their way to the top and take it
if (run('fallen')) {
  const b = await page.evaluate(async () => {
    const o = { sides: [] };
    for (const seed of [9, 2]) {
      await begin({ seed, night: seed === 9 }); const S = EFC_DEF; for (const e of EFC_ALLY.on) { e.off = true; e.alive = false; }
      const hide = efcDefFloor(-64, -62), away = () => { PL.ent.pos.copy(hide); PL.ent.vel.set(0, 0, 0); return S.phase === 'fallen'; };
      for (const w of S.waves) w.at = 5; S.t0 = MATCH.time; S.endAt = S.t0 + 400; step(200, away);
      step(40, () => { away(); return foes().every((e) => e.pos.distanceTo(S.at0) < 25); }); // the last of them come up as well
      o.sides.push({ seed, phase: S.phase, t: Math.round(MATCH.time - S.t0), far: foes().map((e) => Math.round(e.pos.distanceTo(S.at0))) });
    }
    const x = efcRaidExtracts(); o.out = x.map((q) => q.open); efcRaidExtract(x[0]); step(0.5); o.res = EFC_LOYA_RAID.result; o.title = $('efcSumTitle').textContent; return o;
  });
  console.log('fallen', JSON.stringify(b));
  want(b.sides.every((s) => s.phase === 'fallen' && s.far.filter((d) => d < 25).length >= 14), 'left alone they take it', b.sides);
  want(b.out.length === 3 && b.out.every(Boolean) && b.res.defence === 'fallen' && b.title === 'The hilltop has fallen', 'result when lost', [b.out, b.res, b.title]);
}

// the same map afterwards: the camp's own defence, then a band that had dug in first
if (run('after')) {
  const c = await page.evaluate(async () => {
    const o = {}; await begin(); efcRaidExtract({ name: 'Hilltop' }); step(0.3);
    await begin({ id: 'op-camp', hill: false, camp: 'oros-camp', defend: 'Oros Camp', level: 'cave' }); { const S = EFC_DEF; o.camp = [S.built, EFC_CAMP.flags > 0, S.sq.owner, S.at[0], S.hold, Math.round(PL.ent.pos.distanceTo(S.at0)), EFC_W.map.size]; }
    await begin({ id: 'op-dug', hill: false, defend: null, strength: 31, prepared: true }); o.dug = [MAPL.id, EFC_DEF.on, EFC_DEF.built, EFC_PREP.on, EFC_CAMP.flags, EFC_W.map.size > 20]; return o;
  });
  console.log('after', JSON.stringify(c));
  want(c.camp.join() === 'true,true,0,60,380,0,0', 'the camp keeps its own pace and flags', c.camp);
  want(c.dug.join() === 'elatos,false,false,true,0,true', 'dug in first: the prepared ambush', c.dug);
}

await browser.close();
if (errors.length) fails.push(...errors.slice(0, 10));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-hilltop ok');
