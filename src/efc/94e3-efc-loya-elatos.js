/* Elatos ridge, the plan (LoYa raid map). South is +z, uphill. The forest track climbs from the valley (north-east), past the Occupier
   roadblock and the sawmill, turns at the shrine and reaches the outpost gate from the west. The outpost: a two-storey log headquarters
   with a gallery over the yard, a bunkhouse, a radio hut, an open garage and a watchtower. Around it: the sawmill and its pond, the
   forester's house, the hunter's cabin, the shepherd's hut and a lookout on the knoll, each one enterable. Land: 94e; kit: 94e2. */
function efcElatosLevel() {
  const E = EFC_EL; E.R = rngOf(8207); E.trees = []; E.keep = []; EFC_EL_CROWNS.clear(); SR.rng = rngOf(8219);
  efcElOutpost(); efcElHq(); efcElBunkhouse(); efcElRadioHut(); efcElGarage(); efcElYard();
  efcElSawmill(); efcElPond(); efcElCabin(); efcElShepherd(); efcElForester(); efcElKnoll(); efcElRoadblock(); efcElWayside();
  efcElRockwork(); efcElForest(); efcElUndergrowth(); efcElBackdrop();
  // where the stream path and the forest track leave the map: felled firs and boulders across them, so the end of the map can be seen
  efcElTrunk(-78.6, 6, Math.PI / 2 + 0.12, 8, 0.4, 2); efcElRock(-79.4, 3.4, [2.0, 1.5, 1.5], 901, { sink: 0.3 }); efcElRock(-79.6, 8.6, [2.2, 1.7, 1.6], 902, { sink: 0.3 });
  efcElTrunk(78.8, -57.5, Math.PI / 2 - 0.15, 8, 0.42, 3); efcElRock(79.9, -61, [2.1, 1.6, 1.6], 903, { sink: 0.3 }); efcElRock(80, -54, [2.0, 1.6, 1.5], 904, { sink: 0.3 });
  efcElGroundMat();
  reliefMesh(110, 760, { ring: 44, seg: 220, tintAt: efcElTint });
}
/* Sloping porch or lean-to roof: eaves at y0 along the low side, y1 against the wall; axis-aligned, falling towards out (+1/-1) along z or x */
function efcElLean(x0, x1, z0, z1, y1, y0, side) {
  const M = DECOR, h = { s: [y0, y0, y1, y1], n: [y1, y1, y0, y0], w: [y0, y1, y1, y0], e: [y1, y0, y0, y1] }[side], P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map((q, i) => [q[0], h[i], q[1]]);
  M.save().local(1).color(EFC_EL_TINT.shingle); const up = (d) => P.map((p) => [p[0], p[1] + d, p[2]]), A = up(0.12), B = up(0);
  M.quad('boards', A[3], A[2], A[1], A[0], [0, 1, 0]); M.color(EFC_EL_TINT.floor); M.quad('boards', B[0], B[1], B[2], B[3], [0, -1, 0]);
  M.color(EFC_EL_TINT.beam); for (let i = 0; i < 4; i++) { const a = i, b = (i + 1) % 4, n = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]][i]; M.quad('wood', B[b], B[a], A[a], A[b], n); }
  M.restore(); M.col(x0, x1, Math.min(y0, y1) - 0.02, (y0 + y1) / 2 + 0.12, z0, z1, 'wood', true); M.occ(x0, x1, y0, y1 + 0.1, z0, z1, 1);
}

/* ---------- The outpost ---------- */
const EFC_EL_F = 3.65; // its floors
function efcElOutpost() { reliefFlat(10.5, 23, 23.5, 14.5, 0, { margin: 0.5, y: 3.6, fade: 3 }); }
/* Headquarters: hall and stairs, armoury behind a partition; upstairs the commander's room and the gallery (elite post) */
function efcElHq() {
  const y = EFC_EL_F, y2 = y + 3, x0 = 8, x1 = 20, z0 = 28, z1 = 36, w = { x0, x1, z0, z1, log: true, shutter: EFC_EL_TINT.shutter };
  efcElFloor(x0 + 0.1, x1 - 0.1, z0 + 0.1, z1 - 0.1, y);
  efcElWalls({ ...w, y: y - 0.05, h: 2.95, seed: 1, s: [[13, 14.8], [9.4, 10.8, 0.95, 2.05], [16.8, 18.2, 0.95, 2.05]], n: [[16.9, 18.3, 1.05, 2.05]], w: [[30.2, 31.6, 0.95, 2.05]], e: [[30.1, 31.7]] });
  efcElWalls({ ...w, y: y + 2.9, h: 2.45, seed: 2, s: [[13, 14.8], [9.4, 10.8, 1.0, 2.0], [16.8, 18.2, 1.0, 2.0]], n: [[10.5, 11.7, 1.0, 2.0], [16.4, 17.8, 1.0, 2.0]], w: [[30.6, 32, 1.0, 2.0]], e: [[33.2, 34.6, 1.0, 2.0]] });
  efcElUpper(x0 + 0.3, x1 - 0.3, z0 + 0.3, z1 - 0.3, y2, [9.55, 15.2, 33.95, 35.7]);
  efcElStairs(9.7, 15.2, 34.05, 35.65, 'x', y, y2); efcElRail('x', 33.9, 9.6, 15.1, y2); efcElRail('z', 9.52, 33.95, 35.65, y2); efcElRail('x', 33.98, 11.1, 14.7, y + 0.75, y2 - 0.25);
  wallOpen('boards', 'z', 15.4, 0.12, z0 + 0.3, 33.9, y, 2.72, [{ a0: 30.4, a1: 32.2, b0: 0, b1: 2.15 }], { tint: [0.66, 0.54, 0.42], m: 'wood', frameTint: EFC_EL_TINT.beam });
  efcElRoof(x0, x1, z0, z1, y + 5.35, { ovE: 0.8 }); efcElChimney(20.5, 33, y, 12.6);
  efcElLeaf('x', z0, -1, 12.9, -1, y, 0.95); efcElLeaf('z', x1, 1, 30, -1, y, 0.95); efcElLeaf('x', z0, -1, 14.9, 1, y2, 0.95);
  // gallery over the yard, and its outside stairs
  box('boards', x0, x1, y2 - 0.14, y2, 25.9, z0, { tint: EFC_EL_TINT.floor, ao: false, m: 'wood' });
  for (const x of [8.2, 12.1, 15.9, 19.8]) efcElPost(x, 26.2, y - 0.1, y2 - 0.14);
  { const M = DECOR; M.save().color(EFC_EL_TINT.beam).local(1); M.boxB('wood', x0, x1, y2 - 0.36, y2 - 0.14, 25.98, 26.3); M.restore(); }
  efcElRail('x', 25.98, x0, x1, y2); efcElRail('z', 19.92, 26, 28, y2); efcElRail('z', 8.08, 27.72, 28, y2);
  efcElStairs(1.8, 8, 25.98, 27.7, 'x', y - 0.05, y2); efcElRail('x', 25.98, 1.9, 8, y, y2); efcElRail('x', 27.74, 1.9, 8, y, y2);
  // hall: map table, bench, pegs, stove; armoury: racks, shelves
  efcElDesk(10.4, y, 31.2, 0, 'map', 2.2); DECOR.dyn('efcElChair', 9.0, y, 32.1, 2.4); DECOR.dyn('efcElChair', 12.1, y, 31.0, -1.7);
  efcElBench(9.0, y, 28.75, 0, 1.0); efcElPegs(14.9, y, 33.0, -Math.PI / 2, 3, 3); efcElShelf(15.1, y, 29.2, -Math.PI / 2, 1.3, 5);
  efcElStove(19.35, y, 33.0, -Math.PI / 2, 2.9);
  DECOR.place(PF.rack(2.2), 17.7, y, 35.35, 0); efcElShelf(19.45, y, 28.95, -Math.PI / 2, 1.1, 6); DECOR.dyn('crate', 16.3, y, 35.0, 0.1, { a: [0.7] });
  efcElLamp(11.4, y, 31.2, 2.75); efcElLamp(17.6, y, 32, 2.75, 0, true);
  // upstairs: the commander's desk, bed, shelves, banner
  efcElDesk(17.8, y2, 29.6, Math.PI, 'radio', 1.7); DECOR.dyn('efcElChair', 17.8, y2, 30.5, Math.PI); efcElBed(19.0, y2, 31.9, 0, [0.42, 0.12, 0.1]);
  efcElShelf(15.6, y2, 35.4, Math.PI, 1.6, 7); efcElDesk(10.6, y2, 31.2, Math.PI / 2, 'map', 1.7); DECOR.place(PF.rugFloor(), 14.4, y2 + 0.005, 31.2, 0, { tint: [0.62, 0.5, 0.42] }); efcElPegs(8.36, y2, 29.2, Math.PI / 2, 2, 9);
  efcElLamp(14, y2, 30.8, 2.4, 2.2); efcElLamp(18, y2, 32.6, 2.4, 1.8); efcElBanner(11.9, y2 + 2.15, 27.82, Math.PI, 0.9, 1.7); efcElBanner(15.9, y2 + 2.15, 27.82, Math.PI, 0.9, 1.7); efcElBanner(8.32, y + 2.6, 32.6, Math.PI / 2, 0.8, 1.6);
  smSandbags(9.3, 25.3, 2.4, 'x', 3, EFC_EL.R); smSandbags(18.2, 25.3, 2.4, 'x', 3, EFC_EL.R);
}
/* Bunkhouse: two rows of bunks, stove, table */
function efcElBunkhouse() {
  const y = EFC_EL_F, x0 = 25, x1 = 31.6, z0 = 12.6, z1 = 24; efcElFloor(x0 + 0.1, x1 - 0.1, z0 + 0.1, z1 - 0.1, y);
  efcElWalls({ x0, x1, z0, z1, log: true, y: y - 0.05, h: 2.65, seed: 3, w: [[17.2, 19], [14, 15.2, 0.95, 1.95], [21.2, 22.4, 0.95, 1.95]], e: [[14.4, 15.6, 0.95, 1.95], [20.8, 22, 0.95, 1.95]], s: [[27.4, 29.2]], n: [[27.6, 28.9, 0.95, 1.95]] });
  efcElRoof(x0, x1, z0, z1, y + 2.6, { alongX: false }); efcElLeaf('z', x0, -1, 19.1, 1, y, 0.95); efcElLeaf('x', z0, -1, 29.3, 1, y, 0.95);
  for (const z of [14.0, 16.0, 21.2, 23.1]) DECOR.place(PF.tpBunk(), 30.2, y, z, 0, { tint: { canvas: [0.8, 0.7, 0.42] } }); for (const z of [14.6, 21.4, 23.3]) DECOR.place(PF.tpBunk(), 26.4, y, z, Math.PI, { tint: { canvas: [0.62, 0.62, 0.4] } });
  for (const [x, z] of [[30.2, 14.0], [30.2, 16.0], [30.2, 21.2], [30.2, 23.1], [26.4, 14.6], [26.4, 21.4], [26.4, 23.3]]) WORLD.col({ x0: x - 1, x1: x + 1, y0: y, y1: y + 1.75, z0: z - 0.47, z1: z + 0.47 }, 'metal');
  DECOR.dyn('table', 29.6, y, 18.6, 0); for (const [x, z, a] of [[28.7, 18.2, 1.2], [30.6, 19.1, -1.4], [29.6, 17.7, 0.2]]) DECOR.dyn('efcElChair', x, y, z, a);
  efcElStove(28.2, y, 23.2, Math.PI, 2.6); efcElPegs(25.36, y, 20.2, Math.PI / 2, 3, 12); for (const [x, z, s] of [[28.6, 14.2, 0.45], [28.6, 15.6, 0.5], [28.2, 21.4, 0.45]]) DECOR.dyn('crate', x, y, z, s * 3, { a: [s] });
  efcElLamp(28.3, y, 15.4, 2.6); efcElLamp(28.3, y, 21, 2.6);
}
/* Radio hut and its mast */
function efcElRadioHut() {
  const y = EFC_EL_F, x0 = 26, x1 = 32, z0 = 30, z1 = 35.6, M = DECOR; efcElFloor(x0 + 0.1, x1 - 0.1, z0 + 0.1, z1 - 0.1, y);
  efcElWalls({ x0, x1, z0, z1, log: true, y: y - 0.05, h: 2.55, seed: 4, w: [[32, 33.8]], s: [[28.2, 29.8, 0.95, 1.95]], e: [[32.2, 33.4, 0.95, 1.95]] });
  efcElRoof(x0, x1, z0, z1, y + 2.5, { alongX: true }); efcElLeaf('z', x0, -1, 31.9, -1, y, 0.95);
  efcElDesk(30.9, y, 34.4, Math.PI, 'radio', 1.7); efcElDesk(31.2, y, 31.0, -Math.PI / 2, 'radio', 1.3); DECOR.dyn('efcElChair', 30.9, y, 33.5, 0); efcElShelf(28.0, y, 35.05, Math.PI, 1.6, 14);
  efcElLamp(29, y, 32.8, 2.45, 0, true); efcElBanner(26.36, y + 2.4, 31.2, Math.PI / 2, 0.6, 1.3);
  // lattice mast, 11 m, guyed
  M.save().move(33.6, 3.5, 36.6).color([0.5, 0.52, 0.5]).local(1);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; M.tube('steel', 0.03, [[Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32], [Math.cos(a) * 0.12, 11, Math.sin(a) * 0.12]], 5); }
  M.cls = 1; for (let i = 0; i < 16; i++) { const p = i * 0.68, q = p + 0.68, ra = lerp(0.32, 0.12, p / 11), rb = lerp(0.32, 0.12, q / 11); for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU, b = ((k + 1) / 3) * TAU; M.tube('steel', 0.012, [[Math.cos(a) * ra, p, Math.sin(a) * ra], [Math.cos(b) * rb, q, Math.sin(b) * rb]], 3); } }
  for (const [dx, dz] of [[-3.2, 1.4], [1.6, 3], [2.4, -3]]) M.tube('steel', 0.008, [[0, 8.4, 0], [dx, gy0(33.6 + dx, 36.6 + dz) - 3.5, dz]], 3);
  M.color([0.7, 0.71, 0.7]); for (const [h, l] of [[10.8, 1.1], [9.9, 1.5], [9.0, 0.9]]) M.boxB('steel', -l, l, h, h + 0.03, -0.015, 0.015); M.boxB('steel', -0.012, 0.012, 11, 12.6, -0.012, 0.012);
  M.col(-0.3, 0.3, 0, 9, -0.3, 0.3, 'metal'); M.restore();
}
/* Open garage: a covered army truck, a workbench, tyres and drums */
function efcElGarage() {
  const y = EFC_EL_F, x0 = -9, x1 = 2, z0 = 30, z1 = 37.4, h = 3.5, M = DECOR; efcElFloor(x0 + 0.1, x1 - 0.1, z0 - 0.3, z1 - 0.1, y - 0.02, 'concrete', [0.5, 0.49, 0.46]);
  const w = (axis, f, a0, a1, out, sd, ops = []) => wallOpen('boards', axis, f, 0.2, a0, a1, y - 0.05, h, ops, { tint: [0.52, 0.42, 0.33], m: 'wood', frames: false, dress: (K, L, l, s) => { if (s === out) { K.local(1).color([0.4, 0.32, 0.25]); for (let u = 0; u <= L; u += L / Math.round(L / 1.8)) K.boxB('wood', u - 0.07, u + 0.07, y, y + h, 0, 0.09); efcElJoinery(K, l, { shutters: false }); } } });
  w('z', x0 + 0.1, z0, z1, -1, 1); w('x', z1 - 0.1, x0, x1, 1, 2, [{ a0: -3.4, a1: -1.6, b0: 0, b1: 2.2 }]); w('z', x1 - 0.1, z0, z1, 1, 3, [{ a0: 33, a1: 34.4, b0: 1, b1: 2 }]);
  efcElPost(-3.6, z0 + 0.1, y - 0.1, y + h, 0.15); for (const x of [x0 + 0.1, x1 - 0.1]) efcElPost(x, z0, y - 0.1, y + h, 0.15);
  M.save().color(EFC_EL_TINT.beam).local(1); M.boxB('wood', x0 - 0.2, x1 + 0.2, y + h - 0.3, y + h, z0 - 0.12, z0 + 0.12); for (const x of [-7, -3.6, -0.5]) M.boxB('wood', x - 0.1, x + 0.1, y + h - 0.22, y + h, z0, z1); M.restore();
  efcElRoof(x0, x1, z0, z1, y + h - 0.05, { alongX: true, pitch: 0.4, open: true });
  vehicle(PF.truck('army', { load: 'tarp' }), -6.4, y - 0.02, 33.3, Math.PI, { tint: [0.42, 0.45, 0.34] });
  efcElDesk(0.2, y, 36.7, Math.PI, 'none', 2.6); efcElShelf(1.6, y, 31.6, -Math.PI / 2, 1.8, 21); for (let k = 0; k < 4; k++) M.dyn('tire', -2.7, y + k * 0.2, 31.5, k); for (const [x, z] of [[-2.6, 36.6], [-0.9 - 0.3, 35.6]]) M.dyn('barrel', x === -2.6 ? 1.3 : x, y, z, x, { tint: x < -2 ? [0.5, 0.14, 0.1] : [0.3, 0.34, 0.26] });
  M.dyn('jerrycan', -0.5, y, 36.0, 0.4, { tint: [0.34, 0.37, 0.27] }); M.dyn('jerrycan', -0.2, y, 35.9, 1.1, { tint: [0.34, 0.37, 0.27] });
  efcElLamp(-0.8, y, 33.4, 3.2, 0.6, true);
}
/* The yard: gate, watchtower, tent, fire, vehicles, stores and the log breastworks */
function efcElYard() {
  const M = DECOR, R = EFC_EL.R, y = 3.6;
  smTower(16.5, 11.6, R, 1);
  // gate on the track: two posts, a raised bar, a sentry hut, sandbags
  for (const z of [17.2, 22.9]) { efcElPost(-13, z, y - 0.4, y + 2.6, 0.16); }
  M.save().move(-13, y + 1.15, 22.6).rotX(-1.05).local(1); for (let i = 0; i < 5; i++) { M.color(i % 2 ? [0.78, 0.76, 0.7] : EFC_EL_TINT.red); M.boxB('paint', -0.05, 0.05, -0.05, 0.05, -5 + i, -4 + i); } M.color([0.35, 0.35, 0.33]); M.boxB('steel', -0.16, 0.16, -0.22, 0.22, 0.1, 0.7); M.restore();
  smShack(-10.4, smFlat(-10.4, 25.4, 1.3, 1.2), 25.4, Math.PI, 2.4, 2.2, 2.4, R, { door: -0.6 }); efcElBanner(-13, y + 2.5, 17.02, Math.PI, 0.55, 1.3);
  smSandbags(-11.2, 15.6, 3, 'z', 4, R); smSandbags(-10, 14, 2.4, 'x', 4, R);
  // breastworks and fences along the shelf's edge, gaps for the footpaths
  let s = 1; for (const [ax, f, a, b] of [['x', 8.6, -12.6, -7], ['x', 8.6, -4.5, 3], ['x', 8.6, 7.2, 13.2], ['x', 8.6, 21.5, 29.5], ['z', 34.2, 9.6, 12.6], ['z', 34.2, 16.6, 21], ['z', 34.2, 25, 30.5], ['z', -13, 9.4, 13.4], ['z', -13, 27.4, 33]]) efcElBreast(ax, f, a, b, y, s++);
  efcElFence([[-12.8, 33.2], [-12.4, 39], [-4, 39.4]]); efcElFence([[4, 39.2], [14, 39.2], [24, 39]]);
  smSandbags(-0.8, 10, 3.6, 'x', 3, R); smSandbags(24.5, 10, 3.6, 'x', 4, R); smSandbags(32.4, 26.8, 3, 'z', 3, R);
  // tent, fire with log benches, vehicles
  smPlace(PF.tent(), 2.6, 13.4, 0, { tint: { canvas: [0.4, 0.42, 0.31] } }); M.dyn('crate', -1.6, y, 12.4, 0.2, { a: [0.8] }); M.dyn('crate', -1.7, y + 0.8, 12.5, 0.6, { a: [0.55] });
  M.place(PF.smFire(), 9.6, y - 0.02, 17.4, 0); efcElBench(9.6, y, 15.7, 0, 1.9); efcElBench(7.8, y, 17.7, Math.PI / 2 + 0.2, 1.8); efcElBench(11.3, y, 18.2, Math.PI / 2 - 0.3, 1.8); M.lamp(9.6, y + 0.6, 17.4, [1, 0.48, 0.18], 0.7, 3.6);
  smPlace(PF.truck('cargo', { dust: true }), 21.3, 22.6, Math.PI / 2, { tint: [0.33, 0.36, 0.28] }); smPlace(PF.car('offroad', { dust: true, rack: true }), -4.6, 24.6, 1.15, { tint: [0.33, 0.35, 0.28] });
  // stores under a tarpaulin by the headquarters; generator and fuel
  smTarp(23, y, 27.7, 0, 3.6, 3, 2.5, 2.0, [0.4, 0.42, 0.32]); for (const [x, z, a, k] of [[22, 28.3, 0.1, 1.0], [23.1, 28.4, 0.05, 0.9], [24.1, 27.9, 0.3, 0.8]]) M.dyn('crate', x, y, z, a, { a: [k] }); M.dyn('crate', 22.1, y + 1.0, 28.3, 0.4, { a: [0.6] });
  M.place(PF.pallet(), 24.2, y, 26.9, 0.2);
  smPlace(PF.generator(), 23.3, 33.8, Math.PI / 2, {}); WORLD.col({ x0: 22.7, x1: 23.9, y0: y, y1: y + 1.2, z0: 33, z1: 34.6 }, 'metal'); for (const [x, z] of [[22.6, 36.2], [23.3, 36.4], [24.1, 36.1], [23, 37]]) M.dyn('barrel', x, y, z, x, { tint: R.pick([[0.3, 0.34, 0.26], [0.5, 0.14, 0.1], [0.36, 0.36, 0.34]]) }); M.dyn('jerrycan', 24.6, y, 34.6, 0.5, { tint: [0.34, 0.37, 0.27] });
  M.tube('rubber', 0.02, [[23.3, y + 0.1, 32.9], [23, y + 0.03, 31.6], [21.6, y + 0.03, 31.4], [20.4, y + 0.4, 32]], 4); M.tube('rubber', 0.02, [[24, y + 0.1, 33.6], [25, y + 0.03, 33.2], [25.9, y + 0.3, 34.2]], 4);
  M.place(PF.woodpile(3, 1.3, 0.5), 30.2, y, 25.0, 0); M.place(PF.woodpile(2.4, 1.2, 0.5), 5.7, y, 36.6, 0); efcElStumpAt(4.2, 35.2); M.place(PF.reel(), -10.6, y, 30.6, 0.5); WORLD.col({ x0: -11.2, x1: -10, y0: y, y1: y + 1.1, z0: 30.1, z1: 31.1 }, 'wood');
  for (const [x, z] of [[-6.5, 28.2], [6.2, 22.8], [33, 23.2]]) { M.dyn('crate', x, y, z, x, { a: [0.9] }); M.dyn('jerrycan', x + 0.75, y, z + 0.1, z, { tint: [0.34, 0.37, 0.27] }); }
  // power line lamps
  for (const [x, z] of [[-9.6, 21.8], [22.4, 17.6], [5.2, 24.2]]) { efcElPost(x, z, y - 0.3, y + 3.9, 0.08); M.save().move(x, y + 3.7, z).color(EFC_EL_TINT.beam).local(1); M.boxB('wood', 0, 0.9, 0, 0.07, -0.035, 0.035); M.restore(); M.place(PF.hangLamp(false, 0.25), x + 0.8, y + 3.72, z, 0); }
}
function efcElStumpAt(x, z, s = 1 + Math.floor(EFC_EL.R() * 5)) { DECOR.place(PF.efcElStump(s), x, smY(x, z, 0.3) - 0.1, z, EFC_EL.R() * TAU); EFC_EL.keep.push([x, z, 0.9]); }

/* ---------- The sawmill and its pond ---------- */
function efcElSawmill() {
  const M = DECOR, R = EFC_EL.R, x0 = -22, x1 = -8, z0 = -47.4, z1 = -40, y = efcElPad(-22, 0.5, -47.4, -40, 1.2), h = 3.7;
  for (const x of [x0 + 0.2, -17.4, -12.6, x1 - 0.2]) for (const z of [z0 + 0.2, z1 - 0.2]) { efcElPost(x, z, y - 0.4, y + h, 0.16); M.save().move(x, y, z).color([0.6, 0.58, 0.54]).local(1); M.boxB('stone', -0.26, 0.26, -0.3, 0.22, -0.26, 0.26, { bevel: 0.03 }); M.restore(); }
  M.save().color(EFC_EL_TINT.beam).local(1); for (const z of [z0 + 0.2, z1 - 0.2]) { M.boxB('wood', x0 - 0.3, x1 + 0.3, y + h - 0.28, y + h, z - 0.12, z + 0.12); for (const x of [x0 + 0.2, -17.4, -12.6, x1 - 0.2]) for (const s of [-1, 1]) { if (x + s < x0 || x + s > x1) continue; M.save().move(x + s * 0.45, y + h - 0.7, z).rotZ(s * -0.78); M.boxB('wood', -0.05, 0.05, -0.6, 0.6, -0.05, 0.05); M.restore(); } }
  for (const x of [x0 + 0.2, -17.4, -12.6, x1 - 0.2]) M.boxB('wood', x - 0.11, x + 0.11, y + h - 0.1, y + h + 0.14, z0, z1); M.restore();
  efcElRoof(x0, x1, z0, z1, y + h, { pitch: 0.42, ovE: 0.9, open: true });
  // west end closed with boards, half-wall towards the pond side (cover)
  wallOpen('boards', 'z', x0 + 0.12, 0.12, z0 + 0.4, z1 - 0.4, y - 0.05, 2.9, [{ a0: -44.6, a1: -42.8, b0: 0, b1: 2.3 }], { tint: [0.56, 0.46, 0.36], m: 'wood', frameTint: EFC_EL_TINT.beam });
  wallOpen('boards', 'x', z0 + 0.12, 0.12, -17.2, -8.4, y - 0.05, 1.15, [], { tint: [0.52, 0.43, 0.34], m: 'wood', frames: false });
  // the saw: rails, carriage with a log half cut, circular blade under its hood, flywheel and engine
  const sz = -43.7; M.save().local(1).color([0.4, 0.33, 0.26]);
  for (const s of [-0.42, 0.42]) { M.boxB('wood', -20.4, -10, y, y + 0.34, sz + s - 0.07, sz + s + 0.07); M.color([0.42, 0.36, 0.32]); M.boxB('rust', -20.4, -10, y + 0.34, y + 0.38, sz + s - 0.025, sz + s + 0.025); M.color([0.4, 0.33, 0.26]); }
  M.color([0.5, 0.42, 0.34]); M.boxB('wood', -19.6, -15.2, y + 0.42, y + 0.56, sz - 0.5, sz + 0.5); for (const x of [-19.2, -17.4, -15.6]) { M.color([0.36, 0.35, 0.33]); M.boxB('steel', x - 0.05, x + 0.05, y + 0.56, y + 1.15, sz + 0.36, sz + 0.44); }
  M.color([0.85, 0.8, 0.72]); M.save().move(-19.8, y + 0.86, sz + 0.02).rotZ(-Math.PI / 2); M.cyl('bark', 0.3, 5.2, 10, { caps: '' }); M.restore(); for (const [x, s] of [[-19.8, 1], [-14.6, -1]]) { M.save().move(x, y + 0.86, sz + 0.02).rotZ((s * Math.PI) / 2); M.color([0.95, 0.85, 0.68]); M.cyl('logend', 0.3, 0.004, 10, { caps: 't', side: false }); M.restore(); }
  M.col(-20.4, -10, y, y + 0.5, sz - 0.5, sz + 0.5, 'wood'); M.col(-19.8, -14.6, y + 0.5, y + 1.15, sz - 0.3, sz + 0.4, 'wood');
  M.color([0.62, 0.63, 0.64]); M.save().move(-13.7, y + 0.75, sz - 0.42).rotX(Math.PI / 2); M.cyl('steel', 0.62, 0.012, 28); M.restore(); M.color(EFC_EL_TINT.occ); M.boxB('paint', -14.4, -13.0, y, y + 0.62, sz - 0.78, sz - 0.5); M.boxB('paint', -13.4, -13.0, y + 0.6, y + 1.5, sz - 0.52, sz - 0.34);
  M.boxB('paint', -14.6, -13, y, y + 0.95, -46.6, -45.7, { bevel: 0.05 }); M.col(-14.6, -13, y, y + 1.0, -46.6, -45.7, 'metal'); M.color([0.2, 0.2, 0.2]); M.boxB('rubber', -13.95, -13.85, y + 0.55, y + 0.62, -45.7, sz - 0.6); M.save().move(-13.9, y + 0.58, -45.6).rotX(Math.PI / 2); M.cyl('steel', 0.3, 0.1, 16); M.restore(); M.restore();
  for (const [x, z, w, d, k] of [[-13.3, -42.2, 2.2, 1.6, 0.5], [-10.2, -45.6, 1.8, 1.4, 0.38], [-24.6, -41, 2.6, 1.9, 0.7]]) DECOR.place(PF.snowMound(w, d, k, 2, 'mulch'), x, smY(x, z, 0.5), z, x, { tint: [2.3, 1.75, 1.15] }); // sawdust
  for (const [x, z, L, W, H, a] of [[-10, -41.2, 3.4, 1.1, 1.17, Math.PI / 2], [-26, -45, 4, 1.2, 1.35, 0.05], [-18.5, -49.6, 4, 1.2, 0.99, Math.PI / 2]]) smPlace(PF.plankStack(L, W, H), x, z, a);
  efcElLogPile(-20.5, -35.4, 5.4, 4, 0.25, 3, 'x'); efcElLogPile(-3.4, -35.6, 5.2, 4, 0.24, 5, 'x'); efcElLogPile(-26.2, -38.6, 5, 3, 0.26, 8, 'z');
  // the office: stove, desk, shelves, a bed for the sawyer
  const o = [-5.4, 0.2, -47, -41.6], f = y + 0.02; efcElFloor(o[0] + 0.1, o[1] - 0.1, o[2] + 0.1, o[3] - 0.1, f);
  efcElWalls({ x0: o[0], x1: o[1], z0: o[2], z1: o[3], log: true, y: f - 0.05, h: 2.6, seed: 6, w: [[-45.2, -43.4]], n: [[-3.4, -2.0, 0.95, 1.95]], e: [[-45, -43.8, 0.95, 1.95]], s: [[-3.6, -2.4, 0.95, 1.95]] });
  efcElRoof(o[0], o[1], o[2], o[3], f + 2.55, { alongX: false }); efcElLeaf('z', o[0], -1, -45.3, -1, f, 0.95);
  efcElDesk(-2.7, f, -42.3, Math.PI, 'map', 1.5); efcElStove(-0.65, f, -42.6, -Math.PI / 2, 2.6); efcElBed(-0.6, f, -45.7, 0, [0.28, 0.32, 0.36]); efcElShelf(-4.6, f, -46.55, 0, 1.2, 31); efcElPegs(-5.06, f, -42.5, Math.PI / 2, 2, 5); efcElLamp(-2.7, f, -44.3, 2.5);
  M.dyn('barrel', -6.3, y, -41.4, 0, { tint: [0.4, 0.38, 0.32] }); M.dyn('efcElChair', -2.7, f, -43.3, 0);
  smPlace(PF.car('offroad', { dust: true }), 1.6, -36.8, 1.2, { tint: [0.42, 0.24, 0.18] });
}
function efcElPond() {
  const P = EFC_EL_POND, M = DECOR, R = EFC_EL.R, poly = []; for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU, k = 1.06 * (1 + 0.1 * Math.sin(3 * a + 1) + 0.07 * Math.sin(5 * a + 2)); poly.push([P.x + Math.cos(a) * P.rx * k, P.z + Math.sin(a) * P.rz * k]); }
  pondAdd({ shape: 'poly', poly, y: P.y, wade: P.bed, slope: 0.35, vis: 1.6, calm: 0.35, depth: 0.8, alpha: 0.95, foam: 0, deep: [0.008, 0.02, 0.014], shallow: [0.03, 0.045, 0.026], scatter: [0.012, 0.03, 0.018], tone: 0.7, cell: 0.7, probeAt: [P.x, 1.2, P.z] });
  // jetty of planks, reeds on the north bank, stones, floating logs waiting for the saw
  const jz = -39.2, y = 0.05; box('boards', -38.4, -33.4, y - 0.1, y, jz - 0.8, jz + 0.8, { tint: [0.56, 0.48, 0.39], ao: false, m: 'wood' }); for (const x of [-38.2, -36.6]) for (const s of [-0.7, 0.7]) efcElPost(x, jz + s, -1.8, y + 0.35, 0.08); reliefFlat(-32.8, jz, 1.2, 1.2, 0, { margin: 0.2, y: 0, fade: 2.5 });
  for (const [x, z, a, L] of [[-42, -42.2, 0.5, 4.6], [-41.2, -40.8, 0.72, 5], [-44.5, -33.6, -0.2, 4.4]]) { M.save().move(x, P.y - 0.04, z).rotY(a).rotZ(-Math.PI / 2).color([0.5, 0.44, 0.38]).local(1); M.cyl('bark', 0.24, L, 9); M.restore(); }
  for (let i = 0; i < 40; i++) { const a = R.range(0.3, 3.5), k = R.range(1.02, 1.16), x = P.x + Math.cos(a) * P.rx * k * (1 + 0.1 * Math.sin(3 * a + 1)), z = P.z + Math.sin(a) * P.rz * k * (1 + 0.1 * Math.sin(3 * a + 1)); M.place(PF.clump('reed', 'leafB', 0.9, 1.5, 2, 1 + (i % 4)), x, gy0(x, z) - 0.1, z, R() * TAU, { s: R.range(0.8, 1.15), tint: [0.72, 0.7, 0.5] }); }
  for (let i = 0; i < 16; i++) { const a = R() * TAU, k = R.range(1.05, 1.3), x = P.x + Math.cos(a) * P.rx * k, z = P.z + Math.sin(a) * P.rz * k; if (x > -36 && Math.abs(z - jz) < 2) continue; const s = R.range(0.25, 0.6); efcElRock(x, z, [s * 1.3, s * 0.8, s], i, { col: s > 0.45 }); }
  // dry stream bed down from the north-west: rounded stones
  for (let i = 0; i < 70; i++) { const z = R.range(-28, 34), x = -60 + (z + 38) * 0.12 + R.range(-2.4, 2.4), s = R.range(0.14, 0.42); efcElRock(x, z, [s * 1.3, s * 0.8, s], i, { col: false, sink: 0.35 }); }
}

/* ---------- The hunter's cabin, the shepherd's hut, the forester's house ---------- */
function efcElCabin() {
  const x0 = -49.6, x1 = -42.4, z0 = 34.4, z1 = 40, y = efcElPad(x0, x1, 32.2, z1, 1), M = DECOR; efcElFloor(x0 + 0.1, x1 - 0.1, 32.3, z1 - 0.1, y);
  efcElWalls({ x0, x1, z0, z1, log: true, logTint: EFC_EL_TINT.logOld, shutter: [0.5, 0.2, 0.14], y: y - 0.05, h: 2.6, seed: 8, s: [[-46, -44.2], [-48.6, -47.3, 0.95, 1.95]], n: [[-48, -46.2]], e: [[36.6, 37.9, 0.95, 1.95]], w: [[38.2, 39.2, 0.95, 1.95]] });
  efcElRoof(x0, x1, z0, z1, y + 2.55, { alongX: true, ovE: 0.5, tint: [0.36, 0.34, 0.3] }); efcElLean(x0 - 0.3, x1 + 0.3, 32, 34.35, y + 2.42, y + 2.0, 's');
  for (const x of [x0 + 0.1, -46.9, -43.9, x1 - 0.1]) efcElPost(x, 32.35, y - 0.3, y + 2.05, 0.09); efcElRail('x', 32.35, x0 + 0.1, -46.9, y); efcElRail('x', 32.35, -43.9, x1 - 0.1, y);
  efcElChimney(x0 - 0.42, 36.4, y, y + 5, 0.8, 1); efcElLeaf('x', z0, -1, -44.1, 1, y, 0.95); efcElLeaf('x', z1, 1, -46.1, 1, y, 0.95);
  // hearth inside against the chimney
  M.save().local(1).color([0.68, 0.64, 0.58]); M.boxB('drystone', x0 + 0.3, x0 + 0.8, y, y + 1.3, 35.7, 35.95); M.boxB('drystone', x0 + 0.3, x0 + 0.8, y, y + 1.3, 36.95, 37.2); M.boxB('stone', x0 + 0.3, x0 + 0.9, y + 1.3, y + 1.45, 35.6, 37.3, { bevel: 0.02 }); M.color([0.07, 0.06, 0.06]); M.boxB('charred', x0 + 0.3, x0 + 0.34, y, y + 1.3, 35.9, 37); M.boxB('charred', x0 + 0.4, x0 + 0.75, y, y + 0.14, 36.1, 36.8, { bevel: 0.03 }); M.col(x0 + 0.3, x0 + 0.85, y, y + 1.4, 35.7, 37.2, 'concrete'); M.lamp(x0 + 1.1, y + 0.5, 36.45, [1, 0.45, 0.16], 0.9, 4); M.restore();
  efcElBed(-43.3, y, 38.6, 0, [0.44, 0.2, 0.14]); efcElShelf(-45.2, y, 39.5, Math.PI, 1.4, 41); efcElAntlers(-43.9, y + 1.9, 34.72, 0); efcElAntlers(x0 + 0.32, y + 2.0, 36.45, Math.PI / 2); efcElPegs(-42.74, y, 35.4, -Math.PI / 2, 2, 8);
  M.dyn('table', -46.6, y, 36.7, 0); M.dyn('efcElChair', -47.4, y, 37.6, 2.6); M.dyn('efcElChair', -45.7, y, 36.2, -1.2); M.dyn('bottle', -46.4, y + 0.78, 36.7, 0, { tint: [0.25, 0.4, 0.22] }); M.place(PF.rugFloor(), -46, y + 0.004, 36.8, 0.05, { tint: [0.62, 0.5, 0.42] }); efcElLamp(-46, y, 37, 2.5, 1.2);
  efcElBench(-48.4, y, 34.0, 0, 1.8); M.place(PF.woodpile(3, 1.3, 0.5), -41.9, y - 0.05, 37.4, Math.PI / 2); efcElStumpAt(-40, 33.6, 2); efcElFence([[-52.5, 30], [-53.5, 36], [-52.5, 43], [-46, 44]]);
  M.dyn('barrel', -42, y, 33.6, 0, { tint: [0.42, 0.36, 0.3] });
}
function efcElShepherd() {
  const x0 = 49, x1 = 55.4, z0 = 2.6, z1 = 7.4, y = efcElPad(46, 57, -4, 7.4, 0.8), M = DECOR; efcElFloor(x0 + 0.1, x1 - 0.1, z0 + 0.1, z1 - 0.1, y, 'stone', [0.6, 0.57, 0.52]);
  efcElWalls({ x0, x1, z0, z1, mat: 'drystone', t: 0.5, tint: [0.74, 0.71, 0.64], y: y - 0.05, h: 2.35, seed: 10, shutter: [0.3, 0.36, 0.42], s: [[51.2, 53]], w: [[4.4, 5.4, 0.95, 1.85]], e: [[4.2, 5.2, 0.95, 1.85]], n: [[50.4, 52.2]] });
  efcElRoof(x0, x1, z0, z1, y + 2.3, { mat: 'slate', tint: [0.6, 0.58, 0.55], pitch: 0.48, ovE: 0.4, ovG: 0.3, gable: 'drystone', wood: [0.74, 0.71, 0.64] }); efcElLeaf('x', z0, -1, 53.1, 1, y, 0.95);
  efcElBed(54.2, y, 6, Math.PI, [0.62, 0.58, 0.48]); efcElStove(50, y, 6.4, Math.PI / 2, 2.4); efcElBench(50, y, 3.6, Math.PI / 2, 1.2); M.dyn('table', 52.4, y, 5.6, Math.PI / 2); for (const [x, z] of [[54.4, 3.6], [53.9, 3.5]]) M.dyn('jar', x, y, z, x, { s: 0.7 }); efcElLamp(52.2, y, 5, 2.2, 0.3);
  // the pen: dry-stone walls with a gap, hay, a trough
  const W = (a, b, c, d) => box('drystone', a, b, y - 0.5, y + 1.02, c, d, { tint: [0.74, 0.71, 0.64], m: 'concrete' }); W(45.8, 46.4, -4.4, -2.2); W(45.8, 46.4, 0.2, 5.2); W(45.8, 57.6, -4.9, -4.4); W(57, 57.6, -4.4, 7.4); W(55.4, 57, 6.9, 7.4);
  M.color([1, 1, 1]); for (let x = 46; x < 57.4; x += 0.55) M.place(PF.stone(1 + (Math.round(x * 7) % 5)), x, y + 1.0, -4.65, x * 3, { nocol: true, s: 1.4 });
  for (const [x, z, h, a] of [[56, 0.6, 0, 0.1], [56, 1.2, 0, 0.05], [56, 0.9, 0.45, 0.12], [55, -3.6, 0, 1.4]]) M.dyn('hayBale', x, y + h, z, a); M.save().move(48.2, y, -3.6).local(1).color([0.6, 0.58, 0.54]); M.boxB('stone', -0.9, 0.9, 0, 0.45, -0.3, 0.3, { bevel: 0.04 }); M.color([0.08, 0.1, 0.08]); M.boxB('dark', -0.78, 0.78, 0.45, 0.455, -0.19, 0.19); M.col(-0.9, 0.9, 0, 0.46, -0.3, 0.3, 'concrete'); M.restore();
}
function efcElForester() {
  const x0 = 29.2, x1 = 38.8, z0 = -24, z1 = -16.6, y = efcElPad(x0, x1, z0 - 1.6, z1, 1), M = DECOR; efcElFloor(x0 + 0.1, x1 - 0.1, z0 + 0.1, z1 - 0.1, y);
  efcElWalls({ x0, x1, z0, z1, mat: 'stone', t: 0.4, tint: [0.76, 0.72, 0.65], y: y - 0.05, h: 2.75, seed: 12, shutter: [0.26, 0.36, 0.3], s: [[33, 34.8], [30.3, 31.7, 0.95, 2.05], [36.4, 37.8, 0.95, 2.05]], n: [[30.6, 32.4], [36.2, 37.6, 0.95, 2.05]], w: [[-21.4, -20, 0.95, 2.05]], e: [[-19, -17.8, 0.95, 2.05]] });
  wallOpen('plaster', 'z', 35.4, 0.14, z0 + 0.4, z1 - 0.4, y, 2.6, [{ a0: -21.6, a1: -19.8, b0: 0, b1: 2.15 }], { tint: [0.84, 0.8, 0.72], frameTint: EFC_EL_TINT.beam });
  box('boards', x0 + 0.4, x1 - 0.4, y + 2.6, y + 2.68, z0 + 0.4, z1 - 0.4, { tint: [0.6, 0.48, 0.37], ao: false, m: 'wood' }); M.save().color(EFC_EL_TINT.beam).local(1); for (let x = x0 + 1.2; x < x1 - 0.5; x += 1.3) M.boxB('wood', x - 0.07, x + 0.07, y + 2.44, y + 2.6, z0 + 0.4, z1 - 0.4); M.restore();
  efcElRoof(x0, x1, z0, z1, y + 2.7, { mat: 'slate', tint: [0.62, 0.58, 0.55], pitch: 0.56, ovE: 0.55, ovG: 0.35, wood: [0.5, 0.4, 0.31] }); efcElChimney(x1 + 0.42, -21.4, y, y + 6, 0.8, 1); efcElLeaf('x', z0, -1, 32.9, -1, y, 0.95); efcElLeaf('x', z1, 1, 32.5, 1, y, 0.95);
  // kitchen and living room; bedroom behind the partition
  efcElStove(34.6, y, -17.3, Math.PI, 2.6); efcElShelf(29.85, y, -18.4, Math.PI / 2, 1.8, 51); efcElDesk(30.0, y, -22.2, Math.PI / 2, 'map', 1.5); M.dyn('table', 32.4, y, -20.4, 0.05); for (const [x, z, a] of [[31.5, -20.9, 1.1], [33.3, -20, -1.6], [32.5, -19.4, 3]]) M.dyn('efcElChair', x, y, z, a);
  M.dyn('jar', 34.9, y, -23, 0, { s: 0.8 }); M.dyn('bottle', 32.3, y + 0.78, -20.3, 0, { tint: [0.25, 0.4, 0.22] }); efcElPegs(33.2, y, -16.99, Math.PI, 2, 14); efcElLamp(32.2, y, -20.4, 2.5); efcElAntlers(29.62, y + 2, -22.8, Math.PI / 2);
  efcElBed(37.9, y, -22.5, 0, [0.3, 0.36, 0.42]); efcElBed(36.2, y, -22.5, 0, [0.42, 0.3, 0.24]); efcElShelf(38.1, y, -16.98 - 0.25, Math.PI, 1.1, 53); M.place(PF.rugFloor(), 37, y + 0.004, -19.6, 0, { tint: [0.62, 0.5, 0.42] }); efcElLamp(37.2, y, -20, 2.5);
  // garden: fence, woodpile, wheelbarrow, chopping block
  M.place(PF.woodpile(3, 1.3, 0.5), 36.8, y - 0.05, -24.4, Math.PI); efcElFence([[27, -26.6], [31.6, -27.4]]); efcElFence([[36, -27.4], [41.6, -26.4], [42.2, -20], [41.4, -15]]); efcElFence([[27, -26.6], [26.2, -20], [26.8, -14.8]]); M.place(PF.wheelbarrow(), 40, smY(40, -18.4, 0.4), -18.4, 0.6); efcElStumpAt(39.6, -24.8, 3); M.dyn('barrel', 28.7, y - 0.05, -17.2, 0, { tint: [0.36, 0.4, 0.42] });
}

/* ---------- The knoll, the roadblock, the wayside ---------- */
function efcElKnoll() {
  const M = DECOR, R = EFC_EL.R, y = reliefFlat(49, 53, 4.4, 4.4, 0, { margin: 0.6 });
  smShack(50.6, y - 0.02, 55, Math.PI, 3.4, 2.8, 2.4, R, { door: -0.6, back: false }); smSandbags(47.2, 49.4, 3.6, 'x', 4, R); smSandbags(44.8, 52, 3, 'z', 4, R); smSandbags(51.4, 49.4, 2.4, 'x', 3, R);
  smTarp(46.8, y, 54.8, 0, 3, 2.8, 2.3, 1.9, [0.4, 0.42, 0.32]); M.dyn('crate', 46.4, y, 55.4, 0.2, { a: [0.9] }); M.dyn('crate', 47.4, y, 55.6, 0.5, { a: [0.7] }); M.dyn('jerrycan', 48.4, y, 53.6, 0.3, { tint: [0.34, 0.37, 0.27] }); M.place(PF.antenna(), 53.2, y, 52.4, 0); WORLD.col({ x0: 53.1, x1: 53.3, y0: y, y1: y + 3, z0: 52.3, z1: 52.5 }, 'metal');
  efcElDesk(50.6, y + 0.02, 56, Math.PI, 'radio', 1.5); DECOR.lamp(50.6, y + 1.8, 55, [1, 0.72, 0.42], 0.9, 4);
}
function efcElRoadblock() {
  const M = DECOR, R = EFC_EL.R;
  smPlace(PF.truck('army', { wreck: true }), 33.4, -45.6, 1.95, {}); smPlace(PF.car('offroad', { dust: true }), 47.6, -43.6, 0.4, { tint: [0.33, 0.35, 0.28] });
  efcElTrunk(41, -48.4, 0.5, 7, 0.34, 2); efcElTrunk(38.6, -41, 2.1, 6, 0.3, 3);
  smSandbags(44.4, -51.2, 3, 'x', 4, R); smSandbags(45, -41.6, 3, 'x', 4, R); smSandbags(37, -48.6, 2.4, 'z', 3, R);
  const y = smFlat(48.8, -38.6, 1.6, 1.5); smShack(48.8, y, -38.6, Math.PI, 2.8, 2.6, 2.4, R, { door: -0.6 }); efcElBanner(47.9, y + 2.2, -40.02, Math.PI, 0.5, 1.2);
  for (const [x, z, k] of [[46.4, -39.4, 0.9], [51, -40.6, 0.8]]) M.dyn('crate', x, smY(x, z, 0.4), z, x, { a: [k] }); M.dyn('barrel', 43.2, smY(43.2, -40.4, 0.3), -40.4, 0, { tint: [0.5, 0.14, 0.1] }); M.dyn('barrel', 43.9, smY(43.9, -40.1, 0.3), -40.1, 0, { tint: [0.3, 0.34, 0.26] }); M.place(PF.smFire(), 44.4, smY(44.4, -37.2, 0.4), -37.2, 0);
}
/* Shrine at the hairpin, an abandoned pickup at the valley exit, a cairn on the ridge, a cart bridge over the dry stream */
function efcElWayside() {
  const M = DECOR; { const x = -41.4, z = -2.6, y = smFlat(x, z, 0.7, 0.7); M.save().move(x, y, z).rotY(Math.PI / 2 - 0.4).local(1); M.color([0.82, 0.79, 0.72]); M.boxB('stone', -0.42, 0.42, -0.3, 0.3, -0.36, 0.36, { bevel: 0.03 }); M.boxB('plaster', -0.28, 0.28, 0.3, 1.25, -0.24, 0.24); M.boxB('plaster', -0.36, 0.36, 1.25, 1.32, -0.32, 0.32); for (const s of [-1, 1]) M.boxB('plaster', s * 0.33 - 0.04, s * 0.33 + 0.04, 1.32, 1.8, -0.3, 0.28); M.boxB('plaster', -0.36, 0.36, 1.32, 1.8, -0.3, -0.24); M.color([0.5, 0.3, 0.24]); for (const s of [-1, 1]) { M.save().move(s * 0.2, 1.93, 0).rotZ(-s * 0.55); M.boxB('slate', -0.28, 0.28, -0.025, 0.025, -0.38, 0.38); M.restore(); } M.color([0.3, 0.24, 0.16]); M.boxB('wood', -0.02, 0.02, 2.05, 2.45, -0.02, 0.02); M.boxB('wood', -0.12, 0.12, 2.26, 2.3, -0.02, 0.02); M.color([0.75, 0.2, 0.14]); M.save().move(0.1, 1.32, 0.02); M.cyl('plastic', 0.04, 0.09, 8); M.restore(); M.color([0.6, 0.5, 0.3]); M.boxB('wood', -0.12, 0.08, 1.34, 1.62, -0.22, -0.2); M.lamp(0, 1.5, 0.3, [1, 0.5, 0.2], 0.35, 1.6); M.col(-0.42, 0.42, 0, 1.9, -0.36, 0.36, 'concrete'); M.restore(); EFC_EL.keep.push([x, z, 1.6]); }
  smPlace(PF.car('offroad', { dust: true, rack: true }), 72.6, -59.4, 1.2, { tint: [0.24, 0.34, 0.42] }); // the rebels' pickup, by the valley exit
  for (const [x, z, s] of [[24.4, 74.6, 1], [-75.4, 9.2, 0.8]]) { const y = smY(x, z, 0.6); M.save().move(x, y, z).scl(s); for (let i = 0, h = 0; i < 6; i++) { const q = 0.62 - i * 0.09; M.save().move(0, h, 0).rotY(i * 1.3); M.put(PF.boulder(1 + i, q, q * 0.42, q * 0.85)); M.restore(); h += q * 0.5; } M.col(-0.4, 0.4, 0, 1.3, -0.4, 0.4, 'concrete'); M.restore(); EFC_EL.keep.push([x, z, 1.4]); }
  // plank footbridge on the west path
  { const x = -55, z = 4, yb = Math.max(gy0(-58.5, z), gy0(-51.5, z)) + 0.12; box('boards', -58.6, -51.4, yb - 0.12, yb, z - 0.9, z + 0.9, { tint: [0.55, 0.47, 0.38], ao: false, m: 'wood' }); efcElRail('x', z - 0.86, -58.4, -51.6, yb); efcElRail('x', z + 0.86, -58.4, -51.6, yb); void x; }
}

/* ---------- Rocks and forest ---------- */
function efcElRockwork() {
  const R = EFC_EL.R; let s = 1;
  // the band behind the outpost: big blocks shoulder to shoulder on the step
  for (let x = -27; x < 32; x += R.range(2.6, 3.6)) { if (efcElBandK(x) < 0.55) continue; const z = efcElBandZ(x) + R.range(-0.5, 0.5); efcElRock(x, z, [R.range(1.9, 2.8), R.range(1.5, 2.4), R.range(1.4, 2)], s++, { rot: R.range(-0.4, 0.4), sink: 0.3 }); if (R() < 0.6) efcElRock(x + R.range(-1.4, 1.4), z - R.range(2, 3.4), [R.range(0.6, 1.1), R.range(0.5, 0.8), R.range(0.5, 0.9)], s++); }
  // outcrops in the forest (cover between the places)
  for (const [x, z, k, n] of [[-28, -4, 1.3, 4], [-8, -8, 1.1, 3], [12, -14, 1.4, 4], [22, -4, 1.0, 3], [44, 16, 1.2, 4], [60, 24, 1.5, 4], [62, -18, 1.4, 4], [18, -52, 1.3, 4], [2, -60, 1.5, 4], [-30, -56, 1.4, 4], [-58, -60, 1.6, 4], [-66, -20, 1.4, 4], [-70, 26, 1.4, 3], [-30, 30, 1.1, 3], [-20, 66, 1.5, 4], [-56, 58, 1.6, 4], [6, 66, 1.2, 3], [40, 68, 1.6, 4], [66, 58, 1.7, 4], [62, 40, 1.2, 3], [58, -66, 1.4, 4], [28, -66, 1.5, 4], [-10, -72, 1.4, 4], [-44, 14, 0.9, 3], [70, 4, 1.3, 3], [-26, 48, 1.0, 3], [26, -34, 0.9, 3], [56, -36, 1.3, 4]]) { efcElRocks(x, z, k, n, s); s += n; }
  // a screen of boulders in front of each way in, across every line to a guard post: a raid starts unseen, with both flanks open
  for (const I of MAP_DEFS.elatos.efc.inserts) {
    const c = Math.atan2(13 - I.x, 20 - I.z), B = MAP_DEFS.elatos.efc.guards.map((g) => { const q = Math.atan2(g.x - I.x, g.z - I.z) - c; return Math.atan2(Math.sin(q), Math.cos(q)); }), a0 = Math.min(...B) - 0.34, a1 = Math.max(...B) + 0.34, n = Math.ceil((a1 - a0) / 0.4);
    for (let i = 0; i <= n; i++) {
      const a = c + lerp(a0, a1, i / n), d = 5.4 + (i % 2) * 0.9, px = I.x + Math.sin(a) * d, pz = I.z + Math.cos(a) * d;
      efcElRock(px, pz, [R.range(2.5, 3.3), R.range(2.6, 3.3), R.range(1.7, 2.3)], s++, { rot: a + R.range(-0.25, 0.25), sink: 0.12 });
      const b = a + R.range(-0.3, 0.3), k = R.range(0.35, 0.75); efcElRock(I.x + Math.sin(b) * (d - 2 - k * 0.4), I.z + Math.cos(b) * (d - 2 - k * 0.4), [k * 1.4, k * 0.8, k], s++);
      if (R() < 0.6) { const e = R.range(0.8, 1.5); efcElRock(I.x + Math.sin(b) * (d + 3), I.z + Math.cos(b) * (d + 3), [e * 1.4, e * 0.9, e], s++); }
    }
  }
  // along the edge of the play area
  for (let a = 0; a < TAU; a += R.range(0.1, 0.17)) { const c = Math.cos(a), q = Math.sin(a), m = 80.5 / Math.max(Math.abs(c), Math.abs(q)), x = c * m, z = q * m; if (Math.abs(x) > 78 && (Math.abs(z + 58) < 7 || Math.abs(z - 6) < 5)) continue; const k = R.range(1.2, 2.6); efcElRock(x, z, [k * 1.2, k, k], s++, { sink: 0.3 }); }
  for (const [x, z, a, L] of [[-24, -14, 0.4, 7], [2, -20, 1.9, 6], [20, -26, 0.9, 7], [50, -62, 2.4, 6], [-52, -14, 2.2, 7], [-34, 24, 0.2, 6], [40, 24, 1.2, 6], [-8, 52, 2.8, 7], [30, 56, 0.6, 6], [-62, 42, 1.0, 7], [66, -40, 0.3, 7], [-14, -64, 0.7, 7], [44, -64, 2.0, 6], [-40, -58, 2.7, 6], [60, 12, 0.5, 6]]) efcElTrunk(x, z, a, L, R.range(0.28, 0.38), 1 + (s++ % 4));
  for (const [x, z] of [[-28, -30], [-24, -31], [-30, -34], [-2, -30], [2, -46], [4, -42], [-6, -51], [-14, -53], [-22, -53], [22, 5], [14, 4], [-4, 4], [-18, 12], [38, 14], [-18, 27], [-20, 34], [36, 33], [8, -36], [-34, 34], [-38, 28]]) efcElStumpAt(x, z);
}
/* May a tree of clear radius r stand at (x, z)? Not on a way, a shelf, a rock or in the water */
function efcElFree(x, z, r) {
  if (efcElPondQ(x, z) < 1.25) return false;
  for (let i = 0; i < EFC_EL_WAYS.length; i++) if (efcElWay(EFC_EL_WAYS[i], x, z)[0] < EFC_EL_WAYS[i][0] + r + (i < 2 ? 1 : 0.2)) return false;
  for (const S of EFC_EL_SHELF) if (Math.abs(x - S[0]) < S[2] + r && Math.abs(z - S[1]) < S[3] + r) return false;
  for (const k of EFC_EL.keep) if (hyp(x - k[0], z - k[1]) < k[2] + r * 0.6) return false;
  const D = MAP_DEFS.elatos.efc; if (D) for (const p of [...D.inserts, ...D.extracts]) if (hyp(x - p.x, z - p.z) < 3.4) return false;
  return true;
}
function efcElForest() {
  const E = EFC_EL, R = E.R, M = DECOR, T = E.trees;
  for (let i = 0; i < 9000 && T.length < 420; i++) {
    const x = R.range(-79, 79), z = R.range(-79, 79), n = efcElN(x, z, 17, 2, 0.45), gap = lerp(8.5, 3.3, smoothstep(0.36, 0.6, n));
    if (!efcElFree(x, z, 1.5) || T.some((t) => hyp(t[0] - x, t[1] - z) < gap)) continue;
    T.push([x, z]);
    const open = !MAP_DEFS.elatos.efc.inserts.some((p) => hyp(x - p.x, z - p.z) < 5.4); // no crown over a start: the raid opened inside one
    const y = smY(x, z, 0.3) - 0.05, wet = efcElPondQ(x, z) < 2.6 || Math.abs(x + 60 - (z + 38) * 0.12) < 6, leaf = R() < (wet ? 0.55 : n < 0.45 ? 0.3 : 0.07);
    if (leaf) { const k = R.pick(['oak', 'linden', 'oak', 'linden', 'oak', 'maple']), h = R.pick([7, 8.5, 10]); const tree = PF.tree(k, h, h * 0.36, 1 + Math.floor(R() * 2), { shape: R() < 0.4 ? 'tall' : 'round' }), rot = R() * TAU, size = R.range(0.9, 1.1); if (open) M.place(tree, x, y, z, rot, { s: size }); continue; }
    const u = R(), h = u < 0.16 ? 4.5 : u < 0.36 ? 8 : u < 0.7 ? 12 : 15, base = h > 10 ? (h > 13 ? 3.4 : 2.5) : 0, k = R.range(0.78, 1.08);
    const sc = R.range(0.88, 1.12);
    const fir = PF.efcElFir(h, 1 + Math.floor(R() * 3), base), rot = R() * TAU; if (!open) continue;
    M.place(fir, x, y, z, rot, { s: sc, tint: [k, k, k * 0.95] });
    efcElCanopy(x, y, z, h * sc, (base || 1.1) * sc);
  }
}
/* What the firs hide. The engine's sight goes between the branches of a spruce, which is right for a lone tree on a square and wrong for a
   forest: Wardens would see through what the player cannot. On this map and on the forest road (94g) a crown stops the look like a smoke cloud does (smokeBlocks: guards,
   aim help, drones), both ways; shots still go through. Crowns sit in 6 m cells; under a tall tree the view stays open. */
const EFC_EL_CROWNS = new Map(), EFC_EL_CELL = 6;
function efcElCanopy(x, y, z, h, base) {
  const c = [x, y, z, h, base], r = 0.2 + 0.2 * h;
  for (let i = Math.floor((x - r) / EFC_EL_CELL); i <= Math.floor((x + r) / EFC_EL_CELL); i++) for (let j = Math.floor((z - r) / EFC_EL_CELL); j <= Math.floor((z + r) / EFC_EL_CELL); j++) {
    const k = i * 1000 + j; if (EFC_EL_CROWNS.has(k)) EFC_EL_CROWNS.get(k).push(c); else EFC_EL_CROWNS.set(k, [c]);
  }
}
function efcElCrownBlocks(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L2 = dx * dx + dz * dz, n = Math.ceil(Math.sqrt(L2) / 2.5); if (L2 < 1) return false;
  let last = null;
  for (let s = 0; s <= n; s++) {
    const k = Math.floor((a.x + (dx * s) / n) / EFC_EL_CELL) * 1000 + Math.floor((a.z + (dz * s) / n) / EFC_EL_CELL); if (k === last) continue; last = k;
    const list = EFC_EL_CROWNS.get(k); if (!list) continue;
    for (const [x, y, z, h, base] of list) {
      const u = ((x - a.x) * dx + (z - a.z) * dz) / L2; if (u <= 0 || u >= 1) continue;
      const up = a.y + dy * u - y; if (up < base - 0.35 || up > h) continue;
      const r = (0.3 + 0.3 * h * (1 - Math.max(0, up - base) / (h - base))) * 0.6, ex = a.x + dx * u - x, ez = a.z + dz * u - z;
      if (ex * ex + ez * ez < r * r) return true;
    }
  }
  return false;
}
{
  const f0 = smokeBlocks;
  smokeBlocks = function (a, b) { return f0(a, b) || ((MAPL.id === 'elatos' || MAPL.id === 'forest') && efcElCrownBlocks(a, b)); };
}
/* Ferns, junipers, mossy grass, saplings: no collision */
function efcElUndergrowth() {
  const R = EFC_EL.R, M = DECOR;
  const G = () => { const k = R.range(0.5, 0.72); return [k * R.range(0.95, 1.12), k, k * 0.66]; }; // the grass sprites are a garden green
  for (let i = 0; i < 3600; i++) {
    const x = R.range(-79, 79), z = R.range(-79, 79), n = efcElN(x, z, 15, 2, 0.6), dark = efcElN(x, z, 17, 2, 0.45); if (!efcElFree(x, z, 0.2)) continue;
    const y = smY(x, z, 0.25);
    if (dark > 0.5 && R() < 0.36) M.place(PF.fern(R() < 0.6 ? 'fernA' : 'fernB', R.pick([0.8, 1.0]), 1 + Math.floor(R() * 4), 8), x, y, z, R() * TAU, { s: R.range(0.8, 1.2) });
    else if (n > 0.47) M.place(PF.clump(R() < 0.6 ? 'grass' : R() < 0.7 ? 'grassT' : 'meadow', 'leafB', 0.8, 0.5, 3, 1 + Math.floor(R() * 4)), x, y, z, R() * TAU, { s: R.range(0.8, 1.35), tint: G() });
    else if (R() < 0.16) M.place(PF.snowBush(1.2), x, y - 0.1, z, R() * TAU, { s: R.range(0.7, 1.25) });
  }
  // along the ways, the walls and the pond: grass that hides the foot of things
  for (let i = 0; i < 520; i++) { const w = EFC_EL_WAYS[R() < 0.6 ? 0 : Math.floor(R() * EFC_EL_WAYS.length)], P = w[1], k = 1 + Math.floor(R() * (P.length - 1)), t = R(), a = P[k - 1], b = P[k], L = hyp(b[0] - a[0], b[1] - a[1]) || 1, s = (R() < 0.5 ? -1 : 1) * (w[0] + R.range(0.3, 1.8)), x = lerp(a[0], b[0], t) - ((b[1] - a[1]) / L) * s, z = lerp(a[1], b[1], t) + ((b[0] - a[0]) / L) * s; if (Math.abs(x) > 79 || Math.abs(z) > 79 || (Math.abs(x - 10) < 24 && Math.abs(z - 23) < 15)) continue; M.place(PF.clump(R() < 0.7 ? 'grass' : 'grassT', 'leafB', 0.8, 0.5, 3, 1 + Math.floor(R() * 4)), x, smY(x, z, 0.2), z, R() * TAU, { s: R.range(0.7, 1.2), tint: G() }); }
  for (const [x0, x1, z0, z1] of [[8, 20, 28, 36], [25, 31.6, 12.6, 24], [26, 32, 30, 35.6], [-9, 2, 30, 37.4], [-49.6, -42.4, 32, 40], [49, 55.4, 2.6, 7.4], [29.2, 38.8, -24, -16.6], [-5.4, 0.2, -47, -41.6]]) for (let i = 0; i < 16; i++) { const e = Math.floor(R() * 4), u = R(), o = R.range(0.25, 0.6), x = e === 0 ? x0 - o : e === 1 ? x1 + o : lerp(x0, x1, u), z = e === 2 ? z0 - o : e === 3 ? z1 + o : lerp(z0, z1, u); if (e === 2 && Math.abs(u - 0.5) < 0.2) continue; M.place(PF.clump(R() < 0.6 ? 'grass' : 'grassT', 'leafB', 0.8, 0.5, 3, 1 + Math.floor(R() * 4)), x, smY(x, z, 0.1) - 0.03, z, R() * TAU, { s: R.range(0.5, 0.95), tint: G() }); }
}
/* Past the play area: real firs on the first slopes, silhouettes up to the tree line */
function efcElBackdrop(open = (x, z) => x > 78 && Math.abs(z + 60) < 6) {
  const R = EFC_EL.R, M = DECOR, near = [];
  WORLD.force = 'far';
  for (let i = 0; i < 4000 && near.length < 110; i++) { const x = R.range(-104, 104), z = R.range(-100, 104), d = Math.max(Math.abs(x), Math.abs(z)); if (d < 83 || open(x, z) || near.some((t) => hyp(t[0] - x, t[1] - z) < 5)) continue; near.push([x, z]); const k = R.range(0.75, 1); M.save().move(x, gy0(x, z) - 0.4, z).rotY(R() * TAU).scl(R.range(0.9, 1.2)); M.put(PF.efcElFir(R() < 0.5 ? 12 : 15, 1 + Math.floor(R() * 3), 2.5 + (R() < 0.5 ? 0.9 : 0)), { cls: 1, nocol: true, tint: [k, k, k] }); M.restore(); }
  for (let i = 0; i < 2200; i++) { const a = R() * TAU, r = 100 + 420 * Math.pow(R(), 1.5), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) < 100 || open(x, z)) continue; const h = RELIEF.fn(x, z); if (h > 100 + R() * 40) continue; const k = R.range(0.6, 0.95) * lerp(1, 0.8, r / 500); M.color([k, k, k]); M.cls = 1; farTree(M, x, h, z, R.range(9, 16) * lerp(1, 1.5, r / 500), R() * TAU); }
  M.cls = 0; M.color([1, 1, 1]); WORLD.force = null;
}

/* ---------- Definition ---------- */
/* Early morning after rain: a low sun over the valley, mist lying in the hollows */
const EFC_EL_ATMO = Object.assign({}, ATMO_DEFAULT, {
  sun: [0.62, 0.5, -0.52], sunColor: 0xffe0b4, sunI: 2.5, vmSun: 0xffe0b4,
  fog: [0.66, 0.71, 0.73], fogD: 0.0058, fogH: [22, -4], fogSun: 0.5,
  hemi: [0xbccdd8, 0x565540, 1.0], vmHemi: [0xb9cbd8, 0x4c4a34],
  sky: Object.assign({}, ATMO_DEFAULT.sky, { zen: [0.3, 0.43, 0.6], mid: [0.52, 0.62, 0.7], hor: [0.84, 0.82, 0.76], gnd: [0.3, 0.33, 0.28] }),
  envGround: 0x3c4030, hdri: null, lit: true, lamps: 1.0, winLit: 0.15,
  bounce: [0.85, 0.85, 0.66], dust: [0.36, 0.33, 0.26], motes: [1.1, 1.05, 0.85],
  grade: { lo: [0.94, 1.0, 1.04], hi: [1.05, 1.0, 0.93], exp: 1.05, sat: 0.92, con: 1.07 }, rays: [1.0, 0.88, 0.66], raysThr: 1.9, raysCap: 4,
  interior: [2.7, 0.6, 0.6], bloom: [0.32, 0.5, 1.1], aoFloor: 0.46, impact: [0.3, 0.24, 0.17], wind: [340, 0.07],
});
MAP_DEFS.elatos = {
  type: 'open',
  bounds: { x0: -78, x1: 78, z0: -78, z1: 78 },
  near: { x: 82, z: 82 },
  relief: { fn: efcElH, pad: 33 },
  light: { d: 0.75 },
  textures: ['wood', 'timber', 'boards', 'crate', 'paintwood', 'stone', 'drystone', 'rock', 'slate', 'barkw', 'humus', 'lawn', 'dirt', 'plaster', 'concrete', 'canvas', 'burlap', 'cardboard', 'steel', 'rust', 'laine'],
  surfaces: EFC_EL_SURFACES,
  kit: () => efcElKit(),
  // the sun stands higher than any slope here is steep: the ground never shades itself, so it stays out of the four shadow passes
  after: () => { MAPL.root.traverse((o) => { if (/^map:ground/.test(o.name)) o.castShadow = false; }); },
  materials: (M) => efcElMaterials(M),
  sound: { pack: 'amb_givre', bed: 0.36, spots: [
    { id: 'a_gust', every: [9, 22], gain: 0.4, dist: [5, 14], y: [5, 11] },
    { id: 'a_crow', every: [18, 48], gain: 0.32, dist: [30, 90], y: [8, 20] },
    { id: 'a_creak', every: [12, 30], gain: 0.24, dist: [6, 20], y: [3, 9] },
  ] },
  art: { cam: [-11.6, 8.4, 12.6], look: [12, 5.6, 29], fov: 60 },
  landmarks: [[33.6, 13, 36.6, 'radio mast'], [-14, 5, -43, 'sawmill'], [49, 12, 53, 'knoll']],
  splat: { x0: -100, z0: -100, w: 200, d: 200, ppm: 2 },
  far: 800,
  build() { bendInit(MAP); efcElatosLevel(); },
  unload() { bendClear(); EFC_EL.trees = []; EFC_EL.keep = []; },
  lane: (x) => (x < -26 ? 'L' : x > 30 ? 'E' : 'M'),
  coverZ: 60,
  heli: [55, 55],
  cam: 80,
  surface: () => 'dirt',
  skyPhoto: { key: 'kloofendal_misty_morning', gain: 1.05 },
  atmo: EFC_EL_ATMO,
  zones: [
    ['Headquarters', 8, 20, 26, 36], ['Bunkhouse', 25, 31.6, 12.6, 24], ['Radio hut', 26, 34, 30, 37], ['Garage', -9, 2, 30, 38], ['Outpost', -13, 35, 8, 39],
    ['Sawmill', -28, 1, -50, -34], ['Mill pond', -58, -33, -46, -28], ["Hunter's cabin", -53, -40, 31, 44], ["Shepherd's hut", 45, 58, -5, 8], ["Forester's house", 26, 42, -28, -14],
    ['Lookout', 43, 56, 47, 59], ['Roadblock', 32, 52, -53, -36], ['Ridge', -78, 78, 48, 78], ['High woods', -78, 78, 8, 48], ['Low woods', -78, 78, -34, 8], ['Valley woods', -78, 78, -78, -34],
  ],
};
