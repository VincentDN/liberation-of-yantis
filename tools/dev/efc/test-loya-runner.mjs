// S88 (43-efc-loya-runner.js): no scavengers any more. One man of the garrison is a Runner: when his post is in a fight he runs to the next
// quiet post and its men come to where he last saw the enemy. Killed on the way, nobody comes.
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';
const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
try {
  const r = await page.evaluate(() => {
    LOCK.fallback = true; Math.random = efcRng(7); startMatch({});
    const out = {}, me = PL.ent, posts = () => efcCall('warden:posts');
    const step = (n, each) => { for (let i = 0; i < n; i++) { me.health = 1e6; me.efcDowned = null; EFC_RAID.hold = 0; if (each && each(i) === false) return i; matchTick(1 / 30, false); } return n; };
    step(40);
    const W = entities.filter((b) => b.squad === 'w' && b.alive), run = W.filter((b) => b.efcRunner);
    out.pick = { squads: [...new Set(entities.filter((b) => !b.isPlayer && b.alive).map((b) => b.squad))], n: W.length, want: efcWardenNumber(1), run: run.length, name: run[0] && run[0].name, skin: run[0] && run[0].skin, look: run[0] && run[0].model.lod.skin };
    Object.assign(EFC.cfg, { wDodge: false, wProneChance: 0, wardenRespawn: 1e6, graceTime: 0 }); EFC_ESC.off = true; EFC_DEV.health = true;
    const b = run[0], evs = []; efcOn('runner:left', (x, p) => evs.push(['left', p.i])); efcOn('runner:told', (x, p) => evs.push(['told', p.i])); efcOn('bark', (k) => { if (k.id === b.id) evs.push(['bark', k.kind]); });
    const pair = posts().slice(); // two posts, the nearest to each other that can be walked between
    let A = null, Z = null, bd = 1e9;
    for (const p of pair) for (const q of pair) { const d = hyp(p.x - q.x, p.z - q.z); if (p !== q && d > 35 && d < bd && efcPostNodes(p).length && efcPostNodes(q).length && findPath(new V3(p.x, p.y, p.z), new V3(q.x, q.y, q.z))) { bd = d; A = p; Z = q; } }
    // the Runner on post A, `n` men on post Z, everybody else out; the player on the far side of A from Z, out of sight and reach unless `seen`
    const scene = (n) => {
      efcBrkReset(); evs.length = 0; EFC_RUN.log = [];
      for (const p of posts()) { p.members = []; p.alertT = -99; }
      for (const o of efcWardenBots()) { o.alive = false; o.off = true; o.respawnT = Infinity; o.efcStayDead = true; o.model.root.visible = false; }
      const put = (o, p) => { o.off = false; o.efcOff = false; o.efcPost = p.i; o.efcElite = false; o.efcMarksman = false; o.efcShw = null; o.weapon = Object.values(WEAPONS).find((w) => w.cat === 'ar'); p.members.push(o); o.efcSpot = efcWardenSpot(p, o); spawnEntity(o); initTactics(o); o.nades = 0; o.aw.clear(); };
      const men = W.filter((o) => o !== b).slice(0, n); for (const o of men) put(o, Z); put(b, A); b.efcNerve = 0;
      const ux = (A.x - Z.x) / bd, uz = (A.z - Z.z) / bd; let best = -1, s = 1e9;
      for (let i = 0; i < NAV.count; i++) { if (NAV.comp[i] !== NAV.mainComp) continue; const d = hyp(NAV.nx[i] - (A.x + ux * 25), NAV.nz[i] - (A.z + uz * 25)); if (d < s) { s = d; best = i; } }
      me.pos.set(NAV.nx[best], NAV.ny[best], NAV.nz[best]); me.efcGrace = { on: false };
      return men;
    };
    const blind = () => { for (const o of Z.members) if (o !== b) { o.visible = false; o.target = null; o.aw.clear(); } Z.alertT = -99; }; // (post Z notices nothing by itself)
    const contact = () => { b.lastHitT = MATCH.time; b.chaseE = me; b.lastKnown.copy(me.pos); b.lastSeenT = MATCH.time; };
    // calm: he stays
    { scene(2); step(60); out.calm = { ph: b.efcRunner.ph, evs: evs.length }; }
    // the errand: he goes, the enemy moves on, the men come to the old place
    { const men = scene(2), at = me.pos.clone(); contact();
      step(300, () => { blind(); return b.efcRunner.ph !== 'run'; }); out.go = { ph: b.efcRunner.ph, post: b.efcPost, inA: A.members.includes(b), home: b.efcRunner.home === A.i };
      const from = b.pos.clone(); me.pos.set(290, 0, 290); let v = 0;
      out.secs = step(30 * 60, () => { v = Math.max(v, hyp(b.vel.x, b.vel.z)); return b.efcRunner.ph === 'run'; }) / 30;
      out.told = { bd, ph: b.efcRunner.ph, evs: evs.slice(), ran: b.pos.distanceTo(from), v, left: hyp(b.pos.x - Z.x, b.pos.z - Z.z), r: Z.r, inZ: Z.members.includes(b) && b.efcPost === Z.i, chase: men.every((o) => o.chaseE === me), known: Math.max(...men.map((o) => o.lastKnown.distanceTo(at))), log: EFC_RUN.log };
      const d0 = Math.min(...men.map((o) => hyp(o.pos.x - at.x, o.pos.z - at.z))); let near = d0; step(30 * 60, /* the last 30 m in two halves: 40i */ () => { near = Math.min(near, ...men.map((o) => hyp(o.pos.x - at.x, o.pos.z - at.z))); return near > 12; }); out.come = [d0, near];
      evs.length = 0; contact(); step(90); out.again = evs.filter((e) => e[0] === 'left').length; }
    // killed on the way
    { const men = scene(2); contact(); step(300, () => { blind(); return b.efcRunner.ph !== 'run'; }); me.pos.set(290, 0, 290); step(20); applyDamage(b, 9999, me, 'test', true, new V3(0, 0, -1)); step(60);
      out.dead = { alive: b.alive, told: evs.some((e) => e[0] === 'told'), chase: men.some((o) => o.chaseE === me), home: b.efcPost === A.i && A.members.includes(b) }; }
    // nobody to fetch: he stays
    { scene(0); contact(); step(90); out.nobody = { ph: b.efcRunner.ph, post: b.efcPost === A.i }; }
    // where there is none
    const op = EFC_LOYA_RAID.op; out.not = [{ defend: 'x' }, { prepared: true }].map((o) => { EFC_LOYA_RAID.op = o; return efcRunWanted(); }); EFC_LOYA_RAID.op = op; out.yes = efcRunWanted();
    return out;
  });
  console.log(JSON.stringify(r));
  assert.deepEqual(r.pick.squads, ['w'], 'no scavengers: everybody is a Warden');
  assert.equal(r.pick.n, r.pick.want, 'the garrison keeps its size');
  assert.equal(r.pick.run, 1); assert.match(r.pick.name, /^Runner /); assert.equal(r.pick.skin, 'runner'); assert.equal(r.pick.look, 'runner');
  assert.deepEqual(r.calm, { ph: 'post', evs: 0 });
  assert.deepEqual(r.go, { ph: 'run', post: -1, inA: false, home: true });
  assert.ok(r.told.evs.some((e) => e[0] === 'told') && r.told.inZ && r.told.chase, 'he gets there and they come');
  assert.ok(r.told.v > 3.5 && r.secs < 40, 'he runs');
  assert.ok(r.told.known < 5, 'they know the place he knew, not where the enemy is now');
  assert.ok(r.come[1] < 15 && r.come[1] < r.come[0] - 15, 'and they walk there');
  assert.equal(r.again, 0, 'one run a life');
  assert.deepEqual(r.dead, { alive: false, told: false, chase: false, home: true });
  assert.deepEqual(r.nobody, { ph: 'post', post: true });
  assert.deepEqual(r.not, [false, false]); assert.equal(r.yes, true);
  assert.deepEqual(errors, []);
  console.log('PASS the Runner');
} finally { await browser.close(); }
