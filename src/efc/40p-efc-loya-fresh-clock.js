/* LoYa: a raid's clock starts at 0 again, while the soldiers and the map of the raid before are used again ("Raid again", 25 Dec 2026). A time of
   day kept from that raid then lies ahead of now, and whatever counts "less than n seconds ago" stays true until the new raid has lasted as long:
   - PL.ent.atk: who may aim at you (botToken, 07b). A man who aimed at you last kept his place, so up to all the others missed on purpose;
   - c.badT, b.leftCoverT: a cover nobody could reach, or one just left. Nobody went back into cover of his own accord;
   - b.efcProneUp, b.efcHoseT: nobody went prone, no machine gunner kept his fire up;
   - b.efcTakedownT: the man you stabbed died of any later hit, and in silence;
   - PL.actT: hits that were not yours showed your hit mark.
   The engine clears its own list of these at every spawn (spawnEntity, 07). Test: tools/dev/efc/test-loya-second-raid.mjs */
function efcFreshClock() {
  for (const e of entities) { e.leftCoverT = -99; e.efcProneUp = -99; e.efcHoseT = 0; e.efcTakedownT = undefined; if (e.atk) e.atk.clear(); }
  for (const c of COVERS) c.badT = -99;
  PL.actT = -1e9;
}
efcOn('raid:placed', efcFreshClock);
