/* Raid data for Yantov Harbour (Kervénec, MAP_DEFS.embruns.efc; docs/contracts/CONTRACT.md MapData): inserts, posts, extracts, loot. */
/* The map is a mirrored team map (72 x 96 m). Wardens hold the fish market (elite post), the ice works and the quays either side of the
   dock; the squads come in at the far car parks and the back lane, out of sight of every post and of each other (found with
   tools/dev/efc/find-inserts.mjs, checked by tools/dev/efc/test-yantov-harbour.mjs). Boats wait at the two jetties; the landing quay by
   the dock opens late, right under the fish market. line: where the squad mates line up behind the insert. */
const EFC_YV_HARBOUR_RAID = {
  inserts: [
    { x: 22.5, z: -41.5, line: [-1, 0] }, // north car park, by the container
    { x: -6.5, z: 46.5, line: [-1, 0] }, // south car park, behind the reefer trucks
    { x: 22.5, z: 38.5, line: [0, 1] }, // south car park, by the container
    { x: -5.5, z: -47.5, line: [-1, 0] }, // north car park, behind the reefer trucks
  ].map((p) => ({ ...p, yaw: Math.atan2(-p.x, -p.z) })), // facing the fish market
  extracts: [
    { id: 'x0', name: 'South jetty', x: -38, z: 43.5, r: 3.5, openAt: 0 },
    { id: 'x1', name: 'North jetty', x: -38, z: -43.5, r: 3.5, openAt: 0 },
    { id: 'x2', name: 'Landing quay', x: -16.5, z: 0, r: 3.5, openAt: 600 },
  ],
  containers: [
    // the quays and the dock
    ['crate', 'crate', -24, 35], ['bag', 'bag', -24, -35], ['crate', 'crate', -26.5, 22.8], ['locker', 'locker', -26.5, -22.8], ['bag', 'bag', -22.5, 13.8], ['crate', 'medical', -22.5, -13.8],
    // the fish market: the elite post, the best loot
    ['crate', 'weapons', -6.2, 8], ['crate', 'weapons', -6.2, -8], ['crate', 'weapons', 2.6, 10.5], ['locker', 'locker', 2.6, -10.5], ['crate', 'medical', -13.4, 9],
    // the market square and the fish traders
    ['bag', 'bag', -4, 17.5], ['crate', 'crate', -4, -17.5], ['locker', 'locker', -4, 26.6], ['crate', 'crate', -4, -26.6], ['bag', 'bag', 1, 36.5], ['crate', 'medical', 1, -36.5],
    // harbour street, the café, the ice works, the back lane
    ['crate', 'crate', 12, 20], ['bag', 'bag', 12, -20], ['locker', 'locker', 18.4, 15.6], ['crate', 'medical', 18.4, -15.6], ['crate', 'crate', -8, -4], ['locker', 'locker', 20.5, -4.4],
    ['bag', 'bag', 25.5, 20], ['crate', 'crate', 25.5, -20], ['crate', 'crate', 21.6, 35.9], ['bag', 'bag', 19, -36], ['locker', 'locker', 11, 33], ['crate', 'crate', 11, -33],
    // the car parks
    ['crate', 'crate', 0.5, 42.6], ['bag', 'bag', -1, -42.6],
  ].map(([kind, table, x, a, b], i) => ({ kind, table, x, ...(b === undefined ? { z: a } : { y: a, z: b }), yaw: (i * 2.39996) % 6.283 })),
  guards: [
    { x: -8, z: 4, r: 12, n: 3, elite: true }, // the fish market
    { x: 20.5, z: 4.4, r: 8, n: 2, elite: false }, // the ice works
    { x: -22.5, z: 16, r: 9, n: 2, elite: false }, // south quay by the dock
    { x: -22.5, z: -16, r: 9, n: 2, elite: false }, // north quay by the dock
  ],
  // a small map (96 m end to end): the hidden-insert distances it is checked at are the minimums (30 m)
  rule: { post: 30, extract: 30 },
};
if (typeof MAP_DEFS !== 'undefined' && MAP_DEFS.embruns && EFC_YV_HARBOUR.on) MAP_DEFS.embruns.efc = EFC_YV_HARBOUR_RAID;
