/* Elatos ridge, the raid: hidden starts, ways out, loot, Occupier posts, and the menu entry (layout: 94e3, checks: test-loya-elatos.mjs) */
{
  const h = (x, z) => efcElH(x, z), F = EFC_EL_F, F2 = EFC_EL_F + 3;
  MAP_DEFS.elatos.efc = {
    // each start faces an open flank of its boulder screen (efcElRockwork), not the rock
    inserts: [[-64, -66, 0.8, -0.5], [12, -71, 1, -0.1], [71, -20, 0, -1], [-64, 62, 0.7, 0.7]].map(([x, z, dx, dz]) => { const l = hyp(dx, dz); return { x, z, yaw: Math.atan2(dx, dz), line: [-dx / l, -dz / l] }; }),
    extracts: [
      { id: 'x0', name: 'Valley track', x: 74, z: -56.4, r: 4, openAt: 0 },
      { id: 'x1', name: 'Stream path', x: -74, z: 6, r: 4, openAt: 0 },
      { id: 'x2', name: 'Ridge gap', x: 21, z: 74, r: 4, openAt: 600 },
    ],
    containers: [
      // headquarters: armoury and commander's room
      ['crate', 'weapons', 17.4, F, 29.0], ['crate', 'weapons', 18.9, F, 35.0], ['locker', 'locker', 16.0, F, 33.2], ['crate', 'weapons', 16.6, F2, 34.6], ['locker', 'locker', 12.6, F2, 28.7], ['bag', 'bag', 9.0, F2, 32.6],
      // bunkhouse, radio hut, garage, yard
      ['locker', 'locker', 31.0, F, 17.2], ['locker', 'locker', 25.7, F, 16.1], ['bag', 'bag', 28.4, F, 17.0], ['crate', 'medical', 27.0, F, 34.8], ['locker', 'locker', 26.7, F, 30.8], ['crate', 'crate', -3.2, F, 35.4], ['crate', 'crate', 24.6, 3.6, 29.4], ['crate', 'medical', 6.9, 3.6, 12.4], ['crate', 'crate', -10.6, 3.6, 28.6],
      // sawmill and its office
      ['crate', 'crate', -18.6, 0.5, -46.3], ['crate', 'crate', -9.2, 0.5, -43.4], ['locker', 'locker', -4.8, 0.57, -42.4], ['bag', 'bag', -2.0, 0.57, -46.3],
      // cabin, shepherd's hut, forester's house
      ['locker', 'locker', -49.0, 4.25, 39.4], ['bag', 'bag', -43.2, 4.25, 36.6], ['crate', 'medical', 49.8, 2.65, 5.0], ['bag', 'bag', 54.4, 2.65, 1.6], ['locker', 'locker', 38.2, 1.45, -20.6], ['crate', 'medical', 36.0, 1.45, -17.4], ['bag', 'bag', 32.6, 1.45, -23.2],
      // lookout, roadblock, wayside
      ['crate', 'medical', 51.7, 8.2, 54.2], ['crate', 'crate', 45.6, 8.2, 57.0], ['crate', 'crate', 44.6, null, -40.4], ['crate', 'crate', 40.6, null, -44.0], ['bag', 'bag', -38.2, null, -2.6], ['bag', 'bag', -34.2, -0.36, -36.6],
    ].map(([kind, table, x, y, z], i) => ({ kind, table, x, y: y === null ? h(x, z) : y, z, yaw: (i * 2.39996) % 6.283 })),
    guards: [
      { x: 13.5, z: 24, r: 10, n: 3, elite: true }, // the headquarters and its yard
      { x: -8, z: 20, r: 9, n: 2, elite: false }, // the gate
      { x: -14, z: -40, r: 11, n: 2, elite: false }, // the sawmill
      { x: 43, z: -44, r: 10, n: 2, elite: false }, // the roadblock
      { x: 48, z: 52, r: 8, n: 2, elite: false }, // the lookout
      { x: -45, z: 30, r: 10, n: 2, elite: false }, // the hunter's cabin
    ],
    rule: { post: 30, extract: 30 },
  };
  const P = (l) => l.map(([x, z, lane, hold, y]) => (hold ? [x, y !== undefined ? y : h(x, z), z, lane, 1] : [x, y !== undefined ? y : h(x, z), z, lane]));
  MAP_DEFS.elatos.poi = P([
    [13.9, 27, 'M', 1, F2], [17.6, 32, 'M', 1, F], [11, 29.6, 'M', 1, F2], [6, 20, 'M'], [28.4, 20, 'E', 1, F], [28.6, 32.8, 'E', 1, F], [-1, 34, 'M', 1, F], [-8, 18.5, 'M', 1], [16.5, 11.6, 'M', 1, 6.6], [24, 12, 'E'],
    [-15, -41.4, 'M', 1], [-3, -44.4, 'M', 1, 0.57], [-24, -36, 'L'], [-6, -39, 'M'], [-46, 37.6, 'L', 1, 4.25], [-44, 30, 'L'], [52, 5, 'E', 1, 2.65], [51, -1, 'E'], [32, -20, 'E', 1, 1.45], [37, -19, 'E', 1, 1.45], [34, -28, 'E'],
    [47, 51, 'E', 1], [43, 38, 'E'], [44, -46, 'E', 1], [38, -45, 'E'], [58, -51, 'E'], [-36, 2, 'L'], [-24, 17, 'L'], [-20, -20, 'L'], [4, -4, 'M'], [-10, 56, 'L'], [26, 68, 'E'], [-64, 5, 'L'], [14, -31, 'M'],
  ]);
  MAP_DEFS.elatos.spawns = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) MAP_DEFS.elatos.spawns.push([-8 + i * 3.2 + (j % 2), -66 - j * 2.6]);
  MAP_DEFS.elatos.dom = [[13, 22], [-14, -38], [-45, 30]]; MAP_DEFS.elatos.mecha = [[4, 21], [-14, -30], [52, -46], [-30, 14]]; MAP_DEFS.elatos.sniper = [16.5, 6.6, 11.6];
}
MAPS.push({ id: 'elatos', name: 'Elatos ridge', tag: 'Mountain woods outpost', ok: true, desc: 'An Occupier outpost in the fir woods above the valley. One track up, and a forest that hides everyone.' });
CLOTH_BREEZE.elatos = [0.9, 0.3, 3.2];
if (typeof EFC_LOYA_OPS !== 'undefined') EFC_LOYA_OPS.elatos = {
  outpost: { post: 'elite', brief: 'Take the outpost on Elatos ridge. Their weapons are in the log headquarters' },
  depot: { post: 'elite', brief: 'Raid the armoury in the log headquarters' },
  checkpoint: { post: 3, brief: 'Break the roadblock on the forest track' },
  ambush: { post: 2, brief: 'Hit the Occupier detail at the sawmill' },
  column: { post: 3, brief: 'Stop their trucks at the roadblock on the forest track' },
};
