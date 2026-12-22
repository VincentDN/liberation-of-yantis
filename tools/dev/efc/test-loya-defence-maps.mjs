// LoYa town defence on every map it can be fought on (98d, W46): the place is defended on the ground where it was freed. For each: the right
// map, the ways in far enough and walkable to the square, you and your allies on your feet in it, the waves whole and unseen, the last
// attackers reaching the square, the calls whole, home at the end. Headless, muted, no rendering.
// node tools/dev/efc/test-loya-defence-maps.mjs [map ...]
import { openGame } from './harness.mjs';

// place, its map on the island, the map it is defended on, what is held
const ALL = [['agia-marina', 'claudov', 'claudov', 'square'], ['vrisi', 'village', 'village', 'square'], ['pelekas', 'simoun', 'simoun', 'square'], ['fort-orion', 'claudov', 'outpost', 'yard'],
  ...[['embruns', 'fish market'], ['meltem', 'square'], ['floreal', 'glasshouse'], ['givre', 'station hall'], ['lotissement', 'street'], ['tephra', 'works yard'], ['sable', 'covered market']].map(([m, s]) => ['kastro', m, m, s])];
const only = process.argv.slice(2), list = ALL.filter((r) => !only.length || only.includes(r[2]));
const fails = [], want = (ok, what, got) => { if (!ok) fails.push(`${what}: ${JSON.stringify(got)}`); };
const { browser, page, errors } = await openGame({ noMap: true, settings: { map: 'claudov', mode: 'raid', difficulty: 1 } });
await page.evaluate(() => { EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; efcOn('damage', (d, v) => (v === PL.ent || v.efcAlly ? 0 : undefined)); });

for (const [region, map, on, spot] of list) {
  const r = await page.evaluate(async ([region, map]) => {
    const step = (s, until) => { for (let i = 0; i < 30 * s && !(until && until()); i++) matchTick(1 / 30, false); }, foes = () => entities.filter((e) => e.alive && !e.off && e.squad === 'w');
    efcSumHide(); if (MATCH.state !== 'menu') toMenu();
    const op = { id: 'op-' + map, region, op: 'depot', level: 'village', map, defend: 'Testovo', strength: 14, night: false, seed: 5, rebel: { id: 'player', name: 'Ana', perks: {} },
      allies: ['mila', 'dragan', 'ivana', 'petar'].map((id) => ({ id, name: id, class: 'insurgent', level: 1 })), volunteers: [1, 2, 3, 4].map((k) => ({ id: 'from-t-' + k, name: 'V' + k, from: 'Testovo', class: 'volunteer', level: 1 })) };
    const calls = [], h0 = hudMsg; hudMsg = (t, ...a) => { calls.push(t); return h0(t, ...a); };
    efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; await mapEnsure(op.map); startMatch({}); step(0.1);
    const S = EFC_DEF, me = PL.ent, o = { map: MAPL.id, brief: efcLoyaBrief(op), foes: foes().length, me: +me.pos.distanceTo(S.at0).toFixed(1), dy: +(S.at0.y - gy0(S.at0.x, S.at0.z)).toFixed(1), allies: EFC_ALLY.on.map((b) => +b.pos.distanceTo(S.at0).toFixed(1)) };
    o.main = NAV.comp[navNode(S.at0.x, S.at0.y, S.at0.z)] === NAV.mainComp;
    o.ways = S.sides.map((w) => { const L = efcDefEntry(w); return [Math.round(hyp(w.x - S.at0.x, w.z - S.at0.z)), L.length, L.filter((p) => p.seen).length]; });
    step(14); o.said = calls.some((t) => /^Four of .+'s people stand with you\.$/.test(t)); // W79
    o.waves = S.waves.map((w) => w.men.length); o.seen = []; o.reach = [];
    for (const w of S.waves) {
      S.t0 = MATCH.time - w.at + 10; S.endAt = MATCH.time + 400; step(12, () => w.out);
      o.seen.push([foes().length, Math.round(Math.min(...foes().map((b) => b.pos.distanceTo(S.at0))))]);
      // you and yours step aside: every way must lead them into the square
      for (const b of EFC_ALLY.on.concat(me)) b.off = true;
      const t0 = MATCH.time, inSq = new Set(); step(75, () => { for (const b of w.men) if (hyp(b.pos.x - S.at0.x, b.pos.z - S.at0.z) < S.post.r && Math.abs(b.pos.y - S.at0.y) < 2.5) inSq.add(b); return inSq.size === w.men.length; });
      o.reach.push([inSq.size, w.men.length, Math.round(MATCH.time - t0)]); if (inSq.size < w.men.length) o.stuck = (o.stuck || []).concat(w.men.filter((b) => !inSq.has(b)).map((b) => [w.i, b.efcDefWay, ...b.pos.toArray().map(Math.round), b.tactic]));
      for (const b of EFC_ALLY.on.concat(me)) b.off = false;
      S.sq.v = 1; S.sq.owner = 0; for (const b of foes()) applyDamage(b, 999, me, WEAPONS.ak74m); step(0.2); if (S.phase === 'fallen') break;
    }
    if (S.car) {
      const V = S.car, R = S.waves[2].road, C = S.crate; o.car = V.kind;
      o.crate = [+hyp(S.layout.crate.x - S.at0.x, S.layout.crate.z - S.at0.z).toFixed(1), NAV.comp[navNode(S.layout.crate.x, S.at0.y, S.layout.crate.z)] === NAV.mainComp, COL.filter((c) => c.x1 > S.layout.crate.x - 0.5 && c.x0 < S.layout.crate.x + 0.5 && c.z1 > S.layout.crate.z - 0.4 && c.z0 < S.layout.crate.z + 0.4 && c.y1 > S.at0.y + 0.15 && c.y0 < S.at0.y + 1).length];
      // the whole road, clear of walls; and where it ends up it looks into the square
      o.walls = 0; for (let p = R.from; (R.stop - p) * R.dir >= 0; p += R.dir * 0.5) { if (Math.abs(p) > 60) continue; const x = R.axis === 'x' ? p : R.line, z = R.axis === 'x' ? R.line : p, g = gy0(x, z), h = R.axis === 'x' ? V.K.half : [V.K.half[1], V.K.half[0]]; o.walls += COL.some((c) => c.x1 > x - h[0] && c.x0 < x + h[0] && c.z1 > z - h[1] && c.z0 < z + h[1] && c.y1 > g + 0.4 && c.y0 < g + V.K.h && !(c.x0 < MAP.x0 + 0.7)); }
      step(25, () => S.car.v === 0 && Math.abs(S.car[S.car.axis] - S.waves[2].road.stop) < 0.5); o.stop = Math.abs(S.car[S.car.axis] - S.waves[2].road.stop) < 0.5; const eye = new V3(V.x, V.y + 2.9, V.z), at = new V3(); o.sees = 0; for (let k = 0; k < 24; k++) { const a = k * 2.4, q = Math.sqrt(k / 24) * S.post.r, p = efcDefFloor(S.at0.x + Math.sin(a) * q, S.at0.z + Math.cos(a) * q); at.set(p.x, p.y + 1.5, p.z); if (efcVehThrough(V, () => lineClear(eye, at))) o.sees++; }
      efcVehKill(S.car, me);
    }
    step(0.3); o.phase = S.phase; me.pos.copy(S.at0); me.vel.set(0, 0, 0); step(30, () => { me.pos.copy(S.at0); return EFC_RAID.state !== 'live'; }); o.state = EFC_RAID.state; o.res = EFC_LOYA_RAID.result && EFC_LOYA_RAID.result.defence; o.calls = calls; hudMsg = h0; return o;
  }, [region, map]);
  console.log(on, JSON.stringify(r));
  want(r.map === on, on + ' map', r.map);
  want(r.brief.startsWith(`Defend Testovo: hold the ${spot} `), on + ' brief', r.brief);
  want(!r.foes && r.me < 2 && r.main && r.allies.length === 8 && r.allies.every((d) => d < 9) && r.said, on + ' start', [r.foes, r.me, r.main, r.allies, r.said]);
  want(r.ways.length >= 3 && r.ways.every(([d, n]) => d >= 28 && n >= 6), on + ' ways in', r.ways);
  want(r.waves.reduce((a, b) => a + b, 0) === 14 && r.seen.every(([n, d], i) => n === r.waves[i] && d > 20), on + ' waves whole, from outside', r.seen);
  want(r.reach.every(([n, of]) => n >= of - 1), on + ' they reach it', [r.reach, r.stuck]);
  want(!!r.car === !['meltem', 'givre'].includes(on), on + ' its vehicle', r.car);
  if (r.car) want(r.crate[0] < 9 && r.crate[1] && !r.crate[2] && !r.walls && r.sees >= 3, on + ' the crate in the square, a clear road, a view of the square', [r.crate, r.walls, r.sees]);
  want(!r.car || r.stop, on + ' the vehicle gets to its place', r.stop);
  want(r.phase === 'held' && r.state === 'out' && r.res === 'held', on + ' held', [r.phase, r.state, r.res]);
  want(!r.calls.some((t) => /[{}]|undefined/.test(t)), on + ' calls', r.calls);
}
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 10));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-defence-maps ok');
