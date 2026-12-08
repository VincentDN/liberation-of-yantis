// Campaign data for the island: operations, perks (slow-mo ranked and dearer), levels, the starting and recruit rebels.
export { REGIONS, ROADS, region, CAMP, CAPITAL } from './regions.js';

export const SAVE_KEY = 'loya-campaign-v1';
export const SAVE_VERSION = 1;

/** Operation kinds. `control` is how much one extraction takes off the Occupier; `xp` is the island's bonus on top of the raid's. */
export const OPS = {
  ambush: { name: 'Ambush a patrol', control: 25, xp: 50 },
  checkpoint: { name: 'Raid the checkpoint', control: 34, xp: 60 },
  depot: { name: 'Hit the depot', control: 20, xp: 70, supplies: 2 },
  column: { name: 'Ambush the column', control: 0, xp: 80, supplies: 1 },
};

/**
 * Perks; one perk point per level from level 2. The passives cost 1 point and have one rank. Slow-mo (T in a raid) costs
 * 2 points a rank and has 3 ranks; the raid lane holds its numbers (rank 1 0.8x 2 s, rank 2 0.65x 3 s, rank 3 0.5x 4 s).
 */
export const PERKS = {
  steady: { name: 'Steady hands', text: 'A third less recoil.', cost: 1, ranks: 1 },
  mule: { name: 'Pack mule', text: 'Carries more.', cost: 1, ranks: 1 },
  tough: { name: 'Tough', text: 'More health, bleeds slower.', cost: 1, ranks: 1 },
  slowmo: { name: 'Slow-mo', text: 'Press T in a raid for a short slow-motion burst. Each rank slows time more, lasts longer and recharges faster.', cost: 2, ranks: 3 },
};

/** XP to reach each level (index = level); level 10 buys every perk and every slow-mo rank. */
export const LEVEL_XP = [0, 0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700];
export const MAX_LEVEL = 10;
export const WOUND_TURNS = 2;
export const MAX_REBELS = 6;
export const TREAT_COST = 3; // supplies to heal a wounded rebel at once
export const START_SUPPLIES = 2;

const rebel = (id, name) => ({ id, name, level: 1, xp: 0, perks: [], wounded: 0, kills: 0, raids: 0, cosmetics: null });

export const startingRebels = () => [rebel('r1', 'Mira'), rebel('r2', 'Teo'), rebel('r3', 'Ilka'), rebel('r4', 'Bastian')];

const RECRUIT_NAMES = ['Nadia', 'Petar', 'Silvo', 'Dara', 'Luka', 'Vesna'];
export const recruit = (n) => rebel(`r${5 + n}`, RECRUIT_NAMES[n % RECRUIT_NAMES.length]);
