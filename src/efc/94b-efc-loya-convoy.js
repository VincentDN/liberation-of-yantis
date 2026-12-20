/* LoYa mission map "Lykos pass" (id 'convoy'): an Occupier column halted on the valley road, for the 'column' (convoy ambush) operation.
   140 m square (x, z in -70..70). The road runs west to east along z = 0 between two rocky ridges; the column faces east: the lead APC,
   three trucks (the middle ones carry the weapons), the rear APC. North of the valley: terraces and the ruined chapel the Occupier
   uses as a lookout; south: the farmhouse; the dry stream crosses under the road at x 40. The raid opens with the lead APC blown up by
   the Resistance's planted charges (efcCvBlow). Hidden inserts: shepherd's huts near the edge. Built with 94-efc-loya-mapkit.js. */
const EFC_CV = { lead: [26, 0], rear: [-24, 0], trucks: [[14, 0], [2, 0], [-10, 0]], apc: null, rearApc: null };

function efcCvLevel() {
  EFC_LM.R = rngOf(9411);
  SR.rng = rngOf(9413);
  efcCvRoad();
  efcCvColumn();
  efcCvRidges();
  efcCvChapel();
  efcCvFarm();
  efcCvCountry();
  EFC_CV_RAID.inserts = EFC_CV_INSERTS.map(([x, z, dx, dz]) => efcLmHut(x, z, dx, dz));
  efcLmHills(200, 300, 24, 9415);
  efcCvGround();
  efcLmFlush();
}

/* ---------- The road, its kilometre posts and the culvert over the dry stream ---------- */
function efcCvRoad() {
  const M = DECOR;
  for (const z of [-3.9, 3.4]) box('concrete', 37.5, 42.5, 0, 0.8, z, z + 0.5, { tint: EFC_LM_TINT.conc }); // culvert parapets
  for (const x of [-60, -20, 20, 60]) { M.save().move(x, 0, -4.6).color([0.86, 0.85, 0.8]).local(1); M.boxB('paint', -0.15, 0.15, 0, 0.9, -0.1, 0.1); M.color([0.7, 0.14, 0.1]); M.boxB('paint', -0.16, 0.16, 0.7, 0.9, -0.11, 0.11); M.restore(); }
  M.place(PF.pole(), -48, 0, 5.5, 0); M.place(PF.pole(), 12, 0, 5.5, 0); M.place(PF.pole(), 52, 0, 5.5, 0);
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
/* ---------- The valley sides: rock ridges with gaps for the paths and the stream ---------- */
function efcCvRidges() {
  efcLmRidge([[-70, 17], [-32, 14]], 3.2, 2.6); efcLmRidge([[-24, 14], [-2, 18]], 3.2, 2.6); efcLmRidge([[6, 17], [34, 15]], 3.2, 2.8); efcLmRidge([[46, 15], [70, 18]], 3.2, 2.6);
  efcLmRidge([[-70, -16], [-42, -14]], 3.2, 2.6); efcLmRidge([[-34, -14], [-8, -17]], 3.2, 2.6); efcLmRidge([[0, -17], [34, -15]], 3.2, 2.8); efcLmRidge([[46, -15], [70, -18]], 3.2, 2.6);
  // loose boulders on the slopes between the ridges and the road (cover for the ambush)
  for (const [x, z, w, h] of [[-44, 9, 2.4, 1.6], [-30, -9, 2.2, 1.4], [-14, 10, 2.6, 1.7], [18, 10, 2.2, 1.5], [24, -10, 2.4, 1.6], [50, 9, 2.6, 1.7], [56, -9, 2.2, 1.4], [-56, -8, 2.4, 1.6]]) efcLmRock(x, z, w, h, w * 0.9);
}
/* ---------- North: the ruined chapel on the terrace (the Occupier lookout) ---------- */
function efcCvChapel() {
  efcLmHouse(6, 14, 40, 48, 6, 's', true);
  efcLmRuin(2, 36, 5, 4, 2.4); efcLmRuin(18, 36, -5, 5, 2.0);
  sandbagWall(10, 31.5, 3.2, 0, { deep: 2 });
  efcLmCypress(3, 47, 8); efcLmCypress(17, 46, 7);
  efcLmFieldWall(-20, 0, 30, 30.6); efcLmFieldWall(22, 40, 30, 30.6); efcLmFieldWall(-50, -30, 44, 44.6); efcLmFieldWall(30, 50, 48, 48.6);
}
/* ---------- South: the farmhouse, its yard wall and threshing floor ---------- */
function efcCvFarm() {
  efcLmHouse(-30, -20, -46, -38, 5.5, 'n', false);
  efcLmFieldWall(-36.6, -36, -50, -30); efcLmFieldWall(-36, -14, -30.6, -30);
  efcLmFieldWall(-14.6, -14, -50, -34);
  car(-10, -40, 1.2, [0.62, 0.6, 0.55], false, 'hatch');
  clvBench(-25, -36.6, 0);
  for (const [x, z] of [[-40, -40], [-44, -28], [-8, -52], [-2, -44]]) efcLmOlive(x, z, 1.1);
}
/* ---------- The open country: olive terraces, scrub, rocks ---------- */
function efcCvCountry() {
  const R = EFC_LM.R;
  for (let x = -62; x <= -28; x += 7) for (let z = 26; z <= 54; z += 7) efcLmOlive(x + R.range(-1, 1), z + R.range(-1, 1), R.range(0.9, 1.2));
  for (let x = 28; x <= 60; x += 7) for (let z = -54; z <= -28; z += 7) efcLmOlive(x + R.range(-1, 1), z + R.range(-1, 1), R.range(0.9, 1.2));
  for (const [x, z, w, h] of [[-8, 50, 3, 2], [30, 58, 3.4, 2.2], [52, 36, 3, 2], [-52, -52, 3.2, 2.2], [8, -36, 3, 1.8], [20, -56, 2.6, 1.6], [-50, 10, 2.4, 1.5], [62, 0, 2.4, 1.5]]) efcLmRock(x, z, w, h, w * 0.9);
  for (let i = 0; i < 70; i++) { const x = R.range(-68, 68), z = R.range(-68, 68); if (Math.abs(z) < 8) continue; efcLmBush(x, z, R.range(0.7, 1.4)); }
}
function efcCvGround() {
  efcLmGround((sp) => {
    sp.rect(0, -80, 80, -3.5, 3.5, 0.4, 1, 0.6); // the road
    sp.rect(1, 37, 43, -80, 80, 0.6, 1, 1.2); // the dry stream bed
    sp.rect(1, -32, -24, 3.5, 30, 0.4, 0.8, 0.8); sp.rect(1, 0, 6, 3.5, 36, 0.4, 0.8, 0.8); sp.rect(1, -40, -34, -36, -3.5, 0.4, 0.8, 0.8); // tracks
    for (const [x, z, r] of [[-45, 40, 16], [44, -42, 16], [20, 50, 12], [-20, -56, 12], [56, 30, 10], [-58, -30, 10]]) sp.disc(2, x, z, r, 3, 0.8, 2);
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
  inserts: [], // filled by the build (efcLmHut)
  extracts: [
    { id: 'x0', name: "Shepherd's path", x: -8, z: 66, r: 4.5, openAt: 0 },
    { id: 'x1', name: 'Culvert', x: 40, z: -20, r: 4.5, openAt: 0 },
    { id: 'x2', name: 'West road', x: -66, z: 0, r: 4.5, openAt: 600 },
  ],
  containers: [
    // the farmhouse first (tests stand the player at container 0, away from the column)
    ['crate', 'crate', -27, -34.5], ['bag', 'bag', -17, -33], ['crate', 'medical', -33, -48],
    // the weapons trucks: crates thrown off by the road (the elite post)
    ['crate', 'weapons', 2, -4.5], ['crate', 'weapons', 7, 4.5], ['crate', 'weapons', -3, -4.8], ['locker', 'locker', 11, -4.5], ['crate', 'medical', -6, 4.8],
    // the lead group and the wreck
    ['crate', 'crate', 21, -5], ['bag', 'bag', 30, 3.8], ['crate', 'crate', 34, -4.5],
    // the rear group
    ['crate', 'crate', -18, 5], ['bag', 'bag', -30, -4.5], ['crate', 'medical', -14, -4.8],
    // the chapel lookout
    ['crate', 'crate', 4, 34], ['bag', 'bag', 15, 34], ['locker', 'locker', 10, 38.6],
    // the country: terraces, slopes, the stream
    ['bag', 'bag', -40, 36], ['crate', 'crate', 48, 40], ['crate', 'medical', 40, -46], ['bag', 'bag', 44, 32], ['crate', 'crate', -52, -20], ['bag', 'bag', 20, -30], ['crate', 'crate', -12, 38],
  ].map(([kind, table, x, z], i) => ({ kind, table, x, z, yaw: (i * 2.39996) % 6.283 })),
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
  art: { cam: [52, 6, 10], look: [10, 1.5, 0], fov: 55 },
  build() { efcCvLevel(); },
  unload() { EFC_LM.splat = null; EFC_LM.R = null; EFC_LM.parts.length = 0; EFC_LM.far.length = 0; EFC_CV.apc = null; EFC_CV.rearApc = null; EFC_CV_BLOW.armed = false; EFC_CV_BLOW.cookAt = -1; },
  spawns: [[-12, 62], [-9, 62], [-6, 62], [-3, 62], [3, 62], [6, 62], [9, 62], [12, 62], [-12, 58], [-6, 58], [6, 58], [12, 58]],
  poi: EFC_CV_POI,
  dom: [[-24, 6], [4, 0], [28, -6]],
  lane: (x) => (x < -20 ? 'L' : x > 20 ? 'E' : 'M'),
  sniper: [10, 0, 34],
  zones: [
    ['Lead APC', 18, 36, -8, 8], ['Weapons trucks', -16, 18, -8, 8], ['Rear APC', -34, -16, -8, 8], ['Road', -70, 70, -8, 8],
    ['Chapel', 0, 22, 30, 50], ['Farmhouse', -36, -14, -50, -30], ['Culvert', 36, 44, -70, 70], ['North terraces', -70, 70, 14, 70], ['South slopes', -70, 70, -70, -14],
  ],
  efc: EFC_CV_RAID,
});
MAPS.push({ id: 'convoy', name: 'Lykos pass', tag: 'Convoy ambush', ok: true, campaignOnly: true, desc: 'An Occupier column halted on the valley road. The charges are already under the lead APC.' });
CLOTH_BREEZE.convoy = [0.9, 0.3, 3.2];
