/* The AK Platform (Vincent, 1 Jan 2027: "Draco and AK 15K belong to the AK Platform family. the Draco is a barrel type with sawn off stock
   basically, and the AK15K is an upgraded Draco short barrel"; the RPK's parts join as the top upgrades). Three Barrel parts change what
   kind of gun the AKMS is: Super Heavy (RPK), Draco and AK-15K. Each brings its receiver, sights, trigger and barrel, which are the RPK's
   and the Draco's models as they were (18j, 18l), so nothing was drawn again.
   How: gunSpec gives such a key the other gun as its model, with our part names turned into that gun's. Everything that asks how a gun
   is built (model, hands, reload, sights, rails, magazine well) then finds that gun; its numbers, name and item stay the AKMS's.
   The stock, grip, muzzle and magazine of every member fit all four bodies: a piece of another body is lifted off a built gun and set on
   this one's receiver (EFC_AKP.at). */
const EFC_AKP = {
  body: { ak_rpk: 'rpk', ak_draco: 'draco', ak_15k: 'draco' },
  /* Where each body ends and holds its grip, [y, z] in gun metres; under: the height of its underside there */
  at: {
    ak47: { x: -0.0044, stock: [0.0613, 0.2435], grip: [-0.0269, 0.2511], under: 0.0265 },
    rpk: { x: 0, stock: [0.0975, 0.318], grip: [0.0199, 0.2823], under: 0.058 },
    draco: { x: 0, stock: [0.0722, 0.1705], grip: [-0.0067, 0.1531], under: 0.0385 },
  },
  /* Part -> the gun it is lifted off, and that gun's body. Nothing: drawn in code below */
  from: {
    stock: { '': ['ak47', 'ak47'], ak_pt1: ['ak47~ak_pt1', 'ak47'], drc_stock: ['draco~drc_stock', 'draco'], rpk_fold: null },
    grip: { ak_rk3: ['ak47~ak_rk3', 'ak47'], drc_grip: ['draco~drc_grip', 'draco'], rpk_grip: null },
    muzzle: { ak_dtk1: ['ak47~ak_dtk1', 'ak47'], ak_portbrake: ['ak47~ak_portbrake', 'ak47'], ak_flashhider: ['ak47~ak_flashhider', 'ak47'], ak_hex: ['ak47~ak_hex', 'ak47'] },
    under: { ak_rk1: ['ak47~ak_railhg.ak_rk1', 'ak47'], ak_handstop: ['ak47~ak_railhg.ak_handstop', 'ak47'] },
  },
  mags: { '': 'steel30', xmag: 'banana', ak_bakelite: 'bakelite', ak_polymer: 'polymer' },
  lifted: new Map(),
};
/* On the AKMS's own receiver these four are the guests (read by 18g, which leaves their place empty) */
EFC_LOYA_AK.guest = { rpk_fold: 1, rpk_grip: 1, drc_stock: 1, drc_grip: 1 };

/* ---------- Parts ---------- */
/* The three barrels. The Draco's factors with the sawn-off stock make today's Draco; the AK-15K's are its own damage and rate of fire */
const EFC_AKP_DRACO = (() => {
  const a = WEAPONS.draco, b = WEAPONS.ak47, n = ATT.nostock.mods;
  return { dmg: a.dmg[0] / b.dmg[0], rpm: a.rpm / b.rpm, rng: a.range[0] / b.range[0], hip: a.spread[0] / b.spread[0] / n.hip, adsAcc: a.spread[1] / b.spread[1] / n.adsAcc,
    vrec: a.recoil.v / b.recoil.v / n.vrec, hrec: a.recoil.h / b.recoil.h / n.hrec, ads: a.adsTime / b.adsTime / n.ads, mob: a.move / b.move / n.mob, flash: a.feel.flash / b.feel.flash };
})();
efcGunsParts([
  ['ak_draco', 'handguard', 'Draco short barrel', ['ak47'], EFC_AKP_DRACO, 0.25, 1500, [2, 1]],
  ['ak_15k', 'handguard', 'AK-15K short barrel', ['ak47'], { dmg: WEAPONS.ak15k.dmg[0] / WEAPONS.ak47.dmg[0], rpm: WEAPONS.ak15k.rpm / WEAPONS.ak47.rpm, ads: 0.95, hip: 0.95 }, 0.45, 5200, [3, 1]],
  ['ak_rpk', 'handguard', 'Super Heavy Barrel (RPK mod)', ['ak47'], { dmg: WEAPONS.rpk.dmg[0] / WEAPONS.ak47.dmg[0], rpm: WEAPONS.rpk.rpm / WEAPONS.ak47.rpm, rng: 1.2, adsAcc: 0.88 }, 1.25, 4800, [3, 1]],
]);
{ // the pieces of the RPK, the RPK Custom and the AK-15K that now go on the AKMS
  const item = (key) => EFC_EXT_ITEM_PARTS.find(([id]) => id === 'part_' + key)[1];
  const join = (key, name, value, mods) => {
    const def = item(key), a = ATT[key]; def.part.weapons = a.models = [...a.models, 'ak47']; def.name = a.name = name; def.value = Math.max(def.value, value);
    if (mods) a.mods = mods;
  };
  join('rpk_waffle', 'Super Heavy Ammo (RPK)', 2400, {});
  join('rpk_fold', 'RPK folding stock', 2700);
  join('rpk_grip', 'RPK textured grip', 2000);
  join('rpk_brake', 'RPK slotted brake', 2000);
  join('rpk_dot', 'RPK tube red dot', 2500);
  // against a wooden stock and grip, where 18l's numbers were against a gun that had none
  join('drc_stock', 'AK-15K stock', 2600, { vrec: 0.84, hrec: 0.86, adsAcc: 0.92, mob: 0.98 });
  join('drc_grip', 'AK-15K pistol grip', 1200);
}

/* ---------- The key ---------- */
/* Our parts as the other body's builder knows them. 'akp': something of ours goes there, the body leaves its own off */
function efcAkpParts(A, body) {
  const B = {}, guest = (slot, own) => (A[slot] === undefined ? own : 'akp');
  for (const s of ['optic', 'side', 'under', 'furniture']) if (A[s]) B[s] = A[s];
  if (body === 'rpk') {
    B.handguard = 'rpk_rail';
    B.stock = { nostock: 'rpk_none', rpk_fold: 'rpk_fold' }[A.stock] || guest('stock');
    B.grip = A.grip === 'rpk_grip' ? A.grip : guest('grip');
    if (A.under === 'bipod') B.under = 'rpk_bipod'; // the RPK's own
    if (A.rail) B.rail = 'akp';
  } else {
    if (A.handguard === 'ak_15k') B.handguard = 'drc_ak15';
    if (A.handguard === 'ak_15k' || A.rail || A.optic === 'ak_tube') B.rail = 'drc_cover';
    if (A.stock === 'drc_stock') B.stock = A.stock;
    if (A.grip === 'drc_grip') B.grip = A.grip;
  }
  if (A.muzzle) B.muzzle = A.muzzle;
  B.mag = A.mag === 'rpk_waffle' ? 'rpk_waffle' : 'akp';
  for (const s in B) if (B[s] === undefined) delete B[s];
  return B;
}
const efcAkpSpecBase = gunSpec, efcAkpByKeyBase = weaponDefByKey;
gunSpec = function (key) { // eslint-disable-line no-func-assign
  const s = efcAkpSpecBase(key);
  if (s.model !== 'ak47' || s.akp === null) return s;
  const body = EFC_AKP.body[s.A.handguard];
  if (!body) { s.akp = null; return s; }
  if (!s.akp) { const A = efcAkpParts(s.A, body); s.akp = { ...s, model: body, A, att: Object.values(A).filter((id) => ATT[id]), own: s }; }
  return s.akp;
};
weaponDefByKey = function (key) { // eslint-disable-line no-func-assign
  const own = gunSpec(key).own;
  return own ? efcRailDef(weaponDef(own.model, own.att, own.camo), own.pos) : efcAkpByKeyBase(key);
};
{ // rail sliders: as far as on the body it is
  const own = EFC_RAILS.ak47, A = (att) => Object.fromEntries(att.filter((id) => ATT[id]).map((id) => [ATT[id].slot, id]));
  for (const slot of ['optic', 'under', 'side']) {
    const base = own[slot];
    own[slot] = (part, att) => {
      const a = A(att), body = EFC_AKP.body[a.handguard]; if (!body) return base(part, att);
      const B = efcAkpParts(a, body), there = EFC_RAILS[body][slot];
      return there && B[slot] ? there(B[slot], Object.values(B)) : null;
    };
  }
}

/* ---------- Lifting a piece off another gun ---------- */
/* The meshes of a slot of a built gun: [{ geo, mat, at }], about that gun's middle line */
function efcAkpLift(key, slot, camo, paint) {
  const full = key + (paint ? (key.includes('~') ? '.' : '~') + 'paint_' + paint : '') + (camo ? (key.includes('~') || paint ? '~' : '~~') + camo : ''), id = [full, slot, EFC_LAZY.ready, EFC_LOYA_AK.state].join('|');
  if (EFC_AKP.lifted.has(id)) return EFC_AKP.lifted.get(id);
  const m = buildGunModel(full), x = key.startsWith('ak47') ? EFC_LOYA_AK.zen.x : 0, out = [];
  m.group.updateMatrixWorld(true);
  const objs = efcRailParts(m, slot).concat(slot === 'stock' && key.includes('ak_pt1') ? efcRailParts(m, 'hinge').filter((o) => !efcAkpFront(o)) : []);
  for (const root of objs) root.traverse((o) => { if (o.isMesh) out.push({ geo: o.geometry, mat: o.material, at: new THREE.Matrix4().makeTranslation(-x, 0, 0).multiply(o.matrixWorld) }); });
  const made = { meshes: out, muzzle: m.muzzle.position.clone(), mount: { ...m.mount }, butt: m.butt && m.butt.slice(), gripDef: m.gripDef, gripL: m.gripL.clone() };
  EFC_AKP.lifted.set(id, made);
  return made;
}
/* A mesh that lies ahead of the magazine: no piece of a stock */
function efcAkpFront(o) { const I = o.geometry.index, P = o.geometry.attributes.position; let z = 0; for (let i = 0; i < I.count; i++) z += P.getZ(I.getX(i)); return z / I.count < 0.1; }
function efcAkpPut(c, slot, piece, y, z, keep) {
  const u = new THREE.Group(), own = (c.info.efcOwnParts = c.info.efcOwnParts || {}); u.position.set(EFC_AKP.at[c.info.model].x, y, z); c.g.add(u);
  for (const { geo, mat, at } of piece.meshes) if (!keep || keep(geo)) { const m = new THREE.Mesh(geo, mat); m.applyMatrix4(at); u.add(m); }
  own[slot] = [u];
  return u;
}
/* The RPK Custom's stock and grip, from its file (18j) or drawn in code until that is there */
function efcAkpFurniture(c, slot, y, z) {
  const u = new THREE.Group(), custom = efcRpkCustom(), K = efcAkpTan(c), own = (c.info.efcOwnParts = c.info.efcOwnParts || {});
  u.position.set(EFC_AKP.at[c.info.model].x, y, z); c.g.add(u);
  if (custom && custom[slot].length) for (const [role, geo] of custom[slot]) u.add(new THREE.Mesh(geo, K[role] || K.tan));
  else (slot === 'stock' ? efcRpkcStock : efcRpkcGrip)(u, K);
  own[slot] = [u];
}
function efcAkpTan(c) {
  const K = efcRpkcMaterials(), { M, spec } = c;
  return spec.camo ? Object.fromEntries(Object.keys(K).map((k) => [k, k === 'rubber' || k === 'black' ? M.dark : M.metal])) : K;
}
/* A paint over the tan pieces: sand is the color they come in */
function efcAkpPaint(c, A) {
  const paint = efcPaintOf(A), K = efcRpkcMaterials(), { info, spec, M } = c, own = info.efcOwnParts || {}; if (!paint || spec.camo) return;
  if (paint !== 'sand') efcPaintMeshes(c.g, paint, (o) => o.material === K.tan || o.material === K.tanDark);
  // the black furniture of the AK-15K, and the Draco's plain grip: their steel stays
  const geos = new Set(info.model !== 'draco' ? [] : efcPartisanGeometry(efcDrcModel(A.handguard === 'ak_15k', !!A.muzzle)).meshes.filter((p) => ['handguard', 'stock', 'grip'].includes(p.slot) && p.material.color.r < 0.05).map((p) => p.geometry));
  efcPaintMeshes(c.g, paint, (o) => geos.has(o.geometry));
  if (info.model === 'draco' && !A.grip) for (const o of own.grip) efcPaintMeshes(o, paint, (m) => m.material === M.poly || m.material === M.grip);
  for (const s of ['stock', 'grip']) if (/^drc_/.test(A[s])) for (const o of own[s] || []) efcPaintMeshes(o, paint, (m) => m.material.color.r < 0.05);
}

/* ---------- Putting the gun together ---------- */
function efcAkpFinish(c) {
  const { info, spec } = c, A = spec.own ? spec.own.A : c.A, body = info.model, at = EFC_AKP.at[body], home = body === 'ak47', camo = spec.camo, paint = efcPaintOf(A), F = EFC_AKP.from;
  const lift = (slot, id) => { const [key] = F[slot][id]; return efcAkpLift(key, slot, camo, paint); };
  // stock: on a body of its own the builder has drawn it
  const st = A.stock || '', native = home ? !EFC_LOYA_AK.guest[st] : body === 'rpk' ? ['', 'nostock', 'rpk_fold'].includes(st) : ['nostock', 'drc_stock'].includes(st);
  if (body === 'rpk' && st !== '' && st !== 'rpk_fold') rb(c.g, camo ? c.M.metal : efcPartisanMaterial(EFC_LOYA_AK_FIT.black), 0, 0.0785, 0.309, 0.0365, 0.039, 0.03, 0.001); // closes the receiver where its wooden stock went in
  if (!native) {
    if (st === 'rpk_fold') { const [y, z] = EFC_AKP.at.rpk.stock; efcAkpFurniture(c, 'stock', at.stock[0] - y, at.stock[1] - z); info.butt = [0, 0.05 + at.stock[0] - y, 0.55 + at.stock[1] - z]; }
    else {
      const from = EFC_AKP.at[F.stock[st][1]], p = lift('stock', st), dy = at.stock[0] - from.stock[0], dz = at.stock[1] - from.stock[1];
      efcAkpPut(c, 'stock', p, dy, dz); info.butt = [0, p.butt[1] + dy, p.butt[2] + dz];
    }
  }
  const gr = A.grip;
  if (gr && !(home ? !EFC_LOYA_AK.guest[gr] : gr === (body === 'rpk' ? 'rpk_grip' : 'drc_grip'))) {
    if (body === 'draco') for (const o of info.efcOwnParts.grip.splice(0, info.efcOwnParts.grip.length - 1)) o.parent.remove(o); // its plain grip goes, the trigger guard stays
    const from = gr === 'rpk_grip' ? EFC_AKP.at.rpk : EFC_AKP.at[F.grip[gr][1]], dy = gr !== 'ak_rk3' ? at.under - from.under + (body === 'rpk' && gr === 'drc_grip' ? 0.002 : 0) : at.grip[0] - from.grip[0], dz = at.grip[1] - from.grip[1];
    if (gr === 'rpk_grip') efcAkpFurniture(c, 'grip', dy, dz);
    else efcAkpPut(c, 'grip', gr === 'drc_grip' ? efcAkpNoGuard(lift('grip', gr)) : lift('grip', gr), dy, dz);
  }
  const mz = A.muzzle, mt = info.mount.muzzle;
  if (!home && F.muzzle[mz]) {
    const p = lift('muzzle', mz), from = efcLoyaAkTilted([0, EFC_LOYA_AK.zen.bore, efcLoyaAkPoint(EFC_LOYA_AK.barrel, 0).z]), dy = mt.y - from[1], dz = mt.z - from[2];
    efcAkpPut(c, 'muzzle', p, dy, dz); info.muzzle.position.set(0, mt.y, p.muzzle.z + dz);
  }
  if (!home && F.under[A.under]) {
    const p = lift('under', A.under), from = p.mount.under, to = info.mount.under, dy = to.y - from.y, dz = to.z - from.z, n = info.gripDef.L.length;
    efcAkpPut(c, 'under', p, dy, dz);
    if (A.under === 'ak_rk1') { // held like on the AKMS
      const s = p.gripDef.L[p.gripDef.L.length - 1], x = EFC_LOYA_AK.zen.x;
      info.gripDef.L = info.gripDef.L.slice(0, n).concat([{ ...s, c: [s.c[0] - x, s.c[1] + dy, s.c[2] + dz] }]);
      info.gripL.set(p.gripL.x - x, p.gripL.y + dy, p.gripL.z + dz); info.lFrame = 'Lv';
    }
  }
  // magazine
  const well = EFC_AK_WELL[body];
  if (A.mag === 'rpk_waffle' && body !== 'rpk') {
    const was = EFC_PARTISAN_MODELS.rpk.mount.magazine, W = EFC_AK_WELL.rpk, h = info.magHome;
    info.buildMag = (p, ext) => { const m = new THREE.Group(); m.position.set(well[0] - h.x, well[1] - h.y - (W[1] - was[1]), well[2] - h.z - (W[2] - was[2])); p.add(m); efcRpkcMag(m, ext, was); };
  } else if (!home && A.mag === 'ak_drum' && EFC_LOYA_AK.parts) {
    const h = info.magHome, from = EFC_AK_WELL.ak47, d = new V3(well[0] - from[0] - h.x, well[1] - from[1] - h.y, well[2] - from[2] - h.z + 0.0105);
    info.buildMag = (p) => { efcLoyaAkAdd(p, 'mag-drum', d); if (camo) p.traverse((o) => { if (o.isMesh) o.material = c.M.dark; }); };
  } else if (!home && A.mag !== 'rpk_waffle') {
    const file = { ak_bakelite: 'mag-bakelite', ak_polymer: 'mag-polymer' }[A.mag], P = EFC_LOYA_AK.parts;
    efcAkMagFit(c, EFC_AKP.mags[A.mag || ''] || 'steel30', file && P ? P[file][0].mat : undefined);
  }
  if (paint === 'sand' && A.mag !== 'rpk_waffle' && info.buildMag) { // the magazine too, its rounds aside
    const raw = info.buildMag, round = efcPartisanMaterial(0xb87333);
    info.buildMag = (p, ext) => { raw(p, ext); efcPaintMeshes(p, paint, (o) => o.material !== round); };
  }
  if (body === 'rpk') prof(c.g, camo ? c.M.metal : efcPartisanMaterial(EFC_RPKC.bolt), [[0.046, 0.1057, 0.001], [0.138, 0.1057, 0.002], [0.116, 0.1223, 0.002], [0.046, 0.1223, 0.001]], 0.0008, 0.0191, 0.0002, 0.001); // the RPK Custom's lighter bolt carrier (18c)
  if (!home) info._efcB33Built = true; // the tube sight clamps on this body's rail, not on a B-33
  efcAkpPaint(c, A);
}
/* The AK-15K's trigger guard is drawn with its grip: only the grip goes on another receiver */
function efcAkpNoGuard(piece) {
  if (!piece.bare) piece.bare = { ...piece, meshes: piece.meshes.map((m) => {
    const box = new THREE.Box3().copy(m.geo.boundingBox || (m.geo.computeBoundingBox(), m.geo.boundingBox)).applyMatrix4(m.at);
    return box.min.z > 0.1 ? m : { ...m, geo: efcXgSawn(m.geo, m.at, 0.1095) };
  }) };
  return piece.bare;
}
for (const id of ['ak47', 'rpk', 'draco']) {
  const { fam, build } = GUN_MODELS[id];
  defineGun(id, fam, (c) => { build(c); if (id === 'ak47' ? EFC_LOYA_AK.parts : c.spec.own) efcAkpFinish(c); });
}
{ // muzzle and sight of one member on another's body
  const brake = ATT_BUILD.rpk_brake, tube = ATT_BUILD.ak_tube;
  ATT_BUILD.rpk_brake = (c) => {
    if (brake) brake(c);
    const { g, M, info } = c; if (info.model === 'rpk') return;
    const m = info.mount.muzzle, b = new THREE.Group(); b.position.set(m.x || 0, m.y - EFC_RPKC.bore, m.z - EFC_RPKC.brake[0] + 0.008); g.add(b);
    efcRpkcBrake(b, efcAkpTan(c), M); info.muzzle.position.set(m.x || 0, m.y, m.z - 0.05);
  };
  ATT_BUILD.ak_tube = (c) => {
    if (!c.info.spec.own) return tube(c);
    const o = c.info.mount.optic, u = new THREE.Group(), dz = o.z - 0.072; u.position.z = dz; c.g.add(u);
    c.info.mount.optic = { ...o, x: 0 }; tube({ ...c, g: u }); c.info.sightX = 0; c.info.adsZ += dz;
  };
}
efcOn('glbguns:ready', (id) => { if (id === EFC_RPKC.id) efcGlbGunReady('ak47'); }); // the Super Heavy furniture has arrived

/* ---------- Names (Vincent's yes, 1 Jan 2027) ---------- */
/* The build names itself, and "AK Platform" stands after it in smaller text (efcItemTitleHtml, 20b). A Platform is a gun whose barrel and
   furniture can turn it into another kind of weapon: only the AK is one */
const EFC_AKP_NAME = { ak_rpk: 'Super Heavy AKMS', ak_15k: 'AK-15K', ak_draco: 'Draco', ak_railhg: 'Railed AKMS', ak_carbine: 'Railed AKMS' };
const EFC_PLATFORMS = { ak47: 'AK Platform' };
const efcAkpDeriveBase = deriveDef;
deriveDef = function (base, att, camo, key) { // eslint-disable-line no-func-assign
  const d = efcAkpDeriveBase(base, att, camo, key); if (base.id !== 'ak47') return d;
  const name = att.map((id) => EFC_AKP_NAME[id]).find(Boolean); if (name) d.name = name;
  return d;
};
for (const name of Object.values(EFC_AKP_NAME)) WEAPON_ID_BY_NAME[name] = 'ak47';
