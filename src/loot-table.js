// Loot as data: what crates, bodies and dropped guns hold, rolled from a seeded random source so a raid is repeatable.

/**
 * Item shapes handed to the campaign (stashAdd) and the `loot:take` event:
 *   weapon  { id: 'ak47' | 'pm', kind: 'weapon', mods: {} }   (a weapon instance, per the Campaign contract)
 *   ammo    { id: 'ammo_762' | 'ammo_9', kind: 'ammo', n }
 *   med     { id: 'bandage' | 'medkit', kind: 'med', n }
 *   part    { id: <attachment id>, kind: 'part', slot }       (AK-47 attachment for the workbench)
 *   supply  { id: 'supplies', kind: 'supply', n }               (food, fuel, radio batteries for the band)
 */
export const NAMES = {
  ak47: 'AK-47', pm: 'PM pistol', ammo_762: '7.62 rounds', ammo_9: '9 mm rounds', bandage: 'Bandage', medkit: 'Field kit', supplies: 'Supplies',
};

/** AK-47 parts that can drop, by slot. The workbench lane owns the real list (data/attachments.json); `setPartPool` replaces this. */
let PARTS = {
  muzzle: ['muzzle-pbs', 'muzzle-brake'], optic: ['optic-collimator', 'optic-pso'], handguard: ['handguard-rail'],
  grip: ['grip-vertical', 'grip-afg'], stock: ['stock-folding'], mag: ['mag-45', 'mag-drum'],
};
export function setPartPool(pool) { PARTS = pool; }

export const itemName = (it) => (it.kind === 'part' ? `${it.slot}: ${it.id}` : NAMES[it.id] || it.id) + (it.n > 1 ? ` x${it.n}` : '');

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const ammo = (id, rng, lo, hi) => ({ id, kind: 'ammo', n: lo + Math.floor(rng() * (hi - lo + 1)) });
function part(rng) {
  const slot = pick(rng, Object.keys(PARTS));
  return { id: pick(rng, PARTS[slot]), kind: 'part', slot };
}

/** What each container kind can hold: [chance, make] pairs, each rolled once. */
const TABLES = {
  crate: [[1, (r) => ammo('ammo_762', r, 20, 45)], [0.5, () => ({ id: 'bandage', kind: 'med', n: 1 })], [0.6, (r) => ({ id: 'supplies', kind: 'supply', n: 1 + Math.floor(r() * 3) })], [0.25, part]],
  ammo: [[1, (r) => ammo('ammo_762', r, 45, 90)], [0.7, (r) => ammo('ammo_9', r, 16, 32)], [0.3, part]],
  weapons: [[1, () => ({ id: 'ak47', kind: 'weapon', mods: {} })], [0.6, () => ({ id: 'pm', kind: 'weapon', mods: {} })], [0.8, part], [0.5, part], [1, (r) => ammo('ammo_762', r, 30, 60)]],
  medical: [[1, (r) => ({ id: 'bandage', kind: 'med', n: 1 + Math.floor(r() * 3) })], [0.5, () => ({ id: 'medkit', kind: 'med', n: 1 })], [0.4, (r) => ({ id: 'supplies', kind: 'supply', n: 1 + Math.floor(r() * 2) })]],
  // an Occupier's body: his pockets (his gun drops beside him as its own item, see gunOf)
  body: [[1, (r) => ammo('ammo_762', r, 15, 40)], [0.45, () => ({ id: 'bandage', kind: 'med', n: 1 })], [0.12, part], [0.2, (r) => ({ id: 'supplies', kind: 'supply', n: 1 })]],
  officer: [[1, (r) => ammo('ammo_9', r, 8, 24)], [0.6, () => ({ id: 'medkit', kind: 'med', n: 1 })], [0.5, part], [0.5, (r) => ({ id: 'supplies', kind: 'supply', n: 2 + Math.floor(r() * 2) })]],
};

export function rollLoot(kind, rng) {
  const table = TABLES[kind];
  if (!table) throw new Error(`no loot table ${kind}`);
  const items = [];
  for (const [chance, make] of table) if (rng() < chance) items.push(make(rng));
  return items;
}

/** The gun an Occupier carries, which drops beside his body as a lootable of its own (BD-29). */
export const gunOf = (kind) => ({ id: kind === 'officer' ? 'pm' : 'ak47', kind: 'weapon', mods: {} });

/** A small seeded random source (mulberry32): same seed, same raid. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
