/* LoYa S50, loading plan step 4: the shader programs of things only a raid adds are compiled on the loading screen, in the background, with the
   map's own (gpuCompileScene and gpuDryWarm, 01a-gpu.js). Before, they were compiled inside startMatch or in the raid's first frames: the
   loot containers, the crashed gunship, tracers, shot sparks and smoke, the raid kit's own guns and the body camera lens. Stand-ins with the
   raid's own materials and geometry hang in the scene, hidden, while mapCompile runs: it compiles hidden objects too, lit and unlit, and
   shadowWarm (09-game.js) takes their shadow programs from them. The late warm-up (89b) then finds everything ready. */
const EFC_SHADERWARM = { last: null };

/* Hidden stand-ins, one per material and geometry layout */
function efcShaderWarmGroup() {
  const g = new THREE.Group(), add = (geo, mat, shadow = true) => { const o = new THREE.Mesh(geo, mat); o.castShadow = shadow; o.receiveShadow = true; g.add(o); };
  g.name = 'efc shader warm'; g.visible = false;
  efcWmMats(); add(efcWmGeo('crate', false), EFC_WM.mat); add(efcWmGeo('crate', true), EFC_WM.matEmpty);
  if (EFC_GUNSHIP.wreck && typeof heliGeometry === 'function') {
    const H = heliGeometry(), M = efcGunshipMats();
    add(H.gBody, M.body); add(H.gDark, M.dark); add(H.gGlass, M.glass); add(M.box, M.dark); add(M.box, M.body); add(M.disc, M.soot, false);
  }
  return g;
}

const efcShaderWarmCompile = mapCompile;
// eslint-disable-next-line no-global-assign
mapCompile = async function (prog) {
  const id = MAPL.id; let world = null, guns = null;
  if (id === 'range' || efcCall('map:raidable', id)) {
    try {
      if (EFC_LAZY.started) await EFC_LAZY.promise; // the kit's guns need the lazy gun pack
      if (Settings.efcShotFx !== false && FX) { efcStreakMesh(); efcSmokePool(); } // they stay in the scene, empty
      if (efcTracersOn()) efcTracerMesh();
      world = efcShaderWarmGroup(); scene.add(world);
      guns = new THREE.Group(); guns.name = 'efc shader warm guns'; guns.visible = false;
      for (const key of efcStartWarm().keys) { const m = VM.models[key].group; if (!m.parent) guns.add(m); }
      vmScene.add(guns);
    } catch (e) { console.warn('efcShaderWarm', e); }
  }
  try { await efcShaderWarmCompile(prog); } finally {
    if (world) scene.remove(world); // materials and geometries are the raid's own: kept
    if (guns) { guns.clear(); vmScene.remove(guns); }
  }
  if (!world || COARSE || GFX_SAFE) return;
  // the body camera lens (62-efc-lens.js) joins the image chain only in a raid
  if (Settings.efcLens !== false) {
    EFC_LENS.pass ??= new EFCLensPass();
    const P = EFC_LENS.pass, screen = P.renderToScreen;
    if (!composer.passes.includes(P)) await gpuDryWarm(() => { P.renderToScreen = true; try { P.render(renderer, composer.writeBuffer, composer.readBuffer); } finally { P.renderToScreen = screen; renderer.setRenderTarget(null); } });
  }
  EFC_SHADERWARM.last = { map: id, programs: renderer.info.programs.length };
};
