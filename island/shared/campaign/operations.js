// Campaign recovery and the first liberation operation: resupply at friendly settlements and a persistent goal.
import {mealBonus} from './territory.js';
import {ownerOf, passTime, heal} from './contacts.js';
import {logEvent} from './state.js';
import {armBand, refillRounds} from './starter-kit.js';

export function safeHaven(c, settlements, at = c.world.party) {
  return at && settlements.find(s => ownerOf(c, s) !== 'invader' && Math.hypot(s.x - at.x, s.z - at.z) < 32);
}
/** Rest `hours` at a safe haven; `pass(hours)` lets the time go by (the map runs the world through it, WP-W5). */
export function rest(c, settlements, hours = 24, pass = h => passTime(c, h)) {
  const haven = safeHaven(c, settlements);
  if (!haven) throw new Error('Reach a free or independent place to rest.');
  if (c.deployment) throw new Error('Finish the raid you are on first.');
  if (![12, 24, 48].includes(hours)) throw new Error('Rest for 12, 24 or 48 hours.');
  const recovered = pass(hours);
  const healed = [...new Set([...recovered, ...heal(c, mealBonus(c, haven, hours))])];
  armBand(c);
  refillRounds(c); // LoYa
  c.world.heat = Math.max(0, c.world.heat - hours / 4);
  logEvent(c, {kind: 'rest', settlement: haven.id, hours, fighters: healed});
  return healed;
}
/** Completion is derived from durable territory and records, never from the bounded event log. */
export function operation(c) {
  const victories = Object.values(c.record).reduce((n, r) => n + r.won, 0);
  const settlements = Object.entries(c.world.settlements)
    .filter(([, s]) => s.owner === 'resistance')
    .map(([id]) => id);
  const convoy = (c.record.convoy?.won || 0) + (c.record['forest-road']?.won || 0) > 0;
  const fort = settlements.includes('fort-orion');
  return {
    victories,
    convoy,
    fort,
    complete: convoy && fort && victories >= 3,
    text: `Operation Foothold: ${convoy ? '✓' : '○'} intercept a convoy · ${Math.min(victories, 3)}/3 victories · ${fort ? '✓' : '○'} free Fort Orion`,
  };
}
