/* LoYa inventory improvements (Sheepdog 8 Dec, card S3), on Claudov's own stash, grids and hideout (22-efc-stash.js, 25-efc-grid.js,
   50-efc-ui-hideout.js, 55-efc-operator.js); every change goes through the stash's own copy-and-publish (efcClone, efcStashPublish).
   - Stash loot + basic loadout: the bag goes to the stash, the best armour owned is worn, two medical items go in the bag (dressings
     first). Weapons and pack stay. Service 'loya:basicLoadout'.
   - Equip ammo: an equipped weapon is loaded to four magazines (one in the gun, three in reserve) from matching ammo in the stash, then
     the bag. Service 'loya:equipAmmo'(slot). In the right-click menu of a weapon slot, with Workbench and Inspect.
   - Ammo highlight: pointing at or focusing a weapon marks its ammo everywhere on screen, and pointing at ammo marks the weapons it feeds.
   - Sort stash: ammo first, then medical, then small items, then the rest by size; stacks merged; the grid packs them from the top.
     Service 'loya:sortStash'. */
const EFC_LOYA_MAGS = 4;
const EFC_LOYA_SORT = { ammo: 0, med: 1, loot: 2, pack: 3, armor: 4, weapon: 5 };

function efcLoyaStashCommit(next) {
  const ok = efcStashPublish(next);
  if (ok) { efcEmit('stash:changed'); if (typeof UI !== 'undefined' && UI.screen === 'hideout') efcHoRender(); }
  return ok;
}
const efcLoyaBare = (it) => { const c = efcClone(it); delete c.cell; return c; };

function efcLoyaBasicLoadout() {
  const st = efcStash(), next = efcClone(st), inv = next.loadout;
  // the bag to the stash (free items stay behind, as on banking)
  for (const it of inv.bag) if (!it.free) efcStackInto(next.items, efcLoyaBare(it));
  inv.bag = [];
  // best armour owned: the worn one or one from the stash, by tier then value
  const tier = (it) => { const d = it && efcItemDef(it.id); return d && d.armor ? d.armor.tier * 1e6 + d.value : -1; };
  let best = -1;
  next.items.forEach((it, i) => { if (tier(it) > (best < 0 ? tier(inv.slots.armor) : tier(next.items[best]))) best = i; });
  if (best >= 0) {
    const worn = inv.slots.armor;
    inv.slots.armor = efcLoyaBare(next.items.splice(best, 1)[0]);
    if (worn && !worn.free) efcStackInto(next.items, efcLoyaBare(worn));
  }
  // two medical items: dressings first, then trauma kits
  let want = 2;
  for (const id of ['med_bandage', 'med_kit']) {
    for (let i = 0; i < next.items.length && want > 0; i++) {
      const it = next.items[i]; if (it.id !== id) continue;
      const n = Math.min(want, it.n);
      if (!efcInvAdd(inv, { id, n })) break;
      it.n -= n; want -= n;
      if (!it.n) next.items.splice(i--, 1);
    }
  }
  return efcLoyaStashCommit(next);
}

/* Loads the weapon in slot to EFC_LOYA_MAGS magazines. Returns the rounds added (0 when nothing matched or it was full). */
function efcLoyaEquipAmmo(slot) {
  const st = efcStash(), next = efcClone(st), w = next.loadout.slots[slot], d = w && efcItemDef(w.id);
  if (!d || !d.weapon) return 0;
  const W = efcCall('weaponmods:definition', w) || WEAPONS[d.weapon.wkey], cap = W ? W.mag : 0, ammo = 'ammo_' + d.weapon.fam;
  if (!cap) return 0;
  const have = (w.mag || 0) + (w.res || 0);
  let need = Math.max(0, cap * EFC_LOYA_MAGS - have), got = 0;
  const pull = (list) => {
    for (let i = 0; i < list.length && need > 0; i++) {
      const it = list[i]; if (it.id !== ammo || it.free) continue;
      const n = Math.min(need, it.n); it.n -= n; need -= n; got += n;
      if (!it.n) list.splice(i--, 1);
    }
  };
  pull(next.items); pull(next.loadout.bag);
  if (!got) return 0;
  const total = have + got;
  w.mag = Math.min(cap, total); w.res = total - w.mag;
  return efcLoyaStashCommit(next) ? got : 0;
}

function efcLoyaSortStash() {
  const st = efcStash(), next = efcClone(st), D = (it) => efcItemDef(it.id) || {};
  const area = (it) => { const s = D(it).size || [1, 1]; return s[0] * s[1]; };
  const rank = (it) => [EFC_LOYA_SORT[D(it).kind] ?? 9, area(it), String(D(it).name)];
  const sorted = next.items.map(efcLoyaBare).sort((a, b) => {
    const A = rank(a), B = rank(b);
    return A[0] - B[0] || A[1] - B[1] || A[2].localeCompare(B[2]);
  });
  next.items = [];
  for (const it of sorted) efcStackInto(next.items, it);
  return efcLoyaStashCommit(next);
}
efcProvide('loya:basicLoadout', efcLoyaBasicLoadout);
efcProvide('loya:equipAmmo', efcLoyaEquipAmmo);
efcProvide('loya:sortStash', efcLoyaSortStash);

/* ---------- Ammo highlight ---------- */
function efcLoyaAmmoMark(el) {
  for (const m of document.querySelectorAll('.efc-lo-ammo')) m.classList.remove('efc-lo-ammo');
  const id = el && el.closest && el.closest('[data-efc-id]')?.dataset.efcId, d = id && efcItemDef(id);
  if (!d) return;
  const fam = d.weapon ? d.weapon.fam : d.ammo ? d.ammo.fam : null; if (!fam) return;
  for (const n of document.querySelectorAll('[data-efc-id]')) {
    const e = efcItemDef(n.dataset.efcId); if (!e || n.dataset.efcId === id) continue;
    if (d.weapon ? e.ammo && e.ammo.fam === fam : e.weapon && e.weapon.fam === fam) n.classList.add('efc-lo-ammo');
  }
}
