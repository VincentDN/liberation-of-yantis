/* LoYa mission map "Kastri outpost" (id 'outpost'): an Occupier outpost on the island's dry uplands, for the 'outpost' operation.
   140 m square (x, z in -70..70). Middle, on a level shoulder at y 0: the walled compound (gabion walls, south gate, a breach in the north
   wall, a side door west and east) with the HQ hall (the elite post and the weapons), the barracks, the motor pool (trucks, a parked APC
   under its net), the comms corner and two watchtowers. The land falls away round it. East: the old hamlet the Occupier uses as billets, down
   to the dry riverbed. West: the olive grove and its pump house. North: terraces and the shepherd's cottage. Hidden inserts: shepherd's huts
   near the edge. Country and houses: 94d kit; halls and defences: Claudov's kit (94-efc-loya-mapkit.js). */
const EFC_OP = { gate: [-3, 3], wall: { x0: -26, x1: 26, z0: -22, z1: 22, t: 1.2 } };

const efcOpBed = (z) => 65.5 + Math.sin(z / 12) * 1.4;
function efcOpHeight(x, z) {
  const rect = (cx, cz, hx, hz) => hyp(Math.max(0, Math.abs(x - cx) - hx), Math.max(0, Math.abs(z - cz) - hz)), d = Math.min(rect(0, 0, 29, 25), rect(0, -32, 9, 10));
  const road = 1 - smoothstep(4, 10, Math.abs(x)) * 1, k = smoothstep(1, 16, d), n = efcLcNz(x, z, 23, 4) - 0.5;
  const fall = -5.2 * smoothstep(0, 46, d) * lerp(1, -0.7, smoothstep(-6, 34, z)); // the hill climbs behind the compound and falls away on the other sides
  return fall + n * 3.4 * k * (z < 0 ? 1 - 0.8 * road : 1) - (1 - smoothstep(1.5, 6, Math.abs(x - efcOpBed(z)))) * 1.6 + efcLcRim(x, z, z > 0 ? 44 : 22);
}
function efcOpLevel() {
  efcLcBegin(9401); CLV.R = EFC_LC.R;
  efcLcKeep(0, 0, 27, 23); efcLcKeep(0, -52, 4.5, 32); efcLcKeep(44, -2, 20, 3); efcLcKeep(46.5, 10, 2.6, 14);
  efcLcKeepRaid(EFC_OP_RAID);
  efcOpCompound();
  efcOpHq();
  efcOpBarracks();
  efcOpMotorPool();
  efcOpHamlet();
  efcOpGrove();
  efcOpCountry();
  EFC_OP_RAID.inserts = EFC_OP_INSERTS.map(([x, z, dx, dz]) => efcLcHut(x, z, dx, dz));
  efcOpPlants();
  efcLcFar(9405, { clear: (x, z) => z < 0 && Math.abs(x) < 9 });
  efcOpGround();
  efcLcSettle(EFC_OP_RAID, EFC_OP_POI);
  efcLmFlush();
}

/* ---------- The compound: gabion walls, gate, breach, towers, flag ---------- */
function efcOpCompound() {
  const W = EFC_OP.wall, t = W.t, g = EFC_OP.gate, M = DECOR;
  efcLmBarrier(W.x0, g[0], W.z0, W.z0 + t); efcLmBarrier(g[1], W.x1, W.z0, W.z0 + t); // south, gate in the middle
  efcLmBarrier(W.x0, -16, W.z1 - t, W.z1); efcLmBarrier(-12, W.x1, W.z1 - t, W.z1); // north, the breach at x -16..-12
  efcLmBarrier(W.x0, W.x0 + t, W.z0 + t, -2); efcLmBarrier(W.x0, W.x0 + t, 2, W.z1 - t); // west, side door at z -2..2
  efcLmBarrier(W.x1 - t, W.x1, W.z0 + t, -6); efcLmBarrier(W.x1 - t, W.x1, -2, W.z1 - t); // east, door at z -6..-2 to the hamlet track
  // the breach: a collapsed basket, knee high, and spilled sandbags
  box('burlap', -16, -12, 0, 0.6, W.z1 - t, W.z1, { tint: EFC_LM_TINT.hesco, m: 'dirt' });
  // gate: sandbag nests both sides outside, a barrier arm, the jersey chicane down the road
  sandbagWall(-6, W.z0 - 2.5, 3, 0, { deep: 2 }); sandbagWall(6, W.z0 - 2.5, 3, 0, { deep: 2 });
  box('concrete', 3.2, 3.8, 0, 1.0, W.z0 - 0.6, W.z0, { tint: EFC_LM_TINT.conc });
  M.save().move(3.5, 0.98, W.z0 - 0.3).rotZ(-1.22).local(1); for (let i = 0; i < 6; i++) { M.color(i % 2 ? [0.8, 0.78, 0.72] : [0.85, 0.18, 0.14]); M.boxB('paint', -1.1 * i - 1.1, -1.1 * i, -0.06, 0.06, -0.1, 0.1); } M.color([0.3, 0.31, 0.29]); M.boxB('steel', 0, 0.6, -0.2, 0.2, -0.14, 0.14); M.restore(); // the arm, raised: everybody walks in here
  for (const [x, z] of [[-2.5, -31], [2.5, -36]]) { M.place(PF.jersey(4), x, 0, z, Math.PI / 2, { nocol: true }); WORLD.col({ x0: x - 1.95, x1: x + 1.95, y0: 0, y1: 0.87, z0: z - 0.3, z1: z + 0.3 }, 'concrete'); }
  // watchtowers: north-east (stair down to the west) and south-west (stair down to the east)
  efcLmTower(22, 18, 3.6, 3.6, -1); efcLmTower(-22, -18, 3.6, 3.6, 1);
  efcLcFlag(0, 2, 8.5);
  // lamp posts along the inner road
  for (const [x, z] of [[-4, -16], [4, 0], [-4, 16]]) M.place(PF.lampPost(), x, 0, z, x < 0 ? Math.PI / 2 : -Math.PI / 2);
}
/* A window opening in a hall's wall; efcOpHallTrim adds frames, a concrete plinth, a gravel gutter line, vents and a painted number */
const efcOpWin = (a) => ({ a0: a, a1: a + 1.3, b0: 1.15, b1: 2.15 });
function efcOpHallTrim(x0, x1, z0, z1, h, walls) {
  const M = DECOR, side = { s: [0, z0, 1], n: [0, z1, 1], w: [1, x0, 1], e: [1, x1, 1] };
  M.save().local(1); M.cls = 1;
  for (const k of Object.keys(side)) {
    const [ax, at] = side[k], out = k === 's' || k === 'w' ? -1 : 1, lo = ax ? z0 : x0, hi = ax ? z1 : x1, ops = (walls[k] || []).slice().sort((a, b) => a.a0 - b.a0);
    const B = (key, a, b, y0, y1, d0, d1) => { const p = at + out * d0, q = at + out * d1, u = Math.min(p, q), v = Math.max(p, q); if (ax) M.boxB(key, u, v, y0, y1, a, b); else M.boxB(key, a, b, y0, y1, u, v); };
    M.color([0.52, 0.51, 0.47]); let c = lo; for (const o of ops) if (!o.b0) { B('concrete', c, o.a0, 0, 0.35, 0, 0.05); c = o.a1; } B('concrete', c, hi, 0, 0.35, 0, 0.05);
    for (const o of ops) {
      M.color(o.b0 ? [0.2, 0.22, 0.2] : [0.3, 0.32, 0.27]); const t = 0.07;
      B('steel', o.a0 - t, o.a0 + 0.02, o.b0, o.b1, -0.34, 0.05); B('steel', o.a1 - 0.02, o.a1 + t, o.b0, o.b1, -0.34, 0.05); B('steel', o.a0 - t, o.a1 + t, o.b1 - 0.02, o.b1 + t, -0.34, 0.05);
      if (o.b0) { B('steel', o.a0 - t, o.a1 + t, o.b0 - t, o.b0 + 0.02, -0.34, 0.09); M.color([0.36, 0.38, 0.32]); B('steel', o.a0 - 0.1, o.a1 + 0.1, o.b1 + 0.12, o.b1 + 0.16, 0, 0.45); } else { M.color([0.42, 0.44, 0.38]); B('steel', o.a0 - 0.3, o.a1 + 0.3, o.b1 + 0.2, o.b1 + 0.26, 0, 1.0); }
    }
    M.color([0.3, 0.31, 0.28]); if (!ax) B('steel', lo - 0.3, hi + 0.3, h - 0.02, h + 0.1, 0.35, 0.47);
  }
  M.color([0.3, 0.31, 0.28]); for (const x of [x0 - 0.1, x1 + 0.1]) for (const z of [z0 - 0.4, z1 + 0.4]) M.boxB('steel', x - 0.05, x + 0.05, 0, h, z - 0.05, z + 0.05);
  M.color([0.4, 0.42, 0.38]); for (let x = x0 + 3; x < x1 - 1; x += 5) { const z = (z0 + z1) / 2; M.boxB('steel', x - 0.35, x + 0.35, h + 0.2, h + 0.6, z - 0.35, z + 0.35); M.boxB('steel', x - 0.48, x + 0.48, h + 0.6, h + 0.66, z - 0.48, z + 0.48); }
  M.restore();
}
/* The halls' lamps, two rows between the trusses (clvHall hangs one row, and the ends were black) */
function efcOpLamps(xs, zs, h) { for (const x of xs) for (const z of zs) { DECOR.place(PF.hangLamp(true, 0.8), x, h, z); DECOR.lamp(x, h - 1.1, z, [1.0, 0.9, 0.74], 1.5, 11, 0.7); } }
/* HQ hall (the elite post): corrugated hall with a south door and a west door: map table, radio desks, gun racks, the duty cots */
function efcOpHq() {
  const M = DECOR, W = efcOpWin;
  const ops = { s: [W(5.4), W(7.8), { a0: 10.5, a1: 12.5, b0: 0, b1: 2.6 }, W(14), W(16.6)], n: [W(5)], w: [W(5.6), { a0: 9, a1: 11, b0: 0, b1: 2.6 }, W(12.8)], e: [W(10), W(12.8)] };
  clvHall(4, 20, 4, 16, { h: 4, tint: [0.5, 0.53, 0.45], ops, noLamp: () => true }); efcOpLamps([6.4, 9.6, 14.4, 17.6], [7, 13], 4);
  efcOpHallTrim(4, 20, 4, 16, 4, ops);
  efcLcFloor('boards', 4.3, 19.7, 4.3, 15.7, 0.012, [0.5, 0.47, 0.42]);
  M.place(PF.efcLcMapTable(), 13, 0, 12.9, 0); for (const [x, z, a] of [[11.7, 14.2, 2.6], [14.5, 14.2, -2.7], [12.4, 11.5, 0.2]]) M.dyn('chair', x, 0, z, a, { tint: [0.3, 0.34, 0.27] });
  for (const x of [7.6, 9.9]) { M.place(PF.efcLcRadioDesk(), x, 0, 15.2, Math.PI); M.dyn('chair', x, 0, 14, 0.3, { tint: [0.3, 0.34, 0.27] }); }
  M.place(PF.efcLcHanging('map'), 12.6, 1.9, 15.68, Math.PI); M.place(PF.efcLcHanging('orders'), 14.6, 1.8, 15.68, Math.PI); M.place(PF.efcLcHanging('orders'), 4.32, 1.7, 7, Math.PI / 2);
  M.place(PF.efcLcGunRack(), 16.4, 0, 15.4, Math.PI); M.place(PF.efcLcGunRack(), 18.4, 0, 15.4, Math.PI);
  clvLockers(19.2, 7, -Math.PI / 2, 3); M.place(PF.efcLcCot(), 7.2, 0, 5.2, Math.PI / 2); M.place(PF.efcLcAmmo(), 16.6, 0, 5.4, 0.1);
  M.dyn('crate', 14.6, 0, 5.2, 0.2, { s: 0.6 }); M.dyn('crate', 14.7, 0.6, 5.2, 0.5, { s: 0.5 }); M.dyn('jerrycan', 19, 0, 5, 0.4);
}
/* Barracks hall: bunks along the walls with footlockers, a table with cards; south and east doors */
function efcOpBarracks() {
  const M = DECOR, W = efcOpWin, T = EFC_LC_TINT;
  const ops = { s: [W(-18.2), { a0: -15, a1: -13, b0: 0, b1: 2.4 }, W(-11.8)], n: [W(-17.6), W(-14.4), W(-11.2)], e: [W(7.4), { a0: 11, a1: 13, b0: 0, b1: 2.4 }, W(14.4)], w: [W(8), W(14.6)] };
  clvHall(-22, -6, 6, 18, { h: 3.6, tint: [0.52, 0.53, 0.44], ops, noLamp: () => true }); efcOpLamps([-19.6, -16.4, -11.6, -8.4], [9, 15], 3.6);
  efcOpHallTrim(-22, -6, 6, 18, 3.6, ops);
  efcLcFloor('boards', -21.7, -6.3, 6.3, 17.7, 0.012, [0.62, 0.52, 0.42]);
  for (const x of [-19.4, -16.2, -13, -9.8]) { M.place(PF.tpBunk(), x, 0, 17.1, Math.PI); M.place(PF.efcLcFootlocker(), x + 1.6, 0, 17.3, Math.PI); }
  for (const x of [-19.4, -9.2]) M.place(PF.tpBunk(), x, 0, 6.9, 0);
  for (const [x, z] of [[-19.4, 17.1], [-16.2, 17.1], [-13, 17.1], [-9.8, 17.1], [-19.4, 6.9], [-9.2, 6.9]]) WORLD.col({ x0: x - 1, x1: x + 1, y0: 0, y1: 1.75, z0: z - 0.47, z1: z + 0.47 }, 'metal');
  clvLockers(-21.2, 11, Math.PI / 2, 3);
  M.dyn('table', -15.4, 0, 12.2, 0, { tint: T.oak }); for (const [x, z, a] of [[-16.6, 12.1, 1.5], [-14.2, 12.4, -1.7], [-15.5, 13.2, 3.1]]) M.dyn('chair', x, 0, z, a, { tint: [0.3, 0.34, 0.27] }); M.dyn('bottle', -15.2, 0.8, 12.1, 0, { a: [0.3] });
  M.place(PF.efcLcHanging('orders'), -11.4, 1.7, 6.32, 0);
  M.place(PF.efcLcClothesline(), -13.8, 0, 20, 0); M.place(PF.waterTank(), -20.4, 0, 19.6, 0, { tint: { plastic: [0.34, 0.37, 0.3] } }); WORLD.col({ x0: -21.2, x1: -19.6, y0: 0, y1: 1.6, z0: 18.8, z1: 20.4 }, 'metal');
}
/* Camouflage net on six poles, sagging between them */
function efcOpNet(x0, x1, z0, z1, h) {
  const M = DECOR, xs = [x0, (x0 + x1) / 2, x1], zs = [z0, (z0 + z1) / 2, z1], H = (i, j) => (i === 1 && j === 1 ? h + 0.5 : i === 1 || j === 1 ? h - 0.35 : h);
  M.save().color([0.4, 0.44, 0.3]).world(1); M.cls = 1;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const a = [xs[i], H(i, j), zs[j]], b = [xs[i + 1], H(i + 1, j), zs[j]], c = [xs[i + 1], H(i + 1, j + 1), zs[j + 1]], d = [xs[i], H(i, j + 1), zs[j + 1]]; M.color((i + j) % 2 ? [0.42, 0.45, 0.3] : [0.35, 0.4, 0.27]); for (const n of [[0, 1, 0], [0, -1, 0]]) { M.tri3('burlap', a, b, c, n); M.tri3('burlap', a, c, d, n); } }
  M.restore(); for (const x of [x0, x1]) for (const z of [z0, z1]) box('steel', x - 0.05, x + 0.05, 0, h, z - 0.05, z + 0.05, { tint: [0.3, 0.32, 0.28], m: 'metal' });
  M.occ(x0, x1, h - 0.3, h + 0.4, z0, z1, 0.6);
}
/* Motor pool (south-east): two trucks, the parked APC under its net, fuel and tyres; comms corner (south-west): mast, generator, tents, a mess table */
function efcOpMotorPool() {
  const M = DECOR;
  efcLmTruck(8, -12, 0); efcLmTruck(14.5, -12, 0);
  efcLmApc(21, -11, 0); efcOpNet(18.4, 24.2, -16.2, -5.8, 4.2);
  for (const [x, z] of [[6, -19], [6.8, -19.3], [7.6, -19]]) M.dyn('barrel', x, 0, z, x, { tint: x > 6.5 ? [0.32, 0.36, 0.27] : [0.5, 0.2, 0.14] });
  for (const [x, z, y] of [[11.4, -7.2, 0], [11.5, -7.1, 0.2], [11.3, -7.3, 0.4], [12.2, -7.5, 0]]) M.dyn('tire', x, y, z, x);
  for (const [x, z] of [[17, -19.6], [17.5, -19.4]]) M.dyn('jerrycan', x, 0, z, x);
  M.place(PF.efcLcTools(), 24.7, 0, -18.6, -Math.PI / 2, { nocol: true }); M.place(PF.efcLcAmmo(), 3.6, 0, -9, 1.5);
  M.place(PF.generator(), -12, 0, -10, 0, { tint: [0.36, 0.4, 0.33] }); M.place(PF.efcLcMast(14), -16.4, 0, -7.6, 0);
  for (const [x, z, a] of [[-17.6, -13.2, Math.PI], [-8.8, -17.6, 0]]) { M.place(PF.tent(), x, 0, z, a, { nocol: true }); WORLD.col({ x0: x - 3.5, x1: x + 3.5, y0: 0, y1: 2.6, z0: z - 2.2, z1: z + 2.2 }, 'canvas'); }
  M.place(PF.smFire(), -8.2, 0, -12.6, 0); for (const [x, z, a] of [[-9.6, -12.4, 1.5], [-7.2, -11.6, -2.4]]) M.dyn('chair', x, 0, z, a, { tint: [0.3, 0.34, 0.27] });
  // stores along the west wall and by the gate: containers (one open to walk into), ammunition, pallets of sandbags
  clvContainer(-23.6, 0, -5.6, 'z', [0.34, 0.37, 0.29]); clvContainer(-1, 0, 15.6, 'z', [0.42, 0.36, 0.26], true); clvContainer(23.4, 0, 2.6, 'z', [0.36, 0.38, 0.32]);
  clvCrates(1.4, 18.6, 3); clvCrates(-23.8, 3, 2); M.place(PF.efcLcAmmo(), 21.6, 0, -2, 1.2); M.place(PF.efcLcAmmo(), -10.8, 0, 3.6, 0.1);
  for (const [x, z, n] of [[2.2, -17.6, 3], [3.8, -17.4, 2]]) for (let i = 0; i < n; i++) M.dyn('crate', x, i * 0.6, z, 0.1 * i, { s: 0.6 });
  sandbagWall(-7.4, 1, 3, Math.PI / 2); sandbagWall(0, -6, 4, 0);
}
/* The hamlet east of the compound, the Occupier's billets: farmhouse, three cottages, a ruin, the well in the lane, a parked truck */
function efcOpHamlet() {
  const M = DECOR, T = EFC_LC_TINT;
  efcLcFarmhouse(37.5, 17, 1, { key: 'stone', upper: T.lime[0], shutter: T.shutter[0], seed: 71 });
  efcLcCottage(54.5, 14, 3, { tint: T.lime[2], shutter: T.shutter[1], seed: 72, kit: 'billet' });
  efcLcCottage(38.5, -11.5, 0, { tint: T.lime[1], shutter: T.shutter[4], flat: true, seed: 73 });
  efcLcCottage(55, -11.5, 0, { key: 'stone', seed: 74, kit: 'billet' });
  efcLcRuin(50, 29, 2, 4);
  efcLcVehicle(PF.truck('army'), 47, -7.6, 0.04, { tint: [0.34, 0.37, 0.31] }, 1.4, 3.6);
  const wy = reliefFlat(49.6, 5, 1.4, 1.4); cyWell(49.6, 5, { y: wy, relief: true }); efcLcKeep(49.6, 5, 2);
  sandbagWall(43.5, 3.4, 3, 0, { ground: gy0 }); M.dyn('crate', 52, gy0(52, 1.6), 1.6, 0.4, { s: 0.6 });
  efcLcStoneWall([[30.6, 26], [44, 26]]); efcLcStoneWall([[50, 21.4], [60.4, 21.4], [60.4, 7]]); efcLcStoneWall([[31, -5], [31, -18], [44.6, -18.4]]);
  efcLcTree(PF.cyFig(4.4, 2), 45, 24, 1.5); efcLcTree(PF.cyFig(4, 3), 32.6, 7.6, 1.5); efcLcCypress(32.6, -20, 9); efcLcCypress(61.4, -5.4, 8); efcLcOlive(58.4, 25);
  efcLcFlag(44, 7, 6);
}
/* The olive grove west, in rows, with its stone pump house and cistern */
function efcOpGrove() {
  const M = DECOR;
  efcLcCottage(-42, -30.5, 0, { key: 'stone', kit: 'store', seed: 75, climber: 'ivy' });
  const y = reliefFlat(-33.6, -29, 1.6, 1.6); box('stone', -35.2, -32, y - 0.3, y + 1.0, -30.6, -27.4, { tint: EFC_LC_TINT.stone[1], m: 'concrete' }); M.save().move(-33.6, y + 0.9, -29).color([0.3, 0.42, 0.42]).local(1); M.boxB('paint', -1.35, 1.35, 0.1, 0.12, -1.35, 1.35); M.restore(); efcLcKeep(-33.6, -29, 2.2);
  sandbagWall(-34, -18, 3, Math.PI / 2, { ground: gy0 });
  efcLcStoneWall([[-66, -52], [-31, -52]]); efcLcStoneWall([[-30.4, -51], [-30.4, -34]]); efcLcStoneWall([[-66, -5], [-36, -5]]);
}
/* The open country: terraces and field walls north, the shepherd's cottage, the barn by the road, outcrops, a burnt car */
function efcOpCountry() {
  const T = EFC_LC_TINT;
  for (const P of [[[-52, 33], [-20, 32]], [[-9, 33.4], [10, 33]], [[16, 33.4], [34, 34]], [[-46, 52], [-36, 52]], [[-20, 52], [-6, 52.6]], [[10, 48], [36, 48.6]], [[37, 34], [37, 60]], [[-33.6, 8], [-33.4, 28]], [[8, -46], [26, -46]], [[42, -44], [60, -43]], [[-28, -40], [-10, -40]]]) efcLcStoneWall(P);
  efcLcCottage(-28, 43, 2, { tint: T.lime[4], shutter: T.shutter[2], seed: 76 }); efcLcBarn(34, -32, 3, { seed: 77 }); efcLcRuin(24, 56, 0, 5);
  for (const [x, z, s] of [[-14, 42, 2.6], [10, 57, 2.8], [44, 40, 2.8], [24, -38, 2.6], [-22, -56, 2.8], [56, -30, 2.8], [-52, 0, 2.6], [-58, 38, 3], [12, -57, 2.4], [50, 46, 2.6], [-14, -34, 2.2], [30, -21, 2], [-38, 16, 2.4], [-62, -58, 2.6], [46, -56, 2.8]]) efcLcOutcrop(x, z, s);
  efcLcBarn(30, -59, 0, { seed: 78 }); // also keeps the two southern starts out of each other's sight
  efcLcVehicle(PF.car('sedan', { wreck: true }), -8, -50, 0.4, { tint: null });
  for (let z = -66; z <= 66; z += 2.4) for (let k = 0; k < 3; k++) { const R = EFC_LC.R, x = efcOpBed(z) + R.range(-2.3, 2.3); DECOR.place(PF.efcLcRock(R.pick([0.3, 0.45, 0.6, 0.75]), 1 + ((k + Math.round(z + 70)) % 6)), x, gy0(x, z) - 0.04, z, R() * TAU, { nocol: true, cls: 2 }); }
  efcLcPoles([[6.4, -66], [6.2, -44], [-8.4, -28.5]]);
}
function efcOpPlants() {
  efcLcGrove(-64, -34, -48, -9, 7); efcLcGrove(-60, -42, 12, 26, 7); efcLcGrove(10, 34, 38, 45, 7);
  for (const [x, z] of [[-18, 29], [20, 29], [-44, 58], [39, -52], [-20, -30], [58, 36], [-6, 58], [42, 54], [50, -36], [18, -30], [-56, 44]]) efcLcPine(x, z, 9);
  for (const [x, z] of [[-22, 36], [-35, 40], [4, 40]]) efcLcCypress(x, z, 8);
  efcLcScrub();
}
function efcOpGround() {
  efcLcGround((sp) => {
    sp.rect(0, -3.5, 3.5, -80, -20, 0.4, 1, 0.6); // the road to the gate
    sp.rect(1, -25, 25, -21, 21, 0.8, 0.9, 1); // the compound's gravel
    sp.path(1, [[26, -4], [36, -2.5], [62, -2]], 2.4, 0.6, 0.9, 1); sp.path(1, [[46.6, -14], [46.4, 0], [46.6, 24]], 1.8, 0.6, 0.9, 1); // the hamlet's street and lane
    sp.path(1, [[-26, 0], [-34, -8], [-38, -20], [-41, -25]], 1.2, 0.6, 0.8, 0.8); sp.path(1, [[-14, 22], [-14, 30], [-15, 36], [-28, 37.5]], 1.1, 0.6, 0.8, 0.8); sp.path(1, [[4, -36], [20, -34], [28, -32]], 1.3, 0.6, 0.8, 0.8);
    const bed = []; for (let z = -80; z <= 80; z += 5) bed.push([efcOpBed(z), z]); sp.path(1, bed, 1.9, 1.2, 0.9, 1.2);
  });
}

/* ---------- Raid data (docs/contracts/CONTRACT.md, MapData) ---------- */
/* Hidden inserts: shepherd's huts near the edge, door facing out (efcLcHut), [x, z, door x, z]; 40 m from every post and extract (rule) */
const EFC_OP_INSERTS = [[-60, 60, -1, 0], [60, 60, 0, 1], [60, -60, 1, 0], [-60, -60, 0, -1], [-63, 24, -1, 0]];
const EFC_OP_RAID = {
  inserts: [], // filled by the build (efcLcHut returns each insert point)
  extracts: [
    { id: 'x0', name: 'Goat track', x: 0, z: 66, r: 4.5, openAt: 0 },
    { id: 'x1', name: 'Dry riverbed', x: 66, z: -12, r: 4.5, openAt: 0 },
    { id: 'x2', name: 'North road', x: -14, z: -66, r: 4.5, openAt: 600 },
  ],
  containers: [
    // the hamlet, first (tests stand the player at container 0, away from the compound)
    ['crate', 'crate', 48.6, 18.5], ['bag', 'bag', 38.7, 18.1], ['locker', 'locker', 55.6, 13.15, 0, 0], ['crate', 'medical', 39.7, 17.4, 2.85], ['bag', 'bag', 39, -11.3], ['crate', 'crate', 54.5, -11.5],
    // HQ: the elite post, the best loot
    ['crate', 'weapons', 6, 12], ['crate', 'weapons', 17, 12], ['crate', 'weapons', 15, 7.5], ['locker', 'locker', 18.6, 10.5], ['crate', 'medical', 6, 6],
    // barracks
    ['locker', 'locker', -20.6, 13.5], ['bag', 'bag', -17.5, 15.2], ['bag', 'bag', -10.5, 15.2], ['crate', 'crate', -8, 8],
    // motor pool and comms
    ['crate', 'crate', 11.2, -17], ['crate', 'crate', 18, -18], ['bag', 'bag', -13.6, -12.5], ['crate', 'medical', -20.5, -10], ['crate', 'crate', -3, -12],
    // the towers' feet, the gate
    ['bag', 'bag', 22.5, 12.5], ['crate', 'crate', -18.6, -20], ['crate', 'crate', 8, -26],
    // the grove pump house, the country
    ['crate', 'crate', -38, -23.6], ['bag', 'bag', -41.6, -30], ['crate', 'medical', -27.3, 42.7], ['bag', 'bag', 24, 51.6], ['crate', 'crate', 34, -32],
  ].map(([kind, table, x, z, up, yaw], i) => ({ kind, table, x, z, up: up || 0, yaw: yaw === undefined ? (i * 2.39996) % 6.283 : yaw })),
  // guard posts (n: the most Wardens it fields; the raid's Warden number decides, efcWardenNumber)
  guards: [
    { x: 12, z: 10, r: 9, n: 3, elite: true }, // HQ hall
    { x: -14, z: 1, r: 9, n: 2, elite: false }, // barracks yard
    { x: 10, z: -16, r: 9, n: 2, elite: false }, // motor pool and gate
    { x: 47, z: 3, r: 9, n: 2, elite: false }, // the hamlet billets
    { x: -38, z: -22, r: 8, n: 2, elite: false }, // the grove pump house
  ],
  rule: { post: 40, extract: 40 },
};
const EFC_OP_POI = [
  [0, 0, -28, 'M'], [0, 0, -10, 'M'], [12, 0, 1, 'M'], [12, 0, 10, 'M', 1], [-14, 0, 1, 'M'], [-14, 0, 12, 'M', 1], [10, 0, -16, 'M'], [-14, 0, -14, 'M'],
  [22, 3.6, 18, 'E', 1], [-22, 3.6, -18, 'L', 1], [47, 0, 3, 'E'], [40, 0, 26, 'E'], [56, 0, -20, 'E'], [36, 0, -30, 'E'], [30, 0, 44, 'E'],
  [-38, 0, -22, 'L'], [-50, 0, -40, 'L'], [-48, 0, 10, 'L'], [-30, 0, 40, 'L'], [-14, 0, 30, 'L'], [0, 0, 50, 'M'], [0, 0, -50, 'M'],
];
MAP_DEFS.outpost = efcLmDef({
  bounds: { x0: -70, x1: 70, z0: -70, z1: 70 },
  relief: { fn: efcOpHeight, pad: 32 },
  art: { cam: [-8, 4, -40], look: [6, 3, -4], fov: 62 },
  build() { efcOpLevel(); },
  spawns: [[-12, 62], [-9, 62], [-6, 62], [-3, 62], [3, 62], [6, 62], [9, 62], [12, 62], [-12, 65], [-6, 65], [6, 65], [12, 65]],
  poi: EFC_OP_POI,
  dom: [[12, 1], [47, 3], [-38, -22]],
  lane: (x) => (x < -26 ? 'L' : x > 26 ? 'E' : 'M'),
  sniper: [22, 3.6, 18],
  zones: [
    ['HQ', 4, 20, 4, 16], ['Barracks', -22, -6, 6, 18], ['Motor pool', 4, 26, -22, -4], ['Comms', -26, -4, -22, -4], ['Gate', -8, 8, -40, -22],
    ['Compound', -26, 26, -22, 22], ['Hamlet', 30, 64, -16, 30], ['Olive grove', -66, -30, -52, -6], ['Terraces', -60, 60, 30, 70], ['North road', -20, 20, -70, -40],
  ],
  efc: EFC_OP_RAID,
});
MAPS.push({ id: 'outpost', name: 'Fort Orion', tag: 'Occupier outpost', ok: true, campaignOnly: true, desc: 'A walled Occupier outpost in the dry uplands, with its billets in the old hamlet.' });
CLOTH_BREEZE.outpost = [0.9, 0.3, 3.2];
