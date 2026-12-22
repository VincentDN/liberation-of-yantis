// LoYa (docs/loya/GREATEST.md W81): the day's rumour in the field log, drawn from what is really going on. There is always something behind it,
// but it is vague: it never says where, how many or when, and never what a map or a report has already told for certain. Only a town's mood is
// named, since the map says that too. Pure, no DOM. Told once a day by rumour() in shared/campaign/journal.js.
import {SETTLEMENTS, trueName} from 'pp/map/island.js';
import {ageOf, isGone, ownerOf} from 'pp/shared/campaign/contacts.js';
import {CONVOYS, RESPAWN_HOURS} from 'pp/shared/campaign/convoys.js';
import {COLUMNS, isOut, sentTo} from 'pp/shared/campaign/hunt.js';
import {counterDue} from 'pp/shared/campaign/territory.js';
import {moodOf} from './moods.js';

/** Every number in one place. Claude's choices, not yet confirmed by Vincent. */
export const RUMOUR = {
  column: 36, // hours before a column sets out that people notice
  loading: 24, // and before a beaten convoy is on the road again
  clues: 20, // of the 100 the Occupier needs to find the camp (camp-hunt.js): well before the band is told
  weight: {column: 5, camp: 4, loading: 3, hunters: 3, mood: 3, convoy: 2},
};
const LINES = {
  column: [
    'Bakers under the Occupier were told to bake for a march. Nobody was told where to.',
    'A driver saw soldiers drawing rations for several days. It may mean nothing.',
    'More boots than usual were drying outside a barracks. The report is unconfirmed.',
  ],
  camp: [
    'A stranger was buying bread, and asking who buys the most of it.',
    'Somebody is offering money for the name of a path. We do not know which path.',
    'Villagers say Occupier patrols have been asking about the resistance. No route has been confirmed.',
  ],
  loading: ['They are loading trucks again, a porter says. Nobody told the porter what for.', 'New drivers have arrived, and new tyres. A mechanic heard it from a mechanic.'],
  hunters: ['Shepherds found boot prints far from any road. Many, and not ours.', 'Shepherds say armed men are sleeping in the open. They would not say where.'],
  convoy: [
    'Travellers report military trucks on the main roads. Their destination is unknown.',
    'A local contact heard engines after dark. This may be a supply convoy; the report is unconfirmed.',
  ],
  'armoured-column': ['Windows shook in the night. Something heavier than a truck, they say.'],
  'fuel-convoy': ['A child says the trucks smelled of fuel. Which road, the child could not say.'],
  shut: ['In {town} they say nobody has seen us, and nobody wants to.', 'A traveller asked about us in {town}. The whole room looked at the floor.'],
  afraid: ['People in {town} go home before dark now.', 'In {town} the talking stops when a stranger comes in.'],
  held: ['Somebody in {town} leaves a lamp in the window all night. Nobody says who it is for.', 'In {town} the Occupier asks questions, and everybody has just moved there.'],
  with: ['In {town} they ask every traveller for news of the band.', 'They sing our song in {town} again. Badly, we are told.'],
  ready: ['People in {town} are digging in their gardens at night. It is not the season for planting.', 'In {town} every kitchen knife has been sharpened. So they say.'],
  quiet: ['The roads are quiet. Travellers do not trust it.'],
};
const now = c => c.world.clock.day * 24 + c.world.clock.hour;

/** Everything there is to hear about: [{about, lines}], nothing once the island is free. `about` is a key of RUMOUR.weight, or 'quiet'. */
export function rumoursIn(c) {
  const held = SETTLEMENTS.filter(s => ownerOf(c, s) === 'invader'),
    out = [],
    add = (about, lines) => out.push({about, lines});
  if (!held.length) return out;
  const marching = Object.values(c.world.counterattacks || {}).some(a => ['marching', 'besieging'].includes(a.state)),
    due = SETTLEMENTS.map(s => counterDue(c, s.id)).filter(at => at !== null);
  if (!marching && due.length && Math.min(...due) - now(c) <= RUMOUR.column && held.some(s => (c.world.settlements[s.id]?.garrison ?? s.garrison) >= 12)) add('column', LINES.column);
  const h = c.world.campHunt;
  if (h?.state === 'looking' && h.clues >= RUMOUR.clues && now(c) >= h.quiet) add('camp', LINES.camp);
  if (Object.keys(COLUMNS).some(id => !isGone(c, id) && isOut(c, id) && !sentTo(c, id))) add('hunters', LINES.hunters);
  const ids = Object.keys(CONVOYS),
    driving = ids.filter(id => !isGone(c, id));
  if (c.world.parties.some(p => ids.includes(p.id) && p.state === 'destroyed' && RESPAWN_HOURS - ageOf(c, p) <= RUMOUR.loading)) add('loading', LINES.loading);
  if (driving.length) add('convoy', [...LINES.convoy, ...driving.flatMap(id => LINES[id] || [])]);
  const moods = SETTLEMENTS.filter(s => s.kind !== 'camp').flatMap(s => {
    const mood = moodOf(c, s);
    return (LINES[mood === 'with' && ownerOf(c, s) === 'invader' ? 'held' : mood] || []).map(t => t.replace('{town}', trueName(s.id)));
  });
  if (moods.length) add('mood', moods);
  return out.length ? out : [{about: 'quiet', lines: LINES.quiet}];
}

/** Today's: {about, text}, or null. The same for the same campaign and day; not twice running about the same thing, nor a line of the last six days, if there is another. */
export function rumourOf(c) {
  const told = c.log.filter(e => e.kind === 'rumour'),
    all = rumoursIn(c);
  if (!all.length) return null;
  // with little going on there are few lines: then only the last three, or the last one, are left out
  let list = all;
  for (const days of [6, 3, 1]) {
    const texts = told.slice(-days).map(e => e.text),
      fresh = all.map(r => ({...r, lines: r.lines.filter(t => !texts.includes(t))})).filter(r => r.lines.length);
    if (!fresh.length) continue;
    const others = fresh.filter(r => r.about !== told.at(-1)?.about);
    list = others.length ? others : fresh;
    break;
  }
  let n = Math.imul((c.seed >>> 0) ^ Math.imul(c.world.clock.day, 0x9e3779b1), 0x85ebca6b) >>> 0;
  n = (n ^ (n >>> 13)) >>> 0;
  const weight = r => RUMOUR.weight[r.about] || 1;
  let k = n % list.reduce((sum, r) => sum + weight(r), 0);
  const pick = list.find(r => (k -= weight(r)) < 0);
  return {about: pick.about, text: pick.lines[(n >>> 8) % pick.lines.length]};
}
