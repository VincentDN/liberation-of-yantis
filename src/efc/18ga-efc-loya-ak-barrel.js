/* LoYa AK "Barrel" slot and khaki furniture (S26, S25). The front furniture and the barrel are one part: a Barrel part names its handguard
   (EFC_LOYA_AK_ZEN: the railed one, the wood one otherwise) and how far its barrel is moved. The Zenitco's own barrel mesh is stretched
   or shortened on its plain stretch between the gas block and the front sight, so sight, gas block and muzzle threads keep their shape.
   The slot's id stays 'handguard' (saves keep part ids, and the engine's 'barrel' slot shares its mount with the muzzle, so the two
   could not be fitted together); players read "Barrel". */
const EFC_LOYA_AK_BARREL = {
  plain: [-0.349, -0.289], // gun metres (z, forward is minus): the stretch that changes length; everything in front of it moves whole
  shift: { ak_carbine: 0.05, ak_long: -0.1 }, // per part, z of the front sight and muzzle: plus is shorter
  models: new Map(), // shift -> the AK model with that barrel
};
EFC_EXT_SLOT_LABELS.handguard = 'Barrel';
ATT_SLOT_NAMES.handguard = ATT_GROUP_NAMES.handguard = 'Barrel';

function efcLoyaAkBarrelShift(A) { return EFC_LOYA_AK_BARREL.shift[A.handguard] || 0; }
function efcLoyaAkBarrelZ(z, shift) {
  const [front, rear] = EFC_LOYA_AK_BARREL.plain;
  return z >= rear ? z : z <= front ? z + shift : z + shift * (rear - z) / (rear - front);
}
/* The AK model with its barrel moved: its mount and bounds here, its meshes in the shared geometry cache (emptied by 00b-efc-lazy.js
   when the real meshes land, so they are made again from those) */
function efcLoyaAkBarrelModel(shift) {
  const base = EFC_LOYA_AK.model;
  if (!shift) return base;
  let model = EFC_LOYA_AK_BARREL.models.get(shift);
  if (!model) {
    const [min, max] = base.bounds, m = base.mount.muzzle;
    model = Object.assign({}, base, { bounds: [[min[0], min[1], min[2] + shift], max], mount: Object.assign({}, base.mount, { muzzle: [m[0], m[1], m[2] + shift] }) });
    EFC_LOYA_AK_BARREL.models.set(shift, model);
  }
  if (!EFC_PARTISAN_GEOMETRY.has(model)) {
    const set = efcPartisanGeometry(base);
    const meshes = set.meshes.map((part) => {
      if (part.slot !== 'barrel' && part.slot !== 'muzzle') return part;
      const geometry = part.geometry.clone(), p = geometry.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, efcLoyaAkBarrelZ(p.getZ(i), shift));
      geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      return Object.assign({}, part, { geometry });
    });
    EFC_PARTISAN_GEOMETRY.set(model, Object.assign({}, set, { meshes, min: model.bounds[0] }));
  }
  return model;
}

/* Khaki furniture: one cheap part that paints whatever AKMN wood the build still has (handguard, pistol grip, stock). In the world model
   it takes the engine's olive family (GM.drab), as the wood takes its red wood. */
const EFC_LOYA_AK_KHAKI = { nodes: ['handguard-wood', 'grip-wood', 'stock-wood'], color: [0.047, 0.064, 0.021], mats: new Map() };
function efcLoyaAkKhaki(mat) {
  let khaki = EFC_LOYA_AK_KHAKI.mats.get(mat);
  if (!khaki) {
    khaki = mat.clone();
    khaki.color.setRGB(...EFC_LOYA_AK_KHAKI.color);
    khaki.roughness = 0.75;
    khaki.userData.khaki = true;
    EFC_LOYA_AK_KHAKI.mats.set(mat, khaki);
  }
  return khaki;
}
