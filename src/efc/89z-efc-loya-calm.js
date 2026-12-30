/* LoYa: men you cannot see, far off and in no fight, think and move at 20 steps a second instead of at every picture (Vincent, 25 Dec 2026: "the rest gets a minimal
   background dressing type of performance share"). In a raid most garrisons stand like that: behind walls, far from you, with nobody to shoot at. 89h already lets men
   outside the picture take every other step; here the men behind a wall in front of you count too (89y knows them), and the step is as long as the engine takes
   (EFC_ANIML.think: longer ones go through walls). The time is never lost: he makes one step with the time of all.
   He is back at every step in the same picture in which he comes into view or within EFC_CALM.near metres, sees, hears or is told of an enemy, is hit or shot over, or a grenade is about.
   So what it can cost him is a few hundredths of a second before he first notices somebody, for both sides alike.
   Off: EFC_CALM.on = false. ?calm=1 in the address turns it on. Report: docs/loya/PERF-S50.md, "Men behind walls". */
const EFC_CALM = { on: typeof location !== 'undefined' && /[?&]calm=1\b/.test(location.search || ''), near: 25, quiet: 4, waited: 0, steps: 0 };
function efcCalm(b, now) {
  const C = EFC_CALM, M = b.model; if (!b.alive || b.off || b.isRemote || b.efcDowned || !M || M.rag || !b.onGround || b.visible || b.throwT > 0 || b.suppr > 0.05 || b.forceDecide || NADES.length) return false;
  if (now - b.lastSeenT < C.quiet || now - b.lastHitT < C.quiet || now - b.heardT < C.quiet || b.input.fire) return false;
  const c = camera.position, dx = b.pos.x - c.x, dz = b.pos.z - c.z; if (dx * dx + dz * dz < C.near * C.near) return false;
  return efcAnimUnseen(b) || (EFC_UNSEEN.live && !!M.efcWall);
}
const efcCalmBot0 = updateBot;
updateBot = function (b, dt, now) { // eslint-disable-line no-func-assign
  const C = EFC_CALM, A = EFC_ANIML;
  if (C.on && A.on && !EFC_CORE2.worker) {
    const owed = b.efcBotOwed || 0;
    if (owed + dt * 2 <= A.think + 1e-4 && efcCalm(b, now)) { b.efcBotOwed = owed + dt; C.waited++; return undefined; }
    C.steps++;
  }
  return efcCalmBot0(b, dt, now); // (89h adds what he is owed)
};
