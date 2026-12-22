/* LoYa: how the people of the place feel, seen in the raid (GREATEST.md W15; the rules are the island's, island/loya/moods.js). op.mood is one
   of 'shut', 'afraid', 'watching', 'with', 'ready', or null where nobody lives. Small things on the walls only, and nothing that can be used:
   with you, a few strips of green cloth hung out; ready to rise, many more; afraid or shut, the Occupier's notices pasted up. A place that is
   watching shows nothing. That its people fight beside you is op.volunteers (98-efc-loya-allies.js).
   The walls are found on the map itself (efcMoodWalls), so every map can show them. Two draws at most. Service 'moods:shown' for tests. */
const EFC_MOOD = {
  cloth: { with: 9, ready: 22 }, paper: { afraid: 10, shut: 20 }, // how many
  apart: 5, // m between two of them
  words: { shut: 'Doors shut', afraid: 'Afraid', watching: 'Watching', with: 'With you', ready: 'Ready to rise' },
  mesh: null, at: [],
};
const EFC_MOOD_WALLS = /^(plaster|stone|brick|concrete|ashlar|adobe|chaux|limewash|drystone|crepi|enduit)/, EFC_MOOD_MAP = { simoun: { walls: /^metal/, top: 1.95 } }; // (its boulders are stone and concrete to a ray, so there: the huts and wagons of sheet metal, about 2 m high)

/* Bare outside walls beside ground people walk on: [{ x, y (the ground), z, nx, nz }], n of them, w x (y0..y1) m of flat wall each */
function efcMoodWalls(n, w, y0, y1, seed) {
  const own = EFC_MOOD_MAP[CURMAP.id], walls = own ? own.walls : EFC_MOOD_WALLS, wall = (m) => walls.test(m);
  const out = [], rng = efcRng(seed), N = NAV.nx ? NAV.nx.length : 0, S4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let k = 0; k < 6000 && out.length < n && N; k++) {
    const i = Math.floor(rng() * N); if (NAV.comp[i] !== NAV.mainComp) continue;
    const x = NAV.nx[i], y = NAV.ny[i], z = NAV.nz[i]; if (out.some((o) => hyp(o.x - x, o.z - z) < EFC_MOOD.apart)) continue;
    const [dx, dz] = S4[Math.floor(rng() * 4)], h = rayWorld(x, y + 1.6, z, dx, 0, dz, 3.5, 2); if (!h || h.t < 0.4 || !wall(h.m)) continue;
    const d = h.t; if (rayWorld(x, y + 1.7, z, 0, 1, 0, 30, 2)) continue; // under a roof
    let flat = true;
    for (const a of [-w / 2 - 0.08, 0, w / 2 + 0.08]) for (const b of [y0 - 0.05, (y0 + y1) / 2, y1 + 0.05]) {
      const q = flat && rayWorld(x + dz * a, y + b, z + dx * a, dx, 0, dz, d + 0.5, 2); if (!q || Math.abs(q.t - d) > 0.015 || !wall(q.m)) flat = false;
    }
    if (flat) out.push({ x: x + dx * d, y, z: z + dz * d, nx: -dx, nz: -dz });
  }
  return out;
}
/* A strip of cloth on two nails, its foot a little off the wall: w x h m, hung from the top edge, in soft folds */
function efcMoodClothGeo(w, h) {
  const g = new THREE.PlaneGeometry(w, h, 8, 6), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) / w + 0.5, v = 0.5 - P.getY(i) / h; // v: 0 at the top
    P.setXYZ(i, P.getX(i) * (1 - 0.1 * v), -v * h - 0.05 * Math.sin(u * Math.PI) * (1 - v), 0.025 + v * 0.035 + Math.sin(u * 13) * 0.012 * (0.4 + v));
  }
  g.computeVertexNormals(); return g;
}
/* The Occupier's notice: his black bar, his red, lines of his own runes */
function efcMoodPaperTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 180; const g = c.getContext('2d'), rng = efcRng(9);
  g.fillStyle = '#cfc8b4'; g.fillRect(0, 0, 128, 180); g.fillStyle = '#17150f'; g.fillRect(8, 9, 112, 22); g.fillStyle = '#8c231b'; g.fillRect(8, 36, 112, 7);
  g.strokeStyle = '#2a2720'; g.lineWidth = 2;
  for (let y = 56; y < 150; y += 13) for (let x = 12; x < 112 - rng() * 30; x += 9) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 8); g.moveTo(x, y + 8 * Math.round(rng() * 2) / 2); g.lineTo(x + 5, y + 8 * Math.round(rng() * 2) / 2); g.stroke(); }
  g.fillStyle = '#8c231b'; g.fillRect(92, 154, 18, 18);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
function efcMoodClear() {
  const S = EFC_MOOD, m = S.mesh; S.mesh = null; S.at = []; if (!m) return;
  scene.remove(m); m.geometry.dispose(); m.dispose(); // the materials stay from raid to raid, with their shaders
}
function efcMoodMat(cloth) {
  const M = EFC_MOOD.mats ??= {};
  return cloth ? M.cloth ??= new THREE.MeshStandardMaterial({ color: 0x1b4d30, roughness: 0.95, side: THREE.DoubleSide }) : M.paper ??= new THREE.MeshStandardMaterial({ map: efcMoodPaperTex(), color: 0xa8a59c, roughness: 1 });
}
function efcMoodMesh(geo, cloth, n) {
  const M = new THREE.InstancedMesh(geo, efcMoodMat(cloth), n); M.name = 'town mood'; M.receiveShadow = true; M.frustumCulled = false;
  M.userData.noPrepass = true; // repeated pieces need a depth shader of their own there
  if (cloth) M.setColorAt(0, new THREE.Color(1, 1, 1));
  return M;
}
efcRaidWarm((W) => { // built on the loading screen
  const S = EFC_MOOD, op = EFC_LOYA_RAID.op, k = op && !op.quick && (S.cloth[op.mood] ? 'cloth' : S.paper[op.mood] ? 'paper' : ''); if (!k) return;
  S.warm ??= {}; W.object(S.warm[k] ??= efcMoodMesh(new THREE.PlaneGeometry(0.4, 0.56), k === 'cloth', 1));
});
function efcMoodShow(mood, seed) {
  const S = EFC_MOOD; efcMoodClear();
  const cloth = S.cloth[mood] | 0, paper = S.paper[mood] | 0; if (!cloth && !paper) return;
  const top = (EFC_MOOD_MAP[CURMAP.id] || {}).top || 2.75, drop = top - 1.55; // the cloth's top edge, and how far it hangs
  const at = cloth ? efcMoodWalls(cloth, 0.6, Math.min(1.5, top - 0.9), top, seed) : efcMoodWalls(paper, 0.42, 1.25, 1.85, seed); if (!at.length) return;
  const geo = cloth ? efcMoodClothGeo(0.56, Math.max(0.8, drop)) : new THREE.PlaneGeometry(0.4, 0.56).translate(0, 0, 0.012);
  const M = efcMoodMesh(geo, !!cloth, at.length), o = new THREE.Object3D(), rng = efcRng(seed + 1);
  at.forEach((p, i) => {
    o.position.set(p.x, p.y + (cloth ? top - 0.03 : 1.55), p.z); o.rotation.set(0, Math.atan2(p.nx, p.nz), cloth ? 0 : (rng() - 0.5) * 0.09, 'YXZ'); o.scale.set(1, cloth ? 0.85 + rng() * 0.15 : 1, 1); o.updateMatrix(); M.setMatrixAt(i, o.matrix);
    if (cloth) M.setColorAt(i, new THREE.Color().setHSL(0, 0, 0.75 + rng() * 0.25));
  });
  scene.add(M); S.mesh = M; S.at = at;
}
efcOn('raid:begin', () => {
  const L = EFC_LOYA_RAID, op = L.op;
  if (op && op.mood && !op.quick && !op.loadout && !L.result && !MATCH.online && !efcCall('intro:active')) efcMoodShow(op.mood, (Number(op.seed) >>> 0) || 1); else efcMoodClear();
});
efcOn('match:left', efcMoodClear);
efcProvide('moods:shown', () => ({ kind: EFC_MOOD.mesh ? (EFC_MOOD.mesh.material.map ? 'paper' : 'cloth') : '', n: EFC_MOOD.at.length }));
