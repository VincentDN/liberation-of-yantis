/* Val-Blanc (givre) re-dressed as Yantov Central Station and its rail yards (ROADMAP S56): dry summer ground, limestone and terracotta, the city skyline. */
/* The engine's snowbound mountain station (02t-givre.js, with the winter kit 02i-hiver.js and the rail kit 02j-rail.js) keeps its layout,
   collisions, nav, spawns and props. Those three files are not touched: around the map's build this file swaps, for the time of the build
   only (efcYvStationDress), the pieces that make it a winter village:
   - houses: the harbour's own town houses (portHouse, 02l-port.js) with the Yantov palette instead of chalets; terracotta gable roofs;
   - snow: caps, drifts, icicles and frost are left out; the two kinds of snow that are cover become something solid of the same size
     (cleared banks: limestone planters; heaps: track ballast); the rotary snowplough in the gallery becomes a diesel shunter;
   - trees: stone pines and cypresses (PF.efcMedTree, 82d) instead of spruces; skis, sled and snowman become station clutter;
   - the mountain cliff west of the tracks: the arcaded retaining wall of the city terrace; the valley: the shared Yantov skyline (84);
   - painted text: English words in the Yantis script, no French left.
   window.EFC_GIVRE_ALPINE = true keeps the old snowy station (and leaves it hidden). */
const EFC_YV_STATION = {
  on: !(typeof window !== 'undefined' && window.EFC_GIVRE_ALPINE === true),
  // name approved by Vincent, 21 Dec
  name: 'Yantov Central Station', tag: 'Station district', desc: 'The rail yards of the capital. No train has left since the Occupier took the signal boxes.',
  city: { origin: [235, 20], rot: 0, seed: 7706 }, // where the map's origin stands in the city (84-efc-yantov.js)
  wallH: 7.5, // retaining wall west of the tracks, and the terrace behind it
  // painted words: French on the left, what the sign says in Yantov on the right (drawn in the Yantis script)
  words: {
    'GIVRE': 'YANTOV', 'HÔTEL DU COL': 'HOTEL', 'BOULANGERIE': 'BAKERY', 'SCIERIE DU GIVRE': 'TIMBER YARD', 'BUFFET DE LA GARE': 'STATION CAFE', 'DOUANE': 'GUARD',
    'ALTITUDE 1847 m': 'PLATFORM 1', 'DÉFENSE DE TRAVERSER': 'DO NOT CROSS', 'LES VOIES': 'THE TRACKS',
    'CFG': 'YR', 'ANCIEN DÉPÔT': 'YARD STOCK', 'DU COL': 'OF YANTOV', 'Charge 27 t': 'Load 27 t', '↔ VAL-BLANC': 'TO HARBOUR',
    'Gbs 254': 'Gbs 254', 'Tare 13 400 kg': 'Tare 13 400 kg', // wagon plates: the same in English
    'SKI-CLUB': 'SUMMER', 'Concours de saut': 'All welcome', 'BAL DU': 'DANCE', 'NOUVEL AN': 'NIGHT', 'Hôtel du Col': 'At the hotel',
    'DÉPARTS': 'DEPARTURES', 'VAL-BLANC': 'HARBOUR', 'LA COMBE': 'OLD TOWN', 'SAINT-ROC': 'SUBURBS', 'TRAFIC INTERROMPU': 'NO TRAINS TODAY', 'GEL': 'HOME',
  },
  zones: { 'Base Alpha': 'South yard', 'Base Bravo': 'North yard', 'Galerie': 'Train shed', "Poste d'aiguillage": 'Signal box', 'Quai': 'Platform', 'Voies': 'Tracks', 'Gare': 'Station hall',
    'Halle': 'Goods hall', 'Hôtel du Col': 'Station hotel', 'Cour de la gare': 'Station yard', 'Ruelle': 'Alley', 'Boulangerie': 'Bakery', 'Grand-Rue': 'Station street', 'Scierie': 'Timber yard',
    'Grange': 'Warehouse', 'Placette': 'Little square', 'Passage': 'Passage', 'Cour du poste': 'Guard post', 'Village': 'Back streets' },
  roof: { tint: [0.8, 0.46, 0.32], pitch: 0.42 },
  ground: { base: 'dirt', l1: 'cobble', l2: 'ashlar', l3: 'asphalt', pom: [0, 0.035, 0, 0], dirt: [0.72, 0.66, 0.56] }, // dusty earth, cobbled lanes and yards, limestone flags before the station, tarmac street
  // light: a clear summer morning, the sun over the business district to the east (the harbour's bearing, a little higher: the streets are narrow)
  sun: [0.7, 0.5, -0.263],
  atmo: { sunColor: 0xffdcae, sunI: 3.0, vmSun: 0xffdcae, fogD: 0.0045, lit: false, interior: [2.0, 0.7, 0.65], lamps: 1.3, winLit: 0.08, snow: null, coat: null, snowfall: 0 },
};
/* ---------- Pieces that take the place of the winter ones ---------- */
/* Stone pine or cypress of height h, by seed (82d-efc-simoun-coast.js, plain low-poly crowns) */
const efcYvStTree = (h, seed) => PF.efcMedTree(seed % 3 ? 'cypress' : 'pine', Math.round(h * 0.7), 1 + (seed % 6));
/* Limestone planter in place of a cleared snow bank: exactly the bank's collision box, earth and low shrubs on top */
function efcYvStPlanter(x0, x1, z0, z1, h, seed = 1) {
  const M = DECOR, alongX = x1 - x0 >= z1 - z0, W = alongX ? z1 - z0 : x1 - x0, R = rngOf(seed * 53 + 11), H = h * 0.85, e = 0.14;
  const [a0, a1, b0, b1] = alongX ? [x0 + 0.2, x1 - 0.2, z0 + W * 0.15, z1 - W * 0.15] : [x0 + W * 0.15, x1 - W * 0.15, z0 + 0.2, z1 - 0.2];
  M.save().color(EFC_YANTOV.stone[0]).world(1);
  for (const [p0, p1, q0, q1] of [[a0, a1, b0, b0 + e], [a0, a1, b1 - e, b1], [a0, a0 + e, b0 + e, b1 - e], [a1 - e, a1, b0 + e, b1 - e]]) M.boxB('ashlar', p0, p1, 0, H, q0, q1);
  M.color([0.5, 0.4, 0.3]); M.boxB('dirt', a0 + e, a1 - e, 0, H - 0.07, b0 + e, b1 - e, { skip: 'y' });
  M.local(1); M.cls = 1;
  const L = alongX ? a1 - a0 : b1 - b0, n = Math.max(2, Math.round(L / 0.6));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, r = R.range(0.2, 0.27), k = R.range(0.85, 1.15);
    M.save().move(alongX ? lerp(a0 + e, a1 - e, t) : (a0 + a1) / 2, H - 0.05, alongX ? (b0 + b1) / 2 : lerp(b0 + e, b1 - e, t)).rotY(R() * TAU);
    M.color(R() < 0.25 ? [0.62, 0.3, 0.34] : [0.3 * k, 0.4 * k, 0.24 * k]); M.lathe('efcLeaf', [[0, 0], [r * 0.9, 0.05], [r, 0.18], [r * 0.6, 0.32], [0, 0.38]], 6, { sharp: 0.3 }); M.restore();
  }
  M.restore();
  WORLD.col({ x0: a0, x1: a1, y0: 0, y1: H, z0: b0, z1: b1 }, 'concrete');
}
/* Diesel shunter, in place of the rotary snowplough (same box: 3 m wide, 13.6 m long, 4 m high): cream and green body, cab at one end */
const efcYvStShunter = () => prefab('efcYvShunter', (M) => {
  const green = [0.2, 0.36, 0.28], cream = [0.86, 0.8, 0.66];
  M.local(1); railFrame(M, 12.6, 2.8, 0.95, 1.25);
  for (const z of [-4, 4]) railBogie(M, z);
  M.color(green); M.boxB('paint', -1.4, 1.4, 1.25, 3.3, -6.1, 2.2, { bevel: 0.12 }); M.boxB('paint', -1.45, 1.45, 1.25, 2.55, 2.2, 6.1, { bevel: 0.05 });
  M.color(cream); M.boxB('paint', -1.47, 1.47, 1.55, 1.8, -6.12, 6.12); M.boxB('paint', -1.45, 1.45, 2.55, 3.72, 2.2, 6.1); M.boxB('paint', -1.52, 1.52, 3.72, 3.95, 2.0, 6.3, { bevel: 0.06 });
  M.color([0.2, 0.26, 0.3]);
  for (const s of [-1, 1]) {
    for (const z of [3.1, 5.0]) M.boxB('glass', s * 1.46 - 0.01, s * 1.46 + 0.01, 2.7, 3.5, z - 0.7, z + 0.7);
    M.boxB('glass', -1.2, 1.2, 2.75, 3.5, (s > 0 ? 6.11 : 2.19) - 0.01, (s > 0 ? 6.11 : 2.19) + 0.01);
  }
  M.color([0.07, 0.08, 0.07]);
  for (const s of [-1, 1]) for (const z0 of [-5.4, -2.6]) for (let y = 2.05; y < 2.95; y += 0.18) M.boxB('dark', s * 1.405 - 0.01, s * 1.405 + 0.012, y, y + 0.09, z0, z0 + 2.2); // louvres
  M.color([0.16, 0.16, 0.16]); for (const z of [-3.8, -1]) { M.save().move(0, 3.25, z); M.cyl('rust', 0.2, 0.5, 8); M.restore(); }
  M.color([1, 1, 1]); M.cls = 1;
  for (const x of [-0.95, 0.95]) for (const z of [-6.14, 6.14]) { M.save().move(x, 2.15, z).rotX((Math.sign(z) * Math.PI) / 2); M.cyl('lampOff', 0.14, 0.05, 10); M.restore(); }
});
/* Stack of freight crates in place of a firewood pile (same size and collision) */
const efcYvStCrates = (L = 2.4, H = 1.2, D = 0.5) => prefab(`efcYvCrates${L}_${H}_${D}`, (M) => {
  const R = rngOf(Math.round(L * 100 + H * 10)), top = Math.floor(H / 0.1258) * 0.1224 + 0.1, n = Math.max(2, Math.round(L / 0.85)), w = L / n;
  M.local(1);
  for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) {
    const k = R.range(0.75, 1), x = -L / 2 + w * (i + 0.5);
    M.color([k, k * 0.94, k * 0.84]); M.boxB('crate', x - w / 2 + 0.02, x + w / 2 - 0.02, j * top / 2, (j + 1) * top / 2 - 0.02, -D / 2 + R.range(0, 0.03), D / 2 - R.range(0, 0.03), { bevel: 0.015 });
  }
  M.col(-L / 2, L / 2, 0, top, -D / 2, D / 2, 'wood');
});
/* A town house on a chalet's block: the harbour's house, no taller, same doors; hollow: only the storeys above a ground floor built apart */
function efcYvStHouse(x0, x1, z0, z1, o = {}) {
  portHouse(x0, x1, z0, z1, { h: o.h || 6.6, faces: o.faces || 'nsew', door: o.door, g0: o.hollow ? o.g0 : 0, stone: o.stone, alongX: o.ridge ? o.ridge === 'x' : undefined, chimneys: o.chimney === false ? 0 : 1 });
  if (o.pile) inFrame(facadeFrame(o.pile, x0, x1, z0, z1), (M) => { const len = o.pile === 'n' || o.pile === 's' ? x1 - x0 : z1 - z0; M.place(PF.woodpile(Math.round(Math.min(len - 1.2, 3.2) * 2) / 2, 1.3, 0.55), len / 2, 0, 0.3, 0, { nocol: !o.pileCol }); });
}
/* The gable walls from inside: the roof kit (alpineRoof, 02i-hiver.js) draws them for the street only, so from a loft you looked through them at the sky */
function efcYvStGables(x0, x1, z0, z1, y, o) {
  const M = DECOR, alongX = o.alongX !== undefined ? o.alongX : x1 - x0 >= z1 - z0, h = ((alongX ? z1 - z0 : x1 - x0) / 2) * Math.tan(Math.min(o.pitch || 1, EFC_YV_STATION.roof.pitch));
  M.save().color(EFC_YANTOV.wash[1]).world(1);
  if (alongX) for (const [x, d] of [[x0, 1], [x1, -1]]) M.tri3('plaster', [x, y, z0], [x, y, z1], [x, y + h, (z0 + z1) / 2], [d, 0, 0]);
  else for (const [z, d] of [[z0, 1], [z1, -1]]) M.tri3('plaster', [x0, y, z], [x1, y, z], [(x0 + x1) / 2, y + h, z], [0, 0, d]);
  M.restore();
}
/* Lamps where the winter station had stoves and snow light: over the saws, in the train shed, in the goods halls and under the lofts. Their light is
   baked with the map's own lanterns (atmo.lamps), so it costs nothing in a raid. [x, height of the ceiling, z, workshop lamp, length of the cable] */
function efcYvStLamps() {
  // could be walked through: the loaded baggage trolleys beside the platform and the end beams of the tank wagons
  for (const s of [1, -1]) for (const [x0, x1, y0, y1, a, b, m] of [[-13.4, -12.3, 0.2, 0.95, 28.3, 30.5, 'wood'], [-20.9, -18.3, 0.53, 1.4, 24.05, 24.6, 'metal']]) {
    const [z0, z1] = s > 0 ? [a, b] : [-b, -a]; WORLD.col({ x0, x1, y0, y1, z0, z1 }, m, undefined, false);
  }
  const M = DECOR;
  for (const s of [1, -1]) for (const [x, y, z, cool, len] of [
    [15.2, 5.85, 0, true, 1.5], [21.4, 5.75, 3.6, true, 1.4], // timber yard: the log pile, the saw
    [-18.2, 5.4, 6.2, true, 0.4], // train shed, between the tracks
    [-6, 4.9, 17.6, false, 0.9], [-6.8, 2.35, 9.2, false, 0.1], // goods hall: the open half, under the storage floor
    [14.4, 2.65, 28, false, 0.15], [19.2, 5.6, 25, false, 1.3], // warehouse: under the loft, by the door
  ]) if (z || s > 0) M.place(PF.hangLamp(cool, len), x, y, s * z, 0, { nocol: true });
  for (const z of [-6.9, 0, 6.9]) M.lamp(-23.1, 4.2, z, [1.0, 0.86, 0.62], 1.6, 6, 0.4); // the shed's three wall lamps were drawn lit but gave no light
  // the posts under the warehouse loft stop you now (they were only drawn)
  for (const s of [1, -1]) for (const z of [24.5, 28, 31.4]) M.col(15.45, 15.6, 0, 2.65, s * z - 0.08, s * z + 0.08, 'wood');
}
/* ---------- West side, tunnels and the blocks around ---------- */
function efcYvStationPerimeter() {
  const M = DECOR, Y = EFC_YANTOV, H = EFC_YV_STATION.wallH, xf = -24, zE = 48.4;
  // the city terrace's retaining wall: limestone, a blind arcade, a cornice and a parapet
  WORLD.col({ x0: xf - 12, x1: xf, y0: 0, y1: H, z0: -64, z1: 64 }, 'concrete');
  inFrame(facadeFrame('e', xf - 12, xf, -64, 64), (F) => {
    const ops = []; for (let a = 4; a < 126; a += 8) ops.push({ x0: a - 2.6, x1: a + 2.6, y0: 0.5, y1: 5.6, rise: 2.2, depth: 0.55 });
    F.save().color(Y.stone[0]).world(1); wallPierced(F, 'ashlar', 128, 0, H, ops, { depth: 0.55 });
    F.color(Y.stone[1]); for (const p of ops) F.quad('stone', [p.x0, p.y0, -0.55], [p.x1, p.y0, -0.55], [p.x1, p.y1, -0.55], [p.x0, p.y1, -0.55], [0, 0, 1]); // rubble infill of the arches
    F.color(Y.stone[2]); lbox(F, 'ashlar', 0, 128, H - 0.75, H - 0.45, -0.1, 0.16); lbox(F, 'ashlar', 0, 128, H, H + 0.75, -0.45, -0.1); lbox(F, 'ashlar', 0, 128, H + 0.75, H + 0.9, -0.55, 0.02);
    for (let a = 0; a <= 128; a += 8) lbox(F, 'ashlar', Math.max(0, a - 0.35), Math.min(128, a + 0.35), H, H + 1.05, -0.6, 0.06);
    F.restore();
  });
  // the terrace: paving, a row of trees, and one of houses with gaps toward the cathedral
  M.save().color(Y.stone[1]).world(1); M.boxB('pavers', -62, xf - 0.1, H - 0.3, H - 0.02, -64, 64, { skip: 'y' }); M.restore();
  const R = rngOf(4711);
  for (let z = -60, k = 1; z < 62; z += R.range(5, 9), k++) if (Math.abs(Math.abs(z) - GV_TOWER.z) > 4) M.place(efcYvStTree(R.range(8, 12), k), R.range(-30, -27), H - 0.05, z, R() * TAU, { nocol: true });
  for (let z = -56; z < 60; z += R.range(11, 14)) {
    const w = R.range(8, 11), d = R.range(8, 10), h = R.pick([6, 6.5, 9]), x = R.range(-50, -44);
    if (z > -48 && z < -22) continue; // the view to the dome
    M.save().move(x, H, z).rotY(Math.PI / 2); efcYvHouse(M, R, w, d, h); M.restore();
  }
  givreTowers(); // the clock tower (south) and the old watchtower (north), on the terrace
  // tunnel portals at both ends of the tracks (02t-givre.js, givrePerimeter): stone mass, arch, dark tunnel
  for (const s of [1, -1]) {
    const zf = s * 48, cx = -17.3, w = 10.4, hA = 6.6, za = Math.min(s * zE, s * 64), zb = Math.max(s * zE, s * 64);
    WORLD.col({ x0: -36, x1: -10, y0: 0, y1: 10.5, z0: za, z1: zb }, 'concrete');
    M.save().color(Y.stone[1]).world(1);
    M.boxB('ashlar', -36, -10.3, 9.9, 10.4, Math.min(s * 49.6, s * 64), Math.max(s * 49.6, s * 64)); // top slab
    M.boxB('ashlar', -10.7, -10.3, 0, 10, Math.min(s * 48.5, s * 64), Math.max(s * 48.5, s * 64)); M.boxB('ashlar', -36, -24.25, H - 0.5, 10, Math.min(s * 48.5, s * 64), Math.max(s * 48.5, s * 64));
    M.restore();
    M.save().move(cx, 0, zf).rotY(s > 0 ? Math.PI : 0).move(-7, 0, -0.4);
    M.color(Y.stone[0]).world(1);
    wallPierced(M, 'ashlar', 14, 0, 10, [{ x0: 7 - w / 2, x1: 7 + w / 2, y0: 0, y1: hA, rise: 2.4, depth: 1.2 }], { depth: 1.2 });
    M.color(Y.stone[2]); lbox(M, 'ashlar', -0.2, 14.2, 10, 10.6, -0.4, 0.25); lbox(M, 'ashlar', 6.5, 7.5, hA - 0.2, hA + 0.9, 0, 0.18); // coping, keystone
    M.local(1).color([0.03, 0.03, 0.03]); M.quad('dark', [7 - w / 2, 0, -8], [7 + w / 2, 0, -8], [7 + w / 2, hA, -8], [7 - w / 2, hA, -8], [0, 0, 1]);
    M.boxB('dark', 7 - w / 2, 7 - w / 2 + 0.01, 0, hA, -8, -1.2); M.boxB('dark', 7 + w / 2 - 0.01, 7 + w / 2, 0, hA, -8, -1.2); M.boxB('dark', 7 - w / 2, 7 + w / 2, hA - 0.01, hA + 2.4, -8, -1.2);
    M.restore();
    if (s > 0) { // south: the tunnel's doors, shut
      M.save().move(cx, 0, zf + 1.4).rotY(Math.PI).local(1);
      for (const [a, b] of [[-w / 2, -0.02], [0.02, w / 2]]) { M.color(Y.shutter[0]); M.boxB('paintwood', a, b, 0, hA + 0.6, -0.1, 0.1); M.color([0.18, 0.18, 0.18]); for (const y of [0.8, 3.2, 5.6]) M.boxB('rust', a, b, y, y + 0.16, 0.1, 0.16); }
      M.restore();
    } else { // north: the vault has come down, ballast and beams block the mouth
      for (const [x, z, w2, d2, h2, k] of [[-17.3, -49.5, 9.0, 6.0, 4.2, 1], [-14.2, -48.8, 4.5, 3.0, 1.6, 2], [-20.5, -48.6, 4.0, 2.8, 1.4, 3]]) M.place(PF.snowMound(w2, d2, h2, k, 'ground'), x, 0, z, 0.3);
      M.color([0.6, 0.52, 0.42]).local(1); for (const [x, z, r] of [[-15.4, -48.7, 0.4], [-19.6, -48.9, 1.6]]) { M.save().move(x, 0.35, z).rotY(r).rotZ(Math.PI / 2 - 0.25); M.cyl('wood', 0.18, 3.2, 7); M.restore(); }
    }
    for (let k = 0; k < 5; k++) M.place(efcYvStTree(R.range(7, 11), k + 2), R.range(-33, -12), 10.35, s * R.range(52, 62), R() * TAU, { nocol: true });
  }
  // town blocks along the back streets (east) and behind the two yards: same lots as the chalets they replace, two to three storeys
  const RB = rngOf(4747);
  for (let z = -60, k = 0; z < 60; k ^= 1) { const w = RB.range(7.5, 11), z1 = Math.min(60, z + w); efcYvStHouse(24 + k * 0.03, 24 + RB.range(8, 10), z, z1, // every second house stands 3 cm back: the plinths of neighbours overlap, and flickered in one plane
      { h: RB.pick([6.2, 8.9, 9.2]), ridge: RB() < 0.5 ? 'x' : 'z', faces: 'w' }); z += w; }
  for (const s of [1, -1]) for (let x = -10, k = 0; x < 24; k ^= 1) {
    const w = Math.min(24 - x, RB.range(7, 10));
    efcYvStHouse(x, x + w, s > 0 ? 48 + k * 0.03 : -57, s > 0 ? 57 : -48 - k * 0.03, { h: s > 0 ? RB.pick([6.2, 9.0]) : RB.pick([6.1, 6.4]), ridge: RB() < 0.5 ? 'x' : 'z', faces: s > 0 ? 'n' : 's' }); x += w; // low to the north: the citadel stands behind
  }
}
/* The city around: the shared skyline, and flat dusty land out to the haze */
function efcYvStationBackdrop() {
  const C = EFC_YV_STATION.city;
  efcYvSkyline({ origin: C.origin, rot: C.rot, seed: C.seed, clear: (x, z) => x > -70 && x < 42 && Math.abs(z) < 70 });
  WORLD.force = 'far';
  DECOR.save().color(EFC_YANTOV.hill).local(1).move(0, -0.3, 0); DECOR.plane('dirt', 900, 900, 1, 1); DECOR.restore();
  WORLD.force = null;
}
/* ---------- Build with the swaps in place ---------- */
/* Runs fn with the winter pieces of the station's build replaced (functions, prefabs, palettes, materials), then puts everything back */
/* eslint-disable no-func-assign, no-global-assign */
function efcYvStationDress(fn) {
  const S = EFC_YV_STATION, Y = EFC_YANTOV, none = () => {}, buf0 = WORLD.buf, col0 = WORLD.col, dyn0 = Object.prototype.hasOwnProperty.call(DECOR, 'dyn') ? DECOR.dyn : null, dynP = DECOR.dyn, trash = new GeoBuf(64, 64, true);
  const f0 = { snowCap, snowBank, snowHeap, sandDrifts, chalet, alpineRoof, wallOpen, logPile, sign2Board, decal2Quad, skiRackAt, givrePerimeter, givreBackdrop }, mound = PF.snowMound;
  const noDecal = new Set([DEC2.frost, DEC2.ice, DEC2.steps, DEC2.avalanche]);
  // whatever snow, ice or fir is left inside the pieces that stay is written to a buffer nobody draws; so are the lit stoves (it is summer)
  WORLD.buf = function (mat, cls, x, y, z) { return mat === 'snowmat' || mat === 'ice' || mat === 'conifer' || (mat === 'bulb' && y < 0.6) ? trash : buf0.call(this, mat, cls, x, y, z); };
  // bullets raise dust, not snow; and the logs and the saw in the timber yard keep no light out: they lay inside their own shadow, black under the lamps
  WORLD.col = function (b, m, ray, occ) { return col0.call(this, b, m === 'snow' ? 'dirt' : m, ray, b.x0 > 11 && b.y0 < 0.1 && b.y1 < 3.6 && Math.abs(b.z0 + b.z1) < 16 && (m === 'wood' || m === 'metal') ? false : occ); };
  DECOR.dyn = function (type, x, y, z, ry, o) { // loose props: snowman, sled, hay
    if (type === 'snowman') return dynP.call(this, 'barrel', x, y, z, ry, { tint: [0.3, 0.42, 0.55] });
    if (type === 'sled') return dynP.call(this, 'cardboard', x, y, z, ry, { a: [0.5, 0.4, 0.4] });
    if (type === 'hayBale') return dynP.call(this, 'cardboard', x, y, z, ry, { a: [0.9, 0.45, 0.5] });
    return dynP.call(this, type, x, y, z, ry, o);
  };
  snowCap = none; snowHeap = none; sandDrifts = none; snowBank = efcYvStPlanter; chalet = efcYvStHouse; givrePerimeter = efcYvStationPerimeter; givreBackdrop = efcYvStationBackdrop;
  alpineRoof = (x0, x1, z0, z1, y, o = {}) => { efcYvStGables(x0, x1, z0, z1, y, o); return f0.alpineRoof(x0, x1, z0, z1, y, Object.assign({}, o, { snowT: 0, chimney: false, pitch: Math.min(o.pitch || 1, S.roof.pitch), ovE: Math.min(o.ovE || 0.6, 0.8), ovG: Math.min(o.ovG || 0.4, 0.4) },
    o.mat === 'corrugated' ? { wood: Y.wash[4], gable: 'plaster' } : { mat: 'rooftiles', tint: S.roof.tint, wood: Y.wash[1], gable: 'plaster' })); };
  // timber sheds become masonry: limewash for the goods halls and signal boxes, brick for the warehouses and the timber yard
  wallOpen = (key, axis, fixed, t, a0, a1, y0, h, ops, o = {}) => {
    if (key === 'boards') { const r = o.tint[0]; [key, o] = [r > 0.6 ? 'plaster' : 'brick', Object.assign({}, o, { m: undefined, tint: r > 0.8 ? Y.wash[2] : r > 0.6 ? Y.wash[1] : [0.9, 0.74, 0.62] })]; }
    else if (key === 'ashlar' || key === 'stone') o = Object.assign({}, o, { tint: Y.stone[key === 'ashlar' ? 2 : 0], frameTint: Y.shutter[0] });
    return f0.wallOpen(key, axis, fixed, t, a0, a1, y0, h, ops, o);
  };
  logPile = (...a) => { f0.logPile(...a); DECOR.color([0.95, 0.9, 0.82]); }; // the log on the saw is painted with whatever colour was left: its ends came out green
  sign2Board = (M, xc, y, w, h, idx, fr) => f0.sign2Board(M, xc, idx === SIGNS2.hotel ? 2.5 : idx === SIGNS2.douane && y < 2.5 ? 2.55 : y, w, h, idx, fr); // clear of the town houses' windows
  decal2Quad = (M, i, ...r) => { if (!noDecal.has(i)) f0.decal2Quad(M, i, ...r); };
  skiRackAt = (M, x, z, ry) => { M.save().move(x, 0, z).rotY(ry); M.put(PF.skiRack()); M.color([1, 1, 1]); f0.decal2Quad(M, DEC2.poster, [-0.75, 1.05, -0.35], [-0.05, 1.05, -0.35], [-0.05, 1.85, -0.35], [-0.75, 1.85, -0.35], [0, 0, 1]); f0.decal2Quad(M, DEC2.poster2, [0.1, 1.05, -0.35], [0.8, 1.05, -0.35], [0.8, 1.85, -0.35], [0.1, 1.85, -0.35], [0, 0, 1]); M.restore(); }; // the ski rack: a notice board
  const mounds = (w, d, h, k) => mound(w, d, h, k, 'gravel'), pine = (h) => PF.efcMedTree('pine', h, 2);
  try {
    return efcYvSwap([[PF, 'snowMound', mounds], [PF, 'spruce', (h, k) => efcYvStTree(h, k || 1)], [PF, 'xmasTree', pine], [PF, 'snowplow', efcYvStShunter], [PF, 'woodpile', efcYvStCrates],
      [PAL_BZH, 'wash', Y.wash], [PAL_BZH, 'granite', Y.stone], [PAL_BZH, 'shutter', Y.shutter], [PAL_BZH, 'door', Y.door],
      [PORT_ROOF, 'mat', 'rooftiles'], [PORT_ROOF, 'tint', S.roof.tint], [PORT_ROOF, 'pitch', S.roof.pitch], [PORT_ROOF, 'dormers', false],
      [GV_TOWER, 'y0', S.wallH - 0.2], ...Object.entries(S.ground).map(([k, v]) => [GROUND_GIVRE, k, v])], fn);
  } finally {
    WORLD.buf = buf0; WORLD.col = col0; if (dyn0) DECOR.dyn = dyn0; else delete DECOR.dyn;
    ({ snowCap, snowBank, snowHeap, sandDrifts, chalet, alpineRoof, wallOpen, logPile, sign2Board, decal2Quad, skiRackAt, givrePerimeter, givreBackdrop } = f0);
  }
}
/* eslint-enable no-func-assign, no-global-assign */
/* Fn with every painted text in the Yantis script and this district's words (the harbour's own translator, 84b, with another table); the
   script runs wide, so a line longer than max px is drawn smaller to stay inside its frame */
function efcYvStationText(max, fn) {
  if (typeof CanvasRenderingContext2D === 'undefined') return fn(); // (the second core draws no signs)
  const C = CanvasRenderingContext2D.prototype, F = { fillText: C.fillText, strokeText: C.strokeText }, measure = C.measureText;
  for (const k in F) C[k] = function (t, ...a) {
    const font = this.font, w = measure.call(this, t).width;
    if (w > max) this.font = font.replace(/(\d+(?:\.\d+)?)px/, (m, n) => ((n * max) / w).toFixed(1) + 'px');
    try { return F[k].call(this, t, ...a); } finally { this.font = font; }
  };
  try { return efcYvSwap([[EFC_YV_HARBOUR, 'words', EFC_YV_STATION.words]], () => efcYvYantisText(fn)); } finally { Object.assign(C, F); }
}

if (typeof MAP_DEFS !== 'undefined' && MAP_DEFS.givre && EFC_YV_STATION.on) {
  const D = MAP_DEFS.givre, S = EFC_YV_STATION, Y = EFC_YANTOV, build0 = D.build, [ox, oz] = S.city.origin;
  D.textures = [...new Set([...D.textures, 'rooftiles', 'dirt', 'brick', 'cobble', 'pavers'])];
  D.build = function () { efcYvStationDress(() => build0.call(this)); efcYvStLamps(); };
  D.kit = () => { // the winter atlases, painted again in Yantis (signs: 512 px boards; decals: posters 176 px wide)
    for (const [k, max, f] of [['signs2', 430, winterSignAtlas], ['decals2', 160, winterDecalAtlas]]) { const t = TEX[k]; if (t && t.map) t.map.dispose(); TEX[k] = efcYvStationText(max, f); }
  };
  D.materials = (M) => {
    M('efcLeaf', { color: [1, 1, 1], rough: 0.92, env: 0.12, macro: 0.05 }); // plain matte leaves: the colour is in the vertices (82d)
    M('rooftiles', { tex: 'rooftiles', dust: 0.08, macro: 0.25, env: 0.4, pom: 0.04 }); // as 02c-materials.js with little dust: pale patches on a roof read as old snow here
  };
  // the harbour's light (one city, one sky), the sun turned for these streets
  const A = Object.assign({}, MAP_DEFS.embruns.atmo, EFC_YV_HARBOUR.atmo);
  D.atmo = Object.assign(A, S.atmo, { sun: S.sun, sky: Object.assign({}, A.sky, { hor: [0.86, 0.78, 0.64], glow: [1.3, 1.05, 0.7] }) });
  D.skyPhoto = { key: 'kloofendal_48d', gain: 1.6 }; // the photo's sun on the map's sun
  // a city park's birds and the hum of the town instead of mountain wind, crows and sliding snow
  D.sound = { pack: 'amb_floreal', bed: 0.35, spots: [{ id: 'a_bird', every: [4, 12], gain: 0.25, dist: [10, 30], y: [5, 12] }] };
  D.surface = (p) => (p.x < -12.9 ? 'gravel' : 'concrete'); // the tracks' ballast, paving and floors everywhere else
  const at = (k, y, n) => [Y[k][0] - ox, y, Y[k][1] - oz, n];
  D.landmarks = [[-30.5, 29, 40, 'clock tower'], [-30.5, 29, -40, 'old watchtower'], [-2, 11.4, 0, 'station roof'], [-2, 9.5, 7.02, 'south clock'], [-2, 9.5, -7.02, 'north clock'],
    at('cathedral', 46, 'cathedral dome'), at('citadel', 58, 'citadel'), at('towers', 104, 'glass towers')];
  D.zones = D.zones.map(([n, ...r]) => [S.zones[n] || S.zones[Object.keys(S.zones).find((k) => _t(k) === n)] || n, ...r]);
  // back on the map list, under its district label (retired with the other Riposte maps in 02-map.js)
  const i = MAPS_DEPRECATED.findIndex((q) => q.id === 'givre');
  if (i >= 0) MAPS.push(MAPS_DEPRECATED.splice(i, 1)[0]);
  const m = MAPS.find((q) => q.id === 'givre');
  if (m) Object.assign(m, { dep: false, name: S.name, tag: S.tag, desc: S.desc });
}
