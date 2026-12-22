/* LoYa: a camp that has moved is defended where it stands (GREATEST.md W71): on the beach, by the shepherd's cottage, in the farm's yard or in
   the fort, the very places you walk through between raids (98m, 98m2). It is the camp defence of 98f with another map and another fire:
   - the camp's own things stand there (fire, benches, cots, rack, table), built by 98m's functions, in the raid's own light and weather;
   - what you hold is the ground by the fire. The farm and the fort lie on a road, so there a vehicle comes with the last wave.
   The walls and mines of a prepared camp are 99i's; the raid's map is the site's, whatever map the town itself is defended on (98d). */
const EFC_CAMP_SITES = {
  coast: {
    square: { x: -71.5, z: 23, r: 8.5, yaw: Math.PI / 2 }, flag: 0.3,
    ways: [{ x: -56, z: 66, say: 'down the shore, south' }, { x: -24, z: 22, say: 'from the salt flat, east' }, { x: -62, z: -26, say: 'along the beach, north' }, { x: -36, z: -14, say: 'over the dunes, north-east' }],
  },
  hills: {
    square: { x: -28.4, z: 34.6, r: 8.5, yaw: Math.PI / 2 },
    ways: [{ x: 0, z: 62, say: 'down the goat track, south-east' }, { x: -62, z: 24, say: 'along the hillside, west' }, { x: -16, z: -16, say: 'up the terraces, north' }, { x: 16, z: 16, say: 'from the outpost, east' }],
  },
  farm: {
    square: { x: 39.5, z: 12.6, r: 8.5, yaw: Math.PI },
    ways: [{ x: -12, z: 2, say: 'from the crossroads, west' }, { x: 67, z: 0, say: 'on the east road' }, { x: 40, z: 57, say: 'down the fields, south' }, { x: 26, z: -42, say: 'over the fields, north' }],
    roads: [{ way: 1, axis: 'x', line: 0, from: 120, dir: -1, stop: 54 }], crate: { x: 46.5, z: 11 },
  },
  fort: {
    square: { x: -12, z: -3, r: 8.5, yaw: Math.PI / 2 },
    ways: [{ x: -14, z: -60, say: 'up the fort road, north' }, { x: 44, z: -12, say: 'up the riverbed, east' }, { x: -60, z: 2, say: 'along the west track' }, { x: 0, z: 60, say: 'down the goat track, south' }],
    roads: EFC_DEF_MAPS.outpost.roads, crate: { x: -5.4, z: 0.8 }, // the road is the one of the attack on the fort (98d); its crate would stand in the clothes line's pole
  },
};
/* The site of the camp an operation is about: null for the band's first camp, which has its own (98f), and for no camp at all */
function efcCampSiteOf(op) { return op && op.defend && op.camp && op.camp !== EFC_CAMP.first && EFC_YARD.places[op.camp] ? efcHomeSiteFor(op.camp) : null; }
const efcCampSite = () => (efcDefWant() ? efcCampSiteOf(EFC_LOYA_RAID.op) : null);
const efcCsMap0 = efcDefMap, efcCsLayout0 = efcDefLayout, efcCsWords0 = efcDefWords, efcCsFor0 = efcDefFor;
efcDefMap = function (op) { const s = efcCampSiteOf(op); return s ? EFC_HOME_SITES[s].map : efcCsMap0(op); };
efcDefLayout = function () { return EFC_CAMP_SITES[efcCampSite()] || efcCsLayout0(); };
efcDefWords = function (op = EFC_LOYA_RAID.op) { return efcCampSiteOf(op) ? EFC_DEF_WORDS.camp : efcCsWords0(op); };
efcDefFor = function (id) { const r = efcCsFor0(id); return (r && efcCampSite()) || r; }; // one map with the camp on it, another without

/* ---------- Built with the map ---------- */
const efcCsBuild0 = mapBuild, efcCsUnload0 = mapUnload;
mapBuild = function (id) {
  const s = efcDefFor(id), S = EFC_CAMP_SITES[s] && EFC_HOME_SITES[s];
  if (S) { efcHomeSite(s); const D = MAP_DEFS[S.map]; if (S.ring) { EFC_CAMP.ring = { D, was: D.ring }; D.ring = S.ring; } }
  return efcCsBuild0(id);
};
mapUnload = function () { efcCsUnload0(); const r = EFC_CAMP.ring; if (r) { r.D.ring = r.was; EFC_CAMP.ring = null; } };
/* 98m's builders put the camp down when EFC_HOME.built says so. Only while they run: the evening, the empty hands and the rest of the walk stay away */
function efcCsWith(f) {
  return function (...a) {
    if (!EFC_CAMP_SITES[EFC_DEF.built] || EFC_HOME.built) return f(...a);
    EFC_HOME.built = true; try { return f(...a); } finally { EFC_HOME.built = false; }
  };
}
smDress = efcCsWith(smDress); efcSmPlantOk = efcCsWith(efcSmPlantOk); efcOpCountry = efcCsWith(efcOpCountry); efcOpMotorPool = efcCsWith(efcOpMotorPool); efcRbFarm = efcCsWith(efcRbFarm);
