/* LoYa S50 #3: work the first raid frame did for the first time, done when the deploy screen shows instead (the screen is still, or LoYa's
   auto-deploy has not clicked yet): the player's raid guns as first-person models (vmGunModel) and their support-hand frame (lHandFrame,
   about 85 ms per gun: it samples the gun mesh under the palm). The guns come from the same loadout 'raid:kit' will hand over, read without
   taking it out of the stash (efcStartWarmArms). Engine caches keep the results (VM.models, L_FRAMES): giveLoadout finds them ready. */
const EFC_STARTWARM = { last: null };

/* Weapon ids or defs the raid kit will give, without side effects (mirrors efcRaidKit, 22-efc-stash.js); null when unknown */
function efcStartWarmArms() {
  if (typeof efcStash !== 'function' || typeof efcFreeKit !== 'function') return null;
  const st = efcStash(); if (!st) return null;
  const free = st.freeKit === true || !efcHasWeapon(efcInvAll(st.loadout));
  const w = efcCall('inv:weapons', free ? efcFreeKit() : efcInvSanitize(st.loadout));
  return Array.isArray(w) && w.length ? w : null;
}
/* Builds and measures; returns { keys, ms } (also kept in EFC_STARTWARM.last for tests and the perf log) */
function efcStartWarm(arms) {
  const t0 = performance.now(), keys = [];
  for (const w of arms || efcStartWarmArms() || []) {
    const def = typeof w === 'string' ? WEAPONS[w] : w; if (!def || !def.key) continue;
    if (!VM.models[def.key]) VM.models[def.key] = vmGunModel(def.key);
    if (typeof efcSightCalApply === 'function') efcSightCalApply(VM.models[def.key], def.key);
    lHandFrame(VM.models[def.key]); keys.push(def.key);
  }
  return (EFC_STARTWARM.last = { keys, ms: +(performance.now() - t0).toFixed(1) });
}

efcOn('ui:screen', (name) => {
  if (name !== 'deploy' || typeof UI === 'undefined' || !UI.flow || !UI.flow.raid || UI.flow.online) return;
  try { efcStartWarm(); } catch (e) { console.warn('efcStartWarm', e); }
});
