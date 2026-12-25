/* LoYa S50, loading plan step 4: the shader programs of things only a raid adds are compiled on the loading screen, in the background, with the
   map's own (gpuCompileScene and gpuDryWarm, 01a-gpu.js). Before, they were compiled inside startMatch or in the raid's first frames: the
   loot containers, the crashed gunship, tracers, shot sparks and smoke, the raid kit's own guns and the body camera lens. Stand-ins with the
   raid's own materials and geometry hang in the scene, hidden, while mapCompile runs: it compiles hidden objects too, lit and unlit, and
   shadowWarm (09-game.js) takes their shadow programs from them. The late warm-up (89b) then finds everything ready. */
const EFC_SHADERWARM = { last: null, more: [] };
/* For files that bring something of their own into a raid after deploy (a vehicle, a rocket, a gun out of a crate): fn(W) runs on the loading
   screen of every raid map, before the shaders compile. W.map: the map's id. W.vehicles: this raid brings vehicles and the RPG. W.mesh(geometry, material): a stand-in, hidden, with the thing's own
   geometry and material. W.object(object): an object already built and not in the scene yet (it is put back as it was). W.gun(key): a gun to hold,
   built and measured (89d). Building the geometry and materials inside fn is the point: they must be the ones the raid then uses. */
/* The convoy ambush, its intro, a town defence (98d-efc-loya-defence.js), armour in a town (97l-efc-loya-armour.js) */
function efcRaidVehicles(id) { return efcConvoyMap(id) || efcDefWant() || !!efcArmWant(id); }
function efcRaidWarm(fn) { EFC_SHADERWARM.more.push(fn); }
function efcRaidWarmRun(g) {
  const guns = [], W = {
    map: MAPL.id, vehicles: efcRaidVehicles(MAPL.id),
    mesh: (geo, mat) => { const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; g.add(o); },
    object: (o) => { if (o && !o.parent) g.add(o); },
    gun: (key) => guns.push(key),
  };
  for (const fn of EFC_SHADERWARM.more) try { fn(W); } catch (e) { console.warn('efcRaidWarm', e); }
  efcEmit('raid:warm', W); // the same, for files that come before this one
  EFC_SHADERWARM.guns = guns.filter((k) => WEAPONS[k]);
}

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
      world = efcShaderWarmGroup(); efcRaidWarmRun(world); scene.add(world);
      guns = new THREE.Group(); guns.name = 'efc shader warm guns'; guns.visible = false;
      for (const key of efcStartWarm().keys) { const m = VM.models[key].group; if (!m.parent) guns.add(m); }
      if (!NADE_RIG.g) initNadeRig(); // the hand with a grenade or a lit bottle: the engine builds it on the raid's first picture
      vmScene.add(guns);
    } catch (e) { console.warn('efcShaderWarm', e); }
  }
  // the body camera lens (62-efc-lens.js) joins the image chain only in a raid
  if (world && !COARSE && !GFX_SAFE && Settings.efcLens !== false) {
    const P = EFC_LENS.pass ??= new EFCLensPass();
    if (!composer.passes.includes(P)) GPUD.dry.push(() => { const screen = P.renderToScreen; P.renderToScreen = true; try { P.render(renderer, composer.writeBuffer, composer.readBuffer); } finally { P.renderToScreen = screen; renderer.setRenderTarget(null); } });
  }
  try { await efcShaderWarmCompile(prog); } finally {
    if (world) { scene.remove(world); world.clear(); } // materials and geometries are the raid's own: kept
    if (guns) { guns.clear(); vmScene.remove(guns); }
  }
  if (world && !COARSE && !GFX_SAFE) EFC_SHADERWARM.last = { map: id, programs: renderer.info.programs.length };
};
