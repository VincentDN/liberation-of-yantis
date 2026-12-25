/* LoYa: nothing is sent to the graphics card for the first time in the middle of a fight. three.js uploads a thing's points at the first picture that shows it:
   the player turned round, five men with their guns came into view, and 250 buffers (7 MB) went in one picture. Here everything the raid has, shown or not (the
   full guns of men still far away, their gear, grass, lamps), goes at the end of startMatch, while the picture still stands. Each geometry hangs once on a stand-in
   with one plain material, drawn into one dot with the draw calls empty: three.js then uploads all of its points, and nothing is really drawn.
   Switched off since 25 Dec: on Vincent's PC the slowest pictures were no shorter with it and the average rather longer (Suburbs live 8.5 against 7.75 ms a picture),
   with twice as many geometries on the card. EFC_FIRSTSEEN.off = false to try it again. */
const EFC_FIRSTSEEN = { off: true, last: null, seen: new WeakSet(), maps: ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap'] };
function efcFirstSeenDraw(geos, tex) {
  const E = EFC_FIRSTSEEN, bag = new THREE.Scene(); bag.matrixAutoUpdate = false;
  E.mat ||= new THREE.MeshBasicMaterial(); E.cam ||= new THREE.OrthographicCamera(); E.rt ||= new THREE.WebGLRenderTarget(1, 1);
  for (const g of geos) { const m = new THREE.Mesh(g, E.mat); m.frustumCulled = false; m.matrixAutoUpdate = false; bag.children.push(m); m.parent = bag; }
  const gl = renderer.getContext(), nop = () => {}, own = {}, names = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'], rt = renderer.getRenderTarget(), sm = renderer.shadowMap, asked = sm.needsUpdate, at = renderer.info.autoReset;
  for (const n of names) { own[n] = Object.prototype.hasOwnProperty.call(gl, n) ? gl[n] : null; gl[n] = nop; }
  sm.needsUpdate = false; renderer.info.autoReset = false;
  try { renderer.setRenderTarget(E.rt); renderer.render(bag, E.cam); for (const t of tex) renderer.initTexture(t); } finally {
    for (const n of names) if (own[n]) gl[n] = own[n]; else delete gl[n];
    renderer.setRenderTarget(rt); sm.needsUpdate = asked; renderer.info.autoReset = at; bag.children.length = 0;
  }
}
function efcFirstSeen() {
  const E = EFC_FIRSTSEEN; if (E.off || COARSE || EFC_CORE2.worker || GFX_SAFE || !renderer || gpuLostNow()) return;
  const t0 = performance.now(), geos = new Set(), tex = new Set();
  for (const root of [scene, vmScene]) root.traverse((o) => {
    if (!o.geometry || !(o.isMesh || o.isPoints)) return; const u = o.userData;
    for (const g of [o.geometry, u.gunWhole, ...[u.lite, u.efcAll, u.efcOwn].flat()]) if (g && g.isBufferGeometry && !E.seen.has(g) && g.attributes.position && !Object.keys(g.morphAttributes).length) geos.add(g); // (what he is drawn with at other distances: 89g, 89o)
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) for (const k of E.maps) { const t = m[k]; if (t && t.isTexture && t.image && t.version > 0 && !t.isRenderTargetTexture && !E.seen.has(t)) tex.add(t); }
  });
  efcFirstSeenDraw(geos, tex);
  for (const x of geos) E.seen.add(x); for (const x of tex) E.seen.add(x);
  let mb = 0; for (const g of geos) for (const k in g.attributes) mb += (g.attributes[k].array?.byteLength || 0) / 1048576;
  E.last = { geometries: geos.size, mb: Math.round(mb), textures: tex.size, ms: Math.round(performance.now() - t0) };
}
const efcFirstSeenStart = startMatch;
// eslint-disable-next-line no-global-assign
startMatch = function (...a) { const r = efcFirstSeenStart.apply(this, a); try { if (efcRaidMode() && MATCH.state === 'playing') efcFirstSeen(); } catch (e) { console.warn('efcFirstSeen', e); } return r; };
/* Its one shader program is made on the loading screen, in the background with the others */
const efcFirstSeenCompile = mapCompile;
// eslint-disable-next-line no-global-assign
mapCompile = async function (prog) {
  await efcFirstSeenCompile(prog); if (EFC_FIRSTSEEN.off || COARSE || GFX_SAFE || EFC_CORE2.worker || !efcCall('map:raidable', MAPL.id)) return;
  try { const g = EFC_FIRSTSEEN.dot ||= new THREE.PlaneGeometry(1, 1); await gpuDryWarm(() => efcFirstSeenDraw([g], [])); } catch (e) { console.warn('efcFirstSeen', e); }
};
