/* LoYa mission map "Kastri outpost" (id 'outpost'): an Occupier outpost on the island's dry uplands, for the 'outpost' operation.
   140 m square (x, z in -70..70). Middle: the walled compound (gabion walls, south gate, a breach in the north wall, a side door west and
   east) with the HQ hall (the elite post and the weapons), the barracks, the motor pool (trucks and a parked APC), the comms corner and
   two watchtowers. East: an abandoned hamlet the Occupier uses as billets. West: the olive grove and its pump house. North: terraces
   and field walls. Hidden inserts: shepherd's huts near the edge. Built with Claudov's kit (94-efc-loya-mapkit.js). */
const EFC_OP = { gate: [-3, 3], wall: { x0: -26, x1: 26, z0: -22, z1: 22, t: 1.2 } };

function efcOpLevel() {
  EFC_LM.R = rngOf(9401);
  SR.rng = rngOf(9403);
  efcOpCompound();
  efcOpHq();
  efcOpBarracks();
  efcOpMotorPool();
  efcOpHamlet();
  efcOpGrove();
  efcOpCountry();
  EFC_OP_RAID.inserts = EFC_OP_INSERTS.map(([x, z, dx, dz]) => efcLmHut(x, z, dx, dz));
  efcLmHills(230, 330, 22, 9405);
  efcOpGround();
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
  M.save().color([0.85, 0.18, 0.14]).local(1); M.boxB('paint', -3, 3.4, 0.92, 1.04, W.z0 - 0.4, W.z0 - 0.2); M.restore(); // the red arm
  for (const [x, z] of [[-2.5, -31], [2.5, -36]]) { M.place(PF.jersey(4), x, 0, z, Math.PI / 2, { nocol: true }); WORLD.col({ x0: x - 1.95, x1: x + 1.95, y0: 0, y1: 0.87, z0: z - 0.3, z1: z + 0.3 }, 'concrete'); }
  // watchtowers: north-east (stair down to the west) and south-west (stair down to the east)
  efcLmTower(22, 18, 3.6, 3.6, -1); efcLmTower(-22, -18, 3.6, 3.6, 1);
  // the Occupier flag by the HQ: grey pole, red cloth with a black bar
  box('steel', -0.08, 0.08, 0, 8, 1.92, 2.08, { tint: CLV_TINT.steel, m: 'metal' });
  M.save().color([0.66, 0.12, 0.1]).local(1); M.cls = 1; M.boxB('paint', 0.08, 2.2, 6.4, 7.8, 1.98, 2.02); M.color([0.08, 0.08, 0.08]); M.boxB('paint', 0.08, 2.2, 6.95, 7.25, 1.975, 2.025); M.restore();
  // lamp posts along the inner road
  for (const [x, z] of [[-4, -16], [4, 0], [-4, 16]]) M.place(PF.lampPost(), x, 0, z, x < 0 ? Math.PI / 2 : -Math.PI / 2);
}
/* HQ hall (the elite post): corrugated hall with a south door and a west door, tables and lockers inside */
function efcOpHq() {
  clvHall(4, 20, 4, 16, { h: 4, tint: [0.44, 0.47, 0.42], ops: { s: [{ a0: 10.5, a1: 12.5, b0: 0, b1: 2.6 }], w: [{ a0: 9, a1: 11, b0: 0, b1: 2.6 }, { a0: 13, a1: 14.5, b0: 1.1, b1: 2.0 }] } });
  clvBench(8, 14.5, 0); clvBench(15, 14.5, 0); clvBench(12, 5.5, 0, 0, 1.6, 0.8);
  clvLockers(19.2, 8, -Math.PI / 2, 3);
}
/* Barracks hall: bunks (benches) along the walls, south and east doors */
function efcOpBarracks() {
  clvHall(-22, -6, 6, 18, { h: 3.6, tint: [0.5, 0.52, 0.46], ops: { s: [{ a0: -15, a1: -13, b0: 0, b1: 2.4 }], e: [{ a0: 11, a1: 13, b0: 0, b1: 2.4 }] } });
  for (const x of [-19.5, -16, -12.5, -9]) clvBench(x, 16.8, 0, 0, 1.9, 0.9);
  clvLockers(-21.2, 10, Math.PI / 2, 3);
}
/* Motor pool (south-east): two trucks, the parked APC, fuel drums; comms corner (south-west): mast, generator, tents */
function efcOpMotorPool() {
  const M = DECOR;
  efcLmTruck(8, -12, 0); efcLmTruck(14.5, -12, 0);
  efcLmApc(21, -11, 0);
  for (const [x, z] of [[6, -19], [7, -19.2], [8, -19]]) { M.place(PF.barrel(), x, 0, z, 0); WORLD.col({ x0: x - 0.35, x1: x + 0.35, y0: 0, y1: 0.9, z0: z - 0.35, z1: z + 0.35 }, 'metal'); }
  M.place(PF.generator(), -12, 0, -10, 0); WORLD.col({ x0: -12.9, x1: -11.1, y0: 0, y1: 1.1, z0: -10.6, z1: -9.4 }, 'metal');
  M.place(PF.antenna(), -16, 0, -8, 0); WORLD.col({ x0: -16.3, x1: -15.7, y0: 0, y1: 6, z0: -8.3, z1: -7.7 }, 'metal');
  for (const [x, z] of [[-18, -14], [-10, -16]]) { M.place(PF.tent(), x, 0, z, 0, { nocol: true }); WORLD.col({ x0: x - 1.6, x1: x + 1.6, y0: 0, y1: 1.8, z0: z - 1.2, z1: z + 1.2 }, 'canvas'); }
  sandbagWall(-6, 2, 3, Math.PI / 2); sandbagWall(0, -6, 4, 0);
}
/* The hamlet east of the compound: limewashed houses, a stone ruin, a street with a parked truck */
function efcOpHamlet() {
  efcLmHouse(34, 42, 14, 22, 5.5, 'sw', false); efcLmHouse(50, 58, 8, 16, 6, 'sw', false); efcLmHouse(36, 44, -14, -6, 5, 'nw', true);
  efcLmHouse(52, 60, -10, -2, 5.5, 'nw', false);
  efcLmRuin(48, 24, 6, 4, 2.2); efcLmRuin(60, 26, -4, -5, 1.8);
  efcLmTruck(46, -8, Math.PI / 2);
  clvBench(40.5, 12.6, 0); clvLockers(57.2, 0, -Math.PI / 2, 2);
  for (const [x, z] of [[33, 8], [62, 18], [44, 30], [56, 24]]) efcLmOlive(x, z, 1.1);
  efcLmCypress(32, -16, 8); efcLmCypress(61, -12, 7);
}
/* The olive grove west, in rows, and its stone pump house */
function efcOpGrove() {
  for (let x = -62; x <= -32; x += 7) for (let z = -48; z <= -8; z += 7) if (!(x > -46 && x < -34 && z > -30 && z < -16)) efcLmOlive(x + EFC_LM.R.range(-1, 1), z + EFC_LM.R.range(-1, 1), EFC_LM.R.range(0.9, 1.2));
  efcLmHouse(-44, -38, -30, -25, 3.4, 'ne', true);
  sandbagWall(-35, -18, 3, Math.PI / 2);
  efcLmFieldWall(-64, -32, -51, -50.4); efcLmFieldWall(-31.6, -31, -50, -30);
}
/* The open country: terraces and field walls north, rocks, scrub, the road south, a burnt car */
function efcOpCountry() {
  const R = EFC_LM.R;
  efcLmFieldWall(-50, -20, 34, 34.6); efcLmFieldWall(-10, 30, 36, 36.6); efcLmFieldWall(10, 40, 48, 48.6); efcLmFieldWall(-44, -20, 50, 50.6);
  efcLmFieldWall(36, 36.6, 34, 60); efcLmFieldWall(-34, -33.4, 8, 30);
  for (const [x, z, w, h] of [[-26, 42, 3, 2], [22, 56, 4, 2.4], [-8, 54, 2.6, 1.8], [40, -36, 3.4, 2.2], [24, -44, 2.6, 1.6], [-28, -50, 3, 2], [56, -30, 3.2, 2.4],
    [-50, 0, 3, 1.8], [-56, 34, 4, 2.6], [10, -56, 2.6, 1.6], [48, 44, 3.2, 2.2], [-12, -40, 2.4, 1.5], [30, -24, 2.2, 1.4]]) efcLmRock(x, z, w, h, w * 0.9);
  for (let i = 0; i < 60; i++) { const x = R.range(-68, 68), z = R.range(-68, 68); if (Math.abs(x) < 30 && Math.abs(z) < 26) continue; efcLmBush(x, z, R.range(0.7, 1.4)); }
  car(-7, -50, 0.3, [0.3, 0.28, 0.26], true, 'sedan');
  for (const [x, z] of [[-16, 30], [18, 30], [-40, 44], [28, -58]]) efcLmCypress(x, z, 6.5);
}
function efcOpGround() {
  efcLmGround((sp) => {
    sp.rect(0, -3.5, 3.5, -80, -22, 0.4, 1, 0.6); // the road to the gate
    sp.rect(1, -26, 26, -22, 22, 0.5, 1, 0.8); // the compound's gravel
    sp.rect(1, 26, 62, -5, 1, 0.4, 0.9, 0.6); // the hamlet street
    sp.rect(1, 44, 48, -16, 24, 0.4, 0.9, 0.6);
    for (const [x, z, r] of [[-40, 40, 14], [20, 44, 12], [-50, -30, 18], [50, -40, 12], [-10, -56, 10], [56, 50, 10]]) sp.disc(2, x, z, r, 3, 0.8, 2);
  });
}

/* ---------- Raid data (docs/contracts/CONTRACT.md, MapData) ---------- */
/* Hidden inserts: shepherd's huts near the edge, door facing out (efcLmHut), [x, z, door x, z]; 40 m from every post and extract (rule) */
const EFC_OP_INSERTS = [[-60, 60, -1, 0], [60, 60, 0, 1], [60, -60, 1, 0], [-60, -60, 0, -1], [-63, 24, -1, 0]];
const EFC_OP_RAID = {
  inserts: [], // filled by the build (efcLmHut returns each insert point)
  extracts: [
    { id: 'x0', name: 'Goat track', x: 0, z: 66, r: 4.5, openAt: 0 },
    { id: 'x1', name: 'Dry riverbed', x: 66, z: -12, r: 4.5, openAt: 0 },
    { id: 'x2', name: 'South road', x: -14, z: -66, r: 4.5, openAt: 600 },
  ],
  containers: [
    // the hamlet, first (tests stand the player at container 0, away from the compound)
    ['crate', 'crate', 47, 18.5], ['bag', 'bag', 41, 11.6], ['locker', 'locker', 56.4, 2], ['crate', 'medical', 49.5, -3.5], ['bag', 'bag', 33.5, -8],
    // HQ: the elite post, the best loot
    ['crate', 'weapons', 6, 12], ['crate', 'weapons', 17, 12], ['crate', 'weapons', 15, 7.5], ['locker', 'locker', 18.6, 10.5], ['crate', 'medical', 6, 6],
    // barracks
    ['locker', 'locker', -20.6, 13.5], ['bag', 'bag', -17.5, 15.2], ['bag', 'bag', -10.5, 15.2], ['crate', 'crate', -8, 8],
    // motor pool and comms
    ['crate', 'crate', 11.2, -17], ['crate', 'crate', 18, -18], ['bag', 'bag', -14, -12.5], ['crate', 'medical', -20.5, -10], ['crate', 'crate', -3, -12],
    // the towers' feet, the gate
    ['bag', 'bag', 22.5, 12.5], ['crate', 'crate', -18.6, -20], ['crate', 'crate', 8, -26],
    // the grove pump house, the country
    ['crate', 'crate', -41, -23.6], ['bag', 'bag', -37, -32], ['crate', 'medical', -24, 40], ['bag', 'bag', 24, 54], ['crate', 'crate', 38, -34],
  ].map(([kind, table, x, z], i) => ({ kind, table, x, z, yaw: (i * 2.39996) % 6.283 })),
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
  art: { cam: [-6, 7, -58], look: [4, 2, -10], fov: 55 },
  build() { efcOpLevel(); },
  spawns: [[-12, 62], [-9, 62], [-6, 62], [-3, 62], [3, 62], [6, 62], [9, 62], [12, 62], [-12, 65], [-6, 65], [6, 65], [12, 65]],
  poi: EFC_OP_POI,
  dom: [[12, 1], [47, 3], [-38, -22]],
  lane: (x) => (x < -26 ? 'L' : x > 26 ? 'E' : 'M'),
  sniper: [22, 3.6, 18],
  zones: [
    ['HQ', 4, 20, 4, 16], ['Barracks', -22, -6, 6, 18], ['Motor pool', 4, 26, -22, -4], ['Comms', -26, -4, -22, -4], ['Gate', -8, 8, -40, -22],
    ['Compound', -26, 26, -22, 22], ['Hamlet', 30, 64, -16, 30], ['Olive grove', -66, -30, -52, -6], ['Terraces', -60, 60, 30, 70], ['South road', -20, 20, -70, -40],
  ],
  efc: EFC_OP_RAID,
});
MAPS.push({ id: 'outpost', name: 'Kastri', tag: 'Occupier outpost', ok: true, campaignOnly: true, desc: 'A walled Occupier outpost in the dry uplands, with its billets in the old hamlet.' });
CLOTH_BREEZE.outpost = [0.9, 0.3, 3.2];
