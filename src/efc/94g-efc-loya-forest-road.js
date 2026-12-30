/* LoYa mission map "Forest road" (id 'forest'): the second place a convoy is ambushed (22 Dec 2026), so that the campaign does not stop every
   column on Lykos pass. Ported from Partisan's forest road level (island/convoy/levels/forest-road.js): a road through pine woods, a pine felled
   across it, fallen trunks and rocks along one verge, the woodcutters' stacks along the other.
   140 m square (x, z in -70..70). As on Lykos (94b) the road runs west to east along z = 0 at y 0, so the column, its loot and its crews
   (97c) stand at the same places. South: the clearing the woodcutters left, stumps and log stacks up to the edge of the trees, from where the
   road lies open; behind it their yard, a timber barn and a house. North: the wooded slope with the Occupier lookout, the forester's house and a ruin.
   Land and houses: the country kit (94d). Trees, logs and what the crowns hide: Elatos (94e2, 94e3). */
const EFC_FR_CUT = { x0: -17, x1: 43, z0: -37, z1: -6 };
/* 1 in the clearing, 0 under the trees, ragged at the edge */
function efcFrClear(x, z) { const C = EFC_FR_CUT, d = Math.min(x - C.x0, C.x1 - x, z - C.z0, C.z1 + 6 - z) + (efcLcNz(x, z, 9, 14) - 0.5) * 7; return smoothstep(-1.5, 2, d); }
function efcFrHeight(x, z) {
  const a = Math.abs(z), n = efcLcNz(x, z, 22, 7) - 0.5, cut = efcFrClear(x, z);
  const yard = z < 0 ? smoothstep(-52, -45, x) * (1 - smoothstep(-11, -4, x)) * smoothstep(28, 34, a) * (1 - smoothstep(50, 57, a)) : 0; // the yard lies level
  const h = z > 0 ? 12.5 * smoothstep(8, 60, z) : 3.6 * smoothstep(8, 34, a) + 6.5 * smoothstep(36, 70, a);
  return lerp(h + n * lerp(3.4, 1.2, cut) * smoothstep(9, 26, a), 4.2, yard) - 0.45 * smoothstep(5.2, 6.4, a) * (1 - smoothstep(7, 8.6, a)) + efcLcRim(x, z, 66) * smoothstep(8, 80, a); // the dip: ditches along the road
}
function efcForestLevel() {
  efcLcBegin(9631); const E = EFC_EL; E.R = EFC_LC.R; E.keep = []; E.trees = []; EFC_EL_CROWNS.clear();
  efcLcKeep(0, 0, 90, 5.6); efcLcKeep(2, 0, 33, 8.5); efcLcKeep(0, 60, 14, 4); efcLcKeepRaid(EFC_FR_RAID);
  efcCvColumn(0x4a3c2b); // 97c: the felled trees
  efcFrLookout(); efcFrYard(); efcFrClearing(); efcFrSlope();
  EFC_FR_RAID.inserts = EFC_FR_INSERTS.map(([x, z, dx, dz]) => efcLcHut(x, z, dx, dz));
  efcFrTrees(); efcFrUndergrowth();
  efcLcRock(33.9, 21.3, 2.8, 1); // beside the rocket crate (97c): from there the APC lies open and the MRAP is hidden, one turret at a time, as on Lykos
  efcElBackdrop((x, z) => Math.abs(z) < 9);
  efcFrGround();
  efcLcSettle(EFC_FR_RAID, EFC_FR_POI);
  efcLmFlush();
}
/* North: the lookout's concrete hut on a shelf above the trees by the road, its mast and flag, bags towards the road */
function efcFrLookout() {
  const M = DECOR, y = reliefFlat(10, 35, 9, 5, 0, { y: 7 }); efcLcKeep(10, 34, 9, 4.5);
  efcLcPostHut(11, 41, 2, {});
  sandbagWall(6.5, 30.8, 3.4, 0, { deep: 2, ground: gy0 }); sandbagWall(14, 31, 3, 0.1, { deep: 2, ground: gy0 });
  M.place(PF.efcLcMast(12), 18, y, 36.4, 0); M.place(PF.efcLcAmmo(), 4.4, y, 35.6, 0.3); M.dyn('crate', 3.4, y, 33.2, 0.4, { s: 0.6 }); M.place(PF.smFire(), 12.4, y, 34.4, 0);
  efcLcFlag(2.4, 31.4, 7);
}
/* South: the woodcutters' yard behind the clearing: a timber barn, their house, seasoned stacks, a cart */
function efcFrYard() {
  const M = DECOR;
  efcLcBarn(-20, -44, 0, { key: 'boards', tint: [0.6, 0.48, 0.37], seed: 71 });
  efcLcCottage(-36, -43, 0, { key: 'stone', seed: 72 });
  efcElLogPile(-31.5, -31.5, 5, 4, 0.25, 11, 'x'); efcElLogPile(-10.4, -41, 5, 3, 0.26, 12); efcElLogPile(-15, -31.2, 4.6, 3, 0.24, 13, 'x');
  M.place(PF.smCart(), -26.6, reliefFlat(-26.6, -37, 1.4, 1.6), -37, 0.5); efcLcKeep(-26.6, -37, 2.4);
  M.place(PF.woodpile(2.4, 1.2, 0.5), -29.4, gy0(-29.4, -42), -42, Math.PI / 2); efcLcKeep(-29.4, -42, 1.6);
  M.place(PF.efcLcTrough(), -31, gy0(-31, -36.6), -36.6, 0.2); efcLcKeep(-31, -36.6, 1.4);
}
/* The clearing: stumps, stacks to crouch behind, trunks left lying; low enough by the road to shoot over (Partisan's south verge) */
function efcFrClearing() {
  const R = EFC_LC.R;
  for (const [x, z, L, n, s, ax] of [[-9, -19, 5, 3, 1, 'x'], [11, -21.5, 5.4, 3, 2, 'x'], [28, -18.5, 5, 3, 3, 'x'], [38.4, -27, 5, 4, 4, 'z'], [0.5, -31.6, 5.2, 3, 5, 'x'], [22, -33, 5.2, 3, 6, 'x']]) efcElLogPile(x, z, L, n, 0.25, s + 20, ax);
  for (const [x, z, a, L] of [[2, -11.4, 0.05, 7], [19, -12.4, -0.12, 6], [-12, -12, 0.2, 6], [33, -11.6, 0.1, 6], [18, -27, 0.7, 7], [-5, -25, -0.5, 6]]) efcElTrunk(x, z, a, L, R.range(0.3, 0.36), 1 + (Math.round(x + 20) % 4));
  for (let i = 0, k = 0; i < 400 && k < 46; i++) { const x = R.range(-17, 43), z = R.range(-37, -9.5); if (efcFrClear(x, z) < 0.6 || !efcLcFree(x, z, 0.9) || EFC_EL.keep.some((q) => hyp(q[0] - x, q[1] - z) < q[2] + 0.9)) continue; efcElStumpAt(x, z, 1 + (k++ % 5)); }
}
/* The slopes: the forester's house, a ruin, a hunter's hut; rocks and trunks along the north verge, outcrops among the trees */
function efcFrSlope() {
  efcLcCottage(-42, 38, 2, { key: 'stone', seed: 73 }); efcLcStoneWall([[-49, 30.6], [-44, 30.6]]); efcLcStoneWall([[-40, 30.6], [-35, 30.6], [-35, 42]]);
  efcLcRuin(44, 36, 2, 6); efcLcCottage(43, -47, 0, { key: 'stone', seed: 74, kit: 'store' }); efcLcRuin(-54, -22, 1, 7);
  for (const [x, z, s] of [[-10, 11.4, 1.9], [16, 11, 1.8], [-24, 11.8, 1.7], [44, 11.4, 2], [-46, 11.6, 1.9], [-32, -12, 1.8], [-50, -11.4, 1.7], [54, -12, 1.9]]) efcLcRock(x, z, s);
  for (const [x, z, a, L] of [[3, 11.2, 0.06, 7], [27, 12, -0.1, 6], [-36, 15, 0.5, 6], [36, 20, 1.1, 7], [-16, 24, 0.4, 6], [-6, 54, 0.9, 7], [28, 50, 2.2, 6], [-52, -38, 1.7, 6], [4, -50, 0.3, 7], [58, -34, 1.2, 6]]) efcElTrunk(x, z, a, L, 0.33, 1 + (Math.round(x + 60) % 4));
  for (const [x, z, s] of [[-28, 21, 2.6], [-4, 22.6, 2.4], [27, 24.4, 2.8], [56, 19, 2.6], [-60, 26, 2.6], [-26, 56, 3], [22, 58, 2.8], [34, 46, 2.6], [60, 44, 2.6], [-40, -22, 2.6], [-60, -42, 3], [16, -46, 2.6], [30, -58, 3], [-34, -60, 2.8], [2, -60, 2.6], [56, -22, 2.8], [62, -40, 2.6]]) efcLcOutcrop(x, z, s);
  for (const [x, z] of [[-24, -22], [-22, -27], [-39, -36], [48, -14], [47, -32], [30, -41], [8, -41], [-8, 14], [22, 15.4], [12, 16], [31, 15], [8, 20], [38, 17], [17, 20.6]]) efcElStumpAt(x, z);
}
/* May a tree stand here? Off the road, the clearing, the plots, the logs and the loot, and off the slope between the rocket crate (97c), the
   dug-in line (99) and the road: from there the whole column is in sight, and the column sees whoever stands there, as on Lykos */
function efcFrFree(x, z, r) { return Math.abs(z) > 9 + r && !(z > 0 && z < 23 && x > 2 && x < 43) && efcFrClear(x, z) < 0.35 && efcLcFree(x, z, r) && !EFC_EL.keep.some((k) => hyp(x - k[0], z - k[1]) < k[2] + r * 0.6); }
/* Firs, with stone pines between them where the light comes in: along the road and round the clearing */
function efcFrTrees() {
  const R = EFC_LC.R, M = DECOR, T = EFC_EL.trees; let pines = 0;
  for (let i = 0; i < 9000 && T.length < 380; i++) {
    const x = R.range(-82, 82), z = R.range(-82, 82), gap = lerp(8, 3.8, smoothstep(0.34, 0.6, efcLcNz(x, z, 17, 2)));
    if (!efcFrFree(x, z, 1.4) || T.some((t) => hyp(t[0] - x, t[1] - z) < gap)) continue;
    T.push([x, z]); const y = smY(x, z, 0.3) - 0.05;
    if (pines < 46 && (Math.abs(z) < 24 || efcFrClear(x, z - 6) > 0.4) && R() < 0.55) { pines++; M.place(PF.efcLcPine(R.pick([9, 11]), 1 + Math.floor(R() * 3)), x, y, z, R() * TAU, { s: R.range(0.9, 1.15), tint: [0.7, 0.74, 0.62] }); continue; }
    const u = R(), h = u < 0.14 ? 4.5 : u < 0.34 ? 8 : u < 0.7 ? 12 : 15, base = h > 10 ? (h > 13 ? 3.4 : 2.5) : 0, k = R.range(0.56, 0.8), s = R.range(0.88, 1.12);
    M.place(PF.efcElFir(h, 1 + Math.floor(R() * 3), base), x, y, z, R() * TAU, { s, tint: [k * 0.92, k, k * 0.82] }); efcElCanopy(x, y, z, h * s, (base || 1.1) * s);
  }
}
/* Ferns and juniper under the trees, tufts and saplings in the clearing: nothing here stops anyone */
function efcFrUndergrowth() {
  const R = EFC_LC.R, M = DECOR;
  for (let i = 0; i < 3000; i++) {
    const x = R.range(-76, 76), z = R.range(-76, 76), n = efcLcNz(x, z, 13, 6); if (Math.abs(z) < 6 || !efcLcFree(x, z, 0.4)) continue;
    const y = gy0(x, z) - 0.05, cut = efcFrClear(x, z), k = R.range(0.5, 0.72), tint = [k * R.range(1, 1.15), k, k * 0.62];
    if (cut < 0.4 && n > 0.45 && R() < 0.5) M.place(PF.fern(R() < 0.6 ? 'fernA' : 'fernB', R.pick([0.8, 1.0]), 1 + Math.floor(R() * 4), 8), x, y, z, R() * TAU, { s: R.range(0.8, 1.2), tint: [0.6, 0.62, 0.5] });
    else if (n > 0.55 || (cut > 0.5 && R() < 0.35)) M.place(PF.clump(R() < 0.6 ? 'grass' : 'grassT', 'leafB', 0.8, 0.5, 3, 1 + Math.floor(R() * 4)), x, y, z, R() * TAU, { s: R.range(0.7, 1.2), tint });
    else if (R() < (cut > 0.5 ? 0.05 : 0.14) && Math.abs(z) > 9) M.place(PF.snowBush(1.2), x, y - 0.05, z, R() * TAU, { s: R.range(0.55, 1.1) });
  }
  for (let i = 0; i < 130; i++) { const x = R.range(-74, 74), z = R.range(-74, 74); if (Math.abs(z) > 6 && efcLcFree(x, z, 0.4)) M.place(PF.efcLcRock(R.pick([0.2, 0.3, 0.45]), 1 + (i % 6)), x, gy0(x, z) - 0.04, z, R() * TAU, { nocol: true, cls: 2 }); }
}
const EFC_FR_GROUND = Object.assign({}, EFC_LM_GROUND, { base: 'humus', l2: 'dirt', dirt: [0.4, 0.34, 0.26] });
function efcFrGround() {
  efcLcGround((sp) => {
    sp.rect(1, -80, 80, -3.4, 3.4, 0.7, 1, 0.8); // packed earth, not asphalt: a forest road
    for (const s of [-1, 1]) sp.rect(1, -34, 36, s > 0 ? 3.6 : -6, s > 0 ? 6 : -3.6, 1.2, 0.5, 1.4);
    sp.path(1, [[-25, -4], [-25.4, -16], [-24.6, -30], [-21, -38]], 1.7, 0.6, 0.85, 1); sp.rect(1, -31, -15, -39, -33, 1.6, 0.6, 1.6);
    sp.path(1, [[-22, -30], [-6, -28.4], [14, -29], [32, -30]], 1.2, 0.6, 0.6, 1.2); sp.path(1, [[36, -30], [40, -38], [43, -42]], 1.0, 0.5, 0.6, 0.8);
    sp.path(1, [[-4, 5], [-2, 15], [-3, 25], [4, 29], [10, 33]], 1.4, 0.6, 0.8, 0.9); sp.path(1, [[-40, 5], [-41, 18], [-42, 33]], 1.1, 0.5, 0.7, 0.8);
  }, { ground: EFC_FR_GROUND, tones: { scrub: [0.045, 0.07, 0.028], dirt: [0.2, 0.175, 0.125], dry: [0.125, 0.155, 0.06], rock: [0.09, 0.115, 0.065] } });
}

/* ---------- Raid data (docs/contracts/CONTRACT.md, MapData) ---------- */
const EFC_FR_INSERTS = [[-60, 60, -1, 0], [60, 60, 0, 1], [60, -60, 1, 0], [-60, -60, 0, -1], [64, 24, 1, 0]];
const EFC_FR_RAID = {
  inserts: [], // filled by the build (efcLcHut)
  extracts: [
    { id: 'x0', name: "Forester's path", x: -8, z: 66, r: 4.5, openAt: 0 },
    { id: 'x1', name: 'Timber track', x: 12, z: -65, r: 4.5, openAt: 0 },
    { id: 'x2', name: 'West road', x: -66, z: 0, r: 4.5, openAt: 600 },
  ],
  containers: [
    // the yard first (tests stand the player at container 0, away from the column)
    ['crate', 'crate', -20.5, -35], ['bag', 'bag', -35.3, -41], ['crate', 'medical', -37.9, -43.5], ['bag', 'bag', -18.5, -43],
    // the lookout
    ['crate', 'crate', 5.6, 34], ['bag', 'bag', 15.6, 34], ['locker', 'locker', 11.2, 39.2, 0], ['crate', 'medical', 12.6, 40.6],
    // the clearing, the forester's house, the hunter's hut, the ruins
    ['bag', 'bag', -42, 37], ['crate', 'crate', -43.5, 39.4], ['bag', 'bag', 44, -46], ['crate', 'medical', 42.4, -48], ['crate', 'crate', 44.8, 33.3], ['bag', 'bag', 31, -28], ['crate', 'crate', -50.6, -20],
  ].map(([kind, table, x, z, yaw], i) => ({ kind, table, x, z, up: 0, yaw: yaw === undefined ? (i * 2.39996) % 6.283 : yaw }))
    .concat(EFC_CV_RAID.containers.filter((c) => Math.abs(c.z) < 6).map((c) => ({ ...c }))), // what lies by the road is the column's: as on Lykos
  guards: [
    ...EFC_CV_RAID.guards.slice(0, 3).map((g) => ({ ...g })), // the column's crews
    { x: 10, z: 34, r: 7, n: 2, elite: false }, // the lookout
    { x: -24, z: -33, r: 7, n: 2, elite: false }, // the woodcutters' yard
  ],
  rule: { post: 40, extract: 40 },
};
const EFC_FR_POI = [
  [-40, 0, 0, 'M'], [-24, 0, 5, 'M'], [-10, 0, -5, 'M'], [4, 0, 5, 'M', 1], [16, 0, -5, 'M'], [28, 0, -5, 'M'], [42, 0, 0, 'M'], [56, 0, 0, 'M'],
  [-28, 0, 28, 'L'], [-42, 0, 32, 'L'], [-14, 0, 40, 'L'], [10, 0, 34, 'L', 1], [30, 0, 36, 'L'], [52, 0, 28, 'L'],
  [-24, 0, -33, 'E', 1], [-44, 0, -28, 'E'], [6, 0, -27, 'E'], [16, 0, -38, 'E'], [36, 0, -38, 'E'], [54, 0, -28, 'E'],
];
/* Late morning: the sun behind the clearing, haze between the trees */
const EFC_FR_ATMO = Object.assign({}, EFC_LM_ATMO, {
  sun: [-0.5, 0.66, -0.5], fog: [0.68, 0.73, 0.73], fogD: 0.0042, hemi: [0xbccdd8, 0x565540, 0.95], vmHemi: [0xb9cbd8, 0x4c4a34],
  envGround: 0x3c4030, bounce: [0.85, 0.85, 0.66], dust: [0.42, 0.37, 0.29], impact: [0.36, 0.29, 0.2], wind: [320, 0.08],
});
MAP_DEFS.forest = efcLmDef({
  bounds: { x0: -70, x1: 70, z0: -70, z1: 70 },
  relief: { fn: efcFrHeight, pad: 32 },
  textures: [...EFC_LM_TEXTURES, 'humus'],
  kit: () => { efcYvPortKit(); TEX.cyfol = cyFloraAtlas(); efcElKit(); },
  materials: (M) => { efcLcMaterials(M); efcElForestMaterials(M); },
  atmo: EFC_FR_ATMO,
  art: { cam: [30, 7.5, -30], look: [4, 1, 2], fov: 58 },
  build() { bendInit(MAP); efcForestLevel(); },
  unload() { bendClear(); EFC_LM.splat = null; EFC_LM.R = null; EFC_LM.parts.length = 0; EFC_LM.far.length = 0; EFC_EL.trees = []; EFC_EL.keep = []; EFC_EL_CROWNS.clear(); },
  spawns: [[-12, 62], [-9, 62], [-6, 62], [-3, 62], [3, 62], [6, 62], [9, 62], [12, 62], [-12, 58], [-2, 58], [0, 62], [12, 58]],
  poi: EFC_FR_POI,
  dom: [[-24, 5], [4, 0], [28, -5]],
  lane: (x) => (x < -20 ? 'L' : x > 20 ? 'E' : 'M'),
  sniper: [10, 7, 34],
  zones: [
    ['Road', -70, 70, -8, 8], ['Lookout', 0, 22, 28, 46], ['Forester’s house', -50, -34, 30, 46], ['Woodcutters’ yard', -44, -12, -50, -29], ['Clearing', -17, 43, -38, -8],
    ['South woods', -70, 70, 8, 70], ['North woods', -70, 70, -70, -8],
  ],
  efc: EFC_FR_RAID,
});
/* Blades in the clearing and along the road; under the trees hardly any */
Object.defineProperty(MAP_DEFS.forest, 'grass', { value: Object.assign({}, EFC_LC_GRASS, {
  density: (x, z) => EFC_LC_GRASS.density(x, z) * (0.12 + 0.88 * Math.max(efcFrClear(x, z), 1 - smoothstep(8, 11, Math.abs(z)))),
  dens: 26, colors: [[0.12, 0.17, 0.06], [0.24, 0.3, 0.11], [0.42, 0.42, 0.2]], seed: 9632,
}) });
MAPS.push({ id: 'forest', name: 'Forest road', tag: 'Convoy ambush', ok: true, campaignOnly: true, desc: '' }); // desc: 97c
CLOTH_BREEZE.forest = [0.7, 0.2, 3];
