/* Raid data for Yantov's Outskirts (Khamsin, MAP_DEFS.sable.efc; docs/contracts/CONTRACT.md MapData): inserts, posts, extracts, loot. */
/* The map is a mirrored team map (72 x 100 m). Wardens hold the covered market in the middle (elite post), the gateway on Long street,
   the container yard and Main street; the squads come in along the city road and the hill road, out of sight of every post and of each
   other (found with tools/dev/efc/find-inserts.mjs, checked by tools/dev/efc/test-yantov-hill.mjs). The way out in front of the wall gate opens late. line: where the squad mates line up behind the insert. */
/* An operation begins at the start nearest the market. Until 23 Dec 2026 (W126) that one stood 38 m from it, and since no enemy starts within 50 m of you
   (wardenStartR), all of them were sent to the gateway and ran back through the market as you came in. Keep every start 50 m or more from the market */
const EFC_YV_HILL_RAID = {
  inserts: [
    { x: -14.5, z: 49.5, line: [1, 0] }, // City road, west
    { x: 29, z: -48, line: [1, 0] }, // Hill road, east
    { x: -2.5, z: -49.5, line: [1, 0] }, // Hill road, middle, above Main street
    { x: -22, z: -42, line: [-1, 0] }, // Hill road, west
  ].map((p) => ({ ...p, yaw: Math.atan2(-p.x, -p.z) })), // facing the market
  extracts: [
    { id: 'x0', name: 'Balcony house', x: -18.5, z: 18, r: 3.5, openAt: 0 },
    { id: 'x1', name: 'Container yard', x: 26.5, z: -12.5, r: 3.5, openAt: 0 },
    { id: 'x2', name: 'Main street', x: 0, z: -14, r: 3.5, openAt: 600 },
  ],
  containers: [
    // the covered market and the footbridge: the elite post, the best loot
    ['crate', 'weapons', 9.5, -5.5], ['crate', 'weapons', 14.5, 0.5], ['crate', 'weapons', 17, 5.5], ['locker', 'locker', 4.5, 7.5], ['crate', 'medical', 4.5, -6.5], ['bag', 'bag', 4.5, 1],
    // the passages on either side of it
    ['crate', 'medical', 10.5, 16.5], ['locker', 'locker', 12.5, -16.5], ['bag', 'bag', 17.5, 15.5], ['crate', 'crate', 17.5, -15.5],
    // the container yard and the packing sheds
    ['crate', 'crate', 26.5, 7.5], ['locker', 'locker', 26.5, -5.5], ['bag', 'bag', 31.5, 14.5], ['crate', 'crate', 31.5, -14.5],
    ['crate', 'crate', 23.5, 32.5], ['crate', 'crate', 23.5, -30.5], ['crate', 'medical', 29.5, 25.5], ['locker', 'locker', 29.5, -23.5], ['bag', 'bag', 31.5, 37.5], ['bag', 'bag', 30.5, -37.5],
    // the balcony houses, ground floor and upstairs
    ['locker', 'locker', -23.5, 27.5], ['crate', 'crate', -23.5, -27.5], ['crate', 'medical', -22.5, -20.5], ['bag', 'bag', -15.5, 3.5, 26.5], ['crate', 'crate', -15.5, 3.5, -26.5], ['locker', 'locker', -24.5, 3.5, 21.5], ['bag', 'bag', -24.5, 3.5, -21.5],
    // Long street, the alley
    ['crate', 'crate', -28.5, 2.5], ['bag', 'bag', -25.5, -4.5], ['bag', 'bag', -29.5, 32.5], ['locker', 'locker', -32.5, -36.5], ['crate', 'medical', -9.5, 15.5], ['bag', 'bag', -12.5, -15.5],
    // Main street
    ['crate', 'crate', -4.5, 35.5], ['bag', 'bag', -2.5, -35.5], ['bag', 'bag', 3.5, 24.5], ['locker', 'locker', 4.5, -24.5],
  ].map(([kind, table, x, a, b], i) => ({ kind, table, x, ...(b === undefined ? { z: a } : { y: a, z: b }), yaw: (i * 2.39996) % 6.283 })),
  guards: [
    { x: 13, z: 3, r: 9, n: 3, elite: true }, // the covered market
    { x: -30, z: 1, r: 9, n: 2, elite: false }, // the gateway on Long street
    { x: 28, z: 0.5, r: 8, n: 2, elite: false }, // the container yard
    { x: 0, z: 15, r: 9, n: 2, elite: false }, // Main street, under the wall gate
  ],
  // a small map (100 m end to end): the hidden-insert distances it is checked at are the minimums (30 m)
  rule: { post: 30, extract: 30 },
};
if (typeof MAP_DEFS !== 'undefined' && MAP_DEFS.sable && EFC_YV_HILL.on) MAP_DEFS.sable.efc = EFC_YV_HILL_RAID;
