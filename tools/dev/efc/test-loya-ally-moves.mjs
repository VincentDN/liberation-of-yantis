// LoYa U20: the class abilities about moving, hiding and nerve (98u-efc-loya-ally-moves.js): Partisan's numbers against its own battle, then each one in a raid:
// Take cover, Bound, Assault, Rally, Call for help, Drag, Disguise, Behind the lines, Lead in, Silent kill, Return fire, Spoof, Cut the wires.
// Headless and muted: node tools/dev/efc/test-loya-ally-moves.mjs [names of parts: only these]; SEED=n for other dice
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openGame, launchEfcBrowser, REPO } from './harness.mjs';

registerHooks({ resolve: (s, c, next) => next(s.startsWith('pp/') ? pathToFileURL(path.join(REPO, 'island', s.slice(3))).href : s, c) });
const { ACTIVES } = await import('pp/convoy/abilities.js');

const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, settings: { map: 'claudov' } });
const ev = (f, a) => page.evaluate(f, a), only = process.argv.slice(2);
const failed = [];
const part = async (n, f, check) => { if (only.length && !only.includes(n)) return; const r = await ev(f); console.log(n, JSON.stringify(r)); try { check(r); } catch (e) { failed.push(n); console.error(n + ' FAILED: ' + e.message); } }; // the other parts still run
try {
  const A = await ev(() => EFC_AC.act);
  const run = (n, more = {}) => { // Partisan's battle: he, a friend at `at` metres, a hostile 3 m off
    const u = { id: 'u', side: 'partisan', x: 0, z: 0, alive: true, hp: 100, supp: 1 }, mate = { id: 'm', side: 'partisan', x: more.at || 1, z: 0, alive: true, hp: 10, supp: 1 }, foe = { id: 'f', side: 'army', x: more.foe || 3, z: 0, alive: true, hp: 100, role: 'marksman', alert: false, beliefs: {}, supp: 0 };
    const sim = { units: [u, mate, foe], reveals: [], smokes: [], time: 0, jamUntil: -1, messages: [], damage: (o) => { o.dead = true; } }; let err = null;
    try { ACTIVES[n].run(sim, u, { x: 9, z: 0 }); } catch (e) { err = e; } return { sim, u, mate, foe, err };
  };
  for (const n of ['Take cover', 'Bound', 'Assault']) { const { u } = run(n); assert.deepEqual([u.dashUntil, u.dashMult, u.supp], [A[n].dash, A[n].mult, 0], n); }
  for (const n of ['Rally', 'Call for help', 'Assault']) assert.deepEqual([run(n, { at: A[n].rally - 0.1 }).mate.supp, run(n, { at: A[n].rally + 0.1 }).mate.supp], [0, 1], n);
  for (const n of ['Drag', 'Call for help']) assert.equal(run(n).mate.hp, 10 + A[n].amount, n);
  for (const n of ['Disguise', 'Behind the lines', 'Lead in']) assert.equal(run(n).u.stealthUntil, A[n].hide, n);
  assert.deepEqual([run('Silent kill', { foe: A['Silent kill'].kill - 0.1 }).foe.dead, run('Silent kill', { foe: A['Silent kill'].kill + 0.1 }).foe.dead], [true, undefined]);
  assert.equal(run('Return fire').foe.revealedUntil, A['Return fire'].back); assert.equal(run('Cut the wires').sim.jamUntil, A['Cut the wires'].cut);
  for (const n in A) assert.deepEqual([A[n].cd, A[n].range], [ACTIVES[n].cd, ACTIVES[n].range], n);
  console.log('rules ok');

  await ev((seed) => {
    GPUX.halt = true; EFC.loya.test = true; EFC_LOYA_RAID.test = true; window.TA = { seed }; EFC.cfg.wDodge = false; EFC.cfg.graceTime = 0;
    efcOn('damage', (d, v) => (TA.safe && (v === PL.ent || v.efcAlly || (TA.foes || []).includes(v)) ? 0 : undefined));
    TA.run = (s, f) => { let i = 0; for (; i < s * 30 && MATCH.state === 'playing'; i++) { TA.clear(); if (f && f(i / 30)) break; matchTick(1 / 30, false); } return +(i / 30).toFixed(2); };
    TA.clear = () => { for (const e of entities) if (!e.off && e.alive && !allied(e, PL.ent) && !TA.foes.includes(e)) { e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; } };
    TA.start = (classes, n = 0) => {
      Math.random = efcRng(seed); TA.foes = []; TA.safe = false; efcSumHide(); EFC_LOYA_RAID.result = null; EFC_ALLY.log = []; EFC_BANTER.log = [];
      const op = { id: 'c' + seed, region: 'oros', op: 'checkpoint', map: 'claudov', night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies: classes.map((c, i) => ({ id: 'a' + i, name: 'N' + i, class: c, level: 2 })) };
      efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({}); TA.run(0.4);
      TA.foes = entities.filter((e) => e.squad === 'w' && !e.efcAlly && !e.efcMarksman && !e.efcShield).slice(0, n);
      for (const F of TA.foes) { F.off = F.efcOff = false; spawnEntity(F); initTactics(F); F.efcPatrol = null; }
      return EFC_ALLY.on;
    };
    TA.did = (name) => EFC_ALLY.log.filter((l) => l.k === 'ability' && l.name === name).length;
    TA.node = (x, y, z) => { const id = navNode(x, y, z); return id < 0 || NAV.comp[id] !== NAV.mainComp ? null : new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]); };
    TA.set = (e, p) => { e.pos.copy(p); e.vel.set(0, 0, 0); if (e !== PL.ent) { e.path = null; e.goal = null; } };
    TA.face = (e, p) => { e.yaw = e.lookYaw = Math.atan2(-(p.x - e.pos.x), -(p.z - e.pos.z)); e.pitch = 0; };
    TA.dummy = (F) => { F.vel.set(0, 0, 0); F.target = null; F.visible = false; F.aw.clear(); F.input.fire = false; F.blindT = MATCH.time + 1; F.senseT = 1; F.tactic = 'roam'; F.holdT = 1; F.path = null; F.goal = null; F.lastSeenT = -99; F.warnT = 0; };
    // open ground: a place, and another r0 to r1 m off that sees it, both with room round them
    TA.pair = (r0, r1, ok) => {
      for (const g of efcCall('map:data').guards) {
        const a = TA.node(g.x, g.y || 0, g.z); if (!a || ![[2, 0], [0, 2], [-2, 0], [0, -2]].every(([x, z]) => { const q = TA.node(a.x + x, a.y, a.z + z); return q && Math.abs(q.y - a.y) < 0.4 && lineClear(new V3(a.x, a.y + 1, a.z), new V3(q.x, q.y + 1, q.z)); })) continue;
        for (let r = r0; r <= r1; r += 1) for (let k = 0; k < 32; k++) { const b = TA.node(a.x + Math.sin(k / 32 * TAU) * r, a.y, a.z + Math.cos(k / 32 * TAU) * r); if (b && Math.abs(b.y - a.y) < 0.6 && b.distanceTo(a) >= r0 && lineClear(new V3(a.x, a.y + 0.5, a.z), new V3(b.x, b.y + 1.5, b.z)) && (!ok || ok(a, b))) return [a, b]; }
      }
      return null;
    };
  }, +(process.env.SEED || 7));

  await part('cover', () => {
    const [b, p] = TA.start(['fighter', 'nobody'], 1), F = TA.foes[0], out = {}; let P = null; TA.safe = true;
    P = TA.pair(18, 34, (a, q) => { b.pos.copy(a); return !!findCover(b, new V3(q.x, q.y + 1.6, q.z), 9); }); out.place = !!P; TA.set(PL.ent, P[0]); TA.set(b, P[0]); TA.set(p, P[0]); TA.face(b, P[1]);
    const hold = () => { TA.dummy(F); TA.set(F, P[1]); }; efcAllyHeat('test'); TA.run(1.5, hold); out.calm = TA.did('Take cover'); let top = 0;
    b.suppr = 1.4; b.tactic = 'fight'; b.atCover = false; releaseCover(b); out.t = TA.run(4, () => { hold(); top = Math.max(top, hyp(b.vel.x, b.vel.z)); return b.tactic === 'cover' && b.atCover; }); out.did = TA.did('Take cover'); out.at = b.atCover; out.top = +top.toFixed(1); out.supp = +b.suppr.toFixed(2);
    const K = efcAcOf(b), was = b.suppr; b.suppr = was + 0.5; efcAmDuck(b, K); out.slower = +((b.suppr - was) / 0.5).toFixed(2); return out;
  }, (r) => { assert.ok(r.place); assert.equal(r.calm, 0); assert.equal(r.did, 1); assert.ok(r.at && r.t < 3.5 && r.supp < 0.6, 'in cover, his nerve back'); assert.equal(r.slower, 0.8); });

  await part('dash', () => { // straight along open ground: the pace against his own sprint
    const [b] = TA.start(['shocktrooper']), P = TA.pair(18, 24, (a, q) => navWalkable(a, q)), out = { place: !!P }; EFC_ALLY.on.length = 0;
    const go = (name) => { TA.set(b, P[0]); TA.face(b, P[1]); b.arms.reload = null; efcAcOf(b).dash = null; if (name) efcAmDash(b, name); const t0 = MATCH.time; for (let i = 0; i < 36; i++) { MATCH.time = t0 + i / 30; Object.assign(b.input, { mx: 0, mz: 1, sprint: true, ads: false, crouch: false, jump: false }); ctlMove(b, 1 / 30); } return hyp(b.vel.x, b.vel.z); };
    const plain = go(null); for (const n of ['Take cover', 'Bound', 'Assault']) out[n] = [+(go(n) / plain).toFixed(2), +(EFC_AC.act[n].mult / EFC_AM.run).toFixed(2)]; return out;
  }, (r) => { assert.ok(r.place); for (const n of ['Take cover', 'Bound', 'Assault']) assert.ok(Math.abs(r[n][0] - r[n][1]) < 0.05, n); });

  await part('bound', () => {
    const [b, c] = TA.start(['rifleman', 'nobody'], 1), F = TA.foes[0], out = {}; TA.safe = true; let q = null;
    const P = TA.pair(18, 34, (a, z) => { b.pos.copy(a); q = findCover(b, new V3(z.x, z.y + 1.6, z.z), 12); return !!q && hyp(q.x - a.x, q.z - a.z) > 8 && !!findPath(a, new V3(q.x, q.y, q.z)); }); out.place = !!P;
    const side = [[2, 0], [-2, 0], [0, 2], [0, -2]].map(([x, z]) => TA.node(P[0].x + x, P[0].y, P[0].z + z)).sort((x, y) => y.distanceTo(q) - x.distanceTo(q)); // (out of his way)
    const go = (fire) => { TA.set(PL.ent, side[0]); TA.set(b, P[0]); TA.set(c, side[1]); for (const k of efcAcOf(b).has) efcAcOf(b).cd[k] = k === 'Bound' ? 0 : 1e9; efcAcOf(b).dash = null; b.health = 100; efcAllyHeat('test'); PL.ent.lastShotT = -99; b.holdT = 0; const n = TA.did('Bound');
      setCover(b, q); TA.run(3, () => { TA.dummy(F); TA.set(F, P[1]); b.visible = false; b.decideT = 1; b.lastKnown.copy(P[1]); b.lastSeenT = MATCH.time - 1; c.lastShotT = fire ? MATCH.time : -99; c.input.fire = c.input.firePressed = false; c.arms.fireCd = 1; }); out.left = +hyp(q.x - b.pos.x, q.z - b.pos.z).toFixed(1); return TA.did('Bound') - n; };
    out.alone = go(false); out.covered = go(true); return out;
  }, (r) => { assert.ok(r.place); assert.deepEqual([r.alone, r.covered], [0, 1], 'only while somebody covers him'); });

  await part('assault', () => {
    const [b, c] = TA.start(['shocktrooper', 'nobody'], 1), F = TA.foes[0], near = Math.max(18, b.weapon.ai.ideal + 8), P = TA.pair(near, 29, (p, q) => { const w = findPath(p, q); let l = 0; for (let i = 1; w && i < w.length; i++) l += w[i].distanceTo(w[i - 1]); return !!w && l < 32; }), out = { place: !!P, want: 4 }; TA.safe = true; TA.set(PL.ent, P[0]); TA.set(b, P[0]); TA.set(c, P[0]); TA.face(b, P[1]); TA.dummy(F); TA.set(F, P[1]);
    efcAllyOrder({ type: 'attack', at: P[1], target: F }, [b]); b.forceDecide = true; for (const k of efcAcOf(b).has) if (k !== 'Assault') efcAcOf(b).cd[k] = 1e9; const d0 = b.pos.distanceTo(P[1]); let top = 0;
    TA.run(3, () => { TA.dummy(F); TA.set(F, P[1]); F.health = 100; if (!TA.did('Assault')) b.decideT = 0; /* he decides at every step: seeing him late must not cost him the chance */ if (efcAmDashing(b)) { top = Math.max(top, b.suppr); b.suppr = 1; } }); out.did = TA.did('Assault'); out.gain = +(d0 - b.pos.distanceTo(P[1])).toFixed(1); out.top = +top.toFixed(2); return out;
  }, (r) => { assert.ok(r.place); assert.equal(r.did, 1); assert.ok(r.gain > r.want, 'he goes for him'); assert.ok(r.top < 0.05, 'no fire counts'); });

  await part('rally', () => {
    const [s, a, b] = TA.start(['squadleader', 'nobody', 'nobody']), out = {}; TA.run(1); out.calm = TA.did('Rally'); a.suppr = 1.4; b.suppr = 0.5; PL.suppress = 1; TA.run(0.1); out.did = TA.did('Rally'); out.after = [a.suppr, b.suppr, PL.suppress].map((v) => +v.toFixed(1));
    a.suppr = 1.4; TA.run(0.1); out.again = TA.did('Rally'); return [out, s.alive];
  }, ([r]) => { assert.deepEqual(r, { calm: 0, did: 1, after: [0, 0, 0], again: 1 }); });

  await part('call', () => {
    const [s, a] = TA.start(['radioman', 'nobody']), me = PL.ent, out = {}; TA.safe = true; efcAllyHeat('test'); TA.run(1); out.calm = TA.did('Call for help');
    me.health = 30; a.suppr = 1.2; a.health = 60; a.lastHitT = MATCH.time; TA.run(0.1); out.did = TA.did('Call for help'); out.me = Math.round(me.health); out.a = [Math.round(a.health), +a.suppr.toFixed(1)]; return [out, s.alive];
  }, ([r]) => { assert.equal(r.calm, 0); assert.equal(r.did, 1); assert.equal(r.me, 55); assert.deepEqual(r.a, [60, 0]); });

  await part('drag', () => {
    const one = (cls) => {
      const [m] = TA.start([cls, 'nobody'], 1), F = TA.foes[0], me = PL.ent, out = {}; let P = TA.dragAt || null, sh = null;
      P = P || TA.pair(16, 30, (a, q) => { TA.set(me, a); TA.set(F, q); F.model.J[J_HEAD].set(q.x, q.y + 1.6, q.z); me.efcDowned = { since: MATCH.time, by: '' }; sh = efcAmShelter(m); me.efcDowned = null; return !!sh && sh.path[sh.path.length - 1].distanceTo(a) > 3; }); out.place = !!P; if (!P) return out; TA.dragAt = P; TA.set(me, P[0]);
      TA.set(m, P[0]); for (const o of EFC_ALLY.on) o.protT = 0; me.protT = 0; me.health = 50; const hold = () => { TA.dummy(F); TA.set(F, P[1]); F.wantCrouch = false; }; TA.run(0.2, hold); // (his head follows)
      applyDamage(me, 500, F, WEAPONS.ak47, false, new V3(0, 0, 1)); out.down = !!me.efcDowned; out.seen = efcAmThreats().length; const at = me.pos.clone(); let far = 0, step = 0, was = me.pos.clone();
      out.t = TA.run(25, () => { hold(); far = Math.max(far, m.pos.distanceTo(me.pos) * (EFC_AM.drag ? 1 : 0)); step = Math.max(step, was.distanceTo(me.pos)); was.copy(me.pos); return !me.efcDowned; });
      out.did = TA.did('Drag'); out.moved = +at.distanceTo(me.pos).toFixed(1); out.hidden = efcAmThreats().length; out.up = me.alive && !me.efcDowned; out.health = Math.round(me.health); out.far = +far.toFixed(1); out.step = +step.toFixed(2); return out;
    };
    return { medic: one('medic'), surgeon: one('surgeon'), other: one('nobody') };
  }, (r) => {
    assert.ok(r.medic.place && r.medic.down && r.medic.seen === 1); assert.equal(r.medic.did, 1); assert.ok(r.medic.moved > 2 && r.medic.moved <= 10.5 && r.medic.hidden === 0 && r.medic.up, 'behind something'); assert.ok(r.medic.far < 2.2 && r.medic.step < 0.12, 'pulled, not thrown');
    assert.deepEqual([r.medic.health, r.surgeon.health, r.other.health], [40, 55, 25]); assert.deepEqual([r.other.did, r.other.moved < 0.5], [0, true]);
  });

  await part('hide', () => {
    const one = (cls, who, shoot) => {
      const L = TA.start([cls, 'nobody'], 1), [b] = L, F = TA.foes[0], me = PL.ent, P = TA.pair(16, 24), out = { place: !!P }; TA.safe = true; TA.set(me, P[0]); for (const o of L) TA.set(o, P[0]); TA.set(F, P[1]); TA.face(F, P[0]); TA.run(0.3, () => { TA.dummy(F); });
      const e = who === 'me' ? me : b, name = EFC_AC.tree[cls].find((n) => EFC_AC.act[n] && EFC_AC.act[n].hide); efcAllyOrder({ type: 'hold' }); if (who !== 'me') for (const o of [me, L[1]]) EFC_AM.hid.set(o, { until: 1e9, t: 1e9 }); F.senseT = 0; F.blindT = 0;
      // he looks at them; only the one we ask about can be noticed
      const look = () => { TA.set(F, P[1]); TA.face(F, P[0]); F.tactic = 'roam'; F.holdT = 1; F.decideT = 1; if (F.efcPatrol) F.efcPatrol = null; }; let top = 0, end = 0;
      out.t0 = TA.run(6, () => { look(); return TA.did(name) > 0; }); out.did = TA.did(name); const t = MATCH.time; if (shoot) { TA.run(1, look); out.before = efcAmHidden(e); (shoot === 'me' ? me : b).lastShotT = MATCH.time; TA.run(0.4, look); out.after = [efcAmHidden(b), efcAmHidden(me)]; return out; }
      TA.run(22, () => { look(); if (efcAmHidden(e)) { top = Math.max(top, F.aw.get(e) || 0); end = MATCH.time; } }); out.for = +(end - t).toFixed(1); out.aw = +top.toFixed(2); out.seen = F.lastSeenT > 0; return out;
    };
    const out = { disguise: one('infiltrator', 'b'), lead: one('pathfinder', 'me'), shot: one('infiltrator', 'b', 'b'), group: one('pathfinder', 'me', 'me') };
    // the shadow has both, one after the other; and within 4 m nothing helps
    const [s] = TA.start(['shadow'], 1), F = TA.foes[0], P = TA.pair(16, 24); TA.set(PL.ent, P[0]); TA.set(s, P[0]); TA.set(F, P[1]); TA.dummy(F); F.blindT = 1e9; F.aw.set(s, 0.5); efcAmHideTick(MATCH.time); const a = TA.did('Disguise') + TA.did('Behind the lines'); EFC_AM.hid.clear(); efcAmHideTick(MATCH.time); out.both = [TA.did('Disguise'), TA.did('Behind the lines'), a];
    const q = TA.node(P[0].x + 2.5, P[0].y, P[0].z) || P[0]; TA.run(0.1, () => { TA.dummy(F); TA.set(F, q); }); out.close = efcAmHidden(s); return out;
  }, (r) => {
    for (const [k, s] of [['disguise', 15], ['lead', 12]]) { assert.ok(r[k].place && r[k].did === 1, k); assert.ok(Math.abs(r[k].for - s) < 0.3, `${k}: ${r[k].for}`); assert.ok(r[k].aw < 0.3 && r[k].seen, k + ': hidden, and seen after'); }
    assert.ok(r.shot.before && !r.shot.after[0], 'his shot ends it'); assert.ok(r.group.before && !r.group.after[0] && !r.group.after[1], 'the first shot ends it for all'); assert.deepEqual(r.both, [1, 1, 1]); assert.equal(r.close, false);
  });

  await part('kill', () => {
    const one = (cls, mate) => {
      const L = TA.start([cls], mate ? 2 : 1), [b] = L, [F, G] = TA.foes, P = TA.pair(14, 20, (a, q) => !!findPath(a, q)), out = { place: !!P }; TA.set(PL.ent, P[0]); TA.set(b, P[0]); let far = false;
      const q = mate && [[1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [0, 2]].map(([x, z]) => TA.node(P[1].x + x * 1.8, P[1].y, P[1].z + z * 1.8)).find((n) => n && n.distanceTo(P[1]) > 1.2);
      const hold = () => { if (F.alive) for (const e of TA.foes) { TA.dummy(e); TA.set(e, e === G ? q : P[1]); } F.yaw = F.lookYaw = Math.atan2(-(P[1].x - P[0].x), -(P[1].z - P[0].z)); }; hold();
      const n = b.arms.shots; efcAllyOrder({ type: 'attack', at: P[1], target: F }, [b]); let kept = 0; out.t = TA.run(25, () => { hold(); if (F.alive && !far && b.pos.distanceTo(F.pos) < 6) kept++; if (G && F.alive) G.fear = 0; return !F.alive; });
      out.dead = !F.alive; out.shots = b.arms.shots - n; out.log = EFC_ALLY.log.filter((l) => l.k === 'stab').map((l) => l.silent); out.hot = efcAllyHot(); out.d = +b.pos.distanceTo(F.pos).toFixed(1); out.order = b.efcAlly.order.type; out.kills = b.kills; if (G) out.warned = G.fear > 0 || G.warnT > MATCH.time; TA.run(2); out.free = !efcAcOf(b).task; return out;
    };
    const out = { ghost: one('ghost'), mate: one('ghost', true), other: one('scout') };
    // by himself: only at one within reach
    const [b] = TA.start(['ghost'], 1), F = TA.foes[0], P = TA.pair(5, 7); TA.set(PL.ent, P[0]); TA.set(b, P[0]); efcAllyOrder({ type: 'hold' }); TA.run(3, () => { TA.dummy(F); TA.set(F, P[1]); }); out.far = F.alive; const q = TA.node(P[0].x, P[0].y, P[0].z + 2.2) || P[1]; TA.run(6, () => { if (!F.alive) return true; TA.dummy(F); TA.set(F, q); }); out.near = !F.alive; return out;
  }, (r) => {
    assert.ok(r.ghost.place && r.ghost.dead && r.ghost.shots === 0); assert.deepEqual([r.ghost.log, r.ghost.hot, r.ghost.order, r.ghost.kills, r.ghost.free], [[true], false, 'follow', 1, true]);
    assert.deepEqual([r.mate.dead, r.mate.log, r.mate.warned], [true, [false], true], 'a mate beside him calls it in'); assert.deepEqual(r.other.log, []); assert.ok(r.other.shots > 0, 'anybody else shoots'); assert.ok(r.far && r.near);
  });

  await part('marksman', () => {
    const [c, o] = TA.start(['countersniper', 'nobody'], 1), F = TA.foes[0], P = TA.pair(24, 40), out = { place: !!P }; TA.safe = true; TA.set(PL.ent, P[0]); TA.set(c, P[0]); TA.set(o, P[0]); c.yaw = c.lookYaw = Math.atan2(P[1].x - P[0].x, P[1].z - P[0].z); F.efcMarksman = true; F.lastShotT = -99;
    const hold = () => { TA.dummy(F); TA.set(F, P[1]); F.health = 100; }; TA.run(1, hold); out.quiet = [TA.did('Return fire'), EFC_AR.marks.has(F)]; const n = c.arms.shots; F.lastShotT = MATCH.time; const t = MATCH.time; TA.run(0.1, hold); out.did = TA.did('Return fire'); out.mark = Math.round((EFC_AR.marks.get(F) || 0) - t);
    out.t = TA.run(6, () => { hold(); return c.arms.shots > n; }); out.shot = c.arms.shots > n; F.efcMarksman = false; return out;
  }, (r) => { assert.ok(r.place); assert.deepEqual([r.quiet, r.did, r.mark], [[0, false], 1, 20]); assert.ok(r.shot && r.t < 4, 'he fires back'); });

  await part('spoof', () => {
    const one = (cls) => {
      const [b] = TA.start([cls], 3), P = TA.pair(20, 28), out = { place: !!P }; TA.safe = true; TA.set(PL.ent, P[0]); TA.set(b, P[0]); TA.foes.forEach((F, i) => { const q = TA.node(P[1].x + i * 1.5, P[1].y, P[1].z) || P[1]; TA.set(F, q); F.lastKnown.copy(P[0]); F.lastSeenT = MATCH.time; F.tactic = 'hunt'; F.senseT = 9; F.blindT = 0; F.decideT = 5; });
      efcAllyHeat('test'); const mid = () => TA.foes.reduce((s, F) => s + F.pos.distanceTo(P[0]), 0) / 3, d0 = mid(); efcAcOf(b).cd.Jam = 1e9; TA.run(0.1); out.did = TA.did('Spoof'); out.to = +(TA.foes.reduce((s, F) => s + F.lastKnown.distanceTo(P[0]), 0) / 3).toFixed(0);
      TA.run(7, () => { for (const F of TA.foes) { F.senseT = 9; F.visible = false; } b.arms.fireCd = 1; }); out.gone = +(mid() - d0).toFixed(1); return out;
    };
    return { spoof: one('ewspecialist'), none: one('radioman') };
  }, (r) => { assert.ok(r.spoof.place); assert.deepEqual([r.spoof.did, r.none.did], [1, 0]); assert.ok(r.spoof.to > 30 && r.none.to < 8); assert.ok(r.spoof.gone > r.none.gone + 5, 'they go the other way'); });

  await part('wires', () => {
    TA.start(['shadow']); EFC_AB.held.length = 0; const out = {}, t = MATCH.time; efcEscHeat(1, 'test', { x: PL.ent.pos.x, z: PL.ent.pos.z }); out.did = TA.did('Cut the wires'); out.for = Math.round(EFC_AB.jamUntil - t); out.held = EFC_AB.held.length; out.service = efcCall('radio:jam', null);
    out.drone = hyp(EFC_AB.jamAt.x, EFC_AB.jamAt.z) > 1e5; TA.start(['infiltrator']); efcEscHeat(1, 'test', { x: 0, z: 0 }); out.none = efcAbJammed(); return out;
  }, (r) => { assert.deepEqual(r, { did: 1, for: 60, held: 1, service: true, drone: true, none: false }); });

  assert.deepEqual(errors, []); assert.deepEqual(failed, []);
  console.log('test-loya-ally-moves ok');
} finally { await browser.close(); }
