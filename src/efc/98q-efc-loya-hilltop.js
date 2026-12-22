/* LoYa: caught in the open (GREATEST.md W59, W113). Hunters who catch the band on the march come at it: Partisan's hilltop defence
   (island/convoy/levels/hilltop.js) as a defence of 98d. The operation says which ground they caught it on, op.hill (hillAt in
   island/loya/camp.js), and its name in op.defend:
   - 'ridge' (true in an older save): forest and mountain. The lookout on Elatos ridge, bare ground above the trees with a shack and a few sandbags;
   - 'coast': by the sea. The high dune between the shore and the salt works of Simoun;
   - 'country': fields and roads. The hill with the chapel over Oros crossroads.
   The rules are the same everywhere:
   - You start at the foot of the slope and have 30 s to get up there; it is nobody's until you do (the point starts empty).
   - Three waves of 5, 7 and 6 parts, all on foot: one side, then two others, then every side. Partisan's 85 and 140 s and his three minutes are
     half as long again after the first wave, as in 98d. Hold until then, or break every wave.
   - Nobody else is about: no banners, no Occupier radio, and nothing to search but what lies on the top.
   A band that had dug in first is not caught: it has its ambush (99). Losing costs no place, only what a lost fight costs. */
const EFC_HILL_RULES = { flag: 0.3, free: true, all: true, pace: { prep: 30, at: [30, 113, 195], hold: 255, parts: [5, 7, 6] } };
const EFC_HILL = {
  ridge: {
    map: 'elatos', spot: 'hilltop',
    layout: {
      ...EFC_HILL_RULES, square: { x: 48.5, z: 51.5, r: 8, yaw: Math.PI }, start: { x: 42.5, z: 21.5, yaw: 0.2 },
      ways: [{ x: 36, z: -8, say: 'up the north slope' }, { x: -2, z: 60, say: 'along the ridge, west' }, { x: 74, z: 16, say: 'up the east slope' }, { x: 18, z: 73, say: 'down from the ridge, south' }],
    },
  },
  coast: {
    map: 'simoun', spot: 'dune',
    layout: {
      ...EFC_HILL_RULES, square: { x: -25, z: 42.5, r: 8, yaw: Math.PI }, start: { x: -44, z: 22, yaw: 0.75 },
      ways: [{ x: -34, z: -14, say: 'over the salt flat, north' }, { x: -60, z: 28, say: 'up from the shore, west' }, { x: 26, z: 36, say: 'from the salt works, east' }, { x: 8, z: 62, say: 'down the convoy road, south' }],
    },
  },
  country: {
    map: 'roadblock', spot: 'chapel hill',
    layout: {
      ...EFC_HILL_RULES, square: { x: -4.4, z: 47.5, r: 7.5, yaw: Math.PI }, start: { x: -4, z: 18, yaw: 0 },
      ways: [{ x: -10, z: -14, say: 'over the crossroads, north' }, { x: -54, z: 44, say: 'through the olive grove, west' }, { x: 46, z: 46, say: 'over the fields, east' }, { x: 18, z: 66, say: 'down the goat track, south' }],
    },
  },
};
for (const k of Object.keys(EFC_HILL)) {
  const s = EFC_HILL[k].spot;
  EFC_DEF_WORDS['hill-' + k] = { spot: s, load: 'They have caught you in the open. Get to the top before they do.', held: 'Take what they left, then go home from the top.', home: `Go home from the ${s}` };
}
const efcHillKind = (op) => (op && op.defend && op.hill ? (EFC_HILL[op.hill] ? op.hill : 'ridge') : null);
/* The kind of ground of the fight that is starting or running, or null */
const efcHillNow = () => (efcDefWant() ? efcHillKind(EFC_LOYA_RAID.op) : null);
const efcHillWords0 = efcDefWords, efcHillMap0 = efcDefMap, efcHillLayout0 = efcDefLayout, efcHillFor0 = efcDefFor, efcHillBrief0 = efcLoyaBrief;
efcDefWords = function (op = EFC_LOYA_RAID.op) { const k = efcHillKind(op); return k ? EFC_DEF_WORDS['hill-' + k] : efcHillWords0(op); };
efcDefMap = function (op) { const k = efcHillKind(op); return k ? EFC_HILL[k].map : efcHillMap0(op); };
efcDefLayout = function () { const k = efcHillNow(); return k ? EFC_HILL[k].layout : efcHillLayout0(); };
efcDefFor = function (id) { return efcHillFor0(id) && (efcHillNow() ? 'bare' : true); }; // no flags of anybody's: another map again
efcLoyaBrief = function (op) { const k = efcHillKind(op); return k ? `Hunters have caught you in the open. Take the ${EFC_HILL[k].spot} and hold it` : efcHillBrief0(op); };
const efcHillFlag0 = efcLcFlag;
efcLcFlag = function (...a) { if (EFC_DEF.built !== 'bare') efcHillFlag0(...a); }; // the crossroads' own poles
const efcHillRoll0 = efcWorldRollList;
efcWorldRollList = function (seed) {
  const R = efcHillRoll0(seed), k = efcHillNow(), q = k && EFC_HILL[k].layout.square;
  return k ? { ...R, list: R.list.filter((c) => hyp(c.x - q.x, c.z - q.z) < q.r) } : R;
};
