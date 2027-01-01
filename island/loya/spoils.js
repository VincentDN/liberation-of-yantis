// LoYa: what a rebel carries out of a raid, as the band's own equipment (band/troops.js GEAR), so a stolen gun can promote a fighter:
// Partisan's core promise. The rules follow Partisan's for its own catalogue (convoy/loot.js gearFor), restated for the items of the game
// page (src/efc/20-efc-items.js, 19-efc-weaponmods.js), and anything else of value is trade goods for the village trader, as there.
// Each thing brought out counts once: one gun, one weapon, whatever is mounted on it. Rounds, dressings and pistols are the rebel's own
// supplies: they stay in the hideout's stash and count for nothing here. Pure, no DOM.
import {GEAR} from 'pp/band/troops.js';

/**
 * Guns with a class of their own in the band; every other one goes by its kind. Since 1 Jan 2027 (docs/loya/GUNS.md) one AKMS is many guns: its
 * parts say which, and so do a Mosin's. The ids of the guns that are gone stay here as the names of those builds (src/efc/20b-efc-loya-builds.js:
 * w_ak74m is a Railed AKMS, w_rpk a Super Heavy one), and for a raid that was under way when they went.
 */
const GUNS = {
  w_ak74m: 'ak74m',
  w_m4: 'ak74m',
  w_scarh: 'ak74m',
  w_famas: 'ak74m',
  w_spear: 'ak74m',
  w_spearretro: 'ak74m',
  w_m16: 'ak74m',
  w_m4a1lp: 'ak74m',
  w_bren805: 'ak74m',
  w_ia2: 'ak74m',
  w_qhb: 'ak74m',
  w_sak21: 'ak74m',
  w_ak15k: 'ak15k',
  w_rpk: 'rpk',
  w_rpkc: 'rpk',
  w_bren: 'rpk',
  w_chauchat: 'rpk',
  w_svd: 'svd',
  w_mk14: 'mk14',
  w_pkm: 'pkm',
};
/** What a gun is with these parts on it, the first that fits: [the gun, its parts, the build's id]. */
const BUILDS = [
  ['w_ak47', ['ak_rpk'], 'w_rpk'],
  ['w_ak47', ['ak_15k'], 'w_ak15k'],
  ['w_ak47', ['ak_draco'], 'w_draco'],
  ['w_ak47', ['ak_railhg'], 'w_ak74m'],
  ['w_ak47', ['ak_carbine'], 'w_ak74m'],
  ['w_mosin', ['mos_pu', 'mos_heavy'], 'w_mk14'],
  ['w_mosin', ['mos_pu'], 'w_svd'],
];
/** The build an item brought home is, by the id the campaign knows it by: its own for a gun as it left the factory. */
export const buildOf = e => BUILDS.find(([gun, parts]) => e.id === gun && Array.isArray(e.parts) && parts.every(p => e.parts.includes(`part_${p}`)))?.[2] || e.id;
const BY_CAT = {ar: 'ak74', smg: 'smg', shotgun: 'shotgun', sniper: 'hunting'};
const THINGS = {
  armor_t1: 'vest',
  armor_t2: 'plates',
  armor_t3: 'plates',
  pack_s: 'rig',
  pack_m: 'rig',
  pack_l: 'rig',
  med_kit: 'medkit',
  loot_wrench: 'tools',
  loot_valves: 'radio',
  // a convoy's load (W11, src/efc/97j-efc-loya-cargo.js)
  cargo_pkm: 'pkm', // before the game had the gun itself (w_pkm)
  cargo_rpg: 'rpg',
  cargo_rockets: 'rockets',
  cargo_grenades: 'grenades',
  cargo_smoke: 'smoke',
  cargo_charge: 'explosives',
  cargo_helmet: 'helmet',
  cargo_nvg: 'nvg',
  // W72: also found in raids (src/efc/24-efc-loot-tables.js); a land mine nobody laid is the band's
  cargo_surgical: 'surgical',
  cargo_gp25: 'gp25',
  cargo_quad: 'quad',
  cargo_fpv: 'fpv',
  cargo_jammer: 'jammer',
  cargo_finder: 'designator',
  cargo_atgm: 'atgm',
  mine_at: 'mines',
};
/** Weapon parts, by name; first match wins, a part that matches none is worth nothing to the band. */
const PARTS = [
  [/GP-25/i, 'gp25'],
  [/suppressor/i, 'suppressor'],
  [/bipod/i, 'bipod'],
  [/scope/i, 'scope'],
  [/\bdot\b|holographic/i, 'reddot'],
  [/light|laser/i, 'taclight'],
  [/drum|extended magazine|super heavy ammo|(40|45|60|75|95)-(rnd|round)/i, 'extmag'],
];

/** The GEAR id of one item the game page describes ({id, name, kind, cat}), or null. */
export function gearOf(e) {
  if (!e || typeof e.id !== 'string') return null;
  if (e.kind === 'weapon') return GUNS[buildOf(e)] || BY_CAT[e.cat] || null;
  if (e.kind === 'attachment') return PARTS.find(([re]) => re.test(e.name || ''))?.[1] || null;
  return THINGS[e.id] || null;
}

/** Partisan's trader pays one scrip per 10,000 of its own catalogue's prices; ours are about ten times smaller. */
const PRICE = 10;
const rarityOf = v => (v < 2000 ? 'common' : v < 5000 ? 'uncommon' : v < 10000 ? 'rare' : 'very rare');

/** A raid's spoils: {loot: {gear id: n}, goods: [{id, name, rarity, price}]} for the campaign's stash and trade pile. */
export function spoilsOf(list) {
  const loot = {},
    goods = [];
  for (const e of Array.isArray(list) ? list : []) {
    const gear = gearOf(e);
    if (gear && GEAR[gear]) loot[gear] = (loot[gear] || 0) + 1;
    else if (e?.kind === 'loot' && typeof e.name === 'string' && e.value > 0) goods.push({id: e.id, name: e.name, rarity: rarityOf(e.value), price: e.value * PRICE});
  }
  return {loot, goods};
}
