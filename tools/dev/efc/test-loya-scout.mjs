// W21 Scout an occupied town unarmed (99d, 99e, 99f, 93k): walking through the street in plain clothes nobody minds; running, staring,
// creeping, standing in a taken building or a weapon in the hand is noticed step by step and stopping it calms them; recognised, the raid
// is an ordinary one. Posts, radio set and shut exit are seen by looking and go home in the result; the stored loadout is untouched; the
// next raid there has them marked and the exit open. Townspeople are figures nothing can hit.
// Run: python3 build.py; node tools/dev/efc/test-loya-scout.mjs
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
try {
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0; EFC.loya.test = true; EFC_LOYA_RAID.test = true; EFC_SCT.log = [];
    localStorage.setItem('loya-campaign-v1', JSON.stringify({ band: { fighters: {} }, arms: { issue: { gun: 'w_m4', guns: { ak74m: 'w_m4' } } } })); // a band with a standard gun (W13): a scout still goes without it
    const inv = efcStash().loadout; window.stored = JSON.stringify(inv);
    window.go = (o) => { const op = Object.assign({ id: 'sc', region: 'agia-marina', place: 'Marezha', op: 'ambush', map: 'claudov', seed: 5, rebel: { id: 'player', name: 'Ana', level: 1, perks: {} }, allies: [] }, o); EFC.loya.op = op; efcEmit('loya:op', op); return op; };
    window.step = (s, f) => { for (let i = 0; i < s * 30; i++) { if (f) f(); matchTick(1 / 30, false); } };
    window.key = (t, code) => document.body.dispatchEvent(new KeyboardEvent(t, { code, bubbles: true, cancelable: true }));
    // one Warden in an open street with everybody else asleep, you in front of him at d metres looking past him
    window.scene1 = (d) => {
      const B = efcWardenBots().filter((b) => b.alive && !b.off), w = window.W = B[0]; for (const b of B) if (b !== w) { b.off = true; b.alive = false; b.model.root.visible = false; }
      const p = efcDefFloor(60, 14); w.pos.copy(p); w.vel.set(0, 0, 0); w.yaw = w.lookYaw = Math.PI; w.efcHead = 0; w.efcSus = 0; w.efcSctFollow = false; w.goal = null; w.path = null; w.holdT = 999; EFC_SCT.stare = 0;
      const q = efcDefFloor(60, 14 + d); PL.ent.pos.copy(q); PL.ent.vel.set(0, 0, 0); PL.yaw = PL.ent.yaw = Math.PI / 2; PL.pitch = 0; poseSoldier(w, 0); layoutSoldier(w.model, true);
    };
    window.still = () => { W.lookYaw = W.yaw = Math.PI; W.goal = null; W.path = null; W.holdT = 9; W.vel.set(0, 0, 0); };
  });
  // the operator screen: plain clothes, the choice of a pistol, nothing taken from the stash
  const scr = await page.evaluate(() => {
    go({ scout: true, free: true, cover: 1, known: 0 });
    const t = () => $('efcLoActs').textContent, card = $('efcLoCard').textContent, a = t(), skin = Settings.skin;
    $('efcLoActs').querySelector('[data-lo="pistol"]').click(); const b = t(), kit = efcLoyaOpInv().slots.sidearm; $('efcLoActs').querySelector('[data-lo="pistol"]').click();
    return { card, a, b, kit: kit && [kit.id, kit.free], bare: efcInvAll(efcLoyaOpInv()).length, skin, plain: efcPlainOf(skin) };
  });
  console.log(JSON.stringify(scr));
  assert.match(scr.card, /Scout Marezha/); assert.match(scr.a, /Walk in.*Hidden pistol: no/); assert.match(scr.b, /Hidden pistol: yes/);
  assert.deepEqual(scr.kit, ['w_m9', true]); assert.equal(scr.bare, 0); assert.ok(scr.plain, 'plain clothes');

  await page.evaluate(() => { efcCall('loya:start', { op: EFC.loya.op, rebel: EFC.loya.op.rebel }); }); await startSolo(page);
  const r = await page.evaluate(() => {
    const out = {}, me = PL.ent, S = EFC_SCT, X = efcRaidExtracts();
    step(1);
    out.start = { on: S.on, allies: EFC_ALLY.on.length, wardens: efcWardenBots().filter((b) => b.alive && !b.off).length, boxes: (efcCall('loot:list') || EFC.wd && []).length, inv: efcInvAll(EFC.inv).length, mag: me.arms.slots.map((s) => s.mag + s.reserve), nades: PL.nades,
      folk: EFC_TOWN.on.length, inList: EFC_TOWN.on.some((F) => entities.some((e) => e.model === F.M)), exits: X.every((x) => x.open), lines: $('efcObj').innerText, start: [me.pos.x, me.pos.z], stash: JSON.stringify(efcStash().loadout) === stored, holst: VM.lowerTarget };
    // nobody minds somebody walking about, for a good while
    const from = EFC_TOWN.on.map((F) => [F.x, F.z]); step(20); out.idle = { burnt: S.burnt, top: S.top }; out.walked = EFC_TOWN.on.filter((F, i) => hyp(F.x - from[i][0], F.z - from[i][1]) > 3).length;
    // an ordinary walk
    KEYS.KeyW = true; step(1); const v = hyp(me.vel.x, me.vel.z); KEYS.ShiftLeft = true; step(1); out.pace = [v, hyp(me.vel.x, me.vel.z)]; KEYS.KeyW = KEYS.ShiftLeft = false;
    // the trigger does nothing with empty hands, nor a gun key
    PL.held = true; PL.queued = true; const shots = me.arms.shots; step(0.5); PL.held = false; key('keydown', 'Digit2'); key('keyup', 'Digit2'); step(0.2); out.empty = { shots: me.arms.shots - shots, drawn: S.drawn, burnt: S.burnt };
    const rise = (d, f, secs) => { EFC.cfg.wardenPace = false; scene1(d); step(secs, () => { still(); f(); }); EFC.cfg.wardenPace = true; return +W.efcSus.toFixed(3); };
    const walk = () => { me.vel.set(0, 0, 0); }, run = () => { me.sprinting = true; me.vel.set(6, 0, 0); me.pos.copy(efcDefFloor(60, 14 + 8)); };
    out.pass = rise(8, walk, 3); out.run = rise(8, run, 1); me.sprinting = false; out.behind = rise(8, () => { W.lookYaw = W.yaw = 0; run(); W.lookYaw = 0; }, 1);
    me.sprinting = false; me.vel.set(0, 0, 0);
    const look = () => { const c = entChest(W, new V3()); PL.yaw = me.yaw = Math.atan2(-(c.x - me.pos.x), -(c.z - me.pos.z)); PL.pitch = Math.atan2(c.y - me.pos.y - 1.62, hyp(c.x - me.pos.x, c.z - me.pos.z)); camera.position.set(me.pos.x, me.pos.y + 1.62, me.pos.z); camera.rotation.set(PL.pitch, PL.yaw, 0); camera.updateMatrixWorld(); };
    out.glance = rise(9, look, 2); out.stare = rise(9, look, 5); out.farStare = rise(20, look, 5);
    // beside somebody who lives here it grows slower
    scene1(8); const F = EFC_TOWN.on[0]; const keep = [F.x, F.z, F.y]; F.x = me.pos.x + 1; F.z = me.pos.z; F.y = me.pos.y; out.beside = rise(8, run, 1); [F.x, F.z, F.y] = keep; me.sprinting = false;
    // he turns his head, asks, and loses interest when you stop
    S.log.length = 0; const barks = []; efcOn('bark', (b) => barks.push(b.kind)); scene1(8); for (let i = 0; i < 200 && W.efcSus < 0.6; i++) step(1 / 30, () => { still(); run(); }); me.sprinting = false; me.vel.set(0, 0, 0);
    out.steps = S.log.map((l) => l.k); out.barks = barks.slice(); out.mark = !!(W.efcSctMark && W.efcSctMark.visible); out.why = $('efcObj').innerText.split('\n').pop(); W.holdT = 0;
    const d0 = W.pos.distanceTo(me.pos); step(3); out.follows = d0 - W.pos.distanceTo(me.pos); step(14); out.calm = { sus: W.efcSus, follow: W.efcSctFollow, burnt: S.burnt };
    // a place they took
    scene1(8); me.pos.copy(efcDefFloor(9.5, -28)); out.shut = [efcSctShut(me.pos), efcSctShut(efcDefFloor(60, 36))];
    return out;
  });
  console.log(JSON.stringify(r));
  assert.ok(r.start.on && r.start.allies === 0 && r.start.wardens >= 6, 'alone against a garrison'); assert.equal(r.start.inv, 0); assert.deepEqual(r.start.mag, [0]); assert.equal(r.start.nades, 0);
  assert.equal(r.start.folk, 10); assert.ok(!r.start.inList, 'townspeople are not in the fight at all'); assert.ok(r.start.exits); assert.ok(r.start.stash, 'the stored loadout stays in the stash');
  assert.match(r.start.lines, /guard posts \(\d of 5\)/); assert.ok(!r.idle.burnt); assert.ok(r.walked >= 3, 'people walk about: ' + r.walked);
  assert.ok(r.pace[0] > 1.5 && r.pace[0] < 2.8 && r.pace[1] > 5, 'walk and run ' + r.pace); assert.deepEqual(r.empty, { shots: 0, drawn: false, burnt: false });
  assert.equal(r.pass, 0, 'walking by is nothing'); assert.ok(r.run > 0.15 && r.run < 0.8, 'running is noticed ' + r.run); assert.equal(r.behind, 0, 'not behind his back');
  assert.equal(r.glance, 0); assert.ok(r.stare > 0.15, 'staring ' + r.stare); assert.equal(r.farStare, 0, 'from afar you may look');
  assert.ok(r.beside < r.run * 0.7, 'a neighbour covers for you'); assert.deepEqual(r.steps, ['turn', 'ask']); assert.ok(r.barks.includes('scout_ask')); assert.ok(r.mark); assert.match(r.why, /do not run/i);
  assert.ok(r.follows > 1, 'he comes nearer ' + r.follows); assert.ok(r.calm.sus < 0.05 && !r.calm.follow && !r.calm.burnt); assert.deepEqual(r.shut, [true, false]);

  // seeing it all, and the way out; then the next raid
  const s = await page.evaluate(() => {
    const out = {}, me = PL.ent, S = EFC_SCT, P = efcCall('warden:posts'); window.look = (x, y, z) => { PL.yaw = me.yaw = Math.atan2(-(x - me.pos.x), -(z - me.pos.z)); PL.pitch = Math.atan2(y - me.pos.y - 1.62, hyp(x - me.pos.x, z - me.pos.z)); camera.position.set(me.pos.x, me.pos.y + 1.62, me.pos.z); camera.rotation.set(PL.pitch, PL.yaw, 0, 'YXZ'); camera.updateMatrixWorld(); };
    W.off = true; W.alive = false; S.seen.clear(); S.radio = false;
    const from = (p) => { for (let r = 14; r < 40; r += 3) for (let a = 0; a < 6.3; a += 0.4) { const q = efcDefFloor(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r); if (hyp(q.x - p.x, q.z - p.z) > 10 && lineClear(new V3(q.x, q.y + 1.62, q.z), new V3(p.x, p.y + 1.3, p.z))) return q; } return null; };
    out.views = P.map((p) => { const q = from(p); if (!q) return null; me.pos.copy(q); step(1.6, () => { me.vel.set(0, 0, 0); me.pos.copy(q); look(p.x, p.y + 1.3, p.z); }); return S.seen.has(p.i); });
    const R = EFC_CUT.set; me.pos.copy(efcDefFloor(R.x, R.z + 4)); step(1.6, () => look(R.x, R.y + 1.1, R.z)); out.radio = S.radio; step(0.1); out.prompt = EFC_CUT.near;
    me.pos.copy(efcDefFloor(37, 68)); step(EFC.cfg.extractHold + 1.5, () => { me.vel.set(0, 0, 0); });
    out.state = EFC_RAID.state; step(4); const q = EFC_LOYA_RAID.result; out.result = q; out.sum = $('efcSumStats').innerText; out.stash = JSON.stringify(efcStash().loadout) === stored; out.recover = efcCall('raid:recoverable'); return out;
  });
  console.log(JSON.stringify(s));
  assert.ok(s.views.every((v) => v === true), 'every post can be seen from outside it ' + s.views); assert.ok(s.radio && !s.prompt, 'the set is found, not cut');
  assert.equal(s.state, 'out'); assert.equal(s.result.outcome, 'extracted'); assert.deepEqual(s.result.scout, { seen: [0, 1, 2, 3, 4], radio: true, ways: ['x2'], mines: [], burnt: false, pistol: false }); assert.ok(!s.result.objective && !s.result.items.length);
  assert.match(s.sum, /5 of 5/); assert.ok(s.stash && !s.recover);
  const n = await page.evaluate(() => {
    efcSumHide(); efcCall('raid:leave'); if (MATCH.state !== 'menu') endToMenu?.(); go({ id: 'nx', scouted: { seen: [0, 1, 4], radio: true, ways: ['x2'] } }); efcCall('loya:start', { op: EFC.loya.op, rebel: EFC.loya.op.rebel }); LOCK.fallback = true; startMatch({}); step(1);
    return { marks: efcCall('scouted:state'), exits: efcRaidExtracts().map((x) => x.open), folk: EFC_TOWN.on.length, scout: EFC_SCT.on, own: efcObjPost(), hud: $('hud').className, plain: efcPlainOf(Settings.skin), inv: efcInvAll(EFC.inv).length };
  });
  console.log(JSON.stringify(n));
  assert.ok(n.marks.marks.length >= 1 && n.marks.marks.some((t) => /radio set/i.test(t))); assert.deepEqual(n.exits, [true, true, true]); assert.equal(n.folk, 0); assert.ok(!n.scout && !n.plain && !/efc-scout/.test(n.hud) && n.inv > 0);

  // recognised: a hidden pistol drawn in front of one of them
  const b = await page.evaluate(() => {
    const out = {}; efcCall('raid:leave'); go({ id: 'b', scout: true, free: true, pistol: true, cover: 1, known: 0 }); efcCall('loya:start', { op: EFC.loya.op, rebel: EFC.loya.op.rebel }); startMatch({}); step(1);
    const me = PL.ent, S = EFC_SCT; scene1(8); out.mag = me.arms.slots.map((s) => [s.def.id, s.mag > 0]); const grace = efcWardenGrace(me); switchWeapon(1); out.drawn = S.drawn; step(1.2, still);
    out.burnt = S.burnt; out.grace = [grace, efcWardenGrace(me)]; out.line = $('efcObj').innerText; out.flee = EFC_TOWN.on.every((F) => F.flee); step(0.6); out.held = [me.health, efcDowned(me), efcWardenBots().some((w) => w.efcSpotHold)]; const shots = me.arms.shots; PL.queued = true; PL.held = true; step(0.2); PL.held = false; out.shoots = me.arms.shots - shots;
    W.holdT = 0; me.health = 1e6; step(4, () => { me.health = 1e6; }); out.fights = W.visible || W.tactic; me.health = 100; step(25, () => { me.health = 1e6; }); out.gone = EFC_TOWN.on.filter((F) => F.gone).length;
    out.fov = efcLoyaResultOf({ result: 'dead', kills: 0, items: [] });
    // out again: XP only when the walk taught something
    const was = [S.seen, S.radio, S.ways], home = () => efcLoyaResultOf({ result: 'out', kills: 0, items: [] }); Object.assign(S, { seen: new Set(), radio: false, ways: new Set() }); out.xp = [home()];
    S.seen.add(1); out.xp.push(home()); S.seen.clear(); S.ways.add('x2'); out.xp.push(home()); S.ways.clear(); S.radio = true; out.xp.push(home()); [S.seen, S.radio, S.ways] = was; out.xp = out.xp.map((r) => [r.outcome, r.xp]); return out;
  });
  console.log(JSON.stringify(b));
  assert.deepEqual(b.mag, [['m9', true]]); assert.ok(b.drawn && b.burnt); assert.deepEqual(b.grace, [true, false]); assert.match(b.line, /Reach any way out/); assert.ok(b.flee && b.gone >= 5, 'the street empties ' + b.gone); assert.deepEqual(b.held, [100, false, true], 'time to run or fight'); assert.equal(b.shoots, 1);
  assert.deepEqual(b.xp, [['extracted', 0], ['extracted', 50], ['extracted', 50], ['extracted', 50]], 'no XP for a walk that saw nothing');
  assert.ok(b.fov.scout.burnt && b.fov.scout.pistol && b.fov.outcome === 'killed');
  assert.deepEqual(errors, []);
  console.log('test-loya-scout ok');
} finally { await browser.close(); }
