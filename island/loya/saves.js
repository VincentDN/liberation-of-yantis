// LoYa: saves to go back to (Vincent 23 Dec 2026: "I assume we have a multiple save system so you can fall back"). Beside the one campaign that
// is played, this browser keeps copies of it: the player's own (OWN of them, from Rebel band) and copies the game makes by itself, before every
// raid, every morning and before the campaign is replaced (KEEP of each, the oldest goes). Going back puts the copy in the campaign's place and
// keeps what was there as a copy too, so nobody loses a campaign by looking. The hideout's stash is not part of a campaign and stays as it is.
// Storage: `<key>-saves` is the list [{id, kind, name, day, hour, fighters, freed, at}], `<key>-save-<id>` the campaign's text. When storage is
// full the campaign's own write goes first and the oldest copies the game made give way (makeRoom, called by shared/campaign/store.js).
// Pure: a storage is handed in, no DOM. The screens: save-rescue.js (questions), defeat.js (a lost campaign).
import {CAMPAIGN_KEY} from 'pp/shared/campaign/state.js';

/** How many of the player's own are kept: a seventh asks to delete one first. */
export const OWN = 6;
/** How many of each kind the game makes are kept. */
export const KEEP = {raid: 3, day: 5, back: 2};

const listKey = key => `${key}-saves`,
  textKey = (key, id) => `${key}-save-${id}`;
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const good = s =>
  isObj(s) && typeof s.id === 'string' && (s.kind === 'own' || s.kind in KEEP) && typeof s.name === 'string' && [s.day, s.hour, s.fighters, s.freed, s.at].every(Number.isFinite);

/** The saves, newest first; what is broken or has lost its text is left out. */
export function savesIn(storage, key = CAMPAIGN_KEY) {
  try {
    const list = JSON.parse(storage.getItem(listKey(key)) || '[]');
    return Array.isArray(list) ? list.filter(s => good(s) && storage.getItem(textKey(key, s.id)) !== null) : [];
  } catch {
    return [];
  }
}
/** The campaign's text in a save, or null. */
export function saveText(storage, id, key = CAMPAIGN_KEY) {
  try {
    return storage.getItem(textKey(key, id));
  } catch {
    return null;
  }
}
function drop(storage, key, list, gone) {
  storage.setItem(listKey(key), JSON.stringify(list.filter(s => !gone.includes(s))));
  for (const s of gone) storage.removeItem(textKey(key, s.id));
}
/** Delete one. */
export function dropSave(storage, id, key = CAMPAIGN_KEY) {
  const list = savesIn(storage, key),
    s = list.find(s => s.id === id);
  if (s) drop(storage, key, list, [s]);
  return !!s;
}
/** Storage is full: the oldest copy the game made by itself goes. False when there is none; the player's own are never touched. */
export function makeRoom(storage, key = CAMPAIGN_KEY) {
  try {
    const list = savesIn(storage, key),
      last = list.findLast(s => s.kind !== 'own');
    if (!last) return false;
    storage.removeItem(textKey(key, last.id)); // first: the list may need the room
    drop(storage, key, list, [last]);
    return true;
  } catch {
    return false;
  }
}
/**
 * Keep a copy of the campaign. kind: 'own' or one of KEEP; name: "Before the raid on Marezha"; about: {fighters, freed}. Returns its entry, or
 * null: a lost campaign, no room, or six of the player's own already.
 */
export function keepSave(storage, c, {kind, name, about, now = Date.now(), key = CAMPAIGN_KEY}) {
  if (!storage || c.lost || (kind === 'own' && savesIn(storage, key).filter(s => s.kind === 'own').length >= OWN)) return null;
  const {day, hour} = c.world.clock,
    text = JSON.stringify(c);
  let n = 0;
  while (saveText(storage, `${now}-${n}`, key) !== null) n++;
  const entry = {id: `${now}-${n}`, kind, name, day, hour, ...about, at: now};
  for (;;)
    try {
      storage.setItem(textKey(key, entry.id), text);
      const list = [entry, ...savesIn(storage, key).filter(s => s.id !== entry.id)],
        same = list.filter(s => s.kind === kind);
      drop(storage, key, list, kind === 'own' ? [] : same.slice(KEEP[kind]));
      return entry;
    } catch {
      try {
        storage.removeItem(textKey(key, entry.id));
      } catch {}
      if (!makeRoom(storage, key)) return null;
    }
}
/** Is this morning kept already? The newest morning says so (a campaign that went back has its mornings again). */
export const dayKept = (storage, c, key = CAMPAIGN_KEY) => savesIn(storage, key).find(s => s.kind === 'day')?.day === c.world.clock.day;

const clock = h => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
const count = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`;
/** "Day 12, 10:00". */
export const saveWhen = s => `Day ${s.day}, ${clock(s.hour)}`;
/** "Before the raid on Marezha. 11 fighters, 2 places freed." */
export const saveLine = s => `${s.name}. ${count(s.fighters, 'fighter')}, ${s.freed ? count(s.freed, 'place') : 'no places'} freed.`;
