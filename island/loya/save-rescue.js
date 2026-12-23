// LoYa: a damaged save does not cost the campaign (docs/loya/GREATEST.md W83). Before the map is built it looks at the save; when it cannot be
// read the player is told, and gets the last good copy back (shared/campaign/store.js keeps one) or starts a new campaign. Nothing is written
// until they have chosen, so closing the page changes nothing and the question comes back.
import {SETTLEMENTS} from 'pp/map/island.js';
import {createStore} from 'pp/shared/campaign/state.js';
import {ownerOf} from 'pp/shared/campaign/contacts.js';
import {rememberFocus, trapTab} from 'pp/shared/modal.js';
import {keepSave, saveLine, savesIn, saveText, saveWhen} from './saves.js';

const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** What a save's line tells of a campaign (saves.js). */
export const aboutOf = c => ({fighters: Object.keys(c.band.fighters).length, freed: SETTLEMENTS.filter(s => s.faction !== 'resistance' && ownerOf(c, s) === 'resistance').length});
/** What the good copy holds: "day 12, 10:00, with 11 fighters and 2 places freed". */
function copyLine(c) {
  const {day, hour} = c.world.clock,
    h = Math.floor(hour),
    time = `${String(h).padStart(2, '0')}:${String(Math.floor((hour - h) * 60)).padStart(2, '0')}`;
  const {fighters, freed} = aboutOf(c);
  return `day ${day}, ${time}, with ${count(fighters, 'fighter')} and ${freed ? count(freed, 'place') : 'no places'} freed`;
}
const when = ms =>
  ms > 0 ? ` It was saved on ${new Date(ms).toLocaleString('en-GB', {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'})}.` : '';

/** The words of the choice; `good`: the last good copy as a campaign, or null; `saves`: how many earlier saves are offered. Pure. */
export function rescueText(good, saves = 0) {
  const told = 'The campaign saved in this browser is damaged and cannot be read.';
  return good
    ? {title: 'Your save is damaged', text: [told, `The last good copy is from ${copyLine(good)}.${when(good.saved)}`, 'A new campaign would replace that copy.'], carryOn: `Carry on from day ${good.world.clock.day}`}
    : {title: 'Your save is damaged', text: [told, `There is no good copy of it, so it cannot be carried on. The damaged save is put aside in this browser.${saves ? ' You can go back to an earlier save.' : ''}`], carryOn: null};
}

/** Resolves once the save can be loaded: at once for a good one or none, after the player's choice for a damaged one. */
export async function rescueSave() {
  let store;
  try {
    store = createStore(localStorage);
  } catch {
    return; // no storage at all: travel.js says so
  }
  if (location.hash === '#new') return; // a new campaign was asked for: the old save goes anyway
  if (location.hash === '#start-over') return startOver(store);
  const {damaged, good} = store.check();
  if (!damaged) return;
  const saves = good ? [] : saveChoices(id => {
      const text = saveText(localStorage, id);
      store.startOver(); // the damaged one is put aside
      return store.goBack(text);
    }, false),
    words = rescueText(good, saves.length);
  await ask(words, [...(good ? [[words.carryOn, () => store.restore()]] : saves), ['Start a new campaign', () => store.startOver()]]);
}

/** "New campaign" on the main menu (#start-over): asked once more here, where the campaign it ends can be named. Yes goes on as #new (map/travel.js). */
async function startOver(store) {
  const {damaged} = store.check(),
    old = damaged ? null : store.load();
  history.replaceState(null, '', location.pathname);
  if (!old || old.status === 'new') return startFresh();
  const fresh = () => {
    keepSave(localStorage, old.campaign, {kind: 'back', name: 'Before the new campaign', about: aboutOf(old.campaign)});
    startFresh();
  };
  await ask(newText(old.campaign), [
    [`Carry on from day ${old.campaign.world.clock.day}`, () => {}],
    ['Start a new campaign', fresh],
  ]);
}
/** The old campaign's raid is not the next one's. */
export function forgetRaid() {
  for (const k of ['loya-op', 'loya-result', 'loya-op-began', 'loya-left']) localStorage.removeItem(k);
}
/** The page starts a new campaign when it next loads the save (map/travel.js). */
export function startFresh() {
  forgetRaid();
  history.replaceState(null, '', `${location.pathname}#new`);
}
/** The newest saves as choices of ask(), the freshest first: `goBack(id)` puts one in place, then the page starts again from it. */
export const saveChoices = (goBack, reload = true) =>
  savesIn(localStorage).slice(0, 6).map(s => [`Go back to ${saveWhen(s).replace('Day', 'day')}`, () => goBack(s.id) && (forgetRaid(), reload && location.reload()), saveLine(s)]);
/** Going back while a campaign is played: asked once, resolves to true for yes. */
export async function askBack(c, s) {
  let yes = false;
  const back = rememberFocus();
  await ask({title: `Go back to ${saveWhen(s).replace('Day', 'day')}?`, text: [saveLine(s), `Your campaign is on ${copyLine(c)}. It is kept as a save, so you can return to it.`, 'The stash in the hideout stays as it is.']}, [
    [`Stay on day ${c.world.clock.day}`, back],
    ['Go back', () => (yes = true)],
  ]);
  return yes;
}
/** The words of that question. Pure. */
export const newText = c => ({title: 'Start a new campaign?', text: [`Your campaign is on ${copyLine(c)}. A new one takes its place. The old one is kept as a save, so you can go back to it from Rebel band.`, 'The stash in the hideout stays.']});

/** A dialog over the page: `choices` [label, what it does, a second line], the first has the focus. Resolves once one was made. */
export async function ask(words, choices) {
  const box = document.createElement('div');
  box.className = 'campaign-active save-rescue';
  box.setAttribute('role', 'alertdialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-labelledby', 'save-rescue-title');
  box.setAttribute('aria-describedby', 'save-rescue-text');
  const card = document.createElement('section'),
    title = Object.assign(document.createElement('h2'), {id: 'save-rescue-title', textContent: words.title}),
    text = Object.assign(document.createElement('div'), {id: 'save-rescue-text'});
  text.append(...words.text.map(t => Object.assign(document.createElement('p'), {textContent: t})));
  card.append(title, text);
  box.append(card);
  trapTab();
  await new Promise(done => {
    const choice = (label, act, more) => {
      const b = Object.assign(document.createElement('button'), {type: 'button', textContent: label});
      if (more) b.append(Object.assign(document.createElement('small'), {textContent: more}));
      b.onclick = () => {
        act();
        done();
      };
      card.append(b);
    };
    for (const c of choices) choice(...c);
    document.body.append(box);
    card.querySelector('button').focus();
  });
  box.remove();
}
