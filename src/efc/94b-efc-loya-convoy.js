/* LoYa mission map "Lykos pass" (id 'convoy'): an Occupier column halted on the valley road, for the 'column' (convoy ambush) operation.
   140 m square (x, z in -70..70). The road runs west to east along z = 0 at y 0, in a valley whose sides climb in dry-stone terraces to the
   crests; the column faces east: the lead APC, three trucks (the middle ones carry the weapons), the rear APC. North: the pilgrims' chapel
   the Occupier uses as a lookout, a shepherd's cottage and the olive terraces; south: the farm with its barn, the pine slope; the dry
   stream crosses under the road at x 40. The raid opens with the lead APC blown up by the Resistance's planted charges (efcCvBlow).
   Hidden inserts: shepherd's huts near the edge. Country and buildings: 94d kit; vehicles: 94 kit. Between the south slope (x 0..30,
   z -10..-14) and the road there is only low cover, so the column can be shot at from there. */
const EFC_CV = { lead: [26, 0], rear: [-24, 0], trucks: [[14, 0], [2, 0], [-10, 0]], apc: null, rearApc: null };

const efcCvStream = (z) => 40 + Math.sin(z / 11) * 1.6 * smoothstep(8, 30, Math.abs(z));
function efcCvHeight(x, z) {
  const a = Math.abs(z), n = efcLcNz(x, z, 24, 5) - 0.5, open = 1 - 0.35 * smoothstep(30, 70, Math.abs(x)), bed = 1 - smoothstep(1.5, 5.5, Math.abs(x - efcCvStream(z)));
  const step = (h) => { const k = 1.9, f = h / k, i = Math.floor(f); return lerp(h, (i + smoothstep(0.45, 0.95, f - i)) * k, 0.55); }; // old terraces
  const h = step((z > 0 ? 10.5 : 8.5) * open * smoothstep(9.5, 56, a)) + n * 2.6 * smoothstep(12, 30, a);
  return h - bed * 1.7 * smoothstep(5, 10, a) * (1 + 0.5 * smoothstep(20, 50, a)) + efcLcRim(x, z, 52) * smoothstep(8, 80, a);
}
function efcCvLevel() {
  efcLcBegin(9411);
  efcLcKeep(0, 0, 90, 5); efcLcKeep(2, 0, 33, 8.5);
  efcLcKeepRaid(EFC_CV_RAID);
  efcCvRoad();
  efcCvColumn();
  efcCvChapel();
  efcCvFarm();
  efcCvCountry();
  EFC_CV_RAID.inserts = EFC_CV_INSERTS.map(([x, z, dx, dz]) => efcLcHut(x, z, dx, dz));
  efcCvPlants();
  efcLcFar(9415, { clear: (x, z) => Math.abs(z) < 10, hamlets: 5 });
  efcCvGround();
  efcLcSettle(EFC_CV_RAID, EFC_CV_POI);
  efcLmFlush();
}

/* ---------- The road, its kilometre posts, the electric line and the culvert over the dry stream ---------- */
function efcCvRoad() {
  const M = DECOR, T = EFC_LC_TINT;
  for (const [z, s] of [[-5.5, -1], [5.5, 1]]) {
    box('stone', 36.5, 43.5, -1.8, 0.8, z - 0.25, z + 0.25, { tint: T.stone[1], m: 'concrete' }); // culvert parapets
    M.save().move(40, -0.9, z + s * 0.27).color([0.04, 0.04, 0.05]).local(1); M.boxB('dark', -0.9, 0.9, -0.7, 0.55, -0.01, 0.01); M.color(T.sill); M.boxB('stone', -1.15, 1.15, 0.55, 0.8, -0.06, 0.06); M.restore();
  }
  for (const x of [-60, -20, 20, 60]) { M.save().move(x, 0, -5.6).color([0.86, 0.85, 0.8]).local(1); M.boxB('paint', -0.15, 0.15, 0, 0.9, -0.1, 0.1); M.color([0.7, 0.14, 0.1]); M.boxB('paint', -0.16, 0.16, 0.7, 0.9, -0.11, 0.11); M.restore(); }
  efcLcPoles([[-67, 10.5], [-34, 10], [-1, 10.5], [33, 10], [66, 10.5]]);
}
/* ---------- The column: the lead APC (blown at the start), three trucks, the rear APC; crates thrown off the weapons trucks ---------- */
function efcCvColumn() {
  EFC_CV.apc = efcLmApc(EFC_CV.lead[0], EFC_CV.lead[1], Math.PI / 2);
  EFC_CV.rearApc = efcLmApc(EFC_CV.rear[0], EFC_CV.rear[1], Math.PI / 2);
  for (const [x, z] of EFC_CV.trucks) efcLmTruck(x, z + (x === 2 ? 0.6 : 0), Math.PI / 2 + (x === 2 ? 0.08 : 0));
  // the column's own cover by the road: sandbag piles the crew threw down when it halted, a jersey block
  sandbagWall(8, -6.5, 3, 0); sandbagWall(-4, 6.5, 3, 0); sandbagWall(-18, -6.5, 2.4, 0);
  DECOR.place(PF.jersey(4), 32, 0, 6, 0, { nocol: true }); WORLD.col({ x0: 31.7, x1: 32.3, y0: 0, y1: 0.87, z0: 4.05, z1: 7.95 }, 'concrete');
}
/* ---------- North: the pilgrims' chapel on its terrace (the Occupier lookout), the keeper's cottage, a ruin ---------- */
function efcCvChapel() {
  const M = DECOR, T = EFC_LC_TINT;
  const y = reliefFlat(10, 34.6, 9, 4, 0, { y: 6.3 }); efcLcKeep(10, 34, 9, 3);
  sandbagWall(7, 31.4, 3.4, 0, { deep: 2, ground: gy0 }); sandbagWall(14.5, 31.6, 3, 0.1, { deep: 2, ground: gy0 });
  efcLcChapel(10, 44.5, 2, { seed: 61, y });
  efcLcStoneWall([[1, 30.4], [1, 38], [3, 51.5], [17.4, 51.5], [19, 38], [19, 30.4]], 0.95);
  M.place(PF.efcLcMast(9), 17, y, 35.6, 0); M.place(PF.efcLcAmmo(), 4.6, y, 35.6, 0.3); M.dyn('crate', 3.6, y, 33.4, 0.4, { s: 0.6 });
  M.place(PF.smFire(), 12.2, y, 34.6, 0); efcLcFlag(2.6, 31.6, 6);
  efcLcCottage(-13, 42, 2, { tint: T.lime[1], shutter: T.shutter[0], seed: 62 });
  efcLcStoneWall([[-19.5, 34.6], [-15, 34.6]]); efcLcStoneWall([[-11, 34.6], [-6, 34.6], [-6, 46]]);
  const wy = reliefFlat(-19.6, 39.6, 1.4, 1.4); cyWell(-19.6, 39.6, { y: wy, relief: true }); efcLcKeep(-19.6, 39.6, 2);
  efcLcRuin(27, 36, 2, 4);
  for (const [x, z, h] of [[4.2, 41, 9], [15.8, 41, 8], [4.4, 49, 10], [15.8, 49, 9]]) efcLcCypress(x, z, h);
}
/* ---------- South: the farm: two-storey house, barn, walled yard with the threshing floor ---------- */
function efcCvFarm() {
  const M = DECOR, T = EFC_LC_TINT;
  efcLcFarmhouse(-26, -43, 0, { key: 'stone', upper: T.lime[1], shutter: T.shutter[1], seed: 63 });
  efcLcBarn(-10.5, -42.5, 0, { seed: 64 });
  efcLcStoneWall([[-34, -48], [-34, -28.4], [-27.4, -28.4]]); efcLcStoneWall([[-22, -28.4], [-3.4, -28.4], [-3.4, -46]]);
  for (const x of [-27.2, -22.2]) box('stone', x - 0.35, x + 0.35, gy0(x, -28.4) - 0.3, gy0(x, -28.4) + 1.9, -28.75, -28.05, { tint: T.stone[0], m: 'concrete' });
  const y = reliefFlat(-15, -33.4, 3.2, 3.2); M.save().move(-15, y, -33.4).color([0.8, 0.76, 0.66]).world(1); M.cyl('pavers', 3.1, 0.04, 20); M.restore(); efcLcKeep(-15, -33.4, 3.4); // threshing floor
  for (const [x, z] of [[-14, -34.4], [-16.4, -32.8]]) M.place(PF.hayBale(), x, y + 0.04, z, x);
  M.place(PF.smCart(), -31, reliefFlat(-31, -33, 1.4, 1.6), -33, 0.4); efcLcKeep(-31, -33, 2.4); M.place(PF.efcLcTrough(), -7, gy0(-7, -35), -35, 0); efcLcKeep(-7, -35, 1.4);
  efcLcVehicle(PF.car('hatch'), -20.5, -52, 1.2, { tint: [0.62, 0.6, 0.55] }); M.place(PF.woodpile(2.4, 1.2, 0.5), -32.9, gy0(-32.9, -40), -40, Math.PI / 2); efcLcKeep(-32.9, -40, 1.6);
  const cy = reliefFlat(-20, -47.6, 2, 1.2); M.place(PF.efcLcClothesline(), -19.4, cy, -47.6, 0.2); efcLcKeep(-19.4, -47.6, 2);
  efcLcTree(PF.cyFig(4.4, 2), -5.6, -31.4, 1.5); efcLcTree(PF.cyFig(4, 3), -32, -30.6, 1.5);
}
/* ---------- The valley sides: terrace walls with gaps, outcrops, ruins, the shepherd's house; low boulders by the road for the ambush ---------- */
function efcCvCountry() {
  const T = EFC_LC_TINT;
  for (const P of [[[-66, 19], [-46, 18]], [[-41, 18.4], [-27, 19]], [[-21, 19], [-6, 18.4]], [[1, 18.6], [16, 18]], [[21, 18.4], [34, 19]], [[47, 19], [66, 18]], [[-66, 29], [-52, 28.6]], [[-34, 28.4], [-22, 28.8]], [[24, 28], [34, 28.4]], [[47, 29], [58, 28.6]],
    [[-66, -20], [-48, -19]], [[-42, -19.4], [-31, -19]], [[-20, -19], [-4, -19.4]], [[33, -20], [36, -20]], [[46, -19.6], [66, -20]], [[2, -30], [15, -29.6]], [[20, -29.8], [34, -30]], [[47, -31], [62, -30.4]], [[-46, 41], [-36, 41]], [[-38, 53], [-20, 53]], [[2, -44], [22, -44]]]) efcLcStoneWall(P, 0.95);
  efcLcCottage(51, 41, 2, { tint: T.lime[3], shutter: T.shutter[4], flat: true, seed: 65 });
  efcLcCottage(-54, 37.5, 2, { key: 'stone', seed: 66, kit: 'store' });
  efcLcRuin(21, -36, 0, 5); efcLcRuin(-52, -30, 1, 3);
  // boulders between the slopes and the road (cover for the ambush): low ones on the south side
  for (const [x, z, s] of [[-44, 11, 1.8], [-14, 11.4, 1.9], [18, 11.4, 1.8], [52, 11, 2], [-57, 12, 1.8]]) efcLcRock(x, z, s);
  for (const [x, z, s] of [[3, -12.6, 1.35], [10, -13.2, 1.4], [16.5, -12.4, 1.35], [23.5, -13, 1.4], [29.5, -12.2, 1.35], [-31, -11.4, 1.5], [-9, -12.4, 1.5], [55, -11, 1.6], [-52, -11, 1.6]]) efcLcRock(x, z, s, 0.62);
  for (const [x, z, s] of [[-34, 23.5, 2.6], [-9, 24.6, 2.4], [34, 24, 2.8], [56, 23, 2.6], [-64, 34, 2.6], [-28, 60, 3], [24, 58, 2.8], [36, 50, 2.8], [62, 46, 2.6], [-41, -26, 2.8], [-58, -44, 3], [8, -24, 2.2], [30, -25, 2.6], [54, -26, 2.8], [34, -56, 3], [-38, -60, 2.8], [6, -58, 2.6], [62, -42, 2.8]]) efcLcOutcrop(x, z, s);
  for (let z = -66; z <= 66; z += 2.4) if (Math.abs(z) > 7.5) for (let k = 0; k < 3; k++) { const R = EFC_LC.R, x = efcCvStream(z) + R.range(-2.3, 2.3); DECOR.place(PF.efcLcRock(R.pick([0.3, 0.45, 0.6, 0.75]), 1 + ((k + Math.round(z + 70)) % 6)), x, gy0(x, z) - 0.04, z, R() * TAU, { nocol: true, cls: 2 }); } // stream stones
}
function efcCvPlants() {
  efcLcGrove(-62, -26, 23, 26, 7); efcLcGrove(-62, -52, 46, 52, 7); efcLcGrove(-36, -20, 48, 62, 7); efcLcGrove(50, 62, -58, -34, 7); efcLcGrove(4, 32, -56, -48, 7.5); efcLcGrove(48, 62, 23, 32, 7);
  for (const [x, z] of [[-60, -14.6], [-46, -24], [-37, -36], [-44, -52], [-28, -57], [0, -36], [31, -40], [48, -23], [-6, -23], [58, 52], [30, 46], [46, 52], [-4, 56], [-66, 26], [64, -16]]) efcLcPine(x, z, 9);
  for (const [x, z] of [[-24, 24], [24, 23], [-38, 40], [58, 40]]) efcLcCypress(x, z, 8);
  efcLcScrub();
  efcCvThicket();
}
/* The thicket the opening's two ducks into (97d, walk[1]): bushes on both sides of a clear lane, which comes in from the north-west and leaves east at z 27.6 */
function efcCvThicket() {
  const R = rngOf(77), lane = [[-31, 30.8], [-21.7, 29.5], [-20.6, 27.6], [-9, 27.5]];
  const off = (x, z) => Math.min(...lane.slice(1).map(([bx, bz], i) => { const [ax, az] = lane[i], t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1); return hyp(x - ax - (bx - ax) * t, z - az - (bz - az) * t); }));
  for (let i = 0; i < 90; i++) {
    const a = R() * TAU, r = R.range(1.8, 5), x = -20.6 + Math.cos(a) * r, z = 27.4 + Math.sin(a) * r, s = R.range(1.2, 1.7); if (off(x, z) < 0.9 + s * 0.5) continue;
    DECOR.place(PF.cyBush(1.15, 1 + (i % 2)), x, gy0(x, z) - 0.1, z, R() * TAU, { nocol: true, s, tint: EFC_LC_TINT.maquis[i % 3] });
  }
}
function efcCvGround() {
  efcLcGround((sp) => {
    sp.rect(0, -80, 80, -3.5, 3.5, 0.35, 1, 0.5); // the road
    for (const s of [-1, 1]) sp.rect(1, -34, 36, s > 0 ? 4 : -8, s > 0 ? 8 : -4, 1.4, 0.75, 1.4); // the column's trampled verges
    const bed = []; for (let z = -80; z <= 80; z += 5) bed.push([efcCvStream(z), z]); sp.path(1, bed, 1.9, 1.2, 0.9, 1.2);
    sp.path(1, [[-25, -4], [-24.5, -16], [-24.7, -30], [-26, -38]], 1.7, 0.6, 0.9, 1); sp.rect(1, -31, -6, -37, -30, 1.6, 0.7, 1.6);
    sp.path(1, [[-3, 5], [-1, 14], [-3, 24], [3, 28.5], [10, 33]], 1.4, 0.6, 0.9, 0.9); sp.path(1, [[-3, 24], [-13, 33], [-13, 38]], 1.2, 0.6, 0.8, 0.8); sp.rect(1, 3, 17, 31.8, 38, 1.2, 0.8, 1.2);
    sp.path(1, [[43, 6], [44.5, 24], [50, 36]], 1.1, 0.5, 0.8, 0.8); sp.path(1, [[-43.5, 5], [-43.6, 18], [-48, 28], [-54, 33]], 1.1, 0.5, 0.8, 0.8); sp.path(1, [[18, -8], [18, -30], [20, -33]], 1.0, 0.5, 0.7, 0.8);
  });
}

/* ---------- The opening: the charges under the lead APC ----------
   At raid start the charges are armed; they go off when the player leaves the hut (EFC_CV_BLOW.move m from the insert) or after
   EFC_CV_BLOW.delay s. The blast (the engine's explode: damage, shake, loud sound for the bots, burn mark) is the player's, so a Warden
   killed by it counts as the player's kill; a second, bigger fireball and a cook-off follow. The APC turns into its wreck, and the
   Wardens of the column's posts are warned (no quiet phase for them) and turn to the blast. */
const EFC_CV_BLOW = { delay: 12, move: 5, radius: 42, dmg: 1200, cook: 2.4, armed: false, blown: false, t0: 0, x: 0, z: 0, cookAt: -1 };
function efcCvArm() {
  const B = EFC_CV_BLOW;
  B.armed = efcRaidMode() && typeof MAPL !== 'undefined' && MAPL.id === 'convoy' && !!EFC_CV.apc;
  B.blown = false; B.cookAt = -1; B.t0 = MATCH.time; B.x = PL.ent.pos.x; B.z = PL.ent.pos.z;
  if (EFC_CV.apc) { EFC_CV.apc.intact.visible = true; EFC_CV.apc.wreck.visible = false; }
}
function efcCvBlow() {
  const B = EFC_CV_BLOW, A = EFC_CV.apc; if (!A || B.blown) return;
  B.blown = true; B.armed = false;
  const p = new V3(A.x, 0.9, A.z), now = MATCH.time;
  A.intact.visible = false; A.wreck.visible = true;
  const prot = PL.ent.protT, force = PL.ent.lastForce;
  PL.ent.protT = Math.max(prot || 0, 1);
  try {
    explode(p, PL.ent, 'Charges', B.radius, B.dmg);
  } finally {
    PL.ent.protT = prot;
    PL.ent.lastForce = force;
  }
  explosionFx(new V3(A.x + 0.6, 1.8, A.z), 2.4);
  B.cookAt = now + B.cook;
  for (const o of entities) {
    if (!o.alive || o.isPlayer || o.isRemote || o.squad !== 'w' || o.efcPost === undefined || o.efcPost < 0 || o.efcPost > 2) continue;
    o.warnT = now + 45; o.efcPatrol = null; o.holdT = 0; o.goal = null; o.path = null;
    botLookAt(o, p, now, 1.2); o.decideT = Math.min(o.decideT, rand(0.3, 0.8));
  }
  efcEmit('convoy:blown', { x: A.x, z: A.z });
  if (typeof hudMsg === 'function') hudMsg('Charges blown. The lead APC is burning.', 'ally', 4);
}
efcOn('raid:begin', efcCvArm);
efcOn('tick', () => {
  const B = EFC_CV_BLOW;
  if (B.cookAt >= 0 && MATCH.time >= B.cookAt) { B.cookAt = -1; const A = EFC_CV.apc; if (A) { const q = new V3(A.x - 1.2, 1.4, A.z + 0.4); explosionFx(q, 1.3); sfxExplosion(q, 1.2); } }
  if (!B.armed || B.blown || !PL.ent.alive) return;
  if (MATCH.time - B.t0 >= B.delay || hyp(PL.ent.pos.x - B.x, PL.ent.pos.z - B.z) >= B.move) efcCvBlow();
});
efcProvide('convoy:state', () => ({ armed: EFC_CV_BLOW.armed, blown: EFC_CV_BLOW.blown }));

/* ---------- Raid data (docs/contracts/CONTRACT.md, MapData) ---------- */
const EFC_CV_INSERTS = [[-60, 60, -1, 0], [60, 60, 0, 1], [60, -60, 1, 0], [-60, -60, 0, -1], [64, 24, 1, 0]];
const EFC_CV_RAID = {
  inserts: [], // filled by the build (efcLcHut)
  extracts: [
    { id: 'x0', name: "Shepherd's path", x: -8, z: 66, r: 4.5, openAt: 0 },
    { id: 'x1', name: 'Culvert', x: 40, z: -20, r: 4.5, openAt: 0 },
    { id: 'x2', name: 'West road', x: -66, z: 0, r: 4.5, openAt: 600 },
  ],
  containers: [
    // the farm first (tests stand the player at container 0, away from the column)
    ['crate', 'crate', -20.5, -31], ['bag', 'bag', -25.2, -41.6], ['crate', 'medical', -25.6, -45.6, 2.85], ['bag', 'bag', -9, -42],
    // the weapons trucks: crates thrown off by the road (the elite post)
    ['crate', 'weapons', 2, -4.5], ['crate', 'weapons', 7, 4.5], ['crate', 'weapons', -3, -4.8], ['locker', 'locker', 11, -4.5], ['crate', 'medical', -6, 4.8],
    // the lead group and the wreck
    ['crate', 'crate', 21, -5], ['bag', 'bag', 30, 3.8], ['crate', 'crate', 29, -5.6],
    // the rear group
    ['crate', 'crate', -18, 5], ['bag', 'bag', -30, -4.5], ['crate', 'medical', -14, -4.8],
    // the chapel lookout, the keeper's cottage
    ['crate', 'crate', 5, 34], ['bag', 'bag', 15.4, 34], ['locker', 'locker', 12.4, 41.1, 0, -Math.PI / 2], ['crate', 'medical', -13.5, 41.4],
    // the country: shepherds' houses, ruins, slopes, the stream
    ['bag', 'bag', -54, 37], ['crate', 'crate', 49.5, 41.4], ['crate', 'medical', 40, -46], ['bag', 'bag', 42, 26], ['crate', 'crate', -52, -25], ['bag', 'bag', 24.6, -32], ['crate', 'crate', 28, 33],
  ].map(([kind, table, x, z, up, yaw], i) => ({ kind, table, x, z, up: up || 0, yaw: yaw === undefined ? (i * 2.39996) % 6.283 : yaw })),
  guards: [
    { x: 4, z: -6, r: 10, n: 3, elite: true }, // the weapons trucks
    { x: 28, z: -6, r: 8, n: 2, elite: false }, // the lead group, by the APC
    { x: -24, z: 6, r: 9, n: 2, elite: false }, // the rear group, by the rear APC
    { x: 10, z: 34, r: 7, n: 2, elite: false }, // the chapel lookout
    { x: -24, z: -33, r: 7, n: 2, elite: false }, // the farmhouse
  ],
  rule: { post: 40, extract: 40 },
};
const EFC_CV_POI = [
  [-40, 0, 0, 'M'], [-24, 0, 6, 'M'], [-10, 0, -6, 'M'], [4, 0, 6, 'M', 1], [16, 0, -6, 'M'], [28, 0, -6, 'M'], [40, 0, 0, 'M'], [56, 0, 0, 'M'],
  [-28, 0, 24, 'L'], [-45, 0, 36, 'L'], [-14, 0, 44, 'L'], [10, 0, 34, 'L', 1], [30, 0, 38, 'L'], [52, 0, 30, 'L'],
  [-24, 0, -33, 'E', 1], [-38, 0, -24, 'E'], [-6, 0, -44, 'E'], [20, 0, -30, 'E'], [44, 0, -40, 'E'], [56, 0, -28, 'E'],
];
MAP_DEFS.convoy = efcLmDef({
  bounds: { x0: -70, x1: 70, z0: -70, z1: 70 },
  relief: { fn: efcCvHeight, pad: 32 },
  art: { cam: [20, 12, 24], look: [-14, 1, -4], fov: 58 },
  build() { efcCvLevel(); },
  unload() { EFC_LM.splat = null; EFC_LM.R = null; EFC_LM.parts.length = 0; EFC_LM.far.length = 0; EFC_CV.apc = null; EFC_CV.rearApc = null; EFC_CV_BLOW.armed = false; EFC_CV_BLOW.cookAt = -1; },
  spawns: [[-12, 62], [-9, 62], [-6, 62], [-3, 62], [3, 62], [6, 62], [9, 62], [12, 62], [-12, 58], [-2, 58], [0, 62], [12, 58]],
  poi: EFC_CV_POI,
  dom: [[-24, 6], [4, 0], [28, -6]],
  lane: (x) => (x < -20 ? 'L' : x > 20 ? 'E' : 'M'),
  sniper: [10, 0, 34],
  zones: [
    ['Lead APC', 18, 36, -8, 8], ['Weapons trucks', -16, 18, -8, 8], ['Rear APC', -34, -16, -8, 8], ['Road', -70, 70, -8, 8],
    ['Chapel', 0, 22, 30, 50], ['Farmhouse', -36, -14, -50, -30], ['Culvert', 36, 44, -70, 70], ['South terraces', -70, 70, 14, 70], ['North slopes', -70, 70, -70, -14],
  ],
  efc: EFC_CV_RAID,
});
MAPS.push({ id: 'convoy', name: 'Lykos pass', tag: 'Convoy ambush', ok: true, campaignOnly: true, desc: 'An Occupier column halted on the valley road. The charges are already under the lead APC.' });
CLOTH_BREEZE.convoy = [0.9, 0.3, 3.2];
