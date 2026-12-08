// Militia cosmetics (P0-1): the catalogue in data/cosmetics.json, a rebel's looks, cycling a slot, and the first-person sleeve colour.
let catalogue = null;

/** Loads data/cosmetics.json once (in the browser); tests pass the parsed JSON to useCatalogue instead. */
export async function loadCatalogue() {
  if (!catalogue) catalogue = await (await fetch('data/cosmetics.json')).json();
  return catalogue;
}

export function useCatalogue(data) { catalogue = data; return data; }
export const getCatalogue = () => catalogue;

/** The item record for a slot and id, or the slot's first item when the id is unknown. */
export function item(slot, id, cat = catalogue) {
  const list = cat[slot];
  if (typeof id === 'number') return list.filter((i) => i.id !== 'none')[id] || list[0]; // campaign starting looks are indices
  if (id === null && list[0].id === 'none') return list[0];
  return list.find((i) => i.id === id) || list[0];
}

/** A complete, valid looks object for a rebel: their saved looks, filled from the per-rebel default, then the first item of each slot. */
export function looksFor(rebel, cat = catalogue) {
  const base = cat.defaults[rebel?.id] || {};
  const out = {};
  for (const slot of cat.slots) {
    const v = rebel?.looks?.[slot];
    out[slot] = item(slot, v === undefined ? base[slot] : v, cat).id;
  }
  return out;
}

/** Returns new looks with one slot moved by step (wraps both ways). */
export function cycle(looks, slot, step = 1, cat = catalogue) {
  const list = cat[slot], i = list.findIndex((x) => x.id === looks[slot]);
  return { ...looks, [slot]: list[(Math.max(0, i) + step + list.length * 4) % list.length].id };
}

/** Sets one slot to an id (ignores ids the catalogue does not have). */
export function setSlot(looks, slot, id, cat = catalogue) {
  return cat[slot].some((x) => x.id === id) ? { ...looks, [slot]: id } : looks;
}

/** sRGB hex of the shirt, for the first-person sleeves (contract: sleeveColour(looks)). */
export function sleeveColour(looks, cat = catalogue) {
  return item('shirt', looks?.shirt, cat).colour;
}

/** Short readable line for the operator screen, e.g. "Red face bandana · Faded olive work shirt · Black jeans". */
export function describe(looks, cat = catalogue) {
  return cat.slots.map((s) => item(s, looks[s], cat)).filter((i) => i.id !== 'none').map((i) => i.name).join(' · ');
}
