// Rebels and the stash: XP and levels, perks, wounds, kit lost on the body, and stacking stash items.
import { LEVEL_XP, MAX_LEVEL, PERKS, POCKETS, WOUND_TURNS, TREAT_COST, SLOWMO } from './campaign-data.js';

/** Stash items are `{ id, n }` when they stack (ammo, bandages) and `{ id, ...rest }` when unique (weapons with mods, armour, parts). */
const stacks = (item) => typeof item.n === 'number';

export function stashAdd(c, items) {
  for (const raw of [].concat(items || [])) {
    const item = typeof raw === 'string' ? { id: raw } : structuredClone(raw);
    const have = stacks(item) && c.stash.find((s) => s.id === item.id && stacks(s));
    if (have) have.n += item.n;
    else if (!stacks(item) || item.n > 0) c.stash.push(item);
  }
  return c;
}

/** Takes an item (or `n` of a stack) out of the stash; returns what was taken, or null when the stash does not hold it. */
export function stashTake(c, item) {
  const want = typeof item === 'string' ? { id: item } : item;
  const i = want === item && c.stash.includes(item) ? c.stash.indexOf(item) : c.stash.findIndex((s) => s.id === want.id);
  if (i < 0) return null;
  const s = c.stash[i];
  if (stacks(s) && typeof want.n === 'number' && want.n < s.n) {
    s.n -= want.n;
    return { id: s.id, n: want.n };
  }
  c.stash.splice(i, 1);
  return s;
}

export const stashCount = (c, id) => c.stash.filter((s) => s.id === id).reduce((a, s) => a + (stacks(s) ? s.n : 1), 0);
export const rebelById = (c, id) => c.rebels.find((r) => r.id === id);
export const ready = (c) => c.rebels.filter((r) => !r.wounded);

/** Level for an XP total. */
export function levelFor(xp) {
  let l = 1;
  while (l < MAX_LEVEL && xp >= LEVEL_XP[l + 1]) l++;
  return l;
}

/** Rank of a perk on a rebel (perks are a list; a ranked perk appears once per rank). */
export const perkRank = (r, perk) => r.perks.filter((p) => p === perk).length;

/** Perk points a rebel has earned (one per level from level 2) and not spent yet. */
export const perkPoints = (r) => r.level - 1 - r.perks.reduce((a, p) => a + (PERKS[p]?.cost ?? 1), 0);

/** Whether a rebel can buy the next rank of a perk now. */
export const canTakePerk = (r, perk) => !!PERKS[perk] && perkRank(r, perk) < PERKS[perk].ranks && perkPoints(r) >= PERKS[perk].cost;

/** Adds XP; returns the number of levels gained. */
export function giveXp(r, xp) {
  const before = r.level;
  r.xp += Math.max(0, Math.round(xp || 0));
  r.level = levelFor(r.xp);
  return r.level - before;
}

export function choosePerk(r, perk) {
  if (!PERKS[perk]) throw new Error(`no perk ${perk}`);
  if (!canTakePerk(r, perk)) return false;
  r.perks.push(perk);
  return true;
}

/** What the raid needs from a rebel: health, recoil scale, pockets, bleed scale. Levels add 5 health each. */
export function rebelStats(r) {
  const has = (p) => r.perks.includes(p);
  return {
    health: 100 + (r.level - 1) * 5 + (has('tough') ? 25 : 0),
    recoil: has('steady') ? 0.67 : 1,
    pockets: POCKETS + (has('mule') ? 2 : 0),
    bleed: has('tough') ? 0.7 : 1,
    slowmo: { rank: perkRank(r, 'slowmo'), scale: SLOWMO.scale, burst: SLOWMO.burst[perkRank(r, 'slowmo')], recharge: SLOWMO.recharge[perkRank(r, 'slowmo')] },
  };
}

/** The rebel went down in a raid: wounded for WOUND_TURNS turns, everything carried stays on the body. Returns the lost kit. */
export function downRebel(r) {
  const lost = [r.kit.primary, r.kit.sidearm, r.kit.armour, ...r.kit.pockets].filter(Boolean);
  r.kit = { primary: null, sidearm: null, armour: null, pockets: [] };
  r.wounded = WOUND_TURNS;
  return lost;
}

/** Moves a stash weapon or item into a rebel's kit slot; the item it replaces goes back to the stash. */
export function equip(c, rebelId, slot, item) {
  const r = rebelById(c, rebelId);
  if (!r) return false;
  if (slot === 'pockets') {
    if (r.kit.pockets.length >= rebelStats(r).pockets) return false;
    const got = stashTake(c, item);
    if (!got) return false;
    r.kit.pockets.push(got);
    return true;
  }
  const got = item ? stashTake(c, item) : null;
  if (item && !got) return false;
  if (r.kit[slot]) stashAdd(c, [r.kit[slot]]);
  r.kit[slot] = got;
  return true;
}

/** Spends supplies to heal a wounded rebel at once. */
export function treat(c, rebelId) {
  const r = rebelById(c, rebelId);
  if (!r?.wounded || stashCount(c, 'supplies') < TREAT_COST) return false;
  stashTake(c, { id: 'supplies', n: TREAT_COST });
  r.wounded = 0;
  return true;
}
