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

/* updatePlayer seam, after the controller input is built: crawl, no jump or sprint, no shot while the body moves */
function efcProneInput(e, I, dt) {
  if (e !== PL.ent) return;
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
efcOn('raid:begin', () => { if (typeof PL !== 'undefined') { PL.ent.efcProne = null; PL.ent.efcProneUp = -9; } EFC_PRONE.cam = 0; EFC_PRONE.cHeld = 0; });
efcOn('died', (v) => { if (typeof PL !== 'undefined' && v === PL.ent) v.efcProne = null; });
