/* LoYa mission map "Village" (id 'village'): the ground the island's villages Myrtia and Vrisi are fought, scouted and defended on
   (MAP_OF, island/loya/bridge.js). Partisan's village raid (island/convoy/levels/village.js) brought to the raid, its south to our -z, the north of the compass:
   a small square round the well with the market stalls and a sandbagged machine gun, the church to the north, the school the
   Occupier made his depot, four houses round it, garden walls, one street through the square (z = 2) and a lane across it (x = 6), and the
   vineyards south-west, the quiet way in and out. 140 m square (x, z in -70..70). The square, the street and the lane beside the square
   are level at y 0. Built with the country kit (94d); the school, the church and the vines are in 94h2. */
const EFC_VL = { sx: 4, sz: 2, street: 2, lane: 6 }; // the square's middle, the street's z, the lane's x
const efcVlLane = (z) => EFC_VL.lane + (z > 40 ? Math.sin((z - 40) / 12) * 3 : z < -40 ? Math.sin((z + 40) / 12) * 3 : 0);
function efcVlHeight(x, z) {
  const s = Math.abs(z - EFC_VL.street), sq = Math.max(Math.abs(x - EFC_VL.sx) - 16, s - 12), side = smoothstep(8, 26, s) * smoothstep(0, 16, sq);
  const h = 4.4 * smoothstep(20, 62, z) - 2.6 * smoothstep(26, 60, -z) + 1.2 * smoothstep(24, 60, x) * side + (efcLcNz(x, z, 27, 4) - 0.45) * 2.2 * side;
  return h + efcLcRim(x, z, 38) * (0.12 + 0.88 * smoothstep(12, 90, s));
}
function efcVlLevel() {
  efcLcBegin(9441); EFC_VL_ROWS.length = 0;
  reliefFlat(EFC_VL.sx, EFC_VL.sz, 14, 11, 0, { y: 0 });
  efcLcKeep(0, EFC_VL.street, 90, 3.6); efcLcKeep(EFC_VL.sx, EFC_VL.sz, 14, 11); for (let z = -68; z < 70; z += 3) efcLcKeep(efcVlLane(z), z, 2.8, 2);
  efcLcKeepRaid(EFC_VL_RAID);
  efcVlSquare();
  efcVlHouses();
  efcVlCountry();
  EFC_VL_RAID.inserts = EFC_VL_INSERTS.map(([x, z, dx, dz]) => efcLcHut(x, z, dx, dz));
  efcVlYard();
  efcLcGrove(-60, -30, 30, 60, 7.5); efcLcGrove(26, 62, -62, -38, 7.5); efcLcGrove(30, 60, 32, 50, 8);
  efcLcScrub();
  efcLcFar(9445, { clear: (x, z) => Math.abs(z - EFC_VL.street) < 9 || (Math.abs(x - EFC_VL.lane) < 7 && Math.abs(z) < 110) });
  efcLcGround((sp) => {
    const st = EFC_VL.street; sp.rect(0, -80, -9, st - 2.6, st + 2.6, 0.5, 1, 0.8); sp.rect(0, 17, 80, st - 2.6, st + 2.6, 0.5, 1, 0.8); // the street
    const lane = []; for (let z = -80; z <= 80; z += 4) lane.push([efcVlLane(z), z]); sp.path(1, lane, 2.4, 0.8, 1, 0.9);
    sp.rect(1, -13, 1, -15, -8, 1.2, 0.9, 1.2); sp.rect(1, -11, 3, 12, 17, 1.2, 0.8, 1.2); // the school yard, before the church
    sp.rect(1, -40, -12, 3, 6, 1.4, 0.7, 1.2); sp.rect(1, -38, -14, -4, 0, 1.2, 0.7, 1.2); sp.rect(1, 18, 44, 4, 8, 1.4, 0.8, 1.2); sp.rect(1, 24, 40, -5, 0, 1.2, 0.7, 1.2);
    sp.path(1, [[6, -36], [12, -36], [15, -33]], 1.8, 0.7, 0.9, 1); sp.path(1, [[-63, -36], [-40, -29], [-22, -27], [-16, -13], [-15, 0]], 1.4, 0.7, 0.8, 0.8); // the winery, the vineyard track
    sp.path(1, [[6, 44], [-2, 45]], 1.1, 0.5, 0.8, 0.6); sp.path(1, [[-25, 5], [-25, 24], [-6, 38]], 1.0, 0.6, 0.7, 0.7);
  });
  efcLcSettle(EFC_VL_RAID, EFC_VL_POI);
}
/* ---------- The square: well, plane tree, market, machine gun, notice board, the kafeneio's terrace on its north-east side ---------- */
function efcVlSquare() {
  const M = DECOR, T = EFC_LC_TINT;
  efcLcFloor('cobble', -9, 17, -8, 12, 0.012, [0.86, 0.79, 0.68]);
  for (const a of [-3.5, 2, 6, 11.5]) efcLcFloor('pavers', a - 0.3, a + 0.3, -8, 12, 0.016, [1, 0.93, 0.82]); for (const b of [-3, 2, 7]) efcLcFloor('pavers', -9, 17, b - 0.3, b + 0.3, 0.018, [1, 0.93, 0.82]); // bands of pale slabs between the cobbles
  M.save().color(T.dry[0]).world(1); for (const [a, b, c, d] of [[-9.25, -9, -8.25, -0.8], [-9.25, -9, 4.8, 12.25], [17, 17.25, -8.25, -0.8], [17, 17.25, 4.8, 12.25], [-9, 3, -8.25, -8], [9, 17, -8.25, -8], [-9, 3, 12, 12.25], [9, 17, 12, 12.25]]) M.boxB('stone', a, b, -0.1, 0.1, c, d, { bevel: 0.02 }); M.restore();
  cyWell(EFC_VL.sx, EFC_VL.sz, { y: 0 });
  // the plane tree in its ring of stone, benches round it
  M.save().move(-5.4, 0, 8.6).color(T.sill).local(1); for (let i = 0; i < 10; i++) { M.save().rotY((i / 10) * TAU); M.boxB('stone', -0.45, 0.45, 0, 0.42, 1.15, 1.5, { bevel: 0.03 }); M.restore(); } M.col(-1.35, 1.35, 0, 0.42, -1.35, 1.35, 'concrete'); M.restore();
  efcLcTree(PF.cyPlane(8, 2), -5.4, 8.6, 2.2, [0.52, 0.56, 0.44]); M.place(PF.efcLcBench(), -5.4, 0, 6.4, 0); M.place(PF.efcLcBench(), -3.0, 0, 9.0, Math.PI / 2);
  // the market: three stalls and what stands round them
  for (const [x, z, r, c] of [[-6.4, -4.4, 0, [0.5, 0.15, 0.1]], [-2.6, -4.7, 0, [0.5, 0.44, 0.33]], [1.0, -4.3, 0.05, [0.15, 0.26, 0.28]]]) { M.place(PF.stall(c), x, 0, z, r); WORLD.col({ x0: x - 1.2, x1: x + 1.2, y0: 0, y1: 0.95, z0: z - 0.6, z1: z + 0.6 }, 'wood'); }
  for (const [x, z, k] of [[-4.5, -4.9, 0], [-4.4, -4.2, 1], [-0.8, -5.0, 1], [2.8, -4.5, 0]]) M.dyn('crate', x, 0, z, k * 0.4, { s: 0.5 });
  for (const [x, z, t] of [[-7.9, -3.2, [0.85, 0.3, 0.12]], [-7.6, -3.7, [0.9, 0.72, 0.2]], [2.7, -3.6, [0.45, 0.3, 0.2]]]) M.dyn('spiceSack', x, 0, z, x, { tint: t });
  for (const [x, z] of [[-1.1, -3.5], [-4.9, -3.5]]) M.dyn('jar', x, 0, z, 0, { s: 0.8 });
  M.place(PF.smCart(), 13.8, 0, 9.4, 0.5); M.place(PF.efcVlNotice(), 0.4, 0, 11.3, Math.PI);
  // the machine gun's nest looks down the street both ways
  for (const [x, z, l, r] of [[12, -3.2, 4, 0], [9.8, -5.2, 3, Math.PI / 2], [14.4, -5.2, 3, Math.PI / 2]]) sandbagWall(x, z, l, r, { deep: 2, rows: 5, ground: gy0 });
  M.place(PF.efcVlGun(), 12, 0.98, -3.2, 0); M.place(PF.efcLcAmmo(), 13, 0, -6.0, 0.2);
  efcLcFlag(8.6, -9.4); for (const [x, z, r] of [[-9.8, -2.2, 0], [17.8, 6.2, Math.PI], [2.2, 13.2, Math.PI / 2]]) M.place(PF.lampPost(true), x, gy0(x, z), z, r);
  efcLcVehicle(PF.truck('army'), 22, 7.0, Math.PI / 2 + 0.04, { tint: [0.34, 0.37, 0.31] }, 1.4, 3.6); efcLcVehicle(PF.car('offroad'), -14.5, -3.4, Math.PI / 2 - 0.08, { tint: [0.34, 0.37, 0.31] });
  // what they put across the street at both ends of the village; cleared once the place is yours to defend (98d)
  if (!EFC_DEF.built) for (const [x, z] of [[-42, 0.2], [-46, 3.9], [46, 3.8], [50, 0.2]]) { const y = gy0(x, z), t = z + (z < EFC_VL.street ? -0.8 : 0.8); M.place(PF.jersey(3), x, y, z, Math.PI / 2); WORLD.col({ x0: x - 1.45, x1: x + 1.45, y0: y - 0.2, y1: y + 0.87, z0: z - 0.28, z1: z + 0.28 }, 'concrete'); M.dyn('tire', x + 0.9, gy0(x + 0.9, t), t, 0.4); }
  sandbagWall(-41, 6.6, 3.6, 0, { deep: 2, rows: 5, ground: gy0 }); sandbagWall(45, -1.9, 3.6, 0, { deep: 2, rows: 5, ground: gy0 });
}
/* ---------- The houses: all open, all furnished ---------- */
function efcVlHouses() {
  const M = DECOR, T = EFC_LC_TINT;
  efcVlSchool(-6.5, -19.4, 0);
  efcVlChurch(-3.5, 27, 2);
  efcLcTavern(15.9, 20.4, 2, { tint: T.lime[0], shutter: T.shutter[0], seed: 62 });
  efcLcCottage(-17.5, 11, 1, { tint: T.lime[2], shutter: T.shutter[1], seed: 63 });
  efcLcFarmhouse(-33, 12.4, 2, { key: 'stone', upper: T.lime[1], shutter: T.shutter[4], seed: 64 });
  efcLcFarmhouse(-28, -9.6, 0, { tint: T.lime[3], shutter: T.shutter[2], seed: 65 });
  efcLcFarmhouse(33, 14.4, 2, { key: 'stone', upper: T.lime[0], shutter: T.shutter[0], seed: 66 });
  efcLcCottage(32, -9, 0, { tint: T.lime[4], kit: 'billet', shutter: T.shutter[3], seed: 67, flat: true });
  efcLcCottage(16.5, -18.5, 3, { tint: T.lime[0], shutter: T.shutter[4], seed: 68 });
  efcLcCottage(15, 40, 3, { tint: T.lime[1], shutter: T.shutter[1], seed: 69, kit: 'store' });
  efcLcCottage(-8, 46, 1, { key: 'stone', seed: 70 });
  efcLcBarn(17, -33, 3, { seed: 71 }); // the winery
  for (const [x, z, r] of [[12.4, -38.6, 0.2], [20, -39.6, 1.6]]) { M.place(PF.efcLcCasks(), x, reliefFlat(x, z, 1, 0.8), z, r); efcLcKeep(x, z, 1.6); }
  const y = reliefFlat(47, 16, 2, 2); M.place(PF.efcLcMast(12), 47, y, 16, 0); M.place(PF.generator(), 44.4, y, 17, 0, { tint: [0.36, 0.4, 0.33] }); efcLcKeep(46, 16, 3.6);
}
/* ---------- The school yard: wall, swing, a hopscotch, the depot's overflow ---------- */
function efcVlYard() {
  const M = DECOR;
  efcLcStoneWall([[-14.4, -14], [-14.4, -9.3], [-8.4, -9.3]], 0.9); efcLcStoneWall([[-4.6, -9.3], [1.6, -9.3], [1.6, -14]], 0.9);
  M.save().color([0.9, 0.88, 0.82]); M.cls = 1; for (let i = 0; i < 7; i++) for (const s of i === 2 || i === 5 ? [-0.25, 0.25] : [0]) { const x = -1.6 + s, z = -13.6 + i * 0.5, y = gy0(x, z) + 0.02, e = 0.03; for (const [a, b, c, d] of [[-0.24, 0.24, -0.24, -0.24 + e], [-0.24, 0.24, 0.24 - e, 0.24], [-0.24, -0.24 + e, -0.24, 0.24], [0.24 - e, 0.24, -0.24, 0.24]]) M.quad('paint', [x + a, y, z + c], [x + b, y, z + c], [x + b, y, z + d], [x + a, y, z + d], [0, 1, 0]); } M.restore();
  M.place(PF.efcVlSwing(), -12.3, reliefFlat(-12.3, -11.6, 0.9, 1.6), -11.6, 0); efcLcKeep(-12.3, -11.6, 2.2);
  for (const [x, z, r] of [[-3.4, -14, 0], [-10, -13.9, 0.05]]) M.place(PF.efcLcAmmo(), x, gy0(x, z), z, r);
}
/* ---------- Gardens, vineyards and fields ---------- */
function efcVlCountry() {
  const M = DECOR, T = EFC_LC_TINT;
  efcVlVines(-61, -17, -59, -31, [-49, -48, -34, -33]);
  efcVlVines(-62, -42, -26, -12, []);
  efcLcStoneWall([[-14, -29], [-14, -60]]); efcLcStoneWall([[-62, -28.4], [-24, -27.4]]); // round the vineyard
  // Partisan's garden walls
  efcLcStoneWall([[-41, 5.8], [-41, 24], [-29.4, 24]]); efcLcStoneWall([[-26.6, 24], [-13, 24], [-13, 19]]); efcLcStoneWall([[-38, -3.4], [-38, -20], [-30, -20]]); efcLcStoneWall([[-26, -20], [-18, -20], [-18, -16.6]]);
  efcLcStoneWall([[42, 7], [42, 26], [31.4, 26]]); efcLcStoneWall([[28.6, 26], [24, 26], [24, 17]]); efcLcStoneWall([[41.6, -3], [41.6, -19], [24, -19]]); efcLcStoneWall([[1.4, 40], [1.4, 60]]); efcLcStoneWall([[22, 33], [22, 54]]);
  efcLcStoneWall([[10.6, -25], [23, -25]]); efcLcStoneWall([[26, -30], [60, -31]]);
  efcLcRuin(-46, 45, 1, 4); efcLcRuin(50, -20, 0, 6);
  // gardens: washing, a cart, wood, jars, fig trees
  for (const [x, z, r] of [[-36, 21, 0.1], [36, 22.4, 0]]) { M.place(PF.efcLcClothesline(), x, reliefFlat(x, z, 2, 1), z, r); efcLcKeep(x, z, 2.2); }
  for (const [x, z] of [[-24, 20.6], [-34.6, -17.4], [27, 23], [38.6, -16], [10.8, 34]]) efcLcTree(PF.cyFig(4, 2), x, z, 1.5);
  M.place(PF.woodpile(2.4, 1.2, 0.5), -22.2, gy0(-22.2, -17.8), -17.8, 0); efcLcKeep(-22.2, -17.8, 1.6); M.place(PF.efcLcTrough(), 24, gy0(24, -28), -28, 0); efcLcKeep(24, -28, 1.4);
  M.place(PF.wheelbarrow(), -20, gy0(-20, -30), -30, 0.6); efcLcKeep(-20, -30, 1.2);
  for (const [x, z] of [[-19, -28.8], [-18.4, -29.2], [-18.8, -29.7]]) M.dyn('crate', x, gy0(x, z), z, x, { s: 0.5 });
  for (const [x, z, k] of [[-22.6, 6.6, 0], [-22.3, 7.2, 1], [27, -4.6, 0], [21.8, -13.2, 1]]) M.dyn('jar', x, gy0(x, z), z, k);
  M.dyn('bicycle', 10.4, gy0(10.4, 13.2), 13.2, 0.4); efcLcVehicle(PF.car('hatch'), 26.5, -2.8, Math.PI / 2, { tint: [0.6, 0.55, 0.42] }); efcLcVehicle(PF.car('sedan', { wreck: true }), 58, -6, 0.7, { tint: null });
  for (const [x, z, h] of [[-9.6, 20, 9], [-9.8, 32, 10], [3, 33.6, 9], [-20, 20, 8], [43.6, 28, 9]]) efcLcCypress(x, z, h);
  for (const [x, z] of [[-14, 30], [-20, 34], [-28, 30], [22, -8], [-46, -7], [48, 8], [52, 24], [-50, 12], [12, -46], [-2, -34], [-4, -46], [26, 52]]) efcLcOlive(x, z);
  for (const [x, z] of [[-60, 18], [60, -34], [34, 62], [-22, 62], [62, 26]]) efcLcPine(x, z, 9);
  for (const [x, z, s] of [[-40, -30.4, 2], [-10, -34, 2.2], [-6, -52, 2.8], [22, -52, 2.6], [40, -28, 2.6], [58, 12, 2.8], [28, 46, 2.4], [-26, 44, 2.8], [-34, 62, 2.6], [-60, 8, 2.6], [-54, -7, 2.2], [10, 58, 2.2], [60, -48, 3], [-18, 54, 2.2]]) efcLcOutcrop(x, z, s);
  efcLcFence([[27, -34], [27, -44], [44, -44]]); for (const [x, z] of [[31, -38], [36, -41]]) M.place(PF.hayBale(), x, gy0(x, z), z, x);
  efcLcPoles([[-68, 7.4], [-44, 7.2], [-10.6, 12.8], [9.6, 13.6], [44.6, 6.4], [68, 7.2]]);
}

/* ---------- Raid data ---------- */
const EFC_VL_INSERTS = [[-61, 61, -1, 0], [61, 60, 0, 1], [61, -60, 1, 0], [-28, -65, 0, -1], [24, -65, 0, -1]];
const EFC_VL_RAID = {
  inserts: [], // filled by the build (efcLcHut)
  extracts: [
    { id: 'x0', name: 'Vineyard track', x: -65, z: -36, r: 4.5, openAt: 0 },
    { id: 'x1', name: 'South lane', x: 8.4, z: 65.5, r: 4.5, openAt: 0 },
    { id: 'x2', name: 'East road', x: 66, z: 2, r: 4.5, openAt: 600 },
  ],
  containers: [
    // the ruin first (tests stand the player at container 0, away from the post)
    ['crate', 'crate', -45.8, 44], ['bag', 'bag', 50.1, -20.3],
    // the school: weapons in the store and the yard
    ['crate', 'weapons', -11.6, -17.6], ['crate', 'weapons', -10.4, -21.8], ['crate', 'weapons', -7.6, -12.6], ['locker', 'locker', -6.4, -22.4], ['crate', 'medical', -1.4, -22.2],
    // the square and the kafeneio
    ['crate', 'crate', 11.2, -5.6], ['bag', 'bag', -6.4, -5.8], ['bag', 'bag', 17.4, 18.2], ['crate', 'crate', 12.2, 21.4],
    // the church
    ['crate', 'medical', -3.4, 30.8], ['bag', 'bag', -6.7, 23.4],
    // the houses
    ['bag', 'bag', -19, 9.6], ['locker', 'locker', -33.7, 13.4, 2.85], ['crate', 'crate', -31, 14.4], ['bag', 'bag', -27, -8.4, 2.85], ['crate', 'medical', -29.6, -10.4], ['locker', 'locker', 32.6, 13.2, 2.85], ['bag', 'bag', 34, 15.6],
    ['locker', 'locker', 33.3, -9.6], ['bag', 'bag', 17.6, -19.4], ['crate', 'crate', 16.5, 39.4], ['bag', 'bag', -9, 45],
    // the winery, the vineyard
    ['crate', 'crate', 17.4, -31.6], ['crate', 'crate', 19, -35.4], ['bag', 'bag', -33.5, -45], ['crate', 'crate', -48.5, -34],
  ].map(([kind, table, x, z, up], i) => ({ kind, table, x, z, up: up || 0, yaw: ((i * 2.39996) % 6.283) })),
  guards: [
    { x: -6.5, z: -11.6, r: 9, n: 3, elite: true }, // the school
    { x: 8.4, z: -1.6, r: 9, n: 2, elite: false }, // the square, round the machine gun
    { x: -26, z: 2.6, r: 8, n: 2, elite: false }, // the west street
    { x: 34, z: 3.4, r: 8, n: 2, elite: false }, // the east street
    { x: 6, z: 34, r: 8, n: 2, elite: false }, // the lane behind the church
  ],
  rule: { post: 40, extract: 40 },
};
const EFC_VL_POI = [
  [4, 0, -1.5, 'M'], [-3, 0, 5, 'M'], [12, 0, 2, 'M'], [-6.5, 0, -12, 'M'], [-6.5, 0, -18, 'M', 1], [-3.5, 0, 14, 'M'], [-3.5, 0, 25, 'M', 1], [15.5, 0, 14, 'E'], [15.3, 0, 19, 'E', 1], [6, 0, 30, 'M'], [6, 0, -26, 'M'], [-24, 0, 2, 'L'], [-38, 0, 2, 'L'],
  [-33, 0, 12, 'L', 1], [-28, 0, -9, 'L', 1], [-25, 0, 20, 'L'], [30, 0, 2, 'E'], [33, 0, 14, 'E', 1], [44, 0, 3, 'E'], [15, 0, -33, 'M', 1], [-20, 0, -26, 'L'], [-48.5, 0, -46, 'L'], [-33.5, 0, -40, 'L'], [40, 0, -34, 'E'], [6, 0, 50, 'M'], [-40, 0, 36, 'L'],
];
MAP_DEFS.village = efcLmDef({
  bounds: { x0: -70, x1: 70, z0: -70, z1: 70 },
  relief: { fn: efcVlHeight, pad: 32 },
  art: { cam: [-13, 4.5, 2.4], look: [8, 2.4, 6], fov: 60 },
  build() { efcVlLevel(); },
  spawns: [[-34, 3], [-31, 3], [-28, 3], [-25, 3], [29, 3], [31, 3], [34, 3], [37, 3], [-34, 1], [-31, 1], [31, 1], [37, 1]],
  poi: EFC_VL_POI,
  dom: [[-6, -12], [4, -1], [32, 3]],
  lane: (x) => (x < -16 ? 'L' : x > 20 ? 'E' : 'M'),
  sniper: [-33, 2.9, 11],
  zones: [
    ['School', -15, 2, -26, -9], ['Square', -9, 17, -8, 12], ['Church', -12, 3, 13, 36], ['Tavern', 9, 23, 12, 26], ['West street', -42, -12, -20, 24], ['East street', 22, 46, -20, 26],
    ['Winery', 8, 26, -42, -26], ['Vineyard', -64, -14, -66, -26], ['South lane', -14, 24, 34, 62], ['Olive grove', -64, -26, 26, 66], ['Fields', 24, 66, -66, -26],
  ],
  efc: EFC_VL_RAID,
});
MAPS.push({ id: 'village', name: 'Vineyard village', tag: 'Occupied village', ok: true, campaignOnly: true, desc: 'A village of vines round a well. The Occupier keeps his weapons in the school.' });
CLOTH_BREEZE.village = [0.8, 0.5, 3.0];

/* Two villages share this ground: the loading screen names the one you go to */
{
  const f0 = EFC.services['load:screen'];
  efcProvide('load:screen', (m) => {
    const r = f0(m), n = m && m.id === 'village' && EFC_VL_TOWNS[(EFC_LOYA_RAID.op || {}).region], el = n && typeof document !== 'undefined' && document.getElementById('mlName');
    if (el) el.textContent = n;
    return r;
  });
}
const EFC_VL_TOWNS = { myrtia: 'Myrtia', vrisi: 'Vrisi' };
