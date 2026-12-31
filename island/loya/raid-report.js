// LoYa (GREATEST.md W33): what a raid changed, said once on the map when the band is back: whose the place is now, what its garrison
// lost, what the band took, who is wounded and what the occupier does next. Every line is read from the campaign as Partisan's
// readResults left it (shared/campaign/contacts.js), against a look at it just before; nothing here changes the war. The field log keeps
// a short version on the result's own entry (`changed`, shared/campaign/journal.js). Used by map/campaign-ui.js.
import {SETTLEMENTS, byId, trueName} from 'pp/map/island.js';
import {SOURCES, FREED_BY, isGone, islandFree, ownerOf, sourceInText} from 'pp/shared/campaign/contacts.js';
import {CONVOYS, GARRISON_CAP, RESPAWN_HOURS} from 'pp/shared/campaign/convoys.js';
import {COLUMNS, isOut} from 'pp/shared/campaign/hunt.js';
import {response} from 'pp/shared/campaign/response.js';
import {canSend, counterTarget, counterDue, defenceLine} from 'pp/shared/campaign/territory.js';
import {GEAR} from 'pp/band/troops.js';
import {NAMES} from 'pp/convoy/camp.js';
import {campFight, campName} from './camp.js';
import {campHuntNext} from './camp-hunt.js';
import {freedLine} from './victory.js';
import {fallenLines} from './fallen.js';
import {moodNews} from './moods.js';
import {feltLines, isSilent} from './felt.js';
import {cityState, leftLine} from './yantov.js';
import {districtById, districtIs} from './districts.js';
import {standardNews} from './standard.js';

const now = c => c.world.clock.day * 24 + c.world.clock.hour;
const men = (c, s) => (c.world.settlements[s.id]?.garrison ?? s.garrison ?? 0) + (c.world.settlements[s.id]?.militia ?? s.militia ?? 0);
const upper = s => s[0].toUpperCase() + s.slice(1);
const the = id => `the ${sourceInText(id)}`;
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
/** Campaign hours as people say them: "a day", "two days", "5 hours". */
export function span(h) {
  const d = Math.round(h / 24);
  if (h < 20) return h <= 1.5 ? 'an hour' : `${Math.round(h)} hours`;
  return d === 1 ? 'a day' : `${NUMBERS[d] || d} days`;
}

/** The campaign just before readResults: what the report compares with. */
export const lookBefore = c => ({
  seen: c.world.seen,
  tier: response(c).tier,
  men: Object.fromEntries(SETTLEMENTS.map(s => [s.id, men(c, s)])),
  owner: Object.fromEntries(SETTLEMENTS.map(s => [s.id, ownerOf(c, s)])),
});

/** Whose it is now, as the title. */
function title(c, was, e, fell) {
  const id = e.source,
    won = e.outcome === 'won',
    place = byId(id);
  if (counterTarget(id)) return defenceLine(counterTarget(id), won);
  if (fell) return `${upper(campName(byId(fell.from)))} has fallen.`;
  if (place) {
    if (ownerOf(c, place) === 'resistance' && was.owner[id] !== 'resistance') return freedLine(id);
    if (e.district) return `The ${districtById(e.district.id).name} of Yantov ${districtIs(districtById(e.district.id))} free.`; // LoYa (W22)
    return won ? `${place.name} is raided. It is still theirs.` : `${place.name} still stands.`;
  }
  const src = SOURCES[id];
  if (!src) return won ? 'The enemy is beaten.' : 'The enemy still stands.';
  if (src.kind === 'convoy') return won ? `${upper(the(id))} is broken.` : `${upper(the(id))} got away.`;
  if (src.kind === 'hunters') {
    const camp = won && campFight(c, id, e.at);
    return won ? `${camp ? `${upper(campName(camp))} held. ` : ''}${upper(the(id))} is broken.` : `${upper(the(id))} is still out there.`;
  }
  const village = FREED_BY[id];
  return won
    ? `${src.name} is gone.${village && was.owner[village] !== 'resistance' && ownerOf(c, byId(village)) === 'resistance' ? ` ${freedLine(village)}` : ''}`
    : `${src.name} still stands.`;
}

/** What it cost them. A settlement counts its dead; any other post or party is whole again until it is beaten. */
function theirLosses(c, was, e) {
  const place = byId(e.source);
  if (!place) {
    const down = e.down ?? e.kills,
      party = ['roadblock', 'post', 'convoy'].includes(SOURCES[e.source]?.kind);
    if (!down) return null;
    if (e.outcome !== 'won' && !counterTarget(e.source)) return `${down} down. They will be replaced.`;
    return party && e.men > down ? `${down} of ${e.men} down, the rest ran.` : `${down} down.`;
  }
  // SC7: more came to a large battle than the place holds: those are counted, not the place's own
  if (e.large) return `${e.down < e.large ? `${e.down} of ${e.large} dead${ownerOf(c, place) === 'invader' ? '' : ', the rest ran'}.` : `All ${e.large} dead.`}`;
  const dead = Math.min(was.men[place.id], (e.enemyLosses?.garrison || 0) + (e.enemyLosses?.militia || 0));
  if (e.district) return `${dead ? `${dead} dead. ` : ''}The rest fell back into the city. ${leftLine(cityState(c))}`; // LoYa (W22)
  if (ownerOf(c, place) !== 'invader') return dead ? dead < was.men[place.id] ? `${dead} of ${was.men[place.id]} dead, the rest pulled out of ${trueName(place.id)}.` : `All ${dead} dead.` : `None left in ${trueName(place.id)}.`;
  const left = men(c, place);
  return dead ? `${dead} dead, ${left} left.` : `No losses, ${left} ${left === 1 ? 'man' : 'men'}.`;
}

const isGun = part => Object.values(GEAR).some(g => g.kind === 'weapon' && (part.endsWith(` ${g.label}`) || part.endsWith(` (${g.label})`)));
/** "2 AK-74, 1 Plate carrier", the guns first. */
const gunsFirst = text => {
  const parts = (text || '').split(', ').filter(Boolean);
  return [...parts.filter(isGun), ...parts.filter(p => !isGun(p))].join(', ');
};
function taken(lead) {
  const goods = lead?.goods ? `${lead.goods} thing${lead.goods === 1 ? '' : 's'} to trade` : '',
    own = [gunsFirst(lead?.loot), lead?.rounds, goods].filter(Boolean).join(', '),
    crates = gunsFirst(lead?.cargo);
  return [own && `${own}.`, crates && `From the convoy's crates: ${crates}.`].filter(Boolean).join(' ') || 'Nothing.';
}

/** The optional objectives (W86): what was done and what it paid, then what was not. */
const EXTRAS = {
  radio: ['their radio silenced', 'silence their radio'],
  armour: ['the KIND knocked out', 'knock out the KIND'],
  home: ['everyone brought home', 'bring everyone home'],
};
function extrasLine(list) {
  const say = done => (list || []).filter(x => x.done === done).map(x => EXTRAS[x.id][done ? 0 : 1].replace('KIND', x.kind)),
    [did, not] = [say(true), say(false)],
    xp = (list || []).reduce((n, x) => n + x.xp, 0);
  return [did.length && `${upper(did.join(', '))} (${xp} XP).`, not.length && `Not done: ${not.join(', ')}.`].filter(Boolean).join(' ');
}

const wounded = (c, e) =>
  (e.wounded || [])
    .filter(id => c.band.fighters[id])
    .map(id => `${NAMES[id] || id} (fit in ${span(c.band.fighters[id].healIn || 0)})`)
    .join(', ');

/** What the Occupier does next, the most pressing first: only what the campaign's own rules will do, unless the player stops it. */
export function nextMoves(c, was, e) {
  const out = [],
    freed = SETTLEMENTS.filter(s => was.owner[s.id] !== 'resistance' && ownerOf(c, s) === 'resistance');
  const canMarch = SETTLEMENTS.some(s => canSend(c, s));
  for (const s of freed) {
    const at = counterDue(c, s.id);
    if (canMarch && at !== null) out.push(`They will march to take ${trueName(s.id)} back in about ${span(at - now(c))}.`);
  }
  for (const a of Object.values(c.world.counterattacks || {}))
    if (['marching', 'besieging'].includes(a.state)) out.push(`A column is ${a.state === 'marching' ? 'marching on' : 'at the gates of'} ${trueName(a.target)}.`);
  const k = c.world.clock,
    resting = h => h?.rest && !(k.day > h.rest.day || (k.day === h.rest.day && k.hour >= h.rest.hour));
  const hunters = Object.keys(COLUMNS).filter(id => !isGone(c, id)),
    hunting = hunters.filter(id => isOut(c, id) && !resting(c.world.hunters?.[id]) && c.world.hunters?.[id]?.seen);
  if (hunting.length) out.push(`${upper(hunting.map(the).join(' and '))} ${hunting.length > 1 ? 'know' : 'knows'} where you fought and ${hunting.length > 1 ? 'are' : 'is'} coming.`);
  const camp = campHuntNext(c); // LoYa (W31)
  if (camp) out.unshift(camp);
  const place = byId(e.source);
  if (place && ownerOf(c, place) === 'invader' && men(c, place) < was.men[place.id] && !isSilent(c, place.id)) {
    const garrison = c.world.settlements[place.id]?.garrison ?? place.garrison,
      convoy = Object.keys(CONVOYS).find(id => [CONVOYS[id].to, CONVOYS[id].from].includes(place.id) && !isGone(c, id) && garrison < Math.round(place.garrison * GARRISON_CAP));
    if (convoy) out.push(`${upper(the(convoy))} will bring ${place.name} new men.`);
  }
  if (islandFree(c)) return out.length ? out.slice(0, 3) : ['Nothing. Every place on the island is free.']; // (no convoy, no new response)
  if (CONVOYS[e.source] && isGone(c, e.source)) out.push(`They will send another convoy in ${span(RESPAWN_HOURS)}.`);
  const r = response(c);
  if (r.tier > was.tier) out.push(`They step up to ${r.label.toLowerCase()}.`);
  if (!out.length) out.push(hunters.length && SOURCES[e.source]?.kind !== 'hunters' && !hunters.some(id => isOut(c, id)) ? 'No hunters are looking for you yet.' : 'Nothing you know of.');
  return out.slice(0, 3);
}

/**
 * The report on the last result since `was`, or null. `lead`: what bridge.js says of the lead rebel (takeReport), or null; `line`: what
 * readResults said of it. Returns {title, note, rows: [[label, text]]} and leaves the short version on the log entry.
 */
export function raidReport(c, was, {lead = null, line = ''} = {}) {
  const e = c.log.filter(x => x.kind === 'result' && x.seq > was.seen).at(-1);
  if (!e) return null;
  const fell = c.log.find(x => x.kind === 'overrun' && x.seq > e.seq) || null,
    head = title(c, was, e, fell),
    losses = theirLosses(c, was, e),
    hurt = wounded(c, e),
    lost = e.fallen || [],
    // a lost raid with nobody left standing takes one of them (EFC_LOSS.wipe, src/efc/98h-efc-loya-loss.js)
    away = lost.filter(f => f.how === 'all').length === 1 && e.wounded?.length ? (e.wounded.length > 1 ? ' The others got away wounded.' : ` ${NAMES[e.wounded[0]] || e.wounded[0]} got away wounded.`) : '',
    dead = fallenLines(lost).map(f => f.text).join(' ') + away,
    got = taken(lead),
    people = moodNews(c, e).join(' '),
    next = nextMoves(c, was, e).join(' ');
  const xp = lead?.name && !e.fallen?.some(f => f.id === lead.id)
    ? `${lead.name} earned ${lead.xp} XP${lead.after > lead.before ? ` and reached level ${lead.after}` : ''}.${lead.points > 0 ? ` ${lead.points} perk point${lead.points === 1 ? '' : 's'} to spend in Rebel band (P).` : ''}`
    : null;
  e.changed = [head, dead && `Fallen: ${dead}`, losses, lead && got !== 'Nothing.' ? `Taken: ${got}` : '', hurt ? `Wounded: ${hurt}.` : '', people].filter(Boolean).join(' ');
  return {
    title: head,
    note: fell ? line : '',
    rows: [
      ['Fallen', dead],
      ['Their losses', losses],
      ['Taken', lead ? got : null],
      ['Extras', extrasLine(lead?.extras)], // W86
      ['On the island', feltLines(c, e).join(' ')], // W107
      ['Standard issue', standardNews(c, e.seq)], // W13
      ['Wounded', hurt ? `${hurt}.` : 'Nobody.'],
      ['The people', people],
      ['Experience', xp],
      ['Heard on their radio', lead?.news?.join(' ')],
      ['What they do next', next],
    ].filter(([, text]) => text),
  };
}

/** The report's title and rows as nodes, for the card on the map and for the auto-resolve panel. */
export function reportNodes(el, r, id = null) {
  return [
    el('h2', {id}, r.title),
    r.note ? el('p', {}, r.note) : null,
    el('dl', {}, r.rows.flatMap(([label, text]) => [el('dt', {}, label), el('dd', {}, text)])),
  ];
}

/** The card over the clock bar. The caller holds the clock while it is read (`onClose` lets it go on). It stays until it is closed, or until the caller closes it. `extra`: another way on
 * from here (the camp, walk-camp.js). Returns {close}. */
export function showReport(el, r, extra = null, onClose = null) {
  const close = () => {
    removeEventListener('keydown', key);
    if (!card.isConnected) return;
    card.remove();
    onClose?.();
  };
  const key = ev => {
    if (ev.key === 'Escape' && !document.querySelector('[aria-modal="true"]:not([hidden])')) close();
  };
  const card = el(
    'section',
    {id: 'raid-report', class: 'hud', 'aria-labelledby': 'raid-report-title'},
    reportNodes(el, r, 'raid-report-title'),
    el('div', {class: 'report-actions'}, extra, el('button', {id: 'raid-report-close', onclick: close}, 'Close')),
  );
  document.querySelector('main').append(card);
  addEventListener('keydown', key);
  return {close};
}
