/* A stand-in player who plays like a person (U40): on top of play-bot.js, injected after it; `BOT.person('average')` switches it on. He uses the game's own controls
   (looks round, walks, sprints, crouches, aims, pulls the trigger, reloads, throws, bandages), so his gun kicks, runs dry and is heard, and he hurts nobody he can't hit.
   What he knows is what a player knows: he sees only what is in front of him, not through smoke, slower far off and in the dark; he hears shots roughly; a hit tells him
   the direction; his allies call out what they see. What he does with it: he picks the quiet way in, fights from cover (up, a burst, down), throws what he carries, moves
   to another side when a spot brings nothing, falls back and bandages when hurt, runs from grenades, and gives his allies orders. SKILL is the whole difference between
   the three levels. Tests: tools/dev/loya/test-play-person.mjs. Used by play-odds.mjs (PLAYER=person) */
BOT.SKILL = {
  /* react: s to notice somebody in plain view; err: rad off at the first shot, settle: s until it is a fifth of that, hold: rad it keeps wandering; mouse: how fast the hand follows; peek: s he stays up; hide: s he stays down;
     hurtOut: health lost in one look over the edge that sends him down; fallback: health at which he leaves the fight; patience: s of quiet before he goes on; plan: compares ways in; orders: uses his allies; nade: chance to think of it, each time he could */
  novice: { react: 0.85, err: 0.075, settle: 0.9, hold: 0.011, mouse: 7, peek: [1.6, 3.2], hide: [0.6, 1.2], hurtOut: 35, fallback: 30, patience: 2.5, near: 8, plan: 0, orders: 0, nade: 0.25, cover: 8 },
  average: { react: 0.5, err: 0.045, settle: 0.55, hold: 0.006, mouse: 11, peek: [0.9, 1.7], hide: [0.8, 1.6], hurtOut: 20, fallback: 50, patience: 5, near: 16, plan: 8, orders: 1, nade: 0.6, cover: 12 },
  good: { react: 0.3, err: 0.028, settle: 0.35, hold: 0.0035, mouse: 16, peek: [0.8, 1.4], hide: [0.7, 1.5], hurtOut: 12, fallback: 60, patience: 7, near: 20, plan: 16, orders: 1, nade: 0.9, cover: 15 },
};
BOT.person = function (level) {
  const B = this, S = (B.S = B.SKILL[level]); if (!S) throw new Error('no such skill: ' + level);
  const old = { report: B.report }, V = (x, y, z) => new V3(x, y, z), R = (a) => a[0] + Math.random() * (a[1] - a[0]);
  B.level = level; B.careful = false; B.K = new Map(); B.F = null; B.aimE = { x: 0, y: 0, tx: 0, ty: 0, t: 0 };
  B.did = { cover: 0, peeks: 0, nades: 0, smoke: 0, flank: 0, retreat: 0, heals: 0, orders: 0, reloads: 0, fled: 0, planned: 0, stuck: 0, rockets: 0 };
  B.C = { wx: 0, wz: 0, pace: 0, crouch: false, ads: false, trig: false, look: null, pitch: 0 }; // what the hands and feet do this step

  /* ---------- What he knows ---------- */
  const now = () => MATCH.time, me = () => PL.ent, flat = (a, b) => hyp(a.x - b.x, a.z - b.z), yawTo = (p) => Math.atan2(-(p.x - me().pos.x), -(p.z - me().pos.z));
  const P3 = V, carBody = (c) => P3(c.x, c.y + 1.3, c.z);
  const eyeOf = (k) => V(k.x, k.y + 1.5, k.z);
  const learn = (e, p, how, spread) => { const k = B.K.get(e) || { e, n: 0, vis: false, seenT: -99, first: now() }, a = Math.random() * TAU, r = (spread || 0) * Math.random(); if (how !== 'seen' && k.vis) return k; if (how !== 'seen' && now() - k.seenT < 3) return k; Object.assign(k, { x: p.x + Math.cos(a) * r, y: p.y, z: p.z + Math.sin(a) * r, t: now(), how }); if (how === 'seen') k.seenT = now(); B.K.set(e, k); return k; };
  B.sense = function (dt) {
    const o = entEye(me(), V()), dark = efcCall('raid:night') ? 1.5 : 1, fog = scene.fog ? scene.fog.density || 0 : 0; this.tickN = (this.tickN || 0) + 1; let i = 0;
    for (const e of this.foes()) {
      let k = this.K.get(e); if (!(k && k.vis) && (this.tickN + i++) % 3) continue; const st = k && k.vis ? dt : dt * 3;
      const d = e.pos.distanceTo(me().pos), ang = Math.abs(angDiff(PL.yaw, yawTo(e.pos))); let free = false;
      if (d < 130 && (ang < 0.8 || d < 2.5) && Math.exp(-((fog * d) ** 2)) > 0.25) for (const p of [entHead(e, V()), entChest(e, V())]) if (lineClear(o, p) && !smokeBlocks(o, p)) { free = true; break; }
      if (!free) { if (k) { k.vis = false; k.n = Math.max(0, k.n - st * 0.7); } continue; }
      if (!k) { k = { e, n: 0, vis: false, seenT: -99, t: -99, how: 'none', first: now(), x: e.pos.x, y: e.pos.y, z: e.pos.z }; this.K.set(e, k); }
      const moving = hyp(e.vel.x, e.vel.z) > 1, need = S.react * (0.55 + d / 45) * dark * (now() - (e.lastShotT ?? -99) < 1 ? 0.45 : moving ? 0.8 : 1.15) * (ang > 0.4 ? 1.5 : 1) * (now() - k.seenT < 6 ? 0.35 : 1);
      if (!k.vis && (k.n += st / Math.max(0.08, need)) >= 1) { k.vis = true; k.n = 1; this.aimE.t = -1; }
      if (k.vis) learn(e, e.pos, 'seen');
    }
    for (const s of soundEvents) { if (!(s.t > (this.heardT ?? -1)) || !s.who || s.who.squad !== 'w' || !s.who.alive) continue; const d = s.pos.distanceTo(me().pos); if (d < (s.loud ? 90 : 50)) learn(s.who, s.pos, 'heard', d * 0.12); }
    this.heardT = soundEvents.length ? soundEvents[soundEvents.length - 1].t : this.heardT ?? -1;
    if (now() > (this.callT || 0)) { this.callT = now() + 0.6; for (const a of EFC_ALLY.on) if (a.alive && a.visible && a.target && a.target.alive && a.pos.distanceTo(me().pos) < 40 && a.target.squad === 'w') learn(a.target, a.target.pos, 'called', 3); }
    for (const [e, k] of this.K) if (!e.alive || e.off || (k.t < -50 ? k.n <= 0 : now() - k.t > 40)) this.K.delete(e);
  };
  /* those he has to reckon with now, the ones he sees first, then the nearest */
  B.threats = function (secs = 9) { return [...this.K.values()].filter((k) => k.vis || (k.t > -50 && now() - k.t < (k.how === 'seen' ? secs : secs * 0.6))).sort((a, b) => b.vis - a.vis || flat(a, me().pos) - flat(b, me().pos)); };

  /* ---------- Hands and feet: this step's wishes into the game's own controls ---------- */
  B.act = function (dt) {
    const C = this.C, e = me(), A = e.arms, w = armsW(e);
    if (C.look !== null && C.look !== undefined) { const k = 1 - Math.exp(-dt * S.mouse), dy = angDiff(PL.yaw, C.look), max = (5 + S.mouse * 0.5) * dt; PL.yaw += clamp(dy * k, -max, max); PL.pitch += clamp((C.pitch - PL.pitch) * k, -max, max); }
    const l = hyp(C.wx, C.wz), run = C.pace === 2 && l > 0.1 && !C.trig, fx = -Math.sin(PL.yaw), fz = -Math.cos(PL.yaw); let mz = 0, mx = 0;
    if (l > 0.01) { const x = C.wx / l, z = C.wz / l, amt = C.pace === 0.5 ? 0.5 : 1; mz = (x * fx + z * fz) * amt; mx = (x * -fz + z * fx) * amt; }
    PAD.mz = mz; PAD.mx = mx; PAD.sprint = run && mz > 0.6; KEYS.Space = !!C.jump; C.jump = false;
    if (!e.efcDowned) PL.crouchToggle = !!C.crouch && !PAD.sprint;
    PL.adsWant = !!C.ads && !PAD.sprint;
    const mode = efcFireMode(w), press = C.trig && w.mag > 0; if (press && mode !== 'auto' && PL.held) { PL.held = false; } else { if (press && !PL.held) PL.queued = true; PL.held = press; }
    if (A.shots !== this.shots0) { this.shots += A.shots > (this.shots0 || 0) ? A.shots - (this.shots0 || 0) : 0; this.shots0 = A.shots; }
    if (A.reload && !this.wasRe) this.did.reloads++; this.wasRe = !!A.reload;
  };
  /* the legs along a path (never the body moved by hand, but for the last way out of a corner) */
  B.walk = function (p, dt, pace) {
    const e = me(), C = this.C; if (!e.alive || e.efcDowned) return true;
    if (!this.goal || hyp(this.goal.x - p.x, this.goal.z - p.z) > 1.5 || !this.path || (this.k >= this.path.length && flat(e.pos, p) > 1)) { this.goal = { x: p.x, z: p.z }; this.path = findPath(e.pos, V(p.x, p.y ?? gy0(p.x, p.z), p.z)); this.k = 1; this.stuckT = 0; if (!this.path) return false; }
    while (this.k < this.path.length) { const q = this.path[this.k], d = flat(q, e.pos), last = this.k === this.path.length - 1; if (d < (last ? 0.35 : q.pin ? 0.25 : 0.6) && Math.abs(q.y - e.pos.y) < 1.1) this.k++; else break; }
    if (this.k >= this.path.length) { const d = flat(p, e.pos); if (d > 0.3 && d < 1.2) { C.wx = p.x - e.pos.x; C.wz = p.z - e.pos.z; C.pace = 0.5; } return true; }
    const q = this.path[this.k], dx = q.x - e.pos.x, dz = q.z - e.pos.z, d = hyp(dx, dz) || 1; C.wx = dx / d; C.wz = dz / d;
    const quiet = pace === undefined; C.pace = quiet ? this.gait(p) : pace; C.crouch = C.pace === 0.5 && quiet;
    if (C.look === null) { C.look = Math.atan2(-dx, -dz) + (C.pace === 2 ? 0 : Math.sin(now() * 1.1) * 0.55); C.pitch = 0; }
    if (q.jump && d < 1.6 && e.onGround) { C.jump = true; C.crouch = false; }
    const at = e.pos; if (!this.lp || flat(this.lp, at) > 0.35) { this.lp = { x: at.x, z: at.z }; this.stuckT = 0; } else if ((this.stuckT = (this.stuckT || 0) + dt) > 0.7) { // held by something: over it, then round it, at last past it
      C.crouch = false; if (this.stuckT < 1.6) C.jump = this.tickN % 8 === 0; else if (this.stuckT < 2.6) { const s = Math.floor(this.stuckT * 2) % 2 ? 1 : -1; const x = C.wx; C.wx = -C.wz * s; C.wz = x * s; } else if (this.stuckT < 3) this.path = null; else if (this.stuckT > 4) { e.pos.copy(q); this.k++; this.stuckT = 0; this.did.stuck++; } }
    return true;
  };
  /* how he goes when nobody shoots: runs far from the target, walks near it, creeps at the end if he is after them unseen */
  B.gait = function () { const P = EFC_OBJ.on && EFC_OBJ.post, d = P ? flat(P, me().pos) - P.r : 60, heard = this.threats(20).length; return this.leaving || EFC_OBJ.done || (d > 55 && !heard) ? 2 : 1; };

  /* ---------- The gun ---------- */
  B.shoot = function () {}; // the old one's instant shot: never
  B.aimAt = function (k, dt, fire = true) {
    const C = this.C, e = k.e, E = this.aimE, o = camera.position, seen = k.vis, w = armsW(me());
    let p; if (seen) { p = entChest(e, V()); if (!lineClear(o, p)) p = entHead(e, V()); } else p = V(k.x, k.y + 1.25, k.z);
    const d = Math.max(1, p.distanceTo(o)); if (E.t < 0 || E.k !== k) { const a = Math.random() * TAU; Object.assign(E, { k, t: 0, x: Math.cos(a), y: Math.sin(a) * 0.6 }); }
    if (seen) E.t += dt; const hurt = now() - PL.lastDmgT < 0.6 ? 1.8 : 1, off = (S.err * Math.exp((-1.6 * E.t) / S.settle) + S.hold * (hyp(e.vel.x, e.vel.z) > 2 ? 2 : 1)) * hurt, t = now() * 2.1;
    const ex = off * (E.x * 0.7 + Math.sin(t * 1.3) * 0.5), ey = off * (E.y * 0.7 + Math.sin(t * 1.9 + 2) * 0.4);
    C.look = Math.atan2(-(p.x - o.x), -(p.z - o.z)) + ex; C.pitch = Math.atan2(p.y - o.y, hyp(p.x - o.x, p.z - o.z)) + ey; C.ads = d > 5; C.trig = false;
    if (!fire || !seen || w.def.id === 'rpg' || this.mateInWay(p)) return;
    const miss = hyp(angDiff(PL.yaw, Math.atan2(-(p.x - o.x), -(p.z - o.z))), PL.pitch - Math.atan2(p.y - o.y, hyp(p.x - o.x, p.z - o.z))), body = 0.3 / d, auto = efcFireMode(w) === 'auto';
    if (C.ads && me().arms.adsW < 0.75 && d > 10) return;
    if (now() < (this.pauseT || 0)) return; if (this.burst === undefined || this.burst <= 0) this.burst = !auto ? 1 : d < 10 ? 8 : d < 25 ? 4 : d < 45 ? 3 : 2;
    if (this.shotsSeen === undefined) this.shotsSeen = me().arms.shots; const n = me().arms.shots - this.shotsSeen; this.shotsSeen = me().arms.shots; if (n > 0 && (this.burst -= n) <= 0) { this.pauseT = now() + (auto ? 0.16 + d * 0.006 : 0.12 + d * 0.005) * (level === 'novice' ? 0.7 : 1); return; }
    C.trig = miss < Math.max(body * (level === 'novice' ? 2.2 : 1.4), 0.008) || (d < 5 && miss < 0.2);
  };
  B.mateInWay = function (p) { const o = camera.position, d = p.clone().sub(o), L = d.length(); d.divideScalar(L); return EFC_ALLY.on.some((a) => { if (!a.alive || a.off) return false; const c = entChest(a, V()).sub(o), t = c.dot(d); return t > 0.3 && t < L && c.addScaledVector(d, -t).length() < 0.45; }); };
  /* reload when it is safe, the other gun when it is not; a gun that has no rounds left at all is put away */
  B.feed = function (safe) {
    const A = me().arms, w = armsW(me()), o = A.cur < 2 ? A.slots[1 - A.cur] : null, dry = w.mag <= 0; if (A.reload || A.switching > 0 || PL.nadeState || efcCall('med:state')) return !!A.reload;
    if (A.cur === efcRpgIndex()) { switchWeapon(A.slots[0].mag + A.slots[0].reserve > 0 ? 0 : 1); return true; } // the launcher is for vehicles
    if (dry && o && o.mag > 0 && (!safe || w.reserve <= 0)) { switchWeapon(1 - A.cur); return true; }
    if (safe && A.cur === 1 && A.slots[0].mag + A.slots[0].reserve > 0) { switchWeapon(0); return true; }
    if (w.reserve > 0 && (dry || (safe && w.mag < w.def.mag * 0.55))) { this.C.trig = false; startReload(); return true; } return false;
  };

  /* ---------- Cover ---------- */
  /* the places near by where he is out of sight low or a step aside, and can fight from. o: { r, shoot (default true), away: how much farther from them counts, not: a spot to leave, turn: rad he wants to come round */
  B.findCover = function (T, o = {}) {
    const p0 = me().pos, foes = T.slice(0, 6).map(eyeOf), main = T[0], r = o.r || S.cover, out = [], seen = new Set(); if (!main) return null; const own = entities.filter((a) => a.efcAlly && a.alive), exits = this.leaving ? [] : efcRaidExtracts();
    const base = Math.atan2(p0.x - main.x, p0.z - main.z), d0 = flat(main, p0), cars = this.turrets();
    for (let dz = -Math.ceil(r); dz <= r; dz += 1) for (let dx = -Math.ceil(r); dx <= r; dx += 1) {
      const d = hyp(dx, dz); if (d > r || (d > 8 && (dx + dz) & 1)) continue; const cx = Math.floor(p0.x + dx - NAV.x0), cz = Math.floor(p0.z + dz - NAV.z0); if (cx < 0 || cz < 0 || cx >= NAV.W || cz >= NAV.H) continue;
      for (const id of NAV.cells[cz * NAV.W + cx]) {
        if (seen.has(id) || NAV.comp[id] !== NAV.mainComp || Math.abs(NAV.ny[id] - p0.y) > 2.5) continue; seen.add(id); const x = NAV.nx[id], y = NAV.ny[id], z = NAV.nz[id], dm = flat(main, { x, z });
        if (dm < 6 || exits.some((q) => flat(q, { x, z }) < q.r + 0.5) || (o.not && flat(o.not, { x, z }) < 4) || own.some((a) => flat(a.pos, { x, z }) < 1.1)) continue;
        const low = V(x, y + 0.95, z), hid = foes.filter((f) => !lineClear(f, low)).length; if (hid < foes.length * (o.shoot === false ? 1 : 0.75) || lineClear(foes[0], low) || cars.some((V) => efcVehSees(V, low))) continue;
        let side = null, out1 = 0; if (o.shoot !== false) { const chest = V(main.x, main.y + 1.2, main.z), nx = -(main.z - z) / dm, nz = (main.x - x) / dm; for (const s of [0, 1, -1]) { const a = V(x + nx * s * 0.95, y + 1.55, z + nz * s * 0.95); if (s && !lineClear(low, V(a.x, y + 0.95, a.z))) continue; if (lineClear(a, chest)) { side = s; out1 = foes.slice(1).filter((f) => lineClear(f, a)).length + (cars.some((V) => efcVehSees(V, a)) ? 3 : 0); break; } } if (side === null) continue; }
        const stand = !lineClear(foes[0], V(x, y + 1.5, z)), turn = o.turn ? Math.abs(Math.abs(angDiff(base, Math.atan2(x - main.x, z - main.z))) - o.turn) : 0;
        out.push({ x, y, z, side, stand, s: d + (o.away ? (d0 - dm) * o.away : Math.max(0, S.near - dm) * 0.6) + (foes.length - hid) * 4 + out1 * 3 + (side ? 0.8 : 0) + turn * 9 + Math.random() });
      }
    }
    out.sort((a, b) => a.s - b.s);
    for (const c of out.slice(0, 5)) { const p = findPath(p0, V(c.x, c.y, c.z)); if (p && p.reduce((n, v, i) => n + (i ? v.distanceTo(p[i - 1]) : 0), 0) < r * 1.7 + 3) return c; }
    return null;
  };

  /* ---------- Grenades ---------- */
  /* the pitch that lands a throw at p (the game's own numbers), with nothing in the way; null when there is none */
  B.arc = function (p, dt = 0.08) {
    const o = camera.position, D = hyp(p.x - o.x, p.z - o.z); let best = null, bd = 1.6;
    for (let a = -0.35; a < 0.95; a += 0.05) { let x = 0.5 * Math.cos(a), y = o.y + 0.08 + 0.5 * Math.sin(a), vx = NADE.speed * Math.cos(a), vy = NADE.speed * Math.sin(a) + NADE.up, ok = true, q = V(o.x, o.y, o.z); for (let i = 0; i < 40 && y > p.y; i++) { x += vx * dt; vy -= NADE.g * dt; y += vy * dt; const n = V(o.x + ((p.x - o.x) / D) * x, y, o.z + ((p.z - o.z) / D) * x); if (y > p.y + 0.3 && x < D - 0.8 && !lineClear(q, n)) { ok = false; break; } q = n; } if (ok && Math.abs(x - D) < bd) { bd = Math.abs(x - D); best = a; } }
    return best;
  };
  /* throw what he holds at p; true while he is at it */
  B.throwAt = function (p) { const a = this.arc(p); if (a === null || PL.nades <= 0 || busy() || PL.knifeOut) return false; this.N = { p, a, t: now() }; this.did[PL.nadeType === 'smoke' ? 'smoke' : 'nades']++; this.say('throws', { what: PL.nadeType, m: Math.round(flat(p, me().pos)) }); return true; };
  B.throwing = function () { const N = this.N, C = this.C; if (!N) return false; if (now() - N.t > 2.5) { this.N = null; releaseNade(); return false; } C.look = yawTo(N.p); C.pitch = N.a; C.trig = C.ads = false; if (!N.go) { if (Math.abs(angDiff(PL.yaw, C.look)) < 0.05 && Math.abs(PL.pitch - N.a) < 0.05) { N.go = 1; cookNade(); if (!PL.nadeState) { this.N = null; return false; } releaseNade(); } } else if (!PL.nadeState) this.N = null; return true; };
  B.wantNade = function (T) {
    if (PL.nades <= 0 || now() < (this.nadeT || 0) || this.N) return false; this.nadeT = now() + 1.5; if (Math.random() > S.nade) return false; const smoke = PL.nadeType === 'smoke', mates = [me(), ...EFC_ALLY.on.filter((a) => a.alive)];
    if (smoke) return false; // kept for falling back and for the last stretch
    const k = T.filter((q) => now() - q.t < 7 && (q.how === 'seen' || now() - q.t < 2)).map((q) => ({ q, d: flat(q, me().pos), n: T.filter((o) => flat(o, q) < 5).length })).filter((c) => c.d > 10 && c.d < 27 && !mates.some((m) => flat(m.pos, c.q) < 9)).sort((a, b) => b.n - a.n)[0];
    return !!k && (k.n > 1 || !k.q.vis) && this.throwAt(V(k.q.x, k.q.y, k.q.z));
  };
  B.flee = function (dt) { // a grenade at his feet, a moment after he can have seen or heard it
    const e = me(), reach = this.fleeing ? 9.5 : 7.5; let n = null; for (const g of NADES) { if (g.type === 'smoke' || g.type === 'flash' || (g.owner === e && g.age < 0.6)) continue; if (g.p.distanceTo(e.pos) < reach && g.age > 0.25 + S.react * 0.7) { n = g; break; } }
    if (!n) { if (this.fleeing) { this.fleeing = null; this.path = null; } return false; }
    if (!this.fleeing) { this.did.fled++; let best = null; for (let a = 0; a < 16; a++) for (const r of [5, 8]) { const x = e.pos.x + Math.cos((a * TAU) / 16) * r, z = e.pos.z + Math.sin((a * TAU) / 16) * r, id = navNode(x, e.pos.y, z); if (id < 0) continue; const q = V(NAV.nx[id], NAV.ny[id], NAV.nz[id]), d = q.distanceTo(n.p); if (!navWalkable(e.pos, q)) continue; const s = Math.min(d, 9) + (lineClear(V(n.p.x, n.p.y + 0.4, n.p.z), V(q.x, q.y + 1, q.z)) ? 0 : 5) - this.threats(4).filter((k) => lineClear(eyeOf(k), V(q.x, q.y + 1.2, q.z))).length * 1.2; if (!best || s > best.s) best = { q, s }; } this.fleeing = best || { q: null }; this.path = null; }
    const q = this.fleeing.q; if (q && flat(q, e.pos) > 0.5) { this.C.look = yawTo(q); this.walk(q, dt, 2); } this.C.crouch = false; return true;
  };

  /* ---------- Vehicles ---------- */
  B.turrets = function () { return EFC_VEH.list.filter((V) => V.alive && V.K.gun && !V.hold && V.root.visible); };
  B.turretOn = function () { return this.turrets().some((V) => V.tgt === me() && V.lost < 0.4 && MATCH.time >= V.dazed); };
  /* a spot near by against that vehicle: out of its sight (see: false), or low behind something that he can fire over (see: true), its flank rather than its nose */
  B.carSpot = function (V0, see, r = 24) {
    const will = (c) => (c.stopAt === null || c.stopAt === undefined || Math.abs(c.v) < 0.5 || Math.abs(c.stopAt - c[c.axis]) > 80 ? c : { ...c, [c.axis]: c.stopAt }); // where it will stand once it has stopped
    const V = will(V0), p0 = me().pos, out = [], seen = new Set(), body = carBody(V), cars = this.turrets().map(will), men = this.threats(8).slice(0, 5).map(eyeOf);
    for (let dz = -r; dz <= r; dz += see ? 2 : 1.5) for (let dx = -r; dx <= r; dx += see ? 2 : 1.5) {
      const d = hyp(dx, dz); if (d > r) continue; const cx = Math.floor(p0.x + dx - NAV.x0), cz = Math.floor(p0.z + dz - NAV.z0); if (cx < 0 || cz < 0 || cx >= NAV.W || cz >= NAV.H) continue;
      for (const id of NAV.cells[cz * NAV.W + cx]) {
        if (seen.has(id) || NAV.comp[id] !== NAV.mainComp || Math.abs(NAV.ny[id] - p0.y) > 4) continue; seen.add(id); const x = NAV.nx[id], y = NAV.ny[id], z = NAV.nz[id], dv = flat(V, { x, z });
        if (dv < 9 || (this.W && this.W.bad && this.W.bad.some((b) => flat(b, { x, z }) < 2.5))) continue; const down = P3(x, y + 0.9, z), up = P3(x, y + 1.55, z), hid = !cars.some((c) => efcVehSees(c, down));
        if (!see) { if (hid) out.push({ x, y, z, s: d + men.filter((f) => lineClear(f, down)).length * 5 + (cars.some((c) => efcVehSees(c, up)) ? 4 : 0) }); continue; }
        if (dv > 60 || !efcVehThrough(V, () => lineClear(up, body) && lineClear(P3(x, y + 1.3, z), body))) continue; const nose = ((x - V.x) * V.ux + (z - V.z) * V.uz) / dv, dir = body.clone().sub(up).normalize(); if (!lineClear(up, up.clone().addScaledVector(dir, 8))) continue;
        out.push({ x, y, z, s: d + men.filter((f) => lineClear(f, up)).length * 2 + (hid ? 0 : 12) + Math.max(0, 32 - dv) * 0.7 + Math.max(0, dv - 48) * 0.5 + (nose > 0.7 ? 5 : 0) });
      }
    }
    out.sort((a, b) => a.s - b.s); for (const c of out.slice(0, 5)) { const p = findPath(me().pos, P3(c.x, c.y, c.z)); if (p && p.reduce((n, v, i) => n + (i ? v.distanceTo(p[i - 1]) : 0), 0) < r * 2 + 6) return c; } return null;
  };
  /* rockets at a turret: loads out of its sight, comes up beside something, aims, fires, gets down again. True while he is at it; without a rocket he keeps out of its way */
  B.tube = function (dt) {
    const e = me(), C = this.C, A = e.arms, i = efcRpgIndex(), slot = i >= 0 ? A.slots[i] : null, has = slot && slot.mag + slot.reserve > 0, cars = this.turrets(), near = this.threats(3).some((k) => k.vis && flat(k, e.pos) < 15);
    let V = has ? (this.hunt && cars.includes(this.hunt) ? this.hunt : cars.filter((c) => flat(c, e.pos) < 75).sort((a, b) => flat(a, e.pos) - flat(b, e.pos))[0]) : cars.find((c) => c.tgt === e && c.lost < 0.6) || (this.W && this.W.m === 'hide' && this.W.V.alive ? this.W.V : null);
    if (!V || near || this.leaving) { if (this.W) { this.W = null; this.path = null; } return false; }
    let W = this.W; if (!W || W.V !== V) { W = this.W = { V, m: !has ? 'hide' : slot.mag > 0 ? 'go' : 'load', t: now() }; this.path = null; this.took = 0; this.F = null; }
    if (W.m !== 'fire' && A.cur === i) PL.queued = PL.held = false; // a pull meant for the rifle would send the rocket to his own feet
    const to = (m) => { this.say('tube', { from: W.m, to: m, took: Math.round(this.took), mag: slot ? slot.mag : null, s: +(now() - W.t).toFixed(1) }); W.m = m; W.t = now(); W.spot = null; this.path = null; this.took = 0; }, find = (see) => { if (!W.spot && now() > (W.look || 0)) { W.look = now() + 1; W.spot = this.carSpot(V, see) || (see ? this.carSpot(V, see, 40) : null); this.path = null; } return W.spot; }, body = carBody(V);
    if (W.m === 'hide' || W.m === 'load') {
      const c = find(false), there = c && flat(c, e.pos) < 0.6; if (c && !there) { this.walk(c, dt, 2); return true; } C.crouch = true; C.look = yawTo(V);
      if (W.m === 'hide') { if (e.health < 60 && this.heal()) return true; if (now() - W.t > 7) { this.W = null; } return !!this.W; }
      if (e.health < 76 && this.heal()) return true; if (now() - (this.hitT ?? -99) < 1.2) { W.t = now(); return true; } if (A.cur !== i) { if (!(A.switching > 0) && !busy()) switchWeapon(i); return true; }
      if (slot.mag <= 0) { if (!A.reload && !(A.switching > 0)) startReload(); return true; } if (now() - W.t > 1.5) to('go'); return true;
    }
    if (W.m === 'go') { const c = find(true); if (A.cur !== i && !(A.switching > 0) && !busy()) switchWeapon(i); if (!c) { if (this.turretOn()) { to('load'); return true; } if (!this.walk({ x: V.x, y: V.y, z: V.z }, dt, 1)) { this.W = null; return false; } return true; } if (flat(c, e.pos) < 0.5) { W.m = 'fire'; W.t = now(); W.on = 0; return true; } this.walk(c, dt, flat(c, e.pos) > 6 ? 2 : 1); if (now() - W.t > 25) to('go'); else if (this.took > S.hurtOut) to('load'); return true; }
    // fire
    const why = () => (!efcVehThrough(V, () => lineClear(camera.position, carBody(V)) && lineClear(P3(camera.position.x, camera.position.y - 0.22, camera.position.z), carBody(V))) ? 'something in between' : !this.muzzleFree(carBody(V)) ? 'too close to the muzzle' : '');
    const o = camera.position, d = body.distanceTo(o), lead = d / 110 + 1 / S.mouse; body.x += V.ux * V.v * lead; body.z += V.uz * V.v * lead; const y = Math.atan2(-(body.x - o.x), -(body.z - o.z)), p = Math.atan2(body.y - o.y, hyp(body.x - o.x, body.z - o.z)), off = S.err * 0.7 * Math.exp((-1.6 * W.on) / S.settle) + S.hold; W.on += dt;
    if (this.tickN % 5 === 0) { const w = why(); W.free = !w; if (w) W.why = w; }
    C.look = y + off * Math.sin(now() * 2.3); C.pitch = p + off * 0.5 * Math.sin(now() * 1.7); C.ads = true;
    if (slot.mag <= 0) { this.did.rockets++; to('load'); return true; } if (this.took > S.hurtOut * 1.5 || now() - W.t > 5) { if (this.took <= S.hurtOut * 1.5) { (W.bad = W.bad || []).push({ x: e.pos.x, z: e.pos.z }); this.say('no shot', { why: W.why, m: Math.round(d), miss: +hyp(angDiff(PL.yaw, y), PL.pitch - p).toFixed(3), ads: +A.adsW.toFixed(2) }); } to('load'); return true; } // from here it does not work: another place next time
    if (A.cur === i && !(A.switching > 0) && A.adsW > 0.8 && W.on > S.react + 0.3 && hyp(angDiff(PL.yaw, y), PL.pitch - p) < Math.max(0.01, 0.9 / d) && W.free && this.muzzleFree(body)) C.trig = true; return true;
  };
  /* the launcher comes first: on the way to its crate only those who are near or shoot at him matter */
  const take0 = B.takeRpg; B.takeRpg = async function (list) { this.hurry = true; try { return await take0.call(this, list); } finally { this.hurry = false; } };
  const hunts = async function (V, secs) { this.hunt = V; const rockets = () => { const i = efcRpgIndex(); return i >= 0 ? me().arms.slots[i].mag + me().arms.slots[i].reserve : 0; }; this.until = () => !V || !V.alive || !rockets(); await this.step(secs); this.until = null; this.hunt = null; };
  B.rocketFrom = async function (V) { if (V && V.alive) await hunts.call(this, V, 25); };
  B.rocket = async function (V) { if (!V || !V.alive) return; await hunts.call(this, V, 40); const c = EFC_AMB.on && EFC_AMB.crates.find((q) => !q.used); if (V.alive && c && this.live()) { await this.takeRpg([c]); await hunts.call(this, V, 40); } this.say('rocketed', { kind: V.K.name, alive: V.alive }); };
  /* takes the launcher, then waits low in a place above the road from where the turrets can be fired at */
  B.convoy = async function () {
    await this.takeRpg(EFC_AMB.crates); const A = EFC_AMB, stop = efcAmbTurrets()[0]; let w = null;
    if (efcCall('prepared:state')) w = null; else if (stop) { const mid = { ...stop, K: stop.K, x: (A.slots.apc + A.slots.mrap) / 2, y: stop.y, z: stop.z, ux: stop.ux, uz: stop.uz, box: null }; w = this.carSpot(mid, true, 34); }
    if (w) await this.goTo(w, 0.6, 60); this.order('hold', me().pos); await this.step(160, () => { this.C.crouch = true; this.C.look = yawTo({ x: -30, z: 0 }); return A.sprung; });
    this.order('attack', { x: 0, z: 0 }); for (const V of efcAmbTurrets()) await this.rocket(V);
    for (let i = 0; i < 40 && !EFC_OBJ.done && this.threats(6).length; i++) await this.step(1);
    this.order('follow'); for (const c of EFC_CARGO.crates) { const g = efcCargoWorld(c); if (g) { await this.goTo(g, 1.8, 90); await this.loot(3, 1); } }
  };
  /* holds the square from the best cover on it, standing, or he sees nothing over it; he looks where their coming was called */
  B.defend = async function () {
    const D = EFC_DEF, at = D.at0; if (D.crate) await this.takeRpg([D.crate]); let best = null; const seen = new Set();
    for (let dz = -7; dz <= 7; dz++) for (let dx = -7; dx <= 7; dx++) { const id = navNode(at.x + dx, at.y, at.z + dz); if (id < 0 || seen.has(id) || NAV.comp[id] !== NAV.mainComp) continue; seen.add(id); const p = P3(NAV.nx[id], NAV.ny[id], NAV.nz[id]); if (flat(p, at) > 7) continue; let low = 0, high = 0; for (let a = 0; a < 16; a++) { const q = P3(p.x + Math.cos((a * TAU) / 16) * 14, p.y, p.z + Math.sin((a * TAU) / 16) * 14); if (!lineClear(P3(p.x, p.y + 0.9, p.z), P3(q.x, p.y + 1.4, q.z))) low++; if (lineClear(P3(p.x, p.y + 1.55, p.z), P3(q.x, p.y + 1.3, q.z))) high++; } const s = low * 1.5 + Math.min(high, 8) - flat(p, at) * 0.4; if (!best || s > best.s) best = { x: p.x, y: p.y, z: p.z, s }; }
    const w = best || at; await this.goTo(w, 0.6, 60); this.order('hold', at);
    await this.step(900, (dt) => { if (D.phase === 'held' || D.phase === 'fallen') return true; if (!this.at(w, 0.7)) this.walk(w, dt, 1); else { const k = D.waves.filter((q) => q.out).pop(), g = k && D.sides[k.sides[Math.floor(now() / 4) % k.sides.length]]; this.C.look = g && g.x !== undefined ? yawTo(g) + Math.sin(now() * 0.8) * 0.5 : yawTo(at) + Math.sin(now() * 0.35) * 3; this.C.ads = false; } return false; });
  };

  /* ---------- Orders ---------- */
  B.order = function (type, at) { if (!S.orders || !efcOrdAllies().length) return; const key = type + (at ? Math.round(at.x / 6) + ',' + Math.round(at.z / 6) : ''); if (this.ordKey === key || now() < (this.ordT || 0)) return; this.ordKey = key; this.ordT = now() + 3; this.did.orders++; const o = { type }; if (at) o.at = V(at.x, at.y ?? gy0(at.x, at.z), at.z); efcAllyOrder(o); };

  /* ---------- The fight ---------- */
  B.heal = function () { const h = me().health; if (h >= Math.min(76, efcHealthMax() - 24) || efcCall('med:state')) return !!efcCall('med:state'); const i = EFC.inv.bag.findIndex((it) => it && efcItemDef(it.id)?.kind === 'med'); if (i < 0 || busy() || PL.reload) return false; if (efcCall('med:use', i)) { this.did.heals++; this.healed++; return true; } return false; };
  /* true while the fight has his attention; the errand he is on waits */
  B.mind = function (dt) {
    const e = me(), C = this.C; Object.assign(C, { wx: 0, wz: 0, pace: 1, crouch: false, ads: false, trig: false, look: null, pitch: 0 }); if (!e.alive) return false;
    this.sense(dt); if (e.efcDowned) { this.F = null; this.N = null; this.awayT = 0; this.hp0 = undefined; return true; }
    if (this.hp0 !== undefined && e.health < this.hp0 - 0.5) { this.took = (this.took || 0) + this.hp0 - e.health; this.hitT = now(); } this.hp0 = e.health;
    if (this.flee(dt)) return true; if (this.throwing()) return true;
    if (this.tube(dt)) return true;
    const T = this.threats(this.F ? S.patience + 3 : S.patience), vis = T.filter((k) => k.vis), main = vis[0] || T[0]; if (!main) return this.calm();
    if ((this.leaving || this.hurry) && now() - (this.hitT ?? -99) > 4 && flat(main, e.pos) > (main.vis && main.e.target === e ? 45 : main.vis ? 26 : 12)) { this.F = null; if (e.health < 45 && !vis.length && this.heal()) { C.crouch = true; return true; } return false; } // the job is done, or something matters more: nobody stays to trade shots across a field, unless they are hitting him
    let F = this.F; if (!F) { F = this.F = { m: 'new', t: now(), n: 0, spot: null, kills: e.kills }; this.took = 0; this.path = null; }
    const d = flat(main, e.pos), low = e.health < S.fallback, meds = EFC.inv.bag.some((it) => it && efcItemDef(it.id)?.kind === 'med');
    if (!T.some((k) => k.vis || now() - k.t < S.patience)) { this.F = null; this.path = null; return this.calm(); }
    // too close to do anything clever: he shoots, stepping aside
    if (vis.length && d < 8) { F.m = 'close'; this.aimAt(main, dt); if (this.feed(false)) C.trig = false; const s = Math.sin(now() * 2.4 + 1) > 0 ? 1 : -1, y = yawTo(main); C.wx = Math.cos(y) * s; C.wz = -Math.sin(y) * s; C.pace = d < 4 ? 1 : 0.5; return true; }
    if (F.m === 'close') F.m = 'new';
    // hurt: away from them, out of everybody's sight, and bandage
    if (low && F.m !== 'away' && F.m !== 'mend' && now() > (this.awayT || 0) && (meds || vis.length > 1)) { this.awayT = now() + 12; const c = this.findCover(T, { r: 20, shoot: false, away: 0.5 }); if (c) { if (PL.nadeType === 'smoke' && PL.nades > 0 && vis.length) { const v = V(e.pos.x + ((main.x - e.pos.x) / d) * Math.min(7, d * 0.4), e.pos.y, e.pos.z + ((main.z - e.pos.z) / d) * Math.min(7, d * 0.4)); this.throwAt(v); } F.m = 'away'; F.spot = c; F.t = now(); this.path = null; this.did.retreat++; this.order('follow'); } }
    if (F.m === 'away') { const c = F.spot; if (this.at(c, 0.7) || now() - F.t > 8) { F.m = 'mend'; F.t = now(); } else { this.walk(c, dt, 2); return true; } }
    if (F.m === 'mend') { C.crouch = true; C.look = yawTo(main); C.ads = true; if (vis.length) { this.aimAt(main, dt); if (now() - F.t > 1) F.m = 'new'; return true; } if (this.heal()) { F.t = now(); return true; } if (this.feed(true)) { F.t = now(); return true; } if (now() - F.t > S.patience * 0.6) { F.m = 'new'; F.spot = null; } return true; }
    // a place to fight from
    if (F.m === 'new' || !F.spot) { if (now() > (F.look || 0)) { F.look = now() + 0.8; const c = this.findCover(T, F.turn ? { r: S.cover + 10, turn: F.turn, not: F.left } : { not: F.left }) || (F.turn ? this.findCover(T, { not: F.left }) : null); F.turn = 0; if (c) { F.spot = c; F.m = 'go'; F.t = now(); this.path = null; this.did.cover++; } else if (vis.length > 1 && now() > (this.awayT || 0)) { this.awayT = now() + 8; const a = this.findCover(T, { r: 18, shoot: false }); if (a) { F.spot = a; F.m = 'away'; F.t = now(); this.path = null; } } }
      if (F.m === 'new') { C.crouch = d > 14; this.aimAt(main, dt); if (this.feed(!vis.length)) C.trig = false; if (!vis.length && now() - F.t > 2.5) { F.t = now(); this.F = null; return this.calm(); } return true; } }
    const c = F.spot;
    if (F.m === 'go') { const far = flat(c, e.pos); if (far < 0.5 || now() - F.t > 7) { F.m = 'down'; F.t = now(); F.for = R(S.hide) * 0.6; F.n = 0; } else { if (far > 4 && !(vis.length === 1 && main.e.target !== e)) { this.walk(c, dt, 2); } else { this.walk(c, dt, 1); this.aimAt(main, dt); if (this.feed(false)) C.trig = false; } return true; } }
    // down: out of sight, then up again when he is ready
    const back = () => { const q = flat(c, e.pos); if (q > 0.25) { C.wx = c.x - e.pos.x; C.wz = c.z - e.pos.z; C.pace = q > 1.6 ? 1 : 0.5; if (q > 2.5) this.walk(c, dt, 1); } };
    if (F.m === 'down') {
      back(); C.crouch = !(c.side && c.stand); C.look = yawTo(main); C.pitch = 0; C.ads = true;
      if (vis.length && now() - F.t > 0.5) { this.aimAt(main, dt); if (this.took > S.hurtOut) { F.left = c; F.spot = null; F.m = 'new'; F.look = 0; this.took = 0; } } // they see him here too: it is no cover any more
      if (this.feed(true)) return true; if (this.took <= 0 && e.health < 55 && this.heal()) return true; if (efcCall('med:state')) return true; if (this.wantNade(T)) return true;
      if (now() - F.t > F.for) { if (F.n >= 4 && e.kills === F.kills && F.n % 4 === 0 && Math.random() < 0.7) { F.left = c; F.spot = null; F.m = 'new'; F.look = 0; F.turn = 0.7 + Math.random() * 0.8; F.n++; this.did.flank++; return true; } if (e.kills !== F.kills) { F.kills = e.kills; F.n = 0; } F.m = 'up'; F.t = now(); F.for = R(S.peek); F.n++; F.last = now(); this.took = 0; this.did.peeks++; }
      return true;
    }
    if (F.m === 'up') {
      if (c.side) { const s = c.side, nx = -(main.z - c.z), nz = main.x - c.x, L = hyp(nx, nz) || 1, q = { x: c.x + (nx / L) * s * 0.95, z: c.z + (nz / L) * s * 0.95 }; if (flat(q, e.pos) > 0.2) { C.wx = q.x - e.pos.x; C.wz = q.z - e.pos.z; C.pace = 0.5; } } else back();
      this.aimAt(main, dt); if (vis.length) F.last = now(); const dry = armsW(e).mag <= 0; if (dry && d < 12) this.feed(false);
      if (this.took > S.hurtOut || dry || this.turretOn() || e.arms.reload || (now() - F.t > F.for && (vis.length === 0 || main.e.target === e || F.n % 2)) || now() - F.last > 1.8) { F.m = 'down'; F.t = now(); F.for = R(S.hide) * (this.took > S.hurtOut ? 1.6 : 1); }
      return true;
    }
    return true;
  };
  /* nobody about: bandage, reload, then on with what he came for */
  B.calm = function () {
    const C = this.C; this.F = null; if (efcCall('med:state')) { C.crouch = true; return true; } if (now() - (this.hitT ?? -99) > 3 && this.heal()) { C.crouch = true; return true; }
    if (now() - (this.hitT ?? -99) < 1.5) C.crouch = true; this.feed(true); return false;
  };

  /* ---------- The way in ---------- */
  /* where he fights the post from: sees into it, has cover, and few of the other posts look at the way there. The novice walks straight up */
  B.planWay = function (P) {
    const from = me().pos, posts = (efcCall('warden:posts') || []).filter((q) => q.n > 0), all = posts.map((q) => V(q.x, (q.y ?? gy0(q.x, q.z)) + 1.7, q.z)), nodes = efcPostNodes(P).filter((_, i, a) => i % Math.max(1, Math.floor(a.length / 8)) === 0).slice(0, 8), out = [];
    const cost = (p) => { let n = 0, L = 0; for (let i = 1; i < p.length; i++) { const l = p[i].distanceTo(p[i - 1]); L += l; for (let s = 0; s < l; s += 4) { const q = p[i - 1].clone().lerp(p[i], s / l); q.y += 1.3; for (const o of all) { const d = o.distanceTo(q); if (d < 70 && lineClear(o, q)) n += d < 35 ? 4 : 2; } } } return [L, n]; };
    for (let a = 0; a < 24; a++) for (const r of [P.r + 8, P.r + 16, P.r + 26]) {
      const x = P.x + Math.cos((a * TAU) / 24) * r, z = P.z + Math.sin((a * TAU) / 24) * r, id = navNode(x, P.y, z); if (id < 0 || NAV.comp[id] !== NAV.mainComp || hyp(NAV.nx[id] - x, NAV.nz[id] - z) > 3) continue; const q = V(NAV.nx[id], NAV.ny[id], NAV.nz[id]), eye = V(q.x, q.y + 1.55, q.z);
      const sees = nodes.filter((n) => lineClear(eye, V(NAV.nx[n], NAV.ny[n] + 1.2, NAV.nz[n]))).length; if (!sees) continue; const hid = !lineClear(V(q.x, q.y + 0.9, q.z), V(P.x, P.y + 1.5, P.z)), others = all.filter((o) => hyp(o.x - P.x, o.z - P.z) > 3 && lineClear(o, eye) && o.distanceTo(eye) < 70).length;
      out.push({ q, s: -sees * 3 - (hid ? 9 : 0) + others * 6 + flat(from, q) * 0.12 + Math.random() * 3 });
    }
    out.sort((a, b) => a.s - b.s); let best = null; for (const c of out.slice(0, S.plan)) { const p = findPath(from, c.q); if (!p) continue; const [L, n] = cost(p), s = c.s + L * 0.12 + n * 0.8; if (!best || s < best.s) best = { ...c, s, L: Math.round(L), seen: n }; }
    if (best) { this.did.planned++; this.say('way in', { to: [Math.round(best.q.x), Math.round(best.q.z)], m: best.L, seen: best.seen }); } return best && best.q;
  };
  const post0 = B.objective;
  B.objective = async function () {
    const O = efcCall('loya:objective'); if (EFC_DEF.on || (efcConvoyMap() && EFC_AMB.on) || EFC_OBJ.rule === 'battle' || !O || O.rule !== 'post') return post0.call(this); if (efcCall('prepared:state')) await this.ambush();
    const P = EFC_OBJ.post, t0 = now(); this.order('follow');
    const w = S.plan ? this.planWay(P) : null; if (w) { await this.goTo(w, 1.5, 420); await this.watch(P, S.patience * 1.6); } else await this.goTo({ x: P.x, y: P.y, z: P.z }, P.r + 10, 420);
    // in: allies first, he follows from cover to cover, looks into every corner; the ground is theirs once it is quiet
    const N = efcPostNodes(P).map((id) => ({ x: NAV.nx[id], y: NAV.ny[id], z: NAV.nz[id], t: -99 })); let g = null, wait = 0;
    await this.step(Math.max(120, 600 - (now() - t0)), (dt) => {
      if (EFC_OBJ.done) return true; const e = me(), d = flat(P, e.pos), known = [...this.K.values()].filter((k) => now() - k.t < 25).sort((a, b) => flat(a, e.pos) - flat(b, e.pos))[0];
      for (const n of N) if (flat(n, e.pos) < 9 && Math.abs(angDiff(PL.yaw, yawTo(n))) < 0.8 && lineClear(entEye(e, V()), V(n.x, n.y + 1, n.z))) n.t = now();
      if (d < P.r + 32) this.order('attack', P); if (EFC_ALLY.on.some((a) => a.alive && !a.off) && S.orders && wait < 6 && d < P.r + 32) { wait += dt; this.C.crouch = true; this.C.ads = true; this.C.look = yawTo(P); return false; }
      if (!g || this.at(g, 1.2) || now() > g.till) { const left = EFC_OBJ.foes.filter((b) => b.alive && !b.off && !efcCall('break:out', b)); let to = null; if (known) to = { x: known.x, y: known.y, z: known.z }; else { const u = N.filter((n) => now() - n.t > 25).sort((a, b) => flat(a, e.pos) - flat(b, e.pos))[0]; if (u) to = u; else if (left.length) { const b = left[0].pos, a = Math.random() * TAU; to = { x: b.x + Math.cos(a) * 5, y: b.y, z: b.z + Math.sin(a) * 5 }; } else to = P; } g = { ...to, till: now() + 14 }; if (known) this.K.delete(known.e); }
      if (!this.walk(g, dt)) g = null; return false;
    });
    this.order('follow');
  };
  /* looks a place over from where he is, as long as nothing happens */
  B.watch = function (P, secs) { const base = yawTo(P); return this.step(secs, () => { const C = this.C; C.crouch = this.S.plan > 8 ? !lineClear(eyeOf(P), V(me().pos.x, me().pos.y + 1.1, me().pos.z)) : false; C.ads = true; C.look = base + Math.sin(now() * 0.9) * 0.35; C.pitch = 0; return EFC_OBJ.done; }); };
  /* standing on a way out with the work not done: off it, before the raid takes him home */
  B.offExit = function () { if (this.leaving || EFC_DEF.on) return false; const p = me().pos, q = efcRaidExtracts().find((x) => x.open && flat(x, p) < x.r + 0.3); if (!q) { this.exitT = now(); return false; } if (now() - (this.exitT ?? 0) < 2) return false; const P = EFC_OBJ.post || { x: 0, z: 0 }; this.F = null; this.path = null; this.offT = now() + 1.6; this.offP = { x: P.x, y: P.y, z: P.z }; this.exitT = now() + 1.6; return true; };
  B.goTo = function (p, r = 1.5, max = 240) { let bad = 0; return this.step(max, (dt) => { if (flat(p, me().pos) <= r && Math.abs((p.y ?? me().pos.y) - me().pos.y) < 3) return true; if (!this.walk(p, dt)) { if (++bad === 30) this.say('no path', { to: [Math.round(p.x), Math.round(p.z)] }); if (bad > 90) return true; } return false; }); };

  /* ---------- One step ---------- */
  B.step = async function (s, each) {
    const dt = 1 / 30; let calm = 0;
    for (let i = 0; calm < s * 30 && i < s * 30 + 9000 && this.live(); i++) {
      if (this.until && this.until()) return true;
      if (now() < (this.offT || 0) && me().alive && !me().efcDowned) { this.C.look = null; this.walk(this.offP, dt, 2); this.act(dt); matchTick(dt, false); continue; } this.offExit();
      const fights = this.mind(dt); if (!fights) { calm++; if (each && each(dt) === true) { this.act(dt); return true; } } this.act(dt);
      const t = performance.now(); matchTick(dt, false); this.ms.push(performance.now() - t);
      if (typeof EFC_CORE2 !== 'undefined' && EFC_CORE2.live) { this.core2 = true; await this.inStep(); } else if (this.core2 && !this.alone && this.live()) { this.alone = EFC_C2P.fail || 'gone'; this.say('second core gone', { why: this.alone }); }
      if (PL.ent.efcDowned && !this.wasDown) { this.downs++; this.say('player down'); } this.wasDown = PL.ent.efcDowned;
    }
    return false;
  };
  efcOn('damage', (d, v, a) => { if (v === PL.ent && a && a !== v && a.squad === 'w' && a.alive && a.pos) { const k = learn(a, a.pos, 'hit', a.pos.distanceTo(v.pos) * 0.12); if (k.how === 'hit') k.n = Math.max(k.n, 0.6); } });
  const out0 = B.out; B.out = async function () { this.leaving = true; this.F = null; this.order('follow'); return out0.call(this); };
  B.report = function () { return { ...old.report.call(this), did: this.did, shots: this.shots, level }; };
  return this;
};
