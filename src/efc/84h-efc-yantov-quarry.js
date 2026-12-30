/* Tephra re-dressed as Yantov's Quarry Outskirts (ROADMAP S56): a limestone quarry and works yard on the hills south of the capital. */
/* The engine's research station (02yg-tephra-kit.js, 02yh-tephra.js) keeps its layout, collisions, nav and spawns. Around its build this
   file swaps the house colours (limewash, limestone, terracotta), the ground (pale gravel and packed earth instead of ash), every painted
   text (English words in the Yantis script, nothing Icelandic or French left), the light (a clear summer morning, no eruption), and the
   land: instead of the volcano, a stepped limestone face round the west and south, dry scrub on the hills and the city below to the north
   (84-efc-yantov.js). The small hooks in 02yh ask efcYqOn(). window.EFC_TEPHRA_VOLCANO = true keeps the old volcano (hidden again). */
const EFC_YQ = {
  on: !(typeof window !== 'undefined' && window.EFC_TEPHRA_VOLCANO === true),
  // name assumed on 22 Dec (Vincent: "assume an answer"); easy to change here
  name: 'Yantov Quarry', tag: 'Quarry outskirts', desc: 'The limestone quarry on the hills south of Yantov. The capital was cut out of this rock, and the Occupier holds the works.',
  // where the yard stands in the city's coordinates (84-efc-yantov.js), and how far above the city's sea level
  origin: [240, 400], lift: 24, far: 1100, reach: 900,
  // foot of the quarry face [x, z], from the north-west round to the south-east; the rock is on the outer side
  foot: [[-47, -118], [-43, -72], [-45, -10], [-42, 45], [-45, 84], [-25, 106], [14, 112], [52, 108], [84, 92]],
  bench: { n: 4, h: 8.5, lean: 1.1, tread: 7, shade: [1, 0.84, 1.03, 0.88] }, // steps of the face: how many, height, lean of the face, depth of the ledge, shade of each step (from the yard the ledges are out of sight: the shade tells the steps apart)
  taper: [0.16, 0.8], // the face rises from nothing over this first share of its length, and falls again after the second
  tint: { gravel: [0.92, 0.91, 0.88], ledge: [0.7, 0.72, 0.66], scrub: [0.66, 0.74, 0.62], town: [0.86, 0.86, 0.94], sea: [0.3, 0.5, 0.86], rock: [[0.92, 0.98, 1.0], [0.84, 0.89, 0.9], [0.97, 1.0, 0.98]] },
  // painted words: the station's on the left, what the sign says at the quarry on the right (drawn in the Yantis script)
  words: {
    'TEPHRA': 'QUARRY', 'ELDFJALLASTÖÐ': 'LIMESTONE', 'VOLCANO OBSERVATORY': 'YANTOV WORKS',
    'RANNSÓKNARSTOFA': 'STONE LAB', 'LABORATORY  ·  GEOCHEMISTRY': 'TESTING AND SAMPLES', 'STJÓRNSTÖÐ': 'CONTROL ROOM', 'CONTROL ROOM  ·  GEOTHERMAL PLANT': 'CRUSHERS AND SAWS',
    'BORKJARNASAFN': 'TOOL STORE', 'CORE STORE': 'SIGN TOOLS OUT', 'DÆLUSTÖÐ 2': 'PUMP HOUSE', 'PUMP STATION 2  ·  REINJECTION': 'WATER FOR THE SAWS',
    'HÆTTA · DANGER': 'DANGER', 'HÁÞRÝSTIGUFA': 'BLASTING', 'HIGH PRESSURE STEAM': 'WAIT FOR THE HORN', 'EKKI SNERTA  ·  DO NOT TOUCH': 'KEEP BACK FROM THE FACE',
    'TPH.HHZ  ·  SKJÁLFTAVIRKNI  ·  24 KLST': 'BLAST SENSORS 24 HOURS', 'TEPHRA  ·  VÖKTUN / MONITORING': 'QUARRY SURVEY',
    'GPS  +4.2 mm/d': 'FACE 1 OPEN', 'SO2  2140 t/d': 'FACE 2 OPEN', 'H2S  38 ppm': 'FACE 3 SHUT', 'ÓRÓI / TREMOR  ▲': 'NEXT BLAST',
    'TP-07': '07', 'TP-12': '12', 'BORHOLA · WELL': 'WATER MAIN', 'H2S': 'DUST', 'BRENNISTEINSVETNI': 'STONE DUST', 'TOXIC GAS  ·  GASGRÍMA': 'WEAR A MASK',
    'JARÐFRÆÐIKORT  ·  GEOLOGY': 'ROCK MAP', 'BANNAÐ  ·  NO ENTRY': 'NO ENTRY', 'SLÖKKVITÆKI': 'FIRE', 'NEYÐARÚTGANGUR': 'WAY OUT',
  },
  zones: { 'Dortoirs': 'Bunkhouse', 'Groupes électrogènes': 'Generators', 'Base Alpha': 'South yard', 'Base Bravo': 'North yard', 'Station de pompage': 'Pump house', 'Têtes de puits': 'Lime silo',
    'Laboratoires': 'Stone lab', 'Carothèque': 'Tool store', 'Conduites': 'Water main', 'Observatoire': 'Works office', 'Galerie': 'Gallery', 'Salle des turbines': 'Mill hall', 'Esplanade': 'Works square',
    'Salle de contrôle': 'Control room', 'Séparateurs': 'Dust towers', 'Sous-station': 'Substation', 'Centrale': 'Mill yard', 'Parking': 'Truck park', 'Allée': 'Works lane' },
  // the kit's surfaces in quarry stone: key of the station's material -> the material it becomes (02c-materials.js worldMat options)
  mats: {
    ash: { tex: 'pathgravel', macro: 0.4, dust: 0.1 }, sulfur: { tex: 'pathgravel', macro: 0.3 }, moss: { tex: 'dirt', macro: 0.4 },
    basalt: { tex: 'concrete', color: [1.12, 1.06, 0.94], grime: 0.2, macro: 0.5, dust: 0.2 },
    panel: { tex: 'plaster', color: [1.08, 1.05, 0.98], grime: 0.28, streak: 0.3, dust: 0.35, macro: 0.2 },
    glassLit: { tex: 'glass', metal: 0.4, ma: true, env: 0.9, macro: 0.1, emissive: [0.05, 0.055, 0.055], polyOff: -2 }, // daylight: no lamps behind the panes
    jacket: { tex: 'jacket', color: [0.56, 0.62, 0.56], metal: 0.3, ma: true, env: 0.6, grime: 0.6, streak: 0.5, dust: 0.4, macro: 0.3 }, // painted water mains, not polished aluminium
  },
  surfaces: ['jacket', 'vinyl', 'ceiltile', 'grating', 'rust'],
  textures: ['pathgravel', 'dirt', 'strata', 'pavers', 'plaster', 'rooftiles', 'stone', 'concrete', 'steel', 'wood', 'timber'],
  // the two halves still tell apart: faded terracotta in the south, faded green in the north
  accent: [[0.82, 0.54, 0.4], [0.5, 0.62, 0.54]],
  // light: the city's one morning sun (the harbour's bearing) full on the west and south faces, the same warm haze, thin, towards the city
  atmo: {
    sun: [0.7, 0.5, -0.263], sunColor: 0xffdcae, sunI: 2.6, vmSun: 0xffdcae,
    fog: [0.82, 0.77, 0.68], fogD: 0.0016, fogH: [60, 0], fogSun: 1.0,
    hemi: [0xb6cdec, 0xb8a686, 0.62], vmHemi: [0xbfd2ec, 0xa8987c],
    envGround: 0xb8aa8c, hdri: 'sky', bounce: [1.08, 0.99, 0.84], dust: [0.86, 0.8, 0.68], motes: [1.2, 1.08, 0.86],
    grade: { lo: [0.95, 0.99, 1.05], hi: [1.08, 1.02, 0.91], exp: 0.94 }, rays: [1.1, 0.95, 0.72], winLit: 0.1, lamps: 0.6,
    impact: [0.78, 0.72, 0.6], wind: [400, 0.07], bloom: [0.25, 0.5, 1.4], aoFloor: 0.38, raysThr: 2.0, raysCap: 6, satExp: 0.9, volOpen: true,
  },
  sky: { zen: [0.05, 0.18, 0.5], mid: [0.26, 0.46, 0.76], hor: [0.85, 0.81, 0.72], gnd: [0.55, 0.52, 0.44], glow: [1.1, 0.95, 0.7], halo: [1.1, 0.98, 0.78], disk: [28, 23, 15],
    cloudLo: [0.86, 0.86, 0.88], cloudHi: [1.5, 1.44, 1.3], cloud: [0.4, 0.78, 0.75] },
};
/* Is the loaded map the quarry (02yh-tephra.js asks this at each of its hooks) */
function efcYqOn() { return EFC_YQ.on && MAPL.id === 'tephra'; }

/* ---------- Land ---------- */
let EFC_YQ_FACE = null;
/* The foot of the face as an even run of points every 4 m: x, z, outward normal, share of the length, height factor (0 at both ends) */
function efcYqFace() {
  if (EFC_YQ_FACE) return EFC_YQ_FACE;
  let P = EFC_YQ.foot;
  for (let k = 0; k < 2; k++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) for (const t of [0.25, 0.75]) Q.push([lerp(P[i][0], P[i + 1][0], t), lerp(P[i][1], P[i + 1][1], t)]); Q.push(P[P.length - 1]); P = Q; } // corners cut twice
  const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = cum[cum.length - 1], n = Math.round(L / 4), F = [];
  for (let i = 0, j = 0; i <= n; i++) {
    const s = (L * i) / n; while (j < P.length - 2 && cum[j + 1] < s) j++;
    const u = (s - cum[j]) / (cum[j + 1] - cum[j]); F.push({ x: lerp(P[j][0], P[j + 1][0], u), z: lerp(P[j][1], P[j + 1][1], u), t: i / n });
  }
  F.forEach((p, i) => {
    const a = F[Math.max(0, i - 1)], b = F[Math.min(n, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = hyp(dx, dz);
    p.nx = -dz / l; p.nz = dx / l; p.k = smoothstep(0, EFC_YQ.taper[0], p.t) * (1 - smoothstep(EFC_YQ.taper[1], 1, p.t));
  });
  return (EFC_YQ_FACE = F);
}
/* Where (x, z) stands to the face: d, metres behind its foot (negative in the yard), k, the face's height factor there */
function efcYqAt(x, z) {
  const F = efcYqFace(); let best = 1e18, q = F[0];
  for (const p of F) { const e = (x - p.x) ** 2 + (z - p.z) ** 2; if (e < best) { best = e; q = p; } }
  const side = (x - q.x) * q.nx + (z - q.z) * q.nz;
  return { d: Math.sign(side || 1) * Math.sqrt(best), k: q.k };
}
/* Height of the land, 0 in the yard: the city's own ground (84-efc-yantov.js) further out, so its houses stand on it, and the hill behind the
   face. Under the stepped face (efcYqBenches) it stays 2.5 m below the steps. */
function efcYqGroundH(x, z) {
  const Q = EFC_YQ, B = Q.bench, pad = hyp(Math.max(-36 - x, x - 34, 0), Math.max(-66 - z, z - 100, 0));
  if (pad <= 0) return 0;
  const { d, k } = efcYqAt(x, z), city = efcYvGround(x + Q.origin[0], z + Q.origin[1]) - Q.lift, r = hyp(x, z);
  const rough = (tpN(x, z, 9, 3) - 0.5) * 3 * smoothstep(30, 90, r) * (1 - smoothstep(150, 260, r));
  let open = smoothstep(1.5, 26, Math.min(pad, Math.abs(d)));
  if (z < -60) open *= smoothstep(4.5, 9, Math.abs(x + 30.5)) * smoothstep(8, 14, hyp(x - 10, z + 72)); // the water mains' cutting, the foot of the radio mast
  const land = open * (city + rough);
  if (d <= 0 || k <= 0) return land;
  const W = B.n * (B.lean + B.tread), top = B.n * B.h * k;
  const hill = d < W ? (top * d) / W - 2.5 * (1 - smoothstep(W - 2, W, d)) * k : lerp(top, city, smoothstep(W + 20, W + 150, d)) + rough;
  return lerp(land, hill, smoothstep(0, 0.12, k));
}
/* Tint of the ground mesh (linear, over the pale gravel): dry scrub thickening on the hills, pale streets down in the city, the bay beyond */
function efcYqTint(x, z, y) {
  const T = EFC_YQ.tint, cx = x + EFC_YQ.origin[0], cz = z + EFC_YQ.origin[1], pad = hyp(Math.max(-36 - x, x - 34, 0), Math.max(Math.abs(z) - 66, 0));
  const at = pad > 5 ? efcYqAt(x, z) : { d: -1, k: 0 }, floor = at.d < 0 && at.k > 0.1 && z > -70 ? 1 : 0; // bare rock floor in front of the face
  const scrub = smoothstep(4, 60, pad) * smoothstep(0.34, 0.58, tpN(x, z, 5, 3, 0.53) + smoothstep(40, 200, pad) * 0.25) * (1 - floor);
  const town = smoothstep(330, 235, Math.abs(cz)) * smoothstep(20, 50, cx) * smoothstep(340, 320, cx) * smoothstep(12, 2, y + EFC_YQ.lift), sea = Math.abs(cz) < 262 && cx < -26 ? 1 : 0;
  const c = [0, 1, 2].map((i) => lerp(lerp(lerp(T.gravel[i], T.scrub[i], scrub), T.town[i], town), T.sea[i], sea));
  return [sl(c[0]), sl(c[1]), sl(c[2])];
}
/* The quarry face: flat facets, benches of strata rock with gravel ledges, corners shared so nothing gapes; cut blocks left on the ledges */
function efcYqBenches() {
  const M = DECOR, B = EFC_YQ.bench, F = efcYqFace(), R = rngOf(8401), T = EFC_YQ.tint, prof = [[-0.6, -0.4]];
  for (let b = 0; b < B.n; b++) { const o = b * (B.lean + B.tread); prof.push([o + B.lean, (b + 1) * B.h], [o + B.lean + B.tread + (b === B.n - 1 ? 6 : 0), (b + 1) * B.h + 0.15]); }
  // jitter runs along the face in stretches of 1 to 4 points: long straight cuts, then a step in or out
  const rows = prof.map((p, j) => { let left = 0, a = 0, h = 0; return F.map((f) => { if (left-- <= 0) { left = R.int ? R.int(1, 4) : 1 + Math.floor(R() * 4); a = R.range(-1.3, 1.3); h = R.range(-0.5, 0.5); } const o = (j ? p[0] + a * (j % 2 ? 1 : 0.7) : p[0]), y = p[1] * f.k + (j && f.k > 0.05 ? h * f.k : 0); return [f.x + f.nx * o, y, f.z + f.nz * o]; }); });
  M.save(); M.cls = 1; M.aoFn = null; WORLD.force = 'far';
  const face = (mat, a, b, c, up) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = hyp3(...n); if (l < 1e-6) return; const s = (n[0] * up[0] + n[1] * up[1] + n[2] * up[2] < 0 ? -1 : 1) / l; n = n.map((q) => q * s); M.tri3(mat, a, b, c, n); };
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < F.length - 1; i++) {
    if (F[i].k < 0.02 && F[i + 1].k < 0.02) continue;
    const wall = j % 2 === 0, up = wall ? [-F[i].nx, 0.4, -F[i].nz] : [0, 1, 0], a = rows[j][i], b = rows[j][i + 1], c = rows[j + 1][i + 1], d = rows[j + 1][i];
    if (wall) { const q = EFC_YQ.bench.shade[j >> 1]; M.color(R.pick(T.rock).map((c) => c * q)).world(1); } else M.color(T.ledge).world(1);
    const mat = wall ? 'limestone' : 'ash'; face(mat, a, b, c, up); face(mat, a, c, d, up);
  }
  // scrub along the lip of the ledges
  M.local(1);
  for (let n = 0; n < 150; n++) {
    const i = Math.floor(R() * F.length), b = Math.floor(R() * B.n), f = F[i]; if (f.k < 0.3) continue;
    const p = rows[b * 2 + 1][i], r = R.range(0.5, 1.3), g = R.pick([[0.42, 0.46, 0.3], [0.5, 0.52, 0.36], [0.36, 0.42, 0.28]]);
    M.save().move(p[0] + f.nx * R.range(0.4, 1.6), p[1] - 0.1, p[2] + f.nz * R.range(0.4, 1.6)).rotY(R() * TAU).color(g); M.lathe('efcLeaf', [[r * 0.8, 0], [r, r * 0.4], [r * 0.6, r * 0.9], [0, r * 1.05]], 6, { sharp: 0.2 }); M.restore();
  }
  // cut blocks: on the ledges and along the foot, squared by the saws
  M.world(1);
  for (let n = 0; n < 90; n++) {
    const f = F[Math.floor(R() * F.length)], b = Math.floor(R() * (B.n + 1)); if (f.k < 0.5) continue;
    const o = b ? (b - 1) * (B.lean + B.tread) + B.lean + R.range(2, 5) : -R.range(1.6, 3.2), y = b ? b * B.h * f.k : 0, w = R.range(1.2, 2.6), d = R.range(1.0, 1.8), h = R.range(0.9, 1.7);
    if (!b && f.z < 66 && f.x > -42) continue; // keep off the yard's own ground
    M.save().move(f.x + f.nx * o, y - 0.4, f.z + f.nz * o).rotY(Math.atan2(f.nx, f.nz) + R.range(-0.25, 0.25)).color(R.pick(T.rock)); M.boxB('limestone', -w / 2, w / 2, 0, h + 0.4, -d / 2, d / 2); M.restore();
  }
  M.restore(); WORLD.force = null;
}
/* Trees on the hills round the quarry: olives and stone pines on the slopes, cypress rows down towards the city (Simoun's low-poly trees) */
function efcYqTrees() {
  const M = DECOR, R = rngOf(8402); WORLD.force = 'far';
  for (let n = 0, placed = 0; n < 1200 && placed < 210; n++) {
    const a = R() * TAU, r = 60 + Math.pow(R(), 0.7) * 190, x = Math.cos(a) * r, z = Math.sin(a) * r, { d, k } = efcYqAt(x, z);
    if (Math.max(Math.abs(x) - 44, Math.abs(z) - 76) < 0 || (k > 0.05 && d > -14 && d < 42) || (d < 0 && k > 0.3 && z > 60)) continue;
    if (Math.abs(x + 30.5) < 9 && z < 0) continue; // the water mains
    if (z < -60 && Math.abs(x) < 26 && z > -120) continue; // the view down to the city
    const kind = R() < 0.6 ? 'olive' : R() < 0.6 ? 'pine' : 'cypress', h = kind === 'olive' ? 4 : kind === 'pine' ? 9 : 10;
    M.place(PF.efcMedTree(kind, h, 1 + Math.floor(R() * 4)), x, efcYqGroundH(x, z) - 0.3, z, R() * TAU, { s: 0.8 + R() * 0.5 }); placed++;
  }
  WORLD.force = null;
}
/* Everything past the yard that stood for the volcano: the face, the trees, the city */
function efcYqLand() {
  efcYqBenches(); efcYqTrees();
  // the city below: its own land patches are left out, our ground mesh follows the same heights (efcYvGround) all the way there
  const M = DECOR; M.surf = () => M;
  M.save().move(0, -EFC_YQ.lift, 0);
  try { efcYvSkyline({ origin: EFC_YQ.origin, rot: 0, seed: 7708, clear: (x, z) => z > -140 && Math.abs(x) < 170 }); } finally { delete M.surf; M.restore(); }
}

/* ---------- Pieces that replace the station's ---------- */
/* The crushing plant behind the south yard (landmark of the south, where the derrick stood): crusher tower, two conveyors, their heaps, lime silos */
function efcYqPlant() {
  const M = DECOR, conc = EFC_YANTOV.concrete, st = EFC_YANTOV.stone; WORLD.force = 'far'; M.save(); M.cls = 1;
  const X = 4, Z = 84;
  M.save().move(X, 0, Z);
  M.color(conc[0]).world(1); for (const [x, z] of [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]]) M.boxB('concrete', x - 0.4, x + 0.4, 0, 9, z - 0.4, z + 0.4);
  M.boxB('concrete', -4, 4, 8.4, 9, -4, 4); M.boxB('concrete', -4, 4, 0, 1, -4, 4);
  M.color([0.62, 0.66, 0.62]).local(1); M.boxB('corrugated', -4.1, 4.1, 9, 17, -4.1, 4.1, { skip: 'y' });
  M.color(EFC_YANTOV.roof[1]).world(1); efcYvHipRoof(M, 8.4, 8.4, 17, 2.2, 'corrugated');
  M.color([0.5, 0.42, 0.34]).local(1); M.save().move(0, 5.2, 0); M.cyl('rust', 0.8, 3.4, 10, { r1: 2.6 }); M.restore(); // hopper
  M.restore();
  // conveyors: a lattice beam on trestles from the tower down to a cone of crushed stone
  for (const [x1, z1, h1, r, h] of [[-19, 86, 9, 8.5, 6.6], [27, 88, 8, 7.5, 5.8]]) {
    const y0 = 13, dx = x1 - X, dz = z1 - Z, L = hyp(dx, dz), s = Math.sign(dx), a = [X + s * 4, y0, Z], b = [x1, h1, z1];
    M.color([0.55, 0.4, 0.28]).local(1);
    for (const o of [-0.7, 0.7]) { M.tube('steel', 0.12, [[a[0], a[1], a[2] + o], [b[0], b[1], b[2] + o]], 4); M.tube('steel', 0.09, [[a[0], a[1] + 1.1, a[2] + o], [b[0], b[1] + 1.1, b[2] + o]], 4); }
    for (let i = 0; i < 9; i++) { const p = (q, y, o) => [lerp(a[0], b[0], q), lerp(a[1], b[1], q) + y, lerp(a[2], b[2], q) + o]; for (const o of [-0.7, 0.7]) M.tube('steel', 0.06, [p(i / 9, i % 2 ? 1.1 : 0, o), p((i + 1) / 9, i % 2 ? 0 : 1.1, o)], 4); }
    M.color([0.2, 0.2, 0.2]); M.quad('rubber', [a[0], a[1] + 0.5, a[2] - 0.6], [b[0], b[1] + 0.5, b[2] - 0.6], [b[0], b[1] + 0.5, b[2] + 0.6], [a[0], a[1] + 0.5, a[2] + 0.6], [0, 1, 0]);
    const q = 0.62, tx = lerp(a[0], b[0], q), ty = lerp(a[1], b[1], q), tz = lerp(a[2], b[2], q); M.color([0.55, 0.4, 0.28]); for (const o of [-1.2, 1.2]) M.tube('steel', 0.14, [[tx, 0, tz + o * 1.6], [tx, ty, tz + o * 0.6]], 5);
    M.save().move(x1 + (dx / L) * 1.5, -0.2, z1).color(EFC_YQ.tint.gravel).local(1); M.lathe('ash', [[r, 0], [r * 0.72, h * 0.3], [r * 0.3, h * 0.74], [0.5, h * 0.97], [0, h]], 11, { sharp: 0.2 }); M.restore();
  }
  // lime silos
  for (const x of [13.5, 18.5]) { M.save().move(x, 0, 78).color(st[2]).local(1); M.cyl('concrete', 2.1, 12, 14); M.color([0.5, 0.52, 0.5]); for (const y of [3, 6, 9]) { M.save().move(0, y, 0); M.cyl('steel', 2.15, 0.14, 14, { caps: '' }); M.restore(); } M.color(EFC_YANTOV.roof[0]); M.save().move(0, 12, 0); M.lathe('steel', [[2.3, 0], [0.5, 1.4], [0, 1.5]], 14); M.restore(); M.restore(); }
  // stone houses over the mains where they leave the quarry to the north
  M.save().move(-30.5, 0, -108); M.color(st[1]).world(1); M.boxB('stone', -3, 3, -4, 3.4, -2.5, 2.5); M.color(EFC_YANTOV.roof[0]); efcYvHipRoof(M, 6, 5, 3.4, 1.3); M.restore();
  M.restore(); WORLD.force = null;
}
/* Water tank on the works office tower (the radome's place and size): banded steel, conical tiled cap */
function efcYqTank() {
  const M = DECOR;
  M.save().move(0, 11, 0).color([0.74, 0.72, 0.62]).local(1); M.cyl('paint', 3.1, 3.5, 20);
  M.color([0.42, 0.42, 0.4]); for (const y of [0, 1.15, 2.3, 3.4]) { M.save().move(0, y, 0); M.cyl('steel', 3.16, 0.12, 20, { caps: '' }); M.restore(); }
  M.color(EFC_YANTOV.roof[1]); M.save().move(0, 3.5, 0); M.lathe('steel', [[3.4, 0], [0.4, 1.4], [0, 1.5]], 20, { sharp: 0.2 }); M.restore();
  // solid, cap included (in low steps): the Marksman Warden may perch up here, and must stand on the tank, not in it
  M.col(-2.7, 2.7, 0, 3.5, -2.7, 2.7, 'metal');
  for (let i = 0; i < 6; i++) { const q = lerp(2.7, 0.4, i / 6); M.col(-q, q, 3.5, 3.5 + (1.4 * (i + 0.5)) / 6, -q, q, 'metal'); }
  M.restore();
}
/* Rock drill on tracks, its mast folded flat behind it: fills the parked helicopter's collision (hull x ±1.05 z -2.4..2.2, boom z 2.2..6.6) */
PF.efcYqDrill = () => prefab('efcYqDrill', (M, P) => {
  P.tintable = ['paint']; M.local(1);
  for (const s of [-1, 1]) {
    M.color([0.2, 0.2, 0.2]); M.boxB('rubber', s * 0.8 - 0.25, s * 0.8 + 0.25, 0, 0.72, -2.2, 2.0, { bevel: 0.16 });
    M.color([0.4, 0.4, 0.38]); for (let z = -1.7; z <= 1.6; z += 0.55) { M.save().move(s * 0.8 + s * 0.26, 0.34, z).rotZ(Math.PI / 2); M.cyl('steel', 0.2, 0.05, 8); M.restore(); }
  }
  M.color([1, 1, 1]); M.boxB('paint', -1.0, 1.0, 0.72, 1.12, -2.35, 2.1, { bevel: 0.03 }); // deck
  M.boxB('paint', 0.4, 1.02, 1.12, 1.95, -2.2, 1.2, { bevel: 0.05 }); // engine housing
  M.color([0.22, 0.22, 0.22]); for (let z = -1.8; z < 0.9; z += 0.3) M.boxB('steel', 1.02, 1.035, 1.3, 1.75, z, z + 0.16);
  M.save().move(0.7, 1.95, 0.8); M.cyl('steel', 0.06, 0.6, 8); M.restore();
  M.color([1, 1, 1]); M.boxB('paint', -1.02, 0.3, 1.12, 1.6, -2.3, -0.8, { bevel: 0.03 }); M.boxB('paint', -1.05, 0.33, 2.48, 2.6, -2.36, -0.74, { bevel: 0.03 }); // cab
  M.color([0.3, 0.36, 0.38]); M.boxB('glass', -0.98, 0.26, 1.6, 2.48, -2.26, -0.84);
  M.color([0.22, 0.22, 0.22]); for (const x of [-1.0, 0.24]) for (const z of [-2.28, -0.88]) M.boxB('steel', x, x + 0.06, 1.6, 2.48, z, z + 0.06);
  M.color([1, 1, 1]); M.boxB('paint', -0.34, -0.22, 0.95, 1.5, -0.7, 6.5); M.boxB('paint', 0.22, 0.34, 0.95, 1.5, -0.7, 6.5); // mast rails
  M.color([0.4, 0.4, 0.38]); for (let z = -0.5; z < 6.4; z += 0.7) M.boxB('steel', -0.24, 0.24, 1.0, 1.08, z, z + 0.1);
  M.save().move(0, 1.32, 0.2).rotX(Math.PI / 2); M.cyl('steel', 0.09, 6.2, 8); M.restore(); // drill string
  M.color([0.62, 0.5, 0.2]); M.boxB('paint', -0.21, 0.21, 1.12, 1.62, 0.3, 1.2, { bevel: 0.03 }); // drill head
  M.color([0.4, 0.4, 0.38]); M.boxB('steel', -0.42, 0.42, 0.85, 1.6, 6.45, 6.6); // foot plate
});
/* A cut limestone block with its saw lines, on the square's plinth (the volcanic bomb's place and collision) */
function efcYqBlock() {
  const M = DECOR; M.save().move(-20.5, 0.6, 0).color([0.96, 1.02, 1.04]).world(1); M.boxB('limestone', -0.66, 0.66, 0, 0.98, -0.56, 0.56, { bevel: 0.03 });
  M.color([0.3, 0.27, 0.23]).local(1); for (const y of [0.32, 0.64]) M.boxB('dark', -0.665, 0.665, y, y + 0.02, -0.565, 0.565); M.restore();
}
/* Terracotta over the sheds players cannot climb: workshop, store, back rooms, substation. Solid in steps of a hand's height that follow the
   slope, because the Marksman Warden picks his perch on these roofs (82-efc-marksman.js): on a visual-only roof he would stand inside it. */
function efcYqRoofs() {
  const M = DECOR, R = rngOf(8403);
  for (const s of [1, -1]) for (const [x0, x1, z0, z1, h] of [[-20, -8, 37, 44, 5], [8, 20, 37, 44, 5], [-29.45, -13, 55.5, 61.6, 4.2], [13, 31.6, 55.5, 61.6, 4.2], [9.5, 16.5, 28.5, 34.5, 3.5]]) {
    M.save().move((x0 + x1) / 2, 0, (s * (z0 + z1)) / 2).color(R.pick(EFC_YANTOV.roof)).world(1); const w = x1 - x0, d = z1 - z0, rise = d * 0.2, n = 6; efcYvHipRoof(M, w, d, h + 0.2, rise);
    M.quad('plaster', [-w / 2 - 0.3, h + 0.19, -d / 2 - 0.3], [w / 2 + 0.3, h + 0.19, -d / 2 - 0.3], [w / 2 + 0.3, h + 0.19, d / 2 + 0.3], [-w / 2 - 0.3, h + 0.19, d / 2 + 0.3], [0, -1, 0]); // the eaves from below: without it the sky showed through them
    for (let i = 0; i < n; i++) { const q = (d / 2) * (i / n); M.col(-w / 2 + q, w / 2 - q, h, h + 0.2 + (rise * (i + 0.5)) / n, -d / 2 + q, d / 2 - q); }
    M.restore();
  }
  // back wall of the bunkhouse and the generator room: the station used the yard wall there, a metre lower than the ceiling, and the sky showed over it
  for (const s of [1, -1]) for (const [x0, x1] of [[-29.45, -13], [13, 31.6]]) { const [a, b] = s > 0 ? [61.5, 61.6] : [-61.6, -61.5]; box('panel', x0 + 0.05, x1 - 0.05, 0, 4.2, a, b, { tint: TP.white, m: 'concrete' }); }
}

/* The separator tanks are round, their collision was the square around them: bullets stopped in the air at its corners and the Marksman Warden
   could stand on one, 7.5 m up beside the tank. Three crossed boxes follow the tank, a fourth its narrower top. */
if (EFC_YQ.on) {
  const sep0 = tpSeparator;
  tpSeparator = (x, z, r, h) => {
    const own = Object.prototype.hasOwnProperty.call(DECOR, 'col'), col0 = DECOR.col;
    DECOR.col = (x0, x1, y0, y1, z0, z1, m) => {
      for (const [a, b] of [[0.93, 0.38], [0.71, 0.71], [0.38, 0.93]]) col0.call(DECOR, x - r * a, x + r * a, y0, y1 - 0.5, z - r * b, z + r * b, m);
      col0.call(DECOR, x - r * 0.6, x + r * 0.6, y1 - 0.5, y1 - 0.15, z - r * 0.6, z + r * 0.6, m);
    };
    try { sep0(x, z, r, h); } finally { if (own) DECOR.col = col0; else delete DECOR.col; }
  };
}

/* ---------- The map definition ---------- */
if (typeof MAP_DEFS !== 'undefined' && MAP_DEFS.tephra && EFC_YQ.on) {
  const D = MAP_DEFS.tephra, Q = EFC_YQ, Y = EFC_YANTOV, build0 = D.build, kit0 = D.kit, mats0 = D.materials, surface0 = D.surface;
  D.textures = Q.textures; D.surfaces = Q.surfaces;
  D.kit = () => {
    efcYvSwap([[EFC_YV_HARBOUR, 'words', Q.words]], () => efcYvYantisText(() => kit0()));
    TEX.lava = TEX.dirt; // the engine still makes its lava material; nothing here uses it
  };
  D.materials = (M) => {
    mats0((k, o) => M(k, Q.mats[k] || o));
    M('rooftiles', { tex: 'rooftiles', grime: 0.2, dust: 0.08, macro: 0.25 }); // the base material's dust shows as white patches in this sun
    M('limestone', { tex: 'strata', scale: 7, macro: 0.45, grime: 0.12, dust: 0.1 });
    M('efcLeaf', { color: [1, 1, 1], rough: 0.92, env: 0.12, macro: 0.05 }); // PF.efcMedTree (82d): plain, the colour is in the vertices
  };
  D.build = function () {
    EFC_YQ_FACE = null;
    efcYvSwap([[TP, 'white', [0.95, 0.92, 0.84]], [TP, 'grey', Y.stone[1]], [TP, 'concrete', Y.stone[1]], [TP, 'accent', Q.accent], [TP, 'steel', [0.4, 0.42, 0.4]],
      [GROUND_TEPHRA, 'base', 'pathgravel'], [GROUND_TEPHRA, 'l1', 'dirt'], [GROUND_TEPHRA, 'l3', 'dirt'], [GROUND_TEPHRA, 'dirt', [0.82, 0.78, 0.7]]], () => { build0.call(this); efcYqRoofs(); });
  };
  D.after = null; D.update = null; // no ash, steam, lightning or eruption
  D.atmo = Object.assign({}, ATMO_DEFAULT, Q.atmo, { sky: Object.assign({}, ATMO_DEFAULT.sky, Q.sky) });
  D.skyPhoto = { key: 'kloofendal_48d', gain: 1.6 }; // the harbour's sky, on the same sun
  D.far = Q.far;
  // hill air: wind, doves and cicadas (Simoun's pack), no sea
  D.sound = { pack: 'amb_simoun', bed: 0.35,
    loops: () => [[-60, 70], [-60, -70], [50, 40], [50, -40]].map(([x, z]) => ({ id: 'a_cicadas', p: [x, 4, z], gain: 0.3, ref: 10, roll: 1.2, max: 150 })),
    spots: [{ id: 'a_gust', every: [9, 22], gain: 0.4, dist: [4, 12], y: [2, 7] }, { id: 'a_dove', every: [16, 36], gain: 0.25, dist: [15, 40], y: [5, 10] }] };
  // footsteps: only the paved square and indoor floors are hard now, the yards are packed earth and gravel
  D.surface = (p) => { const k = surface0(p); return k === 'concrete' && lightAt(p.x, p.y + 1, p.z)[0] >= 0.45 && !(p.x > -22 && p.x < 7 && Math.abs(p.z) < 12) ? 'gravel' : k; };
  const at = (c, h) => [c[0] - Q.origin[0], h - Q.lift, c[1] - Q.origin[1]];
  D.landmarks = [[0, 14, 0, 'water tank'], [4, 17, 84, 'crusher'], [10, 28, -72, 'radio mast'], [...at(Y.towers, 104), 'glass towers'], [...at(Y.cathedral, 46), 'cathedral dome']];
  D.zones = D.zones.map(([n, ...r]) => [Q.zones[n] || Q.zones[Object.keys(Q.zones).find((k) => _t(k) === n)] || n, ...r]);
  D.art = { cam: [25, 17, 57], look: [-9, 4, -20], fov: 64 };
  // offered again (02-map.js keeps it with the retired maps), next to the harbour
  const i = MAPS_DEPRECATED.findIndex((m) => m.id === 'tephra'), m = i >= 0 ? MAPS_DEPRECATED.splice(i, 1)[0] : MAPS.find((q) => q.id === 'tephra');
  if (m) { Object.assign(m, { name: Q.name, tag: Q.tag, desc: Q.desc, dep: false }); if (!MAPS.includes(m)) MAPS.splice(MAPS.findIndex((q) => q.id === 'embruns') + 1, 0, m); }
}
