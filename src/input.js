// Keyboard and mouse state for first-person play: held keys, presses this frame, mouse look deltas and pointer lock.
const held = new Set();
const pressed = new Set();
let dx = 0, dy = 0, fire = false, aim = false, locked = false;

export const input = {
  down: (code) => held.has(code),
  /** True once per key press, until the frame ends. */
  hit: (code) => pressed.has(code),
  get fire() { return fire; },
  get aim() { return aim; },
  get locked() { return locked; },
  /** Returns and clears the mouse movement since the last call. */
  look() { const d = [dx, dy]; dx = dy = 0; return d; },
  endFrame() { pressed.clear(); },
  lock(el) { try { el.requestPointerLock?.()?.catch?.(() => {}); } catch { /* needs a user gesture */ } },
  unlock() { document.exitPointerLock?.(); },
};

addEventListener('keydown', (e) => { if (!e.repeat) pressed.add(e.code); held.add(e.code); });
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => { held.clear(); fire = aim = false; });
addEventListener('mousemove', (e) => { if (locked) { dx += e.movementX; dy += e.movementY; } });
addEventListener('mousedown', (e) => { if (!locked) return; if (e.button === 0) fire = true; if (e.button === 2) aim = true; });
addEventListener('mouseup', (e) => { if (e.button === 0) fire = false; if (e.button === 2) aim = false; });
addEventListener('contextmenu', (e) => locked && e.preventDefault());
document.addEventListener('pointerlockchange', () => { locked = !!document.pointerLockElement; if (!locked) fire = aim = false; });

/** Test hook: drive the input without a real mouse. */
export function simulate({ keys = [], hold = [], release = [], fireOn, aimOn, look } = {}) {
  for (const k of keys) pressed.add(k);
  for (const k of hold) held.add(k);
  for (const k of release) held.delete(k);
  if (fireOn !== undefined) fire = fireOn;
  if (aimOn !== undefined) aim = aimOn;
  if (look) { dx += look[0]; dy += look[1]; }
}
