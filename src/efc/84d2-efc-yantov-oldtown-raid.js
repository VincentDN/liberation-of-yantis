/* Raid data for Yantov Old Town (Meltem, MAP_DEFS.meltem.efc; docs/contracts/CONTRACT.md MapData): inserts, posts, extracts, loot. */
/* The map is a mirrored team map (72 x 96 m). Wardens hold the church square (elite post), the two taverns on the waterfront and the
   upper lanes; the squads come in at the yards and the back lanes, north and south, out of sight of every post and of each other (found
   with tools/dev/efc/find-inserts.mjs, checked by tools/dev/efc/test-yantov-oldtown.mjs). Boats wait at the two boatyards; the one at
   the pier opens late, right in front of the taverns and the square. line: where the squad mates line up behind the insert. */
const EFC_YV_OLDTOWN_RAID = {
  inserts: [
    { x: 27, z: 33, line: [0, 1] }, // back lane behind the south terraces
    { x: 3.5, z: -45.5, line: [1, 0] }, // north yard
    { x: 3.5, z: 45.5, line: [1, 0] }, // south yard
    { x: 27, z: -33, line: [0, -1] }, // back lane behind the north terraces
  ].map((p) => ({ ...p, yaw: Math.atan2(-p.x, -p.z) })), // facing the church
  extracts: [
    { id: 'x0', name: 'South boatyard', x: -27.5, z: 35, r: 3.5, openAt: 0 },
    { id: 'x1', name: 'North boatyard', x: -27.5, z: -35, r: 3.5, openAt: 0 },
    { id: 'x2', name: 'Pier', x: -34, z: 0, r: 3.5, openAt: 600 },
  ],
  containers: [
    // the church square and the café: the elite post, the best loot
    ['crate', 'weapons', -13, 9], ['crate', 'weapons', -5, 6], ['crate', 'weapons', -14.4, 3], ['locker', 'locker', -5, -7.5], ['crate', 'medical', -13, -9], ['locker', 'locker', -14.5, -1],
    // the taverns and their roofs, the waterfront, the boatyards
    ['crate', 'medical', -20.5, 18], ['crate', 'medical', -20.5, -18], ['bag', 'bag', -19, 20], ['bag', 'bag', -19, -20], ['crate', 'crate', -19.5, 3.4, 16], ['crate', 'crate', -19.5, 3.4, -16],
    ['crate', 'crate', -24, 27], ['crate', 'crate', -24, -27], ['locker', 'locker', -20, 41], ['locker', 'locker', -20, -41], ['bag', 'bag', -27, 8], ['bag', 'bag', -27, -8],
    // the wells and the two rooftops over them
    ['crate', 'crate', -14, 38], ['crate', 'crate', -14, -38], ['bag', 'bag', -6, 32.5], ['bag', 'bag', -6, -32.5], ['crate', 'medical', -10, 3.4, 24], ['locker', 'locker', -10, 3.4, -24],
    // spring street, church lane
    ['bag', 'bag', -1, 20], ['bag', 'bag', -1.5, -20], ['locker', 'locker', 10, 11], ['crate', 'crate', 10, -11], ['crate', 'crate', 9, 26], ['bag', 'bag', 9, -26],
    // the upper lanes, the terraces
    ['crate', 'crate', 17, 20.5], ['locker', 'locker', 17, -20.5], ['bag', 'bag', 26.5, 12.5], ['crate', 'medical', 26.5, -12.5], ['crate', 'crate', 18, 3.4, 34], ['locker', 'locker', 18, 3.4, -34], ['crate', 'crate', 15, -1], ['bag', 'bag', 24.5, 0],
  ].map(([kind, table, x, a, b], i) => ({ kind, table, x, ...(b === undefined ? { z: a } : { y: a, z: b }), yaw: (i * 2.39996) % 6.283 })),
  guards: [
    { x: -8, z: 5, r: 11, n: 3, elite: true }, // the church square
    { x: -21, z: 12, r: 8, n: 2, elite: false }, // south tavern
    { x: -21, z: -12, r: 8, n: 2, elite: false }, // north tavern
    { x: 20, z: 0, r: 9, n: 2, elite: false }, // the upper lanes
  ],
  // a small map (96 m end to end): the hidden-insert distances it is checked at are the minimums (30 m)
  rule: { post: 30, extract: 30 },
};
if (typeof MAP_DEFS !== 'undefined' && MAP_DEFS.meltem && EFC_YV_OLDTOWN.on) MAP_DEFS.meltem.efc = EFC_YV_OLDTOWN_RAID;
