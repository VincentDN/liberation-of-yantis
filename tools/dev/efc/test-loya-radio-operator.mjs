// W61 (96e-efc-loya-radio-operator.js): one man of the garrison is the radio operator. HQ's reinforcement squads need his call, four
// seconds long (Partisan's rto): killed before it ends nobody comes, with none left no squad comes at all. The Runner is somebody else.
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';
const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
try {
  const r = await page.evaluate(() => {
    LOCK.fallback = true; Math.random = efcRng(7);
    const out = {}, me = PL.ent, radio = [], huds = [], hud0 = window.hudMsg; let noise = [];
    window.hudMsg = (m, ...a) => { huds.push(String(m)); return hud0(m, ...a); };
    efcOn('radio:intercept', (d) => radio.push(d.text)); efcOn('operator:dead', (v, o) => noise.push(o));
    const step = (s, each) => { for (let i = 0; i < s * 30; i++) { me.health = 1e6; me.efcDowned = null; EFC_RAID.hold = 0; if (each && each(i) === false) return i / 30; matchTick(1 / 30, false); } return s; };
    // a fresh raid, the player far off and unseen; b: the operator
    const raid = () => {
      // now and then every man who could be the Runner has a sniper rifle and the raid has none (seen in CI on 23 Dec): another one then
      for (let k = 0; k < 8; k++) { efcSumHide(); startMatch({}); if (entities.some((e) => e.efcRunner)) break; }
      Object.assign(EFC.cfg, { wDodge: false, wProneChance: 0, graceTime: 0, mkMinWardens: 99 }); EFC_RUN.log = null; EFC_ESC.log = []; EFC_RTO.log = []; radio.length = huds.length = 0; noise = [];
      step(1); Settings.efcAiPreset = '1'; efcAiPresetPick();
      for (const e of entities) if (e.efcRunner) e.efcRunner.ph = 'done'; // (not today: he would fetch the others)
      me.pos.set(290, 0, 290); const b = entities.find((e) => e.efcRto); if (!b) throw new Error('no operator: ' + JSON.stringify([Object.keys(out), EFC_RTO.had, EFC_RTO.log, huds, entities.filter((e) => e.squad === 'w' && e.alive).map((e) => [e.name, e.efcPost, e.efcElite, e.weapon.key])])); return b;
    };
    const contact = (b) => { b.lastHitT = MATCH.time; b.chaseE = me; b.lastKnown.set(b.pos.x + 20, b.pos.y, b.pos.z); b.lastSeenT = MATCH.time; };
    const calling = (b) => { contact(b); return step(12, () => !EFC_RTO.job); };
    const kill = (b) => applyDamage(b, 9999, me, 'test', true, new V3(0, 0, -1));
    const other = (b) => efcCall('warden:posts').find((p) => p.i !== b.efcPost && p.members.length && p.members.every((o) => o.alive && !o.efcRto));
    { const b = raid(), W = entities.filter((e) => e.squad === 'w' && e.alive);
      if (!W.some((e) => e.efcRunner)) throw new Error('no Runner: ' + JSON.stringify(entities.filter((e) => e.squad === 'w').map((e) => [e.name, e.alive, !!e.off, e.efcPost, !!e.efcElite, !!e.efcRunner, e.skin, e.weapon.key])));
      out.pick = { n: W.filter((e) => e.efcRto).length, run: W.filter((e) => e.efcRunner).length, both: W.some((e) => e.efcRto && e.efcRunner), skin: b.skin, look: b.model.lod.skin, name: b.name, post: b.efcPost, runPost: W.find((e) => e.efcRunner).efcPost };
      step(3); out.calm = !EFC_RTO.job && EFC_ESC.squads === 0;
      // his own post attacked: he calls, on one knee without shooting, and the squad comes
      const wait = calling(b), at = MATCH.time, p0 = b.pos.clone(); let shots = 0, hand = 9, knee = 0;
      const secs = step(8, () => { if (!EFC_RTO.job) return false; if (b.input.fire) shots++; knee = Math.max(knee, b.crouchAmt); if (MATCH.time - at > 1) hand = Math.min(hand, b.model.J[SIDE_B(-1).jHa].distanceTo(b.model.bones[SB.HEA].getWorldPosition(new V3()))); });
      out.call = { wait, secs, moved: b.pos.distanceTo(p0), crouch: knee > 0.9, shots, hand, squads: EFC_ESC.squads, heat: EFC_ESC.heat, radio: radio.slice(), huds: huds.slice() };
      const post = efcCall('warden:posts')[b.efcPost]; step(efcEscD().lead + 3); out.come = EFC_ESC.log.filter((l) => l.k === 'arrive').length;
      for (const o of post.members.filter((o) => o.alive)) kill(o); step(2); out.wiped = { heat: EFC_ESC.heat, squads: EFC_ESC.squads }; // no second squad for the post he called from
      const p = other(b); for (const o of p.members) kill(o); step(8); out.none = { squads: EFC_ESC.squads, heat: EFC_ESC.heat, log: EFC_RTO.log.some((l) => l.k === 'nobody') }; }
    // killed during the call
    { const b = raid(); calling(b); step(3); const mid = !!EFC_RTO.job; kill(b); step(6); out.cut = { mid, job: !!EFC_RTO.job, squads: EFC_ESC.squads, dead: noise.slice(), hud: huds.slice(-1)[0], jobs: EFC_ESC.jobs.length };
      b.efcStayDead = false; b.respawnT = 0; spawnEntity(b); out.back = { rto: !!b.efcRto, skin: b.skin, name: b.name }; }
    // another post falls silent: he makes that call from where he is, HQ only answers after it
    { const b = raid(), p = other(b); for (const o of p.members) kill(o); step(1); const early = { own: EFC_RTO.job && EFC_RTO.job.own, squads: EFC_ESC.squads }; step(5); out.other = { early, squads: EFC_ESC.squads }; }
    // the radio set destroyed: his call is lost with it, and he makes no other
    { const b = raid(); calling(b); efcCutHurt(999, me); step(1); const j = !!EFC_RTO.job; contact(b); step(6, () => { contact(b); }); out.set = { j, squads: EFC_ESC.squads, n: EFC_RTO.log.filter((l) => l.k === 'call').length }; }
    // W91: an ally jams the air. His call waits until it is clear, brings one squad and counts once; dead by then, it brings none
    { const jam = (s) => { EFC_AB.jamUntil = MATCH.time + s; }, sent = () => EFC_RTO.log.filter((l) => l.k === 'sent').length;
      const b = raid(); calling(b); jam(20); step(6); const during = [!!EFC_RTO.job, !!EFC_RTO.wait, EFC_ESC.squads, radio.some((t) => /nobody to spare|say again/.test(t))]; step(16);
      const after = [!!EFC_RTO.wait, EFC_ESC.squads, EFC_ESC.heat, sent()], post = efcCall('warden:posts')[b.efcPost]; for (const o of post.members.filter((o) => o.alive)) kill(o); step(2);
      const c = raid(); jam(10); contact(c); step(5, () => { contact(c); }); const quiet = !EFC_RTO.job && !EFC_RTO.wait; jam(-1); calling(c); jam(20); step(6); const held = !!EFC_RTO.wait; kill(c); const hud = huds.slice(-1)[0]; step(18);
      out.jam = { during, after, quiet, held, hud, squads: EFC_ESC.squads }; }
    // W91: two operators: killing one in his call does not end HQ's help, and nobody says it does
    { const b = raid(), o = entities.find((e) => e.efcPost >= 0 && e.efcPost !== b.efcPost && e.alive && !e.efcRunner && efcBrkMan(e)); o.efcRto = { called: true, skin: o.skin, name: o.name };
      calling(b); huds.length = radio.length = 0; const near = entities.find((e) => e !== b && e.efcPost === b.efcPost && e.alive); if (near) near.pos.copy(b.pos).x += 3; kill(b); step(2); const one = [huds.slice(), radio.slice()]; huds.length = 0; kill(o); out.two = { one, last: huds.slice() }; }
    // where there is none
    { const op = EFC_LOYA_RAID.op; out.not = [{ defend: 'x' }, { prepared: true }].map((o) => { EFC_LOYA_RAID.op = o; efcRtoClear(); efcRtoPick(); return EFC_RTO.had; }); EFC_LOYA_RAID.op = op; }
    return out;
  });
  console.log(JSON.stringify(r));
  assert.equal(r.pick.n, 1); assert.equal(r.pick.run, 1); assert.equal(r.pick.both, false, 'the Runner is another man');
  assert.equal(r.pick.skin, 'operator'); assert.equal(r.pick.look, 'operator'); assert.match(r.pick.name, /^Operator /); assert.equal(r.calm, true);
  assert.ok(r.call.wait < 2, 'he calls soon after contact ' + r.call.wait); assert.ok(Math.abs(r.call.secs - 4) < 0.2, 'four seconds ' + r.call.secs);
  assert.ok(r.call.moved < 0.6 && r.call.crouch && r.call.shots === 0, 'on one knee, not shooting'); assert.ok(r.call.hand < 0.3, 'the handset at his ear ' + r.call.hand);
  assert.equal(r.call.squads, 1); assert.equal(r.call.heat, 1); assert.equal(r.come, 1, 'and the squad comes');
  assert.deepEqual(r.wiped, { heat: 1, squads: 1 }, 'his post falling silent is no second news');
  assert.ok(r.none.log && r.none.squads === 1 && r.none.heat === 2, 'nobody left to call: no squad');
  assert.deepEqual(r.cut.dead, [{ calling: true, left: 0 }]); assert.ok(r.cut.mid && !r.cut.job && r.cut.squads === 0 && r.cut.jobs === 0, 'killed first: nobody comes'); assert.match(r.cut.hud, /cut the call off/);
  assert.equal(r.back.rto, false); assert.notEqual(r.back.skin, 'operator'); assert.match(r.back.name, /^Warden /);
  assert.deepEqual(r.other, { early: { own: false, squads: 0 }, squads: 1 });
  assert.deepEqual(r.set, { j: false, squads: 0, n: 1 });
  assert.deepEqual(r.jam.during, [false, true, 0, false], 'jammed: HQ has heard nothing and answers nothing'); assert.deepEqual(r.jam.after, [false, 1, 1, 1], 'the air is clear: the squad comes');
  assert.ok(r.jam.quiet && r.jam.held && r.jam.squads === 0, 'no new call in a dead air, and a dead man\'s call is lost'); assert.match(r.jam.hud, /cut the call off/);
  assert.match(r.two.one[0].join(), /One more radio operator is left/); assert.ok(!/Nobody|on our own|Radio's down/.test(r.two.one.flat().join())); assert.match(r.two.last.join(), /HQ sends no more squads/);
  assert.deepEqual(r.not, [false, false]);
  assert.deepEqual(errors, []);
  console.log('PASS the radio operator');
} finally { await browser.close(); }
