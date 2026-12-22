// W7 Cut the enemy radio (96d-efc-loya-radio-cut.js): the set stands at its post, can be reached and shot; bullets of the Occupier and
// blasts behind it change nothing; destroyed (bullets, blast or F held) no squad, mortar or drone is called any more, a squad on its way is
// lost, and a lost post is not missed over the net. A new raid has a working set again.
// Run: node tools/dev/efc/test-loya-radio-cut.mjs [map id: only check that its set can be reached]
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

/* In the page: can a soldier walk from every start in the raid's data to the front of the set, and does the prompt come up there? */
const REACH = () => {
  const S = EFC_CUT.set, me = PL.ent; if (!S) return { none: true };
  const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), px = S.x + fx * 1.2, pz = S.z + fz * 1.2, to = new V3(px, groundHeight(px, pz, S.y + 0.7), pz), I = efcCall('map:data').inserts;
  const paths = I.map((q) => { const from = new V3(q.x, gy0(q.x, q.z), q.z), p = findPath(from, to), e = p && p[p.length - 1]; return !!e && hyp(e.x - to.x, e.z - to.z) < 1.6 && Math.abs(e.y - to.y) < 1; });
  me.pos.copy(to); PL.yaw = me.yaw = Math.atan2(fx, fz); PL.pitch = -0.2; for (let i = 0; i < 3; i++) matchTick(1 / 30, false);
  const eye = new V3(px, to.y + 1.5, pz), at = new V3(S.x, S.y + 0.8, S.z), w = rayWorld(eye.x, eye.y, eye.z, ...at.clone().sub(eye).normalize().toArray(), 5, 1);
  return { paths, near: EFC_CUT.near, prompt: EFC_CUT.el ? EFC_CUT.el.textContent : '', floor: +(to.y - S.y).toFixed(2), sees: !!w && Math.abs(eye.y + (at.y - eye.y) * w.t / eye.distanceTo(at) - 0.8 - S.y) < 0.5 && w.t > 0.4 };
};
const only = process.argv.slice(2), { browser, page, errors } = await openGame({ settings: { map: only[0] || 'claudov' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  if (only.length) {
    await startSolo(page); const r = await page.evaluate(REACH), ok = !r.none && r.near && r.sees && r.paths.every(Boolean);
    console.log(only[0], JSON.stringify(r)); assert.ok(ok, only[0]);
  } else {
    await startSolo(page); await simRun(page, 0.5);
    const reach = await page.evaluate(REACH);
    assert.ok(reach.near && reach.sees && reach.paths.every(Boolean), 'the set can be reached from every start ' + JSON.stringify(reach));
    assert.match(reach.prompt, /Hold to cut the radio/);
    const r = await page.evaluate(() => {
      const me = PL.ent, out = {}, S = () => EFC_CUT.set, step = (s) => { for (let i = 0; i < s * 30; i++) { me.health = 1e6; matchTick(1 / 30, false); } };
      const said = []; efcOn('radio:intercept', (d) => said.push(d.text));
      const huds = [], hud0 = window.hudMsg; window.hudMsg = (m, ...a) => { huds.push(String(m)); return hud0(m, ...a); };
      EFC_ESC.log = []; EFC_CUT.log = []; EFC_RTO.off = true;
      const D = efcEscD(), w = entities.find((b) => !b.isPlayer && b.squad === 'w' && b.alive), seen = () => { w.chaseE = me; w.lastSeenT = MATCH.time; w.lastKnown.copy(me.pos); };
      const shoot = (who) => { const s = S(), o = new V3(s.x + Math.sin(s.yaw) * 1.5, s.y + 0.9, s.z + Math.cos(s.yaw) * 1.5), at = new V3(s.x, s.y + 0.8, s.z); fireRay(who, o, at.sub(o).normalize(), WEAPONS.ak47, null, false); };
      // with a working set HQ answers: a call for a squad, a fire mission
      seen(); efcEscHeat(D.tiers[1], 'test', null);
      out.before = { tier: EFC_ESC.tier, jobs: EFC_ESC.jobs.map((j) => j.k), said: said.length, hint: huds.filter((m) => /radio set/.test(m)).length };
      // the Occupier's bullets and blasts leave it alone
      const hp0 = S().hp; shoot(w); explode(new V3(S().x + Math.sin(S().yaw), S().y + 0.4, S().z + Math.cos(S().yaw)), w, 'test', 5, 100);
      out.spared = S().hp === hp0;
      let n = 0; while (!EFC_CUT.down && n < 40) { shoot(me); n++; } out.bullets = n;
      out.cut = { down: EFC_CUT.down, dead: S().dead.visible && !S().live.visible && !S().lit.visible, jobs: EFC_ESC.jobs.map((j) => j.k), log: EFC_CUT.log.slice(), level: efcCall('esc:level'), set: efcCall('radio:set') };
      // nothing more is called, whatever happens
      EFC_ESC.jobs.length = 0; EFC_ESC.log.length = 0; said.length = 0; EFC_ESC.mortarAt = EFC_ESC.droneAt = -1e9;
      const p = efcCall('warden:posts').find((q) => q.members.length && q.members.every((b) => b.alive)); let lost = 0; efcOn('radio:lostContact', () => lost++);
      for (const b of p.members) applyDamage(b, 500, me, 'test', true, new V3(0, 0, -1));
      for (let i = 0; i < 8; i++) { seen(); efcEscHeat(3, 'test', p); efcEscSquadCall(p, 'squad'); efcEscMortarCall(); efcEscDroneCall(); step(1); }
      for (const b of entities) if (!b.isPlayer) { b.warnT = 0; b.lastSeenT = -99; b.visible = false; }
      efcLostCall(p, MATCH.time);
      out.after = { jobs: EFC_ESC.jobs.length, log: EFC_ESC.log.filter((l) => /say|arrive|mortar|drone|shell/.test(l.k)), actual: said.filter((t) => /Actual/.test(t)), lost };
      // a new set: a blast, then F
      efcCutBegin(); out.fresh = !EFC_CUT.down && S().hp === EFC_CUT.hp;
      const f = [Math.sin(S().yaw), Math.cos(S().yaw)];
      explode(new V3(S().x + f[0] * 1.2, S().y + 0.4, S().z + f[1] * 1.2), me, 'Grenade', 6.5, 170); out.blast = { down: EFC_CUT.down, hp: S().hp };
      efcCutBegin(); explode(new V3(S().x - f[0] * 1.5, S().y + 0.4, S().z - f[1] * 1.5), me, 'Grenade', 6.5, 170); out.behindWall = S().hp;
      efcCutBegin(); me.alive = true; me.health = 100; me.pos.set(S().x + f[0] * 1.2, S().y, S().z + f[1] * 1.2); PL.yaw = me.yaw = Math.atan2(f[0], f[1]); PL.pitch = -0.2; step(0.2);
      const key = (type) => document.body.dispatchEvent(new KeyboardEvent(type, { code: 'KeyF', key: 'f', bubbles: true, cancelable: true })), shotT = soundEvents.length;
      key('keydown'); step(1); out.half = { down: EFC_CUT.down, t: EFC_CUT.holdT }; key('keyup'); step(0.1); out.released = EFC_CUT.holdT;
      key('keydown'); step(EFC_CUT.hold + 0.2); key('keyup'); out.hand = { down: EFC_CUT.down, log: EFC_CUT.log[EFC_CUT.log.length - 1], noise: soundEvents.length - shotT, prompt: EFC_CUT.el.classList.contains('show') };
      out.hud = huds.filter((m) => /radio is dead/.test(m)).length;
      efcEmit('match:left'); out.gone = { set: EFC_CUT.set, box: EFC_RUNTIME_BOXES.has('radio-set'), mesh: scene.children.some((c) => c.name === 'radio set') };
      return out;
    });
    console.log(JSON.stringify(r));
    assert.equal(r.before.tier, 2); assert.ok(r.before.jobs.includes('squad') && r.before.jobs.includes('shell') && r.before.said >= 2, 'HQ answers while the set works');
    assert.equal(r.before.hint, 1, 'the player is told once what stops it');
    assert.ok(r.spared, 'the Occupier does not destroy his own set');
    assert.ok(r.cut.down && r.cut.dead && r.bullets >= 2 && r.bullets <= 12, 'a few rounds destroy it: ' + r.bullets);
    assert.ok(!r.cut.jobs.includes('squad') && r.cut.jobs.includes('shell'), 'the squad on its way is lost, shells in the air still land');
    assert.equal(r.cut.level.tier, 0); assert.equal(r.cut.set.down, true);
    assert.deepEqual(r.after, { jobs: 0, log: [], actual: [], lost: 0 }, 'no call of any kind goes out');
    assert.ok(r.fresh, 'a new raid has a working set'); assert.ok(r.blast.down, 'a grenade beside it destroys it ' + JSON.stringify(r.blast)); assert.equal(r.behindWall, 150, 'a wall shelters it');
    assert.ok(!r.half.down && r.half.t > 0.8 && r.released === -1, 'letting go of F starts over');
    assert.ok(r.hand.down && !r.hand.log.loud && r.hand.noise === 0 && !r.hand.prompt, 'F held cuts it without a sound anybody hears');
    assert.equal(r.gone.set, null); assert.ok(!r.gone.box && !r.gone.mesh, 'nothing stays behind');
    assert.ok(r.hud >= 1);
  }
  assert.deepEqual(errors, []);
  console.log('test-loya-radio-cut ok');
} finally { await browser.close(); }
