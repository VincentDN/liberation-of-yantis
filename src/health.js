// The rebel's body: health, bleeding from hits, and a hold-to-apply bandage that stops one bleed.
export function makeBody(max = 100) {
  return { hp: max, max, bleeds: 0, bandaging: 0, bandages: 3, dead: false };
}

/** A hit takes damage; hits over 20 damage open a bleed (at most 3). */
export function hit(b, damage) {
  if (b.dead) return b;
  b.hp = Math.max(0, b.hp - damage);
  if (damage > 20) b.bleeds = Math.min(3, b.bleeds + 1);
  b.bandaging = 0;
  if (b.hp === 0) b.dead = true;
  return b;
}

export const BANDAGE_TIME = 2.5;

/** Bleeds cost 1.5 hp/s each; holding the bandage key for BANDAGE_TIME closes one bleed and uses one bandage. */
export function tickBody(b, dt, holdingBandage) {
  if (b.dead) return b;
  if (b.bleeds) b.hp = Math.max(0, b.hp - b.bleeds * 1.5 * dt);
  if (holdingBandage && b.bleeds && b.bandages) {
    b.bandaging += dt;
    if (b.bandaging >= BANDAGE_TIME) { b.bleeds -= 1; b.bandages -= 1; b.bandaging = 0; }
  } else b.bandaging = 0;
  if (b.hp === 0) b.dead = true;
  return b;
}
