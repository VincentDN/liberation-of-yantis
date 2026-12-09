/* S2 (LoYa, Vincent 8 Dec, high priority): the player goes prone in a raid. Hold C (the crouch toggle) for EFC_PRONE.hold s to drop flat;
   tap C or press Space to come up to a crouch; sprinting stands up. Prone: the downed state's lying body, hit volumes and eye points
   (23a-efc-downed.js, through efcLying), the view at EFC_PRONE.eye m, a crawl at EFC_PRONE.crawl of walking speed, the crouch's recoil
   cut (and a bipod rests), and no shot while going down or coming up. Solo and online alike are local feel; the lying body
   reaches others with the downed pose code. Engine seams (core): updatePlayer -> efcProneInput, applyCamera -> efcProneCam. */
const EFC_PRONE = { hold: 0.4, eye: 0.42, crawl: 0.18, down: 0.55, up: 0.45, log: null };

function efcProneOn(e) { return !!(e && e.efcProne && e.alive); }
/* Lying on the ground: downed, or prone (the body pose, hit volumes and eye points of 23a-efc-downed.js and 06b-soldier.js read it) */
function efcLying(e) { return !!(e && e.alive && (e.efcDowned || e.efcProne)); }
/* Share of the way down (0 standing or crouched, 1 flat) */
function efcProneK() { const P = PL.ent.efcProne; return P ? Math.min(1, (MATCH.time - P.t0) / EFC_PRONE.down) : 0; }

function efcProneStart() {
  const e = PL.ent;
  if (!efcRaidMode() || !e.alive || e.efcDowned || e.efcProne || !PL.onGround || e.out) return false;
  e.efcProne = { t0: MATCH.time };
  PL.crouchToggle = true; PL.runShot = false;
  if (EFC_PRONE.log) EFC_PRONE.log.push({ k: 'down', t: MATCH.time });
  return true;
}
/* Up to a crouch (stand: the sprint asked for it) */
function efcProneEnd(stand) {
  const e = PL.ent; if (!e.efcProne) return false;
  e.efcProne = null; e.efcProneUp = MATCH.time;
  PL.crouchToggle = !stand;
  if (EFC_PRONE.log) EFC_PRONE.log.push({ k: 'up', t: MATCH.time, stand: !!stand });
  return true;
}

/* Dev-only diagnostic for bug F7 (invisible wall at starting container): logs once when movement is held > 1.5 s with < 0.1 m displacement */
const EFC_F7 = { t: 0, x: 0, z: 0, armed: false, logged: false };
function efcF7DevOn() {
  return (typeof EFC_DEV !== 'undefined' && !!(EFC_DEV.f7 || EFC_DEV.on || EFC_DEV.health || EFC_DEV.timer || EFC_DEV.aggro))
    || (typeof location !== 'undefined' && /[?&]dev=1\b/.test(location.search));
}
function efcF7StuckTick(e, I, dt) {
  if (EFC_F7.logged || !efcRaidMode() || !e.alive || e.out || !efcF7DevOn()) { EFC_F7.armed = false; EFC_F7.t = 0; return; }
  if (Math.abs(I.mx) <= 0.05 && Math.abs(I.mz) <= 0.05) { EFC_F7.armed = false; EFC_F7.t = 0; return; }
  if (!EFC_F7.armed || Math.hypot(e.pos.x - EFC_F7.x, e.pos.z - EFC_F7.z) >= 0.1) { EFC_F7.armed = true; EFC_F7.x = e.pos.x; EFC_F7.z = e.pos.z; EFC_F7.t = 0; return; }
  if ((EFC_F7.t += dt || 0) <= 1.5) return;
  EFC_F7.logged = true;
  const ins = efcCall('raid:inserts'), u = ins && ins.used && ins.used[0];
  console.log('[F7]', JSON.stringify({ pos: [+e.pos.x.toFixed(2), +e.pos.y.toFixed(2), +e.pos.z.toFixed(2)], yaw: +PL.yaw.toFixed(3), map: typeof MAPL !== 'undefined' ? MAPL.id : '', insert: u ? u.i : -1 }));
}

/* updatePlayer seam, after the controller input is built: crawl, no jump or sprint, no shot while the body moves */
function efcProneInput(e, I, dt) {
  if (e !== PL.ent) return;
  efcF7StuckTick(e, I, dt);
  if (e.efcProne && (!e.alive || e.efcDowned || !efcRaidMode())) { e.efcProne = null; return; }
  if (!e.efcProne) {
    const C = KEYS.KeyC && !e.efcDowned ? (EFC_PRONE.cHeld = (EFC_PRONE.cHeld || 0) + (dt || 0)) : (EFC_PRONE.cHeld = 0);
    if (C >= EFC_PRONE.hold && !(MATCH.time - (e.efcProneUp || -9) < EFC_PRONE.up)) { EFC_PRONE.cHeld = -99; efcProneStart(); }
    if (MATCH.time - (e.efcProneUp || -9) < EFC_PRONE.up) { I.fire = false; I.firePressed = false; I.sprint = false; } // getting up
    if (!e.efcProne) return;
  }
  if (I.sprint && I.mz > 0) { efcProneEnd(true); return; }
  if (I.jump) { efcProneEnd(false); I.jump = false; KEYS.Space = false; return; }
  const k = EFC_PRONE.crawl / 0.6; // the controller already slows a crouch to 0.6
  I.mx *= k; I.mz *= k; I.sprint = false; I.jump = false; I.crouch = true;
  if (efcProneK() < 1) { I.fire = false; I.firePressed = false; I.ads = false; PL.queued = false; } // going down
  e.sprinting = false;
}
/* Tap C while prone: up to a crouch, and the engine's crouch toggle does not run (capture phase, before onKey) */
addEventListener('keydown', (ev) => {
  if (ev.repeat || typeof PL === 'undefined' || !efcProneOn(PL.ent)) return;
  if ((typeof keyCanon === 'function' ? keyCanon(ev.code) : ev.code) !== 'KeyC') return;
  ev.stopImmediatePropagation(); ev.preventDefault();
  EFC_PRONE.cHeld = -99; // the press that stood him up does not drop him again
  efcProneEnd(false);
}, true);
addEventListener('keyup', (ev) => { if ((typeof keyCanon === 'function' ? keyCanon(ev.code) : ev.code) === 'KeyC') EFC_PRONE.cHeld = 0; }, true);

/* applyCamera seam, after the downed camera: the view near the ground (eases with the body; reduced motion: at once) */
function efcProneCam(dt) {
  const e = PL.ent, on = efcRaidMode() && efcProneOn(e), rm = typeof efcDnStill === 'function' && efcDnStill();
  EFC_PRONE.cam = rm ? (on ? 1 : 0) : damp(EFC_PRONE.cam || 0, on ? 1 : 0, on ? 6 : 5, dt || 0);
  if (EFC_PRONE.cam < 0.001) return;
  camera.position.y -= Math.max(0, PL.eyeH - EFC_PRONE.eye) * EFC_PRONE.cam;
}
efcProvide('prone:state', () => ({ on: efcProneOn(PL.ent), k: efcProneK(), cam: EFC_PRONE.cam || 0 }));
efcOn('raid:begin', () => { if (typeof PL !== 'undefined') { PL.ent.efcProne = null; PL.ent.efcProneUp = -9; } EFC_PRONE.cam = 0; EFC_PRONE.cHeld = 0; EFC_F7.t = 0; EFC_F7.armed = false; EFC_F7.logged = false; });
efcOn('died', (v) => { if (typeof PL !== 'undefined' && v === PL.ent) v.efcProne = null; });

/* ---------- The prone body (every soldier: the player seen by others, and prone Wardens, S1). After poseSoldier and the downed pose
   (animSoldier and the player's own body): hips and legs lie flat behind, as the downed pose lays them; the chest goes down with them,
   and head, shoulders and arms keep their aimed shape, carried down with the chest (up on the elbows), the weapon with them. ---------- */
const EFC_PRONE_LOW = [J_PEL, J_CHE, J_HIL, J_KNL, J_FTL, J_HIR, J_KNR, J_FTR], EFC_PRONE_UP = [J_HEAD, J_SHL, J_ELL, J_HAL, J_SHR, J_ELR, J_HAR];
const _efcPrC = new V3();
function efcPronePose(e, dt) {
  const S = e.model; if (!S) return;
  const on = !!(e.efcProne && e.alive && !e.efcDowned);
  S.efcPr = damp(S.efcPr || 0, on ? 1 : 0, on ? 7 : 5, dt || 0);
  if (!on && S.efcPr < 0.002) { S.efcPr = 0; return; }
  const k = S.efcPr, a = k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), J = S.J;
  const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), px = e.pos.x, pz = e.pos.z, py0 = e.pos.y + 0.95, py1 = e.pos.y + lerp(0.95, 0.18, k);
  _efcPrC.copy(J[J_CHE]);
  for (const i of EFC_PRONE_LOW) {
    const Q = J[i], rx = Q.x - px, rz = Q.z - pz, u = Q.y - py0, fo = rx * fx + rz * fz, sx = rx - fx * fo, sz = rz - fz * fo;
    const u2 = u * ca - fo * sa, f2 = fo * ca + u * sa; // tipped forward as the downed pose does: chest ahead of the hips, legs behind
    Q.set(px + sx + fx * f2, Math.max(e.pos.y + 0.06, py1 + u2 + (i === J_CHE ? 0.14 * k : 0)), pz + sz + fz * f2);
  }
  // the chest lies ahead of the hips, a little raised; the upper body follows it as it was posed
  const dx = J[J_CHE].x - _efcPrC.x, dy = J[J_CHE].y - _efcPrC.y, dz = J[J_CHE].z - _efcPrC.z;
  for (const i of EFC_PRONE_UP) { const Q = J[i]; Q.set(Q.x + dx, Math.max(e.pos.y + 0.08, Q.y + dy), Q.z + dz); }
  if (S.gun) { S.gun.position.x += dx; S.gun.position.y += dy; S.gun.position.z += dz; S.gun.visible = true; }
}
