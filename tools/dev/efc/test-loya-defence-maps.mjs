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
      allies: ['mila', 'dragan', 'ivana', 'petar'].map((id) => ({ id, name: id, class: 'insurgent', level: 1 })) };
    const calls = [], h0 = hudMsg; hudMsg = (t, ...a) => { calls.push(t); return h0(t, ...a); };
    efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; await mapEnsure(op.map); startMatch({}); step(0.1);
    const S = EFC_DEF, me = PL.ent, o = { map: MAPL.id, brief: efcLoyaBrief(op), foes: foes().length, me: +me.pos.distanceTo(S.at0).toFixed(1), dy: +(S.at0.y - gy0(S.at0.x, S.at0.z)).toFixed(1), allies: EFC_ALLY.on.map((b) => +b.pos.distanceTo(S.at0).toFixed(1)) };
    o.main = NAV.comp[navNode(S.at0.x, S.at0.y, S.at0.z)] === NAV.mainComp;
    o.ways = S.sides.map((w) => { const L = efcDefEntry(w); return [Math.round(hyp(w.x - S.at0.x, w.z - S.at0.z)), L.length, L.filter((p) => p.seen).length]; });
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
    if (S.car) { o.car = S.car.kind; step(25, () => S.car.v === 0 && Math.abs(S.car[S.car.axis] - S.waves[2].road.stop) < 0.5); o.stop = Math.abs(S.car[S.car.axis] - S.waves[2].road.stop) < 0.5; efcVehKill(S.car, me); }
    step(0.3); o.phase = S.phase; me.pos.copy(S.at0); me.vel.set(0, 0, 0); step(30, () => { me.pos.copy(S.at0); return EFC_RAID.state !== 'live'; }); o.state = EFC_RAID.state; o.res = EFC_LOYA_RAID.result && EFC_LOYA_RAID.result.defence; o.calls = calls; hudMsg = h0; return o;
  }, [region, map]);
  console.log(on, JSON.stringify(r));
  want(r.map === on, on + ' map', r.map);
  want(r.brief.startsWith(`Defend Testovo: hold the ${spot} `), on + ' brief', r.brief);
  want(!r.foes && r.me < 2 && r.main && r.allies.length === 4 && r.allies.every((d) => d < 9), on + ' start', [r.foes, r.me, r.main, r.allies]);
  want(r.ways.length >= 3 && r.ways.every(([d, n]) => d >= 28 && n >= 6), on + ' ways in', r.ways);
  want(r.waves.reduce((a, b) => a + b, 0) === 14 && r.seen.every(([n, d], i) => n === r.waves[i] && d > 20), on + ' waves whole, from outside', r.seen);
  want(r.reach.every(([n, of]) => n >= of - 1), on + ' they reach it', [r.reach, r.stuck]);
  want(!r.car || r.stop, on + ' the vehicle gets to its place', r.stop);
  want(r.phase === 'held' && r.state === 'out' && r.res === 'held', on + ' held', [r.phase, r.state, r.res]);
  want(!r.calls.some((t) => /[{}]|undefined/.test(t)), on + ' calls', r.calls);
}
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 10));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-defence-maps ok');
