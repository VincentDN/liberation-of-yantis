/* Hortus re-dressed as Yantov's Classical Centre (ROADMAP S56, card 2B): the city's botanical garden, ringed by Mediterranean stone. */
/* The engine's garden (02v-floreal.js, 02q, 02r, 02w) keeps its layout, collisions, nav and spawns. Around its build this file swaps the
   slate roofs for terracotta, the autumn trees for summer green, the red bridge for Yantov blue-green, and replaces the whole outside
   (02y-paris.js: mansard boulevard, iron tower, advert columns) with arcaded limestone and limewash houses, a colonnaded library to the
   south, the bell tower to the west and the cathedral at the top of its steps to the north, on the shared skyline (84-efc-yantov.js).
   Signs are English words set in the Yantis script. window.EFC_HORTUS_CLASSIC = true keeps the old garden (and keeps it retired). */
const EFC_YV_CENTRE = {
  on: !(typeof window !== 'undefined' && window.EFC_HORTUS_CLASSIC === true),
  // name approved by Vincent, 21 Dec
  name: 'Yantov Classical Centre', tag: 'Botanical garden', desc: 'The botanical garden below the cathedral of Yantov. Glasshouse, water garden, and the Occupier among the flower beds.',
  // where the garden stands in the city (84-efc-yantov.js coordinates): the cathedral close behind the north wall, the bell tower in the west row
  origin: [168, 97], rot: 0, seed: 7702,
  zones: { 'Passerelle': 'Canopy walk', 'Grotte': 'Grotto', 'Rocher': 'The Rock', 'Étang de la serre': 'Glasshouse pond', 'Grande Serre': 'Glasshouse',
    'Île du thé': 'Pavilion island', 'Jardin japonais': 'Water garden', 'Plateau': 'Bamboo terrace', 'Ravin': 'Fern ravine', 'Remise': 'Garden shed',
    'Base Alpha': 'South orangery', 'Base Bravo': 'North orangery', 'Labyrinthe': 'Maze', 'Kiosque': 'Bandstand', 'Pergola de glycines': 'Wisteria pergola',
    'Roseraie': 'Rose garden', 'Canal': 'Canal', 'Parterres': 'Flower beds', 'Promenade': 'Promenade', 'Pelouses': 'Lawns' },
  roof: { mat: 'rooftiles', tint: [0.8, 0.46, 0.32], pitch: 0.42, dormers: [], chimneys: 0 },
  bridge: [0.24, 0.46, 0.44],
  // the year-round greens of a Mediterranean park instead of red maples and yellow ginkgos (02p-plantes.js TREE_KINDS)
  trees: { maple: { reg: 'oak', mat: 'leafB', tints: [[0.8, 0.88, 0.72], [0.88, 0.94, 0.78], [0.74, 0.84, 0.68]] },
    ginkgo: { reg: 'linden', mat: 'leafB', tints: [[0.84, 0.92, 0.74], [0.92, 0.96, 0.8]] } },
  // late morning, the harbour's sun side and haze, a little higher so the garden is not all in the shade of its trees
  atmo: { hdri: 'sky', sun: [0.72, 0.78, -0.27], sunColor: 0xffdcae, sunI: 3.2, vmSun: 0xffdcae, fog: [0.84, 0.78, 0.66], fogD: 0.0046, fogSun: 1.6,
    hemi: [0xccd6dc, 0x7e7a58, 0.95], vmHemi: [0xccd6dc, 0x7e7a58], envGround: 0x6e6c4e, bounce: [1.04, 1.0, 0.82], dust: [0.7, 0.66, 0.56],
    grade: { lo: [0.95, 0.99, 1.04], hi: [1.1, 1.03, 0.88], exp: 1.02, sat: 0.98 }, rays: [1.2, 1.0, 0.75] },
  signs: ['BOTANICAL\nGARDEN', 'ORANGERY', 'GLASSHOUSE', 'CITY LIBRARY', 'GARDENERS\nONLY', 'CITY OF\nYANTOV', 'KEEP OFF\nTHE LAWN', 'SEEDS\nAND BULBS'],
};
const EFC_YV_CENTRE_SIGN = { garden: 0, orangery: 1, glasshouse: 2, library: 3, staff: 4, city: 5, lawn: 6, seeds: 7 };
/* City coordinates to map coordinates (rot 0) */
const efcYvCentreAt = (p) => [p[0] - EFC_YV_CENTRE.origin[0], p[1] - EFC_YV_CENTRE.origin[1]];

/* ---------- Hooks the engine's garden files ask (all return the old value when the re-dress is off) ---------- */
const efcYvCentreOn = () => EFC_YV_CENTRE.on && MAPL.id === 'floreal';
const efcYvCentreRoof = () => (efcYvCentreOn() ? EFC_YV_CENTRE.roof : null); // 02v slateRoof (orangeries), 02w hipRoof (pavilions)
const efcYvCentreBridge = (c) => (efcYvCentreOn() ? EFC_YV_CENTRE.bridge : c); // 02w, the arched bridge

/* ---------- Signs ---------- */
/* Same 2 x 4 grid as the port's sign atlas (02l-port.js), so sign3Board and sign3UV draw them */
function efcYvCentreSigns() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  EFC_YV_CENTRE.signs.forEach((txt, i) => {
    const x = (i % 2) * 512, y = Math.floor(i / 2) * 256, dark = i % 3 === 1, lines = txt.split('\n');
    g.fillStyle = dark ? '#28503f' : '#ece3cd'; g.fillRect(x, y, 512, 256);
    g.strokeStyle = dark ? '#e6d9b8' : '#28503f'; g.lineWidth = 7; g.strokeRect(x + 14, y + 14, 484, 228);
    g.fillStyle = g.strokeStyle; g.textAlign = 'center'; g.textBaseline = 'middle';
    const font = (s) => `bold ${s}px "EFC Yantis", monospace`; g.font = font(80);
    const fs = Math.min(80, (80 * 430) / Math.max(...lines.map((l) => g.measureText(l).width))); g.font = font(fs);
    lines.forEach((l, k) => g.fillText(l, x + 256, y + 130 + (k - (lines.length - 1) / 2) * fs * 1.2));
  });
  const t = canvasOnce(new THREE.CanvasTexture(c)); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; t.flipY = false;
  return { map: t, normal: null };
}
/* A sign flat on a wall at (x, y, z), facing ry (0: +z) */
function efcYvCentreSign(x, y, z, ry, w, h, key) {
  const M = DECOR; M.save().move(x, 0, z).rotY(ry); M.cls = 1; sign3Board(M, 0, y, w, h, EFC_YV_CENTRE_SIGN[key], [0.32, 0.28, 0.22]); M.restore();
}
/* Signs inside the walls: over the orangeries' middle doors, the garden sheds, the glasshouse's doors (all above head height, no collision) */
function efcYvCentreGardenSigns() {
  for (const s of [1, -1]) {
    const back = s > 0 ? Math.PI : 0; // facing the garden
    efcYvCentreSign(0, 4.95, s * 44.38, back, 2.6, 0.8, 'orangery');
    efcYvCentreSign(-7.6, 4.95, s * 44.38, back, 2.0, 0.95, 'garden'); efcYvCentreSign(7.6, 4.95, s * 44.38, back, 2.0, 0.95, 'garden');
    efcYvCentreSign(0, 3.98, s * 13.16, s > 0 ? 0 : Math.PI, 2.6, 0.75, 'glasshouse');
    for (const [x, k] of [[-27.5, 'seeds'], [27.5, 'staff']]) efcYvCentreSign(x, 3.05, s * 44.1, back, 1.6, 0.7, k);
    // the gate in the west wall (raid extracts, 84g2): green double door in a stone frame, painted on the wall, closed for good
    const M = DECOR; M.save().move(-37, 0, s * 21).rotY(Math.PI / 2).local(1); M.cls = 1;
    M.color(EFC_YANTOV.stone[2]); for (const e of [-1, 1]) M.boxB('stone', e * 1.45 - 0.2, e * 1.45 + 0.2, 0, 2.75, 0, 0.1, { skip: 'yz' }); M.boxB('stone', -1.65, 1.65, 2.5, 2.8, 0, 0.12, { skip: 'z' });
    M.color(EFC_YANTOV.door[0]); for (const e of [-1, 1]) M.boxB('paintwood', e * 0.63 - 0.61, e * 0.63 + 0.61, 0.04, 2.5, 0, 0.06, { skip: 'yYz' });
    M.restore();
  }
}

/* ---------- The street outside ---------- */
/* Boulevard lamp: slim dark post, one round globe (off by day) */
PF.efcYvLamp = () => prefab('efcYvLamp', (M) => {
  M.local(1).color([0.16, 0.2, 0.19]); M.cls = 1;
  M.cyl('paintwood', 0.17, 0.5, 6, { r1: 0.1 }); M.save().move(0, 0.5, 0); M.cyl('paintwood', 0.07, 3.5, 5); M.restore();
  M.color([0.95, 0.92, 0.84]); M.save().move(0, 4, 0); M.lathe('plaster', [[0.08, 0], [0.24, 0.12], [0.26, 0.28], [0.14, 0.46], [0, 0.5]], 7, { sharp: 0.2 }); M.restore();
});
/* One arcade bay in a facade frame (x along the wall, z out): two half piers, the round arch and its thickness. b: bay width, gh: storey height */
function efcYvArch(M, x0, b, gh, y0, r, t) {
  const n = 6, xc = x0 + b / 2, P = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI - (i / n) * Math.PI; return [xc + Math.cos(a) * r, y0 + Math.sin(a) * r]; });
  for (const [a, c, s] of [[x0, xc - r, 1], [xc + r, x0 + b, -1]]) {
    M.quad('stone', [a, 0, 0], [c, 0, 0], [c, gh, 0], [a, gh, 0], [0, 0, 1]);
    const e = s > 0 ? c : a; M.quad('stone', [e, 0, 0], [e, 0, -t], [e, y0, -t], [e, y0, 0], [s, 0, 0]);
  }
  for (let i = 0; i < n; i++) {
    const [ax, ay] = P[i], [bx, by] = P[i + 1], mx = xc - (ax + bx) / 2, my = y0 - (ay + by) / 2, l = Math.hypot(mx, my) || 1;
    M.quad('stone', [ax, ay, 0], [bx, by, 0], [bx, gh, 0], [ax, gh, 0], [0, 0, 1]);
    M.quad('stone', [ax, ay, 0], [bx, by, 0], [bx, by, -t], [ax, ay, -t], [mx / l, my / l, 0]);
  }
}
/* A town house of the centre: limestone arcade on the street, nf limewashed storeys with shuttered windows (the first one taller, with
   balconies), stone cornice, low terracotta hip roof. faces: the sides that are seen ('nsew'), plain walls on the others */
function efcYvPalazzo(cx, cz, w, d, nf, R, faces) {
  const M = DECOR, Y = EFC_YANTOV, gh = 4.6, fh = 3.4, h = gh + nf * fh + 0.4, wash = R.pick(Y.wash), stone = R.pick(Y.stone), sh = R.pick(Y.shutter), door = R.pick(Y.door);
  M.save().move(cx, 0, cz); M.cls = 1;
  for (const face of 'swne') {
    const F = facadeFrame(face, -w / 2, w / 2, -d / 2, d / 2);
    M.save().move(F.ox, 0, F.oz).rotY(F.rot);
    if (!faces.includes(face)) { M.color(wash).world(1); M.quad('plaster', [0, 0, 0], [F.len, 0, 0], [F.len, h, 0], [0, h, 0], [0, 0, 1]); M.restore(); continue; }
    const nb = Math.max(1, Math.round(F.len / 3.7)), b = F.len / nb, r = 1.3, in0 = -2.4;
    M.color(stone).world(1); for (let i = 0; i < nb; i++) efcYvArch(M, i * b, b, gh, 2.5, r, 0.55);
    // the walk behind the arches: shaded back wall and ceiling, a door or a shop shutter per bay
    M.color(wash.map((v) => v * 0.5)); M.quad('plaster', [0, 0, in0], [F.len, 0, in0], [F.len, gh, in0], [0, gh, in0], [0, 0, 1]);
    M.color([0.36, 0.33, 0.28]); M.quad('plaster', [0, gh - 0.4, in0], [F.len, gh - 0.4, in0], [F.len, gh - 0.4, 0], [0, gh - 0.4, 0], [0, -1, 0]);
    M.local(1).color(door.map((v) => v * 0.6)); for (let i = 0; i < nb; i++) { const x = (i + 0.5) * b, k = i % 3 === 1 ? 1.1 : 0.7; M.quad('paintwood', [x - k, 0, in0 + 0.03], [x + k, 0, in0 + 0.03], [x + k, 2.7, in0 + 0.03], [x - k, 2.7, in0 + 0.03], [0, 0, 1]); }
    // the storeys
    M.color(wash).world(1); M.quad('plaster', [0, gh, 0], [F.len, gh, 0], [F.len, h, 0], [0, h, 0], [0, 0, 1]);
    M.color(stone); M.boxB('stone', -0.05, F.len + 0.05, gh - 0.12, gh + 0.16, 0, 0.22, { skip: 'z' }); M.boxB('stone', -0.1, F.len + 0.1, h - 0.45, h, 0, 0.45, { skip: 'z' });
    for (let k = 0; k < nf; k++) for (let i = 0; i < nb; i++) {
      const x = (i + 0.5) * b, y0 = gh + k * fh + (k ? 0.95 : 0.3), y1 = gh + k * fh + (k ? 2.55 : 2.7), q = (m, a, c, z) => M.quad(m, [a, y0, z], [c, y0, z], [c, y1, z], [a, y1, z], [0, 0, 1]);
      M.local(1).color([0.1, 0.11, 0.13]); q('dark', x - 0.5, x + 0.5, 0.03);
      M.color(sh); q('paintwood', x - 1.0, x - 0.5, 0.06); q('paintwood', x + 0.5, x + 1.0, 0.06);
      M.color(stone).world(1);
      if (k === 0) { M.boxB('stone', x - 0.7, x + 0.7, y1 + 0.08, y1 + 0.24, 0, 0.2, { skip: 'z' }); if (i % 2 === 0) { M.boxB('stone', x - 1.1, x + 1.1, y0 - 0.14, y0, 0, 0.75, { skip: 'z' }); M.local(1).color([0.14, 0.15, 0.15]); M.boxB('steel', x - 1.05, x + 1.05, y0 + 0.85, y0 + 0.9, 0.68, 0.73); for (const e of [-1.03, -0.5, 0, 0.5, 1.03]) M.boxB('steel', x + e - 0.02, x + e + 0.02, y0, y0 + 0.86, 0.69, 0.72, { skip: 'yYz' }); } }
      else M.boxB('stone', x - 0.62, x + 0.62, y0 - 0.12, y0, 0, 0.12, { skip: 'z' });
    }
    M.restore();
  }
  M.color(R.pick(Y.roof)).world(1); efcYvHipRoof(M, w + 0.5, d + 0.5, h, Math.min(w, d) * 0.2);
  M.restore();
}
/* The city library: steps, eight columns, entablature and pediment, a plain hall behind. Faces -z (the garden) from its place south */
function efcYvLibrary(x, z) {
  const M = DECOR, Y = EFC_YANTOV, W = 14, H = 15.5; // tall enough for its pediment to show over the orangery from the garden
  M.save().move(x, 0, z).rotY(Math.PI); M.cls = 1; // local +z towards the garden
  M.color(Y.stone[0]).world(1);
  for (let i = 0; i < 5; i++) M.boxB('stone', -W - 1.5 + i * 0.3, W + 1.5 - i * 0.3, i * 0.28, (i + 1) * 0.28, -16, 2 - i * 0.45, { skip: 'yz' });
  M.boxB('stone', -W, W, 1.4, H, -16, -3.4, { skip: 'yYz' });
  M.color(Y.stone[2]).local(1);
  for (let i = 0; i < 8; i++) {
    const cx = -W + 1 + (i * (2 * W - 2)) / 7;
    M.boxB('stone', cx - 0.75, cx + 0.75, 1.4, 1.7, -1.55, -0.05, { skip: 'y' });
    M.save().move(cx, 1.7, -0.8); M.cyl('stone', 0.72, H - 2.4, 10, { r1: 0.6, caps: '' }); M.restore();
    M.boxB('stone', cx - 0.75, cx + 0.75, H - 0.7, H - 0.3, -1.55, -0.05);
  }
  M.color(Y.stone[0]).world(1); M.boxB('stone', -W - 0.3, W + 0.3, H - 0.3, H + 1.2, -16, 0.1, { skip: 'z' }); M.boxB('stone', -W - 0.7, W + 0.7, H + 1.1, H + 1.4, -16, 0.5, { skip: 'z' });
  // pediment and the terracotta roof behind it
  const y = H + 1.4, p = 4.4, e = W + 0.7;
  M.tri3('stone', [-e, y, 0], [e, y, 0], [0, y + p, 0], [0, 0, 1]);
  M.color(Y.roof[0]); for (const s of [1, -1]) M.quad('rooftiles', [s * (e + 0.3), y - 0.05, 0.6], [s * (e + 0.3), y - 0.05, -16], [0, y + p + 0.15, -16], [0, y + p + 0.15, 0.6], [s * p, e, 0]);
  M.color([0.18, 0.13, 0.1]).local(1); for (const dx of [-7.4, 0, 7.4]) { const k = dx ? 1 : 1.5; M.quad('paintwood', [dx - k, 1.4, -3.36], [dx + k, 1.4, -3.36], [dx + k, dx ? 6 : 7.6, -3.36], [dx - k, dx ? 6 : 7.6, -3.36], [0, 0, 1]); }
  M.restore();
  efcYvCentreSign(x, H - 0.18, z - 0.14, Math.PI, 9, 1.15, 'library');
}
/* The cathedral steps: broad stone flights from the boulevard up to the terrace the cathedral stands on. x: axis, z0: foot (towards the garden) */
function efcYvCathedralSteps(x, z0, zTop, top) {
  const M = DECOR, Y = EFC_YANTOV, n = 14, W = 13, dz = 1.35;
  M.save(); M.cls = 1; M.world(1);
  for (let i = 0; i < n; i++) { M.color(Y.stone[i % 2 ? 0 : 1]); M.boxB('stone', x - W, x + W, (i * top) / n, ((i + 1) * top) / n, zTop, z0 - i * dz, { skip: 'yz' }); }
  M.color(Y.stone[2]); for (const s of [-1, 1]) { // stepped side walls and an urn on each foot
    for (let i = 0; i < 4; i++) M.boxB('stone', x + s * (W + 0.6) - 0.6, x + s * (W + 0.6) + 0.6, -1, ((i + 1) * top) / 4 + 0.9, i === 3 ? zTop : z0 - (i + 1) * dz * n / 4, z0 - (i * dz * n) / 4 + 0.4, { skip: 'y' });
    M.save().move(x + s * (W + 0.6), top / 4 + 0.9, z0 - 0.4).local(1); M.lathe('stone', [[0.3, 0], [0.16, 0.2], [0.5, 0.7], [0.55, 0.95], [0, 0.95]], 8, { sharp: 0.4 }); M.restore();
  }
  M.restore();
}
/* 02y-paris.js florealParis asks: everything outside the garden walls (true: done). Same plan as the old boulevard (PARIS): lawn belt, inner
   pavement, cobbled street, outer pavement, one row of houses at 66 x 78 m. No collision, all in the far chunk */
function efcYvCentreOutside() {
  if (!efcYvCentreOn()) return false;
  const R = rngOf(8484), M = DECOR, Y = EFC_YANTOV, { rx, rz } = PARIS, C = EFC_YV_CENTRE;
  const [cx, cz] = efcYvCentreAt(Y.cathedral), [bx, bz] = efcYvCentreAt(Y.belltower), top = efcYvGround(Y.cathedral[0], Y.cathedral[1]);
  efcYvCentreGardenSigns();
  WORLD.force = 'far';
  // vistas left open in the trees: north to the cathedral, south to the library, west to the bell tower
  const vista = (x, z) => (z < -40 && Math.abs(x - cx) < 15) || (z > 40 && Math.abs(x) < 14) || (x < -40 && Math.abs(z - bz) < 9);
  // lawn belt: broad park trees, lower than the old ones, with cypresses between them; planes on the pavements
  // (lod 2: with limbs, or the crowns hang in the air over bare stumps, seen from the bamboo terrace and the orangery roofs)
  const trunks = [], tree = (x, z, h, r, kind) => { if (vista(x, z)) return; const p = PF.tree(kind, h, r, 1 + Math.floor(R() * 8), { th: h * 0.36, lod: 2 }), tx = x + R.range(-1, 1), tz = z + R.range(-1, 1); trunks.push([tx, tz]); M.place(p, tx, 0, tz, R() * TAU, { nocol: true, cls: 1 }); };
  parisRing(46, 57, 12, (x, z) => tree(x, z, R.range(10.5, 13), R.range(4, 5), R.pick(['oak', 'linden', 'maple'])));
  parisRing(48.5, 60, 7, (x, z) => { if (vista(x, z) || R() >= 0.7) return; const p = PF.efcMedTree('cypress', R.pick([9, 11, 12.5]), 1 + Math.floor(R() * 5)), tx = x + R.range(-0.8, 0.8), tz = z + R.range(-0.8, 0.8), yaw = R() * TAU; if (trunks.every(([a, b]) => Math.hypot(a - tx, b - tz) > 4.2)) M.place(p, tx, 0, tz, yaw, { nocol: true, cls: 1 }); }); // never inside another tree's crown
  parisRing(64.5, 76.5, 13, (x, z) => tree(x, z, R.range(8, 9.5), R.range(2.8, 3.4), 'linden'));
  parisRing(54.2, 66.2, 18, (x, z) => M.place(PF.efcYvLamp(), x, 0, z, 0, { nocol: true, cls: 1 }));
  parisRing(63.8, 75.8, 18, (x, z, side) => { const o = side === 'N' || side === 'S'; M.place(PF.efcYvLamp(), x + (o ? 9 : 0), 0, z + (o ? 0 : 9), 0, { nocol: true, cls: 1 }); });
  for (const [a, b, c, d] of [[51.2, 51.8, -63, 63], [-51.8, -51.2, -63, 63], [-51, 51, 63.2, 63.8], [-51, 51, -63.8, -63.2]]) { M.save().color([0.8, 0.9, 0.7]).world(1); M.cls = 1; M.boxB('hedge', a, b, 0, 0.8, c, d); M.restore(); }
  M.save().color([1, 0.95, 0.86]).world(1); M.cls = 1;
  const [r0, r1, q0, q1] = PARIS.road, flat = (m, x0, x1, z0, z1, y) => M.quad(m, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0]);
  for (const q of [[r0, r1, -q1, q1], [-r1, -r0, -q1, q1], [-r0, r0, q0, q1], [-r0, r0, -q1, -q0]]) flat('pave', ...q, 0.03);
  flat('pave', -rx - 26, -rx, bz - 9, bz + 9, 0.03); flat('pave', cx - 16, cx + 16, -rz - 2, -rz, 0.03); // the bell tower's little square, the foot of the steps
  M.restore();
  // the ring of houses, with gaps for the library, the cathedral steps and the bell tower
  const row = (side, faces, spans) => {
    const sg = side === 'E' || side === 'S' ? 1 : -1, alongZ = side === 'E' || side === 'W', off = alongZ ? rx : rz;
    for (const [a0, a1] of spans) for (let t = a0; t < a1 - 0.5;) {
      const w = a1 - t < 28 ? a1 - t : R.range(13, 21), d = R.range(12, 17), nf = R.pick([2, 2, 3]), c = t + w / 2, end = (t === a0 ? (alongZ ? 'n' : 'w') : '') + (t + w >= a1 - 0.5 ? (alongZ ? 's' : 'e') : '');
      if (alongZ) efcYvPalazzo(sg * (off + d / 2), c, d, w, nf, R, faces + end); else efcYvPalazzo(c, sg * (off + d / 2), w, d, nf, R, faces + end);
      t += w;
    }
  };
  row('E', 'w', [[-rz, rz]]); row('W', 'e', [[-rz, bz - 9], [bz + 9, rz]]); row('S', 'n', [[-rx, -17], [17, rx]]); row('N', 's', [[-rx, cx - 15], [cx + 15, rx]]);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) efcYvPalazzo(sx * (rx + 8), sz * (rz + 8), 16, 16, 3, R, '');
  efcYvLibrary(0, rz + 1); efcYvCathedralSteps(cx, -rz, cz + 14, top);
  // the city: nothing inside the ring, on the steps, or so far out that the ring hides it; the landmarks always
  const marks = [Y.cathedral, Y.belltower, Y.citadel].map(efcYvCentreAt), T = efcYvCentreAt(Y.towers);
  efcYvSkyline({ origin: C.origin, rot: C.rot, seed: C.seed, clear: (x, z) => {
    if (marks.some((p) => Math.hypot(x - p[0], z - p[1]) < 1) || Math.hypot(x - T[0], z - T[1]) < 48) return false;
    return (Math.abs(x) < rx + 26 && Math.abs(z) < rz + 26) || (Math.abs(x - cx) < 26 && z < -rz && z > cz) || Math.hypot(x, z) > 210;
  } });
  return true;
}

/* ---------- Map entry ---------- */
if (typeof MAP_DEFS !== 'undefined' && MAP_DEFS.floreal && EFC_YV_CENTRE.on) {
  const D = MAP_DEFS.floreal, H = EFC_YV_CENTRE, Y = EFC_YANTOV, build0 = D.build, kit0 = D.kit, mats0 = D.materials;
  D.textures = D.textures.concat(['rooftiles', 'rock']); D.surfaces = D.surfaces.concat(['rock']);
  D.kit = () => { kit0(); TEX.signs3 = efcYvCentreSigns(); };
  D.materials = (M) => {
    mats0(M);
    M('rock', { tex: 'rock', grime: 0.4, macro: 0.5, dust: 0.1 }); M('efcLeaf', { color: [1, 1, 1], rough: 0.92, env: 0.12, macro: 0.05 });
    M('signs3', { tex: 'signs3', rough: 0.45, env: 0.6, macro: 0.05, scale: 1, noNormal: true });
  };
  D.build = function () { efcYvSwap([[TREE_KINDS, 'maple', H.trees.maple], [TREE_KINDS, 'ginkgo', H.trees.ginkgo]], () => build0.call(this)); };
  D.far = 460; // the citadel and the glass towers
  D.atmo = Object.assign({}, D.atmo, H.atmo, { sky: Object.assign({}, D.atmo.sky, { hor: [0.86, 0.8, 0.68], glow: [1.2, 1.0, 0.7] }) });
  D.skyPhoto = { key: 'kloofendal_48d', gain: 1.6 }; // the harbour's sky, on the same sun side
  const at = (p) => efcYvCentreAt(p), [cx, cz] = at(Y.cathedral), [bx, bz] = at(Y.belltower), [tx, tz] = at(Y.towers);
  D.landmarks = [[cx, 46, cz, 'cathedral dome'], [bx, 30, bz, 'bell tower'], [tx, 104, tz, 'glass towers'], [0, 13, PARIS.rz, 'library']];
  D.zones = D.zones.map(([n, ...r]) => [H.zones[n] || H.zones[Object.keys(H.zones).find((k) => _t(k) === n)] || n, ...r]);
  // back on the map list (02-map.js retired it), under its Yantov label
  const i = MAPS_DEPRECATED.findIndex((q) => q.id === 'floreal'), m = i >= 0 ? MAPS_DEPRECATED.splice(i, 1)[0] : MAPS.find((q) => q.id === 'floreal');
  if (i >= 0) MAPS.push(m);
  Object.assign(m, { dep: false, yantov: true, name: H.name, tag: H.tag, desc: H.desc });
}
