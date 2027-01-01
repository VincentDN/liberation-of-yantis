/* W93 (LoYa, 22 Dec 2026): two more soldiers to look out for, ported from Partisan (ROLES.grenadier and ROLES.mg, convoy/weapons.js; the lob
   and the blind fire, convoy/ai.js). Until now a few men threw more hand grenades or carried an RPK (99b), and nobody could tell them apart.
   - The grenadier: a launcher under his rifle. An enemy he has lost from sight, 12 to 55 m away: a shout, the aim, and a round over the cover at
     where he last saw him, three or four rounds a life. The round, its arc and the tube are the allied grenadier's (98p).
   - The machine gunner: a Super Heavy AKMS (the RPK Custom until 1 Jan 2027). He holds his place (no push, no flank, no bounding: 40i), fires long bursts, and when his enemy ducks he
     keeps firing at that spot. His near misses shake the player harder (Partisan's 0.34 against a rifle's 0.22).
   How many: in the campaign they are the specialists the occupier's response already sends (efcRespRole, 99b; two of each at most): nobody on
   routine patrols, grenadiers in an active search, a machine gunner too from containment on. From five men on there is always a grenadier, at
   suppression too (99b's own row has none there). A Quick raid: one of the two, both from EFC_HVY.two men. Never where there is no Runner either (efcRunRaid, 43: the first
   raid, defences, prepared ambushes, the convoy, the intro). They are never the Runner, the operator, a Shield Warden or a Marksman; elites last.
   One who comes back (respawn) is an ordinary rifleman. AI presets (efcAiBase): time between two bursts or rounds, and how wide the round falls.
   State: b.efcGunner, b.efcLauncher { rounds, next }, b.efcHose, b.efcLob. Looks: 'gunner' and 'launcher' (93i). Host (or solo). */
const EFC_HVY = {
  min: 5, two: 8, gun: 'gunner', rifle: 'grenadier', // names in EFC_ARMS (40j): the Super Heavy AKMS, a Railed AKMS
  hose: 3.2, gap: [7, 5, 3.5, 2.5], fresh: 9, near: 9, range: 65, on: 0.62, cycle: 0.95, spread: 0.022, burst: [8, 14], shake: 0.55, // s, s, s, m, m, s of fire in each cycle, s, rad, rounds, share more
  rounds: 4, lobGap: [14, 10, 8, 6], lobAge: [1.2, 9], lobMin: 12, lobRange: 55, raise: 0.7, wide: [3.2, 2.2, 1.5, 0.8], // s (Partisan: 6), s since he was seen, m, m, s, m
  off: false, next: 0, log: null,
};
function efcHvyLog(k, o) { if (EFC_HVY.log) EFC_HVY.log.push(Object.assign({ k, t: +MATCH.time.toFixed(2) }, o)); }
function efcHvyBy(list) { return list[clamp(efcAiBase(), 0, list.length - 1)]; }

/* ---------- Who ---------- */
/* [grenadiers, machine gunners] for n men */
function efcHvyWant(n) {
  if (EFC_HVY.off || MATCH.online || !efcRunRaid()) return [0, 0];
  const t = efcRespTier(), w = [0, 0]; if (t !== null) { // 99b's own specialists are these two
    for (let i = 0; i < n; i++) { const r = efcRespRole(i, t); if (r === 'grenadier') w[0]++; else if (r === 'rpk') w[1]++; }
    return [Math.min(2, t && n >= EFC_HVY.min ? Math.max(1, w[0]) : w[0]), Math.min(2, w[1])];
  }
  if (n < EFC_HVY.min) return w;
  if (n >= EFC_HVY.two) return [1, 1];
  const g = Math.random() < 0.5 ? 1 : 0; return [g, 1 - g];
}
/* The loading screen builds the guns of the map's draw: both of theirs are in it */
const efcHvyArm0 = botArmForMap;
// eslint-disable-next-line no-func-assign
botArmForMap = function () {
  efcHvyArm0(); for (const b of entities) if (b.efcHvyWas) b.efcHvyWas.gun = b.weapon.key; // what he goes back to is this raid's gun, not the last one's
  if (EFC_HVY.off || !efcRunRaid()) return; const t = efcRespTier();
  const L = efcWardenBots(), give = (b, key) => { const def = efcArmDef(key); if (b && def && b.weapon !== def) { b.weapon = def; b.mag = def.mag; setSoldierGun(b.model, def.key); } };
  if (t === 0 || (t === null && L.length < EFC_HVY.min)) return;
  if (t === null) give(L[1], EFC_HVY.gun); give(L[2], EFC_HVY.rifle); // (in the campaign 99b hands out the gunner's)
};
function efcHvyGun(b, key) {
  const def = efcArmDef(key); if (b.weapon === def) return;
  b.weapon = def; b.mag = def.mag; b.arms = makeArms([def], 60); b.lastShots = 0; b.burstLeft = 0; setSoldierGun(b.model, def.key);
}
function efcHvyPick() {
  const posts = efcCall('warden:posts') || [], men = entities.filter((b) => b.alive && !b.off && efcBrkMan(b) && b.efcPost >= 0), [ng, nm] = efcHvyWant(men.length);
  const free = men.filter((b) => !b.efcRunner && !b.efcRto && !b.efcShwMade && !b.efcRecovery && b.skin !== 'sniper'), had = new Set();
  const make = (n, mark, rank, skin, name) => {
    for (const b of free.slice().sort((p, q) => rank(p) - rank(q) || p.id - q.id)) {
      if (n <= 0) return; if (b.efcHvyWas) continue; n--; had.add(b.efcPost);
      b.efcHvyWas = { skin: b.skin, name: b.name, gun: b.weapon === efcArmDef(EFC_HVY.gun) ? EFC_HVY.rifle : b.weapon.key }; b.name = b.name.replace(/^Warden /, name + ' '); mark(b); efcRtoDress(b, skin);
    }
  };
  const alone = (b) => (had.has(b.efcPost) ? 4 : 0) + (posts[b.efcPost].members.length > 1 ? 0 : 2) + (b.efcElite ? 1.5 : 0);
  make(nm, (b) => { b.efcGunner = true; efcHvyGun(b, EFC_HVY.gun); }, (b) => alone(b) + (efcMgGun(b.weapon) ? 0 : 5), 'gunner', 'Gunner');
  make(ng, (b) => {
    b.efcLauncher = { rounds: EFC_HVY.rounds, next: 0 }; b.nades = 0; b.efcGrenadier = false;
    if (b.weapon.cat !== 'ar') efcHvyGun(b, EFC_HVY.rifle);
  }, (b) => alone(b) + (b.efcGrenadier ? 0 : 5) + (b.weapon.cat === 'ar' ? 0 : 0.5), 'launcher', 'Grenadier');
  for (const b of men) if (b.efcGrenadier) { b.efcGrenadier = false; b.nades = Math.min(b.nades, 1); } // the launcher takes the place of 99b's four hand grenades
  for (const b of men) if (!b.efcGunner && b.weapon === efcArmDef(EFC_HVY.gun)) efcHvyGun(b, EFC_HVY.rifle); // that gun is his alone
}
function efcHvyClear() { if (typeof entities !== 'undefined') for (const b of entities) { b.efcGunner = false; b.efcLauncher = b.efcHose = b.efcLob = b.efcHvyWas = null; } EFC_HVY.next = 0; }
efcOn('raid:placed', efcHvyClear);
efcOn('match:left', efcHvyClear);
efcOn('raid:begin', () => { efcHvyClear(); efcHvyPick(); }); // (after the Runner and the operator)
efcOn('died', (v) => { if (v) v.efcHose = v.efcLob = null; });
efcOn('scav:spawned', (b) => { // (every bot's spawn) back as an ordinary rifleman
  const W = b.efcHvyWas; if (!W) return;
  b.efcHvyWas = b.efcLauncher = null; b.efcGunner = false; b.name = W.name; efcHvyGun(b, W.gun); efcRtoDress(b, W.skin);
});

/* ---------- When ---------- */
/* Free to do his own work: up, unhurt enough, not pinned, running, reloading or busy with something else */
function efcHvyFree(b, now) {
  return b.alive && !b.off && b.onGround && b.health > 30 && !b.efcPinned && !b.efcFall && !b.efcExec && !b.efcTip && !b.efcStg && !b.efcRunner && !b.arms.reload && b.throwT <= 0 && now >= (b.blindT || 0)
    && !(b.tactic === 'cover' && !b.atCover) && now - b.lastHitT > 0.6 && !NADES.some((n) => n.fuse < 2.6 && n.p.distanceTo(b.pos) < 6.5 && !allied(n.owner, b));
}
/* The enemy he has lost: where he last saw him, if that is `age` s ago and `a` to `z` m away */
function efcHvyLost(b, now, [t0, t1], a, z) {
  const age = now - b.lastSeenT, L = hyp(b.lastKnown.x - b.pos.x, b.lastKnown.z - b.pos.z);
  return !b.visible && b.target && efcBrkFoeUp(b.target) && age >= t0 && age <= t1 && L >= a && L <= z;
}
function efcHvyStop(b, k, gap, now) { if (!b[k]) return; b[k] = null; b.forceDecide = true; b.efcHoseT = now + gap; }
/* Between two bursts he waits where he is, gun on that spot, and fills his magazine */
function efcHvySet(b, now) {
  return !!b.efcGunner && !b.efcHose && !b.visible && now < (b.efcHoseT || 0) && now - b.lastSeenT <= EFC_HVY.fresh && b.onGround && b.health > 30 && !b.efcPinned && !b.efcFall && !b.efcExec && !b.efcTip && !b.efcStg
    && now - b.lastHitT > 0.6 && b.target && efcBrkFoeUp(b.target) && !NADES.some((n) => n.fuse < 2.6 && n.p.distanceTo(b.pos) < 6.5 && !allied(n.owner, b));
}
function efcHvyGunner(b, now) {
  const C = EFC_HVY, H = b.efcHose;
  if (H) { if (now >= H.until || b.visible || armsW(b).mag <= 0 || !efcHvyFree(b, now) || !efcBrkFoeUp(H.foe)) efcHvyStop(b, 'efcHose', efcHvyBy(C.gap), now); return; }
  if (now < (b.efcHoseT || 0) || armsW(b).mag < b.weapon.mag * 0.3 || !efcHvyFree(b, now) || !efcHvyLost(b, now, [0.3, C.fresh], C.near, C.range)) return;
  const p = new V3(b.lastKnown.x, b.lastKnown.y + 1.1, b.lastKnown.z); if (!efcAcLine(b, p)) return; // as far as what he hides behind, and no friend in the way (98e)
  b.efcHose = { p, foe: b.target, t: now, until: now + C.hose }; efcHvyLog('hose', { n: b.name, d: Math.round(b.pos.distanceTo(p)) }); efcEmit('gunner:hose', b);
}
function efcHvyGrenadier(b, now) {
  const C = EFC_HVY, G = b.efcLauncher, Q = b.efcLob; efcAbTube(b);
  if (Q) {
    if (Q.fired ? now - Q.fired > 0.5 : now - Q.t > 3 || !efcHvyFree(b, now)) { b.efcLob = null; b.forceDecide = true; return; }
    if (Q.fired || now - Q.t < C.raise || Math.abs(angDiff(b.yaw, Math.atan2(-(Q.p.x - b.pos.x), -(Q.p.z - b.pos.z)))) > 0.12) return;
    const a = efcAbArc(b, Q.p); if (!a || !efcArClearOf(b, Q.p, efcAbLoad('gpw').blast, a.t)) return; // looked at again: he waits, then gives up
    Q.fired = now; G.rounds--; G.next = now + efcHvyBy(C.lobGap); efcAbFire(b, a, 'gpw'); efcHvyLog('lob', { n: b.name, d: Math.round(b.pos.distanceTo(Q.p)), secs: +a.t.toFixed(1), left: G.rounds }); efcEmit('grenadier:lob', b, Q.p);
    return;
  }
  const lost = () => efcHvyFree(b, now) && efcHvyLost(b, MATCH.time, C.lobAge, C.lobMin, C.lobRange);
  if (G.rounds <= 0 || now < G.next || !lost()) return;
  G.next = now + 1;
  const w = efcHvyBy(C.wide), a = Math.random() * TAU, r = w * Math.sqrt(Math.random()), p = new V3(b.lastKnown.x + Math.cos(a) * r, b.lastKnown.y, b.lastKnown.z + Math.sin(a) * r);
  p.y = groundHeight(p.x, p.z, p.y + 0.8, 0.1); if (Math.abs(p.y - b.lastKnown.y) > 2.5) return;
  const arc = efcAbArc(b, p); if (!arc || !efcArClearOf(b, p, efcAbLoad('gpw').blast, arc.t)) return;
  efcBarkAction(b, 'frag', () => { if (b.efcLauncher !== G || b.efcLob) return; releaseCover(b); b.efcLob = { p, t: MATCH.time }; b.forceDecide = true; }, () => b.efcLauncher === G && !b.visible && b.alive && !b.efcPinned && !b.efcFall, 'grenade'); // "Throwing a grenade!", then the aim
}
efcOn('tick', () => {
  const now = MATCH.time, C = EFC_HVY; if (now < C.next && C.next - now < 1) return;
  C.next = now + 0.1; if (!efcRaidLive() || !efcIsHost()) return;
  for (const b of entities) { if (!b.alive || b.off) continue; if (b.efcGunner) efcHvyGunner(b, now); else if (b.efcLauncher) efcHvyGrenadier(b, now); }
});

/* ---------- Seams: he stands where he shoots from, and turns and fires at a place he does not see (as 98e does for an ally) ---------- */
const efcHvyDecide0 = decideTactic;
decideTactic = function (b, now) {
  if (b.efcLob || b.efcHose || efcHvySet(b, now)) return;
  efcHvyDecide0(b, now);
  if (b.efcGunner && (b.tactic === 'push' || b.tactic === 'flank')) { b.path = null; b.rush = false; b.tactic = b.visible ? 'fight' : 'hunt'; if (!b.visible) setPath(b, b.lastKnown); }
};
const efcHvyTurn0 = efcWardenTurn;
efcWardenTurn = function (b, faceYaw, now, dt) {
  const Q = b.efcLob || b.efcHose || (efcHvySet(b, now) ? { p: b.lastKnown, t: 0 } : null); if (Q) faceYaw = Math.atan2(-(Q.p.x - b.pos.x), -(Q.p.z - b.pos.z)) + (b.efcHose ? Math.sin((now - Q.t) * 2.3) * EFC_HVY.spread : 0);
  return efcHvyTurn0(b, faceYaw, now, dt);
};
const efcHvyDrive0 = efcStaggerDrive;
efcStaggerDrive = function (b, I, now) {
  if (b.efcLob) { I.mx = 0; I.mz = 0; I.sprint = false; I.jump = false; I.fire = false; I.firePressed = false; I.crouch = false; I.ads = true; b.pitch = damp(b.pitch, 0.45, 8, 1 / 60); }
  else if (b.efcHose) efcHvyHose(b, I, now);
  else if (efcHvySet(b, now)) { I.mx = 0; I.mz = 0; I.sprint = false; I.jump = false; I.fire = false; I.firePressed = false; I.ads = true; if (armsW(b).mag < b.weapon.mag * 0.5) I.reload = true; }
  else if (b.efcGunner && b.visible) { // long bursts at what he sees
    if ((b.burstLeft || 0) <= 0) b.efcLong = false; else if (!b.efcLong) { b.efcLong = true; b.burstLeft = randi(EFC_HVY.burst[0], EFC_HVY.burst[1]); }
  }
  efcHvyDrive0(b, I, now);
};
const _hvE = new V3(), _hvD = new V3();
function efcHvyHose(b, I, now) {
  const H = b.efcHose, o = entEye(b, _hvE), L = o.distanceTo(H.p) || 1, t = now - H.t;
  I.mx = 0; I.mz = 0; I.sprint = false; I.jump = false; I.ads = true; I.fire = false; I.firePressed = false; I.reload = false;
  b.pitch = Math.asin(clamp((H.p.y - o.y) / L, -1, 1)) + Math.sin(t * 3.7) * EFC_HVY.spread * 0.5;
  if (Math.abs(angDiff(b.yaw, Math.atan2(-(H.p.x - b.pos.x), -(H.p.z - b.pos.z)))) > 0.07 || t % EFC_HVY.cycle > EFC_HVY.on) return;
  _hvD.set(-Math.sin(b.yaw) * Math.cos(b.pitch), Math.sin(b.pitch), -Math.cos(b.yaw) * Math.cos(b.pitch));
  I.fire = !efcAcFriend(b, o, _hvD, L);
}
const efcHvyMiss0 = efcNearMiss;
efcNearMiss = function (shooter, origin, dir, endT, hitEnt) {
  const was = PL.suppress, r = efcHvyMiss0(shooter, origin, dir, endT, hitEnt);
  if (r && shooter && shooter.efcGunner) PL.suppress = Math.min(1, PL.suppress + Math.max(0, PL.suppress - was) * EFC_HVY.shake);
  return r;
};

/* ---------- What sets them apart (on the Imperial's and the Assault's bodies, 93i) ---------- */
function efcHvyBox(B, skin, hi) { // the ammunition box on his back, a belt of brass out of it over each shoulder
  const G = skinGear(skin), CH = SB.CHE;
  gBox(B, 0.36, 0.3, 0.17, 0.02, gMat(0, 1.3, 0.265), CH, G.box, 'nyl', undefined, hi ? 2 : 0);
  gBox(B, 0.375, 0.05, 0.185, 0.012, gMat(0, 1.465, 0.265), CH, G.lid, 'nyl');
  if (hi) for (const x of [-0.11, 0.11]) gBox(B, 0.03, 0.31, 0.012, 0.004, gMat(x, 1.3, 0.355), CH, G.lid, 'nyl');
  for (const sx of [1, -1]) {
    const P = efcHvyBand(B, hi ? G.lid : G.brass, 0.05, sx); if (!hi) continue;
    for (let i = 0; i < 17; i++) { // the rounds in it
      const f = 0.5 + i * 0.37, k = Math.floor(f), p = P[k].clone().lerp(P[k + 1], f - k), up = P[k + 1].clone().sub(P[k]).normalize(), o = (p.y > 1.5 ? new V3(0, 1, 0) : new V3(p.x * 0.5, 0, p.z).normalize()).multiplyScalar(0.014);
      const m = new THREE.Matrix4().compose(p.clone().add(o), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), up.cross(o).normalize()), new V3(1, 1, 1));
      gCyl(B, 0.0095, 0.007, 0.07, 5, m, torsoW(p), G.brass, 'nyl');
    }
  }
}
/* A band over one shoulder, down across the chest to the other hip; returns its points in front */
function efcHvyBand(B, col, w, sx) {
  const P = [[0.13, 1.42, 0.19], [0.135, 1.53, 0.08], [0.13, 1.545, -0.03], [0.1, 1.46, -0.155], [0.04, 1.34, -0.2], [-0.03, 1.22, -0.205], [-0.1, 1.11, -0.18], [-0.165, 1.04, -0.09]].map(([x, y, z]) => new V3(x * sx, y, z));
  gBand(B, P, w, 0.02, (p) => new V3(p.x * 0.5, p.y > 1.5 ? 1 : 0, p.y > 1.5 ? 0 : p.z).normalize(), (p) => torsoW(p), col, () => GEAR_TILE.nyl, 4);
  return P;
}
function efcHvyRounds(B, skin, hi) { // a band of 40 mm rounds
  const G = skinGear(skin), P = efcHvyBand(B, G.strap, 0.07, 1);
  for (let i = 0; i < 6; i++) {
    const f = 3 + i * 0.62, k = Math.floor(f), p = P[k].clone().lerp(P[Math.min(k + 1, P.length - 1)], f - k), o = new V3(p.x * 0.5, 0, p.z).normalize(), m = gMat(p.x + o.x * 0.03, p.y, p.z + o.z * 0.03);
    gCyl(B, 0.022, 0.022, 0.07, hi ? 10 : 6, m, torsoW(p), G.shell, 'poly');
    gCyl(B, 0.022, 0.008, 0.035, hi ? 10 : 6, m.clone().multiply(gMat(0, 0.052, 0)), torsoW(p), G.tip, 'poly');
  }
}
