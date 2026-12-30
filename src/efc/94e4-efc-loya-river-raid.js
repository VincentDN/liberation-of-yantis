/* River checkpoint: raid data (docs/contracts/CONTRACT.md, MapData) and the map definition. Heights: bank 5, riverbed 0.6 */
function efcRvLevel() {
  EFC_LM.R = rngOf(9441); EFC_RV.R = rngOf(9443); SR.rng = rngOf(9445);
  efcRvWalls(); efcRvRims(); efcRvBridge(); efcRvFootbridge(); efcRvTunnel(); efcRvDam(-86, -1); efcRvDam(86, 1);
  efcRvSteps(-10, -7, -25, -36, 1); efcRvSteps(7, 10, 25, 36, -1);
  efcRvHall(); efcRvCells(); efcRvMill(); efcRvInn(); efcRvGarage(); efcRvHouseA(); efcRvHouseB(); efcRvBarn();
  efcRvLanes(); efcRvQueue(); efcRvYard();
  EFC_RV_RAID.inserts = [[53.4, 50, 1, 0], [58, -49.4, 0, -1], [-56, -53.4, 0, -1], [-58, 55.4, 0, 1]].map((q) => efcRvShelter(...q));
  for (const c of EFC_RV_RAID.containers) if (c.y === undefined) c.y = +reliefAt(c.x, c.z).toFixed(2);
  efcRvCountry(); efcRvBackdrop(); efcRvGround();
  efcLmFlush();
}
const EFC_RV_RAID = {
  inserts: [], // filled by the build (efcRvShelter)
  extracts: [
    { id: 'x0', name: 'Downriver', x: 6.8, z: -59.6, y: 0.6, r: 4.5, openAt: 0 },
    { id: 'x1', name: 'West road', x: -60, z: -5.4, y: 5, r: 4.5, openAt: 0 },
    { id: 'x2', name: 'East road', x: 60.5, z: -4, y: 5, r: 4.5, openAt: 600 },
  ],
  containers: [
    // customs hall: armoury, public hall, upstairs, cellar (the elite post)
    ['crate', 'weapons', 5.06, -22, 14.6], ['crate', 'weapons', 1.62, -23.6, 15.6], ['crate', 'weapons', 8.8, -36.4, 9.4], ['locker', 'locker', 8.8, -30.6, 16.65, 0], ['crate', 'medical', 8.8, -25.6, 18.1], ['bag', 'bag', 5.06, -31, 21.6], ['crate', 'crate', 1.62, -20.6, 18.6],
    // holding cells, search lanes, tower, yard
    ['bag', 'bag', 5.06, -38.2, -21.2], ['crate', 'medical', 5.06, -31.9, -21.4], ['locker', 'locker', 5.06, -36.9, -20.25, Math.PI], ['crate', 'crate', 5, -21.4, -4.4], ['crate', 'crate', 5, -47.2, 28.4], ['bag', 'bag', 5, -53.6, 19.4],
    // mill
    ['crate', 'crate', 0.66, -9, 49.4], ['crate', 'medical', 0.66, -13.4, 50], ['bag', 'bag', 5, -10, 52.2], ['crate', 'crate', 5, -8.6, 53.2],
    // inn
    ['crate', 'crate', 5.06, 19.05, 18.95], ['bag', 'bag', 8.2, 25.6, 10.8], ['crate', 'medical', 8.2, 25.4, 19.9],
    // garage and shop
    ['crate', 'crate', 5.06, 29.8, -22.4], ['locker', 'locker', 5.06, 30.9, -13.65, -Math.PI / 2], ['crate', 'medical', 5.06, 35.6, -21.8],
    // houses and barn
    ['bag', 'bag', 5.06, 48.4, 13], ['crate', 'crate', 8, 44.4, 18.4], ['crate', 'crate', 5.06, 43.8, -20.4], ['crate', 'medical', 5.06, 48.4, -21.3], ['crate', 'crate', 5.06, 43, -47.6 + 0.2], ['bag', 'bag', 7.55, 50.6, -48.6],
    // the queue, the riverbed
    ['bag', 'bag', 5, 41.6, -2.6], ['bag', 'bag', null, 9.2, 1.6], ['crate', 'crate', null, -8.4, -10.6], ['bag', 'bag', null, 7.4, 55.4],
  ].map(([kind, table, y, x, z, yaw], i) => Object.assign({ kind, table, x, z, yaw: yaw === undefined ? (i * 2.39996) % 6.283 : yaw }, y === null ? {} : { y })),
  guards: [
    { x: -29, z: 14, y: 5.06, r: 9, n: 3, elite: true }, // the customs hall
    { x: 16.6, z: 0.4, y: 5, r: 6, n: 2, elite: false }, // the outer barrier on the bridge
    { x: 28, z: -17, y: 5.06, r: 8, n: 2, elite: false }, // the garage
    { x: -10, z: 50.4, y: 0.66, r: 7, n: 2, elite: false }, // the mill
    { x: -33, z: -17.4, y: 5.06, r: 7, n: 2, elite: false }, // the holding cells
  ],
  rule: { post: 40, extract: 40 },
};
const EFC_RV_POI = [ // [x, y, z, lane, hold]
  [-52, 5, 0, 'L'], [-41, 5, 4.6, 'L'], [-28, 5, -4.2, 'L', 1], [-16.4, 5, 0, 'L'], [-34, 5.06, 13, 'L', 1], [-24, 5.06, 15.4, 'L', 1], [-33, 8.8, 9.6, 'L', 1], [-24, 1.62, 17.4, 'L', 1], [-33, 5.06, -17, 'L', 1], [-46, 5, 22, 'L'], [-30, 5, 30, 'L'], [-22, 5, -28, 'L'], [-44, 5, -28, 'L'],
  [0, 5, 0, 'M', 1], [-3, 5.02, 40, 'M'], [8.6, 0.6, 0, 'M', 1], [-8.4, 0.6, 0, 'M'], [-7.6, 0.6, 16, 'M'], [-9.4, 0.66, 48, 'M', 1], [-11, 5, 50.6, 'M', 1], [6.4, 0.6, -24, 'M'], [6.8, 0.6, 20, 'M'],
  [16.6, 5, 0, 'E', 1], [29, 5, 4.4, 'E'], [26, 5.06, 13.6, 'E', 1], [28, 5.06, -15, 'E', 1], [30, 5, -8.8, 'E'], [40, 5, -30, 'E'], [46, 5.06, 13, 'E', 1], [46, 5.06, -16.6, 'E', 1], [45, 5.06, -47, 'E', 1], [36, 5, 28, 'E'], [24, 5, -38, 'E'],
];
MAP_DEFS.river = efcLmDef({
  bounds: { x0: -64, x1: 64, z0: -64, z1: 64 },
  near: { x: 66, z: 66 },
  relief: { fn: efcRvH, pad: 44 },
  textures: [...new Set([...EFC_LM_TEXTURES, 'drystone', 'shutter', 'bark', 'strata'])],
  surfaces: [...new Set([...PORT_SURFACES, 'ripple', 'logend'])],
  kit() { efcYvPortKit(); TEX.cyfol = cyFloraAtlas(); },
  materials(M) {
    makePortMaterials(M);
    M('drystone', { tex: 'drystone', grime: 0.4, dust: 0.4, macro: 0.3, pom: 0.04 });
    M('cyfol', { tex: 'cyfol', cut: 0.42, rough: 0.8, env: 0.35, macro: 0.25, scale: 1, noNormal: true }); makeWind(MAT.cyfol, WIND_AMP.cyfol, { leaf: true, cards: true });
    M('bark', { tex: 'bark', rough: 0.95, macro: 0.3, dust: 0.1, grime: 0.5 }); M('logend', { tex: TEX.logend ? 'logend' : 'wood', macro: 0.15 });
    if (TEX.strata) M('rvcliff', { tex: 'strata', scale: 5.5, macro: 0.5, grime: 0.35, streak: 0.4, dust: 0.1, pom: 0.05 }); else M('rvcliff', { tex: 'rock', macro: 0.5, grime: 0.4 });
    // clear window panes (the greenhouse glass, 02n)
    const t = glassPaneTexture(), g = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.06, metalness: 0, envMapIntensity: 0.9, side: THREE.DoubleSide });
    Object.assign(g.userData, { noShadow: true, noAO: true, noReceive: true, own: [t] }); MAT.glassT = g;
    M('efcLeaf', { color: [1, 1, 1], rough: 0.92, env: 0.12, macro: 0.05 });
  },
  light: { d: 0.75, lampTop: 13 }, // the lamps of the upper floors stand 10 m above the riverbed
  atmo: Object.assign({}, EFC_LM_ATMO, { aoFloor: 0.36, lamps: 0.75, winLit: 0.1 }), // lamps lit in the rooms
  art: { cam: [9, 8.5, 30], look: [-8, 4.5, 0], fov: 58 },
  build() { efcRvLevel(); },
  // warm valley ambience: the dry wind bed, the stream along its bed, cicadas in the grove and on the terraces
  sound: { pack: 'amb_simoun', bed: 0.3,
    loops: () => [-52, -26, 0, 26, 52].map((z) => ({ id: 'a_waves', p: [0.5, 0.4, z], gain: 0.2, ref: 4, roll: 1.4, max: 60 })).concat([[-40, -44], [34, 44]].map(([x, z]) => ({ id: 'a_cicadas', p: [x, 8, z], gain: 0.2, ref: 9, roll: 1.2, max: 110 }))),
    spots: EFC_LM_SOUND.spots.filter((s) => s.id === 'a_gust' || s.id === 'a_dove') },
  spawns: [[-22, 29], [-20, 31], [-24, 31], [-20, 27.4], [18, 28.6], [20, 30], [22, 28.6], [24, 30.2], [18, 31.6], [26, 28.4], [-27, 29], [-29, 31]],
  poi: EFC_RV_POI,
  dom: [[-30, 13], [0, 0], [28, -8.6]],
  lane: (x) => (x < -14 ? 'L' : x > 14 ? 'E' : 'M'),
  sniper: [-17, 8.6, -11],
  zones: [
    ['Customs hall', -38, -18, 8, 24], ['Search lanes', -38, -18, -7, 7], ['Holding cells', -40, -26, -24, -14], ['Watchtower', -24, -14, -14, -8], ['Seized cars', -60, -42, 10, 34], ['Olive grove', -64, -16, -64, -28],
    ['Road bridge', -13, 13, -5, 5], ['Footbridge', -16, 11, 38.5, 41.5], ['Mill', -15, -5, 46, 56], ['River', -15, 14, -64, 64],
    ['Outer barrier', 13, 23, -6, 6], ['Garage', 20, 38, -24, -5], ['Inn', 18, 32, 5, 21], ['House', 42, 52, 10, 20], ['Cottage', 42, 51, -24, -12], ['Barn', 40, 54, -52, -42], ['Terraces', 18, 64, 28, 64], ['Road', -64, 64, -6, 6],
  ],
  surface: (p) => (p.x > -16 && p.x < 15 && p.y < 3 ? 'gravel' : Math.abs(p.z) < 3.8 && p.y < 5.3 ? 'concrete' : p.y > 5.3 ? 'wood' : 'gravel'),
  efc: EFC_RV_RAID,
});
MAPS.push({ id: 'river', name: 'Potami bridge', tag: 'Occupier checkpoint', ok: true, campaignOnly: true, desc: 'An Occupier customs post on the bridge over the gorge. Cross by the road, the footbridge or the riverbed.' });
CLOTH_BREEZE.river = [0.9, 0.3, 3.2];
