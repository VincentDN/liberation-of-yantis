// LoYa W57: allied grenadiers, breachers, demolitionists, saboteurs, drone pilots and jammers (98p-efc-loya-ally-blasts.js, on the tables of 98e).
// The numbers are Partisan's. A grenade goes over cover at somebody the group knows of, never near you; a breach goes through a wall and stuns; a charge
// wrecks or cripples a parked vehicle once you are clear; the radio set too; a sapper mines the road for a vehicle only; the drone finds its vehicle and
// falls with its pilot; the jammer holds HQ's calls for 30 s and drops enemy drones.
// Headless and muted: node tools/dev/efc/test-loya-ally-blasts.mjs [rules lob safe walls breach charge road radio drone jam none: only these]; SEED=n
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openGame, launchEfcBrowser, REPO } from './harness.mjs';

registerHooks({ resolve: (s, c, next) => next(s.startsWith('pp/') ? pathToFileURL(path.join(REPO, 'island', s.slice(3))).href : s, c) });
const { ACTIVES } = await import('pp/convoy/abilities.js');
const { ORDNANCE, WEAPONS } = await import('pp/convoy/weapons.js');
const munition = (id) => ORDNANCE[id] || WEAPONS[id];
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 320, h: 180, settings: { map: 'convoy' } });
const ev = (f, a) => page.evaluate(f, a), only = process.argv.slice(2), want = (n) => !only.length || only.includes(n);
try {
  if (want('rules')) {
    const R = await ev(() => ({ act: EFC_AC.act, load: EFC_AB.load })), rpg = munition('rpg');
    const log = (n) => {
      const L = { shots: [], strikes: [], mines: 0, blasts: [], supp: [] }, u = { side: 'partisan', x: 0, z: 0, alive: true, belief: new Map(), beliefs: [], id: 'u' };
      const V = { side: 'army', x: 1, z: 0, alive: true, vehicle: true, hp: 9999 }, foe = { side: 'army', x: 1, z: 0, alive: true, supp: 0 };
      const sim = { units: [foe], vehicles: [V], mines: [], reveals: [], smokes: [], fieldworks: [], time: 0, jamUntil: 0, explode: (...a) => L.blasts.push(a), launch: (_, w) => L.shots.push(w), damageVehicle: (...a) => L.strikes.push(a), hitVehicle: (...a) => L.strikes.push(a) };
      try { ACTIVES[n].run(sim, u, { x: 1, z: 0 }); } catch (e) { L.err = String(e); } L.mines = sim.mines.length; L.jam = sim.jamUntil; L.src = String(ACTIVES[n].run); return L;
    };
    for (const n of ['Improvised charge', 'Lob', 'Breach', 'Shaped charge', 'Sabotage', 'FPV strike', 'Swarm', 'Jam']) assert.deepEqual([R.act[n].cd, R.act[n].range], [ACTIVES[n].cd, ACTIVES[n].range], n);
    assert.deepEqual(log('Lob').shots, ['gp']); assert.deepEqual(log('FPV strike').shots, ['fpv']); assert.equal(log('Swarm').shots.length, R.act.Swarm.drones); assert.equal(log('Jam').jam, R.act.Jam.jam); assert.equal(log('Improvised charge').mines, 1);
    for (const k of ['gp', 'fpv']) { const W = munition(k), L = R.load[k]; assert.deepEqual([L.r, L.dmg, L.veh], [W.splash.r / rpg.splash.r, W.splash.damage / rpg.splash.damage, W.vehicle / rpg.vehicle], k); }
    const src = await import('node:fs').then((fs) => fs.readFileSync(path.join(REPO, 'island/convoy/abilities.js'), 'utf8'));
    assert.match(src, new RegExp(`'Shaped charge'[^\\n]*vehicleStrike\\(${R.act['Shaped charge'].charge},`)); assert.match(src, new RegExp(`Sabotage[^\\n]*vehicleStrike\\(${R.act.Sabotage.charge},`));
    assert.equal(+R.load.charge.r.toFixed(3), +(R.act.Breach.blast[0] / rpg.splash.r).toFixed(3)); assert.equal(R.load.charge.dmg, R.act.Breach.blast[1] / rpg.splash.damage); console.log('rules ok');
  }

  await ev((seed) => {
    GPUX.halt = true; /* the test alone steps the raid: no live pictures between two parts */ EFC.loya.test = true; EFC_LOYA_RAID.test = true; window.TB = { foes: [], pin: [] }; EFC.cfg.wDodge = false; LOCK.fallback = true;
    TB.hold = () => { // hostiles stand where they are put and do nothing
      for (const e of entities) if (!e.isPlayer && !e.efcAlly && !TB.foes.some((f) => f.e === e) && !e.off) { e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
      for (const { e, x, z, y } of TB.foes) if (e.alive) { e.pos.set(x, y === undefined ? gy0(x, z) : y, z); e.vel.set(0, 0, 0); e.visible = false; e.target = null; e.aw.clear(); e.blindT = Math.max(e.blindT || 0, MATCH.time + 1); e.tactic = 'roam'; e.holdT = 1; e.input.fire = false; }
      for (const [e, x, z] of TB.pin) { e.pos.set(x, gy0(x, z), z); e.vel.set(0, 0, 0); }
    };
    TB.run = (s, f) => { let i = 0; for (; i < s * 30 && MATCH.state === 'playing'; i++) { TB.hold(); if (f && f(i / 30)) break; matchTick(1 / 30, false); } return +(i / 30).toFixed(1); };
    TB.fight = (s, f) => TB.run(s, (t) => { efcAllyHeat('test'); return f && f(t); });
    TB.know = (blind) => { for (const { e } of TB.foes) if (e.alive) EFC_AR.marks.set(e, MATCH.time + 1); if (blind) for (const b of EFC_ALLY.on) { b.visible = false; b.input.fire = false; b.arms.shots = 0; } };
    TB.foe = (x, z, y) => { const e = entities.find((b) => b.squad === 'w' && !b.efcAlly && !TB.foes.some((f) => f.e === b)); e.off = e.efcOff = false; spawnEntity(e); e.efcArmor = null; e.protT = 0; TB.foes.push({ e, x, z, y }); return e; };
    TB.start = async (classes, map = 'convoy') => {
      if (Settings.map !== map) { if (MATCH.state !== 'menu') toMenu(); Settings.map = map; await mapEnsure(map); }
      Math.random = efcRng(seed); TB.foes = []; TB.pin = []; efcSumHide(); EFC_LOYA_RAID.result = null; EFC_ALLY.log = []; EFC_RPG.log = [];
      const op = { id: 'b' + Math.random(), region: map === 'convoy' ? 'lykos' : 'oros', op: map === 'convoy' ? 'convoy' : 'checkpoint', map, night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies: classes.map((c, i) => ({ id: 'a' + i, name: 'N' + i, class: c, level: 2 })) };
      efcCall('loya:start', { op, rebel: op.rebel }); startMatch({}); TB.run(0.5); if (map === 'convoy') { efcAmbClear(); EFC_ALLY.sprung = true; } return EFC_ALLY.on;
    };
    TB.did = (name) => EFC_ALLY.log.filter((l) => l.k === 'ability' && l.name === name).length;
    TB.blasts = (name) => EFC_ALLY.log.filter((l) => l.k === 'blast' && (!name || l.name === name));
    TB.veh = (kind, x) => efcVehMake({ kind, x, z: 0, dir: 1, hold: true });
  }, +(process.env.SEED || 7));

  if (want('lob')) { // quiet: nothing. In the fight: over a wall of bags, at somebody only known of; then the cooldown
    const r = await ev(async () => {
      const [a] = await TB.start(['grenadier']), me = PL.ent, out = {}; TB.pin = [[a, -30, 0], [me, -36, 3]]; const e = TB.foe(0, 1); efcCall('works:sandbag', { x: -2, y: gy0(-2, 1), z: 1, yaw: Math.PI / 2, len: 3 });
      TB.run(4, () => { TB.know(true); }); out.quiet = TB.did('Lob'); let shells = 0; out.tube = !!a.model.gun.userData.efcGp;
      out.t = TB.fight(8, () => { TB.know(true); shells = Math.max(shells, EFC_AB.shells.length); return e.health < 100 || !e.alive; }); out.shells = shells; out.hp = e.alive ? Math.round(e.health) : 0; out.n = TB.did('Lob');
      e.health = 100; out.gap = TB.fight(14, () => { TB.know(true); return TB.did('Lob') > 1; }); out.me = me.health; out.a = Math.round(a.health); return out;
    });
    console.log('lob', JSON.stringify(r)); assert.equal(r.quiet, 0); assert.ok(r.tube && r.shells === 1 && r.n === 1 && r.hp < 60 && r.t < 6); assert.ok(r.gap > 5 && r.gap <= 12); assert.equal(r.me, 100); assert.equal(r.a, 100);
  }
  if (want('safe')) { // you beside him: none; clear: it goes; one he sees himself is for the rifle; too close: none
    const r = await ev(async () => {
      const [a] = await TB.start(['grenadier']), me = PL.ent, out = {}; TB.pin = [[a, -30, 0], [me, 3, 1]]; TB.foe(0, 1); TB.fight(6, () => TB.know(true)); out.beside = TB.did('Lob');
      TB.pin[1] = [me, -36, 3]; TB.foes[0].x = -24; TB.fight(5, () => TB.know(true)); out.close = TB.did('Lob');
      TB.foes[0].x = 0; TB.fight(5, () => { TB.know(); a.visible = true; a.target = TB.foes[0].e; TB.foes[0].e.health = 100; }); out.seen = TB.did('Lob'); TB.fight(5, () => TB.know(true)); out.clear = TB.did('Lob'); return out;
    });
    console.log('safe', JSON.stringify(r)); assert.deepEqual(r, { beside: 0, close: 0, seen: 0, clear: 1 });
  }
  if (want('walls')) { // U04: at ten walls all over the Suburbs, every breach that goes off hurts the man behind it (one blast there began inside a low sill and hurt nobody)
    const r = await ev(async () => {
      const [a] = await TB.start(['breacher'], 'lotissement'), me = PL.ent, out = { n: 0, bad: [] }, y0 = (x, z, y) => groundHeight(x, z, y + 0.6, 0.1), free = (x, z, y) => botSpotFree(x, z, y0(x, z, y), false) && Math.abs(y0(x, z, y) - y) < 0.4;
      const e = TB.foe(0, 0), F = TB.foes[0], used = [], order = [...Array(NAV.count).keys()].map((i) => [Math.random(), i]).sort((p, q) => p[0] - q[0]);
      for (const [, i] of order) {
        if (out.n >= 10) break; const x = NAV.nx[i], y = NAV.ny[i], z = NAV.nz[i]; if (NAV.comp[i] !== NAV.mainComp || used.some((u) => hyp(u[0] - x, u[1] - z) < 3)) continue;
        const t = Math.random() * TAU, dx = Math.sin(t), dz = Math.cos(t), w = rayWorld(x, y + 1.1, z, dx, 0, dz, 5, 1); if (!w || w.prop || w.t < 1.2 || w.t > 3 || !free(x - dx * 2, z - dz * 2, y)) continue;
        const f = 1 + Math.random() * 1.2, fx = x + dx * (w.t + f), fz = z + dz * (w.t + f); if (!free(fx, fz, y)) continue; const fy = y0(fx, fz, y), n = navNode(fx, fy, fz); if (n < 0 || NAV.comp[n] !== NAV.mainComp || hyp(NAV.nx[n] - fx, NAV.nz[n] - fz) > 0.8) continue;
        if (!e.alive) spawnEntity(e); Object.assign(F, { x: fx, z: fz, y: fy }); e.efcArmor = null; e.protT = 0; e.health = 100; e.efcDowned = null; a.health = 100; a.pos.set(x, y, z); a.vel.set(0, 0, 0); a.path = a.goal = null; TB.pin = [[me, x - dx * 2, z - dz * 2]]; me.pos.y = y;
        for (const c of EFC_AB.charges.slice()) efcAbDrop(c); const K = efcAcOf(a); K.task = null; K.cd = {}; K.lookW = 0; efcAllyOrder({ type: 'hold', at: a.pos.clone() }); TB.hold(); TB.know(true); if (!efcAbWall(a, MATCH.time)) continue;
        used.push([x, z]); out.n++; EFC_ALLY.log = []; const s = TB.fight(22, () => { TB.know(true); a.lastHitT = -99; me.health = 100; return e.health < 100 || !e.alive; }); if (s >= 22) out.bad.push({ x: +x.toFixed(1), z: +z.toFixed(1), blasts: TB.blasts('Breach').length, d: +hyp(a.pos.x - x, a.pos.z - z).toFixed(1) });
      }
      return out;
    });
    console.log('walls', JSON.stringify(r)); assert.equal(r.n, 10); assert.deepEqual(r.bad, []);
  }
  if (want('breach')) {
    const r = await ev(async () => {
      const [a] = await TB.start(['breacher'], 'roadblock'), me = PL.ent, out = {}; let S = null; // a thin wall with room on both sides
      const free = (x, z, y) => botSpotFree(x, z, groundHeight(x, z, y + 0.6, 0.1), false) && Math.abs(groundHeight(x, z, y + 0.6, 0.1) - y) < 0.4;
      for (let i = 0; i < NAV.nx.length && !S; i += 3) {
        if (NAV.comp[i] !== NAV.mainComp) continue; const x = NAV.nx[i], y = NAV.ny[i], z = NAV.nz[i];
        for (let k = 0; k < 4 && !S; k++) {
          const dx = [1, -1, 0, 0][k], dz = [0, 0, 1, -1][k], w = rayWorld(x, y + 1.1, z, dx, 0, dz, 5, 1); if (!w || w.prop || w.t < 1.2 || w.t > 3) continue;
          for (const f of [1.1, 1.5]) { const fx = x + dx * (w.t + f), fz = z + dz * (w.t + f); if (!S && free(fx, fz, y) && rayWorld(x, y + 1.7, z, dx, 0, dz, w.t + f, 1)) { a.pos.set(x, y, z); TB.foes = [{ e: { pos: new V3(fx, y, fz) } }]; S = { x, y, z, fx, fz, dx, dz }; } }
          if (S) { TB.foes = []; const e = TB.foe(S.fx, S.fz, S.y); TB.hold(); TB.know(true); a.pos.set(S.x, S.y, S.z); if (!efcAbWall(a, MATCH.time)) S = null; }
        }
      }
      if (!S) return { none: true }; const e = TB.foes[0].e; e.health = 100; let blind = 0; efcAcOf(a).lookW = 0; a.vel.set(0, 0, 0); TB.pin = [[me, S.x - S.dx * 2, S.z - S.dz * 2]]; me.pos.y = S.y; a.efcAlly.order = { type: 'hold', at: a.pos.clone(), t: MATCH.time }; let shut = 0;
      out.log = []; let was = ''; const ex0 = explode; // what he did, printed when it fails (docs/loya/flaky-tests.md, 10)
      explode = function (p, ...q) { const h0 = e.health, ch = entChest(e, new V3()), c = new V3(p.x, p.y + 0.35, p.z); ex0(p, ...q); out.log.push(['blast', q[1], q[2], h0, e.health, 'far ' + ch.distanceTo(c).toFixed(2), lineClear(c, ch), 'prot ' + e.protT, p.toArray().map((v) => +v.toFixed(2)).join(), ch.toArray().map((v) => +v.toFixed(2)).join()].join(' ')); };
      const note = () => { const K = efcAcOf(a), Q = K.task, j = Q && Q.jobs[0], c = EFC_AB.charges[0], w = [Q ? Q.name + Q.jobs.length + (Q.work > 0 ? ' works' : '') : 'no task', j ? 'off ' + Math.round(hyp(a.pos.x - j.stand.x, a.pos.z - j.stand.z)) : '', c ? 'charge' + (MATCH.time >= c.blowAt ? ' due' : '') : '', a.tactic, a.visible ? 'sees' : '', a.efcAlly.order.type, MATCH.time - a.lastHitT < 0.5 ? 'hit' : '', a.pos.toArray().map(Math.round).join()].join(' | '); if (w !== was && out.log.length < 60) out.log.push(MATCH.time.toFixed(1) + ' ' + w); was = w; };
      out.t = TB.fight(22, () => { TB.know(true); note(); shut = Math.max(shut, (e.blindT || 0) - MATCH.time); return e.health < 100 || !e.alive; }); out.hp = e.alive ? Math.round(e.health) : 0; out.stun = +((e.blindT || 0) - MATCH.time).toFixed(1); out.pin = +(e.suppr || 0).toFixed(1);
      explode = ex0; out.n = TB.did('Breach'); TB.run(1); out.me = me.health; out.a = Math.round(a.health); return out;
    });
    const how = r.log; delete r.log; console.log('breach', JSON.stringify(r)); if (r.t > 9 || r.hp > 70) console.log(how.join('\n')); assert.ok(!r.none, 'a wall'); assert.ok(r.n >= 1 && r.n <= 2 && r.t > 3 && r.t < 20 && r.hp < 70); // (about 5 s; when he catches sight of the man he breaks off, fights, and is back at the wall 6 s later) assert.ok(!r.hp || r.stun > 1.5); assert.equal(r.me, 100); assert.equal(r.a, 100);
  }
  if (want('charge')) { // he walks up to the parked MRAP, sets it, comes away; it waits for you; the truck is left alone unless you send him
    const r = await ev(async () => {
      const out = {};
      for (const [cls, name] of [['demolitionist', 'Shaped charge'], ['saboteur', 'Sabotage']]) {
        const [a] = await TB.start([cls]), me = PL.ent, o = out[cls] = {}; const V = TB.veh('mrap', 8), T = TB.veh('truck', -12); V.see = 0; const x = V.x - 14; TB.pin = [[me, x, 3]]; a.pos.set(x + 2, gy0(x + 2, 1), 1); EFC_ALLY.trail = [{ x, y: gy0(x, 3), z: 3 }];
        const blind = () => { V.tgt = null; V.seen = 0; V.burst = 0; }; o.t = TB.run(30, () => { blind(); return EFC_AB.charges.length; }); o.at = +efcVehGap(V, a.pos).toFixed(1); o.heat = efcAllyHot();
        TB.pin[0] = [me, V.x - 5, 3]; TB.run(5, blind); o.waits = V.hp === V.K.hp; TB.pin[0] = [me, x, 3]; o.t2 = TB.run(20, () => { blind(); return V.hp < V.K.hp; }); o.left = Math.round(V.hp); o.dead = !V.alive; o.a = Math.round(a.health); o.me = me.health; o.truck = T.hp === T.K.hp; o.n = TB.did(name);
        efcAcOf(a).cd = {}; TB.run(8, blind); o.alone = T.hp === T.K.hp; efcAllyOrder({ type: 'move', at: new V3(T.x, 1, 0) }); efcAcOf(a).cd = {}; TB.pin[0] = [me, x - 25, 3]; TB.run(40, () => { blind(); return T.hp < T.K.hp; }); o.sent = T.hp < T.K.hp;
      }
      return out;
    });
    console.log('charge', JSON.stringify(r));
    for (const c of Object.values(r)) { assert.ok(c.at < 1.2 && c.waits && !c.heat && c.truck && c.alone && c.sent && c.n === 1); assert.equal(c.me, 100); assert.equal(c.a, 100); }
    assert.ok(r.demolitionist.dead); assert.ok(r.demolitionist.t + 2 < r.saboteur.t);
  }
  if (want('road')) { // for a vehicle only: a soldier walks over it
    const r = await ev(async () => {
      const [s] = await TB.start(['sapper']), me = PL.ent, out = {}; TB.pin = [[me, -34, 6]]; const V = TB.veh('mrap', 40); s.pos.set(-30, gy0(-30, 7), 7); V.hold = true; const p = s.pos.clone();
      efcAllyOrder({ type: 'cover', at: p, yaw: -Math.PI / 2 }); out.t = TB.run(60, () => { V.tgt = null; V.seen = 0; return EFC_MINE.list.some((m) => m.road); }); const m = EFC_MINE.list.find((q) => q.road); if (!m) return out; out.d = +hyp(m.p.x - p.x, m.p.z - p.z).toFixed(1); out.line = +m.p.z.toFixed(1);
      const e = TB.foe(m.p.x, m.p.z); TB.run(2); out.soldier = e.alive && e.health === 100 && EFC_MINE.list.includes(m); TB.foes = []; TB.hold();
      V.x = m.p.x - 12; V.dir = 1; V.v = V.want = 5; V.hold = false; out.hit = TB.run(8, () => { V.tgt = null; V.want = 5; return V.hp < V.K.hp; }); out.hp = Math.round(V.hp); return out;
    });
    console.log('road', JSON.stringify(r)); assert.ok(r.d <= 12 && Math.abs(r.line) < 1 && r.soldier && r.hp < 360);
  }
  if (want('radio')) {
    const r = await ev(async () => {
      const [a] = await TB.start(['saboteur'], 'roadblock'), me = PL.ent, R = EFC_CUT.set, out = { set: !!R }; if (!R) return out; let calls = 0; const x = R.x + Math.sin(R.yaw) * 9, z = R.z + Math.cos(R.yaw) * 9, id = navNode(x, R.y, z);
      TB.run(1, () => { a.pos.set(NAV.nx[id], NAV.ny[id], NAV.nz[id]); me.pos.copy(a.pos); }); const far = me.pos.clone(); efcAllyOrder({ type: 'move', at: new V3(R.x, R.y + 0.5, R.z) }); out.order = a.efcAlly.order.blow === R;
      out.t = TB.run(30, () => { me.pos.copy(far); return EFC_AB.charges.length; }); out.quiet = !efcAllyHot(); out.t2 = TB.run(12, () => { me.pos.copy(far); return EFC_CUT.down; }); out.down = !!EFC_CUT.down; out.a = Math.round(a.health); return out;
    });
    console.log('radio', JSON.stringify(r)); assert.ok(r.set && r.order && r.quiet && r.down && r.a === 100);
  }
  if (want('drone')) { // the pilot kneels; it finds the vehicle, not the truck; the swarm sends three; he falls, it falls; nothing to hit: it comes home
    const r = await ev(async () => {
      const [a] = await TB.start(['fpvpilot']), me = PL.ent, out = {}; TB.pin = [[a, -40, 5], [me, -44, 6]]; const V = TB.veh('mrap', 20), T = TB.veh('truck', 0), calm = () => { for (const v of EFC_VEH.list) { v.tgt = null; v.seen = 0; } };
      TB.run(4, calm); out.quiet = TB.did('FPV strike'); let kneel = false, high = 0; out.t = TB.fight(40, () => { calm(); for (const d of DRONES) { kneel = kneel || a.crouch; high = Math.max(high, d.pos.y); } return V.hp < V.K.hp; }); out.kneel = kneel; out.high = +high.toFixed(1); out.hp = Math.round(V.hp); out.n = TB.did('FPV strike'); out.truck = T.hp === T.K.hp; TB.fight(2, calm); out.free = !efcAcOf(a).pilot && !DRONES.length;
      efcVehClear(); const W = TB.veh('mrap', 20); efcAcOf(a).cd = {}; TB.fight(15, () => { calm(); return DRONES.some((d) => d.t > 1); }); out.up = DRONES.length; TB.pin.shift(); a.health = 0; a.alive = false; efcEmit('died', a); TB.fight(6, calm); out.fell = !DRONES.length && W.hp === W.K.hp;
      const [b] = await TB.start(['swarmcommander']); TB.pin = [[b, -40, 5], [me, -44, 6]]; const V2 = TB.veh('mrap', 20); TB.foe(30, 3); TB.foe(-5, 9); let most = 0; const hurt = new Set(); TB.fight(40, () => { for (const d of DRONES) d.hp = 1e9; /* they shoot well enough to down the one for the vehicle in 1 raid of 8 */ for (const { e } of TB.foes) if (!e.alive || e.health < 90) hurt.add(e); TB.know(true); V2.tgt = null; V2.seen = 0; most = Math.max(most, DRONES.length); return TB.did('Swarm') && b.efcAlly.ac.pilot === null && !DRONES.length; });
      out.swarm = [TB.did('Swarm'), most, V2.hp < V2.K.hp, hurt.size]; out.me = me.health;
      efcVehClear(); efcAcOf(b).cd = { Swarm: 1e9 }; TB.foes = []; const e = TB.foe(60, 3); TB.fight(20, () => { TB.know(true); return DRONES.some((d) => d.t > 1.5); }); const had = DRONES.length; e.alive = false; TB.foes = []; out.home = [had, TB.fight(20, () => !DRONES.length)]; return out;
    });
    console.log('drone', JSON.stringify(r)); assert.equal(r.quiet, 0); assert.ok(r.kneel && r.hp < 360 && r.truck && r.n === 1 && r.free && r.t < 20 && r.high > 4); assert.ok(r.up === 1 && r.fell); assert.equal(r.swarm[0], 1); assert.deepEqual(r.swarm.slice(1), [3, true, 2], 'three drones: one for the vehicle, one for each man'); assert.equal(r.me, 100); assert.ok(r.home[0] === 1 && r.home[1] < 19);
  }
  if (want('jam')) {
    const r = await ev(async () => {
      const [a] = await TB.start(['ewspecialist'], 'roadblock'), out = {}, me = PL.ent; TB.run(5); EFC_AB.held.length = 0; EFC_AB.jamUntil = -99; efcAcOf(a).cd = {}; EFC_ALLY.log = []; /* (the test itself emptied the posts) */ const h = () => EFC_ESC.heat; const h0 = h(); out.h0 = h0;
      efcEscHeat(1, 'test'); out.jam = [efcAbJammed(), TB.did('Jam'), EFC_AB.held.length, h() - h0]; efcEscHeat(1, 'test'); out.two = [TB.did('Jam'), EFC_AB.held.length]; out.calls = [efcEscMortarCall(), efcEscDroneCall()];
      const w = TB.foe(me.pos.x + 20, me.pos.z), d = fpvSpawn(w, new V3(me.pos.x, me.pos.y + 15, me.pos.z), 0, 0, true); d.ai = true; TB.run(0.2); out.drone = d.dead || !DRONES.includes(d); TB.run(20); out.still = efcAbJammed(); TB.run(11); out.after = [efcAbJammed(), EFC_AB.held.length, h() > h0]; efcEscHeat(1, 'x'); out.cd = efcAbJammed(); return out;
    });
    console.log('jam', JSON.stringify(r)); assert.deepEqual(r.jam, [true, 1, 1, 0]); assert.deepEqual(r.two, [1, 2]); assert.deepEqual(r.calls, [false, false]); assert.ok(r.drone && r.still); assert.deepEqual(r.after, [false, 0, true]); assert.equal(r.cd, false);
  }
  if (want('none')) {
    const r = await ev(async () => {
      const [a, b] = await TB.start(['insurgent', 'medic']), me = PL.ent; TB.pin = [[a, -30, 0], [b, -31, 3], [me, -36, 3]]; TB.veh('mrap', 15); TB.foe(0, 4); TB.fight(6, () => TB.know(true)); const n = TB.blasts().length; efcEmit('match:left');
      const [d] = await TB.start(['demolitionist']); const V = TB.veh('mrap', d.pos.x + 12); EFC_ORD.ctx = null; efcOrdOpen(); EFC_ORD.ctx.at = new V3(V.x, 1, 0); efcOrdPick(EFC_ORD_LIST.findIndex((o) => o[0] === 'move')); const t = $('efcOrdersTo').innerText; efcOrdClose(); return { n, t };
    });
    console.log('none', JSON.stringify(r)); assert.equal(r.n, 0); assert.match(r.t, /Sets a charge/);
  }
  assert.deepEqual(errors, []);
  console.log('test-loya-ally-blasts ok');
} finally { await browser.close(); }
