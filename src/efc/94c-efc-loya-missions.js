/* LoYa mission maps: which operation is fought on which new map. The island sends 'outpost' for an attack on a base and 'column' for a
   convoy ambush (campaign lane, Partisan's 'compound' and 'convoy' levels); op.map stays the region's map, so this file points those two
   types at their own maps when the operation arrives; an assault on the island's roadblock level (op.level) is fought at Oros crossroads (94f), one on its checkpoint level at the river crossing (94e-efc-loya-river*), and
   a convoy on its forest road level on the forest road (94g), any other convoy on Lykos pass (94b), a patrol on the forest road too (99g), and
   hunters who catch the band on open ground (hilltop) are met on Elatos ridge
   (94e*-elatos), by the sea at Simoun and in open country at Oros crossroads (98q); the island's villages Myrtia and Vrisi are fought in the village (94h, MAP_OF in island/loya/bridge.js)
   ('loya:op', 90-efc-loya-bridge.js), and adds their target post and insertion brief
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
  forest: {
    column: { post: 1, brief: '' }, // the briefs of these two: 97c
    ambush: { post: 1, brief: '' },
    depot: { post: 0, brief: 'Take the weapons trucks on the forest road' },
    checkpoint: { post: 3, brief: 'Take the lookout above the forest road' },
  },
  roadblock: {
    checkpoint: { post: 1, brief: 'Break the roadblock at Oros crossroads. Their weapons are in the road keeper’s house' },
    depot: { post: 0, brief: 'Raid the command post in the road keeper’s house' },
    ambush: { post: 2, brief: 'Hit the Occupier squad outside the tavern' },
  },
  village: {
    depot: { post: 0, brief: 'Raid the depot. They keep the weapons in the village school' },
    ambush: { post: 1, brief: 'Hit the Occupier squad on the village square' },
    checkpoint: { post: 3, brief: 'Break the post on the east street' },
    outpost: { post: 'elite', brief: 'Storm the school, their strongest post' },
  },
  river: {
    checkpoint: { post: 0, brief: 'Break the checkpoint on the river bridge. Their weapons are in the customs hall' },
    depot: { post: 0, brief: 'Raid the customs hall. The cellar opens on the riverbed' },
    ambush: { post: 1, brief: 'Hit the squad at the outer barrier on the bridge' },
  },
};
if (typeof EFC_LOYA_OPS !== 'undefined') Object.assign(EFC_LOYA_OPS, EFC_LOYA_MISSION_OPS);
const EFC_LOYA_LEVEL_MAP = { roadblock: 'roadblock', checkpoint: 'river', hilltop: 'elatos' }; // Partisan's level (op.level) with a map of its own
/* The map of an operation of one of these types or levels (null: the operation keeps its own map). A fight inside Yantov stays in its district */
function efcLoyaMissionMap(op) {
  if (!op) return null; const city = typeof EFC_LOYA_DISTRICT_OPS !== 'undefined' && EFC_LOYA_DISTRICT_OPS[op.map];
  if (op.patrol) return 'forest'; // met on the move (99g)
  if (op.op === 'column' && op.level === 'forest-road') return 'forest';
  return EFC_LOYA_MISSION_MAP[op.op] || (!city && EFC_LOYA_LEVEL_MAP[op.level]) || null;
}
efcOn('loya:op', (op) => { const m = efcLoyaMissionMap(op); if (m && op) op.map = m; });
