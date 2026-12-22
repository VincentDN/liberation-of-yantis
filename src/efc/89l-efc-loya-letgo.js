/* LoYa: memory does not climb over an evening of raids (GREATEST.md W52). The engine lets go of a map when it leaves it, but what was made beside
   the map stayed: the shapes of every gun ever met (three to five MB each with their copy on the graphics card, once per set of attachments, so
   without an end), the small things' joined points (89j) and the sound takes decoded during a raid (sfxSleep, 05a-sfx.js).
   All of it happens in mapUnload, between two maps, never during a raid. A gun let go is built again on the loading screen that needs it (89d). */
const EFC_LETGO = { guns: 24, turn: 0, used: new Map() }; // guns: how many stay built from one map to the next

/* The guns still in somebody's hands, or in the player's classes (built at boot for the menus) */
function efcLetGoHeld() {
  const held = new Set(), add = (k) => { if (k) held.add(k); };
  for (const i of classIds()) for (const d of classWeapons(i)) add(d.key);
  add(VM.curDef && VM.curDef.key); add(KC.body && KC.body.gunKey);
  for (const M of EFC_LOYA_HEAD.soldiers) add(M.gunKey);
  for (const e of entities) { add(e.weapon && e.weapon.key); if (e.model) { add(e.model.gunKey); for (const k in e.model.guns || {}) add(k); } }
  for (const d of DROP.list) add(d.def.key);
  return held;
}
/* Beyond EFC_LETGO.guns, the guns whose last raid is the longest ago go: hand model, world model, resting place on the ground, measured hands */
function efcLetGoGuns() {
  const L = EFC_LETGO, held = efcLetGoHeld(), raid = new Set((EFC_GUNWARM.last && EFC_GUNWARM.last.keys) || []); L.turn++;
  const all = new Set([...Object.keys(VM.models), ...Object.keys(WORLD_GUN_GEO)]);
  for (const k of all) if (!L.used.has(k) || held.has(k) || raid.has(k)) L.used.set(k, L.turn);
  for (const k of L.used.keys()) if (!all.has(k)) L.used.delete(k);
  const go = [...all].filter((k) => !held.has(k)).sort((a, b) => L.used.get(a) - L.used.get(b)).slice(0, Math.max(0, all.size - L.guns));
  for (const k of go) {
    const m = VM.models[k], G = WORLD_GUN_GEO[k];
    if (m) m.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); });
    if (G) for (const lv of ['hi', 'lo']) for (const g of [...Object.values(G[lv]), ...Object.values(G.mag[lv])]) if (g) g.dispose(); // the thinned ones (89g) go with them; the magazine is a piece of its own (W103: it stayed)
    for (const cache of [VM.models, WORLD_GUN_GEO, DROP.models, GRIP_SHAPES, L_FRAMES]) delete cache[k];
    L.used.delete(k);
  }
  return go;
}
const efcLetGoUnload = mapUnload;
mapUnload = function () { // eslint-disable-line no-global-assign
  efcLetGoUnload();
  efcSmallClear(); efcSceneMapCheck(); PRAY.b = null; // joined pieces (89j, 89i); the last thing a ray met holds on to its map
  sfxSleep();
  try { efcLetGoGuns(); } catch (e) { console.warn('efcLetGo', e); }
};
