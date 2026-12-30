/* Khamsin re-dressed as Yantov's outskirts (ROADMAP S56, S84, Vincent 22 Dec): a dry hill village above the citadel, the city at the end of its streets. */
/* The engine's desert village (02s-sable.js) keeps its layout, collision boxes, nav and spawns. Around its build this file swaps the
   palette (limewash, ochre, bare limestone, painted shutters), the roofs (terracotta on most houses, solid under the tiles), the wooden
   lattice windows (shutters), the palms (stone pines and olives, same trunks), the market's cloths and lanterns, the sand (dry
   earth), the two minarets (a bell tower to the south, the village water tower to the north: still the landmarks of the two ends), the
   light (the city's one morning sun instead of dusk) and the dunes: olive terraces up the hill to the north, and to the south the shared
   skyline of 84-efc-yantov.js. window.EFC_KHAMSIN_DESERT = true keeps the old village.
   Place in the city: on the hills that close the bay to the north, opposite the quarry. The three streets run north and south: from
   the footbridge and their southern halves the citadel stands over the last roofs, with the glass towers behind it to the left. */
const EFC_YV_HILL = {
  on: !(typeof window !== 'undefined' && window.EFC_KHAMSIN_DESERT === true),
  // name assumed on 22 Dec, like the harbour's and the quarry's; easy to change here
  name: 'Yantov Outskirts', tag: 'Hill village', desc: 'A dry hill village above the citadel, where the olive terraces end and the city begins. The Occupier holds the covered market.',
  origin: [190, -330], seed: 7709, level: 20, flat: [54, 68], blend: 60, // in city coordinates; height above the harbour; half-sizes of the level ground and the length of its slopes (m)
  rise: 27, // the hill behind the village, over its streets (m)
  words: { 'CAFÉ DU SOUK': 'HILL CAFE' }, // the shared shop signs (84a) say the rest
  zones: { 'Base Alpha': 'City road', 'Base Bravo': 'Hill road', 'Portail': 'Gateway', 'Maison': 'Balcony house', 'Balcon': 'Balcony', 'Long': 'Long street', 'Ruelle': 'Alley', 'Portes': 'Wall gate',
    'Passerelle': 'Footbridge', 'Rue centrale': 'Main street', 'Souk': 'Covered market', 'Passage': 'Passage', 'Hangar': 'Packing shed', 'Arrière-cour': 'Back yard', 'Goulet': 'Narrows', 'Conteneurs': 'Container yard' },
  // limewash gone ochre with the dust of the hills (nine entries, like the engine's table: same draws)
  wash: [[0.96, 0.94, 0.88], [0.92, 0.8, 0.62], [0.97, 0.96, 0.92], [0.92, 0.85, 0.74], [0.9, 0.74, 0.64], [0.95, 0.92, 0.84], [0.9, 0.82, 0.75], [0.94, 0.88, 0.76], [0.93, 0.84, 0.76]],
  stoneShare: 0.24, pitched: 0.74, // shares of the houses in bare limestone, and under tiles
  awning: [[0.72, 0.34, 0.24], [0.34, 0.46, 0.34], [0.8, 0.68, 0.44], [0.32, 0.44, 0.52], [0.86, 0.83, 0.74], [0.62, 0.4, 0.24]],
  south: [4.6, 6.4], // heights of the houses on the city side: low, the citadel shows over them
  earth: [0.76, 0.73, 0.68], plain: [0.62, 0.57, 0.44], sea: [0.1, 0.24, 0.32], wall: [[0.7, 0.66, 0.56], [0.64, 0.6, 0.5], [0.76, 0.71, 0.6]],
  atmo: { sun: [0.7, 0.56, -0.263], sunI: 2.7, fogD: 0.0026, fog: [0.82, 0.76, 0.65], fogH: [60, 0], fogSun: 1.2, hdri: 'sky', volOpen: true, lit: false, bloom: [0.2, 0.55, 1.1] },
};
/* The land in city coordinates: the shared ground, the village's level terrace cut into it, the hill rising behind */
function efcYvHillLand(base, x, z) {
  const S = EFC_YV_HILL, mx = x - S.origin[0], mz = z - S.origin[1], d = Math.hypot(Math.max(0, Math.abs(mx) - S.flat[0]), Math.max(0, Math.abs(mz) - S.flat[1]));
  const hill = (S.level + S.rise + 5 * Math.sin(mx / 37 + 0.6) + 3 * Math.sin(mx / 15)) * smoothstep(-66, -132, mz) * smoothstep(-330, -190, mx);
  return lerp(S.level - 0.2, Math.max(base(x, z), hill, mz < 0 ? S.level * smoothstep(-240, -120, mx) : -1), smoothstep(0, S.blend, d));
}
/* In place of the dunes, the far quarters and the minarets (backdrop, 02s-sable.js) */
function efcYvHillBackdrop() {
  const S = EFC_YV_HILL, M = DECOR, R = rngOf(S.seed), [ox, oz] = S.origin, base = efcYvGround, land = (x, z) => efcYvHillLand(base, x, z), Y = (x, z) => land(x + ox, z + oz) - S.level;
  efcYvHillBellTower(-8, 53); efcYvHillWaterTower(-8, -53);
  M.save().move(0, -S.level, 0);
  efcYvGround = land; // eslint-disable-line no-func-assign -- efcYvSkyline reads it for the land and the houses; put back below
  try { efcYvSkyline({ origin: S.origin, rot: 0, seed: S.seed, clear: (x, z) => z < 80 && Math.abs(x) < 100 }); } finally { efcYvGround = base; } // eslint-disable-line no-func-assign
  WORLD.force = 'far';
  // the slope down to the city, the valley floor, the sea past the harbour
  M.save().color(EFC_YANTOV.hill).local(1); M.cls = 1;
  M.surf('rock', 30, 14, (u, v) => { const x = lerp(20, 380, u), z = lerp(-246, -150, v); return [x - ox, land(x, z) - 0.05, z - oz]; }, { uL: 120, vL: 32, flipN: true });
  const flat = (x0, x1, z0, z1, y, c) => { M.color(c); M.quad('efcLeaf', [x0 - ox, y, z0 - oz], [x1 - ox, y, z0 - oz], [x1 - ox, y, z1 - oz], [x0 - ox, y, z1 - oz], [0, 1, 0]); };
  flat(-32, 345, -240, 470, -0.7, S.plain); flat(-900, -32, -900, 900, -1.6, S.sea);
  M.restore(); M.restore();
  // height a house of half-size r stands at: its lowest corner, so it is dug into the slope
  const seat = (x, z, r) => Math.min(...[[-r, -r], [r, -r], [-r, r], [r, r]].map(([a, b]) => Y(x + a, z + b)));
  const house = (x, z) => { const w = R.range(7, 11), d = R.range(6.5, 9), h = R.pick([3.6, 4, 6, 6.4]); M.save().move(x, seat(x, z, 4.5), z).rotY(R.range(-0.2, 0.2) + (R() < 0.5 ? Math.PI / 2 : 0)); efcYvHouse(M, R, w, d, h); M.restore(); };
  // the rest of the village: thick to the east and west, climbing the foot of the hill, thin on the city side
  for (const s of [1, -1]) for (let z = -88; z <= 70; z += 13) for (const x of [54, 68, 84]) if (R() < 1.15 - x / 110) house(s * (x + R.range(-2, 2)), z + R.range(-2, 2));
  for (let x = -44; x <= 44; x += 13) for (const z of [-68, -82]) if (R() < 0.75) house(x + R.range(-2, 2), z + R.range(-2, 2));
  for (const x of [-46, -33, 38, 50]) house(x, 70 + R.range(-1, 3));
  // olive terraces up the hill: dry-stone walls along the slope, a row of trees above each
  for (let k = 0; k < 5; k++) {
    const z0 = -92 - k * 8.5;
    for (let x = -150; x < 150; x += 6) {
      if (R() < 0.14) continue;
      const a = x, b = x + 6, za = z0 + 3 * Math.sin(a / 23 + k), zb = z0 + 3 * Math.sin(b / 23 + k), ya = Y(a, za), yb = Y(b, zb);
      M.save().color(R.pick(S.wall)).world(1); M.cls = 1;
      M.quad('stone', [a, ya - 1, za], [b, yb - 1, zb], [b, yb + 1, zb], [a, ya + 1, za], [0, 0, 1]);
      M.quad('stone', [a, ya + 1, za], [b, yb + 1, zb], [b, yb + 1, zb - 0.6], [a, ya + 1, za - 0.6], [0, 1, 0]); M.restore();
      if (R() < 0.72) { const tx = a + R.range(1, 5), tz = za - R.range(2.4, 4.4); M.place(PF.efcMedTree('olive', R.pick([3.6, 4.2, 4.8]), 1 + Math.floor(R() * 6)), tx, Y(tx, tz) - 0.2, tz, R() * TAU, { nocol: true }); }
    }
  }
  // cypresses and pines between the houses, dry scrub on the slopes
  for (let i = 0; i < 130; i++) {
    const x = R.range(-150, 150), z = R.range(-88, 112); if ((Math.abs(x) < 50 && Math.abs(z) < 64) || (z > 0 && Math.abs(x) < 34)) continue;
    const k = R.pick(['cypress', 'olive', 'olive', 'pine']); M.place(PF.efcMedTree(k, k === 'olive' ? 4.4 : R.pick([7, 8, 9]), 1 + (i % 4)), x, Y(x, z) - 0.2, z, R() * TAU, { nocol: true });
  }
  M.save().local(1); M.cls = 1;
  for (let i = 0; i < 260; i++) {
    const x = R.range(-150, 150), z = R() < 0.6 ? R.range(-130, -72) : R.range(72, 130), r = R.range(0.5, 1.3); if (Math.abs(x) < 50 && Math.abs(z) < 72) continue;
    M.save().move(x, Y(x, z) - 0.15, z).rotY(R() * TAU).color(R.pick([[0.42, 0.43, 0.28], [0.5, 0.48, 0.32], [0.55, 0.5, 0.36]])); M.lathe('efcLeaf', [[r * 0.8, 0], [r, r * 0.4], [r * 0.6, r * 0.8], [0, r * 0.95]], 6, { sharp: 0.2 }); M.restore();
  }
  M.restore(); WORLD.force = null;
}
/* South landmark: the village bell tower (square, open belfry, tiled cap), on the south minaret's spot. Solid up to its cap, in steps */
function efcYvHillBellTower(x, z) {
  const M = DECOR, Y = EFC_YANTOV;
  M.save().move(x, 0, z).color(Y.stone[1]).world(1); M.boxB('stone', -2.2, 2.2, 0, 16, -2.2, 2.2, { skip: 'y' });
  M.color(Y.stone[2]); for (const y of [8, 15.6]) M.boxB('stone', -2.42, 2.42, y, y + 0.4, -2.42, 2.42);
  for (const [a, b] of [[-2.2, -2.2], [1.4, -2.2], [-2.2, 1.4], [1.4, 1.4]]) M.boxB('stone', a, a + 0.8, 16, 19.4, b, b + 0.8, { skip: 'y' });
  M.boxB('stone', -2.5, 2.5, 19.4, 20, -2.5, 2.5);
  M.color(Y.roof[0]); efcYvHipRoof(M, 5, 5, 20, 3);
  M.color([0.5, 0.36, 0.16]).local(1); M.save().move(0, 19, 0); M.lathe('steel', [[0, 0], [0.25, -0.05], [0.5, -0.7], [0.72, -1.4], [0.6, -1.42], [0, -1.42]], 12); M.restore();
  M.color([0.05, 0.05, 0.06]); for (const s of [1, -1]) for (const y of [4.6, 11]) M.boxB('dark', -0.22, 0.22, y, y + 1.5, s * 2.2 - 0.02, s * 2.2 + 0.02);
  M.col(-2.2, 2.2, 0, 20, -2.2, 2.2, 'concrete');
  for (let k = 0; k < 7; k++) { const q = 2.5 * (1 - k / 7); M.col(-q, q, 20, 20 + (3 * (k + 0.5)) / 7, -q, q, 'concrete'); }
  M.restore();
}
/* North landmark: the village water tower (six concrete legs, a banded tank under a low cone), on the north minaret's spot */
function efcYvHillWaterTower(x, z) {
  const M = DECOR, Y = EFC_YANTOV, H = 15;
  M.save().move(x, 0, z).color(Y.concrete[2]).local(1);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; M.tube('concrete', 0.32, [[Math.cos(a) * 2.7, 0, Math.sin(a) * 2.7], [Math.cos(a) * 2.2, H, Math.sin(a) * 2.2]], 6); }
  M.color(Y.concrete[1]); for (const y of [6.5, 11]) { M.save().move(0, y, 0); M.cyl('concrete', 2.75 - y * 0.03, 0.35, 12); M.restore(); }
  M.save().move(0, 0, 0); M.cyl('steel', 0.3, H, 8, { caps: '' }); M.restore();
  M.color([0.9, 0.86, 0.76]); M.save().move(0, H, 0); M.lathe('concrete', [[0, 0], [2.2, 0], [3.7, 1.7], [3.7, 5.6], [3.9, 5.7], [3.9, 5.95], [0, 5.95]], 18, { sharp: 0.3 }); M.restore();
  M.color([0.36, 0.5, 0.46]); M.save().move(0, H + 3.1, 0); M.cyl('paint', 3.74, 1.1, 18, { caps: '' }); M.restore(); // painted band
  M.color(Y.roof[1]); M.save().move(0, H + 5.95, 0); M.lathe('steel', [[3.9, 0], [0.5, 1.5], [0, 1.6]], 18, { sharp: 0.2 }); M.restore();
  M.col(-2.4, 2.4, 0, H, -2.4, 2.4, 'concrete'); M.col(-3.2, 3.2, H, H + 5.95, -3.2, 3.2, 'concrete');
  for (let k = 0; k < 4; k++) { const q = 3.2 * (1 - k / 4); M.col(-q, q, H + 5.95, H + 5.95 + 1.6 * (k + 0.5) / 4, -q, q, 'concrete'); }
  M.restore();
}
/* The market's cloths: the engine's atlas (soukToileTex: 1024 px, four bands of 256, 10 px margins) in plain awning stripes */
function efcYvHillCloth() {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), R = rngOf(1291);
  const sets = [['#e9e0c8', '#a5533a'], ['#ece5d2', '#5d7a66'], ['#e6d8b4', '#c79a4e'], ['#ebe4d3', '#5b7487']];
  sets.forEach(([a, b], k) => {
    g.fillStyle = a; g.fillRect(0, k * 256, S, 256);
    g.fillStyle = b; for (let y = 10; y < 246; y += 48) g.fillRect(0, k * 256 + y + (k % 2) * 12, S, k % 2 ? 14 : 24);
    g.drawImage(c, 0, k * 256 + 10, S, 1, 0, k * 256, S, 10); g.drawImage(c, 0, k * 256 + 245, S, 1, 0, k * 256 + 246, S, 10); // margins: the band's edge again
  });
  for (let k = 0; k < 9000; k++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,250,235' : '30,20,10'},${R() * 0.06})`; g.fillRect(R() * S, R() * S, 1 + R() * 6, 1); }
  const t = canvasOnce(new THREE.CanvasTexture(c)); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.flipY = false; t.wrapS = THREE.RepeatWrapping;
  return { map: t, normal: null };
}
/* Run the engine's build with this village's houses, windows, roofs and backdrop in place of the desert ones */
function efcYvHillBuild(fn) {
  const S = EFC_YV_HILL, Y = EFC_YANTOV, building0 = building, lattice0 = mashrabiya, roof0 = pitchedRoof, backdrop0 = backdrop, rng0 = rngOf, plane0 = DECOR.plane;
  /* eslint-disable no-func-assign, no-global-assign */
  building = (x0, x1, z0, z1, h, o = {}) => {
    const q = rng0(Math.round(x0 * 31 + z0 * 57) + 8420), stone = o.key === 'brick' || q() < S.stoneShare, tiled = q() < S.pitched, plain = !o.key || o.key === 'plaster';
    // the ring of houses round the streets: low towards the city, a village's height elsewhere (never under 7 m by the yards, where a stack of containers stands)
    const h1 = z0 >= 50 ? lerp(S.south[0], S.south[1], (h - 7) / 7) : z1 <= -50 ? lerp(5.6, 8, (h - 7) / 7) : x1 <= -36 || x0 >= 36 ? lerp(7, 9.2, (h - 7) / 7) : h;
    // the house keeps the draws it had (same doors in the same bays: NO_DOOR lists the blocked ones), less those a stone front does not make
    const r = rng0(Math.round(x0 * 73 + z0 * 131 + h * 17) + 9001); if (stone) for (let n = (o.tint ? 0 : 1) + (plain ? 1 : 0); n > 0; n--) r();
    let first = true; rngOf = (s) => (first ? ((first = false), r) : rng0(s));
    try { building0(x0, x1, z0, z1, h1, Object.assign({}, o, { pitched: tiled }, stone ? { key: 'stone', tint: q.pick(Y.stone) } : null)); } finally { rngOf = rng0; }
  };
  mashrabiya = (M, op, tint) => { const q = rng0(Math.round(op.x0 * 91 + op.y0 * 13) + 5); windowJoinery(M, op, 0.22, tint, {}); sill(M, op); shutters(M, op, q.pick(Y.shutter), q() < 0.6 ? 'open' : 'closed', q); };
  pitchedRoof = (x0, x1, z0, z1, y, tint, R) => {
    roof0(x0, x1, z0, z1, y, tint, R);
    const M = DECOR, along = x1 - x0 >= z1 - z0, span = along ? z1 - z0 : x1 - x0; // same frame as the roof's: solid steps under the tiles, the Marksman stands on them
    M.save(); if (along) M.move(x0, y, (z0 + z1) / 2); else M.move((x0 + x1) / 2, y, z1).rotY(Math.PI / 2);
    efcRoofCol(M, along ? x1 - x0 : z1 - z0, span, Math.min(3.2, span * 0.24)); M.restore();
  };
  backdrop = efcYvHillBackdrop;
  DECOR.plane = function (mat, w, d, ...a) { return mat === 'ground' ? plane0.call(this, mat, S.flat[0] * 2, S.flat[1] * 2, ...a) : plane0.call(this, mat, w, d, ...a); };
  try { return fn(); } finally { building = building0; mashrabiya = lattice0; pitchedRoof = roof0; backdrop = backdrop0; rngOf = rng0; delete DECOR.plane; }
  /* eslint-enable no-func-assign, no-global-assign */
}
if (typeof MAP_DEFS !== 'undefined' && MAP_DEFS.sable && EFC_YV_HILL.on) {
  const D = MAP_DEFS.sable, S = EFC_YV_HILL, Y = EFC_YANTOV, build0 = D.build, mats0 = D.materials;
  D.kit = () => {
    TEX.toile = efcYvHillCloth(); TEX.cyfol = cyFloraAtlas();
    if (TEX.signs && TEX.signs.map) TEX.signs.map.dispose();
    efcYvSwap(Object.entries(S.words).map(([k, v]) => [EFC_YV_SIGN_WORDS, k, v]), () => { TEX.signs = signAtlas(); });
  };
  D.materials = (M) => {
    mats0(M);
    M('efcLeaf', { color: [1, 1, 1], rough: 0.92, env: 0.12, macro: 0.05 }); // PF.efcMedTree (82d): plain, the colour is in the vertices
    M('cyfol', { tex: 'cyfol', cut: 0.42, rough: 0.8, env: 0.35, macro: 0.25, scale: 1, noNormal: true }); makeWind(MAT.cyfol, WIND_AMP.cyfol, { leaf: true, cards: true }); // the leaves of the near trees
    M('rock', { tex: 'rock', grime: 0.4, macro: 0.5, dust: 0.1 }); // the skyline's hills
    for (const k of ['plaster', 'plaster2']) M(k, { tex: k, grime: 0.55, streak: 0.5, dust: 0.3, macro: 0.32, relief: 0.25 }); // whitewashed every spring: less grime than the desert walls
    M('rooftiles', { tex: 'rooftiles', dust: 0.1, macro: 0.35, env: 0.4, pom: 0.04 }); // the base material's dust shows as white patches in this sun
  };
  const palm = (h, seed, o) => (o && o.v ? PF.cyOlive(4.8, 1 + (seed % 6)) : PF.efcStonePine(h + 1.5, 1, 1 + (seed % 4))); // as on Simoun's coast (82d)
  D.build = function () {
    efcYvSwap([[PAL, 'plaster', S.wash], [PAL, 'shutter', Y.shutter], [PAL, 'door', Y.door], [PAL, 'awning', S.awning], [GROUND_SABLE, 'base', 'pathgravel'], [GROUND_SABLE, 'dirt', S.earth],
      [PF, 'palm', palm], [PF, 'lantern', () => PF.hangLamp(false, 0.9)]], () => efcYvHillBuild(() => build0.call(this)));
    // the crate on each forklift's forks: drawn, but it could be walked into
    for (const s of [1, -1]) WORLD.col({ x0: 29.95, x1: 31.05, y0: 0.2, y1: 1.02, z0: s > 0 ? 37.05 : -38.1, z1: s > 0 ? 38.1 : -37.05 }, 'wood', undefined, false);
  };
  D.textures = [...new Set([...D.textures.filter((t) => t !== 'palmbark'), 'pathgravel', 'rock'])];
  D.surfaces = D.surfaces.filter((t) => t !== 'palmbark');
  D.far = 900;
  D.atmo = Object.assign({}, ATMO_DEFAULT, EFC_YV_HARBOUR.atmo, S.atmo, { grade: Object.assign({}, EFC_YV_HARBOUR.atmo.grade, { hi: [1.08, 1.02, 0.91], exp: 0.92 }), sky: Object.assign({}, MAP_DEFS.embruns.atmo.sky) });
  D.skyPhoto = { key: 'kloofendal_48d', gain: 1.6 }; // the harbour's sky, on the same sun
  const at = (p, y) => [p[0] - S.origin[0], y - S.level, p[1] - S.origin[1]];
  D.landmarks = [[-8, 23, 53, 'bell tower of the village'], [-8, 22, -53, 'water tower'], [...at(Y.citadel, 58), 'citadel'], [...at(Y.towers, 104), 'glass towers']];
  D.zones = D.zones.map(([n, ...r]) => [S.zones[n] || S.zones[Object.keys(S.zones).find((k) => _t(k) === n)] || n, ...r]);
  D.art = { cam: [1.5, 9.5, 6], look: [9, 8.5, 80], fov: 62 }; // menu picture (tools/dev/illustrations.js): over Main street to the bell tower, the citadel and the glass towers
  Object.assign(MAPS.find((q) => q.id === 'sable') || {}, { name: S.name, tag: S.tag, desc: S.desc, yantov: true });
}
