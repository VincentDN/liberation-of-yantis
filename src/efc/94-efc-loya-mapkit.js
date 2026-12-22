/* LoYa mission map kit (outpost and convoy maps, 94a and 94b): the rural Yantis look shared by both. Buildings, walls, vehicles and
   sandbags come from Claudov's kit and the engine's prefabs (port materials, as 60-efc-claudov.js); trees, rocks, far hills and the
   Occupier APC are low-poly vertex-coloured meshes (the AK-74M Zenitco look, AGENTS.md art rule) built here like the loot meshes
   (efcWmMerge, 30-efc-worldmesh.js). Every collision is an axis-aligned box, so the nav grid follows it. */
const EFC_LM = { R: null, splat: null, parts: [], far: [], mat: null };
const EFC_LM_TINT = {
  stone: [0.74, 0.7, 0.62], stoneDark: [0.58, 0.55, 0.5], plaster: [0.86, 0.82, 0.74], conc: [0.62, 0.62, 0.6],
  occ: [0.36, 0.38, 0.34], occDark: [0.24, 0.25, 0.23], hesco: [0.66, 0.63, 0.55],
};
/* Occupier vehicle colours: dark grey-olive with Claudov's red accents (owner, F3: Occupiers keep their red) */
const EFC_LM_APC = { hull: 0x4b4f47, dark: 0x262823, tyre: 0x1b1b1a, red: 0xa3221b, glass: 0x1a2328, burnt: 0x1d1b19, char: 0x0d0c0b, rust: 0x4f2e1b, redBurnt: 0x2e1712 };

/* Ground: dry dirt, asphalt roads, gravel tracks and dry grass patches (Mediterranean scrub) */
const EFC_LM_GROUND = { base: 'dirt', l1: 'asphalt', l2: 'pathgravel', l3: 'lawn', pom: [0, 0, 0.02, 0], dirt: [0.62, 0.55, 0.45], mul: 0, env: 0.35 };
function efcLmGround(paint) {
  const sp = new Splat();
  paint(sp);
  EFC_LM.splat = sp;
  MAT.ground = groundMat(sp.finish(0.2), [SPLAT.x0, SPLAT.z0, SPLAT.w, SPLAT.d], EFC_LM_GROUND);
  const M = DECOR; WORLD.force = 'g';
  M.save().color([0.5, 0.5, 0.5]).local(1); M.aoFn = null;
  M.save().move(0, 0, 0); M.plane('ground', 720, 720, 1, 1); M.restore();
  M.restore(); WORLD.force = null;
}
const EFC_LM_TEXTURES = ['plaster', 'plaster2', 'stone', 'brick', 'cobble', 'pavers', 'asphalt', 'wood', 'concrete', 'rock', 'boards', 'slate', 'crate', 'canvas', 'rust',
  'rollshutter', 'steel', 'paintwood', 'timber', 'burlap', 'rooftiles', 'ashlar', 'dirt', 'lawn', 'pathgravel', 'cardboard', 'drystone', 'shutter', 'laine', 'linge'];
/* Country materials (94d): the port's, plus Meltem's flora and dry stone, Simoun's plain far leaves, firewood, clear window panes */
function efcLcMaterials(M) {
  makePortMaterials(M);
  if (MAT.canvas && MAT.canvas.color) MAT.canvas.color.setRGB(0.42, 0.44, 0.36); // the Occupier's tarpaulins: olive drab, not the port's bleached cloth
  M('drystone', { tex: 'drystone', grime: 0.4, dust: 0.4, macro: 0.3, pom: 0.04 });
  M('cyfol', { tex: 'cyfol', cut: 0.42, rough: 0.8, env: 0.35, macro: 0.25, scale: 1, noNormal: true }); makeWind(MAT.cyfol, WIND_AMP.cyfol, { leaf: true, cards: true });
  M('efcLeaf', { color: [1, 1, 1], rough: 0.92, env: 0.12, macro: 0.05 });
  M('bark', { tex: 'barkw', macro: 0.2, grime: 0.6 }); M('logend', { tex: 'logend', macro: 0.15 });
  const t = glassPaneTexture(), g = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.06, metalness: 0, envMapIntensity: 0.9, side: THREE.DoubleSide });
  g.userData.noShadow = true; g.userData.noAO = true; g.userData.noReceive = true; g.userData.own = [t]; MAT.glassT = g;
}

/* Warm island afternoon: high sun from the south-west, dry haze, no lamps */
const EFC_LM_ATMO = Object.assign({}, ATMO_DEFAULT, {
  sun: [-0.45, 0.7, 0.4], sunColor: 0xfff0d8, sunI: 2.2, vmSun: 0xfff0d8,
  fog: [0.74, 0.76, 0.78], fogD: 0.0022, fogH: [20, 0], fogSun: 0.35,
  hemi: [0xbcd0e4, 0x6a5a46, 0.8], vmHemi: [0xbcd0e4, 0x6a5a46],
  sky: Object.assign({}, ATMO_DEFAULT.sky, { zen: [0.24, 0.42, 0.7], mid: [0.48, 0.62, 0.8], hor: [0.8, 0.82, 0.82], gnd: [0.44, 0.4, 0.34] }),
  envGround: 0x6a5e4e, hdri: null, lit: true, lamps: 0.75, winLit: 0,
  bounce: [1.0, 0.9, 0.75], dust: [0.62, 0.56, 0.46], motes: [1, 0.95, 0.85],
  grade: { lo: [1.0, 1.0, 1.04], hi: [1.04, 1.0, 0.94], exp: 1.0, sat: 0.92, con: 1.06 }, rays: [1.0, 0.9, 0.75],
  impact: [0.62, 0.55, 0.45], wind: [300, 0.1],
});
/* Dry wind ambience (Khamsin's recorded bed: gusts, distant dogs, doves) */
const EFC_LM_SOUND = { pack: 'amb_sable', bed: 0.4, spots: [
  { id: 'a_gust', every: [10, 24], gain: 0.4, dist: [4, 12], y: [2, 7] },
  { id: 'a_dog', every: [25, 60], gain: 0.3, dist: [70, 130], y: [0, 2] },
  { id: 'a_dove', every: [16, 36], gain: 0.3, dist: [15, 40], y: [5, 10] },
] };

/* ---------- Low-poly vertex-coloured parts (trees, rocks, hills), merged into one mesh per map after the build ---------- */
function efcLmPart(geo, hex, x, y, z, rx, ry, rz, s) { EFC_LM.parts.push([geo, hex, efcWmM(x, y, z, rx, ry, rz, s)]); }
/* Nature parts sit in the full afternoon sun with no baked shade, so their material dims the vertex colours (vehicles keep theirs) */
function efcLmMaterial(nature) {
  if (!EFC_LM.mat) EFC_LM.mat = { veh: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8, metalness: 0.1 }),
    nat: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0, color: 0xb0b0b0 }) };
  return nature ? EFC_LM.mat.nat : EFC_LM.mat.veh;
}
/* The parts collected during the build, as one static mesh under the map root (freed with the map) */
function efcLmFlush() {
  for (const [list, shadow] of [[EFC_LM.parts, true], [EFC_LM.far, false]]) {
    if (!list.length) continue;
    const m = new THREE.Mesh(efcWmMerge(list), efcLmMaterial(true));
    m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix();
    mapAdd(m);
    list.length = 0;
  }
}
/* Olive tree: twisted trunk and three flat grey-green crowns; trunk collision only */
function efcLmOlive(x, z, s = 1) {
  const R = EFC_LM.R, h = 2.2 * s, lean = R.range(-0.25, 0.25);
  efcLmPart(efcWmCyl(0.2 * s, h, 6), 0x3a2e24, x, h / 2, z, lean, 0, -lean);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + R() * 0.6, d = 0.9 * s;
    efcLmPart(new THREE.IcosahedronGeometry(1.2 * s, 0), R.pick([0x3d4a28, 0x46522e, 0x354226]), x + Math.cos(a) * d, h + 0.3 * s + R() * 0.4, z + Math.sin(a) * d, R(), R(), 0, [1.1, 0.62, 1.1]);
  }
  WORLD.col({ x0: x - 0.25, x1: x + 0.25, y0: 0, y1: h, z0: z - 0.25, z1: z + 0.25 }, 'wood');
}
/* Cypress: dark green flame */
function efcLmCypress(x, z, h = 7) {
  efcLmPart(new THREE.ConeGeometry(0.9, h, 6), 0x1f2b18, x, h / 2 + 0.4, z, 0, EFC_LM.R() * TAU, 0);
  efcLmPart(efcWmCyl(0.16, 0.6, 5), 0x30261c, x, 0.3, z);
  WORLD.col({ x0: x - 0.4, x1: x + 0.4, y0: 0, y1: h * 0.6, z0: z - 0.4, z1: z + 0.4 }, 'wood');
}
/* Scrub bush (no collision: bullets and soldiers pass, eyes do not see much through it) */
function efcLmBush(x, z, s = 1) {
  efcLmPart(new THREE.IcosahedronGeometry(0.7 * s, 0), EFC_LM.R.pick([0x3f4024, 0x353f22, 0x4a4630]), x, 0.35 * s, z, EFC_LM.R(), EFC_LM.R(), 0, [1.2, 0.7, 1.0]);
}
/* Rock: one faceted block, collision box to its height (cover); w, h, d its size */
function efcLmRock(x, z, w, h, d, col = true) {
  const R = EFC_LM.R;
  efcLmPart(new THREE.DodecahedronGeometry(0.5, 0), R.pick([0x5c574d, 0x665f52, 0x524d44]), x, h * 0.42, z, R() * 0.3, R() * TAU, R() * 0.3, [w, h, d]);
  if (col) WORLD.col({ x0: x - w * 0.36, x1: x + w * 0.36, y0: 0, y1: h * 0.8, z0: z - d * 0.36, z1: z + d * 0.36 }, 'concrete');
}
/* Rocky ridge along a line of points: big blocks side by side (a cover line, the valley sides of the convoy map) */
function efcLmRidge(pts, w, h, step = 3) {
  const R = EFC_LM.R;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = hyp(bx - ax, bz - az), n = Math.max(1, Math.round(L / step));
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; efcLmRock(lerp(ax, bx, t) + R.range(-0.6, 0.6), lerp(az, bz, t) + R.range(-0.6, 0.6), w * R.range(0.8, 1.2), h * R.range(0.75, 1.15), w * R.range(0.8, 1.2)); }
  }
}
/* Far hills all around (no collision, past the play area): squashed low-poly mounds */
function efcLmHills(r0, r1, n, seed) {
  const R = rngOf(seed);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + R.range(-0.15, 0.15), r = R.range(r0, r1), s = R.range(40, 90);
    EFC_LM.far.push([new THREE.IcosahedronGeometry(1, 1), R.pick([0x6a6048, 0x5d5a40, 0x72684e, 0x53553c]), efcWmM(Math.cos(a) * r, -s * 0.12, Math.sin(a) * r, 0, R() * TAU, 0, [s, s * R.range(0.22, 0.4), s * R.range(0.7, 1.1)])]);
  }
}

/* ---------- Built pieces (engine materials) ---------- */
/* Dry-stone field wall, waist high (cover); along x or z by its longer side */
function efcLmFieldWall(x0, x1, z0, z1, h = 1.1) { box('stone', x0, x1, 0, h, z0, z1, { tint: EFC_LM_TINT.stoneDark, m: 'concrete' }); }
/* Shepherd's hut (raid insert): stone walls, flat slab roof, one door 2 m wide (the nav grid needs it) facing [dx, dz] (an axis), no window, so nobody inside sees a post.
   Returns the insert point 1.2 m inside the door, the squad lining up behind it. Inside 3 x 4 m (doors along the long side). */
function efcLmHut(cx, cz, dx, dz) {
  const t = 0.4, h = 2.6, alongX = dz !== 0, hw = (alongX ? 3.6 : 5) / 2, hd = (alongX ? 5 : 3.6) / 2;
  const x0 = cx - hw, x1 = cx + hw, z0 = cz - hd, z1 = cz + hd, w = { tint: EFC_LM_TINT.stone, frameTint: [0.42, 0.34, 0.26] }, door = (c) => [{ a0: c - 1, a1: c + 1, b0: 0, b1: 2.2 }];
  wallOpen('stone', 'x', z0 + t / 2, t, x0, x1, 0, h, dz < 0 ? door(cx) : [], w);
  wallOpen('stone', 'x', z1 - t / 2, t, x0, x1, 0, h, dz > 0 ? door(cx) : [], w);
  wallOpen('stone', 'z', x0 + t / 2, t, z0 + t, z1 - t, 0, h, dx < 0 ? door(cz) : [], w);
  wallOpen('stone', 'z', x1 - t / 2, t, z0 + t, z1 - t, 0, h, dx > 0 ? door(cz) : [], w);
  box('concrete', x0 - 0.2, x1 + 0.2, h, h + 0.18, z0 - 0.2, z1 + 0.2, { tint: [0.5, 0.48, 0.44] });
  const ix = cx + dx * (alongX ? hd : hw) - dx * 1.2, iz = cz + dz * (alongX ? hd : hw) - dz * 1.2;
  return { x: +ix.toFixed(2), z: +iz.toFixed(2), yaw: Math.atan2(dx, dz), line: [-dx, -dz] };
}
/* Village house: solid island block with a tiled or flat roof (no interior), walls in limewash or stone */
function efcLmHouse(x0, x1, z0, z1, h, faces, stone) {
  building(x0, x1, z0, z1, h, { key: stone ? 'stone' : 'plaster', tint: stone ? EFC_LM_TINT.stone : EFC_LM_TINT.plaster, style: 'colonial', faces, pitched: !stone });
}
/* Ruined house: two broken stone walls (a corner), chest to head high; [x, z] corner, lengths along x and z (signed) */
function efcLmRuin(x, z, lx, lz, h = 2) {
  const xa = Math.min(x, x + lx), xb = Math.max(x, x + lx), za = Math.min(z, z + lz), zb = Math.max(z, z + lz), t = 0.45;
  box('stone', xa, xb, 0, h, z - t / 2, z + t / 2, { tint: EFC_LM_TINT.stoneDark, m: 'concrete' });
  box('stone', x - t / 2, x + t / 2, 0, h * 0.75, za, zb, { tint: EFC_LM_TINT.stoneDark, m: 'concrete' });
}
/* Occupier barrier: a run of filled gabion baskets (HESCO-like), 2.2 m high, along the longer side */
function efcLmBarrier(x0, x1, z0, z1, h = 2.2) {
  box('burlap', x0, x1, 0, h, z0, z1, { tint: EFC_LM_TINT.hesco, m: 'dirt' });
  const M = DECOR, alongX = x1 - x0 >= z1 - z0, L = alongX ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(L / 1.1));
  M.save().color([0.55, 0.56, 0.54]).local(1); M.cls = 1;
  for (let i = 0; i <= n; i++) { const s = (alongX ? x0 : z0) + (L * i) / n; if (alongX) M.boxB('steel', s - 0.03, s + 0.03, 0, h + 0.02, z0 - 0.02, z1 + 0.02); else M.boxB('steel', x0 - 0.02, x1 + 0.02, 0, h + 0.02, s - 0.03, s + 0.03); }
  M.restore();
  // earth heaped on top of every basket, wire mesh lines, a coil of razor wire along the crown
  const R = rngOf(Math.round(x0 * 7 + z0 * 13) + 900), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, wd = (alongX ? z1 - z0 : x1 - x0) / 2;
  M.save().move(cx, 0, cz); if (!alongX) M.rotY(Math.PI / 2); M.cls = 1; M.color([0.72, 0.6, 0.44]).world(1);
  for (let i = 0; i < n; i++) { const u0 = -L / 2 + (L * i) / n + 0.05, u1 = u0 + L / n - 0.1, k = h + R.range(0.1, 0.24), um = (u0 + u1) / 2, v = wd - 0.06; for (const [p, q] of [[[u0, h, -v], [u1, h, -v]], [[u1, h, -v], [u1, h, v]], [[u1, h, v], [u0, h, v]], [[u0, h, v], [u0, h, -v]]]) { const nx = (p[0] + q[0]) / 2 - um, nz = (p[2] + q[2]) / 2, l = hyp(nx, nz) || 1; M.tri3('dirt', p, q, [um + R.range(-0.1, 0.1), k, 0], [nx / l * 0.35, 0.93, nz / l * 0.35]); } }
  M.color([0.5, 0.51, 0.5]).local(1); for (const y of [0.55, 1.1, 1.65]) for (const v of [-wd - 0.015, wd + 0.015]) M.boxB('steel', -L / 2, L / 2, y - 0.012, y + 0.012, v - 0.008, v + 0.008);
  if (L > 3) { const P = [], turns = Math.round(L / 0.42); for (let i = 0; i <= turns * 6; i++) { const a = (i / 6) * TAU; P.push([-L / 2 + (L * i) / (turns * 6), h + 0.42 + Math.sin(a) * 0.27, Math.cos(a) * 0.27]); } M.color([0.62, 0.63, 0.62]); M.tube('steel', 0.011, P, 3); }
  M.restore();
}
/* Watchtower: steel deck at y on four legs, sandbag parapet, stair ramp along +x or -x side; deck w x w centred on (cx, cz) */
function efcLmTower(cx, cz, y = 3.6, w = 3.6, side = 1) {
  const h = w / 2;
  clvSlab(cx - h, cx + h, cz - h, cz + h, y, null, [0.42, 0.42, 0.4]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box('steel', cx + sx * (h - 0.15) - 0.12, cx + sx * (h - 0.15) + 0.12, 0, y - 0.22, cz + sz * (h - 0.15) - 0.12, cz + sz * (h - 0.15) + 0.12, { tint: CLV_TINT.steel, m: 'metal' });
  box('steel', cx - h, cx + h, y + 2.3, y + 2.45, cz - h, cz + h, { tint: EFC_LM_TINT.occDark, m: 'metal' }); // roof
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box('steel', cx + sx * (h - 0.1) - 0.05, cx + sx * (h - 0.1) + 0.05, y, y + 2.3, cz + sz * (h - 0.1) - 0.05, cz + sz * (h - 0.1) + 0.05, { tint: CLV_TINT.steel, m: 'metal', collide: false });
  // cross braces, a searchlight on the roof's edge, a pitched tin cover
  const M = DECOR; M.save().color(CLV_TINT.steel).local(1); M.cls = 1;
  for (const s of [-1, 1]) for (const d of [-1, 1]) { const a = h - 0.15; M.tube('steel', 0.03, [[cx + s * a, 0.3, cz - d * a], [cx + s * a, y - 0.4, cz + d * a]], 4); M.tube('steel', 0.03, [[cx - d * a, 0.3, cz + s * a], [cx + d * a, y - 0.4, cz + s * a]], 4); }
  M.color([0.24, 0.26, 0.24]); M.save().move(cx + (side > 0 ? -1 : 1) * (h - 0.25), y + 2.62, cz - h + 0.3).rotX(0.35); M.cyl('steel', 0.2, 0.34, 12); M.restore(); M.boxB('steel', cx - h - 0.15, cx + h + 0.15, y + 2.45, y + 2.5, cz - h - 0.15, cz + h + 0.15); M.restore();
  // parapet on three sides (the stair side open), waist high
  const p = 0.3, ph = 1.0;
  box('burlap', cx - h, cx + h, y, y + ph, cz - h, cz - h + p, { tint: EFC_LM_TINT.hesco, m: 'dirt' });
  box('burlap', cx - h, cx + h, y, y + ph, cz + h - p, cz + h, { tint: EFC_LM_TINT.hesco, m: 'dirt' });
  if (side > 0) box('burlap', cx - h, cx - h + p, y, y + ph, cz - h + p, cz + h - p, { tint: EFC_LM_TINT.hesco, m: 'dirt' });
  else box('burlap', cx + h - p, cx + h, y, y + ph, cz - h + p, cz + h - p, { tint: EFC_LM_TINT.hesco, m: 'dirt' });
  // stair: a ramp from the ground up to the open side's deck edge
  const sx0 = side > 0 ? cx + h : cx - h - y * 1.6, sx1 = side > 0 ? cx + h + y * 1.6 : cx - h;
  clvStair(sx0, sx1, cz - 0.6, cz + 0.6, 'x', side > 0 ? y : 0, side > 0 ? 0 : y);
}
/* Static military truck (Occupier olive, red-marked door: Claudov's army truck) along x or z */
function efcLmTruck(x, z, rot, wreck = false) { vehicle(PF.truck('army', { wreck }), x, 0, z, rot, { tint: wreck ? undefined : [0.34, 0.37, 0.31] }); }

/* ---------- Occupier APC (8x8): low-poly vertex-coloured, intact or burnt out. Long axis along local z (+z = the nose) ---------- */
function efcLmApcParts(wreck) {
  const C = EFC_LM_APC, P = [], hull = wreck ? C.burnt : C.hull, dark = wreck ? C.char : C.dark, red = wreck ? C.redBurnt : C.red, lo = wreck ? -0.22 : 0;
  const B = (w, h, d, hex, x, y, z, rx, ry, rz) => P.push([efcWmBox(w, h, d), hex, efcWmM(x, y + lo, z, rx, ry, rz)]);
  // wheels: four axles, two at each end
  for (const z of [-2.55, -1.35, 1.25, 2.45]) for (const sx of [-1, 1]) P.push([efcWmCyl(0.55, 0.36, 10), wreck ? C.char : C.tyre, efcWmM(sx * 1.25, 0.55 + lo * 0.6, z, 0, 0, Math.PI / 2)]);
  B(2.4, 0.9, 6.6, dark, 0, 1.05, 0); // lower hull between the wheels
  B(2.9, 0.75, 6.2, hull, 0, 1.75, -0.2); // upper hull
  B(2.9, 0.5, 1.4, hull, 0, 1.55, 3.3, -0.55, 0, 0); // sloped nose plate
  B(2.7, 0.35, 5.6, hull, 0, 2.27, -0.4); // deck
  B(2.95, 0.12, 6.0, dark, 0, 1.38, -0.2); // fender line
  for (const sx of [-1, 1]) { B(0.05, 0.42, 1.1, red, sx * 1.46, 1.8, 0.9); B(0.05, 0.42, 0.25, dark, sx * 1.465, 1.8, 0.9); } // red side plates with a black bar
  B(0.9, 0.25, 0.35, C.glass, -0.6, 2.05, 2.95, -0.5, 0, 0); B(0.9, 0.25, 0.35, C.glass, 0.6, 2.05, 2.95, -0.5, 0, 0); // vision blocks
  B(0.5, 0.18, 0.5, dark, -0.8, 2.52, -2.4); B(0.5, 0.18, 0.5, dark, 0.8, 2.52, -2.4); // rear hatches
  if (wreck) { // rust burnt through the paint, the open turret ring, a hatch thrown on the deck
    B(1.6, 0.06, 1.9, C.rust, 0.2, 2.46, 0.4); B(1.5, 0.08, 1.5, C.char, 0, 2.48, 0.6); B(0.9, 0.08, 0.9, C.rust, -0.7, 2.5, -1.2, 0.2, 0.5, 0);
    for (const sx of [-1, 1]) B(0.06, 0.5, 2.2, C.rust, sx * 1.47, 1.7, -1.4);
  }
  // turret (blown off and tilted on the wreck)
  const T = wreck ? { x: 2.6, y: 0.75, z: -0.8, rx: 0.25, ry: 0.9, rz: -1.1 } : { x: 0, y: 2.45, z: 0.6, rx: 0, ry: 0, rz: 0 };
  const tm = (x, y, z, rx, ry, rz) => new THREE.Matrix4().multiplyMatrices(efcWmM(T.x, T.y + lo, T.z, T.rx, T.ry, T.rz), efcWmM(x, y, z, rx, ry, rz));
  P.push([new THREE.CylinderGeometry(0.75, 0.95, 0.55, 8), hull, tm(0, 0.28, 0)]);
  P.push([new THREE.CylinderGeometry(0.78, 0.78, 0.12, 8), red, tm(0, 0.5, 0)]); // the red band
  P.push([efcWmCyl(0.07, 2.3, 6), dark, tm(0, 0.3, 1.6, Math.PI / 2, 0, 0)]); // main gun
  P.push([efcWmCyl(0.12, 0.4, 6), dark, tm(0, 0.3, 0.75, Math.PI / 2, 0, 0)]); // mantlet
  P.push([efcWmBox(0.35, 0.2, 0.5), dark, tm(-0.45, 0.62, -0.1)]); // sight box
  return P;
}
/* Collision boxes of the APC at (x, z), long axis along x (axis 'x') or z */
function efcLmApcCol(x, z, axis, wreck) {
  const L = 3.5, W = 1.5, top = wreck ? 2.0 : 2.45, a = axis === 'x';
  WORLD.col({ x0: x - (a ? L : W), x1: x + (a ? L : W), y0: 0, y1: top, z0: z - (a ? W : L), z1: z + (a ? W : L) }, 'metal');
}
/* The APC as a group with both looks (intact shown); returns { root, intact, wreck } */
function efcLmApc(x, z, yaw, wreck = false) {
  const g = new THREE.Group(), mk = (w) => { const m = new THREE.Mesh(efcWmMerge(efcLmApcParts(w)), efcLmMaterial()); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const intact = mk(false), burnt = mk(true);
  intact.visible = !wreck; burnt.visible = wreck;
  g.position.set(x, 0, z); g.rotation.y = yaw;
  mapAdd(g);
  efcLmApcCol(x, z, Math.abs(Math.sin(yaw)) > 0.7 ? 'x' : 'z', wreck);
  return { root: g, intact, wreck: burnt, x, z, yaw };
}

/* ---------- Map registration shared by the two maps ---------- */
/* Common definition fields (Claudov's port materials and kit, the island look); the map file adds its own plan and raid data */
function efcLmDef(o) {
  return Object.assign({
    type: 'open',
    near: { x: 72, z: 72 },
    light: { d: 0.75 },
    textures: EFC_LM_TEXTURES,
    surfaces: [...PORT_SURFACES, 'drystone', 'barkw', 'logend'],
    kit: () => { efcYvPortKit(); TEX.cyfol = cyFloraAtlas(); },
    materials: (M) => efcLcMaterials(M),
    sound: EFC_LM_SOUND,
    landmarks: [],
    splat: { x0: -80, z0: -80, w: 160, d: 160, ppm: 2 },
    far: 520,
    unload() { EFC_LM.splat = null; EFC_LM.R = null; EFC_LM.parts.length = 0; EFC_LM.far.length = 0; },
    mecha: [],
    coverZ: 60,
    heli: [60, 60],
    cam: 70,
    surface: (p) => (p.y > gy0(p.x, p.z) + 0.3 ? 'wood' : 'gravel'),
    skyPhoto: { key: 'kloofendal_48d', rot: 0.35, gain: 1.4 },
    atmo: EFC_LM_ATMO,
    get grass() { return this.relief ? EFC_LC_GRASS : undefined; },
  }, o);
}
