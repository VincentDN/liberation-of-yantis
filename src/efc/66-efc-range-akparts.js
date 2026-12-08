/* The range's AK parts table (LoYa P0-3): one steel cabinet against the spawn-end wall, between the two room doors, with every AK-47
   workbench part laid out in two rows. Looking at one and pressing F fits it to the AK-47 in hand (a fresh one off the table if the
   primary is something else); F on a part the AK already carries takes it off again. Parts come from the game's own list
   (weaponmods:parts), so a new AK part shows up here by itself. */
const EFC_AKPARTS = { x0: -2.5, x1: 2.5, z0: -2.98, z1: -1.98, rows: [-2.28, -2.7], cols: 12 }; // back face on the wall, front face, row lines

function efcAkPartKeys() {
  return (efcCall('weaponmods:parts') || []).map(d => d.part.key).filter(k => ATT[k] && attFits(WEAPONS.ak47, k));
}
/* the cabinet, called from efcRangeLevel: the main row's build turned to face the range (+z) */
function efcAkPartsTableLevel() {
  const C = EFC_AKPARTS, T = EFC_RANGE_TINT, h = EFC_RANGE.cab.h, n = 2, len = (C.x1 - C.x0) / n;
  for (let i = 0; i < n; i++) {
    const xa = C.x0 + i * len, xb = xa + len - 0.02;
    box('steel', xa, xb, 0, h, C.z0, C.z1, { tint: T.cab, m: 'metal' });
    box('steel', xa - 0.01, xb + 0.01, h - 0.02, h, C.z0 - 0.01, C.z1 + 0.01, { tint: T.cab, collide: false });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const y0 = 0.1 + r * 0.25, dx = (xb - xa) / 3;
      box('steel', xa + c * dx + 0.04, xa + (c + 1) * dx - 0.04, y0, y0 + 0.22, C.z1, C.z1 + 0.012, { tint: T.drawer, collide: false, ao: false });
    }
    box('steel', xa + 0.02, xb - 0.02, 0, 0.08, C.z0 + 0.02, C.z1 - 0.02, { tint: T.post, collide: false });
  }
}
/* One part as it sits on the AK (18g-efc-loya-ak.js builds the anchors), alone: our parts are nodes of the gun file, Claudov's parts
   are drawn by their own builders on those anchors */
function efcAkPartModel(key) {
  const M = camoMaterials(null), info = {
    group: new THREE.Group(), muzzle: new THREE.Object3D(), eject: new THREE.Object3D(), mag: new THREE.Group(), magHome: new V3(), gripR: new V3(),
    gripL: new V3(), sightY: 0.1, adsZ: 0.26, bolt: null, kind: 'rifle', model: 'ak47', key: 'ak47', spec: null, keep: [], mount: {}, gripDef: null,
    trigDef: null, butt: null, magP: null, tubeFed: false, pump: null, laser: null, magExt: 1, lFrame: null,
  };
  const slot = ATT[key].slot, A = { [slot]: key }, c = { g: new THREE.Group(), M, info, A, spec: { A }, bl: 0, stock: A.stock || null, optic: !!A.optic };
  efcLoyaAkBuild(c);
  const part = new THREE.Group();
  if (ATT[key].loyaAk && EFC_LOYA_AK.parts) {
    const node = EFC_LOYA_AK_PARTS.find(p => p[0] === key)[3];
    if (slot === 'mag') info.buildMag(part, 1); else efcLoyaAkAdd(part, node);
  } else if (key === 'xmag') info.buildMag(part, 1.35);
  else if (key === 'nostock') efcLoyaAkAdd(part, 'stock-wood');
  else if (ATT_BUILD[key]) ATT_BUILD[key](Object.assign({}, c, { g: part }));
  return part;
}
function efcAkPartPlace(key, x, z) {
  const model = efcAkPartModel(key), meshes = [];
  model.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.castShadow = true; m.receiveShadow = true; meshes.push(m); } });
  const holder = new THREE.Group(), lay = new THREE.Group();
  lay.add(model); lay.rotation.y = -Math.PI / 2; // muzzle end to the right, as seen from the range
  if (key === 'nostock') lay.rotation.z = 0.5; // the sawn-off stock lies tipped over
  holder.add(lay); holder.updateMatrixWorld(true);
  _efcRangeBox.setFromObject(holder, true);
  const c = _efcRangeBox.getCenter(_efcRangeV), size = _efcRangeBox.getSize(new V3());
  holder.position.set(x - c.x, EFC_RANGE.cab.h - _efcRangeBox.min.y + 0.002, z - c.z);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(Math.max(size.x, 0.08) + 0.04, Math.max(size.y, 0.06) + 0.04, Math.max(size.z, 0.08) + 0.04), new THREE.MeshBasicMaterial());
  hit.position.copy(c); hit.visible = false; holder.add(hit);
  holder.name = 'range AK part ' + key;
  return { kind: 'akpart', wkey: key, name: ATT[key].name, pistol: false, obj: holder, hit, meshes };
}
/* the parts on it, called from efcRangeGunsBuild */
function efcAkPartsBuild(grp) {
  const C = EFC_AKPARTS, keys = efcAkPartKeys(), step = (C.x1 - C.x0) / C.cols;
  keys.forEach((key, i) => {
    const row = Math.floor(i / C.cols), col = i % C.cols;
    if (row >= C.rows.length) return;
    try {
      const it = efcAkPartPlace(key, C.x0 + step * (col + 0.5), C.rows[row]);
      grp.add(it.obj); it.hit.userData.gun = it; EFC_RANGE.guns.push(it);
    } catch (e) { console.error('[efc] range: could not lay out AK part', key, e); }
  });
}
/* F on a part: fit it to the AK-47 in hand, or take it off if it is already on; the magazine is refilled for the new build */
function efcAkPartFit(key) {
  const inv = EFC.inv; if (!inv) return false;
  if (inv.slots.primary?.id !== 'w_ak47' && !efcRangeTake('ak47')) return false;
  const weapon = inv.slots.primary, id = 'part_' + key, slot = efcModFit(weapon, id);
  if (!slot) return false;
  const now = weapon.mods?.parts || [], parts = now.filter(p => efcModFit(weapon, p) !== slot);
  if (!now.includes(id)) parts.push(id);
  const changed = efcModApply(weapon, parts, weapon.mods?.finish || 'stock');
  if (!changed) return false;
  changed.mag = efcModDef(changed).mag;
  inv.slots.primary = changed;
  efcEmit('inv:changed');
  const i = PL.ent.arms.slots.findIndex((s) => s.def.id === 'ak47');
  if (i >= 0 && PL.ent.arms.cur !== i) switchWeapon(i);
  efcRangeAmmo();
  if (typeof sfxUi === 'function') sfxUi('click');
  return true;
}
