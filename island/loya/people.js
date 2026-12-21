// LoYa: every fighter has a name and a home (docs/loya/YANTIS.md hook 3). The save keeps `home` (a settlement id), `homeName` (its true
// name, refreshed on every load, for the game page) and `joined` (the campaign day; the founders joined before day 1). Pure data, no DOM.
import {NAMES} from 'pp/convoy/roster.js';
import {byId, trueName} from 'pp/map/island.js';

export const SEASON = 90; // days, as the raid summary counts them (EFC_LVL_SEASON, src/efc/91b-efc-loya-levelup.js)

/** The band the campaign starts with: home and seasons already spent with it. The lead rebel is the player: no home is given for them. */
const FOUNDERS = {
  player: {home: null, seasons: 4},
  mila: {home: 'vrisi', seasons: 3},
  dragan: {home: 'myrtia', seasons: 3},
  ivana: {home: 'lithia', seasons: 2},
  petar: {home: 'kastro', seasons: 2},
  lena: {home: 'agia-marina', seasons: 1},
  niko: {home: 'lithia', seasons: 3},
  sara: {home: 'korfos', seasons: 1},
};
/** Names for the volunteers who join. More of them than the band can hold (ROSTER_LIMIT, shared/campaign/village.js). */
export const NEWCOMERS = [
  'Ana', 'Marko', 'Vesna', 'Luka', 'Zhana', 'Goran', 'Nadia', 'Yanko', 'Milena', 'Davit', 'Tamar', 'Stefan',
  'Elira', 'Zhivko', 'Irina', 'Toma', 'Lyuba', 'Vasil', 'Sofi', 'Ilya', 'Daria', 'Borko', 'Nino', 'Stanko',
];

/** A name nobody in the band has: the same order for the same campaign seed. It is also the fighter's id. */
export function newcomerName(c) {
  const F = c.band.fighters,
    taken = new Set(Object.entries(F).map(([id, f]) => f.name || NAMES[id] || id)),
    start = (c.seed >>> 0) % NEWCOMERS.length;
  for (let i = 0; i < NEWCOMERS.length; i++) {
    const name = NEWCOMERS[(start + i) % NEWCOMERS.length];
    if (!F[name] && !taken.has(name)) return name;
  }
  throw new Error('No volunteers remain this week.');
}

/** Whole days this fighter has been with the band. */
export const daysIn = (c, f) => (Number.isFinite(f?.joined) ? Math.max(0, c.world.clock.day - f.joined) : null);

/**
 * Fill in what a fighter's record lacks. Volunteers of older saves ("Vrisi volunteer 3") keep that as their id, since deployments,
 * looks and the log use it, but get a name of their own; the name is put in NAMES, which every screen reads. Returns the campaign.
 */
export function rememberPeople(c) {
  for (const [id, f] of Object.entries(c.band.fighters)) {
    const founder = FOUNDERS[id],
      joinedLog = c.log?.find(e => e.kind === 'recruit' && e.fighter === id),
      numbered = /^(.+) volunteer \d+$/.exec(id);
    if (numbered && !f.name) f.name = newcomerName(c);
    if (f.name) NAMES[id] = f.name;
    if (!byId(f.home)) f.home = founder ? founder.home : joinedLog?.settlement || numbered?.[1].toLowerCase() || null; // those villages' ids are their old names
    if (!Number.isFinite(f.joined)) f.joined = founder ? 1 - founder.seasons * SEASON : joinedLog?.day || 1;
    f.homeName = f.home && byId(f.home) ? trueName(f.home) : null;
  }
  return c;
}
