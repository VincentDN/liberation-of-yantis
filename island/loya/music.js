// LoYa: the island's music. There is always a song playing on the map (Vincent, 22 Dec 2026: "always something playing" between raids); it
// comes from the list both pages share (songs.js). A song that ends is followed by the next one a breath later.
// - Coming from the game (sessionStorage 'loya-music' = {id, url, at, t, vol, mood, left}, written by 90-efc-loya-bridge.js), the song that was
//   playing there goes on from where it was, through the narrow band of the game's "carried" radio (56-efc-bench-radio.js: 480 Hz to
//   2.7 kHz) until the map is up, then opens to full sound (Vincent 9 Dec: the intro music must carry into the campaign). mood and left: after
//   a raid the next songs are sad or happy ones. Leaving for the game, the song is handed back the same way.
// - The level is the game's Music x Volume (localStorage 'loya-volume'); "Music on / off" in the time bar stops it here.
// - It steps aside for the victory song and the ending ('loya-song'), and while the tab or window is away, as on the game page (S6).
// A browser blocks sound on a page nobody has touched yet: then it starts on the first click or key press.
import {SONGS, MOODS, newMix, nextSong, voicelessOf} from './songs.js';

const KEY = 'loya-music',
  VOLUME_KEY = 'loya-volume',
  MISSING_KEY = 'loya-missing-voice', // raids left without the fallen singer (src/efc/46b-efc-loya-missing-voice.js)
  OFF_KEY = 'loya-island-music'; // 'off' when switched off here
const LEVEL = 0.75, // of the game's Music x Volume
  OPEN_S = 3, // seconds to open the radio band to full sound once the map is up
  GAP_S = 1.5, // between two songs
  FADE_S = 0.8;

const read = (store, key) => {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
};
const parse = s => {
  try {
    return JSON.parse(s || 'null');
  } catch {
    return null;
  }
};
const table = parse(document.querySelector('meta[name="efc-music"]')?.content); // build.py writes the addresses into the page
const has = id => !table || !!table[id];
const urlOf = id => (table ? table[id] : `assets/music/${id}.ogg`);
const songUrl = id => urlOf((Number(read(localStorage, MISSING_KEY)) > 0 && has(voicelessOf(id)) && voicelessOf(id)) || id);

let carry = parse(read(sessionStorage, KEY));
try {
  sessionStorage.removeItem(KEY);
} catch {
  /* storage unavailable */
}
if (!carry || Date.now() - (carry.t || 0) > 60000) carry = null;

const clamp01 = v => Math.max(0, Math.min(1, v));
const volume = () => {
  const saved = parse(read(localStorage, VOLUME_KEY));
  return clamp01(Number.isFinite(saved) ? saved : Number.isFinite(carry?.vol) ? carry.vol : 0.4);
};
const mix = newMix();
if (carry && Object.hasOwn(MOODS, carry.mood || '')) Object.assign(mix, {mood: carry.mood, left: Math.min(9, carry.left | 0)});

const audio = new Audio();
audio.preload = 'auto';
let id = '',
  url = '',
  ctx = null,
  gain = null,
  hp = null,
  lp = null,
  level = -1,
  away = false,
  failed = 0,
  gap = 0,
  on = read(localStorage, OFF_KEY) !== 'off';
const others = new Set();

// another song of the page (victory.js, ending.js say so with a 'loya-song' event): the music makes room while it plays
addEventListener('loya-song', e => others.add(e.detail));
const otherPlaying = () => [...others].some(a => !a.paused && !a.ended) || !!document.querySelector('.loya-end');
const wanted = () => on && !away && volume() > 0.01 && !otherPlaying();

function tune(next, address, at = 0) {
  if (!next && !address) return;
  id = next;
  url = address || songUrl(next);
  audio.src = url;
  if (at > 0) {
    const t0 = performance.now(); // the time the file takes to open counts too: the song went on
    audio.addEventListener('loadedmetadata', () => {
      const to = at + (performance.now() - t0) / 1000;
      if (to < audio.duration - 1) audio.currentTime = to;
    }, {once: true});
  }
}
const next = () => tune(nextSong(mix, id, has));

function graph() {
  if (ctx) return;
  try {
    ctx = new AudioContext();
    hp = ctx.createBiquadFilter();
    lp = ctx.createBiquadFilter();
    gain = ctx.createGain();
    hp.type = 'highpass';
    lp.type = 'lowpass';
    hp.frequency.value = open ? 20 : 480;
    lp.frequency.value = open ? 20000 : 2700;
    gain.gain.value = 0;
    ctx.createMediaElementSource(audio).connect(hp).connect(lp).connect(gain).connect(ctx.destination);
  } catch {
    gain = null; // no audio graph: the element plays by itself
  }
}
function setLevel(v) {
  if (v === level) return;
  level = v;
  if (gain) gain.gain.setTargetAtTime(v, ctx.currentTime, FADE_S / 3);
  else audio.volume = v;
}
let open = !carry?.id; // the band is open unless a song comes in from the game's radio
function openBand() {
  open = true;
  if (!gain) return;
  hp.frequency.setTargetAtTime(20, ctx.currentTime, OPEN_S / 3);
  lp.frequency.setTargetAtTime(20000, ctx.currentTime, OPEN_S / 3);
}

let starting = false,
  quietAt = 0;
function start() {
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
  if (!audio.paused || starting || !url) return;
  starting = true;
  audio.play().then(() => (failed = 0), () => {}).finally(() => (starting = false)); // refused before a touch: asked again
}
/** Four times a second: play or make room, and the next song when one is over. */
function step() {
  if (!wanted()) {
    setLevel(0);
    quietAt ||= performance.now();
    if (!audio.paused && performance.now() - quietAt > FADE_S * 1000) audio.pause();
    return;
  }
  quietAt = 0;
  if (gap) {
    if (performance.now() < gap) return;
    gap = 0;
    next();
  }
  graph();
  setLevel(LEVEL * volume());
  start();
}
audio.addEventListener('ended', () => (gap = performance.now() + GAP_S * 1000));
audio.addEventListener('error', () => {
  if (url && ++failed < 4) gap = performance.now() + 500; // a file that is not there: the next song
  else url = '';
});

if (carry?.id && (carry.url || has(carry.id))) tune(carry.id, carry.url, (carry.at || 0) + (Date.now() - (carry.t || 0)) / 1000);
else tune(nextSong(mix, '', has));
step();
setInterval(step, 250);
for (const e of ['pointerdown', 'keydown']) addEventListener(e, step, true);

// the map is up when the loading cover hides: the song opens up from the radio band and plays on
const cover = document.getElementById('loading');
if (!cover || cover.hidden) setTimeout(openBand, 3000);
else {
  const mo = new MutationObserver(() => cover.hidden && (mo.disconnect(), openBand()));
  mo.observe(cover, {attributes: true, attributeFilter: ['hidden']});
}

// away: another tab or window
const look = gone => () => {
  away = gone || document.hidden;
  step();
};
addEventListener('blur', look(true));
addEventListener('focus', look(false));
document.addEventListener('visibilitychange', () => look(document.hidden)());

// back to the game: it takes the song over while the operation loads (90-efc-loya-bridge.js)
addEventListener('pagehide', () => {
  if (!audio.paused && id) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({id, url, at: audio.currentTime, t: Date.now(), vol: volume(), mood: mix.mood, left: mix.left}));
    } catch {
      /* storage unavailable */
    }
  }
  audio.pause();
});

// the switch, beside the map's ambience
const button = document.createElement('button');
button.id = 'campaign-music';
button.type = 'button';
const label = () => {
  button.textContent = on ? 'Music on' : 'Music off';
  button.setAttribute('aria-pressed', String(on));
};
button.onclick = () => {
  on = !on;
  try {
    localStorage.setItem(OFF_KEY, on ? 'on' : 'off');
  } catch {
    /* storage unavailable: until the page is left */
  }
  label();
  step();
};
label();
document.querySelector('.timebar')?.append(button);

/** For the tests. */
export const musicState = () => ({id, url, playing: !audio.paused, at: audio.currentTime, level, open, on, mood: mix.mood, left: mix.left, audio});
