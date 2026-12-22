// LoYa W70: a town whose defence was prepared (99i over 98d) has sandbags towards its ways in and two rows of mines in their way, on every map a town is
// defended on; every way in and the crate are still reached, the vehicle's road is clear, the mines stop a man and leave you alone, and a defence
// that was not prepared has none of it. Headless, muted, no rendering. node tools/dev/efc/test-loya-dug-in.mjs [map ...]
import { openGame } from './harness.mjs';

const ALL = ['roadblock', 'claudov', 'village', 'simoun', 'outpost', 'embruns', 'meltem', 'floreal', 'givre', 'lotissement', 'tephra', 'sable'], only = process.argv.slice(2), fails = [], want = (ok, what, got) => { if (!ok) fails.push(`${what}: ${JSON.stringify(got)}`); };
const { browser, page, errors } = await openGame({ noMap: true, settings: { map: 'claudov', mode: 'raid', difficulty: 1 } });
await page.evaluate(() => { EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; efcOn('damage', (d, v) => (v === PL.ent || v.efcAlly ? 0 : undefined)); });
for (const map of ALL.filter((m) => !only.length || only.includes(m))) {
  const r = await page.evaluate(async (map) => {
    const step = (s, f) => { for (let i = 0; i < 30 * s && !(f && f()); i++) matchTick(1 / 30, false); }, o = {}, calls = [], h0 = hudMsg; hudMsg = (t, ...a) => { calls.push(t); return h0(t, ...a); };
    const begin = async (prepared) => {
      efcSumHide(); if (MATCH.state !== 'menu') toMenu();
      const op = { id: 'op-' + map + prepared, region: map === 'outpost' ? 'fort-orion' : 'kastro', op: 'depot', level: 'village', map, defend: 'Testovo', strength: 14, prepared, night: false, seed: 5, rebel: { id: 'player', name: 'Ana', perks: {} }, allies: ['mila', 'dragan'].map((id) => ({ id, name: id, class: 'insurgent', level: 1 })) };
      efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; await mapEnsure(op.map); startMatch({}); step(0.1);
    };
    await begin(true); const S = EFC_DEF, me = PL.ent, D = EFC_DUG.done; o.map = MAPL.id; o.dug = [EFC_PREP.walls.length, D.rows.map((q) => q.length), EFC_MINE.list.length, EFC_PREP.on]; o.say = calls.find((t) => /dug in/.test(t));
    o.far = D.rows.map((q) => +hyp(q[0].x - S.at0.x, q[0].z - S.at0.z).toFixed(1)); o.lost = S.sides.filter((w) => { const p = efcDefEntry(w)[0]; return !findPath(p, S.at0, navNode(p.x, p.y, p.z)); }).length;
    // on foot from the square to each way in and to the crate, past the walls: a step-by-step walk over free ground
    const to = S.sides.map((w) => efcDefEntry(w)[0]).concat(S.layout.crate ? [efcDefFloor(S.layout.crate.x, S.layout.crate.z)] : []); const seen = new Set(), key = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2), Q = [[S.at0.x, S.at0.z, S.at0.y]]; seen.add(key(S.at0.x, S.at0.z));
    while (Q.length) { const [x, z, y] = Q.pop(); for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) { const X = x + dx, Z = z + dz, k = key(X, Z); if (seen.has(k) || hyp(X - S.at0.x, Z - S.at0.z) > 13) continue; const Y = groundHeight(X, Z, y + 0.6, 0.1); if (Math.abs(Y - y) > 0.6 || !botSpotFree(X, Z, Y, false)) continue; seen.add(k); Q.push([X, Z, Y]); } }
    const ring = [...seen].filter((k) => { const [x, z] = k.split(',').map((v) => v / 2); return hyp(x - S.at0.x, z - S.at0.z) > 11.5; }); o.out = ring.length; o.crate = !S.layout.crate || [...seen].some((k) => { const [x, z] = k.split(',').map((v) => v / 2); return hyp(x - S.layout.crate.x, z - S.layout.crate.z) < 1.8; });
    o.road = EFC_PREP.walls.concat(EFC_MINE.list.map((m) => m.p)).filter((p) => (S.roads || []).some((R) => Math.abs((R.axis === 'x' ? p.z : p.x) - R.line) < 2.6)).length;
    // the attack walks in, you and yours out of the way: do they meet the mines, and do they still get there?
    let blown = 0; const on = () => blown++; efcOn('mine:blown', on); if (!EFC_MINE.list.length) return o; me.pos.copy(EFC_MINE.list[0].p); step(1); o.you = EFC_MINE.list.length === o.dug[2]; me.pos.copy(S.at0);
    for (const b of EFC_ALLY.on.concat(me)) b.off = true; let inside = 0;
    for (const w of S.waves.slice(0, 2)) { S.t0 = MATCH.time - w.at + 10; S.endAt = MATCH.time + 400; step(12, () => w.out); const got = new Set(); step(70, () => { S.sq.v = 1; S.sq.owner = 0; for (const b of w.men) if (b.alive && hyp(b.pos.x - S.at0.x, b.pos.z - S.at0.z) < S.post.r) got.add(b); return w.men.every((b) => !b.alive || got.has(b)); }); inside += w.men.filter((b) => !b.alive || got.has(b)).length; for (const b of w.men) if (b.alive) applyDamage(b, 999, me, WEAPONS.ak74m); step(0.2); }
    o.men = [inside, S.waves[0].men.length + S.waves[1].men.length]; o.blown = blown; for (const b of EFC_ALLY.on.concat(me)) b.off = false;
    await begin(false); o.bare = [EFC_PREP.walls.length, EFC_MINE.list.length, EFC_DUG.done]; hudMsg = h0; return o;
  }, map);
  console.log(map, JSON.stringify(r));
  want(r.map === map && r.dug[0] >= 2 && r.dug[1].length === 2 && r.dug[1].every((n) => n >= 2) && r.dug[3] === false, map + ' dug in', r.dug);
  want(r.say && !/undefined/.test(r.say) && r.far.every((d) => d >= 7 && d <= 29), map + ' where the mines are', [r.say, r.far]);
  want(!r.lost && r.out > 8 && r.crate && !r.road, map + ' nobody is shut in', [r.lost, r.out, r.crate, r.road]);
  want(r.you && r.men && r.men[0] >= r.men[1] - 1, map + ' the attack', [r.you, r.men, r.blown]);
  want(r.bare && r.bare.join() === '0,0,', map + ' not prepared', r.bare);
}
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 10));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-dug-in ok');
