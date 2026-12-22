/* LoYa: caught in the open (GREATEST.md W59). Hunters who catch the band on the march come at it: Partisan's hilltop defence
   (island/convoy/levels/hilltop.js) as a defence of 98d. The operation says hill (island/loya/camp.js), with op.defend 'the hilltop'.
   - The hilltop is the lookout on Elatos ridge: bare ground above the trees with a shack and a few sandbags. You start at the foot of its south
     slope and have 30 s to get up there; it is nobody's until you do (the point starts empty).
   - Three waves of 5, 7 and 6 parts, all on foot: one side, then two others, then every side. Partisan's 85 and 140 s and his three minutes are
     half as long again after the first wave, as in 98d. Hold until then, or break every wave.
   - Nobody else is on the ridge: no banners, no Occupier radio, and nothing to search but what lies on the hilltop.
   A band that had dug in first is not caught: it has its ambush (99). Losing costs no place, only what a lost fight costs. */
const EFC_HILL = {
  map: 'elatos',
  layout: {
    square: { x: 48.5, z: 51.5, r: 8, yaw: Math.PI },
    start: { x: 42.5, z: 21.5, yaw: 0.2 },
    flag: 0.3, free: true, all: true,
    pace: { prep: 30, at: [30, 113, 195], hold: 255, parts: [5, 7, 6] },
    ways: [{ x: 36, z: -8, say: 'up the south slope' }, { x: -2, z: 60, say: 'along the ridge, west' }, { x: 74, z: 16, say: 'up the east slope' }, { x: 18, z: 73, say: 'down from the ridge, north' }],
  },
};
EFC_DEF_WORDS.hill = { spot: 'hilltop', load: 'They have caught you in the open. Get to the top before they do.', held: 'Take what they left, then go home from the top.', home: 'Go home from the hilltop' };
function efcHillOp() { const op = EFC_LOYA_RAID.op; return efcDefWant() && op.hill ? op : null; }
const efcHillWords0 = efcDefWords, efcHillMap0 = efcDefMap, efcHillLayout0 = efcDefLayout, efcHillFor0 = efcDefFor, efcHillBrief0 = efcLoyaBrief;
efcDefWords = function (op = EFC_LOYA_RAID.op) { return op && op.defend && op.hill ? EFC_DEF_WORDS.hill : efcHillWords0(op); };
efcDefMap = function (op) { return op.hill ? EFC_HILL.map : efcHillMap0(op); };
efcDefLayout = function () { return efcHillOp() ? EFC_HILL.layout : efcHillLayout0(); };
efcDefFor = function (id) { return efcHillFor0(id) && (efcHillOp() ? 'bare' : true); }; // no flags of anybody's: another map again
efcLoyaBrief = function (op) { return op && op.defend && op.hill ? 'Hunters have caught you in the open. Take the hilltop and hold it' : efcHillBrief0(op); };
const efcHillRoll0 = efcWorldRollList;
efcWorldRollList = function (seed) {
  const R = efcHillRoll0(seed), q = EFC_HILL.layout.square;
  return efcHillOp() ? { ...R, list: R.list.filter((c) => hyp(c.x - q.x, c.z - q.z) < q.r) } : R;
};
