/* Simoun raid data (MAP_DEFS.simoun.efc, docs/contracts/CONTRACT.md MapData): hidden inserts in tin shacks at the edge of the dune ring,
   Warden posts at the oasis, the two camps and the airliner wreck, extracts at the two convoys and the salt flat, loot spread over the map. */
/* Hidden inserts (owner, 6 Dec 2026: Simoun becomes raidable). The open desert has no structure at its edge, so each insert gets a tin
   shack in a dune hollow near the rim of the ring (the nav grid stops at the ring, so the door needs room outside), its only door facing away from the posts and no window: nobody inside sees a post or another
   insert. Doors face along an axis (collision boxes are axis-aligned), centred on a nav cell (x.5) so bots and the squad fit through. [x, z, door direction x, z] of the shack centre; the insert point is 1.2 m inside the door, the squad lines up behind it. */
const EFC_SM_SHACK = { w: 3.6, d: 4.8, h: 2.6 };
const EFC_SM_INSERTS = [
  [-38.5, 48.5, 0, 1], // north-west, past the great dune at the end of the salt flat
  [45.5, 44.5, 1, 0], // north-east, past the Bedouin camp's stone pen
  [-38.5, -48.5, 0, -1], // south-west
  [45.5, -44.5, 1, 0], // south-east
  [62.5, 17.5, 0, 1], // east, behind the great rock
];
function efcSmInsertAt(s) {
  const [x, z, dx, dz] = s, k = 1 / Math.hypot(dx, dz), ux = dx * k, uz = dz * k, a = EFC_SM_SHACK.d / 2 - 1.2;
  return { x: +(x + ux * a).toFixed(2), z: +(z + uz * a).toFixed(2), yaw: Math.atan2(ux, uz), line: [-ux, -uz] };
}
/* The shacks (and the cover below), built with the map (after the engine's plan, before the nav grid and the baked light) */
function efcSmShelters() {
  const S = EFC_SM_SHACK;
  EFC_SM_INSERTS.forEach((s, i) => {
    const [x, z, dx, dz] = s, rot = Math.atan2(dx, dz), R = rngOf(8200 + i);
    smShack(x, smFlat(x, z, S.w / 2, S.d / 2, rot, 1.2), z, rot, S.w, S.d, S.h, R, { win: 0 });
  });
}
/* Cover on the open approaches from the inserts (owner brief: dunes and ruins for cover): broken pisé corners, chest to head high, like the
   oasis ruins. [x, z of the corner, wall length along x, along z (signed)]; north half, mirrored to the south as the map is. */
const EFC_SM_COVER = [
  [-27, 45, 4, -3], // south-west insert to the south camp and the convoy
  [21, 50, -4, -3], // north-east insert to the convoy
  [-49, 31, 3.5, 3], // north-west insert to the salt flat
  [56, 30, 3, -3], // east insert to the Bedouin camp
];
function efcSmCover() {
  EFC_SM_COVER.forEach(([x, z0, lx, lz0], i) => [1, -1].forEach((sz) => {
    const z = z0 * sz, lz = lz0 * sz, R = rngOf(8300 + i * 2 + (sz > 0 ? 0 : 1)), tint = R.pick(SM_MUD), xa = Math.min(x, x + lx), xb = Math.max(x, x + lx), za = Math.min(z, z + lz), zb = Math.max(z, z + lz);
    const y0 = smFlat((xa + xb) / 2, (za + zb) / 2, (xb - xa) / 2 + 0.3, (zb - za) / 2 + 0.3, 0, 0.6) - 0.3; // foot buried 30 cm in the flattened sand
    smRuin('x', z, 0.5, xa, xb, y0, 1.2, 2.1, [], R, tint);
    smRuin('z', x, 0.5, za + (lz > 0 ? 0.25 : 0), zb - (lz < 0 ? 0.25 : 0), y0, 1.2, 2.1, [], R, tint);
  }));
}
const EFC_SIMOUN_RAID = {
  inserts: EFC_SM_INSERTS.map(efcSmInsertAt),
  extracts: [
    { id: 'x0', name: 'South convoy', x: 2, z: 58.5, r: 4.5, openAt: 0 },
    { id: 'x1', name: 'North convoy', x: 2, z: -58.5, r: 4.5, openAt: 0 },
    { id: 'x2', name: 'Salt flat', x: -64, z: 10, r: 4.5, openAt: 600 },
  ],
  containers: [
    // Bedouin camps (first in the list: tests stand the player at container 0, best away from every post)
    ['bag', 'bag', 36, 41.5], ['crate', 'crate', 38.2, 45.6], ['bag', 'bag', 36, -41.5], ['crate', 'crate', 38.2, -45.6],
    // the camps (in and by the tin shacks)
    ['locker', 'locker', -7.5, 34.5], ['crate', 'crate', 8.5, 35.5], ['bag', 'bag', -10.5, 25.5], ['crate', 'medical', 0.5, 35],
    ['locker', 'locker', -7.5, -34.5], ['crate', 'crate', 8.5, -35.5], ['bag', 'bag', -10.5, -25.5], ['crate', 'medical', 0.5, -35],
    // the airliner wreck (cabins) and the salt flat
    ['bag', 'bag', -46.5, 2.25, 0.5], ['crate', 'crate', -37.5, 2.25, 0.5], ['crate', 'crate', -50, 10], ['bag', 'bag', -50, -10],
    // west lookouts, east scrapyards
    ['locker', 'locker', -32.5, 28.5], ['locker', 'locker', -32.5, -28.5], ['crate', 'crate', 24.5, 22.5], ['crate', 'crate', 24.5, -22.5],
    // the oasis: the elite post, the best loot on the island and in the two ruined houses
    ['crate', 'weapons', -2.5, -1.5], ['crate', 'weapons', 2.5, 1.5], ['crate', 'weapons', 0.5, -4.5], ['locker', 'locker', -3, 3],
    ['crate', 'medical', -18.5, 13.5], ['bag', 'bag', 19.5, 13.5], ['crate', 'crate', -18.5, -13.5], ['crate', 'medical', 19.5, -13.5],
    // the convoys
    ['crate', 'crate', -3.5, 59], ['bag', 'bag', 7.5, 60.5], ['crate', 'crate', -3.5, -59], ['bag', 'bag', 7.5, -60.5],
    // at the foot of the great rock, by the drift that climbs it
    ['crate', 'medical', 52, 14],
  ].map(([kind, table, x, a, b], i) => ({ kind, table, x, ...(b === undefined ? { z: a } : { y: a, z: b }), yaw: (i * 2.39996) % 6.283 })),
  // guard posts (n: the most Wardens it fields; the raid's Warden number decides, efcWardenNumber)
  guards: [
    { x: 0, z: 0, r: 12, n: 3, elite: true }, // the oasis island
    { x: 0.5, z: 30, r: 10, n: 2, elite: false }, // south camp
    { x: 0.5, z: -30, r: 10, n: 2, elite: false }, // south camp
    { x: -44, z: 6, r: 10, n: 2, elite: false }, // the airliner wreck
  ],
  // the hidden-insert distances this map is checked at (the ring is 140 m across: the default 55 m from posts leaves no edge)
  rule: { post: 40, extract: 40 },
  noPerch: [[61.5, -9.5, 1.5]], // a corner of the great rock's collision with no rock drawn under it (efcMkRoofs)
};
/* window.EFC_SIMOUN_DERIVED = true before the game loads keeps the engine's Simoun (no shacks, no cover, raid data derived by
   efcMapFallback, players spawning in the open): the Warden, downed and cover tests were written against that layout. */
const EFC_SM_DERIVED = typeof window !== 'undefined' && window.EFC_SIMOUN_DERIVED === true;
if (typeof MAP_DEFS !== 'undefined' && MAP_DEFS.simoun && !EFC_SM_DERIVED) {
  /* The shacks and corners level the ground under them, so they are built just before the grass and the sand's mesh (the last steps of
     simounLevel): built after it, the drawn sand kept its old height and feet sank or floated up to 1.7 m around them (U34). While the
     engine's grass is placed, their ground counts as levelled (SM_PADS), so none grows indoors. */
  /* The baked light has cells of 0.75 m here: a rock's collision filled the cells its wall is drawn in, so the foot of a sunlit rock went
     black in patches. The volume that stops the light now stays 0.75 m inside the rock; what stops bodies and bullets does not change (U34). */
  const efcSmMassif0 = smMassif;
  smMassif = function (I) {
    const n = OCC.length, O = efcSmMassif0(I);
    for (let k = n; k < OCC.length; k++) { const b = OCC[k]; if (b.y1 !== I.top) continue; if (Math.min(b.x1 - b.x0, b.z1 - b.z0) < 2) b.k = 0; else { b.x0 += 0.75; b.x1 -= 0.75; b.z0 += 0.75; b.z1 -= 0.75; } }
    return O;
  };
  const efcSmDressRaid0 = smDress;
  smDress = function (R) {
    efcSmShelters(); efcSmCover();
    const n = SM_PADS.length, pad = (x, z, r) => SM_PADS.push([x, Math.abs(z), r, r, 1, smY(x, z)]);
    for (const [x, z] of EFC_SM_INSERTS) pad(x, z, 2);
    for (const [x, z, lx, lz] of EFC_SM_COVER) pad(x + lx / 2, z + lz / 2, 1.5);
    try { efcSmDressRaid0(R); } finally { SM_PADS.length = n; }
  };
  MAP_DEFS.simoun.efc = EFC_SIMOUN_RAID;
}
