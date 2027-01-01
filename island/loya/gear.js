// LoYa (GREATEST.md W100, W101; Vincent's burndown, 22 Dec 2026): what you give a fighter is what they carry in a raid. Partisan's Weapon Modder
// rules (shared/campaign/builds.js) without its 3D bench: a gun, a part or a vest is chosen from the band's stash for one fighter, stays in
// the stash's count, and is on one fighter only (`free`: the stash less what the others hold). A promotion may still use it up; then the last
// fighter in the band's order who held one goes without. A kind that is standard issue (standard.js) is there for everybody.
//  - Kept on the fighter as Partisan's build: `build: {rifle: gear id or '', parts: {slot: gear id}, hash}`.
//    `build.model` is the exact gun when it is not the one of its kind they took most often (an SKS among the bolt-action rifles).
//  - With no gun chosen here, a rifle swapped in on the grid below counts too; the starting kit's own does not: then they carry the gun of
//    their class (src/efc/98-efc-loya-allies.js, EFC_ALLY_KINDS).
//  - The raid reads raidGear: beside each ally of the operation (allies.js), and in the save as `gear` for a Quick raid (store.js).
//    What the parts do there is in src/efc/98r-efc-loya-ally-gear.js. Pure, no DOM except gearSection.
import {GEAR, TROOPS} from 'pp/band/troops.js';
import {ARMS} from 'pp/shared/inventory/arms.js';
import {KINDS, isStandard, modelOf, modelsOf} from './standard.js';

const GUNS = [...Object.keys(KINDS), 'pkm'];
/** What each slot takes; on the gun, on the fighter. */
export const SLOTS = {
  gun: {label: 'Gun', of: GUNS},
  sight: {label: 'Sight', of: ['reddot', 'scope']},
  muzzle: {label: 'Muzzle', of: ['suppressor']},
  under: {label: 'Under the barrel', of: ['bipod']},
  body: {label: 'Body', of: ['vest', 'plates']},
  head: {label: 'Head', of: ['helmet']},
};
const ON_GUN = ['sight', 'muzzle', 'under'];
/** Parts that do not go on a kind of gun: the scoped and heavy Mosin have their own scope, no Mosin and no PKM takes a suppressor. */
const NOT_ON = {
  scope: ['svd', 'mk14', 'shotgun'],
  reddot: ['svd', 'mk14', 'hunting'],
  suppressor: ['hunting', 'svd', 'mk14', 'pkm', 'shotgun'],
  bipod: ['smg', 'shotgun'],
};
const ROCKET = 'set-rocket';
/** The kind of gun a class carries: the one on its soldier card; a rocket class has the old AK besides its launcher. */
export const classKind = cls => (TROOPS[cls]?.gun === ROCKET ? 'ak74' : GUNS.find(k => GEAR[k].gun === TROOPS[cls]?.gun) || 'ak74');
const wants = (f, slot) => (slot === 'gun' ? f.build?.rifle : f.build?.parts?.[slot]) || null;

/** A rifle put in their hands on the grid (map/kit-screen.js): its kind, or null for the starting kit's own, a pistol or nothing. */
function gridKind(id, f) {
  const w = f.kit?.primary;
  if (!w?.slug || (String(w.uid).startsWith('starter-') && String(w.uid).endsWith(`-${id}-rifle`))) return null;
  return w.slug === ARMS.akm.weapon ? 'ak74' : GUNS.find(k => ARMS[k]?.weapon === w.slug) || null;
}
/** The kind of gun fighter `f` has in hand with `gun` given (or null). */
const inHand = (id, f, gun) => gun || gridKind(id, f) || classKind(f.class);
const fits = (gear, kind) => !NOT_ON[gear]?.includes(kind);

/** What everybody holds from the stash: {fighter id: {slot: gear id}}. Equipment out with a deployment is still the band's. */
export function held(c) {
  const left = {...c.stash},
    out = {};
  for (const [g, n] of Object.entries(c.deployment?.kit || {})) left[g] = (left[g] || 0) + n;
  for (const [id, f] of Object.entries(c.band.fighters)) {
    const got = (out[id] = {});
    for (const slot of Object.keys(SLOTS)) {
      const g = wants(f, slot);
      if (!g || !SLOTS[slot].of.includes(g) || (ON_GUN.includes(slot) && !fits(g, inHand(id, f, got.gun)))) continue;
      if (!isStandard(c, g)) {
        if (!(left[g] > 0)) continue;
        left[g]--;
      }
      got[slot] = g;
    }
  }
  return out;
}
/** How many of `gear` fighter `id` can have: the stash's, less what the others hold. */
export function free(c, gear, id) {
  if (isStandard(c, gear)) return Infinity;
  const others = Object.entries(held(c)).filter(([k, h]) => k !== id && Object.values(h).includes(gear)).length;
  return (c.stash[gear] || 0) - others;
}
/** The gun of kind `gun` that fighter `id` holds: the one chosen for them while the band has it, else the one taken most often. */
const heldModel = (c, id, gun) => modelsOf(c, gun).find(([m]) => m === c.band.fighters[id].build?.model)?.[0] || modelOf(c, gun)[0];
/** The models of a kind that `id` can be given: not those whose every gun is in somebody else's hands. */
function modelsFor(c, id, kind) {
  const all = held(c),
    others = Object.keys(all).filter(k => k !== id && all[k].gun === kind).map(k => heldModel(c, k, kind)),
    list = modelsOf(c, kind),
    can = list.filter(([m, , n]) => isStandard(c, kind) || others.filter(o => o === m).length < n);
  return can.length ? can : list.slice(0, 1);
}
/** Give fighter `id` a piece of gear, or null to take back what is in the slot. `model`: which gun of the kind. Returns true when it was done. */
export function give(c, id, slot, gear, model = null) {
  const f = c.band.fighters[id];
  if (!f || !SLOTS[slot]) return false;
  if (gear && (!SLOTS[slot].of.includes(gear) || free(c, gear, id) < 1)) return false;
  if (gear && ON_GUN.includes(slot) && !fits(gear, inHand(id, f, held(c)[id].gun))) return false;
  const b = {rifle: f.build?.rifle || '', parts: {...f.build?.parts}, hash: ''};
  const keep = slot === 'gun' ? model : f.build?.model;
  if (keep && KINDS[b.rifle || gear] && keep !== modelOf(c, slot === 'gun' ? gear : b.rifle)[0]) b.model = keep;
  if (slot === 'gun') b.rifle = gear || '';
  else if (gear) b.parts[slot] = gear;
  else delete b.parts[slot];
  if (b.rifle || Object.keys(b.parts).length) f.build = b;
  else delete f.build;
  // what no longer fits the new gun, or was used up by a promotion, goes back
  if (f.build) {
    const now = held(c)[id];
    for (const s of Object.keys(b.parts)) if (!now[s]) delete b.parts[s];
  }
  return true;
}
/** What the raid gets for a fighter: {gun: kind, model: item id, parts: [gear id], wear: [gear id]}, each only when there is one. */
export function raidGear(c, id, all = held(c)) {
  const f = c.band.fighters[id],
    h = all[id];
  if (!f || !h) return {};
  const grid = h.gun ? null : gridKind(id, f),
    gun = h.gun || grid,
    parts = ON_GUN.map(s => h[s]).filter(Boolean),
    wear = [h.body || (f.kit?.armor && 'vest'), h.head || (f.kit?.headwear && 'helmet')].filter(Boolean);
  return {
    ...(gun ? {gun} : {}),
    ...(gun && KINDS[gun] ? {model: grid ? KINDS[grid].model[0] : heldModel(c, id, gun)} : {}),
    ...(parts.length ? {parts} : {}),
    ...(wear.length ? {wear} : {}),
  };
}
/** For the save: everybody who has something. */
export function gearForSave(c) {
  const all = held(c);
  return Object.fromEntries(Object.keys(c.band.fighters).map(id => [id, raidGear(c, id, all)]).filter(([, g]) => Object.keys(g).length));
}
/**
 * A fighter died (fallen.js): what they held is lost, out of the stash. Their gun and what is on it comes home when it was carried out. The
 * one you played had the hideout's loadout, so nothing of this was with them. Returns true when they had been given a gun.
 */
export function loseGear(c, id, {gunHome, played}) {
  const h = held(c)[id] || {};
  if (!played)
    for (const [slot, g] of Object.entries(h)) {
      if (isStandard(c, g) || (gunHome && (slot === 'gun' || ON_GUN.includes(slot))) || !(c.stash[g] > 0)) continue;
      if (!--c.stash[g]) delete c.stash[g];
    }
  return !!h.gun;
}

/** In words, for the loadout screen: what this fighter has when they fight beside you. */
export function besideWords(c, id) {
  const f = c.band.fighters[id],
    g = raidGear(c, id),
    own = GEAR[classKind(f.class)].label;
  const gun = g.model ? [...Object.values(KINDS).map(k => k.model), ...Object.entries(c.arms.models).map(([k, m]) => [k, m.name])].findLast(([k]) => k === g.model)?.[1] : g.gun && GEAR[g.gun].label;
  return [gun || own, ...[...(g.parts || []), ...(g.wear || [])].map(k => GEAR[k].label.toLowerCase())].join(', ');
}
const nameOf = (c, g) => (KINDS[g] ? modelOf(c, g)[1] : GEAR[g].label);
/** The kit screen's part: a row of choices for each slot, only what the band has. */
export function gearSection({c, id, name, onChange}) {
  const el = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) k === 'onclick' ? (e.onclick = v) : e.setAttribute(k, v);
    e.append(...kids);
    return e;
  };
  const box = el('section', {id: 'raid-gear', 'aria-label': `What ${name} carries in a raid`});
  const draw = () => {
    const f = c.band.fighters[id],
      h = held(c)[id],
      kind = inHand(id, f, h.gun),
      own = gridKind(id, f) || classKind(f.class);
    let offered = 0;
    const rows = Object.entries(SLOTS).map(([slot, S]) => {
      const can = S.of.filter(g => h[slot] === g || (free(c, g, id) > 0 && (!ON_GUN.includes(slot) || fits(g, kind))));
      offered += can.length;
      const model = slot === 'gun' && KINDS[h.gun] ? heldModel(c, id, h.gun) : null;
      const pick = (g, text, m = null) =>
        el(
          'button',
          {
            type: 'button',
            'data-gear': `${slot}:${g || ''}${m ? ':' + m : ''}`,
            'aria-pressed': String((h[slot] || null) === g && (slot !== 'gun' || !KINDS[g] || (m || modelOf(c, g)[0]) === model)),
            ...(text === 'None' ? {'aria-label': `${S.label}: None`} : {}),
            onclick: () => {
              if (!give(c, id, slot, g, m)) return;
              draw();
              box.querySelector(`[data-gear="${slot}:${g || ''}${m ? ':' + m : ''}"]`)?.focus();
              onChange(g ? `${name} takes the ${text}.` : slot === 'gun' ? `${name} goes back to the ${GEAR[own].label}.` : 'Back in the stash.');
            },
          },
          text,
        );
      return can.length || slot === 'gun'
        ? el('div', {class: 'gear-row', role: 'group', 'aria-label': S.label}, el('span', {class: 'slot-name'}, S.label), pick(null, slot === 'gun' ? `Own gun: ${GEAR[own].label}` : 'None'), ...can.flatMap(g => (slot === 'gun' && KINDS[g] ? modelsFor(c, id, g).map(([m, text]) => pick(g, text, m === modelOf(c, g)[0] ? null : m)) : [pick(g, nameOf(c, g))])))
        : '';
    });
    box.replaceChildren(
      el('h3', {}, 'In a raid'),
      el('p', {}, `What ${name} carries when they fight beside you. The fighter you play takes the loadout from the hideout.${offered ? '' : ' Guns, vests, helmets, sights, suppressors and bipods you bring home are offered here.'}`),
      ...rows,
    );
  };
  draw();
  return box;
}
