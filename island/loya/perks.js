// LoYa: rebel levels and perks on Partisan's fighters, carried over from the v1 island (campaign-data.js, campaign-rebels.js), since
// Partisan has promotions but no perks. A fighter's `career` is the experience earned in raids (Partisan's own `xp` is spent on
// promotions, so it cannot give a level). One perk point a level from level 2. Slow-mo (T in a raid) is ranked and dearer: 2 points
// a rank, 3 ranks (the raid holds its numbers, docs/loya/ROADMAP.md F2); the passives cost 1 point and have one rank.
// `free`: ranks every rebel has unpaid (slow-mo's first, EFC_SLOWMO_BASE in src/efc/78-efc-slowmo.js; keep them in step).
export const PERKS = {
  slowmo: {name: 'Slow-mo', text: 'Press T in a raid to slow time, and T again to stop. It drains a bar that refills by itself, so use it in bursts. Each rank slows time more, holds a longer bar and refills faster.', cost: 2, ranks: 3, free: 1},
  steady: {name: 'Steady hands', text: 'A third less recoil.', cost: 1, ranks: 1},
  mule: {name: 'Pack mule', text: 'Carries more.', cost: 1, ranks: 1},
  tough: {name: 'Tough', text: 'More health, bleeds slower.', cost: 1, ranks: 1},
};
/** Career experience to reach each level (index = level); level 10 buys every perk and every slow-mo rank, with 2 points over. */
export const LEVEL_XP = [0, 0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700];
export const MAX_LEVEL = 10;

export function levelOf(f) {
  const xp = f?.career || 0;
  let l = 1;
  while (l < MAX_LEVEL && xp >= LEVEL_XP[l + 1]) l++;
  return l;
}
const freeRanks = perk => PERKS[perk]?.free || 0;
/** Bought ranks, one entry each. Entries past the top rank don't count, so their points come back: a save from before 21 Dec 2026 can hold
 *  three slow-mo purchases, when the first one gave nothing. */
const taken = f => {
  const n = {};
  return (Array.isArray(f?.perks) ? f.perks : []).filter(p => !PERKS[p] || (n[p] = (n[p] || 0) + 1) <= PERKS[p].ranks - freeRanks(p));
};
/** Rank of a perk: its free ranks and the bought ones. */
export const perkRank = (f, perk) => freeRanks(perk) + taken(f).filter(p => p === perk).length;
/** Perk points earned (one per level from 2) and not spent. */
export const perkPoints = f => levelOf(f) - 1 - taken(f).reduce((a, p) => a + (PERKS[p]?.cost ?? 1), 0);
export const canTakePerk = (f, perk) => !!PERKS[perk] && perkRank(f, perk) < PERKS[perk].ranks && perkPoints(f) >= PERKS[perk].cost;
export function choosePerk(f, perk) {
  if (!canTakePerk(f, perk)) return false;
  f.perks = [...taken(f), perk];
  return true;
}
/** The perks as the raid reads them in `loya-op`: `{slowmo: 1-3, steady: 0|1, mule: 0|1, tough: 0|1}`. */
export const perkMap = f => Object.fromEntries(Object.keys(PERKS).map(p => [p, perkRank(f, p)]));

/** Raid experience toward the next level, as the band panel shows it: "160 / 250 XP" (or "2700 XP, top level"). */
export const xpLine = f => {
  const l = levelOf(f),
    xp = f?.career || 0;
  return l < MAX_LEVEL ? `${xp} / ${LEVEL_XP[l + 1]} XP` : `${xp} XP, top level`;
};

/** The perks section of Partisan's band panel: per fighter, level, points and a button per perk. */
export function perkSection({el, campaign, names, save, refresh, toast, loadout}) {
  const rows = Object.entries(campaign.band.fighters).map(([id, f]) => {
    const name = names[id] || id,
      pts = perkPoints(f);
    return el(
      'div',
      {class: 'loya-perks-row'},
      el('p', {class: 'loya-perks-who'}, `${name}${f.homeName ? `, of ${f.homeName}` : ''} · level ${levelOf(f)} · ${xpLine(f)} · ${pts} point${pts === 1 ? '' : 's'}`),
      loadout && el('button', {class: 'loya-loadout', 'aria-label': `${name}: Loadout and looks`, title: `Change ${name}'s kit and looks in the hideout`, onclick: () => loadout(id) || toast('The hideout could not open.')}, 'Loadout and looks'),
      el(
        'div',
        {class: 'kit-buttons'},
        Object.entries(PERKS).map(([p, def]) => {
          const rank = perkRank(f, p);
          const label = `${def.name}${def.ranks > 1 ? ` ${rank}/${def.ranks}` : rank ? ' (taken)' : ''} · ${def.cost} pt${def.cost > 1 ? 's' : ''}`;
          return el(
            'button',
            {
              'aria-label': `${name}: ${label}`,
              title: def.text,
              disabled: !canTakePerk(f, p),
              onclick: () => {
                if (!choosePerk(f, p)) return;
                save();
                toast(`${name}: ${def.name}${def.ranks > 1 ? ` rank ${perkRank(f, p)}` : ''}.`);
                refresh();
              },
            },
            label,
          );
        }),
      ),
    );
  });
  return [el('h3', {}, 'Rebels'), el('p', {class: 'note'}, 'Change a rebel\'s kit and looks in the hideout. Raids earn levels; each level from 2 gives a perk point. Everyone starts with slow-mo rank 1; each further rank costs 2 points.'), ...rows];
}
