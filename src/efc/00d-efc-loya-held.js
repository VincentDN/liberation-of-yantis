/* LoYa: a grenade or bottle held with G while a panel or the pause menu opens (playtest of 23 Dec 2026: it stayed in the hand, with every other
   key dead, until G was pressed again, which threw it). The panel swallows the key's release, so the key itself is watched here, before every
   other listener. Once it is up: a bottle, flash or smoke goes back in the pouch, unused; a frag whose lever is gone is thrown, it is live.
   Its own early file: a window's capture listeners run in the order they were added. */
const EFC_HELD = { down: false, code: '' }; // the grenade key, as it really is
addEventListener('keydown', (e) => { if (keyCanon(e.code) === 'KeyG') { EFC_HELD.down = true; EFC_HELD.code = e.code; } }, true);
addEventListener('keyup', (e) => { if (e.code === EFC_HELD.code) { EFC_HELD.down = false; } }, true);
addEventListener('blur', () => { EFC_HELD.down = false; });
function efcHeldTick() {
  if (!EFC_HELD.code || EFC_HELD.down || PL.nadeQueued || !(PL.nadeState === 'pull' || PL.nadeState === 'cook')) return; // (code: never on a gamepad)
  if (PL.nadeFuse) { startThrow(); return; }
  PL.nadeState = null; PL.nadeQueued = false; VM.lowerTarget = PL.knifeOut ? 1 : 0; VM.lowerRate = 16;
}
efcOn('tick', efcHeldTick);
