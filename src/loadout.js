// Loadout rules for the operator screen: a rebel's kit slots, what the stash can put in them, and swapping kit with the stash.
import { GUNS } from './weapons-data.js';

export const SLOTS = [
  { id: 'primary', label: 'Primary' },
  { id: 'sidearm', label: 'Sidearm' },
  { id: 'armour', label: 'Armour' },
];
export const POCKETS = 6;

/** Display names and slots for kit that is not a gun in weapons-data.js (the campaign's starting kit and stash items). */
const KNOWN = {
  mosin: { name: 'Mosin rifle', slot: 'primary' },
  makarov: { name: 'Makarov pistol', slot: 'sidearm' },
  vest: { name: 'Soft vest', slot: 'armour' },
  plates: { name: 'Plate carrier', slot: 'armour' },
  bandage: { name: 'Bandage', slot: 'pocket' },
  ammo: { name: 'Ammunition', slot: 'pocket' },
  grenade: { name: 'Grenade', slot: 'pocket' },
};
const ALIAS = { ak: 'ak47' };

export const itemId = (x) => (x == null ? null : typeof x === 'string' ? ALIAS[x] || x : ALIAS[x.id] || x.id);
export const itemName = (x) => { const id = itemId(x); return id ? GUNS[id]?.name || KNOWN[id]?.name || id : 'Empty'; };
export const slotOf = (x) => { const id = itemId(x); return GUNS[id]?.slot || KNOWN[id]?.slot || 'pocket'; };

/** The rebel's kit with every slot present and pockets padded to POCKETS. */
export function kitOf(rebel) {
  const k = rebel?.kit || {};
  const pockets = (k.pockets || []).slice(0, POCKETS);
  while (pockets.length < POCKETS) pockets.push(null);
  return { primary: k.primary ?? null, sidearm: k.sidearm ?? null, armour: k.armour ?? null, pockets };
}

/** Item counts in the stash, whether it is a list of items or an { id: count } object (the day-1 shape). */
export function stashCounts(stash) {
  const out = {};
  if (Array.isArray(stash)) for (const x of stash) { const id = itemId(x); out[id] = (out[id] || 0) + 1; }
  else for (const [k, n] of Object.entries(stash || {})) if (typeof n === 'number' && n > 0) out[itemId(k)] = (out[itemId(k)] || 0) + n;
  return out;
}

/** Stash item ids that fit a slot ('primary', 'sidearm', 'armour' or 'pocket'). */
export function options(c, slot) {
  return Object.keys(stashCounts(c.stash)).filter((id) => slotOf(id) === slot);
}

function stashPut(c, x) {
  if (x == null) return;
  if (Array.isArray(c.stash)) c.stash.push(x);
  else { const k = Object.keys(c.stash).find((s) => itemId(s) === itemId(x)) || itemId(x); c.stash[k] = (c.stash[k] || 0) + 1; }
}

function stashPull(c, id) {
  if (Array.isArray(c.stash)) { const i = c.stash.findIndex((x) => itemId(x) === id); return i < 0 ? null : c.stash.splice(i, 1)[0]; }
  const k = Object.keys(c.stash).find((s) => itemId(s) === id && c.stash[s] > 0);
  if (!k) return null;
  c.stash[k] -= 1;
  return GUNS[id] ? { id, mods: {} } : id;
}

/**
 * Puts stash item `id` in the rebel's slot (or a pocket index 0..5 with slot 'pocket'), returning what was there to the stash.
 * id null just unequips. Throws when the stash does not hold the item or it does not fit the slot. Mutates and returns c.
 */
export function equip(c, rebelId, slot, id, pocket = 0) {
  const rebel = c.rebels.find((r) => r.id === rebelId);
  if (!rebel) throw new Error(`no rebel ${rebelId}`);
  if (id != null && slotOf(id) !== slot) throw new Error(`${id} does not fit ${slot}`);
  const kit = (rebel.kit = { ...kitOf(rebel), ...rebel.kit });
  kit.pockets = kitOf(rebel).pockets;
  const old = slot === 'pocket' ? kit.pockets[pocket] : kit[slot];
  let next = null;
  if (id != null) { next = stashPull(c, id); if (next == null) throw new Error(`stash holds no ${id}`); }
  stashPut(c, old);
  if (slot === 'pocket') kit.pockets[pocket] = next; else kit[slot] = next;
  return c;
}

/** A wounded rebel cannot deploy (campaign rule: wounds last 2 turns). */
export const canDeploy = (rebel) => !!rebel && !(rebel.wounded > 0) && !rebel.dead;
