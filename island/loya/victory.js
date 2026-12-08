// LoYa (card S7): when a raid liberates a settlement, the island greets it with an epic victory song and a banner over the map.
// Freeing the capital (Kastro) opens the end screen (island/loya/endscreen.js); island.html#end opens it directly.
// Called by map/campaign-ui.js around Partisan's readResults: the settlements whose owner turned 'resistance' are the freed ones.
// The song is an original Yantesian war-folk take (island/assets/audio/victory/); if the file is missing the banner shows alone.
// Coming back from the game page has no user gesture yet, so a blocked autoplay starts on the first click or key.
import {showEnd} from './endscreen.js';

const CAPITAL = 'kastro'; // freeing the capital wins the campaign: the end screen (S9) follows the banner
const SONGS = ['pp/assets/audio/victory/groma-yantis-a.mp3', 'pp/assets/audio/victory/groma-yantis-b.mp3'];
const VOLUME = 0.7;

export const freedSet = c => new Set(Object.entries(c.world.settlements || {}).filter(([, s]) => s?.owner === 'resistance').map(([id]) => id));

let audio = null;
function play() {
  const src = new URL(import.meta.resolve(SONGS[Math.floor(Math.random() * SONGS.length)])).href;
  audio?.pause();
  audio = new Audio(src);
  audio.volume = VOLUME;
  const start = () => audio.play().catch(() => {});
  audio.play().catch(() => {
    const once = () => (start(), removeEventListener('pointerdown', once), removeEventListener('keydown', once));
    addEventListener('pointerdown', once);
    addEventListener('keydown', once);
  });
  audio.addEventListener('error', () => {}); // no take shipped: the banner alone
}

/** Banner + song for the settlements freed since `before` (a freedSet taken before readResults). */
export function celebrate(c, before, names) {
  const freed = [...freedSet(c)].filter(id => !before.has(id));
  if (!freed.length) return [];
  const banner = document.createElement('div');
  banner.className = 'loya-victory';
  banner.setAttribute('role', 'status');
  const h = document.createElement('h2');
  h.textContent = `${freed.map(id => names[id] || id).join(' and ')} ${freed.length > 1 ? 'are' : 'is'} free`;
  const p = document.createElement('p');
  p.textContent = 'The Resistance flag flies again. Yantis remembers.';
  banner.append(h, p);
  document.body.append(banner);
  setTimeout(() => banner.classList.add('out'), 9000);
  setTimeout(() => banner.remove(), 10500);
  play();
  if (freed.includes(CAPITAL)) setTimeout(() => showEnd(), 6000);
  return freed;
}

if (location.hash === '#end') setTimeout(() => showEnd({onBack: () => history.replaceState(null, '', location.pathname)}), 1500);
