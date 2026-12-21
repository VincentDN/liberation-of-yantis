/* V4 bodycam feel (Vincent, 14 Dec 2026): one table of values over systems that already exist. The camera is worn on the chest, so it
   trails the gun a little on turns, sits lower than the eye from the hip, twists with the steps and shakes with each gun's recoil.
   Rule: these layers never move the aim. They go through the free look seam (71-efc-free-look.js), which keeps shots on the gun's
   heading (camFwd) and turns the weapon camera back, so the sights still cover the point of impact while the picture moves.
   Lens (62-efc-lens.js), crack (58-efc-gunfire-bands.js) and whiz (05-audio.js) read their share here too.
   Settings, Video: Bodycam feel on or off (off: the values from before), and Bodycam camera movement for the strength of the motion.
   Reduced motion: no lag, twist, shake or suppression blur. Raids only. */
Settings.efcBodycam ??= true;
Settings.efcBodycamK ??= 1;
const EFC_BODYCAM = {
  lag: { share: 0.55, tau: 0.09, pitch: 0.6, max: 0.075, ads: 0.25 }, // share of a turn the camera trails, seconds to catch up, vertical share, cap (rad), share kept at full aim
  drop: 0.08, // metres below the eye from the hip, standing; back to the eye when aiming, crouched, prone or downed
  step: { yaw: 0.007, pitch: 0.004, roll: 0.006, sprint: 0.7, ads: 0.2 }, // chest twist per stride (rad), extra share at full sprint
  breath: { pitch: 0.0012, freq: 0.9 },
  kick: { ref: 0.03, decay: 5, amp: 0.012, roll: 1.4, ads: 0.45 }, // recoil.v that gives a full shake, fade (1/s), size (rad)
  scope: [0.45, 0.72], // sight magnification (adsFov) under which aiming stills the camera, and over which it moves fully
  lens: { k: 0.22, grain: 0.05, sharp: 0.55 }, // over EFC_LENS (0.16, 0.035, none)
  sup: { from: 0.1, to: 0.85, max: 0.02, ads: 0.6 }, // suppression blur: PL.suppress range, length at the edges (screen units); the centre stays clear
  snd: { crack: 1.35, whiz: 1.45 }, // near-miss sound gains
  st: { yaw: 0, pitch: 0, kick: 0, t: 0, last: null }, out: { yaw: 0, pitch: 0, roll: 0 },
};

function efcBodycamOn() { return Settings.efcBodycam !== false && efcRaidLive(); }
function efcBodycamSnd(k) { return efcBodycamOn() ? EFC_BODYCAM.snd[k] : 1; }

/* Pure: one step of the camera trailing the aim on one axis; off is camera minus aim (rad), d the aim's turn this frame */
function efcBodycamLag(off, d, dt) { const L = EFC_BODYCAM.lag; return (off - d * L.share) * Math.exp(-dt / L.tau); }
/* Pure: soft cap, linear near zero */
function efcBodycamCap(x, m) { return m * Math.tanh(x / m); }

/* Every shot, from efcVmKick (68-efc-recoil-v4r.js): heavier recoil, harder shake */
function efcBodycamKick(def) {
  if (!efcBodycamOn()) return;
  const S = EFC_BODYCAM.st; S.kick = Math.min(1, S.kick + clamp(def.recoil.v / EFC_BODYCAM.kick.ref, 0, 1) * (def.silent ? 0.8 : 1));
}

/* From applyCamera, before efcFreeLookCamera, which applies EFC_BODYCAM.out */
function efcBodycamCam(dt) {
  const B = EFC_BODYCAM, S = B.st, O = B.out, e = PL.ent, p = S.last;
  S.last = { yaw: PL.yaw, pitch: PL.pitch }; O.yaw = O.pitch = O.roll = 0;
  if (!efcBodycamOn() || !p) { S.yaw = S.pitch = S.kick = 0; return; }
  const a = EFC_FREE_LOOK.active ? 0 : smoothstep(0, 1, VM.ads);
  const low = clamp(Math.max(e.crouchAmt || 0, EFC_PRONE.cam || 0, EFC_DN.cam || 0), 0, 1);
  camera.position.y -= B.drop * (1 - a) * (1 - low);
  S.t += dt; S.kick *= Math.exp(-B.kick.decay * dt);
  if (efcLensMotionReduced()) { S.yaw = S.pitch = S.kick = 0; return; }
  S.yaw = efcBodycamLag(S.yaw, angDiff(p.yaw, PL.yaw), dt); S.pitch = efcBodycamLag(S.pitch, PL.pitch - p.pitch, dt);
  const K = clamp(Settings.efcBodycamK, 0, 1) * lerp(1, smoothstep(B.scope[0], B.scope[1], curW().def.adsFov), a); if (!K) return;
  const l = K * lerp(1, B.lag.ads, a), w = K * lerp(1, B.step.ads, a), sw = w * PL.bobA * (1 + B.step.sprint * (e.arms.sprintW || 0));
  const k = K * lerp(1, B.kick.ads, a) * B.kick.amp * S.kick * S.kick, t = S.t;
  O.yaw = efcBodycamCap(S.yaw, B.lag.max) * l + Math.sin(PL.bobT) * B.step.yaw * sw + (Math.sin(t * 47) + Math.sin(t * 71 + 1.3)) * 0.5 * k;
  O.pitch = efcBodycamCap(S.pitch * B.lag.pitch, B.lag.max) * l + Math.sin(PL.bobT * 2 + 0.6) * B.step.pitch * sw
    + Math.sin(t * B.breath.freq) * B.breath.pitch * w + (Math.sin(t * 53 + 0.7) + Math.sin(t * 83)) * 0.5 * k;
  O.roll = Math.cos(PL.bobT) * B.step.roll * sw + Math.sin(t * 41 + 2.1) * B.kick.roll * k;
}

/* Lens values that the feel replaces (62-efc-lens.js) */
function efcBodycamLens(key, base) { return Settings.efcBodycam !== false ? EFC_BODYCAM.lens[key] : base; }
/* Suppression blur length at the edge of the picture */
function efcBodycamSup(suppress, ads) {
  const U = EFC_BODYCAM.sup;
  return !efcBodycamOn() || efcLensMotionReduced() ? 0 : U.max * smoothstep(U.from, U.to, suppress) * lerp(1, U.ads, clamp(ads, 0, 1));
}

efcOn('raid:begin', () => { Object.assign(EFC_BODYCAM.st, { yaw: 0, pitch: 0, kick: 0, t: 0, last: null }); });
