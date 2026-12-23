/* LoYa furniture paint (S27): a setting of its own on the workbench, beside the finish. It paints the furniture (handguard, pistol grip
   and stock) of the AKMS, and the factory wood of the SKS and the RPK, and costs no part. On the weapon it is mods.paint ('grey'; the
   factory wood is not written, so older saves need nothing). Inside the game a paint is an entry of the engine's part catalogue in the
   'furniture' slot, so gun keys, the network, soldiers, pickups and thumbnails carry it like any part. A paint goes over a camouflage
   finish, so the two mix. The khaki set (S25) used to be a stash part: efcPaintNorm reads it in old saves as the khaki paint. */
const EFC_PAINTS = { // colours as seen (sRGB)
  bakelite: { name: 'Bakelite', color: 0x360d08, rough: 0.5 },
  feldgrau: { name: 'Feldgrau', color: 0x3b4640, rough: 0.72 },
  khaki: { name: 'Khaki green', color: 0x3d4727, rough: 0.75 },
  black: { name: 'Black', color: 0x17181a, rough: 0.68 },
  grey: { name: 'Grey', color: 0x3e4043, rough: 0.68 },
};
const EFC_PAINT_GUNS = ['ak47', 'sks', 'rpk'];
const EFC_PAINT_FACTORY = {}; // what a gun without a paint wears, where that is not wood
const EFC_PAINT_MATS = new Map(); // paint -> { mats: source material -> painted copy, plain, world }
for (const [id, p] of Object.entries(EFC_PAINTS)) ATT['paint_' + id] = { id: 'paint_' + id, slot: 'furniture', name: p.name, lvl: 1, fam: ['rifle'], models: EFC_PAINT_GUNS, mods: {}, paint: id };

function efcPaintOf(A) { return (ATT[A.furniture] || {}).paint || null; }
/* The saved setting: a known paint on a gun that takes paint, or null (factory) */
function efcPaintNorm(wkey, raw) {
  const id = raw.paint === undefined && Array.isArray(raw.parts) && raw.parts.includes('part_ak_khaki') ? 'khaki' : raw.paint;
  return EFC_PAINT_GUNS.includes(wkey) && typeof id === 'string' && Object.hasOwn(EFC_PAINTS, id) ? id : null;
}
function efcPaintSet(id) {
  let S = EFC_PAINT_MATS.get(id);
  if (!S) {
    const { color, rough: roughness } = EFC_PAINTS[id];
    S = { mats: new Map(), plain: new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.03 }), world: new THREE.MeshStandardMaterial({ color, roughness }) };
    S.plain.userData.paint = id;
    EFC_PAINT_MATS.set(id, S);
  }
  return S;
}
/* A material in a paint's colour, its grain kept; a camouflaged one is painted plain (its pattern is part of its shader) */
function efcPaintMat(id, mat) {
  const S = efcPaintSet(id);
  if (mat.userData.camo) return S.plain;
  let m = S.mats.get(mat);
  if (!m) {
    m = mat.clone();
    m.color.copy(S.plain.color); m.roughness = S.plain.roughness; m.metalness = S.plain.metalness;
    m.userData.paint = id;
    S.mats.set(mat, m);
  }
  return m;
}
/* Paints the meshes of a model that `which` picks */
function efcPaintMeshes(root, id, which) {
  if (id) root.traverse((o) => { if (o.isMesh && which(o)) o.material = efcPaintMat(id, o.material); });
}
/* World model: the engine merges a gun into flat colour families. Painted meshes go in the pale wood family (GM.woodB), which none of
   these guns uses, and that family then gets the paint's own colour. */
function efcPaintWorld(o) { if (o.material.userData.paint) o.material = GM.woodB; return o.material === GM.woodB; }
const efcPaintWorldGunBase = buildWorldGun;
buildWorldGun = function (key) { // eslint-disable-line no-func-assign
  const G = efcPaintWorldGunBase(key), id = efcPaintOf(gunSpec(key).A);
  if (id) for (const m of G.group.children) if (m.material === WORLD_GUN_MATS.woodB) m.material = efcPaintSet(id).world;
  return G;
};
efcProvide('weaponmods:paintOptions', (item) => {
  const wkey = typeof item?.id === 'string' && !item.free ? item.id.replace(/^w_/, '') : '';
  return EFC_PAINT_GUNS.includes(wkey) ? { '': EFC_PAINT_FACTORY[wkey] || 'Wood (factory)', ...Object.fromEntries(Object.entries(EFC_PAINTS).map(([id, p]) => [id, p.name])) } : null;
});
