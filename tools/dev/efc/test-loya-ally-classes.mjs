// LoYa W4: the allied militia fight by class (98e-efc-loya-ally-classes.js). The class tree, cooldowns, ranges and amounts are Partisan's; a
// medic heals you and keeps his post on an order, a surgeon brings a fallen ally back and gets you up, a guerrilla lays covering fire on a hostile
// who ducked and pins him, never through a friend, a gunner's rounds suppress harder, an infiltrator screens you with smoke, a marksman holds
// his breath, and nobody does any of it before the fight starts.
// Headless and muted: node tools/dev/efc/test-loya-ally-classes.mjs [medic surgeon cover supp smoke steady: only these]; SEED=n for other dice
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openGame, launchEfcBrowser, REPO } from './harness.mjs';

registerHooks({ resolve: (s, c, next) => next(s.startsWith('pp/') ? pathToFileURL(path.join(REPO, 'island', s.slice(3))).href : s, c) });
const { TROOPS } = await import('pp/band/troops.js');
const { ACTIVES, PASSIVES } = await import('pp/convoy/abilities.js');

const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, settings: { map: 'claudov' } });
const ev = (f, a) => page.evaluate(f, a), only = process.argv.slice(2), want = (n) => !only.length || only.includes(n);
try {
  // Partisan's rules, against its own files
  const R = await ev(() => ({ tree: EFC_AC.tree, act: EFC_AC.act, pass: EFC_AC.pass }));
  assert.deepEqual(Object.keys(R.tree).sort(), Object.keys(TROOPS).sort(), 'every class');
  const known = new Set([...Object.keys(R.act), ...Object.keys(R.pass)]);
  for (const [id, [from, ...own]] of Object.entries(R.tree)) {
    assert.equal(from, TROOPS[id].from, id);
    assert.deepEqual([...own].sort(), TROOPS[id].abilities.map((a) => a.name).filter((n) => known.has(n)).sort(), id);
  }
  // U20: whatever a card promises works in a raid, or the card says that it does not
  const mods = await ev(() => Object.keys(EFC_AP.mods));
  for (const [id, T] of Object.entries(TROOPS)) for (const a of T.abilities) {
    const built = known.has(a.name) || mods.includes(a.name);
    assert.equal(built, a.raid !== false, `${id}: ${a.name}`); if (a.raid === false) assert.match(a.text, /Not in raids/, a.name);
  }
  for (const [n, p] of Object.entries(PASSIVES)) assert.deepEqual([R.pass[n]?.cool, R.pass[n]?.supp], [p.cooldown, p.suppOut], n);
  for (const [n, a] of Object.entries(R.act)) {
    assert.deepEqual([a.cd, a.range], [ACTIVES[n].cd, ACTIVES[n].range], n);
    if (a.spot || a.load || a.works || a.lob || a.drones || a.jam || a.dash || a.rally || a.haul || a.hide || a.kill || a.back || a.hear || a.cut) continue; // test-loya-ally-moves.mjs, test-loya-ally-rockets.mjs, test-loya-ally-works.mjs, test-loya-ally-blasts.mjs
    // what it does to a friend a step away, and to soldiers in and out of its circle
    const u = { side: 'partisan', x: 0, z: 0, alive: true, hp: 100, id: 'u' }, mate = { side: 'partisan', x: 1, z: 0, alive: n !== 'Revive', hp: 0, id: 'm' };
    const inside = { side: 'army', x: 50 + (a.r || 0) - 0.1, z: 0, alive: true, supp: 0 }, out = { side: 'army', x: 50 + (a.r || 0) + 0.1, z: 0, alive: true, supp: 0 };
    ACTIVES[n].run({ units: [u, mate, inside, out], reveals: [], smokes: [], time: 0, explode() {} }, u, { x: 50, z: 0 });
    if (a.reach) assert.equal(mate.hp, a.amount, n); else if (a.r) assert.deepEqual([inside.supp, out.supp], [a.amount, 0], n);
  }
  console.log('rules ok');

  await ev((seed) => {
    GPUX.halt = true; /* the test alone steps the raid: no live pictures between two parts */ EFC.loya.test = true; EFC_LOYA_RAID.test = true; window.TA = { seed }; EFC.cfg.wDodge = false;
    efcOn('damage', (d, v) => (TA.safe && (v === PL.ent || v.efcAlly || v === TA.foe) ? 0 : undefined));
    TA.run = (s, f) => { let i = 0; for (; i < s * 30 && MATCH.state === 'playing'; i++) { if (TA.empty) TA.clear(); if (f && f(i / 30)) break; matchTick(1 / 30, false); } return i / 30; };
    TA.foes = () => entities.filter((e) => !e.off && e.alive && !allied(e, PL.ent));
    TA.clear = () => { for (const e of TA.foes()) if (e !== TA.foe) { e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; } };
    TA.start = (classes, seed = TA.seed) => {
      Math.random = efcRng(seed); TA.foe = null; TA.empty = false; TA.safe = false; efcSumHide(); EFC_LOYA_RAID.result = null; EFC_ALLY.log = []; EFC_BANTER.log = [];
      const op = { id: 'c' + seed, region: 'oros', op: 'checkpoint', map: 'claudov', night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} },
        allies: classes.map((c, i) => ({ id: 'a' + i, name: 'N' + i, class: c, level: 2 })) };
      efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({});
      TA.empty = true; TA.run(0.4); return EFC_ALLY.on;
    };
    TA.did = (name) => EFC_ALLY.log.filter((l) => l.k === 'ability' && l.name === name);
    // the group moved to open ground, and one hostile that b sees put r0 to r1 m away; held there, not shooting
    TA.put = (b, r0, r1) => {
      const node = (x, y, z) => { const id = navNode(x, y, z); return id < 0 || NAV.comp[id] !== NAV.mainComp ? null : new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]); }, up = (p, h) => new V3(p.x, p.y + h, p.z);
      const all = [PL.ent, ...EFC_ALLY.on];
      for (const g of efcCall('map:data').guards) {
        const c = node(g.x, g.y || 0, g.z); if (!c) continue;
        const spots = [];
        for (const [x, z] of [[0, 0], [2, 0], [0, 2], [-2, 0], [0, -2], [2, 2], [-2, -2]]) { const q = node(c.x + x, c.y, c.z + z); if (q && Math.abs(q.y - c.y) < 0.5 && !spots.some((s) => s.distanceTo(q) < 1.4) && lineClear(up(c, 1.4), up(q, 1.4))) spots.push(q); }
        if (spots.length < all.length) continue;
        for (let r = r0; r <= r1; r += 2) for (let k = 0; k < 24; k++) {
          const q = node(c.x + Math.sin(k / 24 * TAU) * r, c.y, c.z + Math.cos(k / 24 * TAU) * r); if (!q || q.distanceTo(c) < r0) continue;
          if (!all.every((_, i) => lineClear(up(spots[i], 1.6), up(q, 1.1)) && lineClear(up(spots[i], 0.9), up(q, 1.6)))) continue;
          // b on the outside, so that nobody stands in its line
          const order = [...all.filter((e) => e !== b), b], side = spots.slice(0, all.length).sort((m, n) => m.distanceTo(q) - n.distanceTo(q)).reverse();
          order.forEach((e, i) => { e.pos.copy(side[i]); e.vel.set(0, 0, 0); if (e !== PL.ent) { e.path = null; e.goal = null; e.lookYaw = e.yaw = Math.atan2(-(q.x - e.pos.x), -(q.z - e.pos.z)); } });
          const F = entities.find((e) => e.squad === 'w' && !e.efcAlly); if (!F.alive) { F.off = false; F.efcOff = false; TA.foe = F; spawnEntity(F); }
          TA.foe = F; TA.at = q; TA.hold(); return true;
        }
      }
      return false;
    };
    TA.hold = () => { const F = TA.foe; F.pos.copy(TA.at); F.vel.set(0, 0, 0); F.visible = false; F.target = null; F.aw.clear(); F.input.fire = false; F.blindT = MATCH.time + 1; F.health = 100; F.tactic = 'roam'; F.holdT = 1; };
  }, +(process.env.SEED || 7));

  // the medic: comes over, four seconds, 30 health, then the cooldown; on another order he stays at his post
  if (want('medic')) {
  const medic = await ev(() => {
    const [m] = TA.start(['medic', 'insurgent']), me = PL.ent, out = {}; TA.safe = true;
    TA.run(3); out.idle = TA.did('Patch up').length;
    me.health = 40; out.t = TA.run(15, () => me.health > 40); out.health = Math.round(me.health); out.d = m.pos.distanceTo(me.pos); out.said = EFC_BANTER.log.some((l) => l.text === 'Patch up!');
    TA.run(8); out.second = TA.did('Patch up').length; TA.run(12); out.later = TA.did('Patch up').length; out.healed = Math.round(me.health);
    efcAllyOrder({ type: 'hold' }, [m]); me.health = 40;
    const was = m.pos.clone(), dir = findPath(me.pos, new V3(...(() => { const g = efcCall('map:data').guards[0]; return [g.x, g.y || 0, g.z]; })())).find((q) => q.distanceTo(was) > 8);
    me.pos.set(dir.x, dir.y, dir.z); TA.run(18); out.post = +m.pos.distanceTo(was).toFixed(1); out.away = Math.round(me.health); return out;
  });
  console.log('medic', JSON.stringify(medic));
  assert.equal(medic.idle, 0); assert.equal(medic.health, 70); assert.ok(medic.t >= 4 && medic.t < 12 && medic.d < 3.1 && medic.said);
  assert.equal(medic.second, 1, 'the cooldown'); assert.equal(medic.later, 2); assert.equal(medic.healed, 100);
  assert.ok(medic.post < 1.5 && medic.away === 40, 'an order comes first');
  }

  // the surgeon: a fallen ally back on his feet where he fell, home wounded in the result (W14); you, with 40 health
  if (want('surgeon')) {
  const surgeon = await ev(() => {
    const [s, f] = TA.start(['surgeon', 'insurgent']), me = PL.ent, out = {}; TA.run(1);
    killEnt(f, me, WEAPONS.ak47, false, new V3(0, 0, 1)); const at = f.pos.clone(); TA.run(0.5); out.dead = !f.alive;
    out.t = TA.run(30, () => f.alive); out.up = f.alive; out.d = f.pos.distanceTo(at); out.hp = Math.round(f.health); out.shown = f.model.root.visible && !f.model.rag; TA.run(3);
    out.follows = f.efcAlly.order.type; out.result = efcLoyaResultOf({ result: 'extracted', kills: 0, items: [] }).allies.a1.down;
    applyDamage(me, 500, f, WEAPONS.ak47, false, new V3(0, 0, 1)); out.downed = !!me.efcDowned; TA.run(20, () => !me.efcDowned); out.me = Math.round(me.health); out.by = EFC_ALLY.log.filter((l) => l.k === 'revived').map((l) => l.who);
    killEnt(f, me, WEAPONS.ak47, false, new V3(0, 0, 1)); TA.run(12); out.cool = !f.alive; return out;
  });
  console.log('surgeon', JSON.stringify(surgeon));
  assert.ok(surgeon.dead && surgeon.up && surgeon.t >= 8 && surgeon.d < 1.5 && surgeon.shown); assert.ok(surgeon.hp >= 40 && surgeon.hp < 60);
  assert.equal(surgeon.follows, 'follow'); assert.equal(surgeon.result, true); assert.ok(surgeon.downed); assert.equal(surgeon.me, 40); assert.deepEqual(surgeon.by, ['N0']); assert.ok(surgeon.cool, 'once in 40 s');
  }

  // covering fire: nothing while it is quiet; in the fight, at one who ducked: rounds go out, he and his neighbours are pinned; not through you
  if (want('cover')) {
  const cover = await ev(() => {
    const [g] = TA.start(['guerrilla']), me = PL.ent, out = {}; TA.safe = true; out.sees = TA.put(g, 14, 30); TA.run(6, TA.hold); out.quiet = [TA.did('Covering fire').length, g.arms.shots]; out.hot = EFC_ALLY.log.filter((l) => l.k === 'hot').map((l) => l.why + ' ' + l.t);
    const duck = () => { TA.hold(); g.visible = false; g.target = TA.foe; g.lastKnown.copy(TA.at); g.lastSeenT = MATCH.time - 1; g.senseT = 1; };
    efcAllyHeat('test'); const n = g.arms.shots; let top = 0, long = 0;
    TA.run(5, () => { duck(); top = Math.max(top, TA.foe.suppr); if (TA.foe.suppr > 0.75) long += 1 / 30; }); out.said = TA.did('Covering fire').length; out.shots = g.arms.shots - n; out.top = +top.toFixed(2); out.long = +long.toFixed(1);
    // you, in the line
    TA.run(16, TA.hold); efcAcOf(g).cd = {}; efcAcOf(g).burst = null; g.arms.reload = null; armsW(g).mag = 30; efcAllyHeat('test');
    // (he may step aside and fire past you: what counts is how close to you a round of his passes)
    out.past = 9; const ray0 = suppressAlongRay; suppressAlongRay = (w, o, d, t, h) => { if (w === g) { const c = entChest(me, new V3()).sub(o), k = c.dot(d); if (k > 0 && k < t + 1) out.past = Math.min(out.past, +c.addScaledVector(d, -k).length().toFixed(2)); } return ray0(w, o, d, t, h); };
    let held = 0; TA.run(6, () => { duck(); const p = g.pos.clone().lerp(TA.at, 0.3); if (!efcAcOf(g).burst) me.pos.set(p.x, p.y, p.z); const L = efcAcLine(g, new V3(TA.at.x, TA.at.y + 1.1, TA.at.z)); if (!L) held++; });
    suppressAlongRay = ray0; out.held = held; out.hp = me.health; return out;
  });
  console.log('cover', JSON.stringify(cover));
  assert.ok(cover.sees); assert.deepEqual([cover.quiet, cover.hot], [[0, 0], []], 'quiet, also after a raid in which you were hit'); assert.equal(cover.said, 1); assert.ok(cover.shots >= 8, 'real rounds'); assert.ok(cover.top >= 1.05 && cover.long > 2.5, 'pinned'); assert.ok(cover.held > 60 && cover.past > 0.7, 'not through you');
  }

  // suppression a round: the gunner against the rifleman
  if (want('supp')) {
  const supp = await ev(() => {
    const [a, b] = TA.start(['insurgent', 'machinegunner']), F = (TA.put(a, 14, 24), TA.foe), one = (s) => { F.suppr = 0; const c = entChest(F, new V3()), o = entEye(s, new V3()), d = c.clone().sub(o).normalize(); suppressAlongRay(s, o, d, 60, null); return F.suppr; };
    TA.run(0.1, TA.hold); efcAcOf(b).bipod = false; const out = { rifle: one(a), gunner: one(b) }; TA.run(3, () => { TA.hold(); b.vel.set(0, 0, 0); }); out.bipod = !!efcAcOf(b).bipod; out.set = one(b); out.err = efcAiDiff(b).err / efcAiDiff(a).err; return out;
  });
  console.log('supp', JSON.stringify(supp));
  assert.ok(supp.gunner > supp.rifle * 1.9 && supp.bipod && supp.set > supp.gunner && supp.err < 0.56);
  }

  // smoke between you, down, and the hostile firing at you
  if (want('smoke')) {
  const smoke = await ev(() => {
    const [i] = TA.start(['infiltrator', 'insurgent']), me = PL.ent, out = {}; TA.put(i, 16, 28); TA.safe = true; TA.run(1, TA.hold); out.before = SMOKES.length;
    efcAllyHeat('test'); const n = i.nades; me.health = 20; let block = false;
    TA.run(9, () => { TA.hold(); TA.foe.lastShotT = MATCH.time; block = block || smokeBlocks(entEye(TA.foe, new V3()), entChest(me, new V3())); });
    out.used = TA.did('Smoke out').length; out.clouds = SMOKES.length; out.block = block; out.frags = i.nades === n && i.nadeType === 'frag'; return out;
  });
  console.log('smoke', JSON.stringify(smoke));
  assert.equal(smoke.before, 0); assert.equal(smoke.used, 1); assert.ok(smoke.clouds >= 1 && smoke.block && smoke.frags);
  }

  // the marksman holds his breath in the fight, and the shot goes where he looks
  if (want('steady')) {
  const steady = await ev(() => {
    const [m] = TA.start(['sharpshooter', 'insurgent']), out = {}; TA.safe = true; TA.put(m, 16, 34); let low = 9; const base = efcAiDiff(m).err;
    TA.run(3, TA.hold); out.quiet = TA.did('Hold breath').length; efcAllyHeat('test');
    TA.run(30, () => { TA.hold(); efcAllyHeat('test'); if (!m.visible) m.yaw = m.lookYaw = Math.atan2(-(TA.at.x - m.pos.x), -(TA.at.z - m.pos.z)); /* a man who watches the rear never sees him */ low = Math.min(low, efcAiDiff(m).err / base); return m.arms.shots > 0 && TA.did('Hold breath').length && TA.did('Suppressing marksman').length; }); /* he can take a while to spot him */ out.used = TA.did('Hold breath').length; out.low = +low.toFixed(2); out.pin = TA.did('Suppressing marksman').length; out.shots = m.arms.shots; out.said = EFC_BANTER.log.some((l) => /Hold breath/.test(l.text)); return out;
  });
  console.log('steady', JSON.stringify(steady));
  assert.equal(steady.quiet, 0); assert.ok(steady.used >= 1 && steady.used <= 2 && steady.low === 0.2 && steady.pin >= 1 && steady.shots > 0 && !steady.said);
  }
  assert.deepEqual(errors, []);
  console.log('test-loya-ally-classes ok');
} finally { await browser.close(); }
