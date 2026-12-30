/* LoYa mission map "Oros crossroads" (id 'roadblock'): the Occupier's roadblock where the valley road meets the hamlet lane, for the
   island's roadblock level (94c). Partisan's roadblock and checkpoint layouts (island/convoy/levels) brought to the raid: the barrier across the road at
   x 2 with sandbags either side, the guard hut, the watchtower, the parked truck, the radio mast, the dry stream bed to the west, the
   olive grove to the north-west and field walls for the flanks. 140 m square (x, z in -70..70), the road along z = 0. South of it the road
   keeper's house, now the command post (the elite post and the weapons); north the kafeneio, the lane up to the chapel and its cottages, the
   walled farm to the east; west the filling station. Built with the country kit (94d). */
const EFC_RB = { cx: 14, cz: -13.4 }; // the command post
const efcRbLane = (z) => -4 + Math.sin(z / 13) * 1.6; // the hamlet lane's middle
const efcRbStream = (z) => -54 + Math.sin(z / 14) * 3;
function efcRbHeight(x, z) {
  const a = Math.abs(z), side = smoothstep(9, 24, a), bed = 1 - smoothstep(1.4, 5.2, Math.abs(x - efcRbStream(z)));
  const h = 3.8 * smoothstep(16, 58, z) - 1.5 * smoothstep(14, 52, -z) + (efcLcNz(x, z, 26, 2) - 0.45) * 2.4 * side;
  return h - bed * 1.5 * smoothstep(5, 10, a) + efcLcRim(x, z, 36) * (0.12 + 0.88 * smoothstep(12, 90, a));
}
function efcRbLevel() {
  efcLcBegin(9421);
  efcLcKeep(0, 0, 90, 5); for (let z = 4; z < 46; z += 3) efcLcKeep(efcRbLane(z), z, 2.6, 2);
  efcLcKeepRaid(EFC_RB_RAID);
  efcRbPost();
  efcRbHamlet();
  efcRbFarm();
  efcRbStation();
  efcRbCountry();
  EFC_RB_RAID.inserts = EFC_RB_INSERTS.map(([x, z, dx, dz]) => efcLcHut(x, z, dx, dz));
  efcLcGrove(-46, -26, 27, 62, 7); efcLcGrove(-64, -60, 8, 44, 8); efcLcGrove(18, 52, 44, 62, 7.5); efcLcGrove(24, 60, -60, -42, 7.5);
  for (let z = -66; z <= 66; z += 2.6) if (Math.abs(z) > 7) for (let k = 0; k < 3; k++) { const x = efcRbStream(z) + EFC_LC.R.range(-2.4, 2.4), s = EFC_LC.R.pick([0.3, 0.45, 0.6, 0.75]); DECOR.place(PF.efcLcRock(s, 1 + (k + Math.round(z + 70)) % 6), x, gy0(x, z) - 0.04, z, EFC_LC.R() * TAU, { nocol: true, cls: 2 }); } // stream stones
  efcLcScrub();
  efcLcFar(9425, { clear: (x, z) => Math.abs(z) < 9 });
  efcLcGround((sp) => {
    sp.rect(0, -80, 80, -3.3, 3.3, 0.35, 1, 0.5); // the road
    const lane = []; for (let z = 0; z <= 46; z += 4) lane.push([efcRbLane(z), z]); sp.path(1, lane, 2.1, 0.7, 1, 0.8);
    sp.rect(1, 2, 32, -9, -3, 1, 0.9, 1); sp.rect(1, 6, 24, 3, 12, 1.2, 0.8, 1.2); // trodden ground round the post
    sp.rect(1, -46, -30, -14, -3, 0.8, 1, 0.8); sp.path(1, [[38, 0], [39, 9], [39, 16]], 2.4, 0.8, 0.9, 1); sp.rect(1, 30, 52, 9, 19, 1.4, 0.8, 1.4);
    const bed = []; for (let z = -80; z <= 80; z += 5) bed.push([efcRbStream(z), z]); sp.path(1, bed, 1.9, 1.2, 0.9, 1.2);
    sp.path(1, [[-3, 20], [6, 22]], 1.1, 0.5, 0.8, 0.6); sp.path(1, [[-12, -4], [-14, -30], [-4, -58]], 1.1, 0.6, 0.7, 0.8);
  });
  efcLcSettle(EFC_RB_RAID, EFC_RB_POI);
}
/* ---------- The roadblock: barrier, chicane, firing points, guard hut, tower, mast, the command post in the road keeper's house ---------- */
function efcRbPost() {
  const M = DECOR;
  // striped arm and its counterweight, spike strip, stop sign
  box('concrete', 1.6, 2.4, 0, 1.05, -4.7, -4.0, { tint: EFC_LM_TINT.conc });
  M.save().local(1); for (let i = 0; i < 9; i++) { M.color(i % 2 ? [0.9, 0.88, 0.84] : [0.72, 0.14, 0.1]); M.boxB('paint', 1.93, 2.07, 0.98, 1.12, -4 + i * 0.86, -4 + (i + 1) * 0.86); } M.color([0.2, 0.2, 0.2]); M.boxB('steel', 1.8, 2.2, 0.8, 1.3, -5.1, -4.7); M.restore();
  WORLD.col({ x0: 1.9, x1: 2.1, y0: 0.95, y1: 1.15, z0: -4, z1: 3.7 }, 'metal');
  box('steel', 1.95, 2.05, 0, 1.0, 3.65, 3.75, { tint: [0.3, 0.3, 0.3], m: 'metal' });
  for (const [x, z] of [[-9, 1.7], [-15, -1.7], [12, -1.7], [18, 1.7]]) { M.place(PF.jersey(3), x, 0, z, Math.PI / 2, { nocol: true }); WORLD.col({ x0: x - 1.45, x1: x + 1.45, y0: 0, y1: 0.87, z0: z - 0.3, z1: z + 0.3 }, 'concrete'); M.dyn('tire', x + 0.9, 0, z, 0.4); }
  for (const [x, z, l, r] of [[-5.4, 5.2, 4, 0], [8.5, 5.2, 4, 0], [-1.2, -5.4, 2.4, 0], [7.2, -5.4, 3.6, 0], [24, -5.6, 3, 0.2]]) sandbagWall(x, z, l, r, { deep: 2, rows: 5, ground: gy0 });
  efcLcPostHut(-6.5, -9.6, 0);
  reliefFlat(15, 9.4, 7, 2.6, 0, { y: 0 }); efcLmTower(11.4, 9.4, 3.6, 3.6, 1); efcLcKeep(15, 9.4, 7, 2.4);
  // the road keeper's house: stone below, ochre above; ammunition and crates in its yard
  efcLcFarmhouse(EFC_RB.cx, EFC_RB.cz, 0, { kit: 'command', key: 'stone', tint: EFC_LC_TINT.stone[0], upper: [1.0, 0.86, 0.66], shutter: EFC_LC_TINT.shutter[1], seed: 31 });
  const y = reliefFlat(25, -13, 2.5, 3); M.place(PF.efcLcMast(14), 25, y, -13.5, 0); M.place(PF.generator(), 22.4, y, -10.6, 0, { tint: [0.36, 0.4, 0.33] }); efcLcKeep(25, -13, 5);
  for (const [x, z, r] of [[5.5, -8.4, 0.1], [21.2, -8, 1.5]]) M.place(PF.efcLcAmmo(), x, gy0(x, z), z, r);
  efcLcVehicle(PF.truck('army'), 25.5, 6.8, Math.PI / 2 + 0.06, { tint: [0.34, 0.37, 0.31] }, 1.4, 3.6); efcLcVehicle(PF.car('offroad'), -14.5, -7.2, 0.25, { tint: [0.34, 0.37, 0.31] });
  for (const [x, z] of [[19.6, 5.6], [20.3, 6], [19.8, 6.5]]) M.dyn('barrel', x, gy0(x, z), z, x);
  efcLcFlag(8.2, -7.6); efcLcFlag(4.4, 5.6, 6);
  M.place(PF.lampPost(true), 3.4, 0, 5.2, Math.PI / 2); M.place(PF.lampPost(true), -11, 0, -5.4, -Math.PI / 2);
  M.place(PF.smFire(), 17.5, gy0(17.5, 6.2), 6.2, 0); for (const [x, z, r] of [[16.4, 6.8, 1], [18.5, 7.2, 2.6]]) M.dyn('crate', x, gy0(x, z), z, r, { s: 0.55 });
}
/* ---------- North: kafeneio, cottages along the lane, the chapel on its knoll ---------- */
function efcRbHamlet() {
  const M = DECOR, T = EFC_LC_TINT;
  efcLcTavern(-20, 14.6, 2, { tint: T.lime[0], shutter: T.shutter[0], seed: 32 });
  efcLcCottage(6, 21.5, 3, { tint: T.lime[3], seed: 33 });
  efcLcCottage(-15.5, 31.5, 1, { tint: T.lime[1], shutter: T.shutter[4], flat: true, seed: 34, kit: 'billet' });
  efcLcFarmhouse(9, 36.5, 3, { key: 'stone', seed: 35, upper: T.lime[0], shutter: T.shutter[2] });
  efcLcChapel(-4.5, 53, 2, { seed: 36 });
  efcLcTree(PF.cyPlane(9, 2), -9.6, 9, 2.2); // the plane tree at the corner of the lane, a bench round the well beside it
  const wy = reliefFlat(2.6, 11.2, 1.4, 1.4); cyWell(2.6, 11.2, { y: wy, relief: true }); efcLcKeep(2.6, 11.2, 2); M.place(PF.efcLcBench(), -7.2, gy0(-7.2, 7), 7, 0.3);
  for (const [x, z, h] of [[-9, 50, 9], [0.2, 49.6, 8], [-10, 57, 10], [1.2, 57.5, 9]]) efcLcCypress(x, z, h);
  efcLcStoneWall([[-12, 44], [-7.6, 44]]); efcLcStoneWall([[-1.2, 44], [3.5, 44]]); efcLcStoneWall([[-13, 45], [-13, 61], [4.4, 61], [4.4, 45]]);
  efcLcStoneWall([[-0.6, 27.5], [0, 31]], 0.95); efcLcStoneWall([[-9, 24], [-9.4, 27]], 0.95); efcLcStoneWall([[14.5, 17], [15, 45]]);
  const y = reliefFlat(-9.8, 38.8, 2, 1.2); M.place(PF.efcLcClothesline(), -9.8, y, 38.8, 0.4); efcLcKeep(-9.8, 38.8, 2.2);
  M.dyn('bicycle', -13.6, gy0(-13.6, 11.4), 11.2, 0.2);
}
/* ---------- East: the walled farm ---------- */
function efcRbFarm() {
  const M = DECOR, T = EFC_LC_TINT;
  efcLcFarmhouse(34, 25.5, 2, { tint: T.lime[2], shutter: T.shutter[3], seed: 41 });
  efcLcBarn(50, 24, 2, { seed: 42 });
  efcLcStoneWall([[27, 32], [27, 9.4], [35.6, 9.4]]); efcLcStoneWall([[42.4, 9.4], [57, 9.4], [57, 32], [27, 32]]);
  for (const [x, z] of [[36.4, 9.4], [41.6, 9.4]]) box('stone', x - 0.35, x + 0.35, gy0(x, z) - 0.3, gy0(x, z) + 1.9, z - 0.35, z + 0.35, { tint: T.stone[0], m: 'concrete' });
  const a = [[47, 13.5], [31, 12.5]]; M.place(PF.efcLcTrough(), a[0][0], gy0(...a[0]), a[0][1], 0); M.place(PF.smCart(), a[1][0], reliefFlat(a[1][0], a[1][1], 1.2, 1.6), a[1][1], 0.5); efcLcKeep(...a[0], 1.4); efcLcKeep(...a[1], 2.6);
  efcLcVehicle(PF.car('hatch'), 53.5, 13.5, 0.2, { tint: [0.46, 0.5, 0.42] }); M.place(PF.woodpile(2.4, 1.2, 0.5), 28, gy0(28, 22), 22, Math.PI / 2); efcLcKeep(28, 22, 1.6);
  for (const [x, z, k] of [[44.4, 18, 0], [43.6, 18.6, 1], [44.2, 18.8, 0]]) M.dyn('jar', x, gy0(x, z), z, k);
  for (const [x, z] of [[29.4, 16.5], [42.5, 29.5]]) efcLcTree(PF.cyFig(4.4, 2), x, z, 1.5);
}
/* ---------- West: the filling station: canopy over two pumps, the garage-store with its roof terrace ---------- */
function efcRbStation() {
  const M = DECOR;
  efcLcCottage(-38, -19.4, 0, { tint: [0.96, 0.95, 0.9], shutter: [0.72, 0.2, 0.14], flat: true, kit: 'store', seed: 51, climber: 'ivy' });
  efcLcOn(-38, -8.6, 0, 6, 3.2, () => {
    efcLcFloor('concrete', -6, 6, -3.2, 3.2, 0.012, [0.66, 0.65, 0.62]);
    for (const x of [-4.2, 4.2]) { efcLcBox('concrete', x - 0.2, x + 0.2, 0, 3.7, -0.2, 0.2, [0.92, 0.9, 0.84], 'concrete'); }
    box('concrete', -5.6, 5.6, 3.7, 4.0, -2.8, 2.8, { tint: [0.92, 0.9, 0.84], m: 'concrete' }); M.save().color([0.72, 0.2, 0.14]).local(1); M.boxB('paint', -5.65, 5.65, 3.78, 3.92, -2.85, 2.85); M.restore();
    M.save().move(0, 0, 2.8); signBoard(M, 0, 4.02, 3.2, 0.8, 4); M.restore();
    M.place(PF.efcLcPump(1), -1.6, 0, 0, 0); M.place(PF.efcLcPump(0), 1.6, 0, 0, 0); efcLcBox('concrete', -2.6, 2.6, 0, 0.12, -0.6, 0.6, [0.7, 0.68, 0.64], 'concrete');
    for (const x of [-3, 3]) { M.save().color([1, 1, 1]); M.cls = 1; M.boxB('lampCool', x - 0.6, x + 0.6, 3.64, 3.7, -0.08, 0.08); M.restore(); M.lamp(x, 3.5, 0, [0.9, 0.95, 1.0], 1.8, 8, 0.7); }
    for (const [x, z, k] of [[4.8, -2.6, 0], [5.1, -2.2, 1], [4.9, -2.5, 2]]) M.dyn('tire', x, k * 0.2, z, k);
    M.dyn('jerrycan', -2.9, 0.0, -1.4, 0.4, { tint: [0.6, 0.15, 0.1] }); 
  });
  efcLcVehicle(PF.car('mpv'), -45.6, -14.6, 0.9, { tint: [0.52, 0.5, 0.46] }); efcLcVehicle(PF.car('sedan', { wreck: true }), -29.5, -17, 2.3, { tint: null });
}
/* ---------- The country: stream culvert, field walls, ruin, sheepfold, outcrops ---------- */
function efcRbCountry() {
  const M = DECOR, T = EFC_LC_TINT;
  for (const z of [-4.2, 4.2]) box('stone', -58.5, -49.5, -1.6, 0.85, z - 0.25, z + 0.25, { tint: T.stone[1], m: 'concrete' });
  for (const s of [-1, 1]) { M.save().move(-54, -0.8, s * 4.47).color([0.04, 0.04, 0.05]).local(1); M.boxB('dark', -0.9, 0.9, -0.7, 0.55, -0.01, 0.01); M.color(T.sill); M.boxB('stone', -1.15, 1.15, 0.55, 0.8, -0.06, 0.06); M.restore(); }
  efcLcRuin(-16, -34, 0, 3); efcLcRuin(46, -24, 3, 5);
  efcLcStoneWall([[-34, -30], [-24, -31], [-22, -44]]); efcLcStoneWall([[4, -30], [32, -31]]); efcLcStoneWall([[32, -31], [33, -50]]); efcLcStoneWall([[-48, 24], [-24, 24]]); efcLcStoneWall([[-24, 38], [-24, 60]]); efcLcStoneWall([[18, 41], [56, 42]]); efcLcStoneWall([[-2, -45], [16, -46]]);
  efcLcFence([[8, -34], [8, -42], [20, -42], [20, -34]]); for (const [x, z] of [[11, -39], [16, -36.5]]) { M.place(PF.hayBale(), x, gy0(x, z), z, x); } M.place(PF.efcLcTrough(), 14, gy0(14, -40.6), -40.6, 0);
  for (const [x, z] of [[-6, -24], [-4.8, -24.6], [-5.4, -23.2]]) M.dyn('hayBale', x, gy0(x, z), z, x);
  for (const [x, z, s] of [[-31, 6.8, 2.2], [-46, 12, 2.4], [-28, -40, 2.8], [-44, -36, 3], [24, -24, 2.4], [58, -12, 2.6], [62, 34, 3], [40, -52, 2.6], [-8, -52, 2.4], [20, 56, 2.6], [-20, 66, 2.8], [60, 10, 2.4], [-62, -30, 2.8], [2, -20, 1.8]]) efcLcOutcrop(x, z, s);
  for (const [x, z] of [[30, -14], [-24, -22], [58, -34], [-48, -46], [-66, -44]]) efcLcPine(x, z, 9);
  for (const [x, z] of [[-31.5, 14], [22, 14.5], [36, -10], [-22, -12], [-2, -34]]) efcLcOlive(x, z);
  for (const x of [28, 62]) efcLcCypress(x, 37, 8);
  efcLcPoles([[-68, 6.4], [-33, 6.2], [-1.6, 6.6], [31, 5.8], [66, 6.4]]);
}

/* ---------- Raid data ---------- */
const EFC_RB_INSERTS = [[-62, 60, -1, 0], [61, 60, 0, 1], [61, -60, 1, 0], [-61, -60, 0, -1], [6, -64, 0, -1]];
const EFC_RB_RAID = {
  inserts: [], // filled by the build (efcLcHut)
  extracts: [
    { id: 'x0', name: 'Goat track', x: 14, z: 66, r: 4.5, openAt: 0 },
    { id: 'x1', name: 'Dry stream', x: -65, z: -8, r: 4.5, openAt: 0 },
    { id: 'x2', name: 'East road', x: 66, z: 0, r: 4.5, openAt: 600 },
  ],
  containers: [
    // the ruin first (tests stand the player at container 0, away from the post)
    ['crate', 'crate', -17, -34.6], ['bag', 'bag', -21.5, -30],
    // the command post: weapons in the yard, below and upstairs
    ['crate', 'weapons', 10.2, -10.3], ['crate', 'weapons', 14.5, -16.1, 2.85], ['crate', 'weapons', 18, -7.4], ['locker', 'locker', 9.7, -14.05, 2.85, Math.PI], ['crate', 'medical', 19.6, -19.6],
    // barrier, guard hut, tower
    ['crate', 'crate', 5.4, 7], ['locker', 'locker', -6.7, -7.75, 0, Math.PI], ['bag', 'bag', -8.6, 6.4], ['crate', 'crate', 22, 10.6],
    // the hamlet
    ['bag', 'bag', -21.5, 16.9], ['crate', 'crate', -23.9, 13.4], ['bag', 'bag', 4.4, 20.4], ['locker', 'locker', -17.7, 32.45, 0, Math.PI], ['crate', 'medical', -4.4, 49], ['bag', 'bag', 9.4, 37.4, 2.85],
    // the farm
    ['crate', 'crate', 47.9, 23.2], ['bag', 'bag', 35.5, 27.4], ['crate', 'medical', 33.4, 26.3, 2.85], ['crate', 'crate', 38, 20.4],
    // the filling station, the country
    ['locker', 'locker', -38.5, -20.3, 0, Math.PI / 2], ['crate', 'crate', -43.4, -10.4], ['bag', 'bag', 45.7, -23.3], ['crate', 'crate', 27, -34], ['bag', 'bag', -40, 40],
  ].map(([kind, table, x, z, up, yaw], i) => ({ kind, table, x, z, up: up || 0, yaw: yaw === undefined ? (i * 2.39996) % 6.283 : yaw })),
  guards: [
    { x: 14, z: -6.6, r: 10, n: 3, elite: true }, // the command post
    { x: -2, z: 5.6, r: 8, n: 2, elite: false }, // the barrier
    { x: -20, z: 5.4, r: 8, n: 2, elite: false }, // the kafeneio terrace
    { x: 39.5, z: 14.5, r: 8, n: 2, elite: false }, // the farm yard
    { x: -4.4, z: 41, r: 8, n: 2, elite: false }, // the chapel
  ],
  rule: { post: 40, extract: 40 },
};
const EFC_RB_POI = [
  [0, 0, -6, 'M'], [-2, 0, 6, 'M'], [14, 0, -7, 'M'], [12.5, 0, -14, 'M', 1], [11.4, 3.6, 9.4, 'M', 1], [-12, 0, -2, 'M'], [24, 0, 2, 'M'], [-20, 0, 6, 'L'], [-20, 0, 13, 'L', 1], [-38, 0, -12, 'L'], [-38, 0, -19, 'L', 1],
  [-4, 0, 20, 'M'], [-4, 0, 34, 'M'], [-4.5, 0, 50, 'M', 1], [39, 0, 15, 'E'], [34, 0, 25, 'E', 1], [50, 0, 22, 'E', 1], [44, 0, -14, 'E'], [20, 0, -28, 'E'], [-14, 0, -26, 'L'], [-36, 0, 32, 'L'], [0, 0, -50, 'M'], [40, 0, 50, 'E'], [54, 0, 0, 'E'],
];
MAP_DEFS.roadblock = efcLmDef({
  bounds: { x0: -70, x1: 70, z0: -70, z1: 70 },
  relief: { fn: efcRbHeight, pad: 32 },
  art: { cam: [-22, 5.5, -3.5], look: [8, 2.2, 0], fov: 58 },
  build() { efcRbLevel(); },
  spawns: [[-32, 1], [-29, 1], [-26, 1], [-23, 1], [30, 1], [33, 1], [36, 1], [39, 1], [-32, -1], [-26, -1], [33, -1], [39, -1]],
  poi: EFC_RB_POI,
  dom: [[14, -7], [-20, 6], [39, 15]],
  lane: (x) => (x < -22 ? 'L' : x > 28 ? 'E' : 'M'),
  sniper: [11.4, 3.6, 9.4],
  zones: [
    ['Command post', 6, 22, -20, -5], ['Barrier', -10, 10, -5, 8], ['Kafeneio', -28, -12, 4, 20], ['Filling station', -48, -28, -26, -3], ['Chapel', -14, 6, 42, 62],
    ['Hamlet', -24, 16, 18, 42], ['Farm', 26, 58, 9, 33], ['Olive grove', -66, -24, 22, 66], ['Stream bed', -60, -48, -70, 70], ['Road', -70, 70, -5, 5], ['North fields', -46, 70, -70, -20],
  ],
  efc: EFC_RB_RAID,
});
MAPS.push({ id: 'roadblock', name: 'Oros crossroads', tag: 'Occupier roadblock', ok: true, campaignOnly: true, desc: 'The Occupier has closed the valley road at a hamlet. The road keeper’s house is the command post, and the weapons are inside.' });
CLOTH_BREEZE.roadblock = [0.9, 0.3, 3.2];
