/* LoYa: the camp defence (GREATEST.md W19: "He finds the camp, and you defend it in person or lose it and move"). The hunters catch the band
   at its camp (island/shared/campaign/defence.js, Partisan's) and the fight is the town defence of 98d: get ready, three waves, hold until
   they give up. The operation says camp: the id of the place that is the camp now (island/loya/camp.js).
   - Oros Camp, the band's first: Partisan fights in a cave; here the camp is the log lodge on Elatos ridge, with its bunkhouse, its fire and
     the breastworks round the yard, and the fire is what you hold. No vehicle comes up there: the last wave is on foot.
   - a camp the band fell back to is a free place: fought where that place would be defended (98d), as Partisan does in the open.
   Your own stores are no loot: the camp's containers are not there to be searched, only what the attackers carry. The Occupier's banners and
   his radio set are gone. Held or fallen goes home in the result as for a town; what a lost camp costs is the island's (overrun). */
const EFC_CAMP = { first: 'oros-camp', map: 'elatos', banner: [0.16, 0.42, 0.2], flags: 0 }; // flags: green banners hung on the map that is loaded
EFC_DEF_MAPS.elatos = {
  square: { x: 8.6, z: 20.6, r: 8.5, yaw: -Math.PI / 2 }, // the yard by the fire, looking at the gate
  flag: 0.3,
  mines: [[-16.5, 17.8], [-16.5, 20], [-16.5, 22.2]], // across the track, before the gate; laid when the band prepared
  ways: [{ x: -44, z: 9, say: 'up the track, west' }, { x: 3, z: -33, say: 'up from the sawmill, south' }, { x: 60, z: 14, say: 'through the trees, east' }, { x: 21, z: 66, say: 'over the ridge, north' }],
};
EFC_DEF_WORDS.camp = { spot: 'camp', load: 'They have found us. Hold the fire until they give up.', held: 'Take what they left, then come back to the fire.', home: 'Come back to the fire' };
function efcCampOp() { const op = EFC_LOYA_RAID.op; return efcDefWant() && op.camp ? op : null; }
const efcCampWords0 = efcDefWords;
efcDefWords = function (op = EFC_LOYA_RAID.op) { return op && op.defend && op.camp === EFC_CAMP.first ? EFC_DEF_WORDS.camp : efcCampWords0(op); };
const efcCampMap0 = efcDefMap;
efcDefMap = function (op) { return op.camp === EFC_CAMP.first ? EFC_CAMP.map : efcCampMap0(op); };

/* Your own stores: nothing to search */
const efcCampRoll0 = efcWorldRollList;
efcWorldRollList = function (seed) { return efcCampOp() ? { list: [], next: 1 } : efcCampRoll0(seed); };
/* A place of yours has no Occupier radio set to cut (96d), and HQ sends nobody else anyway */
const efcCampCut0 = efcCutHere;
efcCutHere = function () { return !efcDefWant() && efcCampCut0(); };
/* The lodge's banners: green cloth with the seahorse (98n), his diamond gone (built with the map, as the flags of 98d) */
const efcCampBanner0 = efcElBanner;
efcElBanner = function (x, y, z, rot, w = 0.8, h = 1.7) {
  if (EFC_DEF.built === 'bare') return; // nobody's (98q)
  if (!EFC_DEF.built) { efcCampBanner0(x, y, z, rot, w, h); return; }
  EFC_CAMP.flags++;
  efcElAt(x, y, z, rot, (M) => { M.cls = 1; M.color(EFC_CAMP.banner); M.boxB('canvas', -w / 2, w / 2, -h, 0, 0, 0.012); efcShfBanner(M, w, h, 0.016); M.color([0.3, 0.25, 0.2]); M.boxB('wood', -w / 2 - 0.06, w / 2 + 0.06, 0, 0.035, -0.01, 0.03); });
};
const efcCampUnload0 = mapUnload;
mapUnload = function () { efcCampUnload0(); EFC_CAMP.flags = 0; };
