// LoYa W69: the Orion patrol is met on the move. On the forest road without a convoy, its men walk the road in file, turn round at the end, fight
// where they are once they know of you, walk on when they have lost you, and the operation is won by beating them. A convoy there is as before.
// Usage: python3 build.py; node tools/dev/efc/test-loya-patrol.mjs ; SHOT=dir writes a picture of the file on the road (slow).
import path from 'node:path';
import { openGame } from './harness.mjs';

const fails = [], ok = (n, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${n}${d === undefined ? '' : ': ' + JSON.stringify(d)}`); if (!c) fails.push(n); };
const { browser, page, errors } = await openGame({ settings: { map: 'forest' }, ...(process.env.SHOT ? { w: 1280, height: 720, h: 720 } : {}) });
const rebel = { id: 'r1', name: 'Mira', perks: {} }, base = { region: 'fort-orion', op: 'ambush', level: 'checkpoint', patrol: true, map: 'claudov', night: false, seed: 42, rebel, men: 24, strength: 24, force: 1 };
await page.evaluate(() => {
  EFC.loya.test = true; EFC_LOYA_RAID.test = true;
  efcOn('damage', (d, v) => (v === PL.ent ? 0 : undefined));
  window.T = {
    ticks(s, each) { for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) { matchTick(1 / 30, false); if (each) each(i); } },
    start(op) { op.map = efcLoyaMissionMap(op) || op.map; localStorage.removeItem('loya-result'); efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({}); T.home = PL.ent.pos.clone(); T.ticks(1); return op.map; },
    men() { return EFC_PAT.men.filter((b) => b.alive).map((b) => [+b.pos.x.toFixed(1), +b.pos.z.toFixed(1)]); },
    kill(b) { killEnt(b, PL.ent, WEAPONS.ak47, false, new V3(0, 0, 1)); },
  };
});
const start = (o) => page.evaluate((op) => T.start(op), { ...base, ...o });

const map = await start({ id: 'p1' });
let a = await page.evaluate(() => ({ st: efcCall('patrol:state'), o: efcCall('loya:objective'), men: T.men(), me: T.home.toArray(), veh: EFC_VEH.list.length, amb: EFC_AMB.on, road: efcCall('world:list').filter((c) => Math.abs(c.z) <= 5.6 && Math.abs(c.x) < 35).length,
  others: EFC.wd.posts.map((p) => p.members.length), hud: $('efcObj').textContent, tag: mapById('forest').tag, look: EFC_PAT.men.filter((b) => lineClear(entEye(b, new V3()), PL.ent.pos.clone().setY(PL.ent.pos.y + 1.5))).length }));
ok('on the forest road, no vehicles, no crates by it', map === 'forest' && a.veh === 0 && !a.amb && a.road === 0 && a.tag === 'Patrol ambush', { map, veh: a.veh, road: a.road, tag: a.tag });
ok('the patrol is the target, the lookout and the yard are manned', a.o.rule === 'post' && a.o.post === 1 && a.o.of === a.st.men && a.st.men >= 4 && a.st.men <= 10 && a.others[3] > 0 && a.others[4] > 0 && a.others[0] + a.others[2] === 0, { of: a.o.of, posts: a.others });
ok('they start on the road, out of your sight', a.men.every(([, z]) => Math.abs(z) < 4) && a.look === 0 && a.men.every(([x, z]) => Math.hypot(x - a.me[0], z - a.me[2]) > 40), a.men);
const mk = await page.evaluate(() => { const u = EFC.wd.used[0], e = new V3(), q = new V3(), b = entities.find((x) => x.efcMarksman && x.alive), n = [];
  for (const r of efcMkRoofs()) for (const p of r.perches) { let k = 0; e.set(p.x, p.y + 1.6, p.z); for (let x = -20; x <= 12; x += 4) for (let z = -16; z <= 16; z += 4) { const a = u.x + x, c = u.z + z; if (c > 0 && navNode(a, gy0(a, c), c) >= 0 && lineClear(e, q.set(a, gy0(a, c) + 1.3, c)) && !smokeBlocks(e, q)) k++; } n.push(k); }
  return { there: !!b, on: b ? efcMkRoofs().some((r) => r.perches.some((p) => Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < 3)) : null, sees: n }; });
ok('no roof the Marksman may take overlooks your start (W125)', mk.sees.length > 0 && Math.max(...mk.sees) <= 1 && mk.on !== false, mk);
ok('what to do is said', /Ambush the patrol on the forest road \(\d+ left\)/.test(a.hud), a.hud);

// walks the road and back, together
const w = await page.evaluate(() => {
  const S = EFC_PAT, r = { x: [], off: 0, spread: 0, turns: 0, fast: 0, phase: new Set() }; let dir = S.dir;
  T.ticks(210, (i) => {
    if (i % 30) return; const L = S.men.filter((b) => b.alive); r.phase.add(S.phase);
    const xs = L.map((b) => b.pos.x), m = xs.reduce((n, x) => n + x, 0) / xs.length; if (!(i % 300)) r.x.push(+m.toFixed(0));
    r.off = Math.max(r.off, ...L.map((b) => Math.abs(b.pos.z))); r.spread = Math.max(r.spread, Math.max(...xs) - Math.min(...xs)); r.fast = Math.max(r.fast, ...L.map((b) => Math.hypot(b.vel.x, b.vel.z)));
    if (S.dir !== dir) { r.turns++; dir = S.dir; }
  });
  return { ...r, phase: [...r.phase], len: (Math.ceil(S.men.length / 2) - 1) * S.file };
});
ok('they walk the road and turn back', Math.max(...w.x) - Math.min(...w.x) > 35 && w.turns >= 1 && w.phase.join() === 'beat' && w.fast < 2.2, w);
ok('they stay on the road and together', w.off < 5 && w.spread < w.len + 14, { off: w.off, spread: w.spread, len: w.len });
if (process.env.SHOT) {
  await page.evaluate(() => { const S = EFC_PAT, m = S.P; const x = m.x + S.dir * 11, z = 9; PL.ent.pos.set(x, gy0(x, z), z); PL.ent.yaw = Math.atan2(x - m.x, z - m.z); PL.ent.pitch = -0.08; EFC_LOYA_RAID.op.night = false; for (const b of S.men) b.warnT = 0; T.ticks(0.2); });
  await page.waitForTimeout(500); await page.screenshot({ path: path.join(process.env.SHOT, 'patrol.png') });
}

// one of them falls: they fight there, the post is there; left alone they walk on
const c = await page.evaluate(() => {
  const S = EFC_PAT, L = S.men.slice(), at = L[0].pos.clone(); T.kill(L[0]); T.ticks(1);
  const r = { phase: S.phase, post: +Math.hypot(S.P.x - at.x, S.P.z - at.z).toFixed(1), hud: $('efcObj').textContent }; let back = 0;
  const seen = EFC.services['dev:ignorePlayer']; efcProvide('dev:ignorePlayer', () => true); // they search, and would find a player who stands still
  PL.ent.pos.copy(T.home); T.ticks(150, (i) => { if (!back && S.phase === 'beat') back = i / 30; }); r.back = +back.toFixed(0); r.moving = S.phase; efcProvide('dev:ignorePlayer', seen); return r;
});
ok('contact: they fight where they stand', c.phase === 'fight' && c.post < 20 && /left/.test(c.hud), c);
ok('lost you: they walk on', c.back > 20 && c.back < 140, c.back);

const d = await page.evaluate(() => { for (const b of EFC_PAT.men) if (b.alive) T.kill(b); T.ticks(1); return efcCall('loya:objective'); });
ok('the patrol beaten: the operation is won', d.done && d.down === d.of, d);

// the convoy on the same road is untouched
await page.evaluate(async () => { efcRaidExtract(efcCall('map:data').extracts[0]); T.ticks(1); for (let i = 0; i < 150 && !EFC_LOYA_RAID.result; i++) matchTick(1 / 30, false); efcSumLeave('hideout'); await new Promise((r) => setTimeout(r, 50)); });
await start({ id: 'p2', op: 'column', level: 'forest-road', patrol: false, column: { vehicles: 5, armour: true } });
const e = await page.evaluate(() => ({ st: efcCall('patrol:state'), amb: EFC_AMB.on, veh: EFC_VEH.list.length, rule: efcCall('loya:objective').rule, tag: mapById('forest').tag }));
ok('a convoy after it is a convoy', e.st === null && e.amb && e.veh === 5 && e.rule === 'convoy' && e.tag === 'Convoy ambush', e);
// four allies come along: more of them walk, the others stay at their posts, and nobody opens fire before you do
await page.evaluate(async () => { efcRaidExtract(efcCall('map:data').extracts[0]); T.ticks(1); for (let i = 0; i < 150 && !EFC_LOYA_RAID.result; i++) matchTick(1 / 30, false); efcSumLeave('hideout'); await new Promise((r) => setTimeout(r, 50)); });
await start({ id: 'p3', force: 1.6, allies: ['Niko', 'Petar', 'Lena', 'Sara'].map((name, i) => ({ id: 'a' + i, name, level: 1 })) });
const f = await page.evaluate(() => { T.ticks(25); return { allies: EFC_ALLY.on.length, st: efcCall('patrol:state'), posts: EFC.wd.posts.map((p) => p.members.length), z: Math.max(...T.men().map((m) => Math.abs(m[1]))) }; });
ok('with four allies: a bigger patrol, still walking', f.allies === 4 && f.st.phase === 'beat' && f.st.men > 6 && f.st.men <= 10 && f.posts[3] > 0 && f.posts[4] > 0 && f.z < 4, f);
ok('no page errors', !errors.length, errors.slice(0, 3));
await browser.close();
console.log(fails.length ? 'test-loya-patrol FAILED: ' + fails.join('; ') : 'test-loya-patrol ok'); process.exit(fails.length ? 1 : 0);
