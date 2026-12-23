/* A stand-in player for whole raids, injected in the game page by play-campaign.mjs and play-worst.mjs. It walks the engine's own paths at a
   player's pace, shoots what it can see through the engine's own damage, loots, uses the RPG crate and gets out. `tough`: the share of
   enemy damage it takes (unless `careful` is set it neither uses cover nor dodges, so 1 is harsher than a person). `react`: seconds before the first
   shot at somebody new, `aim`: the chance to hit up close; without them it is quicker and surer than a person. Logic only: nothing is drawn between ticks. */
window.BOT = {
  tough: 0.3, aim: 0.62, react: 0, log: [], dmg: 0, hits: 0, downs: 0, shots: 0, ms: [], path: null, goal: null, k: 0, fireAt: 0, tick: null,
  say(k, o) { this.log.push({ t: +MATCH.time.toFixed(1), k, ...o }); },
  hook() {
    if (this.hooked) return; this.hooked = true; LOCK.fallback = true; const B = this; // (no pointer lock headless: the game would ask for a click)
    efcOn('damage', (d, v, a) => { if (v !== PL.ent) return undefined; const n = d * B.tough; B.dmg += n; B.hits++; return n; });
    EFC.hooks.damage.unshift(EFC.hooks.damage.pop()); // first in the chain: 'downed' (23a) must see the share, not the whole hit
    for (const e of ['objective:done', 'radio:cut', 'mine:blown', 'convoy:inbound', 'convoy:blown', 'convoy:sprung', 'convoy:clear', 'warden:broke', 'warden:rallied', 'defence:over', 'news:heard', 'vehicle:dead', 'raid:over']) efcOn(e, () => B.say(e));
    efcOn('died', (v, a) => B.say('died', { who: v.isPlayer ? 'PLAYER' : v.efcAlly ? 'ally ' + v.name : 'enemy', by: a && (a.isPlayer ? 'player' : a.efcAlly ? 'ally' : a.squad === 'w' ? 'enemy' : a.name) }));
    efcOn('radio:intercept', (r) => B.say('radio', { text: r && r.text }));
    const h0 = hudMsg; hudMsg = function (t, ...r) { B.say('hud', { text: String(t).replace(/<[^>]+>/g, '') }); return h0(t, ...r); };
  },
  foes() { return entities.filter((e) => e.alive && !e.off && !e.isPlayer && !e.efcAlly && (e.squad === 'w' || e.squad === 's')); },
  live() { return MATCH.state === 'playing' && EFC_RAID.state === 'live'; },
  sees(e) { return lineClear(entEye(PL.ent, new V3()), entChest(e, new V3())); },
  shoot() {
    const me = PL.ent; if (!me.alive || me.efcDowned || MATCH.time < this.fireAt) return;
    let b = null, bd = 55; for (const e of this.foes()) { const d = e.pos.distanceTo(me.pos); if (d < bd && e.squad === 'w' && this.sees(e)) { bd = d; b = e; } }
    if (!b) { this.on = null; return; }
    if (this.react && this.on !== b) { this.on = b; this.fireAt = MATCH.time + this.react * (0.7 + Math.random() * 0.6 + bd / 80); return; } // he has to see him and turn first
    const o = entEye(me, new V3()), dir = entChest(b, new V3()).sub(o).normalize(); me.yaw = PL.yaw = Math.atan2(-dir.x, -dir.z);
    this.fireAt = MATCH.time + 0.28; this.shots++; me.lastShotT = MATCH.time;
    if (Math.random() < this.aim - bd / 120) applyDamage(b, 34, me, WEAPONS.ak74m.name, Math.random() < 0.12, dir);
  },
  /* `careful`: hurt twice in a moment or badly hurt, he runs for the nearest spot that no enemy sees, treats himself with what the kit holds and comes back
     out after a few seconds. True while he is at it. Nothing clever: no leaning, no smoke, no grenades, no flanking */
  careful: false, hp: null, hurt: [], cover: null, ducked: 0, healed: 0,
  duck(dt) {
    const me = PL.ent, t = MATCH.time; if (!me.alive || me.efcDowned) { this.cover = null; this.hp = null; return false; }
    if (this.hp !== null && me.health < this.hp - 0.5) this.hurt.push([t, this.hp - me.health]); this.hp = me.health; this.hurt = this.hurt.filter((h) => t - h[0] < 1.5);
    const med = () => EFC.inv.bag.findIndex((it) => it && efcItemDef(it.id)?.kind === 'med');
    if (!this.cover) {
      if (t < (this.duckAt || 0) || !(this.hurt.reduce((n, h) => n + h[1], 0) >= 20 || (me.health < 45 && (this.hurt.length || med() >= 0)))) return false;
      const F = this.foes().filter((e) => e.pos.distanceTo(me.pos) < 70).map((e) => entEye(e, new V3())), hid = (q) => F.every((o) => !lineClear(o, new V3(q.x, q.y + 1.2, q.z)));
      let best = null; for (let r = 0; r <= 18 && !best; r += 2) for (let a = 0; a < 16 && !best; a++) { const x = me.pos.x + Math.cos(a * TAU / 16) * r, z = me.pos.z + Math.sin(a * TAU / 16) * r, id = navNode(x, me.pos.y, z); if (id < 0) continue; const q = new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]); if (!hid(q)) continue; const p = findPath(me.pos, q); if (p && p.reduce((n, v, i) => n + (i ? v.distanceTo(p[i - 1]) : 0), 0) < r + 8) best = q; if (!r) break; }
      if (!best) { this.duckAt = t + 1.5; return false; } this.cover = { p: best, till: t + 6, there: 0 }; this.ducked++;
    }
    const C = this.cover; if (!C.there && this.at(C.p, 0.8)) { C.there = t; C.till = t + 2.5; } if (!C.there) this.walk(C.p, dt, 6);
    else if (me.health < 75 && !efcCall('med:state') && med() >= 0 && efcCall('med:use', med())) { this.healed++; C.till = t + 9; } else if (efcCall('med:state')) C.till = t + 0.6;
    if (t < C.till) return true; this.cover = null; this.path = null; this.hurt = []; this.duckAt = t + 3; return false;
  },
  /* one step of the way to p: false when there is no path */
  walk(p, dt, v = 4.6) {
    const me = PL.ent; if (!me.alive || me.efcDowned) return true;
    if (!this.goal || hyp(this.goal.x - p.x, this.goal.z - p.z) > 1.5 || !this.path || this.k >= this.path.length) { this.goal = { x: p.x, z: p.z }; this.path = findPath(me.pos, new V3(p.x, p.y ?? gy0(p.x, p.z), p.z)); this.k = 1; if (!this.path) return false; }
    let go = v * dt; me.vel.set(0, 0, 0); me.vy = 0;
    // a jump link in the nav mesh (a low wall a player vaults): held in place for half a second, he is over it
    const still = this.last && hyp(this.last.x - me.pos.x, this.last.z - me.pos.z) < 0.02; this.last = { x: me.pos.x, z: me.pos.z }; this.held = still ? (this.held || 0) + 1 : 0;
    if (this.held > 15 && this.k < this.path.length) { me.pos.copy(this.path[this.k++]); this.held = 0; return true; }
    while (go > 0 && this.k < this.path.length) {
      const q = this.path[this.k], dx = q.x - me.pos.x, dy = q.y - me.pos.y, dz = q.z - me.pos.z, d = Math.hypot(dx, dz);
      if (d <= go) { me.pos.copy(q); go -= Math.max(d, 1e-3); this.k++; } else { const f = go / d; me.pos.x += dx * f; me.pos.z += dz * f; me.pos.y += dy * f; me.yaw = PL.yaw = Math.atan2(-dx, -dz); go = 0; }
    }
    return true;
  },
  step(s, each) { const dt = 1 / 30; for (let i = 0; i < s * 30 && this.live(); i++) { const ducks = this.careful && this.duck(dt); if (!ducks && each && each(dt) === true) return true; this.shoot(); const t = performance.now(); matchTick(dt, false); this.ms.push(performance.now() - t); if (PL.ent.efcDowned && !this.wasDown) { this.downs++; this.say('player down'); } this.wasDown = PL.ent.efcDowned; } return false; },
  /* walk there; true once within r. A fight on the way is fought standing, at most 12 s at a time */
  goTo(p, r = 1.5, max = 240) { let stand = 0, bad = 0; return this.step(max, (dt) => { const me = PL.ent; if (hyp(p.x - me.pos.x, p.z - me.pos.z) <= r && Math.abs((p.y ?? me.pos.y) - me.pos.y) < 3) return true;
    const near = this.foes().some((e) => e.squad === 'w' && e.pos.distanceTo(me.pos) < 32 && this.sees(e)); if (near && stand < 12) { stand += dt; return false; } if (!near) stand = 0;
    if (!this.walk(p, dt)) { if (++bad === 30) { this.say('no path', { to: [Math.round(p.x), Math.round(p.z)] }); } if (bad > 90) return true; } return false; }); },
  at(p, r = 1.5) { return hyp(p.x - PL.ent.pos.x, p.z - PL.ent.pos.z) <= r; },
  key(code, up) { document.body.dispatchEvent(new KeyboardEvent(up ? 'keyup' : 'keydown', { code, bubbles: true })); },
  /* loot what lies within r: guns, armour, gear first. Opens the panel as a player does (cargo counts opened crates) */
  loot(r = 14, max = 8, want = /weapon|armor|loot|med|pack|gear|attachment/) {
    const got = []; for (const c of (efcCall('world:list') || []).filter((c) => c.items && c.items.length && hyp(c.x - PL.ent.pos.x, c.z - PL.ent.pos.z) < r).sort((a, b) => hyp(a.x - PL.ent.pos.x, a.z - PL.ent.pos.z) - hyp(b.x - PL.ent.pos.x, b.z - PL.ent.pos.z)).slice(0, max)) {
      if (!this.live()) break; this.goTo({ x: c.x, y: c.y, z: c.z }, 1.7, 25); if (!this.at(c, 2.6)) continue;
      efcEmit('ui:panel', true, 'loot', c.id); this.step(1);
      for (let i = c.items.length - 1; i >= 0; i--) { const it = c.items[i], d = it && efcItemDef(it.id); if (!d || !want.test(d.kind) || d.kind === 'ammo') continue; const n0 = (efcCall('inv:all', EFC.inv) || []).length; efcCall('world:take', c.id, i); this.step(0.1); if ((efcCall('inv:all', EFC.inv) || []).length > n0) got.push(it.id); }
      efcEmit('ui:panel', false, 'loot', c.id);
    }
    this.say('looted', { got }); return got;
  },
  /* nothing within 9 m of the muzzle that a rocket would burst on: a rock, a wall, a soldier who has come close (he waits, and shoots that one) */
  muzzleFree(at) {
    const o = entEye(PL.ent, new V3()), d = at.clone().sub(o).normalize(); if (!lineClear(o, o.clone().addScaledVector(d, 9))) return false;
    return !entities.some((e) => { if (e === PL.ent || !e.alive || e.off) return false; const c = entChest(e, new V3()).sub(o), t = c.dot(d); return t > 0 && t < 10 && c.addScaledVector(d, -t).length() < 0.9; });
  },
  /* rockets from here, if the vehicle's side can be seen from here: what a player on the slope does first */
  rocketFrom(V, n = 3) { const me = PL.ent, at = () => new V3(V.x, V.y + 1.3, V.z); if (!V || !V.alive || at().distanceTo(me.pos) > 70) return;
    for (let i = 0; i < n && V.alive && this.live() && efcVehSees(V, entChest(me, new V3())); i++) { if (!this.muzzleFree(at())) { this.step(1.5); continue; } const o = entEye(me, new V3()); me.lastShotT = MATCH.time; fireRay(me, o, at().sub(o).normalize(), WEAPONS.rpg, o.clone()); this.step(3.5); } this.say('rocketed from cover', { kind: V.K.name, alive: V.alive }); },
  rocket(V) { const me = PL.ent; if (!V || !V.alive) return; const side = [[0, 9], [0, -9], [0, 14], [0, -14]].map(([a, b]) => new V3(V.x + a, gy0(V.x + a, V.z + b), V.z + b)).find((p) => navNode(p.x, p.y, p.z) >= 0) || new V3(V.x, 0, V.z + 9);
    // on the way he fires as soon as he sees it from within 50 m: nobody with a launcher walks up to a turret first
    const clear = () => hyp(V.x - me.pos.x, V.z - me.pos.z) < 50 && efcVehSees(V, entChest(me, new V3())) && this.muzzleFree(new V3(V.x, V.y + 1.3, V.z));
    for (let i = 0; i < 6 && V.alive && this.live(); i++) { this.step(60, (dt) => { if (clear() || this.at(side, 3)) return true; this.walk(side, dt); return false; }); const o = entEye(me, new V3()), d = new V3(V.x, V.y + 1.3, V.z).sub(o).normalize(); me.lastShotT = MATCH.time; fireRay(me, o, d, WEAPONS.rpg, o.clone()); this.step(2.5); } this.say('rocketed', { kind: V.K && V.K.name, alive: V.alive }); },
  /* the nearest ground from which a crate can be reached (2.3 m) */
  beside(C) {
    let best = { x: C.x + 1, z: C.z + 1 }, bd = 1e9; const me = PL.ent.pos;
    for (let a = 0; a < 16; a++) for (const r of [1.3, 1.7]) {
      const id = navNode(C.x + Math.cos(a * TAU / 16) * r, C.y, C.z + Math.sin(a * TAU / 16) * r); if (id < 0 || hyp(NAV.nx[id] - C.x, NAV.nz[id] - C.z) > 1.75 || Math.abs(NAV.ny[id] - C.y) > 1.2) continue;
      const d = hyp(NAV.nx[id] - me.x, NAV.nz[id] - me.z); if (d < bd && findPath(me, new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]))) { bd = d; best = { x: NAV.nx[id], y: NAV.ny[id], z: NAV.nz[id] }; }
    }
    return best;
  },
  takeRpg(list) { const C = list && list.find((c) => !c.used); if (!C) return false; this.goTo(this.beside(C), 0.5, 90); this.step(0.3); this.key('KeyF'); this.step(0.1); this.key('KeyF', 1); this.step(1); this.key('KeyF'); this.step(0.1); this.key('KeyF', 1); this.step(1.5); this.say('rpg', { have: !!EFC_RPG.slot }); return !!EFC_RPG.slot; },
  cutRadio() { const S = EFC_CUT.set; if (!S || EFC_CUT.down) return false; let best = null; for (let a = 0; a < 16 && !best; a++) { const x = S.x + Math.cos(a * TAU / 16) * 1.25, z = S.z + Math.sin(a * TAU / 16) * 1.25, id = navNode(x, S.y, z); if (id >= 0 && Math.abs(NAV.ny[id] - S.y) < 0.7 && hyp(NAV.nx[id] - x, NAV.nz[id] - z) < 0.8 && lineClear(new V3(NAV.nx[id], NAV.ny[id] + 1.4, NAV.nz[id]), new V3(S.x, S.y + EFC_CUT.h + 0.08, S.z)) && findPath(PL.ent.pos, new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]))) best = new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]); }
    if (!best) { this.say('radio unreachable'); return false; } this.goTo(best, 0.6, 200);
    for (let i = 0; i < 20 && this.foes().some((e) => e.squad === 'w' && e.pos.distanceTo(PL.ent.pos) < 25 && this.sees(e)); i++) this.step(1);
    const face = () => { const me = PL.ent; PL.yaw = me.yaw = Math.atan2(-(S.x - me.pos.x), -(S.z - me.pos.z)); PL.pitch = -0.2; camera.rotation.set(-0.2, PL.yaw, 0, 'YXZ'); camera.updateMatrixWorld(true); };
    this.step(0.3, face); this.key('KeyF'); this.step(3.5, face); this.key('KeyF', 1); this.say('radio by hand', { down: EFC_CUT.down }); return EFC_CUT.down; },
  /* the objective, whatever kind it is */
  objective() {
    const O = efcCall('loya:objective');
    if (EFC_DEF.on) return this.defend();
    if (efcConvoyMap() && EFC_AMB.on) return this.convoy();
    if (!O || O.rule !== 'post') { this.loot(60, 8); return; }
    if (efcCall('prepared:state')) this.ambush();
    const P = EFC_OBJ.post; this.goTo({ x: P.x, y: P.y, z: P.z }, Math.max(2, P.r * 0.6), 300);
    this.step(200, (dt) => { if (EFC_OBJ.done) return true; const f = EFC_OBJ.foes.find((b) => b.alive && !b.off && !efcCall('break:out', b) && b.pos.distanceTo(PL.ent.pos) > 6 && !this.sees(b) && hyp(b.pos.x - P.x, b.pos.z - P.z) < 45), g = f ? f.pos : P; if (!this.at(g, 2)) this.walk({ x: g.x, y: g.y, z: g.z }, dt); return false; });
  },
  /* dug in with your fighters: low and quiet behind the bags until it is sprung, then fire from there while anybody is near */
  ambush() {
    const shoot = this.shoot, sprung = () => efcCall('prepared:state')?.phase === 'sprung' || !!efcCall('patrol:state')?.met;
    this.shoot = function () { if (sprung()) shoot.call(this); };
    this.step(150, () => { PL.ent.crouch = true; return sprung(); });
    this.step(60, () => { PL.ent.crouch = true; return !this.foes().some((e) => e.pos.distanceTo(PL.ent.pos) < 45); });
    this.shoot = shoot; this.say('ambush over', { sprung: sprung() });
  },
  convoy() {
    this.takeRpg(EFC_AMB.crates); const p0 = { x: PL.ent.pos.x, z: PL.ent.pos.z };
    if (efcCall('prepared:state')) this.goTo(p0, 1, 60); // back behind the sandbags
    this.step(130, () => EFC_AMB.sprung); this.step(1.5); for (const V of efcAmbTurrets().reverse()) this.rocketFrom(V, 2); this.step(2);
    for (let i = 0; i < 25 && this.foes().some((e) => e.squad === 'w' && e.pos.distanceTo(PL.ent.pos) < 45 && this.sees(e)); i++) this.step(1);
    for (const V of efcAmbTurrets()) this.rocket(V);
    for (const c of EFC_CARGO.crates) { const w = efcCargoWorld(c); if (w) { this.goTo(w, 1.8, 60); this.loot(3, 1); } }
  },
  defend() {
    const S = EFC_DEF; if (S.crate) this.takeRpg([S.crate]); this.goTo(S.at0, 3, 60);
    this.step(420, (dt) => { if (S.phase === 'held' || S.phase === 'fallen') return true; if (S.car && S.car.alive && S.car.root.visible && Math.abs(S.car.v) < 0.2 && !this.shotCar && MATCH.time - S.t0 > S.at[2] + 12) { this.shotCar = true; return true; } if (!this.at(S.at0, 3)) this.walk(S.at0, dt); return false; });
    if (S.phase === 'fight') { this.rocket(S.car); this.goTo(S.at0, 3, 60); this.step(300, () => S.phase !== 'fight'); }
  },
  out() {
    if (!this.live()) return; const on = () => efcRaidExtracts();
    let xs = on(); if (!xs.length) { this.say('no way out'); return; } this.path = null;
    const reach = xs.map((x) => ({ x, p: findPath(PL.ent.pos, new V3(x.x, gy0(x.x, x.z), x.z)) })).filter((q) => q.p).map((q) => ({ ...q, t: Math.max(q.x.openAt - efcRaidTime(), q.p.reduce((n, v, i) => n + (i ? v.distanceTo(q.p[i - 1]) : 0), 0) / 4.6) })).sort((a, b) => a.t - b.t); if (reach.length < xs.length) this.say('exits without a path', { ids: xs.filter((x) => !reach.some((q) => q.x.id === x.id)).map((x) => x.id) });
    const x = (reach[0] || { x: xs[0] }).x; if (!x.open) { const wait = Math.max(0, x.openAt - efcRaidTime()); this.say('waits for the exit', { s: Math.round(wait) }); }
    const go = { x: x.x, z: x.z }; this.step(700, (dt) => { if (!this.at(go, x.r * 0.6)) this.walk(go, dt); return false; });
    if (this.live()) this.say('never got out', { exit: x.id, at: PL.ent.pos.toArray().map((v) => +v.toFixed(1)), hold: EFC_RAID.hold });
  },
  report() {
    const me = PL.ent, m = this.ms.slice().sort((a, b) => a - b), q = (p) => +(m[Math.floor(m.length * p)] || 0).toFixed(1);
    return { map: MAPL.id, secs: Math.round(MATCH.time), state: EFC_RAID.state, objective: efcCall('loya:objective'), defence: EFC_DEF.on ? EFC_DEF.phase : null, allies: EFC_ALLY.on.map((b) => [b.name, b.efcAlly.gun, b.alive, b.kills]), hits: this.hits, dmg: Math.round(this.dmg), downs: this.downs, esc: efcCall('esc:level'), radio: EFC_CUT.down, prepared: efcCall('prepared:state') || null, tickMs: { mean: +(m.reduce((a, b) => a + b, 0) / Math.max(1, m.length)).toFixed(2), p50: q(0.5), p95: q(0.95), p99: q(0.99), max: q(1 - 1e-9) }, bots: entities.filter((e) => !e.off && e.alive).length };
  },
};
