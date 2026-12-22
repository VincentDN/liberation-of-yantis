// LoYa (card S7): when a raid liberates a settlement, the island greets it with an epic victory song and a banner over the map.
// The last place to fall (the capital, Yantov, under the rule of yantov.js) is the moment Yantis is free: the ending (island/loya/ending.js) follows.
// A save from before 22 Dec 2026 may have a free capital and towns still held, or a free island that never saw its ending: both get it too.
// Called by map/campaign-ui.js around Partisan's readResults: the settlements whose owner turned 'resistance' are the freed ones.
// The song is an original Yantesian war-folk take (island/assets/audio/victory/); if the file is missing the banner shows alone.
// Coming back from the game page has no user gesture yet, so a blocked autoplay starts on the first click or key.
import {SETTLEMENTS, trueName} from 'pp/map/island.js';
import {waitingVolunteers} from 'pp/shared/campaign/territory.js';
import {cityState, leftLine} from './yantov.js';
import {districtById, districtIs} from './districts.js';
import {fade, resumeEnding, showEnding, yantisIsFree} from './ending.js';

const CAPITAL = 'kastro';
/** No place on the island is the occupier's: the campaign is won (W24). */
const islandFree = c => !SETTLEMENTS.some(s => (c.world.settlements[s.id]?.owner || s.faction) === 'invader');
const SONGS = ['pp/assets/audio/victory/khrapa-yantis.mp3']; // Khrapa Yantis take B (Vincent chose 8 Dec)
const VOLUME = 0.7;

/** The free districts of a city that is still held (W22), as entries of a freedSet. */
const districtsOf = c => (cityState(c).fallen ? [] : cityState(c).free.map(d => `${CAPITAL}/${d.id}`));
export const freedSet = c => new Set([...Object.entries(c.world.settlements || {}).filter(([, s]) => s?.owner === 'resistance').map(([id]) => id), ...districtsOf(c)]);

let audio = null;
function play() {
  const src = new URL(import.meta.resolve(SONGS[Math.floor(Math.random() * SONGS.length)])).href;
  audio?.pause();
  audio = new Audio(src);
  audio.volume = VOLUME;
  dispatchEvent(new CustomEvent('loya-song', {detail: audio})); // the island's music (music.js) makes room for it
  const start = () => audio.play().catch(() => {});
  audio.play().catch(() => {
    const once = () => (start(), removeEventListener('pointerdown', once), removeEventListener('keydown', once));
    addEventListener('pointerdown', once);
    addEventListener('keydown', once);
  });
  audio.addEventListener('error', () => {}); // no take shipped: the banner alone
}

/** What the banner says of a freed place: "Kastro is Yantov again." where the occupier had renamed it (YANTIS.md hook 5). */
export function freedLine(id) {
  const held = SETTLEMENTS.find(s => s.id === id)?.held;
  return held ? `${held} is ${trueName(id)} again.` : `${trueName(id)} is free.`;
}
/** Banner + song for the settlements freed since `before` (a freedSet taken before readResults). save: writes the campaign (the ending was seen). */
export function celebrate(c, before, save = () => {}) {
  resumeEnding(c, {save});
  const freed = [...freedSet(c)].filter(id => !before.has(id));
  if (!freed.length) {
    if (islandFree(c)) yantisIsFree(c, {save});
    return [];
  }
  const banner = document.createElement('div');
  banner.className = 'loya-victory';
  banner.setAttribute('role', 'status');
  const h = document.createElement('h2');
  const part = freed.map(id => districtById(id.split('/')[1])).find(Boolean); // W22: one district of Yantov, the battle goes on
  h.textContent = freed.map(id => (id.includes('/') ? `The ${part.name} ${districtIs(part)} free.` : freedLine(id))).join('\n');
  h.style.whiteSpace = 'pre-line'; // one place a line
  const p = document.createElement('p');
  p.textContent = part ? leftLine(cityState(c)) : 'The Resistance flag flies again. Yantis remembers.';
  const flag = new Image(); // the seahorse flag (YANTIS.md hook 15)
  flag.src = new URL(import.meta.resolve('pp/assets/textures/yantis-flag.png')).href;
  flag.alt = '';
  banner.append(flag, h, p);
  const waiting = waitingVolunteers(c).filter(w => freed.includes(w.id)); // W17: the people of a freed place ask to join
  if (waiting.length) {
    const v = document.createElement('p');
    v.className = 'loya-victory-volunteers';
    v.textContent = `Volunteers are waiting in ${waiting.map(w => w.name).join(' and ')}.`;
    banner.append(v);
  }
  document.body.append(banner);
  setTimeout(() => banner.classList.add('out'), 9000);
  setTimeout(() => banner.remove(), 10500);
  play();
  if (islandFree(c)) yantisIsFree(c, {save, hush: s => audio && fade(audio, s)});
  return freed;
}

// island.html#end: the ending of the campaign in the save, as it stands; nothing is marked
export const endingAsked = c => location.hash === '#end' && setTimeout(() => showEnding(c, {onClose: () => history.replaceState(null, '', location.pathname)}), 1500);
