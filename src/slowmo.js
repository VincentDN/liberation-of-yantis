// Slow-mo as a levelled perk (Vincent, 8 Dec): press T for a short burst of slowed time, then a cooldown. Level 0 = no perk.
export const SLOWMO_LEVELS = [
  null,
  { scale: 0.8, burst: 2.0, cooldown: 35 }, // level 1: short 20 % bursts
  { scale: 0.65, burst: 3.0, cooldown: 28 },
  { scale: 0.5, burst: 4.0, cooldown: 22 },
];

export function makeSlowmo(level = 0) {
  const lv = Math.max(0, Math.min(SLOWMO_LEVELS.length - 1, level | 0));
  return { level: lv, def: SLOWMO_LEVELS[lv], left: 0, cooldown: 0, scale: 1 };
}

/** Starts a burst if the perk is owned and off cooldown; returns true when it started. */
export function triggerSlowmo(s) {
  if (!s.def || s.left > 0 || s.cooldown > 0) return false;
  s.left = s.def.burst;
  return true;
}

/** Advance by real (unscaled) seconds; eases in and out over 0.25 s. Returns the time scale for this frame. */
export function tickSlowmo(s, realDt) {
  if (s.left > 0) {
    s.left = Math.max(0, s.left - realDt);
    if (s.left === 0) s.cooldown = s.def.cooldown;
  } else s.cooldown = Math.max(0, s.cooldown - realDt);
  const target = s.left > 0 ? s.def.scale : 1;
  s.scale += (target - s.scale) * Math.min(1, realDt / 0.25);
  if (Math.abs(s.scale - target) < 0.002) s.scale = target;
  return s.scale;
}
