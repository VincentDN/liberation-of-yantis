/* Raid data for Yantov Central Station (Val-Blanc, MAP_DEFS.givre.efc; docs/contracts/CONTRACT.md MapData): inserts, posts, extracts, loot. */
/* The map is a mirrored team map (48 x 96 m). Wardens hold the station hall (elite post), the timber yard and the two goods halls along
   the platform; the squads come in at the four corners, out of sight of every post and of each other (found with
   tools/dev/efc/find-inserts.mjs, checked by tools/dev/efc/test-yantov-station.mjs). The ways out are in the middle, so the corners stay
   far enough from them: behind the train shed and at the timber yard's back gate from the start, the station yard late, under the elite
   post's windows. line: where the squad mates line up behind the insert. */
/* An operation begins at the start nearest the station hall: the north yard. Until 23 Dec 2026 (W126) it was the south yard, 41 m from the hall, and since no
   enemy starts within 50 m of you (wardenStartR), all of them stood packed in the north goods hall. Keep every start about 50 m or more from the hall */
const EFC_YV_STATION_RAID = {
  inserts: [
    { x: 21.5, z: 42.5, line: [-1, 0] }, // south yard, behind the bakery
    { x: -22.5, z: 47.5, line: [0, -1] }, // south end of the tracks, by the tunnel doors
    { x: 21.5, z: -41.5, line: [0, -1] }, // north yard, behind the guard post
    { x: -23.5, z: -47.5, line: [1, 0] }, // north end of the tracks, by the fallen tunnel
  ].map((p) => ({ ...p, yaw: Math.atan2(-p.x, -p.z) })), // facing the station
  extracts: [
    { id: 'x0', name: 'Train shed', x: -22.9, z: 0, r: 3, openAt: 0 },
    { id: 'x1', name: 'Timber yard gate', x: 22.4, z: 0, r: 3, openAt: 0 },
    { id: 'x2', name: 'Station yard', x: 8.5, z: 3.5, r: 3, openAt: 600 },
  ],
  containers: [
    // the station hall: the elite post, the best loot
    ['crate', 'weapons', -7.8, 5], ['crate', 'weapons', -7.5, -5.5], ['crate', 'weapons', 2.8, -5.5], ['locker', 'locker', 2.8, 5.8], ['crate', 'medical', -1, -4],
    // the goods halls and the platform
    ['crate', 'crate', -6, 9], ['locker', 'locker', -6, 18], ['crate', 'medical', -6, -9], ['bag', 'bag', -6, -18], ['bag', 'bag', -6, 22], ['crate', 'crate', -8.2, -21],
    // the tracks
    ['crate', 'crate', -23.1, 20], ['bag', 'bag', -23.1, -20], ['locker', 'locker', -23.1, 30], ['crate', 'crate', -23.1, -30], ['bag', 'bag', -16, 40], ['crate', 'medical', -16, -40],
    // station street and the station yard
    ['bag', 'bag', 0.3, 17.7], ['crate', 'crate', 0.3, -26.3], ['crate', 'medical', 1, 30], ['bag', 'bag', -0.7, -34], ['crate', 'crate', 7.7, 7.3], ['bag', 'bag', 8.3, -7.3],
    // the timber yard
    ['crate', 'crate', 15.5, 1.2], ['locker', 'locker', 22, -6],
    // the back streets, the little squares and the warehouses
    ['crate', 'crate', 13, 14], ['bag', 'bag', 13, -14], ['locker', 'locker', 18, 28], ['crate', 'crate', 18, -28], ['crate', 'medical', 17, 20.5], ['locker', 'locker', 17, -20.5],
    ['bag', 'bag', 22.5, 28], ['crate', 'crate', 22.5, -28], ['locker', 'locker', -7.1, 33.2], ['crate', 'crate', -7.2, -33.1],
  ].map(([kind, table, x, z], i) => ({ kind, table, x, z, yaw: (i * 2.39996) % 6.283 })),
  guards: [
    { x: -5.6, z: 0, r: 11, n: 3, elite: true }, // the station hall
    { x: 17, z: 4.4, r: 8, n: 2, elite: false }, // the timber yard
    { x: -7, z: 12, r: 8, n: 2, elite: false }, // south goods hall and platform
    { x: -7, z: -12, r: 8, n: 2, elite: false }, // north goods hall and platform
  ],
  // a small map (96 m end to end): the hidden-insert distances it is checked at are the minimums (30 m)
  rule: { post: 30, extract: 30 },
};
if (typeof MAP_DEFS !== 'undefined' && MAP_DEFS.givre && EFC_YV_STATION.on) MAP_DEFS.givre.efc = EFC_YV_STATION_RAID;
