// A gun's moment-to-moment state without rendering: trigger, fire mode, cadence, magazine, chamber and reload timing.
import { GUNS } from './weapons-data.js';

export function makeGun(id, reserve = 90) {
  const def = GUNS[id];
  if (!def) throw new Error(`unknown gun ${id}`);
  return { id, def, mode: def.modes[def.modes.length - 1], mag: def.mag, reserve, cooldown: 0, reloading: 0, held: false, fired: 0, shots: 0 };
}

/** Advance by dt seconds with the trigger held or not; returns how many rounds left the barrel this step. */
export function tick(g, dt, trigger) {
  g.cooldown = Math.max(0, g.cooldown - dt);
  if (g.reloading > 0) {
    g.reloading -= dt;
    if (g.reloading <= 0) finishReload(g);
    g.held = trigger;
    return 0;
  }
  let shots = 0;
  const pressed = trigger && !g.held;
  if (trigger && g.cooldown === 0 && g.mag > 0 && (g.mode === 'auto' || pressed)) {
    g.mag -= 1;
    g.cooldown = 60 / g.def.rpm;
    g.shots += 1;
    shots = 1;
  }
  g.held = trigger;
  return shots;
}

/** Swap in a modded definition (workbench); a smaller magazine sends the extra rounds back to the reserve. */
export function setDef(g, def) {
  g.def = def;
  const cap = def.mag + 1;
  if (g.mag > cap) { g.reserve += g.mag - cap; g.mag = cap; }
  if (!def.modes.includes(g.mode)) g.mode = def.modes[def.modes.length - 1];
}

export function startReload(g) {
  if (g.reloading > 0 || g.reserve === 0 || g.mag >= g.def.mag + 1) return false;
  g.reloading = g.mag === 0 ? g.def.reloadEmpty : g.def.reload;
  return true;
}

/** A tactical reload keeps one round in the chamber (mag + 1); an empty one does not. */
function finishReload(g) {
  const chambered = g.mag > 0 ? 1 : 0;
  const want = g.def.mag + chambered - g.mag;
  const take = Math.min(want, g.reserve);
  g.mag += take;
  g.reserve -= take;
  g.reloading = 0;
}

export function cycleMode(g) {
  const m = g.def.modes;
  g.mode = m[(m.indexOf(g.mode) + 1) % m.length];
  return g.mode;
}
