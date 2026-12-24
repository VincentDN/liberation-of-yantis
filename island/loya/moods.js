// LoYa: the towns choose sides (docs/loya/GREATEST.md W15; Vincent's yes 22 Dec 2026). Every place where people live has a mood, which the
// player reads in words and never as a number. It warms when the band frees or holds the place, trades there, fights the occupier away from
// people's doors and brings their sons and daughters home; it cools when the band fights at their gates and leaves them to be punished, loses
// them to the occupier, or loses one of theirs and does not come to say so. What a mood does:
//  with you    more volunteers, meals and a better price; three or four of its people stand with you when a column comes for it; the band is harder to find among them, and they tell it who passes nearby
//  ready       a village nobody holds raises the green flag itself; in an occupied one the militia stands aside and people fight beside you
//  afraid      fewer volunteers and meals, and nobody helps you defend it          shut  no trade, no volunteers, no meals; a rest is never refused (no campaign locks up)
// Yantov never rises by itself: when the city can be freed is still Vincent's to decide. All numbers are here. Pure, no DOM except moodSection.
import {SETTLEMENTS, trueName} from 'pp/map/island.js';
import {logEvent} from 'pp/shared/campaign/state.js';

export const MOOD = {
  start: {invader: 45, neutral: 45, resistance: 55}, // by who holds it on the first day
  levels: [['shut', 0], ['afraid', 20], ['watching', 40], ['with', 60], ['ready', 72]],
  freed: 25,
  again: 12, // freed once more, after it was lost
  news: 4, // a place is freed for the first time: every other place hears of it
  held: 15, // its defence held
  district: 8, // one more district of Yantov is free (yantov.js)
  away: 5, // a fight won away from people's doors: the nearest place not free yet
  home: 1, // somebody from there came home from a won fight
  trade: 5, // once a week
  told: 12, // the band came to say who died
  reprisal: -12, // a fight at their gates, and they are still in the Occupier's reach
  crushed: -25, // they rose with the band, and the band left without freeing them
  lost: -15, // the band fought for it and lost it
  abandoned: -25, // it fell and nobody came
  dead: -8, // one of theirs died
  gates: 60, // map units: a fight nearer than this is at their gates
  among: 45, // the band is among them
  hides: 0.5, // hunters see the band this much less far there
  tells: 130, // they know who passes within this distance
  fade: 2, // a day: fear fades up to `calm`, slowly enough to be felt
  calm: 30,
  risers: 2, // how many fight beside you in an occupied place that is ready
  defenders: {shut: 0, afraid: 0, watching: 1, with: 3, ready: 4}, // W79: how many of a free place's people stand with you when a column comes for it
  respite: 72, // hours before the Occupier marches on a village that rose by itself
};
const CAPITAL = 'kastro';
const RANK = Object.fromEntries(MOOD.levels.map(([id], i) => [id, i]));
const now = c => c.world.clock.day * 24 + c.world.clock.hour;
const owner = (c, s) => c.world.settlements[s.id]?.owner || s.faction;
const people = SETTLEMENTS.filter(s => s.kind !== 'camp');
/** Who holds each place: {id: owner}. */
export const owners = c => Object.fromEntries(people.map(s => [s.id, owner(c, s)]));
const near = (at, s) => Math.hypot(at.x - s.x, at.z - s.z);
const nearest = (list, at) => list.reduce((a, s) => (!a || near(at, s) < near(at, a) ? s : a), null);

/** The number behind the mood, 0 to 100. A save from before the moods starts from who holds the place now. */
export function moodValue(c, s) {
  const m = c.world.settlements[s.id]?.mood;
  if (!Number.isFinite(m?.v)) return MOOD.start[s.faction] + (s.faction !== 'resistance' && owner(c, s) === 'resistance' ? MOOD.freed : 0);
  return m.v >= MOOD.calm ? m.v : Math.min(MOOD.calm, m.v + (Math.max(0, now(c) - (m.at ?? now(c))) / 24) * MOOD.fade);
}
/** 'shut', 'afraid', 'watching', 'with' or 'ready'; 'ready' only where there is something left to rise against. */
export function moodOf(c, s) {
  if (!s || s.kind === 'camp') return 'with';
  const v = moodValue(c, s),
    id = MOOD.levels.findLast(([, from]) => v >= from)[0];
  return id === 'ready' && (s.id === CAPITAL || owner(c, s) === 'resistance') ? 'with' : id;
}
export const isShut = (c, s) => moodOf(c, s) === 'shut';
export const isWarm = (c, s) => RANK[moodOf(c, s)] >= RANK.with;
/** An occupied place whose people will fight beside the band. */
export const willRise = (c, s) => owner(c, s) === 'invader' && moodOf(c, s) === 'ready';

export const MOOD_WORDS = {shut: 'Doors shut', afraid: 'Afraid', watching: 'Watching', with: 'With you', ready: 'Ready to rise'};
const SAID = {shut: 'has shut its doors to you', afraid: 'is afraid', watching: 'is watching you', with: 'is with you', ready: 'is ready to rise'};
/** "Velekha is afraid." */
export const moodLine = (c, s) => `${trueName(s.id)} ${SAID[moodOf(c, s)]}.`;

/** Weekly volunteers and meals of a free place, by its mood. */
export const volunteersOf = (c, s) => ({shut: 0, afraid: 1, watching: 2, with: 3, ready: 3})[moodOf(c, s)];
export const mealsOf = (c, s) => ({shut: 0, afraid: 2, watching: 4, with: 5, ready: 5})[moodOf(c, s)];
/** W79: how many people of a free place defend it beside the band. (A free place has nothing to rise against, so moodOf stops at `with`: the best mood counts here.) */
export const defendersOf = (c, s) => (owner(c, s) !== 'resistance' ? 0 : MOOD.defenders[isWarm(c, s) && moodValue(c, s) >= MOOD.levels.at(-1)[1] ? 'ready' : moodOf(c, s)]);
/** What a place that is with you takes off its prices, on top of what it gives a free village. */
export const discountOf = (c, s) => (isWarm(c, s) ? 0.05 : 0);

/** How much less far the hunters see the band here: people who are with it hide it. */
export const hiding = (c, at) => (at && people.some(s => near(at, s) < MOOD.among && isWarm(c, s)) ? MOOD.hides : 1);
/** Do the people of a place tell the band about whoever is at `at`? Only where the Occupier does not stand over them. */
export const toldOf = (c, at) => people.some(s => near(at, s) < MOOD.tells && owner(c, s) !== 'invader' && isWarm(c, s));

/** Move a place's mood. `why` stands in the band panel until something else happens. Returns {id, by, from, to} (the words before and after). */
export function warm(c, s, by, why = '') {
  const from = moodOf(c, s),
    v = Math.max(0, Math.min(100, moodValue(c, s) + by)),
    state = (c.world.settlements[s.id] ||= {}),
    last = state.mood;
  state.mood = {...last, v, at: now(c), ...(why ? {why, day: c.world.clock.day} : {})};
  return {id: s.id, by, from, to: moodOf(c, s)};
}

/** What the Occupier does to a place for a fight at its gates. */
const DEEDS = ['took the grain', 'sealed the wells', 'shut the market', 'closed the road'];
const deedOf = e => {
  let n = e.seq | 0;
  for (const ch of String(e.source)) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
  return DEEDS[n % DEEDS.length];
};

/** The place still in the Occupier's reach that would pay for a fight at `at`, or null. */
export function wouldPay(c, id, at) {
  const own = people.find(s => s.id === id);
  if (own) return owner(c, own) === 'resistance' ? null : own;
  const s = at && nearest(people, at);
  return s && near(at, s) < MOOD.gates && owner(c, s) !== 'resistance' ? s : null;
}

/**
 * What one settled result did to the people (called by readResults once the place has its new owner). `target`: the place a defence was about;
 * `before`: who held each place before it ({id: owner}). Writes `e.moods` for the raid report and the field log.
 */
export function moodAfter(c, e, {target = null, before = {}} = {}) {
  const out = [],
    won = e.outcome === 'won',
    move = (s, by, kind, why, more = {}) => out.push({...warm(c, s, by, why), kind, ...more});
  const freed = people.filter(s => before[s.id] && before[s.id] !== 'resistance' && owner(c, s) === 'resistance');
  for (const s of freed) {
    const again = c.world.settlements[s.id]?.mood?.freed;
    move(s, again ? MOOD.again : MOOD.freed, 'freed', again ? 'You came back and freed it again.' : 'You freed it.');
    c.world.settlements[s.id].mood.freed = true;
    if (again) c.world.settlements[s.id].mood.again = true;
    if (!again) for (const o of people) if (o !== s) move(o, MOOD.news, 'news', '');
  }
  const held = people.find(s => s.id === target);
  if (held) move(held, won ? MOOD.held : MOOD.lost, won ? 'held' : 'lost', won ? 'You held it against the Occupier.' : 'You fought for it, and it fell.');
  else if (e.district) move(people.find(s => s.id === e.source), MOOD.district, 'away', 'You freed one of its districts.');
  else if (!freed.length) {
    const s = wouldPay(c, e.source, e.at);
    if (s) {
      const rose = e.defenders?.risen,
        deed = deedOf(e);
      move(s, rose ? MOOD.crushed : MOOD.reprisal, rose ? 'crushed' : 'reprisal', rose ? 'Its people rose with you, and you left without them.' : `After your fight there the Occupier ${deed}.`, {deed});
    } else if (won && e.at) {
      const o = nearest(people.filter(p => owner(c, p) !== 'resistance'), e.at);
      if (o) move(o, MOOD.away, 'away', 'You beat the Occupier away from its doors.');
    }
  }
  if (won) for (const s of people) if ((e.squad || []).some(id => c.band.fighters[id]?.home === s.id)) move(s, MOOD.home, 'home', '');
  // SC7: the volunteers one place lost in a large battle are one piece of news there
  const fell = (e.fallen || []).filter(f => f.how === 'battle'),
    lost = [...new Set(fell.map(f => f.home))].map(home => ({home, name: list(fell.filter(f => f.home === home).map(f => f.name))}));
  for (const f of [...(e.fallen || []).filter(f => f.how !== 'battle'), ...lost]) {
    const s = people.find(p => p.id === f.home);
    if (!s) continue;
    move(s, MOOD.dead, 'dead', `${f.name} died with you. Nobody has come to tell them.`, {name: f.name});
    (c.world.settlements[s.id].mood.owed ||= []).push(f.name);
  }
  e.moods = out;
  return out;
}

/** A place fell to a column and the band was not there. */
export const abandoned = (c, s) => warm(c, s, MOOD.abandoned, 'It fell, and you did not come.');
/** The first trade of the week. */
export function traded(c, s) {
  const week = Math.floor((c.world.clock.day - 1) / 7),
    m = c.world.settlements[s.id]?.mood;
  if (m?.traded === week) return;
  warm(c, s, MOOD.trade, 'You traded with it.');
  c.world.settlements[s.id].mood.traded = week;
}

const list = a => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0]);
/**
 * One step of the world, for what does not wait for a fight: the band brings the news of the dead to their home, and a village nobody holds
 * that is ready raises the flag. Returns events for the map: {kind: 'told' | 'rose', target, text}.
 */
export function stepMoods(c, party) {
  const out = [];
  for (const s of people) {
    const held = owner(c, s),
      m = c.world.settlements[s.id]?.mood;
    if (!m) continue;
    if (m.owed?.length && held !== 'invader' && party && near(party, s) < 32) {
      const names = m.owed;
      warm(c, s, MOOD.told * names.length, `You came to tell them about ${list(names)}.`);
      delete c.world.settlements[s.id].mood.owed;
      const text = `You tell ${trueName(s.id)} how ${list(names)} died. ${/ and /.test(list(names)) ? 'Their families thank' : 'The family thanks'} you for coming yourselves.`;
      logEvent(c, {kind: 'people', settlement: s.id, text});
      out.push({kind: 'told', target: s.id, text});
    }
    // (once: a village that rose and was taken is freed as any other)
    if (held === 'neutral' && moodOf(c, s) === 'ready' && !c.deployment) {
      const {provisions, ...state} = c.world.settlements[s.id]; // this week's supplies are counted again, as a free village's
      c.world.settlements[s.id] = {...state, owner: 'resistance', garrison: 0, militia: 0, taken: c.world.clock.day, counterAt: now(c) + MOOD.respite};
      warm(c, s, 0, 'It rose by itself.');
      c.world.settlements[s.id].mood.freed = true;
      const text = `${trueName(s.id)} has risen. Its people raised the green flag themselves.`;
      logEvent(c, {kind: 'people', settlement: s.id, text});
      out.push({kind: 'rose', target: s.id, text});
    }
  }
  return out;
}

/** The raid report's lines about the people, the heaviest first: what the Occupier did, whom nobody has told, whose mood turned. */
export function moodNews(c, e, most = 3) {
  const M = e.moods || [],
    said = new Set(),
    out = [],
    at = id => people.find(s => s.id === id);
  const mood = id => (said.has(id) ? '' : (said.add(id), ` ${moodLine(c, at(id))}`));
  for (const m of M.filter(m => m.kind === 'crushed')) out.push(`${trueName(m.id)} rose with you, and you left without freeing it.${mood(m.id)}`);
  for (const m of M.filter(m => m.kind === 'reprisal')) out.push(`For this fight the Occupier ${m.deed} ${/^(shut|sealed|took)/.test(m.deed) ? 'in' : 'to'} ${trueName(m.id)}.${mood(m.id)}`);
  const dead = M.filter(m => m.kind === 'dead'), // one line, however many died and wherever they were from
    homes = [...new Set(dead.map(m => m.id))].map(id => ({id, names: list(dead.filter(m => m.id === id).map(m => m.name))}));
  for (const h of homes) said.add(h.id);
  if (homes.length === 1) out.push(`${trueName(homes[0].id)} does not know about ${homes[0].names} yet. Go there and tell them.`);
  else if (homes.length) out.push(`Their homes do not know yet: ${trueName(homes[0].id)} about ${homes[0].names}, ${list(homes.slice(1).map(h => `${trueName(h.id)} about ${h.names}`))}. Go there and tell them.`);
  for (const m of M.filter(m => ['freed', 'held', 'lost'].includes(m.kind))) if (!said.has(m.id)) out.push(mood(m.id).trim());
  for (const id of new Set(M.map(m => m.id))) {
    const first = M.find(m => m.id === id).from,
      last = moodOf(c, at(id));
    if (first !== last && !said.has(id)) out.push(mood(id).trim());
  }
  return out.slice(0, most);
}

/** The encounter panel's lines: how the place feels, and who pays for a fight here. */
export function peopleLines(c, id, at) {
  const own = people.find(s => s.id === id),
    s = wouldPay(c, id, at),
    out = [];
  if (own) out.push(willRise(c, own) ? `${trueName(id)} is ready to rise. Its militia will stand aside, and two of its people will fight beside you.` : moodLine(c, own));
  if (s) out.push(own ? 'If you leave it to the Occupier, its people pay for the fight.' : `This is at the gates of ${trueName(s.id)}. The Occupier will make its people pay for a fight here.`);
  return out;
}

/** The band panel's list of places, each with its mood and the last thing that moved it. */
export function moodSection(el, c) {
  return [
    el('h3', {}, 'The people'),
    el('p', {class: 'note'}, 'Places that are with you send more people, hide you and warn you. A place left to be punished shuts its doors.'),
    el(
      'ul',
      {id: 'town-moods'},
      people.map(s => {
        const m = c.world.settlements[s.id]?.mood;
        return el('li', {'data-mood': moodOf(c, s)}, el('b', {}, trueName(s.id)), ` ${MOOD_WORDS[moodOf(c, s)]}`, m?.why ? el('small', {}, ` ${m.why} Day ${m.day}.`) : null);
      }),
    ),
  ];
}
