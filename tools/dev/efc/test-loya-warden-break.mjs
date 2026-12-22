// W6 (40h-efc-warden-break.js): Warden squads break when few of them still stand and fall back to another post, where they fight on;
// near misses pin a Warden. Each AI preset keeps its meaning: Easy breaks sooner, Skynet never, elite posts a step harder.
import { openGame } from './harness.mjs';

const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
const r = await page.evaluate(async () => {
  EFC_RUN.off = EFC_RTO.off = true; /* the Runner never breaks: 43 */ EFC_BND.off = true; /* no advance in halves: 40i has its own test */ LOCK.fallback = true; Math.random = efcRng(7); startMatch({});
  const out = {}, me = PL.ent, step = (n, each) => { for (let i = 0; i < n; i++) { me.health = 1e6; me.efcDowned = null; EFC_RAID.hold = 0; if (each) each(i); matchTick(1 / 30, false); } };
  step(40);
  Object.assign(EFC.cfg, { wDodge: false, wProneChance: 0, wardenRespawn: 1e6 }); EFC_ESC.off = true; EFC_DEV.health = true;
  const preset = (i) => { Settings.difficulty = i; Settings.efcAiPreset = String(i); efcAiResolve(); };
  const posts = efcCall('warden:posts'), all = efcWardenBots().filter((b) => b.squad === 'w' && !b.efcMarksman).slice(0, 5); // the raid's Wardens and its spare ones
  for (const b of all) { b.efcShw = null; b.efcShwMade = false; }
  out.count = all.length;
  const home = posts.find((p) => p.members.length);
  // n Wardens of one post in contact with the player, k of them killed; the rest of the garrison out of play
  const scene = (n, k, elite) => {
    efcBrkReset(); const men = all.slice(0, n);
    for (const p of posts) p.members = [];
    for (const b of efcWardenBots()) { b.alive = false; b.off = true; b.respawnT = Infinity; b.model.root.visible = false; }
    me.pos.set(home.x, gy0(home.x, home.z), home.z); me.efcGrace = { on: false }; EFC.cfg.graceTime = 0;
    for (const b of men) {
      b.off = false; b.efcOff = false; b.efcPost = home.i; b.efcElite = !!elite; home.members.push(b); b.efcSpot = efcWardenSpot(home, b); spawnEntity(b); initTactics(b); b.efcElite = !!elite; b.nades = 0;
      b.lastKnown.copy(me.pos); b.lastSeenT = MATCH.time; b.lastHitT = MATCH.time; b.aw.set(me, 1);
    }
    EFC_BRK.log = []; step(12); for (const b of men) b.lastHitT = MATCH.time; step(12);
    for (const b of men.slice(0, k)) applyDamage(b, 9999, me, 'test', false, new V3(0, 0, -1));
    step(15);
    return { men, left: men.slice(k), broke: men.slice(k).filter((b) => b.efcFall || b.efcRallied).length, dead: men.filter((b) => !b.alive).length };
  };
  const brief = (s) => [s.dead, s.broke];
  preset(1); out.casual21 = brief(scene(2, 1)); out.casual31 = brief(scene(3, 1)); out.elite32 = brief(scene(3, 2, true)); out.elite52 = brief(scene(5, 3, true));
  preset(0); out.easy21 = brief(scene(2, 1));
  preset(2); out.dad52 = brief(scene(5, 3)); out.dadElite = brief(scene(3, 2, true));
  preset(3); out.sky = brief(scene(5, 4));
  preset(1);
  // the run itself: five men, three down, two run to another post and rally there
  const barks = [], evs = []; efcOn('bark', (b) => barks.push(b.kind)); efcOn('warden:broke', (e) => evs.push(['broke', e.men.length, e.from, e.to])); efcOn('warden:rallied', () => evs.push(['rallied']));
  const s = scene(5, 3), run = s.left; // (within EFC_BRK.close m of the player nobody turns his back: he stands clear of them)
  for (let i = 0; i < NAV.count; i++) { const d = run.map((b) => hyp(b.pos.x - NAV.nx[i], b.pos.z - NAV.nz[i])); if (NAV.comp[i] === NAV.mainComp && Math.min(...d) > 9 && Math.max(...d) < 18 && Math.abs(NAV.ny[i] - me.pos.y) < 1) { me.pos.set(NAV.nx[i], NAV.ny[i], NAV.nz[i]); break; } }
  const d0 = run.map((b) => hyp(b.pos.x - me.pos.x, b.pos.z - me.pos.z)); let vmax = 0, shots = run.map((b) => b.lastShotT), shot = 0, sprint = 0; const far = d0.slice(); let out0 = efcCall('break:out', run[0]);
  out.homeInfo = efcCall('warden:info').posts[home.i];
  step(30 * 50, () => { if (run.every((b) => !b.efcFall)) return; for (const [i, b] of run.entries()) if (b.efcFall) { far[i] = hyp(b.pos.x - me.pos.x, b.pos.z - me.pos.z); /* where he stops: rallied, he may come back to attack */ vmax = Math.max(vmax, hyp(b.vel.x, b.vel.z)); if (b.sprinting) sprint++; if (b.lastShotT !== shots[i]) { shots[i] = b.lastShotT; shot++; } } });
  out.run = { broke: s.broke, out0, barks: barks.includes('fall_back'), evs, vmax: +vmax.toFixed(1), sprint, shot, log: EFC_BRK.log, d0: d0.map(Math.round),
    alive: run.map((b) => b.alive), d1: far.map(Math.round), post: run.map((b) => b.efcPost), home: home.i, member: run.every((b) => posts[b.efcPost].members.includes(b)), falling: run.map((b) => !!b.efcFall) };
  // a rallied man does not break twice in one life
  for (const b of run) { b.lastHitT = MATCH.time; b.visible = true; b.target = me; } EFC_BRK.log = []; me.pos.copy(run[0].pos).add(new V3(4, 0, 0)); step(5);
  applyDamage(run[0], 9999, me, 'test', false, new V3(0, 0, -1)); step(20); out.twice = EFC_BRK.log.filter((l) => l.k === 'break').length;
  // efcNerve 0: never
  { const q = scene(3, 0); for (const b of q.men) b.efcNerve = 0; for (const b of q.men.slice(0, 2)) applyDamage(b, 9999, me, 'test', false, new V3(0, 0, -1)); step(15); out.nerve0 = q.men.filter((b) => b.efcFall).length; for (const b of q.men) b.efcNerve = undefined; }
  // pinning: near misses 0.5 m beside the chest of one Warden 15 m away in the open
  const pin = (p, gap) => {
    preset(p); const q = scene(1, 0), b = q.men[0]; let at = null;
    for (let a = 0; a < TAU && !at; a += 0.1) for (const R of [15, 12]) { const x = home.x + Math.sin(a) * R, z = home.z + Math.cos(a) * R, y = gy0(x, z); if (Math.abs(y - me.pos.y) < 1 && lineClear(new V3(me.pos.x, me.pos.y + 1, me.pos.z), new V3(x, y + 0.5, z))) { at = new V3(x, y, z); break; } }
    b.pos.copy(at); b.vel.set(0, 0, 0); b.tactic = 'fight'; b.decideT = 99; b.visible = true; b.target = me; b.efcSupp = 0; EFC_BRK.log = [];
    let n = 0, pinnedAt = 0, freeAt = 0, shotPinned = 0, moved = 0, low = false, sh = b.lastShotT; const t0 = MATCH.time;
    step(30 * 9, (i) => {
      b.decideT = 99; if (b.tactic !== 'cover') b.tactic = 'fight';
      if (!pinnedAt && n < 30 && i % gap === 0) { n++; const c = entChest(b, new V3()), o = new V3(me.pos.x, me.pos.y + 1.5, me.pos.z), dx = c.x - o.x, dz = c.z - o.z, l = hyp(dx, dz), d = new V3(c.x + (dz / l) * 0.5, c.y, c.z - (dx / l) * 0.5).sub(o).normalize(); suppressAlongRay(me, o, d, 40, null); if (b.efcSupp > EFC_BRK.pinAt) pinnedAt = MATCH.time; }
      if (b.efcPinned) { if (b.lastShotT !== sh) shotPinned++; moved = Math.max(moved, hyp(b.vel.x, b.vel.z) * (MATCH.time - pinnedAt > 0.5 ? 1 : 0)); if (b.crouch) low = true; }
      sh = b.lastShotT; if (pinnedAt && !freeAt && MATCH.time > pinnedAt + 0.2 && !b.efcPinned) freeAt = MATCH.time;
    });
    return { n, held: +(freeAt - pinnedAt).toFixed(2), shotPinned, moved: +moved.toFixed(2), low, supp: me.weapon && me.weapon.cat };
  };
  out.pinCasual = pin(1, 4); out.pinSky = pin(3, 4); out.slow = pin(1, 60);
  preset(1); EFC_DEV.health = false;
  return out;
});
console.log(JSON.stringify(r));
const is = (k, dead, broke) => ok(r[k][0] === dead && r[k][1] === broke, `${k}: [dead, broke] ${JSON.stringify(r[k])}, expected [${dead},${broke}]`);
is('casual21', 1, 0); is('casual31', 1, 0); is('elite32', 2, 1); is('elite52', 3, 0); is('easy21', 1, 1); is('dad52', 3, 0); is('dadElite', 2, 0); is('sky', 4, 0);
const R = r.run;
ok(r.count === 5, 'the test needs five Wardens');
ok(R.broke === 2 && R.out0 && R.barks, 'two of five did not break with a shout');
ok(r.homeInfo.alive === 0, 'the post they left still counts living Wardens');
ok(R.alive.every(Boolean) && R.post.every((p) => p !== R.home) && R.member, 'the men who ran are not alive at another post');
ok(R.falling.every((f) => !f) && R.evs.filter((e) => e[0] === 'rallied').length === 2 && R.log.filter((l) => l.k === 'rally').every((l) => l.why === 'there'), 'they did not rally at the post');
ok(R.d1.every((d) => d > 20) && R.sprint > 30 && R.vmax > 3.5 && R.vmax < 7.5, 'they did not run away');
ok(r.twice === 0, 'a rallied man broke again'); ok(r.nerve0 === 0, 'efcNerve 0 broke');
ok(r.pinCasual.held >= 1.5 && r.pinCasual.held < 5 && !r.pinCasual.shotPinned && r.pinCasual.moved < 0.3 && r.pinCasual.low, 'pinning at Casual: ' + JSON.stringify(r.pinCasual));
ok(r.pinSky.n > r.pinCasual.n, 'Skynet is pinned as easily as Casual'); ok(!r.slow.held, 'slow fire pinned him');
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 5));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-warden-break ok');
