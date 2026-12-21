/* Raid data for the Yantov Suburbs (French Dream, MAP_DEFS.lotissement.efc; docs/contracts/CONTRACT.md MapData): inserts, posts, extracts, loot. */
/* A mirrored team map, 72 x 82 m. Wardens hold the show house on the south side (elite post), the north gardens, the turning circle and the
   street by the building site; the squads come in at the four corners of the two commons, behind the shrubs (found with
   tools/dev/efc/find-inserts.mjs, checked by tools/dev/efc/test-yantov-suburbs.mjs). line: where the squad mates line up. */
const EFC_YV_SUBURBS_RAID = {
  inserts: [
    { x: -34.5, z: 31.5, line: [0, 1] }, // south common, west end
    { x: 33.5, z: 39.5, line: [0, -1] }, // south common, east end
    { x: -33.5, z: -39.5, line: [0, 1] }, // north common, west end
    { x: 33.5, z: -39.5, line: [0, 1] }, // north common, east end
  ].map((p) => ({ ...p, yaw: Math.atan2(-p.x, -p.z) })), // facing the street
  extracts: [
    { id: 'x0', name: 'Hill street', x: -32.5, z: 0, r: 3.5, openAt: 0 },
    { id: 'x1', name: 'Footpath', x: 33, z: 0, r: 3.5, openAt: 0 },
    { id: 'x2', name: 'North common', x: 0, z: -37.5, r: 3.5, openAt: 600 },
  ],
  containers: [
    // the show house on the south side: the elite post, the best loot (garage, living room, upstairs)
    ['crate', 'weapons', -2, 14.3], ['crate', 'weapons', 3.5, 11.5], ['crate', 'weapons', 3, 2.6, 16.5], ['crate', 'medical', 2.5, 2.6, 11.5],
    // its twin across the street
    ['crate', 'crate', -2, -14.3], ['locker', 'locker', 3.5, -11.5], ['bag', 'bag', 3, 2.6, -16.5], ['crate', 'medical', 2.5, 2.6, -11.5],
    // the building sites
    ['crate', 'crate', -26.5, 12.5], ['locker', 'locker', -30, 2.75, 16], ['bag', 'bag', -28.5, 20.5], ['crate', 'crate', -26.5, -12.5], ['bag', 'bag', -30, 2.75, -16], ['locker', 'locker', -28.5, -20.5],
    // the gardens
    ['crate', 'crate', -12.5, 21.5], ['bag', 'bag', 2.5, 21.5], ['crate', 'medical', 16.5, 21.5], ['bag', 'bag', -12.5, -21.5], ['crate', 'crate', 2.5, -21.5], ['locker', 'locker', 16.5, -21.5],
    // front gardens, garage terraces, the street
    ['bag', 'bag', -14.5, 7.5], ['crate', 'crate', -9, 2.9, 13.5], ['locker', 'locker', 20.5, 2.9, 14.5], ['crate', 'medical', -14.5, -7.5], ['locker', 'locker', -9, 2.9, -13.5], ['crate', 'crate', 20.5, 2.9, -14.5],
    ['bag', 'bag', -16.5, -0.5],
    // the footpath and its playground
    ['bag', 'bag', 28.5, 15.5], ['crate', 'crate', 32.5, 25.5], ['crate', 'crate', 28.5, -15.5], ['bag', 'bag', 32.5, -25.5],
    // the commons
    ['crate', 'crate', -17.5, 30.5], ['bag', 'bag', 17.5, 30.5], ['bag', 'bag', -17.5, -30.5], ['crate', 'crate', 17.5, -30.5],
  ].map(([kind, table, x, a, b], i) => ({ kind, table, x, ...(b === undefined ? { z: a } : { y: a, z: b }), yaw: (i * 2.39996) % 6.283 })),
  guards: [
    { x: 2.5, z: 9, r: 12, n: 3, elite: true }, // the show house, south side
    { x: -10, z: -9, r: 9, n: 2, elite: false }, // the villas, north side
    { x: 20, z: -8, r: 9, n: 2, elite: false }, // the turning circle
    { x: -22, z: 4, r: 9, n: 2, elite: false }, // the street by the building site
  ],
  // a small map: the hidden-insert distances it is checked at are the minimums (30 m)
  rule: { post: 30, extract: 30 },
};
if (typeof MAP_DEFS !== 'undefined' && MAP_DEFS.lotissement && EFC_YV_SUBURBS.on) MAP_DEFS.lotissement.efc = EFC_YV_SUBURBS_RAID;
