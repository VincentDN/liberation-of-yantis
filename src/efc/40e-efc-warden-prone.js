/* S1 (LoYa, Sheepdog 8 Dec notes): a Warden that is shot may drop prone and keep firing back from the ground. Host (or solo).
   Hit (efcStaggerHit, 79-efc-stagger.js, when he keeps his feet): with EFC.cfg.wProneChance, when he has a foe at least
   EFC.cfg.wProneMin m away and has not been prone for EFC.cfg.wProneCool s, he goes flat for wProneDur s. Prone (efcStaggerDrive
   asks efcWardenProneDrive first): no steps, no sprint or jump, crouched input, no shot for EFC_PRONE.down s, then he fights from there;
   he gets up when the time is over, when a foe comes within wProneMin / 2, or when he loses every target for 4 s. The body pose,
   hit volumes and eye points are the prone ones (10-efc-raid-prone.js). Not the Shield Warden (shield up) nor the rooftop Marksman.
   16 Dec: the chance reads the difficulty row (efcAiDiff(b)) through efcWardenAiK, so Easy Wardens drop less and Skynet ones more;
   a Warden in an S23 dodge (40g-efc-warden-dodge.js) does not drop, and the dodge drives first. He only drops where his prone eye
   (efcWardenProneSees) still sees the foe's head or chest, and he gets up after wProneBlind s without sight (was 4 s): lying blind
   behind a hump of sand, he used to stop firing back. */
Object.assign(EFC.cfg, { wProne: true, wProneChance: 0.3, wProneMin: 10, wProneCool: 14, wProneDur: [4, 8], wProneBlind: 1.5 });
const EFC_WPRONE = { log: null };

/* Difficulty factor for Warden tactics: Casual's mean reaction time over this Warden's row (Easy ~0.6, Gamer Dad ~1.7, Skynet ~2.8) */
function efcWardenAiK(b) {
  const D = efcAiDiff(b), C = DIFF[1];
  return clamp((C.react[0] + C.react[1]) / Math.max(0.02, D.react[0] + D.react[1]), 0.5, 3);
}
function efcWardenProneOk(b) {
  return EFC.cfg.wProne !== false && efcRaidMode() && !!b && !b.isPlayer && !b.isRemote && b.alive && b.squad === 'w' && !b.efcProne && !b.efcTip &&
    !b.efcMarksman && !(b.efcShw && b.efcShw.hp > 0) && !b.efcDowned && !b.efcDodge;
}
/* Would he still see foe T from the ground here? (the prone head is about 0.45 m up and half a metre toward the foe) */
const _efcWpE = new V3(), _efcWpT = new V3();
function efcWardenProneSees(b, T) {
  const dx = T.pos.x - b.pos.x, dz = T.pos.z - b.pos.z, d = hyp(dx, dz) || 1;
  _efcWpE.set(b.pos.x + (dx / d) * 0.5, b.pos.y + 0.45, b.pos.z + (dz / d) * 0.5);
  return lineClear(_efcWpE, entChest(T, _efcWpT)) || lineClear(_efcWpE, entHead(T, _efcWpT));
}
/* Host: after a non-fatal hit that did not tip him over */
function efcWardenProneHit(b, now) {
  if (!efcWardenProneOk(b) || now - (b.efcProneUp || -99) < EFC.cfg.wProneCool) return false;
  const T = b.target; if (!T || !T.alive) return false;
  if (hyp(T.pos.x - b.pos.x, T.pos.z - b.pos.z) < EFC.cfg.wProneMin || Math.random() >= Math.min(Math.max(0.8, EFC.cfg.wProneChance), EFC.cfg.wProneChance * Math.sqrt(efcWardenAiK(b)))) return false;
  if (!efcWardenProneSees(b, T)) return false;
  const D = EFC.cfg.wProneDur;
  b.efcProne = { t0: now, until: now + rand(D[0], D[1]), lost: 0 };
  if (EFC_WPRONE.log) EFC_WPRONE.log.push({ k: 'down', n: b.name, t: now });
  return true;
}
function efcWardenProneEnd(b, now, why) {
  b.efcProne = null; b.efcProneUp = now;
  if (EFC_WPRONE.log) EFC_WPRONE.log.push({ k: 'up', n: b.name, t: now, why });
}
/* updateBot seam (through efcStaggerDrive): true while he lies prone this step */
function efcWardenProneDrive(b, I, now, dt) {
  if (typeof efcWardenDodgeDrive === 'function' && efcWardenDodgeDrive(b, I, now)) return true; // S23: a side dash, then low
  const P = b.efcProne; if (!P || b.isPlayer) return false;
  if (!b.alive || !efcRaidMode() || b.efcDowned) { b.efcProne = null; return false; }
  const T = b.target, seen = T && T.alive && b.visible;
  P.lost = seen ? 0 : P.lost + (dt || 1 / 30);
  const close = T && T.alive && hyp(T.pos.x - b.pos.x, T.pos.z - b.pos.z) < EFC.cfg.wProneMin / 2;
  if (now >= P.until || close || P.lost > EFC.cfg.wProneBlind) { efcWardenProneEnd(b, now, now >= P.until ? 'time' : close ? 'close' : 'lost'); return false; }
  I.mx = 0; I.mz = 0; I.sprint = false; I.jump = false; I.crouch = true;
  if (now - P.t0 < EFC_PRONE.down) { I.fire = false; I.firePressed = false; I.ads = false; }
  b.efcStg = null; // no stumbling on the ground
  return true;
}
efcProvide('warden:prone', (b) => (b && b.efcProne ? { ...b.efcProne } : null));
