// Campaign data: the 8 regions of Yantis, the operations they offer, the perks, the starting and recruit rebels.
export const SAVE_VERSION = 2;

/** Operation kinds. `level` is the raid lane's level id; `control` is how much one extraction takes off the Occupier. */
export const OPS = {
  ambush: { name: 'Ambush a patrol', level: 'roadblock', control: 25, xp: 50, loot: [{ id: 'ammo_762', kind: 'ammo', n: 30 }] },
  checkpoint: { name: 'Raid the checkpoint', level: 'checkpoint', control: 34, xp: 60, loot: [{ id: 'bandage', kind: 'med', n: 1 }] },
  depot: { name: 'Hit the depot', level: 'depot', control: 20, xp: 70, loot: [{ id: 'ammo_762', kind: 'ammo', n: 60 }, { id: 'ammo_9', kind: 'ammo', n: 16 }] },
  column: { name: 'Ambush the column', level: 'roadblock', control: 0, xp: 80, loot: [{ id: 'ammo_762', kind: 'ammo', n: 45 }] },
};

/** `ops` in order of preference (the first is the region's main raid); `yields` arrive each turn while the region is free (plus 1 supplies). */
export const REGIONS = [
  { id: 'doru', name: 'Saint Doru', x: -38, z: 22, links: ['ilyra', 'kervo'], start: 'resistance', ops: [], yields: { bandage: 1 } },
  { id: 'ilyra', name: 'Ilyra Forest', x: -24, z: 4, links: ['doru', 'oros', 'kervo'], ops: ['checkpoint', 'ambush'], yields: { 'ammo_762': 20 }, recruit: true },
  { id: 'kervo', name: 'Kervo Hills', x: -16, z: 26, links: ['doru', 'ilyra', 'vaela'], ops: ['checkpoint', 'depot'], yields: { 'ammo_9': 16 }, recruit: true },
  { id: 'oros', name: 'Oros Pass', x: -4, z: -10, links: ['ilyra', 'khamsin', 'claudov'], ops: ['ambush', 'checkpoint'], yields: { 'ammo_762': 30 } },
  { id: 'vaela', name: 'Vaela Coast', x: 6, z: 28, links: ['kervo', 'simoun', 'claudov'], ops: ['depot', 'checkpoint'], yields: { bandage: 1, 'ammo_9': 8 }, recruit: true },
  { id: 'khamsin', name: 'Khamsin Flats', x: 18, z: -16, links: ['oros', 'claudov'], ops: ['ambush', 'depot'], yields: { 'ammo_762': 30 } },
  { id: 'simoun', name: 'Simoun Salt', x: 30, z: 20, links: ['vaela', 'claudov'], ops: ['depot', 'ambush'], yields: { bandage: 2 }, recruit: true },
  { id: 'claudov', name: 'Claudov', x: 24, z: 2, links: ['oros', 'vaela', 'khamsin', 'simoun'], capital: true, ops: ['checkpoint', 'depot'], yields: {} },
];

/**
 * Perks; a rebel earns one perk point per level from level 2. The three passives cost 1 point and have one rank.
 * Slow-mo is the active perk (T in a raid): time runs at 20 % for a short burst; it costs 2 points a rank and has 3 ranks
 * (longer bursts, faster recharge). Effects are read through `rebelStats`.
 */
export const PERKS = {
  steady: { name: 'Steady hands', text: 'A third less recoil.', cost: 1, ranks: 1 },
  mule: { name: 'Pack mule', text: 'Two more pockets.', cost: 1, ranks: 1 },
  tough: { name: 'Tough', text: '25 more health and bleeds slower.', cost: 1, ranks: 1 },
  slowmo: { name: 'Slow-mo', text: 'Press T in a raid: time runs at 20 % for a short burst. Ranks make it last longer and recharge faster.', cost: 2, ranks: 3 },
};

/** Slow-mo by rank (index = rank): time scale, burst seconds, recharge seconds. */
export const SLOWMO = { scale: 0.2, burst: [0, 1.5, 2.5, 3.5], recharge: [0, 40, 30, 20] };

/** XP needed to reach each level (index = level). Level 10 is the cap: 9 points buy every perk and every slow-mo rank. */
export const LEVEL_XP = [0, 0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700];
export const MAX_LEVEL = 10;
export const WOUND_TURNS = 2;
export const MAX_REBELS = 6;
export const POCKETS = 4;

const ak = () => ({ id: 'ak47', kind: 'weapon', mods: { muzzle: null, optic: null, handguard: null, grip: null, stock: null, mag: null } });
const pm = () => ({ id: 'pm', kind: 'weapon', mods: {} });
const kit = (primary, sidearm) => ({ primary, sidearm, armour: null, pockets: [] });
const rebel = (id, name, k, looks) => ({ id, name, level: 1, xp: 0, perks: [], wounded: 0, kills: 0, raids: 0, looks, kit: k });

export function startingRebels() {
  return [
    rebel('r1', 'Mira', kit(ak(), pm()), { bandana: 0, shirt: 0, pants: 0, hat: null }),
    rebel('r2', 'Teo', kit(null, pm()), { bandana: 1, shirt: 1, pants: 1, hat: null }),
    rebel('r3', 'Ilka', kit(null, pm()), { bandana: 2, shirt: 2, pants: 0, hat: 0 }),
    rebel('r4', 'Bastian', kit(null, null), { bandana: null, shirt: 1, pants: 2, hat: 1 }),
  ];
}

const RECRUIT_NAMES = ['Nadia', 'Petar', 'Silvo', 'Dara', 'Luka', 'Vesna'];
export function recruit(n) {
  return rebel(`r${5 + n}`, RECRUIT_NAMES[n % RECRUIT_NAMES.length], kit(null, null), { bandana: n % 3, shirt: (n + 1) % 3, pants: n % 3, hat: null });
}

/** Item kinds of the stackable ids, matching the raid lane's loot shapes (src/loot-table.js). */
export const KINDS = { ammo_762: 'ammo', ammo_9: 'ammo', bandage: 'med', medkit: 'med', supplies: 'supply' };
export const TREAT_COST = 3; // supplies to heal a wounded rebel at once

export const STARTING_STASH = () => [{ id: 'ammo_762', kind: 'ammo', n: 90 }, { id: 'ammo_9', kind: 'ammo', n: 32 }, { id: 'bandage', kind: 'med', n: 3 }, { id: 'supplies', kind: 'supply', n: 2 }];
export const newWeapon = { ak47: ak, pm };
export const region = (id) => REGIONS.find((r) => r.id === id);
