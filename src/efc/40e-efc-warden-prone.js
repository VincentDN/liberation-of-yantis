/* S1 (LoYa, Sheepdog 8 Dec notes): a Warden that is shot may drop prone and keep firing back from the ground. Host (or solo).
   Hit (efcStaggerHit, 79-efc-stagger.js, when he keeps his feet): with EFC.cfg.wProneChance, when he has a foe at least
   EFC.cfg.wProneMin m away and has not been prone for EFC.cfg.wProneCool s, he goes flat for wProneDur s. Prone (efcStaggerDrive
   asks efcWardenProneDrive first): no steps, no sprint or jump, crouched input, no shot for EFC_PRONE.down s, then he fights from there;
   he gets up when the time is over, when a foe comes within wProneMin / 2, or when he loses every target for 4 s. The body pose,
   hit volumes and eye points are the prone ones (10-efc-raid-prone.js). Not the Shield Warden (shield up) nor the rooftop Marksman. */
Object.assign(EFC.cfg, { wProne: true, wProneChance: 0.3, wProneMin: 10, wProneCool: 14, wProneDur: [4, 8] });
const EFC_WPRONE = { log: null };

function efcWardenProneOk(b) {
  return EFC.cfg.wProne !== false && efcRaidMode() && !!b && !b.isPlayer && !b.isRemote && b.alive && b.squad === 'w' && !b.efcProne && !b.efcTip &&
    !b.efcMarksman && !(b.efcShw && b.efcShw.hp > 0) && !b.efcDowned;
}
/* Host: after a non-fatal hit that did not tip him over */
function efcWardenProneHit(b, now) {
  if (!efcWardenProneOk(b) || now - (b.efcProneUp || -99) < EFC.cfg.wProneCool) return false;
  const T = b.target; if (!T || !T.alive) return false;
  if (hyp(T.pos.x - b.pos.x, T.pos.z - b.pos.z) < EFC.cfg.wProneMin || Math.random() >= EFC.cfg.wProneChance) return false;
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
  const P = b.efcProne; if (!P || b.isPlayer) return false;
  if (!b.alive || !efcRaidMode() || b.efcDowned) { b.efcProne = null; return false; }
  const T = b.target, seen = T && T.alive && b.visible;
  P.lost = seen ? 0 : P.lost + (dt || 1 / 30);
  const close = T && T.alive && hyp(T.pos.x - b.pos.x, T.pos.z - b.pos.z) < EFC.cfg.wProneMin / 2;
  if (now >= P.until || close || P.lost > 4) { efcWardenProneEnd(b, now, now >= P.until ? 'time' : close ? 'close' : 'lost'); return false; }
  I.mx = 0; I.mz = 0; I.sprint = false; I.jump = false; I.crouch = true;
  if (now - P.t0 < EFC_PRONE.down) { I.fire = false; I.firePressed = false; I.ads = false; }
  b.efcStg = null; // no stumbling on the ground
  return true;
}
efcProvide('warden:prone', (b) => (b && b.efcProne ? { ...b.efcProne } : null));
