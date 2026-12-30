/* A9 attachment items use the same game keys for stats, first-person models and network snapshots. */
const EFC_A9_WEAPONS = ['stg44', 'ak47'];
const EFC_MOD_WEAPONS = [...EFC_A9_WEAPONS, ...EFC_EXT_WEAPON_MODELS.keys()];
const EFC_MOD_SLOTS = { optic: 'Optic', muzzle: 'Muzzle', under: 'Underbarrel', side: 'Side rail', mag: 'Magazine' };
const EFC_MOD_FINISHES = { stock: 'Factory finish', foret: 'Forest', urbain: 'Urban', desert: 'Desert' };
const EFC_MOD_FIELD = ['optic', 'side'];

const EFC_MOD_PARTS = Object.fromEntries([
  ['red', 'Micro red dot', 0.13, 980, [1, 1], 'reddot'],
  ['holo', 'Holographic sight', 0.32, 2400, [1, 1], 'holo'],
  ['acog', '4× scope', 0.46, 4400, [2, 1], 'scope'],
  ['sil', 'Sound suppressor', 0.54, 4300, [2, 1], 'supp'],
  ['agrip', 'Angled foregrip', 0.11, 780, [1, 1], 'angled'],
  ['vgrip', 'Vertical grip', 0.15, 970, [1, 1], 'vertical'],
  ['bipod', 'Folding bipod', 0.32, 2100, [2, 1], 'bipod'],
  ['laser', 'Compact aiming laser', 0.21, 3100, [1, 1], 'peq15'],
  ['laser_old', 'Older-pattern aiming laser', 0.25, 1950, [1, 1], 'peq2'],
  ['scout', 'Rail light', 0.11, 850, [1, 1], 'scout'],
  ['stg40', 'StG 44 extended magazine', 0.61, 1500, [1, 2], 'kurz40', ['stg44']],
  ['xmag', 'AK extended magazine', 0.51, 1450, [1, 2], 'ak45', ['ak47']],
].map(([key, name, w, value, size, bench, weapons = EFC_A9_WEAPONS]) => {
  const id = 'part_' + key;
  return [id, { id, name, kind: 'attachment', w, value, size, part: { key, bench, weapons } }];
}).concat(EFC_EXT_ITEM_PARTS));

// Reuse the normal game model and stat paths for the additional catalogue entries.
ATT.laser_old = { ...ATT.laser, id: 'laser_old', name: 'Older-pattern aiming laser', mods: { ...ATT.laser.mods, hip: 0.78 } };
ATT.scout = { ...ATT.laser, id: 'scout', name: 'Rail light', mods: { ads: 1.02 } };
ATT.stg40 = { ...ATT.xmag, id: 'stg40', models: ['stg44'], name: 'StG 44 extended magazine', mods: { ...ATT.xmag.mods, magx: 1.6 } };
/* The older pattern is the longer box with two lamps; the light and both lasers bring a short rail on the AKMS's wooden handguard (the others have one: 18i, 18j) */
ATT_BUILD.laser_old = (c) => {
  const { g, M, info } = c, s = info.mount.side;
  efcSideRail(c);
  if (s.under) return efcLaserNew(c);
  const x = s.x - 0.0115;
  rb(g, M.metal, s.x - 0.002, s.y, s.z, 0.008, 0.01, 0.03, 0.0015);
  rb(g, M.rubber, x, s.y + 0.001, s.z - 0.006, 0.015, 0.031, 0.078, 0.003);
  for (const dy of [-0.0075, 0.0085]) cz(g, M.dark, x, s.y + dy, s.z - 0.048, 0.0062, 0.012);
  cy(g, M.metal, x, s.y + 0.018, s.z + 0.012, 0.0045, 0.005, 0);
  optReticle(c, cz(g, M.dot, x, s.y + 0.0085, s.z - 0.0545, 0.003, 0.003));
  info.laser = new V3(x, s.y + 0.0085, s.z - 0.058);
};
const efcLaserNew = ATT_BUILD.laser;
ATT_BUILD.laser = (c) => { efcSideRail(c); return efcLaserNew(c); };
function efcSideRail({ g, M, info, A }) {
  const s = info.mount.side, at = (EFC_SIDE_WOOD[info.model] || (() => 0))(A);
  if (!at || s.under) return;
  rb(g, M.dark, s.x + at / 2 - 0.001, s.y, s.z - 0.004, at + 0.002, 0.012, 0.07, 0.001);
  for (let i = -3; i <= 3; i++) rb(g, M.dark, s.x - 0.0015, s.y, s.z - 0.004 + i * 0.0095, 0.004, 0.019, 0.005, 0.0008);
}
/* How far the side mount stands off the wood (m), 0 where a railed handguard is fitted */
const EFC_SIDE_WOOD = { ak47: (A) => (efcLoyaAkRailed(A) ? 0 : 0.006) };
ATT_BUILD.scout = (c) => {
  const { g, M, info } = c, s = info.mount.side;
  efcSideRail(c);
  if (s.under) { // a pistol: a short light in the middle, on the rail under the frame
    rb(g, M.dark, 0, s.y - 0.0045, s.z, 0.016, 0.009, 0.03, 0.0015);
    cz(g, M.dark, 0, s.y - 0.0155, s.z, 0.0105, 0.044);
    cz(g, M.metal, 0, s.y - 0.0155, s.z - 0.02, 0.0125, 0.013);
    return;
  }
  cz(g, M.dark, s.x - 0.014, s.y, s.z, 0.012, 0.09);
  cz(g, M.metal, s.x - 0.014, s.y, s.z - 0.042, 0.017, 0.023);
};
WEAPONS.stg44.noAtt = ['comp', 'brake', 'fmag', 'xmag', 'hstock', 'nostock', 'long', 'short', 'hp']; // slots and its own magazine meshes: 18k

function efcModBase(item) {
  const wkey = typeof item?.id === 'string' && item.id.startsWith('w_') && item.id.slice(2);
  return EFC_MOD_WEAPONS.includes(wkey) ? WEAPONS[wkey] : null;
}
function efcModFit(item, id) {
  const base = efcModBase(item), part = typeof id === 'string' && Object.hasOwn(EFC_MOD_PARTS, id) && EFC_MOD_PARTS[id].part;
  return base && part && part.weapons.includes(base.id) && attFits(base, part.key) ? ATT[part.key].slot : null;
}
function efcModNorm(item, raw) {
  const base = efcModBase(item);
  if (!base || item.free || !raw || typeof raw !== 'object') return null;
  const ids = Array.isArray(raw.parts) ? raw.parts.slice(0, base.slots.length) : [];
  const parts = attNormalize(base, ids.filter(id => efcModFit(item, id)).map(id => EFC_MOD_PARTS[id].part.key)).map(key => 'part_' + key);
  const finish = typeof raw.finish === 'string' && Object.hasOwn(EFC_MOD_FINISHES, raw.finish) ? raw.finish : 'stock';
  const pos = efcRailNorm(base.id, parts.map(id => EFC_MOD_PARTS[id].part.key), raw.pos); // where parts sit on their rails (18h)
  const paint = efcPaintNorm(base.id, raw); // furniture paint (18gb)
  return parts.length || finish !== 'stock' || paint ? { parts, finish, ...(paint && { paint }), ...(pos && { pos }) } : null;
}
function efcModSlots(item) {
  const base = efcModBase(item);
  if (!base || item.free) return [];
  const mounted = efcModNorm(item, item.mods)?.parts || [];
  const slots = Object.entries(EFC_EXT_SLOT_LABELS).filter(([slot]) =>
    base.slots.includes(slot) && Object.values(EFC_MOD_PARTS).some((def) => ATT[def.part.key].slot === slot && efcModFit(item, def.id))); // only where something goes on
  return slots.map(([slot, label]) => {
    const id = mounted.find(id => efcModFit(item, id) === slot);
    return { slot, label, item: id ? { id, n: 1 } : null, field: EFC_MOD_FIELD.includes(slot) };
  });
}
function efcModDef(item) {
  const base = efcModBase(item);
  if (!base) return null;
  const mods = efcModNorm(item, item.mods);
  return mods ? efcRailDef(weaponDef(base.id, mods.parts.map(id => EFC_MOD_PARTS[id].part.key).concat(mods.paint ? 'paint_' + mods.paint : []), mods.finish === 'stock' ? null : mods.finish), mods.pos) : base;
}
/* pos: rail positions, paint: furniture paint ('' for none); left out, the weapon keeps the ones it has */
function efcModApply(item, parts, finish, pos = item.mods?.pos, paint = item.mods?.paint || '') {
  if (!Array.isArray(parts) || !Object.hasOwn(EFC_MOD_FINISHES, finish)) return null;
  const mods = efcModNorm(item, { parts, finish, pos, paint });
  if ((mods?.parts.length || 0) !== parts.length) return null;
  const changed = { ...item };
  if (mods) changed.mods = mods;
  else delete changed.mods;
  const capacity = efcModDef(changed).mag;
  if (Number.isFinite(changed.mag) && changed.mag > capacity) {
    changed.res = (changed.res || 0) + changed.mag - capacity;
    changed.mag = capacity;
  }
  return changed;
}
function efcModTotals(item, key) {
  return (efcModNorm(item, item.mods)?.parts || []).reduce((total, id) => total + EFC_MOD_PARTS[id][key], 0);
}
efcProvide('weaponmods:parts', () => Object.values(EFC_MOD_PARTS));
efcProvide('weaponmods:partTotal', efcModTotals);
efcProvide('weaponmods:fit', efcModFit);
efcProvide('weaponmods:slots', efcModSlots);
efcProvide('weaponmods:normalize', efcModNorm);
efcProvide('weaponmods:definition', efcModDef);
efcProvide('weaponmods:finishOptions', () => ({ ...EFC_MOD_FINISHES }));
