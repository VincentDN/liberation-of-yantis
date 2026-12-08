// Loadout view rules for the operator screen, on top of the campaign's stash and equip: slot names, what fits where, pocket swaps.
import { GUNS } from './weapons-data.js';
import { stashAdd, stashTake, equip as campaignEquip, rebelStats } from './campaign.js';
import { KINDS } from './campaign-data.js';

export const SLOTS = [
  { id: 'primary', label: 'Primary' },
  { id: 'sidearm', label: 'Sidearm' },
  { id: 'armour', label: 'Armour' },
];

const NAMES = { ammo_762: '7.62 rounds', ammo_9: '9 mm rounds', bandage: 'Bandage', medkit: 'Medkit', supplies: 'Supplies', vest: 'Soft vest', plates: 'Plate carrier' };

export const itemId = (x) => (x == null ? null : typeof x === 'string' ? x : x.id);
export function itemName(x) {
  const id = itemId(x);
  if (!id) return 'Empty';
  const base = GUNS[id]?.name || NAMES[id] || id.replace(/_/g, ' ');
  return typeof x?.n === 'number' ? `${base} ×${x.n}` : base;
}

/** Which slot an item goes in: guns by their weapons-data slot, armour by kind, everything else is pocket kit. */
export function slotOf(x) {
  const id = itemId(x);
  if (GUNS[id]) return GUNS[id].slot;
  if (x?.kind === 'armour' || /vest|plate|armou?r/.test(id || '')) return 'armour';
  return KINDS[id] === 'supply' ? 'none' : 'pocket';
}

/** Pocket count for the rebel (perks can add pockets). */
export const pocketCount = (rebel) => (rebel?.perks ? rebelStats(rebel).pockets : 4);

/** The rebel's kit with every slot present and pockets padded to the rebel's pocket count. */
export function kitOf(rebel) {
  const k = rebel?.kit || {};
  const pockets = (k.pockets || []).slice();
  while (pockets.length < pocketCount(rebel)) pockets.push(null);
  return { primary: k.primary ?? null, sidearm: k.sidearm ?? null, armour: k.armour ?? null, pockets };
}

/** Stash items that fit a slot ('primary', 'sidearm', 'armour' or 'pocket'), one entry per stash entry. */
export const options = (c, slot) => c.stash.filter((s) => slotOf(s) === slot);

/** Puts a stash item (the stash entry itself) in a slot, or null to unequip; the old item goes back to the stash. Returns true when done. */
export function equip(c, rebelId, slot, item) {
  if (item && slotOf(item) !== slot) return false;
  if (slot !== 'pocket') return campaignEquip(c, rebelId, slot, item);
  const r = c.rebels.find((x) => x.id === rebelId);
  if (!r) return false;
  if (!item) { if (!r.kit.pockets.length) return false; stashAdd(c, [r.kit.pockets.pop()]); return true; }
  // a pocket holds one bandage or a magazine's worth of ammo, not the whole stack
  const take = typeof item.n === 'number' ? { id: item.id, n: Math.min(item.n, KINDS[item.id] === 'ammo' ? 30 : 1) } : item;
  if (r.kit.pockets.length >= pocketCount(r)) return false;
  const got = stashTake(c, take);
  if (!got) return false;
  r.kit.pockets.push(got);
  return true;
}

/** A wounded rebel cannot deploy (campaign rule). */
export const canDeploy = (rebel) => !!rebel && !(rebel.wounded > 0) && !rebel.dead;
