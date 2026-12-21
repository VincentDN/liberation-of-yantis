/* Meltem re-dressed as the Old Town of Yantov (ROADMAP S56, second district): limewash, limestone and terracotta below the citadel. */
/* The engine's Cycladic village (02yb to 02yf) keeps its layout, collisions, nav, spawns and props. Around its build this file swaps the
   palette (warm limewash, green, brown and slate-blue joinery, no island blue), puts terracotta hip roofs on every house nobody walks on,
   builds the church and a share of the fronts in limestone, replaces the two windmills by towers (bell tower south, watchtower north:
   still the landmarks of the two ends), the Greek flag by the Occupier's, every painted text by English words in the Yantis script, and
   the island backdrop by the shared Yantov skyline (84-efc-yantov.js).
   Place in the city: this map has the sea along its whole west side, so it stands on a cove just north of the harbour, close under the
   citadel (135 m due east, on its hill above the roofs), with the cathedral south-east, the glass towers behind it, and the harbour and
   its two lights across the water to the south-west. window.EFC_MELTEM_CLASSIC = true keeps the old island (and leaves it hidden). */
const EFC_YV_OLDTOWN = {
  on: !(typeof window !== 'undefined' && window.EFC_MELTEM_CLASSIC === true),
  // name approved by Vincent, 21 Dec
  name: 'Yantov Old Town', tag: 'Old town below the citadel', desc: 'The old town of Yantov, below the citadel. Whitewashed lanes, a church square, and the Occupier on the corners.',
  origin: [70, -150], // in city coordinates (84-efc-yantov.js)
  // painted words: Greek on the left, what the sign says in Yantov on the right (drawn in the Yantis script)
  words: {
    'ΚΑΦΕΝΕΙΟ': 'CAFE', 'Ο ΠΛΑΤΑΝΟΣ': 'THE PLANE TREE', 'ΤΑΒΕΡΝΑ': 'TAVERN', 'ΜΕΛΤΕΜΙ': 'SEA WIND', 'ΨΑΡΟΤΑΒΕΡΝΑ': 'FISH TAVERN', 'Ο ΚΑΠΕΤΑΝ ΜΙΧΑΛΗΣ': 'FRESH EVERY DAY',
    'ΑΡΤΟΠΟΙΕΙΟ': 'BAKERY', 'ΦΡΕΣΚΟ ΨΩΜΙ': 'FRESH BREAD', 'ΠΕΡΙΠΤΕΡΟ': 'KIOSK', 'ΔΩΜΑΤΙΑ': 'ROOMS', 'ROOMS TO LET': 'TO LET', 'ΙΕΡΟΣ ΝΑΟΣ': 'CHURCH', 'ΠΑΝΑΓΙΑΣ ΘΑΛΑΣΣΙΝΗΣ': 'OF THE SEA',
    'ΜΠΑΚΑΛΙΚΟ': 'GROCER', 'ΠΑΝΤΟΠΩΛΕΙΟ': 'EVERYTHING',
    'ΜΕΛΙΝΑ': '', 'ΑΓΙΟΣ ΝΙΚΟΛΑΟΣ': '', 'ΕΛΠΙΣ': '', 'ΘΑΛΑΣΣΑ': '', 'ΠΕΙ 4471': 'YV 4471', 'ΣΥΡ 218': 'YV 218', 'ΠΕΙ 3092': 'YV 3092', 'ΝΑΞ 76': 'YV 76', // boats: registration only, no invented names
    'ΜΕΝΟΥ': 'MENU', 'ΧΤΑΠΟΔΙ ΣΧΑΡΑΣ': 'Octopus', 'ΓΑΥΡΟΣ ΤΗΓΑΝΗΤΟΣ': 'Anchovies', 'ΣΑΛΑΤΑ ΧΩΡΙΑΤΙΚΗ': 'Salad', 'ΤΖΑΤΖΙΚΙ': 'Bread', 'ΜΟΥΣΑΚΑΣ': 'Lamb', '14 €': '14', '9 €': '9', '8 €': '8', '5 €': '5', '10 €': '10',
    'ΠΑΝΗΓΥΡΙ': 'FEAST', '15 ΑΥΓΟΥΣΤΟΥ': '15 AUGUST', 'Μουσική · Χορός · Φαγητό': 'Music and dancing',
    'ΔΡΟΜΟΛΟΓΙΑ ΠΛΟΙΩΝ': 'FERRIES', 'ΠΕΙΡΑΙΑΣ': 'SOUTH', 'ΣΥΡΟΣ': 'ISLANDS', 'ΠΑΡΟΣ': 'NORTH', 'ΜΕΤΑ ΤΟΥΣ ΑΝΕΜΟΥΣ': 'SUSPENDED',
    'ΠΩΛΕΙΤΑΙ': 'FOR SALE', 'ΤΗΛ. 22850 71234': '71234', 'ΠΑΓΩΤΟ': 'ICE CREAM',
  },
  zones: [
    ['South yard', -30, 30, 40, 48], ['North yard', -30, 30, -48, -40],
    ['Pier chapel', -42, -37.4, -2.4, 2.4], ['Pier', -42, -30, -3, 3],
    ['South boatyard', -30, -17, 39, 48], ['North boatyard', -30, -17, -48, -39],
    ['South tavern', -22, -16, 14, 24], ['North tavern', -22, -16, -24, -14],
    ['Caf\u00e9', -16, -12, -4, 4], ['Church', -4, 8.4, -4, 4],
    ['Church square', -16, -4, -12, 12], ['South well', -16, -2, 28, 40], ['North well', -16, -2, -40, -28],
    ['South arch', -12, 8, 20, 24], ['North arch', -12, 8, -24, -20],
    ['South rooftop', -12, -4, 22, 28], ['North rooftop', -12, -4, -28, -22],
    ['Quay street', -16, -12, 12, 28], ['Quay street', -16, -12, -28, -12], ['Spring street', -4, 0, 12, 28], ['Spring street', -4, 0, -28, -12],
    ['Church lane', 8, 12, -40, 40],
    ['South terraces', 12, 24, 30, 38], ['North terraces', 12, 24, -38, -30],
    ['South threshing floor', 8, 30, 40, 48], ['North threshing floor', 8, 30, -48, -40],
    ['Waterfront', -30, -20, -48, 48], ['Upper lanes', 12, 30, -40, 40], ['Lanes', -20, 12, -40, 40],
  ],
  // limewash of the houses: mostly white and cream, some ochre, rose and sand (ten entries, like the engine's table: same draws)
  wash: [0, 0, 0, 1, 0, 1, 2, 4, 3, 1].map((i) => EFC_YANTOV.wash[i]),
  // joinery: greens and brown to the south, slate blue, brown and teal to the north (the two ends stay easy to tell apart)
  paint: [[0, 0, 0, 0, 2, 2, 2, 0, 3, 4], [1, 1, 1, 1, 2, 2, 2, 3, 3, 4]].map((L) => L.map((i) => EFC_YANTOV.shutter[i])),
  white: [0.96, 0.93, 0.86], trim: [0.26, 0.38, 0.3], frame: [0.34, 0.24, 0.16], chair: [0.4, 0.27, 0.17], parasol: [0.72, 0.38, 0.26],
  roofPitch: 0.42, eave: 0.3,
  stone: [0.98, 0.97, 0.96], // pale limestone on the kit's stone photo
  stoneShare: 0.22, // share of the houses with limestone fronts
  // light: the city's one morning sun, over the citadel to the east (same bearing as at the harbour, higher: the lanes are narrow), the
  // harbour's warm haze a little thinner (the citadel stands 135 m away)
  atmo: { sun: [0.7, 0.63, -0.263], sunColor: 0xffdcae, sunI: 2.9, vmSun: 0xffdcae, fog: [0.85, 0.79, 0.67], fogD: 0.0036, fogH: [14, 0], fogSun: 1.6,
    hemi: [0xb8cce4, 0xb8a484, 0.6], vmHemi: [0xc4d0e4, 0xa8967a], envGround: 0xb4a284, bounce: [1.08, 0.98, 0.84], dust: [0.78, 0.72, 0.62],
    grade: { lo: [0.95, 0.99, 1.05], hi: [1.09, 1.02, 0.89], exp: 0.88, sat: 1.03 }, rays: [1.15, 0.98, 0.74] },
};
/* ---------- Hooks called by the engine's village (02yc, 02yf) ---------- */
function efcYvOldTownOn() { return EFC_YV_OLDTOWN.on && MAPL.id === 'meltem'; }
/* Terracotta hip roof of a house (cyRoof asks for the roofs nobody walks on): a limestone cornice and tiles, overhanging only on the
   sides that look over a street or a lower roof; a chimney now and then. */
function efcYvOldTownRoof(h, top, o) {
  if (!efcYvOldTownOn()) return false;
  const M = DECOR, Y = EFC_YANTOV, T = EFC_YV_OLDTOWN, R = rngOf(Math.round(h.x0 * 97 + h.z0 * 29) + 8407), y = h.h, e = (s) => ((top[s] || []).length ? T.eave : 0);
  const x0 = h.x0 - e('w'), x1 = h.x1 + e('e'), z0 = h.z0 - e('n'), z1 = h.z1 + e('s'), w = x1 - x0, d = z1 - z0, r = Math.min(w, d) / 2, rise = r * T.roofPitch, yt = y + 0.1;
  M.save().color(T.stone).world(1); M.boxB('stone', x0 + 0.08, x1 - 0.08, y - 0.12, yt, z0 + 0.08, z1 - 0.08); M.restore();
  M.save().color(R.pick(Y.roof)).world(1);
  const a0 = w >= d ? [x0 + r, yt + rise, (z0 + z1) / 2] : [(x0 + x1) / 2, yt + rise, z0 + r], a1 = w >= d ? [x1 - r, yt + rise, (z0 + z1) / 2] : [(x0 + x1) / 2, yt + rise, z1 - r];
  const A = [x0, yt, z0], B = [x1, yt, z0], C = [x1, yt, z1], D = [x0, yt, z1], nl = Math.hypot(rise, r), ny = r / nl, ns = rise / nl;
  if (w >= d) {
    M.quad('rooftiles', D, C, a1, a0, [0, ny, ns]); M.quad('rooftiles', B, A, a0, a1, [0, ny, -ns]);
    M.tri3('rooftiles', C, B, a1, [ns, ny, 0]); M.tri3('rooftiles', A, D, a0, [-ns, ny, 0]);
  } else {
    M.quad('rooftiles', C, B, a0, a1, [ns, ny, 0]); M.quad('rooftiles', A, D, a1, a0, [-ns, ny, 0]);
    M.tri3('rooftiles', D, C, a1, [0, ny, ns]); M.tri3('rooftiles', B, A, a0, [0, ny, -ns]);
  }
  M.restore();
  for (let k = 0, n = Math.max(1, Math.ceil(rise / 0.42)); k < n; k++) { // solid steps under the tiles: the Marksman stands on the roof, not in it
    const q = (k / n) * r, top = yt + ((k + 0.5) / n) * rise;
    M.col(Math.max(h.x0, x0 + q), Math.min(h.x1, x1 - q), y - 0.1, top, Math.max(h.z0, z0 + q), Math.min(h.z1, z1 - q), 'concrete');
  }
  if (R() < 0.45 && w > 3 && d > 3) {
    const cx = lerp(a0[0], a1[0], R.range(0.2, 0.8)), cz = lerp(a0[2], a1[2], R.range(0.2, 0.8));
    M.save().color(T.white).world(1); M.boxB('plaster', cx - 0.3, cx + 0.3, y, yt + rise + 0.7, cz - 0.25, cz + 0.25, { skip: 'y' });
    M.color(Y.stone[1]); M.boxB('stone', cx - 0.38, cx + 0.38, yt + rise + 0.7, yt + rise + 0.8, cz - 0.33, cz + 0.33); M.restore();
  }
  return true;
}
/* Wall material of a house front: limestone for some (their tint follows), limewash for the others */
function efcYvOldTownWall(h) {
  if (!efcYvOldTownOn() || h.walk || rngOf(Math.round(h.x0 * 53 + h.z0 * 17) + 911)() >= EFC_YV_OLDTOWN.stoneShare) return undefined;
  h.tint = EFC_YV_OLDTOWN.stone; return 'stone';
}
/* The church in limestone, its small dome in the cathedral's copper (CY_DOME is swapped for the whole build) */
function efcYvOldTownChurch(build) {
  if (!efcYvOldTownOn()) return build();
  return efcYvSwap(EFC_YANTOV.stone[2].map((v, i) => [CY_WHITE, i, v]), build);
}
/* The two towers behind the yards, on the windmills' houses (same house, same collision): square bell tower to the south, round
   watchtower with merlons to the north */
function efcYvOldTownTower(s) {
  if (!efcYvOldTownOn()) return false;
  const M = DECOR, Y = EFC_YANTOV, H = 10.8, x = MEL.millX, z = 54 * s, c = Y.stone;
  box('chaux', x - 5, x + 5, 0, H, Math.min(50 * s, 58 * s), Math.max(50 * s, 58 * s), { tint: EFC_YV_OLDTOWN.white, m: 'concrete' });
  M.save().color(c[2]).world(1); M.boxB('stone', x - 5.2, x + 5.2, H, H + 0.4, z - 4.2, z + 4.2); M.restore();
  M.save().move(x, H + 0.4, z);
  if (s > 0) {
    M.color(c[1]).world(1); M.boxB('stone', -2.2, 2.2, 0, 7, -2.2, 2.2, { skip: 'y' });
    M.color(c[2]); M.boxB('stone', -2.45, 2.45, 7, 7.35, -2.45, 2.45);
    for (const [a, b] of [[-2.2, -2.2], [1.5, -2.2], [-2.2, 1.5], [1.5, 1.5]]) M.boxB('stone', a, a + 0.7, 7.35, 10.2, b, b + 0.7, { skip: 'y' });
    M.boxB('stone', -2.45, 2.45, 10.2, 10.7, -2.45, 2.45);
    M.color(Y.roof[0]); efcYvHipRoof(M, 4.9, 4.9, 10.7, 2.6);
    M.color([0.55, 0.38, 0.15]).local(1); M.save().move(0, 9.7, 0); M.lathe('steel', [[0, 0], [0.25, -0.05], [0.45, -0.6], [0.65, -1.2], [0.55, -1.22], [0, -1.22]], 12); M.restore();
  } else {
    M.color(c[1]).world(1); M.cyl('stone', 2.7, 9.4, 14, { r1: 2.4, caps: '' });
    M.color(c[2]).local(1); M.save().move(0, 9.4, 0); M.cyl('stone', 2.95, 0.6, 14); M.restore();
    for (let i = 0; i < 10; i++) { M.save().rotY((i / 10) * TAU); M.boxB('stone', -0.45, 0.45, 10, 11.1, 2.35, 2.85); M.restore(); }
    M.color([0.05, 0.05, 0.06]); for (const a of [2.6, Math.PI, 3.7]) { M.save().rotY(a - Math.PI); M.boxB('dark', -0.16, 0.16, 5.6, 7.2, 2.4, 2.62); M.restore(); }
  }
  M.restore();
  return true;
}
/* 02yf-meltem.js meltemBackdrop asks: the city and the harbour across the water (true: done) */
function efcYvOldTownBackdrop() {
  if (!efcYvOldTownOn()) return false;
  const M = DECOR, T = EFC_YV_OLDTOWN, [ox, oz] = T.origin, R = rngOf(8411);
  efcYvSkyline({ origin: T.origin, rot: 0, seed: 7702, clear: (x, z) => (x < 40 && Math.abs(z) < 62) || x < -19 || (x < 2 && Math.abs(z) < 66) });
  WORLD.force = 'far';
  // the harbour across the water (city x -30..40, |z| < 48): its quays, the long roof of the fish market, its houses
  const hx = -30 - ox, hz = -oz, H = -MEL.wl;
  M.save().color([0.74, 0.7, 0.62]).world(1); M.boxB('concrete', hx, MEL.coast + 0.5, MEL.wl - 2, 0, hz - 48, hz + 48); M.restore();
  waterObstacle([hx, MEL.coast, hz - 48, hz + 48], H, [0.6, 0.58, 0.52], 0.45);
  M.save().move(hx + 26, 0, hz); M.color(EFC_YANTOV.concrete[2]).world(1); M.boxB('concrete', -9, 9, 0, 6, -13, 13, { skip: 'y' }); M.color(EFC_YANTOV.roof[1]); efcYvHipRoof(M, 18, 26, 6, 3); M.restore();
  for (let x = hx + 12; x < MEL.coast - 6; x += 13) for (let z = hz - 41; z < hz + 44; z += 11.5) {
    const w = R.range(7, 10), d = R.range(7, 9.5), h = R.pick([6, 6.5, 9, 9.5]), jx = x + R.range(-1, 1), jz = z + R.range(-1, 1);
    if ((x < hx + 40 && Math.abs(z - hz) < 21) || x < hx + 14 && Math.abs(z - hz) < 30) continue;
    M.save().move(jx, 0, jz).rotY(R() < 0.5 ? 0 : Math.PI / 2); efcYvHouse(M, R, w, d, h); M.restore();
  }
  // the harbour's moles and its two lights, where the harbour map has them (02u-embruns.js)
  M.save().color([0.7, 0.67, 0.6]).world(1);
  for (const pts of [[[-30, -240], [-120, -205], [-128, -120], [-118, -30]], [[-30, 240], [-120, 205], [-128, 120], [-118, 30]]]) for (let i = 0; i < 3; i++) {
    const [ax, az] = [pts[i][0] - ox, pts[i][1] - oz], [bx, bz] = [pts[i + 1][0] - ox, pts[i + 1][1] - oz], L = hyp(bx - ax, bz - az);
    M.save().move(ax, 0, az).rotY(Math.atan2(bx - ax, bz - az)); M.boxB('concrete', -3, 3, MEL.wl - 1, 1.2, 0, L); M.boxB('concrete', -1.2, 1.2, 1.2, 2.4, 0, L); M.restore();
    waterObstacle([[ax - 5, az], [ax + 5, az], [bx + 5, bz], [bx - 5, bz]], 3, [0.7, 0.68, 0.62], 1);
  }
  M.restore();
  lighthouse(-118 - ox, -26 - oz, 15, [0.78, 0.12, 0.1], 2.4);
  lighthouse(-118 - ox, 26 - oz, 15, [0.12, 0.52, 0.22], 2.4);
  WORLD.force = null;
  return true;
}
/* The Occupier's flag on the two poles (the outpost's cloth, 94a: red with a black bar) in place of the Greek one */
function efcYvOldTownFlagTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), R = rngOf(613);
  g.fillStyle = '#8f1d1a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#141414'; g.fillRect(0, 48, 128, 32);
  for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '20,20,20'},${R() * 0.06})`; g.fillRect(R() * 128, R() * 128, 1 + R() * 3, 1); }
  const t = canvasOnce(new THREE.CanvasTexture(c)); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.flipY = false;
  return { map: t, normal: null };
}
if (typeof MAP_DEFS !== 'undefined' && MAP_DEFS.meltem && EFC_YV_OLDTOWN.on) {
  const D = MAP_DEFS.meltem, T = EFC_YV_OLDTOWN, Y = EFC_YANTOV, build0 = D.build, kit0 = D.kit, sound0 = D.sound, [ox, oz] = T.origin;
  const tint = (dst, v) => v.map((q, i) => [dst, i, q]);
  D.kit = () => {
    efcYvSwap([[EFC_YV_HARBOUR, 'words', T.words]], () => efcYvYantisText(() => kit0()));
    if (TEX.cyflag && TEX.cyflag.map) TEX.cyflag.map.dispose();
    TEX.cyflag = efcYvOldTownFlagTex();
  };
  D.build = function () {
    efcYvSwap([[CYP, 'wash', T.wash], [CYP, 'paint', T.paint[0]], [CYP, 'frame', [[0.93, 0.9, 0.83], T.frame, [0.93, 0.9, 0.83]]], [MEL, 'paint', T.paint],
      ...tint(CY_WHITE, T.white), ...tint(CY_BLUE, T.trim), ...tint(CY_DOME, Y.dome), ...tint(CY_FRAME, T.frame), ...tint(CY_CHAIR, T.chair), ...tint(CY_PARASOL, T.parasol)],
    () => build0.call(this));
  };
  D.textures = [...new Set([...D.textures, 'rooftiles', 'concrete'])]; // the roofs and the skyline
  D.atmo = Object.assign({}, D.atmo, T.atmo, { sky: Object.assign({}, D.atmo.sky, { hor: [0.86, 0.82, 0.7], glow: [1.15, 0.98, 0.72] }) });
  D.skyPhoto = { key: 'kloofendal_48d', rot: 0.087, gain: 1.6 }; // the harbour's sky, on the same sun
  // sound: same pack (sea bed that fades with the distance from the quay, gulls, cicadas, wind); no goats, no mills, and the bell is the church's
  D.sound = Object.assign({}, sound0, { spots: sound0.spots.filter((q) => q.id !== 'a_goats').map((q) => (q.id === 'a_bell' ? { ...q, at: () => new V3(-3.5, 6, 0) } : q)) });
  D.landmarks = [[2.2, 8.6, 0, 'church dome'], [MEL.millX, 20, 54, 'south bell tower'], [MEL.millX, 20, -54, 'north watchtower'],
    [Y.citadel[0] - ox, 58, Y.citadel[1] - oz, 'citadel'], [Y.cathedral[0] - ox, 46, Y.cathedral[1] - oz, 'cathedral dome'], [Y.towers[0] - ox, 104, Y.towers[1] - oz, 'glass towers']];
  D.zones = T.zones;
  D.art = { cam: [-54, 9.5, -13], look: [-8, 7, 2], fov: 54 }; // menu picture (tools/dev/illustrations.js): from the bay, the quay under the citadel
  // offered again (retired with the other Riposte maps in 02-map.js)
  let m = MAPS.find((q) => q.id === 'meltem');
  if (!m) { const i = MAPS_DEPRECATED.findIndex((q) => q.id === 'meltem'); if (i >= 0) { m = MAPS_DEPRECATED.splice(i, 1)[0]; MAPS.push(m); } }
  if (m) Object.assign(m, { dep: false, yantov: true, name: T.name, tag: T.tag, desc: T.desc });
}
