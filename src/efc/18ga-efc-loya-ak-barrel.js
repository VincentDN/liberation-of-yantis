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

/* The wooden handguards of the long and heavy barrels, made from the factory one (gun metres): stretched with the metal round them;
   the heavy one's lower half is also wider round the bore: [node, part, width, height] */
const EFC_LOYA_AK_GUARDS = [['handguard-long', 'ak_long', 1, 1], ['handguard-heavy', 'ak_heavy', 1.2, 1.12]];
function efcLoyaAkGuards(parts) {
  const { zen, wood } = EFC_LOYA_AK;
  for (const { geo } of parts['handguard-wood']) { // the upper half down onto the lower one and level with the steel collars at its ends
    const p = geo.attributes.position, root = efcLoyaAkPieces(geo), upper = new Set();
    for (let i = 0; i < p.count; i++) if (p.getY(i) > wood.split) upper.add(root[i]);
    for (let i = 0; i < p.count; i++) if (upper.has(root[i])) p.setXYZ(i, p.getX(i), p.getY(i) - 0.0028, p.getZ(i) - 0.0026);
    geo.computeBoundingBox(); geo.computeBoundingSphere();
  }
  for (const [node, handguard, sx, sy] of EFC_LOYA_AK_GUARDS) {
    const guard = efcLoyaAkGuardShift({ handguard });
    parts[node] = parts['handguard-wood'].map(({ geo, mat }) => {
      const g = geo.clone(), p = g.attributes.position, root = efcLoyaAkPieces(geo), upper = new Set(); // pieces that reach above the split
      for (let i = 0; i < p.count; i++) if (p.getY(i) > wood.split) upper.add(root[i]);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), low = !upper.has(root[i]), z = efcLoyaAkBarrelZ(low && sx > 1 ? Math.min(p.getZ(i), -0.0092) : p.getZ(i), guard, guard); // the wide one has no tongue: it would stand out beside the receiver
        p.setXYZ(i, low ? zen.x + (x - zen.x) * sx : x, low ? zen.bore + (y - zen.bore) * sy : y, z);
      }
      const n = g.attributes.normal, long = 1 - guard / (EFC_LOYA_AK_BARREL.guard.rear - EFC_LOYA_AK_BARREL.guard.front), v = new V3(); // the file's own normals: some of its faces are wound the wrong way round
      if (n) for (let i = 0; i < n.count; i++) { const low = !upper.has(root[i]); v.set(n.getX(i) / (low ? sx : 1), n.getY(i) / (low ? sy : 1), n.getZ(i) / long).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
      g.computeBoundingBox(); g.computeBoundingSphere();
      return { geo: g, mat };
    });
  }
  for (const node of ['handguard-wood', ...EFC_LOYA_AK_GUARDS.map((r) => r[0])]) parts[node].push(efcLoyaAkGuardCap(parts[node]));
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
