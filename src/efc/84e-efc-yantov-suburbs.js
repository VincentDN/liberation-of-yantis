/* French Dream re-dressed as the suburbs of Yantov (ROADMAP S56): limewashed villas, garden walls and the capital in the valley below. */
/* The engine's housing estate (02ym-pavillons-kit.js, 02yn-french-dream.js) keeps its layout, collision boxes, nav and spawns. Around its
   build this file swaps the palette (limewash, terracotta, painted shutters: the FDP table), the thuja hedges (rendered garden walls with
   tile copings, same boxes), the trees (stone pines, olives, cypresses, same trunks), the garden gnomes (clay jars), every painted text
   (English words in the Yantis script), the light (the harbour's low golden sun) and the backdrop: more villas and a few post-war blocks
   on the hill, then the shared skyline of 84-efc-yantov.js. window.EFC_SUBURBS_FRENCH = true keeps the old look.
   Place in the city: on the ridge east of the cathedral, so Hill street looks straight at its dome, with the citadel to the right and the
   glass towers to the left. The district is a level terrace cut into that ridge (level: its height above the harbour); the street runs
   west and drops off the terrace towards the cathedral and the sea. */
const EFC_YV_SUBURBS = {
  on: !(typeof window !== 'undefined' && window.EFC_SUBURBS_FRENCH === true),
  // name approved by Vincent, 21 Dec
  name: 'Yantov Suburbs', tag: 'Hillside suburbs', desc: 'Villas and walled gardens on the hill above Yantov. The families left in a hurry. The Occupier moved in.',
  origin: [420, -30], rot: 0, seed: 7705, level: 24, flat: [56, 66], blend: 75, // terrace half-sizes and the length of its slopes (m)
  avenue: [-250, 22], // open strip from Hill street down to the cathedral: where it ends, half-width
  // painted words: the French on the left, what the sign says in Yantov on the right (drawn in the Yantis script)
  words: {
    'À VENDRE': 'FOR SALE', 'LOT N° 12': 'PLOT 12', 'Terrain viabilisé, 452 m²': 'Ready to build', 'MAISON TÉMOIN': 'SHOW HOUSE', 'Visite libre': 'Open to visit',
    'Samedi et dimanche, de 10 h à 18 h': 'Every weekend, 10 to 18', 'Résidence': 'Welcome to', 'Les Mésanges': 'The Hill', '24 pavillons de 3 à 5 pièces': '24 houses with gardens',
    'RUE DES': 'HILL', 'MÉSANGES': 'STREET', 'Renseignements au bureau de vente': 'Ask at the sales office', 'DANGER': 'DANGER', 'DE MORT': 'LIVE WIRES',
    'VERRE': 'GLASS', 'Bouteilles, pots et bocaux': 'Bottles and jars', 'PAPIERS': 'PAPER', 'Emballages, cartons et journaux': 'Boxes and newspapers',
    'Votre maison avec jardin': 'A home with a garden', 'à partir de 189 000 €': 'Ready this summer', 'Bureau de vente sur place': 'Sales office here',
    'Dernières maisons': 'The last houses', 'disponibles': 'are waiting', 'De 90 à 120 m²': 'Three or four rooms', 'Garage et jardin clos': 'Garage and walled garden',
  },
  zones: { 'Base Alpha': 'South common', 'Base Bravo': 'North common', 'Chantier': 'Building site', 'Garage': 'Garage', 'Maison témoin': 'Show house', 'Sente': 'Footpath',
    'Piscine': 'Pool', 'Jardins': 'Gardens', 'Raquette': 'Turning circle', 'Rue des Mésanges': 'Hill street', 'Pavillons': 'Villas' },
  // south half cream and ochre, north half white and rose: the two sides of the street stay easy to tell apart
  // (well under 1: the low sun hits these walls square on)
  wallS: [[0.82, 0.76, 0.66], [0.82, 0.68, 0.5], [0.84, 0.8, 0.72], [0.8, 0.72, 0.58]], wallN: [[0.84, 0.84, 0.84], [0.82, 0.66, 0.6], [0.84, 0.82, 0.78], [0.82, 0.72, 0.68]],
  roof: [0.84, 0.5, 0.36], ridge: [0.76, 0.42, 0.3], pitch: 0.42,
  fence: [[0.76, 0.73, 0.68], [0.76, 0.68, 0.56], [0.78, 0.77, 0.74]], // garden walls
  lawn: [0.64, 0.57, 0.45], // dry summer grass (multiplies the whole ground, street included: keep it mild)
  grass: [[0.13, 0.15, 0.04], [0.42, 0.42, 0.15], [0.62, 0.54, 0.28]],
  plain: [0.62, 0.57, 0.44], sea: [0.1, 0.24, 0.32],
  sun: [0.8, 0.3, -0.3], // the harbour's (02u-embruns.js): one time of day for the whole city
};
/* Garden wall in place of a hedge: same box, rendered and limewashed, with a terracotta coping (a stone one on the low front walls) */
function efcYvGardenWall(x0, x1, z0, z1, h = 1.8) {
  const M = DECOR, S = EFC_YV_SUBURBS, k = Math.abs(Math.round(x0 * 7 + z0 * 3)) % S.fence.length, alongX = x1 - x0 > z1 - z0, tall = h > 1.2;
  box('crepi', x0, x1, 0, h, z0, z1, { tint: S.fence[k], m: 'concrete' });
  M.save().world(1);
  if (!tall) { M.color(EFC_YANTOV.stone[0]); M.boxB('stone', x0 - 0.04, x1 + 0.04, h, h + 0.06, z0 - 0.04, z1 + 0.04); M.restore(); return; }
  const o = 0.08, top = h + 0.2, X0 = x0 - o, X1 = x1 + o, Z0 = z0 - o, Z1 = z1 + o, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  M.color(S.roof);
  M.quad('rooftiles', [X0, h - 0.02, Z0], [X1, h - 0.02, Z0], [X1, h - 0.02, Z1], [X0, h - 0.02, Z1], [0, -1, 0]); // the overhang from below: the wall is a head higher than you
  if (alongX) for (const [z, s] of [[Z0, -1], [Z1, 1]]) M.quad('rooftiles', [X0, h - 0.02, z], [X1, h - 0.02, z], [X1, top, cz], [X0, top, cz], [0, 0.9, s * 0.4]);
  else for (const [x, s] of [[X0, -1], [X1, 1]]) M.quad('rooftiles', [x, h - 0.02, Z0], [x, h - 0.02, Z1], [cx, top, Z1], [cx, top, Z0], [s * 0.4, 0.9, 0]);
  if (alongX) for (const [x, s] of [[X0, -1], [X1, 1]]) M.tri3('rooftiles', [x, h - 0.02, Z0], [x, h - 0.02, Z1], [x, top, cz], [s, 0, 0]);
  else for (const [z, s] of [[Z0, -1], [Z1, 1]]) M.tri3('rooftiles', [X0, h - 0.02, z], [X1, h - 0.02, z], [cx, top, z], [0, 0, s]);
  M.restore();
}
/* A low-poly Mediterranean tree (82d-efc-simoun-coast.js) with the trunk collision of the engine tree it stands in for (PF.tree) */
PF.efcYvTree = (kind, h, seed, tr, th) => prefab(`efcYvTree_${kind}_${h}_${seed}_${tr}_${th}`, (M) => {
  M.place(PF.efcMedTree(kind, h, seed), 0, 0, 0);
  M.col(-tr * 0.8, tr * 0.8, 0, th + 0.6, -tr * 0.8, tr * 0.8, 'wood');
});
function efcYvSuburbTree(kind, h = 9, r = 3.4, seed = 1) {
  const k = kind === 'maple' ? 'pine' : ['cypress', 'olive', 'pine'][seed % 3];
  return PF.efcYvTree(k, k === 'olive' ? 4.6 : h + 0.5, 1 + (seed % 4), 0.14 + h * 0.017, h * 0.38);
}
/* Terracotta jar in place of the garden gnome (same prop: it falls and breaks into shards) */
PF.efcYvJar = () => prefab('efcYvJar', (M) => {
  M.local(1); M.color([0.72, 0.4, 0.26]);
  M.lathe('efcLeaf', [[0, 0], [0.07, 0], [0.13, 0.14], [0.125, 0.26], [0.07, 0.38], [0.065, 0.43], [0.09, 0.47], [0.05, 0.47], [0.045, 0.4], [0, 0.4]], 9, { sharp: 0.2 });
  M.col(-0.12, 0.12, 0, 0.5, -0.12, 0.12, 'wood');
});
/* Height of the land at city (x, z) seen from this district: the shared ground with the terrace cut into the ridge */
function efcYvSuburbsGround(base, x, z) {
  const S = EFC_YV_SUBURBS, d = Math.hypot(Math.max(0, Math.abs(x - S.origin[0]) - S.flat[0]), Math.max(0, Math.abs(z - S.origin[1]) - S.flat[1]));
  return lerp(S.level - 0.2, base(x, z), smoothstep(0, S.blend, d));
}
/* 02yn-french-dream.js fdBackdrop asks: the hill, its villas and blocks, the city below (true: done) */
function efcYvSuburbsBackdrop() {
  const S = EFC_YV_SUBURBS; if (!S.on || MAPL.id !== 'lotissement') return false;
  const M = DECOR, R = rngOf(S.seed), [ox, oz] = S.origin, base = efcYvGround, land = (x, z) => efcYvSuburbsGround(base, x, z);
  const Y = (x, z) => land(x + ox, z + oz) - S.level;
  // the shared skyline, seen from the terrace: everything S.level lower, the ridge levelled under the district
  M.save().move(0, -S.level, 0);
  efcYvGround = land; // eslint-disable-line no-func-assign -- efcYvSkyline reads it for the land and the houses; put back below
  try { efcYvSkyline({ origin: S.origin, rot: S.rot, seed: S.seed, clear: (x, z) => (x > -92 && Math.abs(z) < 130) || (x > S.avenue[0] && Math.abs(z) < S.avenue[1]) }); } finally { efcYvGround = base; } // eslint-disable-line no-func-assign
  WORLD.force = 'far';
  // the valley floor under the city and the sea past the harbour (the harbour's own ground plane is not here)
  const flat = (x0, x1, z0, z1, y, c) => { M.color(c).local(1); M.quad('efcLeaf', [x0 - ox, y, z0 - oz], [x1 - ox, y, z0 - oz], [x1 - ox, y, z1 - oz], [x0 - ox, y, z1 - oz], [0, 1, 0]); };
  flat(-32, 345, -470, 470, -0.7, S.plain); flat(-900, -32, -900, 900, -1.6, S.sea);
  M.restore();
  // height a building of half-size r stands at: the lowest corner, so it is dug into the slope and never floats
  const seat = (x, z, r) => Math.min(...[[-r, -r], [r, -r], [-r, r], [r, r], [0, 0]].map(([a, b]) => Y(x + a, z + b)));
  const villa = (x, z, front, alongZ) => { M.save().move(0, seat(x, z, 5) + 0.05, 0); fdFarHouse(x, z, front, R, 'rooftiles', alongZ); M.restore(); };
  // Hill street goes on west to the edge of the terrace and drops towards the city, villas on both sides
  M.save().color([0.5, 0.5, 0.5]).world(1); M.surf('asphalt', 1, 24, (u, v) => { const x = lerp(-36, -130, v), z = lerp(-3, 3, u); return [x, Math.max(Y(x, z), Y(x, 0)) + 0.35 * smoothstep(-50, -60, x) + (x > -56 ? 0.21 : 0), z]; }, { uL: 1.3, vL: 20 }); M.restore();
  for (let x = -46; x > -92; x -= 15) for (const s of [1, -1]) villa(x, s * 14, s);
  // the next streets of the hill, north and south, and up the slope to the east
  for (const s of [1, -1]) for (let x = -76; x <= 110; x += 14) for (const [z, f] of [[54, -s], [74, s], [104, -s]]) { if (R() < 0.18 || (z > 70 && Math.abs(x - 34) < 26)) continue; villa(x + R.range(-1.5, 1.5), s * (z + R.range(-1, 1)), f); }
  for (let z = -42; z <= 42; z += 14) for (const x of [50, 74, 100]) { if (x > 60 && R() < 0.2) continue; villa(x + R.range(-1, 1), z + R.range(-1, 1), 1, true); }
  // a few post-war blocks over the villas' roofs
  for (const [x, z, w, h, r] of [[34, 86, 34, 21, 0.05], [30, -88, 38, 24, -0.06], [128, -30, 32, 18, 1.5], [132, 26, 36, 21, 1.6]]) { M.save().move(x, seat(x, z, w / 2), z).rotY(r); efcYvBlock(M, R, w, 11, h); M.restore(); }
  // cypresses, stone pines and olives between the houses and down the slope
  for (let i = 0; i < 170; i++) {
    const x = R.range(-150, 150), z = R.range(-135, 135); if (Math.abs(x) < 41 && Math.abs(z) < 46) continue;
    if (Math.abs(z) < 8 && x < 0) continue; // the street stays open: it frames the city
    const k = R.pick(['cypress', 'cypress', 'olive', 'pine']), low = x < -50 && Math.abs(z) < 45; // nothing tall in front of the view
    M.place(PF.efcMedTree(low ? 'olive' : k, low || k === 'olive' ? 4.4 : R.pick([7, 8, 9]), 1 + (i % 4)), x, Y(x, z) - 0.2, z, R() * TAU, { nocol: true });
  }
  WORLD.force = null;
  return true;
}
if (typeof MAP_DEFS !== 'undefined' && MAP_DEFS.lotissement && EFC_YV_SUBURBS.on) {
  const D = MAP_DEFS.lotissement, S = EFC_YV_SUBURBS, Y = EFC_YANTOV, build0 = D.build, kit0 = D.kit, mats0 = D.materials;
  D.kit = () => efcYvSwap([[EFC_YV_HARBOUR, 'words', S.words]], () => efcYvYantisText(() => kit0()));
  D.materials = (M) => {
    mats0(M);
    M('efcLeaf', { color: [1, 1, 1], rough: 0.92, env: 0.12, macro: 0.05 }); // plain, matte: the colour is in the vertices (as on Simoun)
    M('rock', { tex: 'rock', grime: 0.4, macro: 0.5, dust: 0.1 }); // the skyline's hills
  };
  D.build = function () {
    // the red and white blocks across the west end of Hill street are off it when you defend the place: his vehicle comes that way (98d)
    const move0 = DECOR.move; if (EFC_DEF.built) DECOR.move = function (x, y, z) { return move0.call(this, x, x === -35.5 && Math.abs(z) < 2.5 ? y - 3 : y, z); };
    try { efcYvSwap([[FDP, 'crepi', S.wallS], [FDP, 'crepiS', S.wallN], [FDP, 'volet', Y.shutter], [FDP, 'tiles', S.roof], [FDP, 'ridge', S.ridge], [FDP, 'pitch', S.pitch],
      [FDP, 'roofs', ['rooftiles', 'rooftiles']], [FDP, 'socle', [0.82, 0.76, 0.64]], [FDP, 'fence', efcYvGardenWall], [FDP, 'ground', [S.flat[0] * 2, S.flat[1] * 2, S.lawn]],
      [PF, 'tree', efcYvSuburbTree]], () => build0.call(this)); } finally { if (EFC_DEF.built) delete DECOR.move; }
  };
  PF.fdNain = () => PF.efcYvJar(); // only this map places it; props are also rebuilt between rounds, outside the build
  D.textures = [...new Set([...D.textures, 'stone', 'rock'])];
  D.grass = Object.assign({}, D.grass, { colors: S.grass });
  D.far = 900;
  D.art = { cam: [9.5, 4.4, 3.2], look: [-60, 7.5, 6], fov: 62 }; // menu picture (tools/dev/illustrations.js): down Hill street to the towers
  D.atmo = Object.assign({}, D.atmo, EFC_YV_HARBOUR.atmo, { sun: S.sun, sunI: 1.9, fogD: 0.0028, fog: [0.78, 0.71, 0.59], volOpen: true, hdri: null, bloom: [0.2, 0.55, 1.1],
    grade: Object.assign({}, EFC_YV_HARBOUR.atmo.grade, { exp: 0.92 }), // white caravans, cars and washing in full low sun: held back so they do not glow
    sky: Object.assign({}, D.atmo.sky, { hor: [0.86, 0.78, 0.64], glow: [1.3, 1.05, 0.7] }) });
  D.skyPhoto = { key: 'kloofendal_48d', gain: 1.6 }; // the harbour's sky, on the same sun
  const at = (p, y) => [p[0] - S.origin[0], y - S.level, p[1] - S.origin[1]];
  D.landmarks = [[24, 6.5, 0, 'stone pine'], [...at(Y.towers, 104), 'glass towers'], [...at(Y.cathedral, 46), 'cathedral dome'], [...at(Y.citadel, 58), 'citadel']];
  D.zones = D.zones.map(([n, ...r]) => [S.zones[n] || S.zones[Object.keys(S.zones).find((k) => _t(k) === n)] || n, ...r]);
  // back on offer: 02-map.js took the retired maps out of MAPS
  const i = MAPS_DEPRECATED.findIndex((q) => q.id === 'lotissement'); if (i >= 0) MAPS.push(...MAPS_DEPRECATED.splice(i, 1));
  Object.assign(MAPS.find((q) => q.id === 'lotissement'), { name: S.name, tag: S.tag, desc: S.desc, dep: false, yantov: true }); // yantov: on the slice's map list whatever the name (90d)
}
