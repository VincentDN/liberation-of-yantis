/* The builds of the guns that are left (docs/loya/GUNS.md), by one name each, and what a gun with parts on it is called.
   EFC_BUILDS: how the campaign, the convoys and the allies speak of them. The id is the item it took the place of (18s): efcItemNorm makes
   the gun with its parts from it, and island/loya/spoils.js knows the same ids. */
const EFC_BUILDS = { railed: 'w_ak74m', heavy: 'w_rpk', draco: 'w_draco', ak15k: 'w_ak15k', scoped: 'w_svd', heavyMosin: 'w_mk14' };

/* The gun an item id stands for, parts and all: { item, def (engine), idef (item) }, or null */
function efcGunOf(id) {
  const item = typeof id === 'string' && id.startsWith('w_') ? efcItemNorm({ id, n: 1 }) : null, idef = item && efcItemDef(item.id);
  return idef && idef.weapon && WEAPONS[idef.weapon.wkey] ? { item, idef, def: efcCall('weaponmods:definition', item) || WEAPONS[idef.weapon.wkey] } : null;
}
/* The item of a gun somebody carried, its parts on it: from the engine's key. null for what is no item (a launcher) */
function efcItemOfGun(key) {
  const s0 = gunSpec(key), s = s0.own || s0, paint = efcPaintOf(s.A);
  return efcItemNorm({ id: 'w_' + s.model, n: 1, mods: { parts: s.att.map((k) => 'part_' + k).filter((id) => EFC_MOD_PARTS[id]), ...(paint && { paint }) } });
}

/* A machine gun: the PKM, or an AKMS with the Super Heavy Barrel (the rules for suppression, tracers and gunners ask this) */
function efcMgGun(def) { return !!def && (def.id === 'pkm' || def.id === 'rpk' || def.id === 'rpkc' || !!(def.att && def.att.includes('ak_rpk'))); }

/* What to call an item: a gun by its build ("Railed AKMS"), anything else by its own name */
function efcItemTitle(it) {
  const d = it && efcItemDef(it.id); if (!d) return it ? String(it.id) : '';
  const W = d.kind === 'weapon' && it.mods && efcCall('weaponmods:definition', it);
  return (W && W.name) || d.name;
}
function efcItemPlatform(it) { const d = it && efcItemDef(it.id); return (d && d.weapon && EFC_PLATFORMS[d.weapon.wkey]) || ''; }
/* The same for a page, with the platform after it in smaller text */
function efcItemTitleHtml(it) { const p = efcItemPlatform(it); return esc(efcItemTitle(it)) + (p ? ` <small class="efc-plat">${esc(p)}</small>` : ''); }
if (typeof document !== 'undefined') {
  const css = document.createElement('style'); css.textContent = '.efc-plat { font-size: .72em; font-weight: 400; opacity: .72; letter-spacing: 0; text-transform: none; white-space: nowrap; margin-left: .25em; }'; document.head.appendChild(css);
}
/* What the island reads of an item brought home (91e, 97j): for a gun its build's name and its parts, which say what kind it is */
function efcItemReport(it) {
  const d = efcItemDef(it.id); if (!d) return null;
  return { id: d.id, name: efcItemTitle(it), kind: d.kind, cat: d.weapon ? d.weapon.cat : null, ...(d.weapon && it.mods && it.mods.parts.length && { parts: it.mods.parts.slice() }) };
}
