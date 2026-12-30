/* Raid weapons: the local player's engine weapons are built from EFC.inv (services 'inv:weapons', 'inv:weaponItems' of the items package),
   magazine and reserve kept in sync with the weapon items (Item.mag, Item.res), reserve topped up from ammo in the bag, service 'ammo:give'. */
const EFC_KIT = { items: [], ref: [null, null], t: 0, again: false, bare: false, own: new Map() }; // items: the weapon item of each engine slot ; ref: [primary, sidearm] items at the last build

function efcRaidKitReset() { EFC_KIT.bare = false; EFC_KIT.items = []; EFC_KIT.ref = [null, null]; EFC_KIT.t = 0; EFC_KIT.own.clear(); }
function efcRaidWeaponItems() {
  const w = EFC.inv ? efcCall('inv:weaponItems', EFC.inv) : null;
  return Array.isArray(w) ? [w[0] || null, w[1] || null] : [null, null];
}
/* giveLoadout in a raid: the makeArms argument from the inventory, or null (engine class loadout) when there is none or it is empty */
function efcRaidArms() {
  if (!EFC.inv) return null;
  const w = efcCall('inv:weapons', EFC.inv);
  return Array.isArray(w) && w.length ? w : EFC_KIT.again ? ['m9'] : null; // your last gun gone during the raid: the engine always holds something, so an empty one that is never shown
}
/* After makeArms in giveLoadout: item rounds into the engine weapons ('inv:weapons' lists primary then sidearm, empty slots left out) */
function efcRaidArmsApplied() {
  const ref = efcRaidWeaponItems(), items = ref.filter(Boolean), slots = PL.ent.arms.slots;
  EFC_KIT.ref = ref; EFC_KIT.items = slots.map((s, i) => items[i] || null);
  EFC_KIT.bare = EFC_KIT.again && !items.length; if (EFC_KIT.bare) for (const s of slots) s.mag = s.reserve = 0;
  slots.forEach((s, i) => {
    const it = EFC_KIT.items[i]; if (!it) return;
    if (typeof it.mag === 'number' && isFinite(it.mag)) s.mag = Math.max(0, Math.min(s.def.mag, Math.round(it.mag)));
    if (typeof it.res === 'number' && isFinite(it.res)) s.reserve = Math.max(0, Math.round(it.res));
  });
  efcRaidKitSync();
  for (const it of EFC_KIT.items) if (it && !EFC_KIT.own.has(efcRaidKitKey(it))) EFC_KIT.own.set(efcRaidKitKey(it), { start: (it.mag || 0) + (it.res || 0), got: 0 });
  efcEmit('loadout');
}
/* The rounds each gun came with (own: gun -> { start, got }) and those the raid put in its reserve. By id, not by object: a gun put down and
   picked up again is a copy */
function efcRaidKitKey(it) { return it.id + (it.free ? '|free' : ''); }
function efcRaidKitGot(s, n) {
  const it = EFC_KIT.items[PL.ent.arms.slots.indexOf(s)], o = it && EFC_KIT.own.get(efcRaidKitKey(it)); if (o) o.got += n;
}
/* Getting out (Vincent, 30 Dec 2026): the rounds gained come out of the guns again and are brought home as ammunition, also out of an issued
   gun, which is handed back. Rounds fired count against them. Past the raid nobody carries the bag, so it may hold more than its size. */
function efcRaidKitUnload(inv) {
  if (!inv || !inv.slots || !Array.isArray(inv.bag)) return;
  for (const it of [...Object.values(inv.slots), ...inv.bag]) { // the items themselves: 'inv:all' gives copies
    const o = it && EFC_KIT.own.get(efcRaidKitKey(it)), d = o && o.got > 0 && efcCall('item:def', it.id); if (!d || !d.weapon) continue;
    const id = 'ammo_' + d.weapon.fam, n = Math.min(o.got, it.res || 0, (it.mag || 0) + (it.res || 0) - o.start);
    if (n <= 0 || !efcCall('item:def', id)) continue;
    it.res -= n; o.got -= n; efcStackInto(inv.bag, { id, n });
  }
}
/* Engine weapons into their items (before any rebuild, on death, extraction and at raid end) */
function efcRaidKitSync() {
  const slots = PL.ent.arms && PL.ent.arms.slots;
  if (!slots) return;
  EFC_KIT.items.forEach((it, i) => { if (it && slots[i]) { it.mag = slots[i].mag; it.res = slots[i].reserve; } });
}
/* Rebuild the player's weapons from EFC.inv, keeping grenades (giveLoadout would refill them from the class) */
function efcRaidRearm() {
  efcRaidKitSync();
  const n = PL.nades, t = PL.nadeType;
  EFC_KIT.again = true; try { giveLoadout(); } finally { EFC_KIT.again = false; }
  PL.nades = n; PL.nadeType = t;
}
efcOn('inv:changed', () => {
  if (!efcRaidLive() || !EFC.inv || EFC_RAID.state !== 'live' || !PL.ent.alive) return;
  const cur = efcRaidWeaponItems();
  if (cur[0] !== EFC_KIT.ref[0] || cur[1] !== EFC_KIT.ref[1]) efcRaidRearm();
});

/* Rounds of family fam added to the reserve of equipped weapons, up to the engine's maximum; returns what did not fit */
function efcAmmoGive(fam, n) {
  n = Math.max(0, Math.floor(+n || 0));
  const slots = PL.ent.arms && PL.ent.arms.slots;
  if (!slots || !efcRaidMode()) return n;
  for (const s of slots) {
    if (!n || s.def.fam !== fam) continue;
    const add = Math.min(n, Math.max(0, s.def.reserve - s.reserve));
    s.reserve += add; n -= add; efcRaidKitGot(s, add);
  }
  efcRaidKitSync();
  return n;
}
efcProvide('ammo:give', efcAmmoGive);

/* Once a second while alive in a raid: top up reserves from ammo items in the bag of the matching family */
function efcRaidKitTick(dt) {
  if ((EFC_KIT.t += dt) < 1) return;
  EFC_KIT.t = 0;
  const inv = EFC.inv, slots = PL.ent.arms && PL.ent.arms.slots;
  if (!inv || !Array.isArray(inv.bag) || !slots) return;
  let moved = false;
  for (const s of slots) {
    let room = s.def.reserve - s.reserve;
    for (let i = inv.bag.length - 1; i >= 0 && room > 0; i--) {
      const it = inv.bag[i], d = it && efcCall('item:def', it.id);
      if (!d || d.kind !== 'ammo' || !d.ammo || d.ammo.fam !== s.def.fam) continue;
      const take = Math.min(room, it.n || 0); if (take <= 0) continue;
      const got = efcCall('inv:remove', inv, i, take);
      if (!got) continue;
      const k = typeof got.n === 'number' ? got.n : take;
      s.reserve += k; room -= k; moved = true; efcRaidKitGot(s, k);
    }
  }
  if (moved) { efcRaidKitSync(); efcEmit('inv:changed'); }
}
