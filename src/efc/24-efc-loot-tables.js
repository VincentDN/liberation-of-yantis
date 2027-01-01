/* Escape From Claudov loot tables: 'loot:roll'(table, rng, opts) -> Item[] for containers and Warden bodies. rng() returns 0..1
   (default Math.random); the host passes a seeded one (efcRng) so a raid's loot can be replayed. Rolled by the host only. */

/* Entry: [weight, item id, min count, max count] (counts matter for stackables only). A gun (a weapon id, or 'G:' and a list of EFC_LOOT_GUNS)
   is rolled with part of its ammunition. Since 1 Jan 2027 (Vincent, docs/loya/GUNS.md FG2) a raid's containers hold four or five guns, half
   of them an AKMS in one of a few builds; they took the place of the SKS and of 'any gun of this kind'. tools/dev/loya/gun-odds.mjs counts them. */
/* W72 (22 Dec 2026): the band's kit nobody could find (cargo_*, 97j-efc-loya-cargo.js), and a sight and a suppressor in weapons crates: as
   one of all the parts ('P:all') they came about once in thirty raids, and half the Light classes ask for one. */
/* U63 (1 Jan 2027, Vincent: "Lootable attachments should be added so players can find these in raids"): the good parts, 2,000 and up (drums, long
   barrels, marksman stocks, holographic sights), came from weapons crates only and each about once in 500 raids. 'P:fine' rolls one of those, and the
   price weighs less on which part it is. tools/dev/loya/part-odds.mjs counts it. */
const EFC_LOOT = {
  crate: { rolls: [2, 4], e: [
    [14, 'ammo_rifle', 15, 45], [12, 'ammo_smg', 20, 60], [6, 'ammo_shotgun', 6, 16], [5, 'ammo_sniper', 4, 10], [10, 'ammo_pistol', 12, 36],
    [10, 'loot_wrench'], [9, 'loot_bearing'], [7, 'loot_coil'], [6, 'loot_gauge'], [5, 'loot_valves'], [2, 'loot_sextant'], [1, 'loot_chrono'],
    [2, 'mine_at'], [9, 'P:common'], [1.5, 'P:fine'], [4.6, 'G:akms'], [0.9, 'w_draco'], [0.9, 'G:smg'], [0.5, 'w_rem870'], [0.5, 'w_m9'], [0.12, 'w_stg44'], [4, 'pack_s'], [2, 'pack_m'], [0.6, 'pack_l'], [3, 'armor_t1'], [1.2, 'armor_t2'], [0.3, 'armor_t3'] ] },
  locker: { rolls: [1, 3], e: [
    [12, 'loot_tobacco', 1, 3], [10, 'med_bandage', 1, 2], [3, 'med_kit'], [8, 'ammo_pistol', 10, 30], [5, 'ammo_smg', 15, 40],
    [7, 'loot_ledger'], [5, 'loot_board'], [4, 'loot_stamp'], [3, 'loot_keys'], [1.2, 'loot_chrono'], [0.6, 'loot_dispatch'],
    [3, 'armor_t1'], [1, 'armor_t2'], [0.25, 'armor_t3'], [3, 'pack_s'], [1, 'pack_m'], [1.2, 'G:akms'], [0.5, 'w_m9'], [0.8, 'cargo_jammer'], [0.8, 'cargo_quad'], [0.8, 'cargo_finder'] ] },
  bag: { rolls: [1, 2], e: [
    [14, 'med_bandage', 1, 3], [6, 'med_kit'], [10, 'loot_tobacco', 1, 4], [10, 'ammo_pistol', 10, 30], [6, 'ammo_rifle', 10, 30],
    [5, 'loot_valves'], [4, 'loot_ledger'], [2, 'loot_keys'], [0.5, 'loot_dispatch'] ] },
  medical: { rolls: [1, 3], e: [[20, 'med_bandage', 1, 4], [8, 'med_kit'], [2, 'loot_gauge'], [2, 'cargo_surgical']] },
  weapons: { rolls: [1, 3], e: [
    [5, 'mine_at'], [14, 'P:all'], [10, 'P:fine'], [21, 'G:akms'], [7, 'w_draco'], [6, 'G:smg'], [4, 'w_rem870'], [4, 'w_m9'], [1.2, 'w_stg44'], [1.2, 'w_ak15k'], [0.6, 'w_m82'],
    [10, 'ammo_rifle', 20, 60], [10, 'ammo_smg', 30, 90], [5, 'ammo_shotgun', 8, 24], [4, 'ammo_sniper', 5, 15], [8, 'ammo_pistol', 15, 45],
    [3, 'armor_t1'], [1.5, 'armor_t2'], [0.4, 'armor_t3'], [2.5, 'part_acog'], [2.5, 'part_sil'], [1.5, 'cargo_gp25'], [1.5, 'cargo_fpv'] ] },
};

/* The AKMS lying about: mostly as it left the factory, a few with something on it. names: EFC_ARMS (40j) */
const EFC_LOOT_GUNS = {
  akms: [[46, 'plain'], [14, 'bakelite'], [12, 'dot'], [12, 'big'], [9, 'railed'], [7, 'braked']],
  smg: [[1, 'mp5'], [1, 'ppsh41'], [1, 'vector']],
};

function efcRand(rng) { const x = +rng(); return Number.isFinite(x) ? Math.min(0.999999, Math.max(0, x)) : 0; }
function efcPickW(rng, entries) {
  let tot = 0; for (const e of entries) tot += e[0];
  let r = efcRand(rng) * tot;
  for (const e of entries) { r -= e[0]; if (r < 0) return e; }
  return entries[entries.length - 1];
}
/* A weapon item (an id, or one already made) with part of its magazine and reserve (share: 0..1 of the full magazine / half reserve) */
function efcLootWeapon(rng, id, lo, hi) {
  const it = typeof id === 'string' ? efcItemNorm({ id, n: 1 }) : id; if (!it) return null;
  const k = lo + efcRand(rng) * (hi - lo);
  it.mag = Math.max(1, Math.round(it.mag * k)); it.res = Math.round(it.res * k * 0.5);
  return it;
}
/* Only parts of a gun a raid can hold (18s): not those of the dealer's guns alone */
function efcLootPartUse(id) { return EFC_LOYA_MOD_GUNS.some((k) => !EFC_DEALER_ONLY.includes(k) && efcCall('weaponmods:fit', { id: 'w_' + k, n: 1 }, id)); }
/* The parts that can lie somewhere, worked out once: every part against every gun took 5 ms a roll */
let efcLootPartList = null;
function efcLootPart(rng, common, weapon, fine) {
  const list = efcLootPartList && efcLootPartList.length ? efcLootPartList : (efcLootPartList = (efcCall('weaponmods:parts') || []).filter((d) => efcLootPartUse(d.id)));
  const parts = list
    .filter(d => (!common || d.value < 2000) && (!fine || d.value >= 2000) && (!weapon || efcCall('weaponmods:fit', weapon, d.id)))
    .map(d => [Math.sqrt(3400 / d.value), d.id]);
  return parts.length ? efcItemNorm({ id: efcPickW(rng, parts)[1], n: 1 }) : null;
}
function efcLootEntry(rng, e) {
  if (e[1].startsWith('P:')) return efcLootPart(rng, e[1] === 'P:common', null, e[1] === 'P:fine');
  if (e[1].startsWith('w_')) return efcLootWeapon(rng, e[1], 0.2, 1);
  if (e[1].startsWith('G:')) return efcLootWeapon(rng, efcItemOfGun(efcArmDef(efcPickW(rng, EFC_LOOT_GUNS[e[1].slice(2)])[1]).key), 0.2, 1);
  const lo = e[2] || 1, hi = e[3] || lo;
  return efcItemNorm({ id: e[1], n: lo + Math.floor(efcRand(rng) * (hi - lo + 1)) });
}
function efcAmmoFor(wid) { const d = efcItemDef(wid); return d && d.weapon ? 'ammo_' + d.weapon.fam : null; }
/* A Warden body: a weapon with partial ammo, some rounds for it, always medicine (Vincent, 11 Dec 2026: every body carries at least one
   health item), sometimes armour or a valuable. Elites carry better. opts.weapon (engine key) is the gun he fought with: the body drops
   that gun as he carried it, its parts on it, with opts.mag rounds in it when given (Vincent, 11 Dec 2026); with a bare gun, a part for it
   lies loose in the body now and then. Without opts.weapon the gun is rolled from what the ranks carry (40j; tests, old callers). */
function efcLootWarden(rng, elite, opts) {
  const out = [], add = (it) => { if (it) efcStackInto(out, it); };
  const gun = efcItemOfGun((opts && opts.weapon) || efcArmDef(efcPickW(rng, elite ? EFC_ARMS_ELITE : EFC_ARMS_BY[1])[1]).key), wid = gun && gun.id;
  if (wid) {
    const full = gun.mag, weapon = efcLootWeapon(rng, gun, elite ? 0.4 : 0.1, elite ? 1 : 0.7);
    if (opts && Number.isFinite(opts.mag)) weapon.mag = Math.max(0, Math.min(Math.round(opts.mag), full));
    const loose = efcRand(rng) < (elite ? 0.58 : 0.18) && !weapon.mods && efcLootPart(rng, !elite, weapon);
    if (loose) add(loose);
    add(weapon);
    const aid = efcAmmoFor(wid), k = elite ? 0.4 + efcRand(rng) * 0.6 : 0.1 + efcRand(rng) * 0.35; // share of one full stack
    add(efcItemNorm({ id: aid, n: Math.max(1, Math.round(efcStackMax(aid) * k)) }));
  }
  if (efcRand(rng) < (elite ? 0.35 : 0.1)) add(efcLootPart(rng, !elite));
  const kit = efcRand(rng) < (elite ? 0.4 : 0.1); // always one health item; elites more often a trauma kit
  add(efcItemNorm({ id: kit ? 'med_kit' : 'med_bandage', n: 1 }));
  if (efcRand(rng) < (elite ? 0.35 : 0.15)) add(efcItemNorm({ id: 'med_bandage', n: 1 })); // and sometimes a spare dressing
  if (efcRand(rng) < (elite ? 0.5 : 0.12)) add(efcItemNorm({ id: elite ? (efcRand(rng) < 0.3 ? 'armor_t3' : 'armor_t2') : 'armor_t1', n: 1 }));
  if (efcRand(rng) < (elite ? 0.5 : 0.15)) add(efcLootEntry(rng, efcPickW(rng, elite ? [[4, 'loot_keys'], [3, 'loot_sextant'], [2, 'loot_chrono'], [1, 'loot_dispatch']] : [[5, 'loot_tobacco', 1, 2], [3, 'loot_ledger'], [1, 'loot_keys']])));
  if (elite && efcRand(rng) < 0.05) add(efcItemNorm({ id: 'cargo_finder', n: 1 })); // W72
  return out;
}
function efcLootRoll(table, rng, opts) {
  if (typeof rng !== 'function') rng = Math.random;
  if (table === 'warden' || table === 'warden_elite') return efcLootWarden(rng, table === 'warden_elite', opts);
  const T = EFC_LOOT[table]; if (!T) return [];
  const out = [], n = T.rolls[0] + Math.floor(efcRand(rng) * (T.rolls[1] - T.rolls[0] + 1));
  for (let i = 0; i < n; i++) { const it = efcLootEntry(rng, efcPickW(rng, T.e)); if (it) efcStackInto(out, it); }
  return out;
}

efcProvide('loot:roll', efcLootRoll);
