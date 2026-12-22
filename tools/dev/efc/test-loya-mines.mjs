// Mines the player lays (W9, 97i-efc-loya-mines.js), on the convoy map with two allies: the mine crate beside the RPG; hold X lays one,
// letting go early keeps it; allies and the player walk over it, a Warden sets it off, not through a wall; its blast spares allies; the
// column's vehicles set it off only while they roll: truck and APC die, the MRAP survives one; a mine on the road stops the column and
// springs the ambush; nothing is left after the raid. Headless, muted.
// node tools/dev/efc/test-loya-mines.mjs [convoy|forest]
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const MAP = process.argv[2] || 'convoy';
const { browser, page, errors } = await openGame({ w: 1280, h: 720, settings: { map: MAP, mode: 'raid', difficulty: 2 } });
const op = { id: 'op-mines', region: 'vrisi', op: 'column', level: MAP === 'forest' ? 'forest-road' : 'convoy', map: 'simoun', night: false, seed: 7, rebel: { id: 'r1', name: 'Mira', perks: { slowmo: 0 } },
  allies: [{ id: 'a1', name: 'Petros', level: 3 }, { id: 'a2', name: 'Lena', level: 3 }] };
try {
  const r = await page.evaluate((op) => {
    const out = {}; window.requestAnimationFrame = () => 0;
    efcEmit('loya:op', op); EFC.loya.test = true; EFC_LOYA_RAID.test = true; efcCall('loya:start', { op, rebel: op.rebel });
    LOCK.fallback = true; startMatch({});
    const me = PL.ent, step = (n, f) => { for (let i = 0; i < n && MATCH.state === 'playing'; i++) { if (f) f(); me.health = 100; matchTick(1 / 30, false); } };
    window.mineStep = step; step(5); renderFrame(0.016); out.programs = [renderer.info.programs.length];
    const allies = entities.filter((e) => e.efcAlly && e.alive), foes = efcWardenBots().filter((b) => !b.efcHeld), count = () => efcMineCount();
    out.allies = allies.length;
    const crate = (efcCall('world:list') || []).find((c) => c.name === 'Mine crate'), C = EFC_AMB.crates[0];
    out.crate = crate && { n: crate.items.filter((i) => i.id === 'mine_at').length, d: Math.hypot(crate.x - C.x, crate.z - C.z) };
    out.def = efcCall('item:def', 'mine_at'); out.thumb = efcThumbTris(efcThumbProp(out.def));
    // everybody else out of the way, on open ground beside the road
    for (const b of foes) { b.efcOff = b.off = true; b.alive = false; b.respawnT = Infinity; }
    EFC_AMB.goAt = Infinity;
    const spot = new V3(-20, gy0(-20, 6), 6); me.pos.copy(spot); PL.yaw = me.yaw = 0; step(10);
    const key = (d, code = 'KeyX') => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code, bubbles: true }));
    key(true); step(5); out.empty = !!efcCall('mines:state'); key(false);
    for (let i = 0; i < 3; i++) efcCall('inv:add', EFC.inv, { id: 'mine_at', n: 1 }); efcEmit('inv:changed'); out.bag = count();
    key(true); step(20); out.hold = !!efcCall('mines:state'); out.crouch = PL.crouchToggle; out.hud = $('efcHealT').textContent; out.weaponHidden = !VM.holder.visible; key(false); step(2);
    out.early = [count(), efcCall('mines:list').length, PL.crouchToggle, VM.holder.visible];
    key(true); step(70); key(false); out.laid = [count(), efcCall('mines:list').length]; const M = EFC_MINE.list[0]; if (!M) return out;
    out.ahead = Math.hypot(M.p.x - me.pos.x, M.p.z - me.pos.z); renderFrame(0.016); out.programs.push(renderer.info.programs.length);
    key(true); step(5); out.onTop = !!efcCall('mines:state'); key(false);
    // your own side walks over it
    step(40); const A = allies[0]; step(20, () => { A.pos.copy(M.p); }); step(20, () => me.pos.copy(M.p)); out.friends = [M.armed, EFC_MINE.list.length];
    // a hostile behind a wall does not set it off; in the open he does, an ally beside him is spared
    me.pos.set(-20, gy0(-20, 14), 14); const W = foes[0], raise = () => { W.efcOff = W.off = false; W.alive = true; W.health = 100; W.efcStarted = true; W.model.root.visible = true; };
    raise(); efcRuntimeBoxAdd('mine-test', { x0: M.p.x + 0.4, x1: M.p.x + 0.6, y0: M.p.y - 1, y1: M.p.y + 2.5, z0: M.p.z - 3, z1: M.p.z + 3, m: 'metal' });
    step(10, () => { W.pos.set(M.p.x + 1.1, M.p.y, M.p.z); W.health = 100; }); out.wall = EFC_MINE.list.length; efcRuntimeBoxRemove('mine-test');
    A.health = 100; W.health = 100; const k0 = me.kills; let blown = null; efcOn('mine:blown', (m, on) => { blown = on; }); EFC_ALLY.hotUntil = -99;
    step(1, () => { A.pos.set(M.p.x - 2, M.p.y, M.p.z); W.pos.set(M.p.x + 0.9, M.p.y, M.p.z); });
    out.warden = { gone: EFC_MINE.list.length === 0, dead: !W.alive, who: blown === W, kills: me.kills - k0, ally: A.health, hot: efcAllyHot() };
    // vehicles: parked does nothing; rolling over: truck and APC die, the MRAP needs a second one
    for (const V of Object.values(EFC_AMB.veh)) { V.x = -300; efcVehPlace(V, true); } EFC_AMB.on = false; out.veh = {};
    for (const kind of ['truck', 'apc', 'mrap', ...(EFC_VEH_KINDS.halftrack ? ['halftrack'] : [])]) {
      const V = efcVehMake({ kind, x: -40, z: 0, dir: 1, hold: true }), q = {}; me.pos.set(-20, gy0(-20, 20), 20);
      for (const a of allies) a.pos.set(20, 0, 20);
      efcMineClear(); const at = efcCall('mines:lay', { x: -30, z: 0.8 }); q.laid = at !== null; const mm = EFC_MINE.list[0];
      mm.p.x = V.x; step(5); q.parked = EFC_MINE.list.length; mm.p.x = -30;
      V.want = 8; step(110); q.after = [EFC_MINE.list.length, +V.hp.toFixed(0), V.alive];
      if (V.alive) { efcCall('mines:lay', { x: V.x + 9, z: -0.8 }); step(50); q.second = [EFC_MINE.list.length, V.alive]; }
      out.veh[kind] = q; efcVehRemove(V);
    }
    return out;
  }, op);
  console.log(JSON.stringify(r));
  assert.equal(r.allies, 2); assert.ok(r.crate && r.crate.n === 3 && r.crate.d > 4.5 && r.crate.d < 8, 'mine crate near the RPG, out of reach of each other');
  assert.ok(r.thumb >= 50 && r.thumb <= 300, 'thumbnail triangles ' + r.thumb);
  assert.ok(!r.empty && r.bag === 3, 'no mine, no laying');
  assert.ok(r.hold && r.crouch && r.hud === 'Laying a mine' && r.weaponHidden, 'the hold shows');
  assert.deepEqual(r.early, [3, 0, false, true], 'let go early: nothing spent');
  assert.deepEqual(r.laid, [2, 1]); assert.ok(r.ahead > 0.5 && r.ahead < 1.3); assert.ok(!r.onTop, 'not on top of another');
  assert.ok(r.programs[1] <= r.programs[0], 'no shader compiled at the first mine ' + r.programs);
  assert.deepEqual(r.friends, [true, 1], 'your own side does not set it off'); assert.equal(r.wall, 1, 'not through a wall');
  assert.deepEqual(r.warden, { gone: true, dead: true, who: true, kills: 1, ally: 100, hot: true });
  for (const [k, q] of Object.entries(r.veh)) {
    assert.ok(q.laid && q.parked === 1, k + ' parked'); assert.equal(q.after[0], 0, k + ' sets it off');
    if (k === 'mrap') { assert.ok(q.after[2] && q.after[1] === 40, 'MRAP survives one'); assert.deepEqual(q.second, [0, false]); } else assert.equal(q.after[2], false, k + ' dies');
  }

  // a new raid: a mine on the road before the felled trees stops the column and springs the ambush; everything goes with the raid
  const c = await page.evaluate(async () => {
    const out = {}, end = async () => { efcRaidExtract(efcCall('map:data').extracts[0]); for (let i = 0; i < 90; i++) matchTick(1 / 30, false); efcSumLeave('hideout'); await new Promise((r) => setTimeout(r, 50)); };
    await end(); LOCK.fallback = true; startMatch({}); mineStep(5);
    const me = PL.ent, home = me.pos.clone(); EFC_VEH_APCS.length = 1;
    out.laid = efcCall('mines:lay', { x: -20, z: 0.9 }) !== null; EFC_AMB.goAt = MATCH.time + 0.2; let msg = '';
    for (let i = 0; i < 30 * 40 && !EFC_AMB.sprung; i++) { mineStep(1, () => me.pos.copy(home)); msg = $('msg').textContent; }
    out.state = efcCall('convoy:state'); out.lead = EFC_AMB.veh.lead.alive; out.msg = msg; out.sprungAllies = EFC_ALLY.sprung;
    for (let i = 0; i < 30 * 12 && EFC_AMB.held.length; i++) mineStep(1, () => me.pos.copy(home));
    mineStep(15, () => me.pos.copy(home)); const L = Object.values(EFC_AMB.veh).sort((a, b) => b.x - a.x); out.held = EFC_AMB.held.length; out.stopped = L.every((V) => V.v === 0);
    out.gaps = L.slice(1).map((V, i) => +(L[i].x - L[i].K.half[0] - V.x - V.K.half[0]).toFixed(1));
    efcCall('mines:lay', { x: 40, z: 8 }); out.before = EFC_MINE.list.length; await end();
    let left = 0; scene.traverse((o) => { if (o.name === 'mine' && o.visible) left++; }); out.after = [EFC_MINE.list.length, left]; return out;
  });
  console.log(JSON.stringify(c));
  assert.ok(c.laid && c.state.sprung && !c.state.blown && !c.lead, 'the mine takes the lead truck and springs the ambush');
  assert.match(c.msg, /mine stopped the column/); assert.ok(c.sprungAllies);
  assert.ok(c.held === 0 && c.stopped && c.gaps.every((g) => g > 0), 'column halts without running into itself ' + c.gaps);
  assert.ok(c.before === 1 && c.after[0] === 0, 'cleared with the raid');
  assert.deepEqual(errors, []);
  console.log('test-loya-mines ok');
} finally { await browser.close(); }
