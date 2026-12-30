// LoYa: every fighter has a name and a home (docs/loya/YANTIS.md hook 3). The save keeps `home` (a settlement id), `homeName` (its true
// name, refreshed on every load, for the game page) and `joined` (the campaign day; the founders joined before day 1). Pure data, no DOM.
import {NAMES} from 'pp/convoy/roster.js';
import {SETTLEMENTS, byId, trueName} from 'pp/map/island.js';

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
/** Names for the volunteers, women and men in turn: enough for everybody who joins, comes to a large battle or dies in one long campaign
 * (test-people-names.mjs plays them). Add new ones at the end, in pairs: a place in this list is part of a volunteer's id (large.js). */
export const NEWCOMERS = [
  'Ana', 'Marko', 'Vesna', 'Luka', 'Zhana', 'Goran', 'Nadia', 'Yanko', 'Milena', 'Davit', 'Tamar', 'Stefan',
  'Elira', 'Zhivko', 'Irina', 'Toma', 'Lyuba', 'Vasil', 'Sofi', 'Ilya', 'Daria', 'Borko', 'Nino', 'Stanko',
  'Zornitsa', 'Rangel', 'Zinaida', 'Gjergj', 'Smilja', 'Igor', 'Albena', 'Andrei', 'Paraskeva', 'Besnik', 'Ornela', 'Mirko',
  'Lada', 'Zurab', 'Yulia', 'Danilo', 'Blaga', 'Vakhtang', 'Dobra', 'Vaso', 'Dunya', 'Tsvetan', 'Zlata', 'Rosen',
  'Teuta', 'Vuk', 'Olga', 'Hristo', 'Martina', 'Andon', 'Violeta', 'Jovan', 'Danica', 'Teodor', 'Bojana', 'Matei',
  'Darina', 'Rumen', 'Plamena', 'Plamen', 'Krasimira', 'Grozdan', 'Antonina', 'Otar', 'Rusudan', 'Irakli', 'Salome', 'Ognyan',
  'Marika', 'Yakov', 'Tanya', 'Emil', 'Jana', 'Martin', 'Vera', 'Dobri', 'Kosara', 'Ruslan', 'Biljana', 'Kamen',
  'Rumyana', 'Dimitar', 'Mirjana', 'Slavko', 'Stana', 'Pavel', 'Malina', 'Lyubomir', 'Hana', 'Branko', 'Ksenia', 'Naum',
  'Grozda', 'Genadi', 'Sanja', 'Nenad', 'Aneta', 'Simeon', 'Galina', 'Genti', 'Nevena', 'Predrag', 'Manana', 'Stoyan',
  'Natela', 'Zaza', 'Kalina', 'Samuil', 'Teodora', 'Dinko', 'Neda', 'Blagoy', 'Veselina', 'Velko', 'Evdokia', 'Boyko',
  'Ruzha', 'Vlado', 'Magda', 'Zoran', 'Vasilka', 'Dushan', 'Ilinka', 'Krum', 'Jasna', 'Metodi', 'Raisa', 'Kliment',
  'Vanya', 'Taras', 'Katya', 'Timur', 'Raina', 'Zdravko', 'Maia', 'Fedor', 'Aurela', 'Sava', 'Tinatin', 'Anton',
  'Mara', 'Asen', 'Ekaterina', 'Atanas', 'Rozalia', 'Spiro', 'Ketevan', 'Momchil', 'Nela', 'Damyan', 'Medea', 'Isak',
  'Valeria', 'Sergei', 'Polina', 'Ostap', 'Dafina', 'Maksim', 'Simona', 'Beka', 'Senka', 'Arben', 'Iskra', 'Kolyo',
  'Bisera', 'Ivaylo', 'Zhenya', 'Levan', 'Oksana', 'Kosta', 'Liliana', 'Yasen', 'Zdravka', 'Bojan', 'Lora', 'Merab',
  'Hristina', 'Sandro', 'Flora', 'Mihail', 'Ljubica', 'Lyuben', 'Zoya', 'Aleksandar', 'Eteri', 'Krasen', 'Desislava', 'Aleko',
  'Svetla', 'Bogdan', 'Lidia', 'Filip', 'Asya', 'Oleg', 'Gordana', 'Malkhaz', 'Gergana', 'Grigor', 'Drita', 'Bekim',
  'Desanka', 'Shota', 'Snezhana', 'Gela', 'Kamelia', 'Ramaz', 'Mirela', 'Tornike', 'Vida', 'Yordan', 'Rositsa', 'Trayko',
  'Liri', 'Kiril', 'Silvana', 'Stanimir', 'Tsveta', 'Rado', 'Doina', 'Nedko', 'Besa', 'Tihomir', 'Zora', 'Vangel',
  'Rada', 'Ilir', 'Mira', 'Valentin', 'Nana', 'Misho', 'Zaira', 'Ivo', 'Yordanka', 'Nestor', 'Arta', 'Gavril',
];

/** The women among them, who look it in raids and on the map (EFC_BAND_NEW and EFC_BAND_MORE in src/efc/93n-efc-loya-band-women.js have the same names). */
export const NEWCOMER_WOMEN = NEWCOMERS.filter((_, i) => i % 2 === 0);
/** Whether somebody of this name is one of them; "Ana 2" is. */
export const isWoman = name => NEWCOMER_WOMEN.includes(String(name).replace(/ \d+$/, ''));

/** Names in use: the band's, and those of the dead (their names stay theirs, island/loya/fallen.js). */
const living = c => new Set(Object.entries(c.band.fighters).map(([id, f]) => f.name || NAMES[id] || id));
/** Every place has names of its own, a woman's and a man's in turn, so two places never send an Ana each. */
const HOMES = SETTLEMENTS.filter(s => s.kind !== 'camp').map(s => s.id);
const homeOf = k => HOMES[(k >> 1) % HOMES.length];
const turned = (list, n) => list.map((_, i) => list[(n + i) % list.length]);
/**
 * The names somebody from `home` may go by, in the order its people step forward, the same for the same campaign: the place's own names, then
 * those of other places. None that the band has or that is in `also`; the names of the dead come last, for when every other has been used.
 */
export function namesFrom(c, home, also = new Set()) {
  const now = living(c),
    dead = new Set((c.band.fallen || []).map(f => f.name));
  let i = c.seed >>> 0;
  for (const ch of String(home)) i = (Math.imul(i, 31) + ch.charCodeAt(0)) >>> 0;
  const order = [...turned(NEWCOMERS.filter((_, k) => homeOf(k) === home), i), ...turned(NEWCOMERS.filter((_, k) => homeOf(k) !== home), i)].filter(n => !now.has(n) && !also.has(n));
  return [...order.filter(n => !dead.has(n)), ...order.filter(n => dead.has(n))];
}
/** A name for somebody new from there. */
export function newcomerName(c, home) {
  const [name] = namesFrom(c, home);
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
    if (!byId(f.home)) f.home = founder ? founder.home : joinedLog?.settlement || numbered?.[1].toLowerCase() || null; // those villages' ids are their old names
    if (numbered && !f.name) f.name = newcomerName(c, f.home);
    if (f.name) NAMES[id] = f.name;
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
