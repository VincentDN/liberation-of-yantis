/* LoYa inventory improvements (Sheepdog 8 Dec, card S3; three buttons 11 Dec), on Claudov's own stash, grids and hideout (22-efc-stash.js,
   25-efc-grid.js, 50-efc-ui-hideout.js, 55-efc-operator.js); every change goes through the stash's own copy-and-publish (efcClone,
   efcStashPublish). The buttons and tooltips are in 92e-efc-loya-inventory-ui.js.
   - Stash loot: everything in the bag goes to the stash, which then sorts itself (auto-sort). Service 'loya:stashLoot'.
   - Equip basic loadout: the cheapest armour you own is worn (a dearer worn one goes back to the stash) and the bag is topped up to two
     healing items, cheapest first (dressings, then trauma kits). Weapons, pack and the rest of the bag stay. Service 'loya:basicLoadout'.
   - Equip ammo: each equipped weapon is loaded to four magazines (one in the gun, three in reserve) from matching ammo in the stash, then
     the bag. Service 'loya:equipAmmo'(slot) for one slot (right-click menu), 'loya:equipAmmoAll' for both.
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

/* Stack order for a stash: ammo, medical, small items, then the rest by size (merged stacks, no grid cells: the grid repacks them) */
function efcLoyaSorted(items) {
  const D = (it) => efcItemDef(it.id) || {};
  const area = (it) => { const s = D(it).size || [1, 1]; return s[0] * s[1]; };
  const rank = (it) => [EFC_LOYA_SORT[D(it).kind] ?? 9, area(it), String(D(it).name)];
  const sorted = items.map(efcLoyaBare).sort((a, b) => {
    const A = rank(a), B = rank(b);
    return A[0] - B[0] || A[1] - B[1] || A[2].localeCompare(B[2]);
  });
  const out = [];
  for (const it of sorted) efcStackInto(out, it);
  return out;
}

/* The bag to the stash (free items stay behind, as on banking), then the stash sorts itself. Returns the items moved (0: bag empty). */
function efcLoyaStashLoot() {
  const next = efcClone(efcStash()), inv = next.loadout;
  const moved = inv.bag.filter((it) => !it.free);
  if (!moved.length) return 0;
  for (const it of moved) efcStackInto(next.items, efcLoyaBare(it));
  inv.bag = inv.bag.filter((it) => it.free);
  next.items = efcLoyaSorted(next.items);
  return efcLoyaStashCommit(next) ? moved.length : 0;
}

/* Cheapest armour owned plus up to two healing items in the bag. Returns { armor: id or null, meds: added } or null when nothing changed. */
function efcLoyaBasicLoadout() {
  const next = efcClone(efcStash()), inv = next.loadout, D = (it) => it && efcItemDef(it.id);
  const cost = (it) => { const d = D(it); return d && d.armor ? d.armor.tier * 1e6 + d.value : Infinity; };
  let armor = null, cheap = -1;
  next.items.forEach((it, i) => { if (cost(it) < (cheap < 0 ? Infinity : cost(next.items[cheap]))) cheap = i; });
  if (cheap >= 0 && cost(next.items[cheap]) < cost(inv.slots.armor)) {
    const worn = inv.slots.armor, pick = next.items[cheap];
    if (pick.n > 1) pick.n--; else next.items.splice(cheap, 1);
    inv.slots.armor = { ...efcLoyaBare(pick), n: 1 };
    if (worn && !worn.free) efcStackInto(next.items, efcLoyaBare(worn));
    armor = inv.slots.armor.id;
  }
  // top the bag up to two healing items, cheapest first
  const isMed = (it) => D(it)?.kind === 'med';
  let want = Math.max(0, 2 - inv.bag.filter(isMed).reduce((a, it) => a + it.n, 0)), meds = 0;
  const order = [...new Set(next.items.filter(isMed).sort((a, b) => D(a).value - D(b).value).map((it) => it.id))];
  for (const id of order) {
    for (let i = 0; i < next.items.length && want > 0; i++) {
      const it = next.items[i]; if (it.id !== id) continue;
      const n = Math.min(want, it.n);
      if (!efcInvAdd(inv, { id, n })) { want = 0; break; }
      it.n -= n; want -= n; meds += n;
      if (!it.n) next.items.splice(i--, 1);
    }
  }
  if (!armor && !meds) return null;
  return efcLoyaStashCommit(next) ? { armor, meds } : null;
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
  const next = efcClone(efcStash());
  next.items = efcLoyaSorted(next.items);
  return efcLoyaStashCommit(next);
}
/* Both equipped weapons to four magazines. Returns the rounds added. */
function efcLoyaEquipAmmoAll() {
  let got = 0;
  for (const slot of ['primary', 'sidearm']) got += efcLoyaEquipAmmo(slot) || 0;
  return got;
}
efcProvide('loya:stashLoot', efcLoyaStashLoot);
efcProvide('loya:equipAmmoAll', efcLoyaEquipAmmoAll);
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
