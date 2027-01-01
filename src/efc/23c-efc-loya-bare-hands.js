/* LoYa: no gun left. Drop or unequip your only gun in a raid and your hands are empty (10-efc-raidkit.js: EFC_KIT.bare); the engine's
   stand-in is never raised, fired, aimed, loaded or checked. The knife, grenades, healing and the rocket launcher work as always, and any gun you
   equip comes up at once. A scout without a gun has his own rules (99d). Test: tools/dev/efc/test-loya-bare-hands.mjs */
function efcBareHands() { return EFC_KIT.bare && efcRaidLive() && !EFC_SCT.on && PL.ent.arms.cur === 0 && !PL.knifeOut; }
const efcBareInput0 = efcDownedInput;
efcDownedInput = function (e, I) {
  if (efcBareInput0(e, I)) return true;
  if (e !== PL.ent || !efcBareHands()) return false;
  if ((I.firePressed || PL.queued) && !PL.nadeState) hudMsg('You have no gun', 'none', 1.5);
  I.fire = I.firePressed = I.ads = false; PL.queued = PL.held = PL.runShot = PL.adsWant = false; PL.reload = null;
  if (!(PL.knifeT > 0) && !PL.nadeState) VM.lowerTarget = 1;
  return false;
};
const efcBareCheck0 = efcRaidMagCheckReady;
efcRaidMagCheckReady = function () { return !efcBareHands() && efcBareCheck0(); };
efcOn('tick', () => { const h = $('hud'); if (h) hudCls(h, 'efc-bare', efcBareHands()); });
efcOn('match:left', () => { EFC_KIT.bare = false; const h = $('hud'); if (h) h.classList.remove('efc-bare'); });
efcOn('ui:init', () => {
  const st = document.createElement('style'); st.textContent = '#hud.efc-bare :is(#efcOsdBR:not(.efcb-way), #efcOsdTL, .ammo) { visibility: hidden !important; }'; document.head.appendChild(st);
});
