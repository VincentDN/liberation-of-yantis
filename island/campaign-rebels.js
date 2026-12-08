// Rebels: XP and levels, perks with ranks, wounds, supplies that treat them, and the perk map the raid reads.
import { LEVEL_XP, MAX_LEVEL, PERKS, WOUND_TURNS, TREAT_COST } from './campaign-data.js';

export const rebelById = (c, id) => c.rebels.find((r) => r.id === id);
export const ready = (c) => c.rebels.filter((r) => !r.wounded);

export function levelFor(xp) {
  let l = 1;
  while (l < MAX_LEVEL && xp >= LEVEL_XP[l + 1]) l++;
  return l;
}

/** Adds XP; returns the number of levels gained. */
export function giveXp(r, xp) {
  const before = r.level;
  r.xp += Math.max(0, Math.round(xp || 0));
  r.level = levelFor(r.xp);
  return r.level - before;
}

/** Rank of a perk (a ranked perk appears once per rank in `perks`). */
export const perkRank = (r, perk) => r.perks.filter((p) => p === perk).length;
/** Perk points earned (one per level from 2) and not spent. */
export const perkPoints = (r) => r.level - 1 - r.perks.reduce((a, p) => a + (PERKS[p]?.cost ?? 1), 0);
export const canTakePerk = (r, perk) => !!PERKS[perk] && perkRank(r, perk) < PERKS[perk].ranks && perkPoints(r) >= PERKS[perk].cost;

export function choosePerk(r, perk) {
  if (!canTakePerk(r, perk)) return false;
  r.perks.push(perk);
  return true;
}

/** The perks as the raid reads them in `loya-op`: `{ slowmo: 0-3, steady: 0|1, mule: 0|1, tough: 0|1 }`. */
export const perkMap = (r) => Object.fromEntries(Object.keys(PERKS).map((p) => [p, perkRank(r, p)]));

/** Went down in a raid: wounded for WOUND_TURNS turns (the kit stays on the body, in Claudov's raid). */
export function downRebel(r) {
  r.wounded = WOUND_TURNS;
}

/** Spends supplies to heal a wounded rebel at once. */
export function treat(c, rebelId) {
  const r = rebelById(c, rebelId);
  if (!r?.wounded || c.supplies < TREAT_COST) return false;
  c.supplies -= TREAT_COST;
  r.wounded = 0;
  return true;
}
