/* Tractor, pickup, statue and farm animals (made for us in Magnific, 23 Dec 2026) standing on the maps: scenery, nothing here moves. */

/* Baked by tools/dev/loya/build-village-props.py into assets/scenery/loya-village.glb: one part each, standing on y 0, nose to +z, one
   picture for all. They are added after a map's own build, on spots that are open there, and draw nothing from the map's random numbers, so
   no plant, wall or post moves because of them. One mesh per kind and map (instanced). Without the file (offline, failed) the map simply
   has none, and no collision box either. cols: boxes [x0, x1, y0, y1, z0, z1] in the model's own space; the hen and the dog have none that stops a walker's shot. */
const EFC_VPROP = {
  file: 'loya-village', state: '', parts: null, map: null, m: null, off: false, built: null,
  get mat() { if (!this.m && this.map) { this.m = csmMaterial(volumeLit(new THREE.MeshStandardMaterial({ map: this.map, roughness: 0.9, metalness: 0 }))); this.m.userData.efcKeep = true; } return this.m; }, // in the map's own sun and baked light
};
const EFC_VPROP_KINDS = {
  tractor: { cols: [[-0.95, 0.95, 0, 1.5, -1.7, -0.25], [-0.45, 0.45, 0.3, 1.6, -0.25, 1.6], [-0.85, 0.85, 0, 0.8, 0.85, 1.55]], m: 'metal', tilt: 1 },
  pickup: { cols: [[-0.94, 0.94, 0.3, 1.1, -2.2, 2.2], [-0.8, 0.8, 1.1, 1.85, -0.2, 0.95]], m: 'metal', tilt: 1 },
  statue: { cols: [[-0.9, 0.9, 0, 0.4, -0.8, 0.8], [-0.62, 0.62, 0.4, 1.7, -0.6, 0.6], [-0.4, 0.4, 1.7, 4.1, -0.3, 0.3]], m: 'concrete' },
  donkey: { cols: [[-0.24, 0.24, 0, 1.15, -0.6, 0.5]], m: 'dirt' },
  goat: { cols: [[-0.18, 0.18, 0, 0.75, -0.42, 0.4]], m: 'dirt' },
  dog: { cols: [] }, hen: { cols: [] },
};
/* Per map: [kind, x, z, yaw (0: nose to +z), size (1)] */
const EFC_VPROP_AT = {
  village: [ // the vineyard's tractor, a pickup off the lane, the market's donkey, goats behind the west houses, hens in the east garden
    ['tractor', -24, -22.5, 1.9], ['pickup', 18.5, -12, 0.35], ['donkey', 13.8, 7, -1.2], ['goat', -22, 8.5, 2.4], ['goat', -23.2, 10, 0.6, 0.94], ['goat', -22, 11, -1.9, 0.8],
    ['dog', -2, 9.5, 2.2], ['hen', 26, -4.5, 0.4], ['hen', 27, -1.5, -2.3, 0.94], ['hen', 25.5, -1.5, 1.8, 1.05]],
  roadblock: [ // the walled farm
    ['tractor', 50, 16, 2.7], ['donkey', 46, 15, 0.75], ['hen', 40, 19.5, 0.9], ['hen', 41, 19.5, -2, 0.94], ['hen', 40, 20.5, 2.6, 1.05], ['dog', 36.5, 10.5, 2.8], ['pickup', -29.5, -12, 1.35]],
  convoy: [ // the farm south of the pass
    ['tractor', -11, -34.5, 0.5], ['donkey', -6.5, -37, -0.2], ['goat', -28.5, -31.5, 2], ['goat', -28.5, -34.5, 0.7, 0.88], ['hen', -21.5, -37.5, 0.5], ['hen', -20.5, -37.5, -1.7, 0.94], ['dog', -19.5, -29.5, 0.3]],
  forest: [['pickup', -18.5, -38, 0.5], ['donkey', -30.5, -35, 2.9], ['dog', -34, -38, 0.6]], // the woodcutters' yard
  outpost: [['pickup', 41, -1, 1.7], ['goat', 36, 23.5, 1.2], ['goat', 38, 24, -2.2, 0.9], ['hen', 52.5, 8, 0.6], ['hen', 53.3, 7, -1.4, 0.94], ['dog', 41, 6, -2.4]], // Kastri's hamlet
  elatos: [['pickup', 72.6, -59.4, 1.2], ['goat', 50, -2, 0.8], ['goat', 52, -1, -2.2, 0.92], ['goat', 53.5, -2.6, 1.7, 0.8], ['dog', 50, 1, 2.6]], // the rebels' pickup at the valley exit, the shepherd's pen
  embruns: [['statue', -14, -17, -1.5708]], // the woman of the harbour looks out to sea
};
function efcVpropPlace(id) {
  const P = EFC_VPROP, list = EFC_VPROP_AT[id]; P.built = null;
  if (!list || P.off || P.state !== 'ready' || (typeof EFC_HOME !== 'undefined' && EFC_HOME.on)) return; // the camp dresses its own yard (98m)
  const by = {}, up = new V3(0, 1, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion(), t = new THREE.Quaternion(), n = new V3();
  for (const it of list) (by[it[0]] || (by[it[0]] = [])).push(it);
  P.built = [];
  for (const kind of Object.keys(by)) {
    const K = EFC_VPROP_KINDS[kind], mesh = new THREE.InstancedMesh(P.parts[kind].clone(), P.mat, by[kind].length); // a copy: unloading the map frees its geometries, and a freed one no longer drew on the next map
    mesh.name = 'village ' + kind; mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
    mesh.userData.noPrepass = true; // repeated pieces need a depth shader of their own there
    by[kind].forEach(([, x, z, yaw, s = 1], i) => {
      const y = gy0(x, z);
      q.setFromAxisAngle(up, yaw);
      if (K.tilt) { const d = 0.9; n.set(gy0(x - d, z) - gy0(x + d, z), 2 * d, gy0(x, z - d) - gy0(x, z + d)).normalize(); q.premultiply(t.setFromUnitVectors(up, n)); }
      mesh.setMatrixAt(i, m.compose(new V3(x, y - 0.01, z), q, new V3(s, s, s)));
      if (K.cols.length) colShape(x, y, z, yaw, K.cols.map((b) => b.map((v) => v * s)), K.m);
      P.built.push({ kind, x, y, z });
    });
    mapAdd(mesh);
  }
}
/* After every other file has had its say in the map's build (83 to 94 wrap it too) */
efcOn('ui:init', () => {
  for (const id of Object.keys(EFC_VPROP_AT)) {
    const D = MAP_DEFS[id]; if (!D || !D.build) continue;
    const build0 = D.build; D.build = function () { const r = build0.apply(this, arguments); efcVpropPlace(id); return r; };
  }
});
(function efcVpropLoad() {
  const P = EFC_VPROP, url = efcGlbGunUrls()[P.file];
  if (!url || typeof THREE.GLTFLoader !== 'function') return;
  P.state = 'loading';
  new THREE.GLTFLoader().load(url, (f) => {
    const parts = {}; let map = null;
    f.scene.traverse((o) => { if (o.isMesh) { parts[o.name] = o.geometry; o.geometry.userData.efcKeep = true; map = o.material.map; } });
    if (!map || Object.keys(EFC_VPROP_KINDS).some((k) => !parts[k])) { P.state = 'failed'; console.error('[efc] village props: a part is missing'); return; }
    map.anisotropy = 4; map.userData.efcKeep = true;
    P.parts = parts; P.map = map; P.state = 'ready';
  }, undefined, (e) => { P.state = 'failed'; console.warn('[efc] village props: ' + (e && e.message)); });
})();
