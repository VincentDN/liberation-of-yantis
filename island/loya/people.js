// LoYa: every fighter has a name and a home (docs/loya/YANTIS.md hook 3). The save keeps `home` (a settlement id), `homeName` (its true
// name, refreshed on every load, for the game page) and `joined` (the campaign day; the founders joined before day 1). Pure data, no DOM.
import {NAMES} from 'pp/convoy/roster.js';
import {byId, trueName} from 'pp/map/island.js';

export const SEASON = 30; // days, as the calendar on the map counts them (map/campaign-ui.js) and the raid summary (EFC_LVL_SEASON, src/efc/91b-efc-loya-levelup.js)
const OLD_SEASON = 90; // what a season was until 22 Dec 2026: a founder of an older save joined that many days ago per season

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
/** Names for the volunteers who join, women and men in turn. More of them than the band can hold (ROSTER_LIMIT, shared/campaign/village.js). */
export const NEWCOMERS = [
  'Ana', 'Marko', 'Vesna', 'Luka', 'Zhana', 'Goran', 'Nadia', 'Yanko', 'Milena', 'Davit', 'Tamar', 'Stefan',
  'Elira', 'Zhivko', 'Irina', 'Toma', 'Lyuba', 'Vasil', 'Sofi', 'Ilya', 'Daria', 'Borko', 'Nino', 'Stanko',
];

/** The women among them, who look it in raids and on the map (EFC_BAND_NEW in src/efc/93n-efc-loya-band-women.js has the same names). */
export const NEWCOMER_WOMEN = NEWCOMERS.filter((_, i) => i % 2 === 0);
/** Whether somebody of this name is one of them; "Ana 2" is. */
export const isWoman = name => NEWCOMER_WOMEN.includes(String(name).replace(/ \d+$/, ''));

/** Names in use: the band's, and those of the dead (their names stay theirs, island/loya/fallen.js). */
const living = c => new Set(Object.entries(c.band.fighters).map(([id, f]) => f.name || NAMES[id] || id));
/** A newcomer's name from place `start` in the list on, that nobody has or had, `also` included. Once every name has been used, one of the dead's is given again. */
export function freeName(c, start, also = new Set()) {
  const now = living(c),
    dead = new Set((c.band.fallen || []).map(f => f.name)),
    order = NEWCOMERS.map((_, i) => NEWCOMERS[(start + i) % NEWCOMERS.length]).filter(n => !now.has(n) && !also.has(n));
  return order.find(n => !dead.has(n)) || order[0] || null;
}
/** A name for somebody new, the same for the same campaign. */
export function newcomerName(c) {
  const name = freeName(c, (c.seed >>> 0) % NEWCOMERS.length);
  if (!name) throw new Error('No volunteers remain this week.');
  return name;
}
/** The id a new fighter of that name goes by: the name, or "Ana 2" after an earlier Ana. */
export function newcomerId(c, name) {
  const used = id => c.band.fighters[id] || (c.band.fallen || []).some(f => f.id === id);
  let id = name;
  for (let n = 2; used(id); n++) id = `${name} ${n}`;
  return id;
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
    if (!Number.isFinite(f.joined) || (founder && f.joined === 1 - founder.seasons * OLD_SEASON)) f.joined = founder ? 1 - founder.seasons * SEASON : joinedLog?.day || 1;
    f.homeName = f.home && byId(f.home) ? trueName(f.home) : null;
  }
  // the dead keep their names on every screen that still speaks of them, and the hideout's beam reads their homes (island/loya/fallen.js)
  for (const f of c.band.fallen || []) {
    NAMES[f.id] ??= f.name;
    f.homeName = f.home && byId(f.home) ? trueName(f.home) : null;
  }
  return c;
}
