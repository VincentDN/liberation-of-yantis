/* LoYa AK "Barrel" slot (S26, S27). The front furniture and the barrel are one part: a Barrel part names its handguard (EFC_LOYA_AK_ZEN:
   the railed one; EFC_LOYA_AK_PARTS: a wooden one) and how far its barrel is moved. Short is railed and quick, Long has a longer wooden
   handguard, Heavy a wide one and a thick ribbed barrel (efcLoyaAkHeavyBarrel). The Zenitco's own barrel mesh is stretched
   or shortened on its plain stretch between the gas block and the front sight, so sight, gas block and muzzle threads keep their shape.
   The slot's id stays 'handguard' (saves keep part ids, and the engine's 'barrel' slot shares its mount with the muzzle, so the two
   could not be fitted together); players read "Barrel". */
const EFC_LOYA_AK_BARREL = {
  plain: [-0.349, -0.289], // gun metres (z, forward is minus): the stretch that changes length; everything in front of it moves whole
  shift: { ak_carbine: 0.05, ak_long: -0.1, ak_heavy: -0.04 }, // per part, z of the front sight and muzzle: plus is shorter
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

/* The wooden handguards of the long and heavy barrels, made from the factory one (gun metres): its lower half widened round
   the bore and longer to the front; the upper half, between the sight block and the gas tube's collar, stays */
const EFC_LOYA_AK_GUARDS = { 'handguard-long': [1, 1, 1.2], 'handguard-heavy': [1.2, 1.12, 1.12] };
/* Which vertices belong to pieces that reach above height y: 1 for the upper half and its skirt, 0 for the lower one */
function efcLoyaAkUpper(geo, y) {
  const p = geo.attributes.position, ix = geo.index, seen = new Map(), up = Array.from({ length: p.count }, (_, i) => i);
  const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < p.count; i++) { // the same corner, whatever its normal
    const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e5)).join();
    if (seen.has(k)) up[i] = seen.get(k); else seen.set(k, i);
  }
  for (let t = 0, n = ix ? ix.count : p.count; t < n; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => root(ix ? ix.getX(t + k) : t + k));
    up[b] = a; up[root(c)] = a;
  }
  const high = new Set();
  for (let i = 0; i < p.count; i++) if (p.getY(i) > y) high.add(root(i));
  return up.map((_, i) => (high.has(root(i)) ? 1 : 0));
}
function efcLoyaAkGuards(parts) {
  const { zen, wood } = EFC_LOYA_AK;
  for (const [node, [sx, sy, sz]] of Object.entries(EFC_LOYA_AK_GUARDS)) {
    parts[node] = parts['handguard-wood'].map(({ geo, mat }) => {
      const g = geo.clone(), p = g.attributes.position, upper = efcLoyaAkUpper(geo, wood.split);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        if (!upper[i]) p.setXYZ(i, zen.x + (x - zen.x) * sx, zen.bore + (y - zen.bore) * sy, wood.rear + (z - wood.rear) * sz);
      }
      g.computeVertexNormals();
      g.computeBoundingBox(); g.computeBoundingSphere();
      return { geo: g, mat };
    });
  }
  return parts;
}
/* The heavy barrel: a thick ten-sided sleeve over the exposed barrel, thinner ahead of the gas block, with cooling ribs */
function efcLoyaAkHeavyBarrel(g, mat) {
  const { x, bore } = EFC_LOYA_AK.zen, body = g.children[0] && g.children[0].isGroup ? g.children[0].children[0] : g; // inside the model's sight tilt
  const tube = (r, z0, z1) => efcAkFacetPart(body, new THREE.CylinderGeometry(r, r, z0 - z1, 10), mat, x, bore, (z0 + z1) / 2, Math.PI / 2);
  tube(0.0128, -0.17, -0.262);
  tube(0.0112, -0.262, -0.392);
  for (let z = -0.283; z > -0.385; z -= 0.0145) tube(0.0146, z, z - 0.006);
}
