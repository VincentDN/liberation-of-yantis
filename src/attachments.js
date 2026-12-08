// AK-47 modding rules (pure, no three.js): part lookup, valid builds, fitting parts from the stash, gun stats and part loot.
import { ATTACHMENTS, SLOTS, DEFAULT_MODS } from './attachments-data.js';

export { ATTACHMENTS, SLOTS, DEFAULT_MODS };

const BY_ID = new Map(ATTACHMENTS.map((a) => [a.id, a]));

/** The part with this id, or undefined. */
export const part = (id) => BY_ID.get(id);

/** Every part for a slot, base parts first. */
export const partsFor = (slot) => ATTACHMENTS.filter((a) => a.slot === slot);

/** A fresh AK-47 weapon instance (campaign contract: `{ id: 'ak47', mods }`). */
export const newAk47 = () => ({ id: 'ak47', mods: { ...DEFAULT_MODS } });

/** Fill missing slots with the defaults and drop parts that do not fit (unknown id, wrong slot, unmet `needs`). */
export function normaliseMods(mods = {}) {
  const out = { ...DEFAULT_MODS };
  for (const { id } of SLOTS) {
    const p = part(mods[id]);
    if (p && p.slot === id) out[id] = p.id;
  }
  for (const { id } of SLOTS) if (!meetsNeeds(part(out[id]), out)) out[id] = DEFAULT_MODS[id];
  return out;
}

/** True if every mod the part `needs` is fitted in `mods`. */
export function meetsNeeds(p, mods) {
  return !p?.needs || Object.entries(p.needs).every(([slot, id]) => mods[slot] === id);
}

/** How many of a part the rebels can fit: base parts are unlimited, loot parts come from the stash counts map. */
export const available = (stash, id) => (part(id)?.base ? Infinity : Math.max(0, stash?.[id] || 0));

/**
 * Fit `partId` on the weapon. The part leaves the stash; whatever it replaces (and anything that no longer fits, such as a foregrip
 * when the railed handguard comes off) goes back. Returns new `{ weapon, stash }`, or throws if the part is not in the stash or
 * cannot be fitted. Inputs are not mutated.
 */
export function fitPart(weapon, stash, partId) {
  const p = part(partId);
  if (!p) throw new Error(`unknown part ${partId}`);
  const mods = normaliseMods(weapon.mods);
  if (mods[p.slot] === p.id) return { weapon: { ...weapon, mods }, stash: { ...stash } };
  if (available(stash, p.id) < 1) throw new Error(`${p.name} is not in the stash`);
  if (!meetsNeeds(p, mods)) throw new Error(`${p.name} needs ${Object.values(p.needs).map((n) => part(n).name).join(', ')}`);
  const next = { ...stash };
  const give = (id) => { if (!part(id).base) next[id] = (next[id] || 0) + 1; };
  const take = (id) => { if (!part(id).base) { next[id] -= 1; if (!next[id]) delete next[id]; } };
  take(p.id);
  give(mods[p.slot]);
  const fitted = { ...mods, [p.slot]: p.id };
  for (const { id } of SLOTS) {
    if (!meetsNeeds(part(fitted[id]), fitted)) { give(fitted[id]); fitted[id] = DEFAULT_MODS[id]; }
  }
  return { weapon: { ...weapon, mods: fitted }, stash: next };
}

/** Strip a slot back to its default part; the removed part goes back to the stash. */
export const removePart = (weapon, stash, slot) => fitPart(weapon, stash, DEFAULT_MODS[slot]);

/** Every loot part a weapon carries, e.g. to drop them in the stash when the gun is lost or scrapped. */
export const lootParts = (weapon) => Object.values(normaliseMods(weapon?.mods)).filter((id) => !part(id).base);

/**
 * The gun definition with the mods applied (weapons-data.js shape). Multipliers stack; set values (mag, adsFov) take the last part.
 * Adds `mods`, `suppressed`, `flash` (muzzle flash scale), `sightY` (aim line in model units) and `muzzleX` (muzzle tip x).
 */
export function gunStats(def, mods) {
  const m = normaliseMods(mods);
  const d = structuredClone(def);
  d.recoil = { ...def.recoil };
  d.mods = m;
  d.suppressed = false;
  d.flash = 1;
  for (const { id } of SLOTS) {
    const p = part(m[id]);
    const s = p.stats;
    if (s.recoil) { d.recoil.pitch *= s.recoil; d.recoil.yaw *= s.recoil; d.kick *= s.recoil; }
    if (s.yaw) d.recoil.yaw *= s.yaw;
    if (s.spread) d.spread *= s.spread;
    if (s.hipSpread) d.hipSpread *= s.hipSpread;
    if (s.ads) d.ads *= s.ads;
    if (s.range) d.range *= s.range;
    if (s.reload) { d.reload *= s.reload; d.reloadEmpty *= s.reload; }
    if (s.mag) d.mag = s.mag;
    if (s.adsFov) d.adsFov = s.adsFov;
    if (s.suppressed) d.suppressed = true;
    if (s.flash) d.flash *= s.flash;
    if (p.sightY) d.sightY = p.sightY;
    if (p.tip) d.muzzleX = p.tip;
  }
  return d;
}

/** Ratings 0..100 for the panel bars (higher is better), from a gunStats() result. */
export function ratings(d) {
  const clamp = (v) => Math.round(Math.max(0, Math.min(100, v)));
  return {
    recoil: clamp(100 - (d.recoil.pitch / 0.04) * 100),
    accuracy: clamp(100 - (d.spread / 0.005) * 100),
    hip: clamp(100 - (d.hipSpread / 0.03) * 100),
    handling: clamp(100 - (d.ads / 0.4) * 100),
    capacity: clamp((d.mag / 75) * 100),
    stealth: clamp(d.suppressed ? 90 : 100 - d.flash * 50),
  };
}

/**
 * Roll `count` loot parts (ids, may repeat) weighted by rarity. `rng` returns [0, 1) like Math.random; pass a seeded one in raids.
 * The raid lane drops these in crates and on Occupier bodies; the campaign adds them to the stash with stashAdd.
 */
export function rollPartLoot(rng = Math.random, count = 1) {
  const pool = ATTACHMENTS.filter((a) => !a.base);
  const total = pool.reduce((s, a) => s + a.weight, 0);
  const out = [];
  for (let i = 0; i < count; i++) {
    let r = rng() * total;
    out.push((pool.find((a) => (r -= a.weight) < 0) || pool[pool.length - 1]).id);
  }
  return out;
}

/** A stash with `n` of every loot part: the range table and dev checks use it. */
export const allPartsStash = (n = 1) => Object.fromEntries(ATTACHMENTS.filter((a) => !a.base).map((a) => [a.id, n]));
