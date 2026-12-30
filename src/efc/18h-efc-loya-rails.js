/* LoYa rail positions (Vincent 21 Dec: "the same +10 -10 slider that Partisan has"). Ported from Partisan's workbench (workbench/viewer.js
   stepper, rails.js travel, models.js ak74m rail ranges): the optic, the underbarrel part and the side part slide along their rail in
   10 mm steps, + towards the muzzle. The place is kept on the weapon as mods.pos ({ optic: -20 }, millimetres; a part at 0 is not
   written, so older saves need nothing), and travels in the gun key as one more token ("ak47~red.at_ob2": o optic, u under, s side;
   f forward, b back; steps of 10 mm), so the bench, the hands, soldiers, pickups and thumbnails all draw the same gun. The sight line,
   the eye distance, the laser and the support hand move with their part. A gun with every part at 0 keeps its old key and model. */
const EFC_RAIL_STEP = 10; // mm, one rail slot
const EFC_RAIL_CODE = { optic: 'o', under: 'u', side: 's' };
/* How far a part may go, [back, forward] in mm, by weapon and slot: fn(part, all fitted parts). A gun listed here gets the slider, saved
   positions and moving parts; another gun joins by adding its own line. */
const EFC_RAILS = {
  ak47: {
    // the B-33 dust cover rail is shorter than the side-mounted B-13 (Partisan's -60..40), and the tube sight stands at its front end
    optic: (part, att) => (part === 'ak_tube' ? [-80, 0] : !att.includes('ak_b33') ? [-60, 40] : part === 'acog' ? [-20, 0] : [-40, 30]),
    // back until 10 mm from the magazine: how far back the part reaches (mm ahead of the gun's origin), and the magazine's front
    under: (part, att) => {
      const rear = { vgrip: 122, agrip: 98, bipod: 128, ak_rk1: 110, ak_handstop: 146 }[part] || 120;
      const mag = att.includes('ak_drum') ? 0 : att.includes('xmag') ? 40 : 35; // where a grip hangs beside it (18gd)
      const end = Math.max(mag + 10, att.includes('ak_railhg') || att.includes('ak_carbine') ? 0 : 66); // the short rail under the wood ends there (18gc)
      return [-Math.min(80, Math.floor((rear - end) / EFC_RAIL_STEP) * EFC_RAIL_STEP), 0];
    },
    side: () => [-80, 20],
  },
};
function efcRailTravel(wkey, slot, att) {
  const rail = Object.hasOwn(EFC_RAILS, wkey) && EFC_RAILS[wkey][slot], part = rail && att.find((id) => ATT[id] && ATT[id].slot === slot);
  return part ? rail(part, att) : null;
}
/* Clean positions for a set of fitted parts (attachment keys): on the 10 mm grid, inside the travel, only fitted parts, no zeros */
function efcRailNorm(wkey, att, raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {};
  for (const slot in EFC_RAIL_CODE) {
    const travel = Object.hasOwn(raw, slot) && Number.isFinite(raw[slot]) && efcRailTravel(wkey, slot, att); if (!travel) continue;
    const mm = Math.round(clamp(raw[slot], travel[0], travel[1]) / EFC_RAIL_STEP) * EFC_RAIL_STEP;
    if (mm) out[slot] = mm;
  }
  return Object.keys(out).length ? out : null;
}

/* ---------- The gun key ---------- */
const EFC_RAIL_TOKEN = /^at_((?:[ous][fb]\d{1,2})+)$/;
function efcRailToken(pos) {
  return 'at_' + Object.keys(EFC_RAIL_CODE).filter((s) => pos[s]).map((s) => EFC_RAIL_CODE[s] + (pos[s] > 0 ? 'f' : 'b') + Math.abs(pos[s]) / EFC_RAIL_STEP).join('');
}
const efcRailSpecBase = gunSpec, efcRailDefByKeyBase = weaponDefByKey, efcRailAttachBase = attachAll;
gunSpec = function (key) { // eslint-disable-line no-func-assign
  const s = efcRailSpecBase(key);
  if (s.pos !== undefined) return s;
  s.pos = null;
  const token = key.includes('at_') && (key.split('~')[1] || '').split('.').map((t) => EFC_RAIL_TOKEN.exec(t)).find(Boolean);
  if (token) {
    const raw = {};
    for (const [, c, way, n] of token[1].matchAll(/([ous])([fb])(\d{1,2})/g)) raw[Object.keys(EFC_RAIL_CODE).find((k) => EFC_RAIL_CODE[k] === c)] = (way === 'f' ? 1 : -1) * n * EFC_RAIL_STEP;
    s.pos = efcRailNorm(s.model, s.att, raw);
  }
  return s;
};
/* The weapon def with its parts moved: the same numbers under its own key */
function efcRailDef(def, rawPos) {
  const pos = def && efcRailNorm(def.model, def.att, rawPos); if (!pos) return def;
  const [model, att, camo] = def.key.split('~'), key = model + '~' + att + '.' + efcRailToken(pos) + (camo ? '~' + camo : '');
  return WDEFS[key] || (WDEFS[key] = Object.assign({}, def, { key, pos }));
}
weaponDefByKey = function (key) { return efcRailDef(efcRailDefByKeyBase(key), gunSpec(key).pos); }; // eslint-disable-line no-func-assign

/* ---------- The model ---------- */
/* Objects of the model that are the part in a slot: those its builder added (info.efcParts, below), or for furniture built with the
   gun (the AK's in 18g, a Partisan rifle's own) the meshes drawn with that part's geometry */
function efcRailParts(info, slot) {
  if (slot === 'mag') return [info.mag];
  const built = info.efcParts && info.efcParts[slot]; if (built && built.length) return built;
  if (info.efcOwnParts && info.efcOwnParts[slot]) return info.efcOwnParts[slot]; // the StG 44's own pieces (18k)
  const ak = info.model === 'ak47', zen = { under: 'foregrip' }[slot] || slot, geos = new Set();
  if (ak && EFC_LOYA_AK.parts) {
    const id = info.spec.A[slot], ours = EFC_LOYA_AK_PARTS.find((p) => p[0] === id);
    const factory = { handguard: 'handguard-wood', grip: 'grip-wood', stock: id === 'nostock' ? 'stock-cut' : 'stock-wood', muzzle: 'muzzle-slant' }[slot];
    for (const p of EFC_LOYA_AK.parts[ours && !EFC_LOYA_AK_ZEN[id] ? ours[3] : factory] || []) geos.add(p.geo);
  }
  const model = ak ? efcLoyaAkBarrelModel(info.spec.A) : EFC_EXT_WEAPON_MODELS.get(info.model);
  if (model) for (const p of efcPartisanGeometry(model).meshes) if (p.slot === zen) geos.add(p.geometry);
  const out = [];
  info.group.traverse((o) => { if (o.isMesh && geos.has(o.geometry)) out.push(o); });
  return out;
}
/* A railed gun's parts go on one slot at a time, so each knows its own pieces; then the moved ones slide */
attachAll = function (c) { // eslint-disable-line no-func-assign
  const { g, info, A, spec } = c;
  if (!Object.hasOwn(EFC_RAILS, spec.model)) return efcRailAttachBase(c);
  const parts = info.efcParts = {}, pos = spec.pos || {};
  const add = (slot, build) => { const n = g.children.length; build(c); parts[slot] = (parts[slot] || []).concat(g.children.slice(n)); };
  if (A.rail === 'ak_b33' || A.optic === 'ak_tube') { // the rail before the sight: a sight stood at the B-13's height, 10 mm above the B-33
    const z = info.mount.optic.z;
    add('rail', efcBuildAkB33);
    if (A.optic !== 'ak_tube') info.mount.optic.z = z; // the eye stays where it was
  }
  for (const slot of ATT_SLOTS) {
    if (!A[slot] || (slot === 'rail' && parts.rail)) continue;
    const shapes = info.gripDef ? info.gripDef.L.length : 0, hand = info.gripL.clone();
    if (ATT_BUILD[A[slot]]) add(slot, ATT_BUILD[A[slot]]);
    if (slot === 'side') efcRailRightFlank(info, parts.side);
    const dz = -(pos[slot] || 0) / 1000; if (!dz) continue;
    for (const o of efcRailParts(info, slot)) o.position.z += dz;
    if (slot === 'optic') info.adsZ += dz;
    if (slot === 'side' && info.laser) info.laser.z += dz;
    if (slot === 'under') efcRailHand(info, A.under, shapes, hand, dz);
  }
};
/* The support hand goes with a grip it holds. The RK-1 is built with the body (18g), so its hand shape is already the last one there */
function efcRailHand(info, id, shapes, hand, dz) {
  if (!info.gripDef) return;
  const from = id === 'ak_rk1' ? shapes - 1 : shapes;
  info.gripDef.L = info.gripDef.L.map((s, i) => (i < from ? s : Object.assign({}, s, { c: [s.c[0], s.c[1], s.c[2] + dz] })));
  if (id === 'ak_rk1' || !hand.equals(info.gripL)) info.gripL.z += dz;
}
/* The engine builds side parts for a rail on the left flank; the AK's is on the right (Partisan's mount), where they stood inside the
   handguard, out of sight. Turned over to the outside of the rail. */
function efcRailRightFlank(info, objs) {
  const x = info.mount.side.x; if (!(x > 0) || !objs) return;
  for (const o of objs) o.position.x = 2 * x - o.position.x;
  if (info.laser) info.laser.x = 2 * x - info.laser.x;
}
efcProvide('weaponmods:travel', (item, slot, parts) => {
  const wkey = typeof item?.id === 'string' && item.id.startsWith('w_') ? item.id.slice(2) : '';
  return efcRailTravel(wkey, slot, (parts || []).map((id) => efcItemDef(id)?.part?.key).filter(Boolean));
});
