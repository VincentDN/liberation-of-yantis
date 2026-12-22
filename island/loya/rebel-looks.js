// LoYa (W62): which of the baked rebels stands for a fighter, on the map (soldier-parties.js, freedom-props.js) and in the last group shot
// (endscreen.js). The bodies carry the default look they were baked in (tools/dev/island/bake-soldiers.mjs) under that look's name.
import {DEFAULT_SQUAD, NAMES} from 'pp/convoy/roster.js';
import {isWoman} from './people.js';

export const FOUNDERS = Object.keys(DEFAULT_SQUAD); // the Lead rebel first
/** The band's women (W80), who have bodies of their own ("mila-w") unless the game page's switch is off (src/efc/93n-efc-loya-band-women.js). */
export const WOMEN = ['mila', 'ivana', 'lena', 'sara'];
export const womenOn = () => {
  try {
    return localStorage.getItem('loya-women') !== 'off';
  } catch {
    return true; // no storage: as the game page then
  }
};
/** The bodies anybody may be given. */
export const common = bodies => bodies.filter(o => !o.name.endsWith('-w'));
const WEIGHT = {hat: 4, shirt: 4, neck: 2, rig: 2, backpack: 2, pants: 1, bandana: 1};

/** The look the game gives a rebel nobody has edited (efcLoyaLookBase, src/efc/93-efc-loya-cosmetics.js): the baked body's name. */
export function lookBase(id) {
  if (FOUNDERS.includes(id) || /^from-/.test(id)) return id === 'player' ? 'r1' : id;
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return FOUNDERS.slice(1)[(h >>> 0) % 7];
}
/** What the player dressed the rebels in on the game page: {id: look}. */
export function savedLooks() {
  try {
    return JSON.parse(localStorage.getItem('loya-rebel-look') || '{}') || {};
  } catch {
    return {}; // no looks saved: everybody in their own first clothes
  }
}
/** The name of the body nearest to what somebody wears. bodies: [{name, userData: {look}}]; look may be null: the body called `base`.
 * id, name: whose it is, for the women: a founder has a body of her own, in her first clothes; a volunteer gets the one of those four whose
 * clothes are nearest to hers. */
export function bodyFor(all, {base, look = null, id = null, name = NAMES[id] || id}, women = womenOn()) {
  const bodies = common(all),
    own = women && WOMEN.includes(id) && all.find(o => o.name === `${id}-w`);
  if (own) return own.name;
  const hers = women && isWoman(name) ? all.filter(o => o.name.endsWith('-w')) : [];
  if (hers.length) look ||= bodies.find(o => o.name === base)?.userData.look;
  const like = o => Object.keys(WEIGHT).reduce((n, k) => n + (look && o.userData.look?.[k] === look[k] ? WEIGHT[k] : 0), 0);
  const from = hers.length ? hers : bodies;
  return from.reduce((best, o) => (like(o) > like(best) ? o : best), from.find(o => o.name === base) || from[0]).name;
}
