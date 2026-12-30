/* LoYa AK "Barrel" slot (S26, S27). The front furniture and the barrel are one part: a Barrel part names its handguard (EFC_LOYA_AK_ZEN:
   the railed one; EFC_LOYA_AK_PARTS: a wooden one) and how far its barrel is moved. Short is railed and quick, Long has a longer wooden
   handguard, Heavy a wide one and a thick ribbed barrel (efcLoyaAkHeavyBarrel). The Zenitco's own barrel mesh is stretched
   or shortened on its plain stretch between the gas block and the front sight, so sight, gas block and muzzle threads keep their shape.
   The slot's id stays 'handguard' (saves keep part ids, and the engine's 'barrel' slot shares its mount with the muzzle, so the two
   could not be fitted together); players read "Barrel". */
const EFC_LOYA_AK_BARREL = {
  plain: [-0.349, -0.289], // gun metres (z, forward is minus): the stretch that changes length; everything in front of it moves whole
  shift: { ak_carbine: 0.05, ak_long: -0.1, ak_heavy: -0.04 }, // per part, z of the front sight and muzzle: plus is shorter
  guard: { front: -0.165, rear: -0.06, ak_long: -0.032, ak_heavy: -0.02 }, // of that, how far the wooden handguard, its cap, the gas tube and block go forward, stretched between front and rear
  models: new Map(), // part -> the AK model with that barrel
};
EFC_EXT_SLOT_LABELS.handguard = 'Barrel';
ATT_SLOT_NAMES.handguard = ATT_GROUP_NAMES.handguard = 'Barrel';

function efcLoyaAkBarrelShift(A) { return EFC_LOYA_AK_BARREL.shift[A.handguard] || 0; }
function efcLoyaAkGuardShift(A) { const G = EFC_LOYA_AK_BARREL.guard; return Object.hasOwn(G, A.handguard || '') ? G[A.handguard] : 0; }
function efcLoyaAkBarrelZ(z, shift, guard) {
  const [front, rear] = EFC_LOYA_AK_BARREL.plain, G = EFC_LOYA_AK_BARREL.guard, ease = (a, b) => clamp((b - z) / (b - a), 0, 1);
  return z + guard * ease(G.front, G.rear) + (shift - guard) * ease(front, rear);
}
/* The AK model with its barrel moved: its mount and bounds here, its meshes in the shared geometry cache (emptied by 00b-efc-lazy.js
   when the real meshes land, so they are made again from those) */
function efcLoyaAkBarrelModel(A) {
  const base = EFC_LOYA_AK.model, shift = efcLoyaAkBarrelShift(A), guard = efcLoyaAkGuardShift(A);
  if (!shift) return base;
  let model = EFC_LOYA_AK_BARREL.models.get(A.handguard);
  if (!model) {
    const [min, max] = base.bounds, m = base.mount.muzzle;
    model = Object.assign({}, base, { bounds: [[min[0], min[1], min[2] + shift], max], mount: Object.assign({}, base.mount, { muzzle: [m[0], m[1], m[2] + shift] }) });
    EFC_LOYA_AK_BARREL.models.set(A.handguard, model);
  }
  if (!EFC_PARTISAN_GEOMETRY.has(model)) {
    const set = efcPartisanGeometry(base);
    const meshes = set.meshes.map((part) => {
      part.geometry.computeBoundingBox();
      const tube = guard && part.slot === 'receiver' && part.geometry.boundingBox.min.z < -0.2; // the gas tube and its piston
      if (part.slot !== 'barrel' && part.slot !== 'muzzle' && !tube) return part;
      const geometry = part.geometry.clone(), p = geometry.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, efcLoyaAkBarrelZ(p.getZ(i), tube ? guard : shift, guard));
      geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      return Object.assign({}, part, { geometry });
    });
    EFC_PARTISAN_GEOMETRY.set(model, Object.assign({}, set, { meshes, min: model.bounds[0] }));
  }
  return model;
}

/* The wooden handguards, drawn in code (18gd): the factory one, and those of the long and heavy barrels, which go forward with the metal
   round them; the heavy one's lower half is also wider round the bore and has no tongue (it would stand out beside the receiver).
   The gun file keeps giving the wood's material; its magazines and drum give theirs to ours */
function efcLoyaAkGuards(parts) {
  const guard = (handguard) => efcLoyaAkGuardShift({ handguard }), wood = parts['handguard-wood'][0].mat;
  parts['handguard-wood'] = efcAkWoodGuard(wood, {});
  parts['handguard-long'] = efcAkWoodGuard(wood, { guard: guard('ak_long') });
  parts['handguard-heavy'] = efcAkWoodGuard(wood, { guard: guard('ak_heavy'), sx: 1.2, sy: 1.12, tongue: false });
  parts['stock-wood'] = efcAkWoodStock(parts['stock-wood'][0].mat);
  parts['mag-drum'] = [{ geo: efcAkDrumGeometry(), mat: parts['mag-drum'][0].mat }];
  return parts;
}
/* The heavy barrel: a thick ten-sided sleeve over the exposed barrel, thinner ahead of the gas block, with cooling ribs */
function efcLoyaAkHeavyBarrel(body, mat, shift) {
  const { x, bore } = EFC_LOYA_AK.zen, guard = efcLoyaAkGuardShift({ handguard: 'ak_heavy' });
  const tube = (r, z0, z1) => efcAkFacetPart(body, new THREE.CylinderGeometry(r, r, z0 - z1, 10), mat, x, bore, (z0 + z1) / 2, Math.PI / 2);
  tube(0.0128, -0.172 + guard, -0.262 + guard);
  tube(0.0112, -0.262 + guard, -0.35 + shift);
  for (let z = -0.291 + guard; z > -0.346 + shift; z -= 0.0145) tube(0.0146, z, z - 0.006);
}
