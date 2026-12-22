/* LoYa: taking a one-off soldier model out of the world (the range's developer, the camp's people, the townspeople of a scouting walk).
   The body's shapes and materials are shared by every soldier and stay. What each model owns is its skeleton's bone texture, which the
   graphics card keeps until it is told to let go: left alone, every scouting walk and every visit to the camp added one per person. */
function efcSoldierDrop(M) {
  if (!M || !M.root) return;
  scene.remove(M.root);
  if (typeof EFC_LOYA_HEAD !== 'undefined') EFC_LOYA_HEAD.soldiers.delete(M);
  const done = new Set();
  M.root.traverse((o) => { const s = o.isSkinnedMesh && o.skeleton; if (s && !done.has(s)) { done.add(s); s.dispose(); } });
}
