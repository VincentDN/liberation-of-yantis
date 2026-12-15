/* A/B review bridge (tools/dev/loya/ab_review.py adds it to dist/ab-a.html and ab-b.html only; never in the game itself). A separate
   classic script shares the game's global scope, so it can read its top-level consts; the review page (ab.html) calls window.efcAb
   instead of eval, which the game's content security policy forbids. */
window.efcAb = {
  inRange() {
    return typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && MATCH.state === 'playing' && !!PL.ent && PL.ent.alive;
  },
  take(gun) { return efcRangeTake(gun); },
  grab() {
    const w = curW();
    return { gun: w && w.def && w.def.id, p: [PL.ent.pos.x, PL.ent.pos.y, PL.ent.pos.z], yaw: PL.yaw, pitch: PL.pitch };
  },
  put(s) {
    if (!s) return;
    const w = curW();
    if (s.gun && !(w && w.def && w.def.id === s.gun)) efcRangeTake(s.gun);
    PL.ent.pos.set(s.p[0], s.p[1], s.p[2]); if (PL.ent.vel) PL.ent.vel.set(0, 0, 0);
    PL.yaw = PL.ent.yaw = s.yaw; PL.pitch = PL.ent.pitch = s.pitch;
  },
  lock() { LOCK.inputT = performance.now(); requestLock(true); },
};
