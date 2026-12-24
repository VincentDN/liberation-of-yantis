/* LoYa: the hideout's beam (docs/loya/YANTIS.md hook 13, GREATEST.md W14): the camp carves the name of every fighter who died for good into a
   timber beam, with their home and the day. It crosses the room overhead between the spawn and the firing line, on two posts at the walls,
   its face to whoever walks in; bare while nobody has died. Read from the campaign save (band.fallen, island/loya/fallen.js), first to last.
   The letters are the wall texts' own strokes (66-efc-range-script.js), cut with a knife. Nothing on it explains itself, and it counts nothing.
   Overhead and behind the firing line: no hit box, no collision, never in the line of fire.
   The camp you walk through (98j-efc-loya-home-people.js) hangs the same beam under the lodge's gallery: efcBeamMake. */
const EFC_BEAM = { z: 9.6, y0: 3.25, y1: 3.97, deep: 0.3, post: 0.26, px: 150, cols: 4, rows: 2, most: 32, meshes: [] };
function efcBeamNames() {
  const c = !EFC_SLICE && efcLoyaRead(EFC_LOYA_KEYS.campaign), L = c && c.band && c.band.fallen;
  const all = (Array.isArray(L) ? L : []).filter((f) => f && typeof f.name === 'string'), out = [], by = new Map();
  for (const f of all) { // past what can be read, the volunteers of a large battle (99ze) stand together: "7 from Marezha, day 12"
    const k = f.how === 'battle' && all.length > EFC_BEAM.most ? `${f.day}|${f.homeName}` : ''; if (!k) { out.push(f); continue; }
    if (by.has(k)) by.get(k).n++; else { const o = { n: 1, day: f.day, from: f.homeName }; by.set(k, o); out.push(o); }
  }
  return out.map((f) => f.n ? [`${f.n} from ${f.from || 'the island'}`, `day ${f.day | 0}`] : [f.name, `${f.homeName ? f.homeName + ' · ' : ''}day ${f.day | 0}`]);
}
/* Old oak: long grain, a few knots and splits; seeded, so it is the same beam on every visit */
function efcBeamWood(g, W, H, seed) {
  const R = rngOf(seed); g.fillStyle = '#6b4c30'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < H * 1.6; i++) {
    const y = R.range(0, H), a = R.range(0, W), w = R.range(W * 0.1, W * 0.6); g.strokeStyle = R.range(0, 1) < 0.55 ? 'rgba(48,30,16,.2)' : 'rgba(166,126,84,.16)'; g.lineWidth = R.range(0.6, 2.2);
    g.beginPath(); g.moveTo(a, y); g.bezierCurveTo(a + w * 0.3, y + R.range(-3, 3), a + w * 0.6, y + R.range(-3, 3), a + w, y); g.stroke();
  }
  for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(28,17,9,.55)'; g.lineWidth = R.range(1, 2.4); const x = R.range(0, W), y = R.range(H * 0.05, H * 0.95); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R.range(60, 260), y + R.range(-4, 4)); g.stroke(); }
}
/* One line of carving: the cut in shadow, its lower lip in the light */
function efcBeamCut(g, text, x, y, s, seed) {
  const T = [...text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')];
  for (const [dy, ink, w] of [[0.32, 'rgba(226,192,146,.9)', 1.05], [0, 'rgba(14,7,3,1)', 1.15]]) {
    g.lineWidth = s * w; g.strokeStyle = g.fillStyle = ink; g.lineCap = g.lineJoin = 'round';
    T.forEach((ch, i) => { if (ch === '·') { g.beginPath(); g.arc(x + (i * 6 + 2.5) * s, y + (3.5 + dy) * s, s * 0.7, 0, TAU); g.fill(); return; } const rows = efcGlyphOf(ch, 'l'); if (rows) efcGlyphDraw(g, rows, x + i * 6 * s, y + dy * s, s, seed + i * 131); });
  }
}
function efcBeamTex(names, width, height, rows = EFC_BEAM.rows) {
  const B = EFC_BEAM, W = Math.round(width * B.px), H = Math.round(height * B.px), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); efcBeamWood(g, W, H, 77);
  // four across, `rows` down; more names than that are cut smaller
  let cols = B.cols; while (cols * rows < names.length) { if (cols / rows > 2) rows++; else cols++; }
  const cw = (W - 80) / cols, rh = (H - 10) / rows;
  names.forEach(([name, line], i) => {
    const x = 40 + (i % cols) * cw, y = 5 + Math.floor(i / cols) * rh, s = Math.min((rh * 0.86) / 13.6, (cw - 24) / 6 / name.length, (cw - 24) / 6 / line.length / 0.68);
    efcBeamCut(g, name, x, y + rh * 0.08, s, 11 + i * 977); efcBeamCut(g, line, x, y + rh * 0.08 + s * 8.6, s * 0.68, 23 + i * 977);
  });
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  return t;
}
/* The beam itself, w by h and `deep` thick, centred on (x, y, z) with its carved face towards -z: [timber, face], added to grp; rows: lines of names before they are cut smaller */
const efcBeamTimber = () => new THREE.MeshStandardMaterial({ color: 0x4f3823, roughness: 0.95, metalness: 0 });
function efcBeamAdd(grp, geo, mat, x, y, z, name) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.name = name; m.castShadow = m.receiveShadow = true; grp.add(m); return m; }
function efcBeamMake(grp, names, w, h, deep, x, y, z, rows) {
  const body = efcBeamAdd(grp, new THREE.BoxGeometry(w, h, deep), efcBeamTimber(), x, y, z, 'beam');
  const face = efcBeamAdd(grp, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: efcBeamTex(names, w, h, rows), roughness: 0.95, metalness: 0 }), x, y, z - deep / 2 - 0.004, 'beam names');
  face.rotation.y = Math.PI; face.castShadow = false; face.userData.names = names;
  return [body, face];
}
function efcBeamDrop(meshes) { for (const m of meshes) { m.geometry.dispose(); for (const k of [].concat(m.material)) { if (k.map) k.map.dispose(); k.dispose(); } } }
/* Called from efcRangeGunsBuild (66-efc-range.js) each time the range is laid out */
function efcRangeBeamBuild(grp) {
  const B = EFC_BEAM; efcBeamDrop(B.meshes); B.meshes = [];
  try {
    const W = EFC_RANGE_W;
    B.meshes = efcBeamMake(grp, efcBeamNames(), W * 2, B.y1 - B.y0, B.deep, 0, (B.y0 + B.y1) / 2, B.z); B.face = B.meshes[1]; // turned to the spawn side
    for (const s of [-1, 1]) B.meshes.push(efcBeamAdd(grp, new THREE.BoxGeometry(B.post, B.y0, B.deep * 0.8), efcBeamTimber(), s * (W - B.post / 2), B.y0 / 2, B.z, 'beam post'));
  } catch (e) { console.error('[efc] range: no beam', e); }
}
