/* Raid data for Yantov's Classical Centre (Hortus, MAP_DEFS.floreal.efc; docs/contracts/CONTRACT.md MapData): inserts, posts, extracts, loot. */
/* The garden is a mirrored team map (76 x 100 m). Wardens hold the glasshouse plaza (elite post), the water garden's bridge, the fern
   ravine and the north lawn; the squads come in through the two east garden sheds, behind the maze, and the west ends of the two
   orangeries, out of sight of every post and of each other (checked by tools/dev/efc/test-yantov-centre.mjs). Ways out: the gate in the
   west wall by the south rose garden and the bamboo terrace above the ravine; the north-west gate opens late. The gates are painted by
   84g. line: where the squad mates line up behind the insert. */
const EFC_YV_CENTRE_RAID = {
  inserts: [
    { x: 31, z: -45.5, line: [-1, 0] }, // north-east shed
    { x: -9, z: 47, line: [1, 0] }, // south orangery, west end
    { x: 31, z: 45.5, line: [-1, 0] }, // south-east shed
    { x: -11, z: -47, line: [1, 0] }, // north orangery, west end
  ].map((p) => ({ ...p, yaw: Math.atan2(-p.x, -p.z) })), // facing the glasshouse
  extracts: [
    { id: 'x0', name: 'South-west gate', x: -35, z: 21, r: 3, openAt: 0 },
    { id: 'x1', name: 'Bamboo terrace', x: 34, y: 3.6, z: 0, r: 3, openAt: 0 },
    { id: 'x2', name: 'North-west gate', x: -35, z: -21, r: 3, openAt: 600 },
  ],
  containers: [
    // the glasshouse plaza and its back walks: the elite post, the best loot
    ['crate', 'weapons', -7, 5], ['crate', 'weapons', -7, -5], ['crate', 'weapons', 0, 8], ['locker', 'locker', -13, 9], ['crate', 'medical', -13, -9],
    // the Rock terrace and the bamboo terrace above the ravine
    ['bag', 'bag', 12.5, 3.6, 7], ['crate', 'weapons', 12.5, 3.6, -7], ['crate', 'medical', 32, 3.6, 9], ['locker', 'locker', 35, 3.6, -9], ['bag', 'bag', 30, 3.6, 0],
    // the water garden
    ['crate', 'crate', -26, 11], ['bag', 'bag', -34, -10], ['locker', 'locker', -22, -10],
    // the promenade and the lawns
    ['crate', 'crate', 6, 21], ['bag', 'bag', -6, -21], ['crate', 'medical', -30, 19], ['crate', 'crate', -30, -19], ['bag', 'bag', 22, 20], ['locker', 'locker', 22, -20],
    // the rose gardens
    ['crate', 'crate', -31, 31], ['crate', 'medical', -31, -31], ['bag', 'bag', -22, 31], ['locker', 'locker', -22, -31],
    // the flower beds and the maze's outer walk
    ['bag', 'bag', 11, 38.5], ['crate', 'crate', -11, -38.5], ['crate', 'crate', 18.5, 31], ['bag', 'bag', 18.5, -31], ['locker', 'locker', 36, 31], ['crate', 'crate', 36, -31],
    // the west sheds and the orangeries' east ends
    ['crate', 'crate', -28, 45.5], ['crate', 'medical', -28, -45.5], ['locker', 'locker', 10, 46], ['bag', 'bag', 10, -46],
  ].map(([kind, table, x, a, b], i) => ({ kind, table, x, ...(b === undefined ? { z: a } : { y: a, z: b }), yaw: (i * 2.39996) % 6.283 })),
  guards: [
    { x: 1, z: 1, r: 6, n: 3, elite: true }, // the glasshouse plaza
    { x: -21, z: 0, r: 6, n: 2, elite: false }, // the water garden, at the bridge
    { x: 22, z: 0, r: 8, n: 2, elite: false }, // the fern ravine
    { x: 14, z: -16, r: 6, n: 2, elite: false }, // the north lawn
  ],
  // a small map (100 m end to end): the hidden-insert distances it is checked at are the minimums (30 m)
  rule: { post: 30, extract: 30 },
};
if (typeof MAP_DEFS !== 'undefined' && MAP_DEFS.floreal && EFC_YV_CENTRE.on) MAP_DEFS.floreal.efc = EFC_YV_CENTRE_RAID;
