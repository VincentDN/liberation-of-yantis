/* LoYa: where the camp is once the band has moved (98i, GREATEST.md W16, W31). The same fire, people, beam, guns, cloth and bread in another
   place, on the map where that camp would be defended (efcDefMap, 98d):
   - the lodge on Elatos ridge: Oros Camp, the band's first. Its numbers are the ones written in 98i, 98j and 98l;
   - the farm at the crossroads: any town or village without a site of its own kind (the coast and the hills: 98m2). Its walled yard outside the place, the wounded under a tarpaulin by the wall;
   - the fort: Ghoravi, in the compound the Occupier left, the wounded in his barracks.
   A site gives the numbers those files read; what stands on the ground is built with the map (efcHomeFarm, efcHomeFort). */
const EFC_HOME_RING = (x, z) => [ // the seats round a fire at (x, z), as round the lodge's
  { x: x + 0.1, z: z + 2.35, at: 'fire', pose: 'guitar', stump: true },
  { x: x - 1.88, z: z - 0.12, at: 'fire', pose: 'warm', by: true }, { x: x + 1.56, z: z + 1.24, at: 'fire', pose: 'mug', by: true }, { x: x - 0.46, z: z - 1.7, at: 'fire', pose: 'lean', by: true },
  { x: x + 1.84, z: z + 0.38, at: 'fire', pose: 'rifle', by: true }, { x: x - 1.7, z: z + 0.72, at: 'fire', pose: 'mug', by: true }, { x: x + 0.46, z: z - 1.7, at: 'fire', pose: 'warm', by: true },
];
const EFC_HOME_SITES = {
  lodge: { map: EFC_HOME.map, start: EFC_HOME.start, fire: EFC_FOLK.fire, seats: EFC_FOLK.seats, beds: EFC_FOLK.beds, beam: EFC_FOLK.beamAt, rack: {}, table: {}, line: { ...EFC_YARD.line, own: false } },
  farm: {
    map: 'roadblock', start: { x: 39, z: 6.4, yaw: 0 }, fire: { x: 40.6, z: 15.4 }, // in by the farm's gate
    seats: [...EFC_HOME_RING(40.6, 15.4), { x: 43.4, z: 8.3, yaw: 0.25, pose: 'watch' },
      { x: 47.2, z: 19.6, yaw: 0.5, pose: 'cross' }, { x: 45.4, z: 18.4, yaw: 1.0, pose: 'stand' }, { x: 33.0, z: 19.4, yaw: -0.5, pose: 'cross' }, { x: 49.2, z: 12.4, yaw: -1.5, pose: 'stand' }, { x: 34.6, z: 12.6, yaw: -2.0, pose: 'cross' }],
    beds: [13.9, 15.05, 12.75, 16.2, 11.6, 17.35, 18.5].map((z) => [54.9, z, 1, 0.42]), // the middle of the row first
    beam: { x: 50, w: 9, h: 0.5, deep: 0.24, y: 3.6, z: 20.52 }, // over the barn's door
    rack: { x: 42.0, z: 21.0 }, table: { x: 36.3, z: 18.2, yaw: -0.2 }, line: { a: [33.9, 10.5, 3.6], b: [44.1, 10.5, 3.6], own: true },
  },
  fort: {
    map: 'outpost', start: { x: -2.6, z: -4.4, yaw: -1.25 }, fire: { x: -14, z: -0.8 },
    seats: [...EFC_HOME_RING(-14, -0.8), { x: -1.8, z: -8.4, yaw: 0.1, pose: 'watch' },
      { x: -11.8, z: 4.9, yaw: 0.2, pose: 'cross' }, { x: -20.4, z: 0.9, yaw: -1.5, pose: 'stand' }, { x: -18.4, z: -4.8, yaw: -2.4, pose: 'cross' }, { x: -9.4, z: 3.9, yaw: 0.8, pose: 'stand' }, { x: -4.0, z: 4.4, yaw: 1.2, pose: 'cross' }],
    beds: [[-13, 17.1, 1], [-16.2, 17.1, 1], [-9.8, 17.1, 1], [-19.4, 17.1, 1], [-9.2, 6.9, 1], [-19.4, 6.9, -1], [-10.6, 11.8, 1, 0.42]], // his bunks, and one cot
    beam: { x: -14, w: 11, h: 0.5, deep: 0.2, y: 3.1, z: 5.82 }, // along the barracks, over the door
    rack: { x: -19.3, z: 5.1 }, table: { x: -9.3, z: -2.9, yaw: 1.2 }, line: { a: [-6.2, -6.8, 3.6], b: [-6.4, 3.6, 3.6], own: true },
  },
};
/* Which one: by the settlement the camp is at; nothing said is Oros Camp */
function efcHomeSiteFor(at) { return !at || at === EFC_CAMP.first || !EFC_YARD.places[at] ? 'lodge' : efcDefMap({ region: at }) === 'outpost' ? 'fort' : 'farm'; }
function efcHomeSite(id) {
  const S = EFC_HOME_SITES[id], H = EFC_HOME, F = EFC_FOLK, Y = EFC_YARD; H.site = id; H.map = S.map; H.start = S.start;
  F.fire = S.fire; F.seats = S.seats; F.beds = S.beds; F.beamAt = S.beam;
  Object.assign(Y.rack, { lit: 0.9 }, S.rack); Object.assign(Y.table, S.table); Object.assign(Y.line, S.line);
}
Object.assign(EFC_HOME_SITES.lodge.rack, EFC_YARD.rack); Object.assign(EFC_HOME_SITES.lodge.table, EFC_YARD.table);

/* ---------- Built with the map ---------- */
/* The fire with its benches, the rack, the table and the poles, on a yard at height y */
function efcHomeCamp(y) {
  const M = DECOR, { x, z } = EFC_FOLK.fire, K = EFC_YARD.rack;
  M.place(PF.smFire(), x, y - 0.02, z, 0); M.lamp(x, y + 0.6, z, [1, 0.48, 0.18], EFC_HOME_SITES[EFC_HOME.site].glow || 0.7, 3.6);
  efcElBench(x, y, z - 1.7, 0, 1.9); efcElBench(x - 1.8, y, z + 0.3, Math.PI / 2 + 0.2, 1.8); efcElBench(x + 1.7, y, z + 0.8, Math.PI / 2 - 0.3, 1.8);
  efcYardBuild(y);
  const hang = EFC_HOME_SITES[EFC_HOME.site].hang; if (hang) return void M.place(PF.hangLamp(false, 0.2), hang[0], y + hang[1], hang[2], 0); // from a beam or an eave that is there
  const px = K.x + K.w / 2 + 0.45; efcElPost(px, K.z + 0.3, y - 0.3, y + 2.8, 0.07); // the lamp over the guns hangs from an arm
  M.save().move(px, y + 2.65, K.z + 0.3).color([0.42, 0.31, 0.21]).local(1); M.boxB('wood', -1.5, 0.1, 0, 0.07, -0.035, 0.035); M.restore(); M.place(PF.hangLamp(false, 0.2), px - 1.4, y + 2.67, K.z + 0.3, 0);
}
/* The farm's yard, levelled, without the car and the cart; along its east wall the wounded, under a tarpaulin, their heads to the wall */
function efcHomeFarm(build) {
  const vehicle = efcLcVehicle, y = reliefFlat(42, 15, 14.4, 5, 0, { margin: 0.3, fade: 2 });
  efcLcVehicle = () => 0; try { build(); } finally { efcLcVehicle = vehicle; }
  efcLcKeep(42, 14.6, 15, 6); efcHomeCamp(y);
  for (const [x, z] of EFC_FOLK.beds) DECOR.place(PF.efcLcCot(), x, y, z, 0);
  smTarp(54.8, y, 15.05, Math.PI / 2, 8.6, 3.3, 2.1, 2.6, [0.4, 0.42, 0.32]); DECOR.lamp(54.4, y + 1.9, 15, [1, 0.74, 0.45], 0.8, 5);
}
function efcHomeFort() { efcHomeCamp(0); DECOR.place(PF.efcLcCot(), -10.6, 0, 11.8, 0); }
const efcHomeFarm0 = efcRbFarm, efcHomeFort0 = efcOpMotorPool, efcHomeFlag0 = efcLcFlag;
efcRbFarm = function () { if (EFC_HOME.built) efcHomeFarm(efcHomeFarm0); else efcHomeFarm0(); };
efcOpMotorPool = function () { efcHomeFort0(); if (EFC_HOME.built && EFC_HOME.site === 'fort') efcHomeFort(); };
efcLcFlag = function (...a) { if (EFC_HOME.built) EFC_LC_FLAG.color = EFC_LC_FLAG.ours; return efcHomeFlag0(...a); };
