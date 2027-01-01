/* Fewer guns (Vincent, 1 Jan 2027: "reduce the amount of weapons in the campaign so there is less loot type dispersement. AKMS family becomes
   the main gun you find often in various attachments configurations"; docs/loya/GUNS.md, FG1). 32 guns are no longer a thing you can find,
   own or meet. Their models and numbers stay in the code, because parts of them are still used and old replays name them.
   Every one you own becomes the nearest gun that stays (efcRetire, called by efcItemNorm): one in, one out, its rounds kept. The parts you had
   put on it move along when they fit; what does not fit lands loose in the stash (efcStashLoad). A loose part that fits nothing any more
   becomes a thing of about the same value to sell.
   The campaign save and the raids still speak of a build by the name of the gun it took the place of ('w_ak74m' is a Railed AKMS), so
   efcItemNorm({ id: 'w_ak74m' }) is also how the game makes one (EFC_BUILDS, 20b). */
const EFC_RETIRED = (() => {
  const railed = ['ak47', 'ak_railhg', 'ak_pt1', 'ak_rk3', 'ak_dtk1'], heavy = ['ak47', 'ak_rpk', 'rpk_waffle'], plain = ['ak47'], scoped = ['mosin', 'mos_pu', 'mos_heavy'];
  return {
    sks: plain, vz58a: plain, vz58b: plain,
    m16: railed, scarh: railed, famas: railed, g3: railed, g3m: railed, spear: railed, spearretro: railed, bren805: railed, ia2: railed, qhb: railed, m4a1lp: railed, ak74m: railed,
    bren: heavy, chauchat: heavy, rpk: heavy, rpkc: [...heavy, 'rpk_fold', 'rpk_grip', 'rpk_dot', 'rpk_brake'],
    draco: ['ak47', 'ak_draco', 'nostock'], ak15k: ['ak47', 'ak_15k', 'drc_stock', 'drc_grip', 'ak_polymer'],
    l96: scoped, svd: ['mosin', 'mos_pu'], mk14: scoped,
    mp7: ['mp5'], ump45: ['mp5'], m1014: ['rem870'], aa12: ['rem870'], usp: ['m9'], glock18: ['m9'], deagle: ['m9'],
  };
})();
/* Guns that stay, but only at the dealer's and on the firing range: never in a raid, whoever carries it */
const EFC_DEALER_ONLY = ['m4', 'sak21', 'spas12'];
/* Parts that became another one: they fit the gun that took over */
const EFC_PART_NOW = {
  rpk_rail: 'ak_rpk', rpk_short: 'ak_carbine', p8cdaefebe: 'ak_railhg', p6c0f56a3d: 'ak_drum', rpk_30: 'ak_polymer', p57f1a1ba9: 'rpk_waffle', rpk_bipod: 'bipod', rpk_none: 'nostock',
  drc_rail: 'ak_railhg', drc_ak15: 'ak_15k', drc_cover: 'ak_b33', drc_mag: 'ak_polymer',
  p4e8ac8ec9: 'ak_polymer', p6745857a5: 'xmag', p8bf7c160c: 'xmag', pf051afab5: 'xmag', pc7b6bd1c9: 'ak_drum', pcc3ce2a13: 'ak_drum',
  p7aa29dd6b: 'ak_rk3', p16c8d98ec: 'ak_rk3', p1e608bca9: 'rpk_fold', rifle_xmag: 'xmag',
};
for (const list of [EFC_LOYA_MOD_GUNS]) for (let i = list.length - 1; i >= 0; i--) if (EFC_RETIRED[list[i]]) list.splice(i, 1);

const efcRetiredKey = (id) => (typeof id === 'string' && id.startsWith('w_') && Object.hasOwn(EFC_RETIRED, id.slice(2)) ? id.slice(2) : null);
const efcPartNow = (id) => { const k = typeof id === 'string' && id.startsWith('part_') ? id.slice(5) : ''; return Object.hasOwn(EFC_PART_NOW, k) ? 'part_' + EFC_PART_NOW[k] : id; };
/* { item, loose }: what a saved item is now (itself when nothing changed), and the ids of the parts that did not fit */
function efcRetire(raw) {
  const was = efcRetiredKey(raw && raw.id); if (!was) return { item: raw, loose: [] };
  const [wkey, ...own] = EFC_RETIRED[was], mods = raw.mods && typeof raw.mods === 'object' ? raw.mods : {}, item = { ...raw, id: 'w_' + wkey }, loose = [];
  const slotOf = (id) => efcModFit(item, id), parts = new Map(own.map((k) => [slotOf('part_' + k), 'part_' + k])), mine = new Set();
  const barrel = EFC_AKP.body[own[0]]; // that gun was its barrel: another Barrel part does not take its place, but the AK-15K's goes on a Draco
  for (const old of Array.isArray(mods.parts) ? mods.parts : []) {
    if (old === 'part_ak_khaki') continue; // a paint (18gb)
    const id = efcPartNow(old), slot = slotOf(id);
    if (!slot || mine.has(slot) || (slot === 'handguard' && barrel && id !== 'part_ak_15k')) { if (id !== parts.get(slot)) loose.push(id); continue; }
    parts.set(slot, id); mine.add(slot);
  }
  const paint = efcPaintNorm(wkey, mods);
  item.mods = { parts: [...parts.values()], finish: mods.finish, ...(paint && { paint }) };
  // more rounds in it than the new magazine holds: they go to its reserve
  const mag = efcModDef(item).mag;
  if (Number.isFinite(+raw.mag) && raw.mag !== null && +raw.mag > mag) { item.mag = mag; item.res = (Number.isFinite(+raw.res) ? Math.max(0, +raw.res) : 0) + Math.floor(+raw.mag) - mag; }
  return { item, loose };
}
/* A loose part that fits no gun that is left: a thing to sell instead, the nearest in value */
function efcPartGone(id) {
  const k = typeof id === 'string' && id.startsWith('part_') ? id.slice(5) : '', P = k && Object.hasOwn(EFC_MOD_PARTS, id) && EFC_MOD_PARTS[id];
  if (!P || efcItemDef(id)) return null;
  return EFC_ITEM_LIST.filter((d) => d.kind === 'loot').sort((a, b) => Math.abs(a.value - P.value) - Math.abs(b.value - P.value))[0].id;
}
