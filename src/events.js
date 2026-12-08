// The game's event bus: modules talk through named events instead of calling each other (audio, HUD and lanes listen here).
const subs = new Map();

export function on(name, fn) {
  if (!subs.has(name)) subs.set(name, new Set());
  subs.get(name).add(fn);
  return () => subs.get(name).delete(fn);
}

export function emit(name, data = {}) {
  for (const fn of subs.get(name) || []) {
    try { fn(data); } catch (e) { console.error(`[events] ${name}:`, e); }
  }
}
