/* Operations in Yantov (S56): the island sends an operation in the capital to the district fought over (island/loya/districts.js), each on
   its own raid map. This file adds their target posts (index into the map's guards; 'elite' is the hardest post) and the briefs shown at
   insertion to the raid lane's table (EFC_LOYA_OPS, 91-efc-loya-raid.js). */
const EFC_LOYA_DISTRICT_OPS = {
  embruns: {
    depot: { post: 'elite', brief: 'Take the fish market. The Occupier keeps their stores there' },
    ambush: { post: 2, brief: 'Hit the Occupier patrol on the south quay' },
    checkpoint: { post: 1, brief: 'Hit the checkpoint at the ice works' },
  },
  meltem: {
    depot: { post: 'elite', brief: 'Take the church square. The Occupier keeps their stores there' },
    ambush: { post: 1, brief: 'Hit the Occupier patrol at the south tavern' },
    checkpoint: { post: 3, brief: 'Hit the checkpoint in the upper lanes' },
  },
  lotissement: {
    depot: { post: 'elite', brief: 'Take the show house. The Occupier keeps their stores there' },
    ambush: { post: 3, brief: 'Hit the Occupier patrol by the building site' },
    checkpoint: { post: 2, brief: 'Hit the checkpoint at the turning circle' },
  },
  givre: {
    depot: { post: 'elite', brief: 'Take the station hall. The Occupier keeps their stores there' },
    ambush: { post: 2, brief: 'Hit the Occupier patrol at the south goods hall' },
    checkpoint: { post: 1, brief: 'Hit the checkpoint at the timber yard' },
  },
  floreal: {
    depot: { post: 'elite', brief: 'Take the glasshouse. The Occupier keeps their stores there' },
    ambush: { post: 2, brief: 'Hit the Occupier patrol in the fern ravine' },
    checkpoint: { post: 1, brief: 'Hit the checkpoint at the water garden bridge' },
  },
  tephra: {
    depot: { post: 'elite', brief: 'Take the mill hall. The Occupier keeps their stores there' },
    ambush: { post: 2, brief: 'Hit the Occupier patrol at the south truck park' },
    checkpoint: { post: 1, brief: 'Hit the checkpoint in the works square' },
  },
  sable: {
    depot: { post: 'elite', brief: 'Take the covered market. The Occupier keeps their stores there' },
    ambush: { post: 3, brief: 'Hit the Occupier patrol on Main street' },
    checkpoint: { post: 1, brief: 'Hit the checkpoint at the gateway' },
  },
};
if (typeof EFC_LOYA_OPS !== 'undefined') Object.assign(EFC_LOYA_OPS, EFC_LOYA_DISTRICT_OPS);
