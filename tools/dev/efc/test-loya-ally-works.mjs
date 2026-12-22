// LoYa W48: allied engineers dig in, lay mines and lift them (98o-efc-loya-ally-works.js, on the tables of 98e). An engineer told to hold or
// cover builds a wall that stops a bullet, then one for a friend and one for you; a fortifier a bunker; a sapper lays a row of three out in front,
// a master sapper five and a wall; following again, they take their own mines with them and leave yours, unless sent to one; nobody works
// with a hostile in sight; without an engineer nothing happens.
// Headless and muted: node tools/dev/efc/test-loya-ally-works.mjs [rules defence dig bunker mines kill lift fight none: only these]; MAP=<id>; SEED=n
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openGame, launchEfcBrowser, REPO } from './harness.mjs';

registerHooks({ resolve: (s, c, next) => next(s.startsWith('pp/') ? pathToFileURL(path.join(REPO, 'island', s.slice(3))).href : s, c) });
const { ACTIVES, PASSIVES } = await import('pp/convoy/abilities.js');
const browser = await launchEfcBrowser(['--mute-audio']), map = process.env.MAP || 'roadblock';
const { page, errors } = await openGame({ browser, settings: { map } });
const ev = (f, a) => page.evaluate(f, a), only = process.argv.slice(2), want = (n) => !only.length || only.includes(n);
try {
  if (want('rules')) {
    const R = await ev(() => ({ act: EFC_AC.act, pass: EFC_AC.pass, kit: Object.fromEntries(['engineer', 'sapper', 'mastersapper', 'fortifier', 'medic'].map((c) => [c, [...efcAcKit(c).has]])) }));
    for (const n of ['Dig in', 'Bunker', 'Lay mines', 'Kill zone', 'Clear mines']) {
      const a = R.act[n], sim = { fieldworks: [], mines: [], units: [], reveals: [], time: 0 }; assert.deepEqual([a.cd, a.range], [ACTIVES[n].cd, ACTIVES[n].range], n);
      ACTIVES[n].run(sim, { x: 0, z: 0, side: 'partisan' }, { x: 10, z: 0 });
      assert.equal(sim.mines.length, a.mines || 0, n); if (sim.fieldworks.length) assert.equal(Math.max(sim.fieldworks[0].w, sim.fieldworks[0].d), a.len, n);
      if (a.mines) assert.ok(Math.abs(sim.mines[1].z - sim.mines[0].z) - 2.2 < 1e-9);
    }
    assert.equal(R.pass.Repair.work, PASSIVES.Repair.interact);
    assert.ok(R.kit.mastersapper.includes('Dig in') && R.kit.mastersapper.includes('Lay mines') && R.kit.fortifier.includes('Clear mines') && !R.kit.medic.includes('Dig in'));
    console.log('rules ok');
  }
  await ev(async ({ seed, map }) => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; EFC.cfg.wDodge = false; window.TW = { seed, safe: true }; LOCK.fallback = true;
    efcOn('damage', (d, v) => (TW.safe && (v === PL.ent || v.efcAlly) ? 0 : undefined));
    TW.clear = () => { for (const e of entities) if (!e.off && e.alive && !allied(e, PL.ent) && e !== TW.foe) { e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; } };
    TW.run = (s, f) => { let i = 0; for (; i < s * 30 && MATCH.state === 'playing'; i++) { TW.clear(); if (f && f(i / 30)) break; matchTick(1 / 30, false); } return +(i / 30).toFixed(1); };
    TW.start = (classes, more) => {
      Math.random = efcRng(TW.seed); TW.foe = null; TW.safe = true; efcSumHide(); EFC_LOYA_RAID.result = null; EFC_ALLY.log = []; EFC_MINE.told = true;
      const op = { id: 'w', region: 'oros', op: 'checkpoint', map, night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies: classes.map((c, i) => ({ id: 'a' + i, name: 'N' + i, class: c, level: 2 })), ...more };
      efcCall('loya:start', { op, rebel: op.rebel }); startMatch({}); TW.run(1);
      PL.crouchToggle = false; TW.open(); return EFC_ALLY.on;
    };
    // everybody onto open ground, looking down the longest free line on the side of a post
    TW.open = () => {
      const eye = new V3(), at = new V3(), G = efcCall('map:data').guards; let best = null;
      for (let i = 0; i < NAV.nx.length; i += 7) {
        if (NAV.comp[i] !== NAV.mainComp) continue; const x = NAV.nx[i], y = NAV.ny[i], z = NAV.nz[i]; if (Math.abs(y - gy0(x, z)) > 0.3) continue; let room = 0;
        for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, q = [x + Math.sin(a) * 6, z + Math.cos(a) * 6]; if (Math.abs(gy0(...q) - y) < 0.4 && botSpotFree(...q, gy0(...q), false) && lineClear(eye.set(x, y + 0.8, z), at.set(q[0], y + 0.8, q[1]))) room++; }
        if (room < 11) continue;
        for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; if (!G.some((g) => hyp(g.x - x, g.z - z) > 18 && Math.abs(angDiff(a, Math.atan2(-(g.x - x), -(g.z - z)))) < 0.5)) continue; const far = [24, 16].find((r) => { const X = x - Math.sin(a) * r, Z = z - Math.cos(a) * r; return Math.abs(gy0(X, Z) - y) < 1 && lineClear(eye.set(x, y + 0.8, z), at.set(X, gy0(X, Z) + 0.8, Z)); }) || 0; if (far && (!best || far + room > best.s)) best = { s: far + room, x, y, z, yaw: a }; }
      }
      if (!best) throw new Error('no open ground'); TW.at = best; const fx = -Math.sin(best.yaw), fz = -Math.cos(best.yaw);
      [PL.ent, ...EFC_ALLY.on].forEach((e, i) => { const s = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 3.4, x = best.x - fz * s, z = best.z + fx * s; e.pos.set(x, gy0(x, z), z); e.vel.set(0, 0, 0); e.yaw = best.yaw; e.path = e.goal = null; });
      PL.yaw = best.yaw; PL.pitch = 0; EFC_ALLY.trail = [{ x: best.x, y: best.y, z: best.z }]; EFC_ALLY.head = null;
    };
    TW.did = (n) => EFC_ALLY.log.filter((l) => l.k === 'works' && (!n || l.name === n)).length;
    TW.order = (o, L) => { efcAllyOrder(o, L); for (const b of L || EFC_ALLY.on) efcAcOf(b).cd = {}; };
    TW.walls = () => EFC_PREP.walls.filter((w) => w.up >= 1);
    Settings.map = map; await mapEnsure(map);
  }, { seed: +(process.env.SEED || 7), map });

  if (want('defence')) { // W91: holding a town, the mines lie on a way the attackers come by, not on the way to a guard post
    const r = await ev(() => {
      const [a] = TW.start(['sapper'], { defend: 'Oros' }), out = { on: EFC_DEF.on, ways: EFC_DEF.sides.length, tries: 0 }; if (!out.on) return out;
      const roads = EFC_DEF.sides.map((w) => findPath(efcDefFloor(w.x, w.z), a.pos)).filter(Boolean);
      const off = (p) => Math.min(...roads.flatMap((R) => R.slice(1).map((q, i) => { const o = R[i], dx = q.x - o.x, dz = q.z - o.z, k = clamp(((p.x - o.x) * dx + (p.z - o.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); return hyp(p.x - o.x - dx * k, p.z - o.z - dz * k); })));
      for (const w of EFC_DEF.sides) { out.tries++; TW.order({ type: 'cover', yaw: Math.atan2(-(w.x - a.pos.x), -(w.z - a.pos.z)) }); TW.run(16, () => EFC_MINE.list.length > 1); if (EFC_MINE.list.length > 1) break; }
      out.t = +MATCH.time.toFixed(0); out.mines = EFC_MINE.list.length; out.off = out.mines ? +Math.min(...EFC_MINE.list.map((m) => off(m.p))).toFixed(2) : null; return out;
    });
    console.log('defence', JSON.stringify(r)); assert.ok(r.on && r.ways > 1 && r.mines >= 2 && r.off < 2.3);
  }
  if (want('dig')) {
    const r = await ev(() => {
      const [e, m] = TW.start(['engineer', 'insurgent']), out = {}; TW.run(8); out.follow = TW.walls().length; TW.open();
      TW.order({ type: 'cover', yaw: TW.at.yaw }); const p = e.pos.clone(); let half = null;
      out.t = TW.run(20, () => { const w = EFC_PREP.walls[0]; if (w && w.up > 0.4 && w.up < 0.7 && !half) half = [e.crouch, w.mesh.geometry.drawRange.count < w.mesh.geometry.index.count]; return TW.walls().length; }); out.half = half;
      const W = TW.walls()[0]; out.d = +hyp(W.x - p.x, W.z - p.z).toFixed(2); out.len = W.len; out.moved = +e.pos.distanceTo(p).toFixed(2);
      const fx = -Math.sin(W.yaw), fz = -Math.cos(W.yaw), ray = (h) => !lineClear(new V3(W.x - fx, W.y0 + h, W.z - fz), new V3(W.x + fx, W.y0 + h, W.z + fz)); out.stops = [ray(0.5), ray(1.3)];
      out.cover = !!COVERS.find((c) => W.covers[0][1] === c && c.badT < 0);
      TW.run(25); out.early = TW.walls().length; out.t2 = TW.run(30, () => TW.walls().length > 1); out.friend = !!efcAwBehind(m.efcAlly.order.at, TW.at.yaw);
      PL.crouchToggle = true; TW.run(50, () => TW.walls().length > 2); out.you = !!efcAwBehind(PL.ent.pos, PL.yaw); out.back = +hyp(e.pos.x - p.x, e.pos.z - p.z).toFixed(1); TW.run(60); out.end = TW.walls().length; out.back = +hyp(e.pos.x - p.x, e.pos.z - p.z).toFixed(1);
      // nobody is shut in: you are 12 m out in front, and they come round their walls to you
      const x = TW.at.x + fx * 12, z = TW.at.z + fz * 12, id = navNode(x, gy0(x, z), z); PL.crouchToggle = false; PL.ent.pos.set(NAV.nx[id], NAV.ny[id], NAV.nz[id]); TW.order({ type: 'follow' }); out.out = TW.run(20, () => [e, m].every((b) => b.pos.distanceTo(PL.ent.pos) < 6)); return out;
    });
    console.log('dig', JSON.stringify(r));
    assert.equal(r.follow, 0); assert.ok(r.t > 6 && r.t < 9 && r.half && r.half[0] && r.half[1]); assert.ok(r.d > 1 && r.d < 2 && r.len === 3 && r.moved < 1); assert.deepEqual(r.stops, [true, false]); assert.ok(r.cover);
    assert.equal(r.early, 1, 'the cooldown'); assert.ok(r.friend && r.you); assert.equal(r.end, 3); assert.ok(r.back < 2, 'back at his post'); assert.ok(r.out < 12, 'out from behind the walls');
  }
  if (want('bunker')) {
    const r = await ev(() => { TW.start(['fortifier']); TW.order({ type: 'hold' }); const t = TW.run(30, () => TW.walls().length > 2), W = TW.walls(); return { t, lens: W.map((w) => w.len), did: TW.did('Bunker') }; });
    console.log('bunker', JSON.stringify(r)); assert.deepEqual(r.lens, [4, 2.2, 2.2]); assert.equal(r.did, 1); assert.ok(r.t > 12 && r.t < 17);
  }
  if (want('mines')) {
    const r = await ev(() => {
      const [s] = TW.start(['sapper']), out = {}, me = PL.ent; TW.order({ type: 'cover', yaw: TW.at.yaw }); const p = s.pos.clone(); out.t = TW.run(60, () => EFC_MINE.list.length > 2); const M = EFC_MINE.list.map((m) => m.p.clone());
      out.n = M.length; out.far = M.map((q) => +hyp(q.x - p.x, q.z - p.z).toFixed(1)); out.gap = M.slice(1).map((q, i) => +hyp(q.x - M[i].x, q.z - M[i].z).toFixed(1)); out.ahead = M.every((q) => Math.abs(angDiff(TW.at.yaw, Math.atan2(-(q.x - p.x), -(q.z - p.z)))) < 1.5);
      TW.run(60); out.later = EFC_MINE.list.length; out.back = +hyp(s.pos.x - p.x, s.pos.z - p.z).toFixed(1); out.wall = TW.walls().length;
      // a hostile walks onto one (a Warden in plates can live through it)
      const F = entities.find((e) => e.squad === 'w' && !e.efcAlly); F.off = false; F.efcOff = false; TW.foe = F; spawnEntity(F); F.blindT = 1e9; TW.safe = false; const hp = me.health, q = EFC_MINE.list[1].p; me.pos.set(q.x + 2.5, gy0(q.x + 2.5, q.z), q.z);
      F.health = 100; F.efcArmor = null; TW.run(2, () => { F.pos.copy(q); return !F.alive; }); out.killed = !F.alive || F.health; out.left = EFC_MINE.list.length; out.you = me.health === hp; out.hot = efcAllyHot(); return out;
    });
    console.log('mines', JSON.stringify(r));
    assert.ok(r.n === 3 || (process.env.MAP && r.n === 2)); assert.ok(r.far.every((d) => d > 4.5 && d <= 12) && r.gap.every((g) => Math.abs(g - 2.2) < 0.3) && r.ahead); assert.equal(r.later, r.n, 'one row'); assert.equal(r.wall, 1); assert.ok(r.back < 2 && (r.killed === true || r.killed < 60) && r.you && r.hot);
  }
  if (want('kill')) {
    const r = await ev(() => { TW.start(['mastersapper']); TW.order({ type: 'hold' }); const t = TW.run(90, () => EFC_MINE.list.length > 2 && TW.walls().length); return { t, n: EFC_MINE.list.length, walls: TW.walls().map((w) => w.len), did: TW.did('Kill zone') }; });
    console.log('kill', JSON.stringify(r)); assert.ok(r.n >= (process.env.MAP ? 2 : 4) && r.n <= 5); // (a street has no room for five) assert.equal(r.walls.length, 1); assert.equal(r.did, 1); assert.ok(r.t > 25 && r.t < 70);
  }
  if (want('lift')) {
    const r = await ev(() => {
      const [s] = TW.start(['sapper']), out = {}; TW.order({ type: 'cover', yaw: TW.at.yaw }); TW.run(60, () => EFC_MINE.list.length > 2 && !efcAcOf(s).task);
      const x = PL.ent.pos.x - Math.sin(PL.yaw + 1.4) * 5, z = PL.ent.pos.z - Math.cos(PL.yaw + 1.4) * 5; out.laid = efcCall('mines:lay', { x, z, y: gy0(x, z) }) !== null; EFC.inv = efcInvNew(); efcInvAdd(EFC.inv, { id: 'pack_large', n: 1 }); const n0 = efcMineCount();
      TW.order({ type: 'follow' }); out.t = TW.run(40, () => EFC_MINE.list.length < 2); TW.run(1); out.left = EFC_MINE.list.map((m) => m.owner === PL.ent); out.pack = efcMineCount() - n0; TW.run(25); out.still = EFC_MINE.list.length;
      TW.order({ type: 'move', at: new V3(x, gy0(x, z), z) }); TW.run(30, () => !EFC_MINE.list.length); out.end = EFC_MINE.list.length; TW.run(1); out.yours = efcMineCount() - n0; TW.run(20); out.again = EFC_MINE.list.length; return out;
    });
    console.log('lift', JSON.stringify(r)); assert.ok(r.laid); assert.deepEqual(r.left, [true]); assert.equal(r.pack, 0); assert.equal(r.still, 1, 'yours stays'); assert.equal(r.end, 0); assert.equal(r.yours, 1); assert.equal(r.again, 0);
  }
  if (want('fight')) {
    const r = await ev(() => {
      const [s] = TW.start(['sapper']), out = {}; TW.order({ type: 'cover', yaw: TW.at.yaw }); TW.run(4); const w = EFC_PREP.walls[0]; out.up = +w.up.toFixed(2);
      s.lastHitT = MATCH.time; TW.run(3); out.stopped = !efcAcOf(s).task && +w.up.toFixed(2) === out.up; TW.run(15, () => w.up >= 1); out.done = w.up; out.one = EFC_PREP.walls.length;
      efcAllyHeat('test'); TW.run(15, () => { efcAllyHeat('test'); return false; }); out.hot = EFC_MINE.list.length; return out;
    });
    console.log('fight', JSON.stringify(r)); assert.ok(r.up > 0.2 && r.up < 0.9 && r.stopped); assert.equal(r.done, 1, 'finished later'); assert.equal(r.one, 1); assert.equal(r.hot, 0, 'no mines in a fight');
  }
  if (want('none')) {
    const r = await ev(() => { TW.start(['insurgent', 'medic']); TW.order({ type: 'hold' }); TW.run(20); const a = [EFC_PREP.walls.length, EFC_MINE.list.length]; TW.start(['engineer', 'insurgent']); EFC_ORD.ctx = null; efcOrdOpen(); efcOrdPick(4); const t = $('efcOrdersTo').innerText; efcOrdClose(); return { a, t }; });
    console.log('none', JSON.stringify(r)); assert.deepEqual(r.a, [0, 0]); assert.match(r.t, /N0 digs in/);
  }
  assert.deepEqual(errors, []);
  console.log('test-loya-ally-works ok');
} finally { await browser.close(); }
