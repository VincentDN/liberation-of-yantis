/* Raid data for Yantov's Quarry Outskirts (Tephra, MAP_DEFS.tephra.efc; docs/contracts/CONTRACT.md MapData): inserts, posts, extracts, loot. */
/* The map is a mirrored team map (64 x 124 m). Wardens hold the mill hall (elite post), the works square and the two truck parks. The
   squads come in inside the bunkhouses and generator rooms at the back of the two yards, one room each, out of sight of every post and of
   each other (found with tools/dev/efc/find-inserts.mjs, checked by tools/dev/efc/test-yantov-quarry.mjs). Ways out: along the water main
   in the south-west, by the mill yard in the north-east; the works square opens late, under a post. line: where the squad mates line up. */
const EFC_YQ_RAID = {
  inserts: [
    { x: -26.5, z: 57.5, line: [1, 0] }, // south bunkhouse
    { x: 27.5, z: -57.0, line: [-1, 0] }, // north generator room
    { x: 27.5, z: 57.0, line: [-1, 0] }, // south generator room
    { x: -26.5, z: -57.5, line: [1, 0] }, // north bunkhouse
  ].map((p) => ({ ...p, yaw: Math.atan2(-p.x, -p.z) })), // facing the works
  extracts: [
    { id: 'x0', name: 'Water main', x: -25, z: 14, r: 3.5, openAt: 0 },
    { id: 'x1', name: 'Mill yard', x: 26.5, z: -26, r: 3.5, openAt: 0 },
    { id: 'x2', name: 'Works square', x: -13, z: -9, r: 3.5, openAt: 600 },
  ],
  containers: [
    // the back rooms and the yards
    ...[1, -1].flatMap((s) => [['locker', 'locker', -17.5, s * 57], ['crate', 'crate', 15, s * 57], ['bag', 'bag', -10.5, s * 52]]),
    // the mill hall: the elite post, the best loot
    ['crate', 'weapons', 22.8, 6.5], ['crate', 'weapons', 22.8, -6.5], ['crate', 'weapons', 15.5, 3.6, 0], ['crate', 'medical', 30.6, 0], ['locker', 'locker', 18, 5], ['locker', 'locker', 18, -5],
    // the works square and the pump house
    ['crate', 'crate', -9, 3.5], ['bag', 'bag', -9, -3.5], ['crate', 'medical', -25.5, 0],
    // stone labs, control rooms, tool stores, both halves
    ...[1, -1].flatMap((s) => [['locker', 'locker', -18.7, s * 21.6], ['crate', 'medical', -8.5, s * 25], ['bag', 'bag', -16.5, s * 14], ['crate', 'crate', 13.4, s * 19], ['locker', 'locker', 18.3, s * 21.8], ['crate', 'crate', -12.5, s * 32.8]]),
    // truck parks, mill yards, along the water main
    ...[1, -1].flatMap((s) => [['bag', 'bag', -4.5, s * 33], ['crate', 'crate', 30, s * 38], ['bag', 'bag', -24, s * 37]]),
  ].map(([kind, table, x, a, b], i) => ({ kind, table, x, ...(b === undefined ? { z: a } : { y: a, z: b }), yaw: (i * 2.39996) % 6.283 })),
  guards: [
    { x: 23, z: 0, r: 12, n: 3, elite: true }, // the mill hall
    { x: -14.5, z: 1, r: 9, n: 2, elite: false }, // the works square
    { x: 0, z: 20, r: 9, n: 2, elite: false }, // south works lane and truck park
    { x: 0, z: -20, r: 9, n: 2, elite: false }, // north works lane and truck park
  ],
  // a mid-size map: the hidden-insert distances it is checked at are the minimums (30 m)
  rule: { post: 30, extract: 30 },
};
if (typeof MAP_DEFS !== 'undefined' && MAP_DEFS.tephra && EFC_YQ.on) MAP_DEFS.tephra.efc = EFC_YQ_RAID;
