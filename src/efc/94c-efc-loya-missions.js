/* LoYa mission maps: which operation is fought on which new map. The island sends 'outpost' for an attack on a base and 'column' for a
   convoy ambush (campaign lane, Partisan's 'compound' and 'convoy' levels); op.map stays the region's map, so this file points those two
   types at their own maps when the operation arrives ('loya:op', 90-efc-loya-bridge.js), and adds their target post and insertion brief
   to the raid lane's table (EFC_LOYA_OPS, 91-efc-loya-raid.js: the hidden insert nearest the target post is used). */
const EFC_LOYA_MISSION_MAP = { outpost: 'outpost', column: 'convoy' };
const EFC_LOYA_MISSION_OPS = {
  outpost: {
    outpost: { post: 1, brief: 'Take Kastri outpost. Their weapons are in the HQ hall' },
    depot: { post: 0, brief: 'Raid the HQ hall at Kastri outpost' },
    ambush: { post: 3, brief: 'Hit the Occupier billets in the old hamlet' },
    checkpoint: { post: 2, brief: 'Hit the gate and the motor pool at Kastri' },
  },
  convoy: {
    column: { post: 1, brief: 'The charges are under the lead APC. Hit the column and take the weapons trucks' },
    ambush: { post: 1, brief: 'Ambush the Occupier column on the Lykos pass road' },
    depot: { post: 0, brief: 'Take the weapons trucks on the Lykos pass road' },
    checkpoint: { post: 3, brief: 'Take the chapel lookout above the road' },
  },
};
if (typeof EFC_LOYA_OPS !== 'undefined') Object.assign(EFC_LOYA_OPS, EFC_LOYA_MISSION_OPS);
/* The map of an operation of one of these types (null: the operation keeps its own map) */
function efcLoyaMissionMap(op) { return (op && EFC_LOYA_MISSION_MAP[op.op]) || null; }
efcOn('loya:op', (op) => { const m = efcLoyaMissionMap(op); if (m && op) op.map = m; });
