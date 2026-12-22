// LoYa: the songs of the radios and the order they come in, one list for both pages: the game's menu radio, range radio and after-raid
// screens (EFC_TUNES by build.py; src/efc/46-efc-music.js) and the island's music (island/loya/music.js). Files: assets/music/<id>.ogg.
// S48 (Vincent, 11 Dec 2026: "about forty percent of them have lyrics", the rest quiet guitar or gentle Balkan folk): 2 sung songs in every
// 5, never two sung in a row; the sung ones change song each time, the instrumentals run through all of them before one comes back.
// Vincent, 22 Dec 2026: always something playing between raids, sad songs after a death, happy songs after a success (MOODS).
export const SONGS = {
  sung: [
    ['radio-yantis-a', 'radio-yantis-b', 'radio-yantis-c'], // takes of the anthem
    ['radio-lailo-a', 'radio-lailo-b'], // the lament (the war song Groma Yantis is out: too aggressive, Vincent 21 Dec)
  ],
  plain: [
    'folk-caravan', 'folk-settlement', 'folk-scavenger', 'folk-three-guitars', 'folk-prelude', 'folk-river', // guitar
    'folk-accordion', 'folk-ballad', 'folk-mandolin', // Balkan folk
  ],
  pattern: [0, 0, 1, 0, 1], // 1: sung
};
/** After a raid: the first song is one of `sung`, the next AFTER ones are from `plain`, then the usual mix goes on. Sorted by the key each piece
 *  was measured in: minor ones are sad, major and quick ones happy. */
export const MOODS = {
  sad: {sung: ['radio-lailo-a'], plain: ['folk-scavenger', 'folk-prelude', 'folk-ballad', 'folk-river', 'folk-three-guitars']},
  happy: {sung: ['radio-yantis-b', 'radio-yantis-c'], plain: ['folk-accordion', 'folk-settlement', 'folk-caravan', 'folk-mandolin']},
};
export const AFTER = 2;
/** The takes with the singer missing, after a fighter fell (src/efc/46b-efc-loya-missing-voice.js): as long as the full ones. */
export const VOICELESS = {yantis: 'radio-yantis-missing', lailo: 'radio-lailo-missing'};
export const voicelessOf = id => VOICELESS[/^radio-(yantis|lailo)-/.exec(id || '')?.[1]] || '';

const any = a => a[Math.floor(Math.random() * a.length)];
const without = (a, id) => (a.some(x => x !== id) ? a.filter(x => x !== id) : a);
export const isSung = id => SONGS.sung.some(takes => takes.includes(id));
/** Where a radio is in the list. mood: '' or a key of MOODS; left: how many of its instrumentals are still to come. */
export const newMix = () => ({at: -1, bag: [], song: -1, mood: '', left: 0});

/** A raid is over: the first song of that mood ('' when none of its files is there). '' as mood: back to the usual mix. */
export function startMood(mix, mood, has) {
  const M = MOODS[mood];
  mix.mood = M ? mood : '';
  mix.left = M ? AFTER : 0;
  if (!M) return '';
  const id = any(M.sung.filter(has)) || nextSong(mix, '', has);
  if (isSung(id)) mix.song = SONGS.sung.findIndex(takes => takes.includes(id));
  return id;
}
/** The song after `prev` ('' for none); has(id): is the file there? '' when no song file is. */
export function nextSong(mix, prev, has) {
  const S = SONGS,
    sung = S.sung.map(takes => takes.filter(has)),
    plain = S.plain.filter(has);
  const fromBag = ids => {
    mix.bag = mix.bag.filter(id => plain.includes(id));
    if (!mix.bag.length) mix.bag = plain.slice();
    const fresh = mix.bag.filter(id => ids.includes(id)),
      id = any(without(fresh.length ? fresh : ids, prev));
    mix.bag = mix.bag.filter(x => x !== id);
    return id;
  };
  if (mix.left > 0) {
    mix.left--;
    const ids = plain.filter(id => MOODS[mix.mood]?.plain.includes(id));
    if (ids.length) return fromBag(ids);
  }
  const now = sung.findIndex(takes => takes.includes(prev));
  if (now >= 0) mix.song = now;
  if (mix.at < 0) mix.at = !prev || now >= 0 ? 0 : 1; // the first one follows on from the song the player came in on
  let voice = S.pattern[mix.at] === 1;
  mix.at = (mix.at + 1) % S.pattern.length;
  if (voice && now >= 0) voice = false; // a sung song came in from outside the pattern (the visit's song)
  const songs = sung.map((_, i) => i).filter(i => sung[i].length);
  if (songs.length && (voice || !plain.length)) {
    mix.song = any(without(songs, mix.song));
    return any(without(sung[mix.song], prev));
  }
  return plain.length ? fromBag(plain) : '';
}
