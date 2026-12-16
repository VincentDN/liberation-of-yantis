/* S23 (LoYa, Sheepdog 8 Dec): elite Wardens dash and roll away from incoming fire, then fight on from a crouch. Host (or solo).
   Who: an elite post Warden (b.efcElite) at any preset, and every Warden at Skynet (base preset >= EFC.cfg.wDodgeAll). Not the Shield
   Warden, the rooftop Marksman, a prone, tipped, downed or executing Warden.
   When: a bullet passes close (the engine's suppressAlongRay raises b.suppr) or a hit lands that did not stagger him, with a foe at
   least wDodgeMin m away. The chance reads the difficulty row (efcAiDiff(b), 95-efc-loya-difficulty.js) through efcWardenAiK: quicker
   rows dodge more often. wDodgeCool s between two dodges.
   How (efcStaggerDrive -> efcWardenProneDrive -> efcWardenDodgeDrive, before the controller moves him): a side dash of wDodgeDash s
   across the line of fire and a little away from it, at wDodgeSpd m/s, to the side with more room (botRoom); he keeps facing the foe
   and holds fire during the dash; then wDodgeLow s low in a crouch, free to shoot. Positions and the crouch reach guests as usual. */
Object.assign(EFC.cfg, { wDodge: true, wDodgeAll: 3, wDodgeChance: 0.3, wDodgeCool: 3, wDodgeMin: 6, wDodgeDash: 0.42, wDodgeLow: 0.45, wDodgeSpd: 7.2, wDodgeRoom: 1.8 });
const EFC_WDODGE = { log: null };

function efcWardenDodgeOk(b) {
  return EFC.cfg.wDodge !== false && efcRaidMode() && !!b && !b.isPlayer && !b.isRemote && b.alive && b.squad === 'w' && !b.efcProne &&
    !b.efcTip && !b.efcMarksman && !(b.efcShw && b.efcShw.hp > 0) && !b.efcShwMade && !b.efcDowned && !b.efcExec &&
    (b.efcElite || efcAiBase() >= EFC.cfg.wDodgeAll);
}
/* Where the fire comes from: the foe he fights, else where he last placed one */
function efcWardenDodgeThreat(b) {
  const T = b.target;
  if (T && T.alive) return T.pos;
  return b.lastSeenT > -50 && b.lastKnown ? b.lastKnown : null;
}
/* Start a dodge now if the side has room; returns true when he goes */
function efcWardenDodgeStart(b, now, why) {
  const P = efcWardenDodgeThreat(b); if (!P) return false;
  let ax = b.pos.x - P.x, az = b.pos.z - P.z; const d = hyp(ax, az);
  if (d < EFC.cfg.wDodgeMin) return false;
  ax /= d; az /= d;
  const side = (s) => { let x = -az * s * 0.85 + ax * 0.35, z = ax * s * 0.85 + az * 0.35; const l = hyp(x, z); x /= l; z /= l; return { s, x, z, room: botRoom(b, x, z, 3.2) }; };
  const A = side(1), B = side(-1), pick = Math.abs(A.room - B.room) < 0.4 ? (Math.random() < 0.5 ? A : B) : A.room > B.room ? A : B;
  if (pick.room < EFC.cfg.wDodgeRoom) return false;
  b.efcDodge = { t0: now, dash: now + EFC.cfg.wDodgeDash, low: now + EFC.cfg.wDodgeDash + EFC.cfg.wDodgeLow, x: pick.x, z: pick.z, s: pick.s, why };
  b.efcDodgeAt = now; b.efcStg = null;
  if (typeof sfxStep === 'function' && typeof surfaceAt === 'function') sfxStep(b.pos, 0.4, surfaceAt(b.pos));
  if (EFC_WDODGE.log) EFC_WDODGE.log.push({ k: 'dodge', n: b.name, t: now, why, s: pick.s, room: +pick.room.toFixed(1) });
  return true;
}
/* Incoming fire since the last step? (a near miss raised b.suppr, or a hit landed); then roll the dice */
function efcWardenDodgeSense(b, now) {
  const s = b.suppr || 0, h = b.lastHitT;
  const miss = b.efcDgS !== undefined && s > b.efcDgS + 0.05, hit = b.efcDgH !== undefined && h !== b.efcDgH && !b.efcStg;
  b.efcDgS = s; b.efcDgH = h;
  if (!(miss || hit) || !efcWardenDodgeOk(b) || !b.onGround || now - (b.efcDodgeAt ?? -99) < EFC.cfg.wDodgeCool) return false;
  if (Math.random() >= Math.min(Math.max(0.9, EFC.cfg.wDodgeChance), EFC.cfg.wDodgeChance * efcWardenAiK(b))) return false;
  return efcWardenDodgeStart(b, now, hit ? 'hit' : 'miss');
}
/* updateBot seam (through efcWardenProneDrive): true while the dodge drives him this step */
function efcWardenDodgeDrive(b, I, now) {
  if (!b.efcDodge) efcWardenDodgeSense(b, now);
  const G = b.efcDodge; if (!G) return false;
  if (!b.alive || !efcRaidMode() || b.efcDowned || b.efcProne || b.efcTip || b.efcExec || now >= G.low) { b.efcDodge = null; return false; }
  I.sprint = false; I.jump = false;
  if (now < G.dash) {
    const yw = b.yaw, rx = Math.cos(yw), rz = -Math.sin(yw), fx = -Math.sin(yw), fz = -Math.cos(yw);
    I.mx = G.x * rx + G.z * rz; I.mz = G.x * fx + G.z * fz; I.crouch = false; I.ads = false; I.fire = false; I.firePressed = false;
    const k = (now - G.t0) / EFC.cfg.wDodgeDash, v = EFC.cfg.wDodgeSpd * (k < 0.7 ? 1 : 1 - (k - 0.7) * 1.2);
    b.vel.x = G.x * v; b.vel.z = G.z * v;
  } else { I.mx = 0; I.mz = 0; I.crouch = true; } // the roll ends low; he may shoot from here
  b.efcStg = null;
  return true;
}
efcOn('raid:begin', () => { if (typeof entities !== 'undefined') for (const e of entities) { e.efcDodge = null; e.efcDodgeAt = -99; e.efcDgS = e.efcDgH = undefined; } });
