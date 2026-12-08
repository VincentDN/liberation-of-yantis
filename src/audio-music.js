// Music from events, streamed one file at a time (never preloaded): menu theme, raid bed, stings, the Yantis anthem when a region is
// freed or the island is won, and the lament when a rebel is lost.
import { on } from './events.js';
import { A, FILES } from './audio-core.js';

/* Level of each piece on the music bus, and whether it loops */
export const PIECES = {
  menu: { gain: 0.55, loop: true }, raid_bed: { gain: 0.32, loop: true }, anthem: { gain: 0.8, loop: false },
  lament: { gain: 0.7, loop: false }, sting_extracted: { gain: 0.8 }, sting_killed: { gain: 0.8 }, sting_extract_start: { gain: 0.6 },
};

/* Pure: what should play on a screen ('title' | 'overworld' | 'operator' | 'raid' | 'debrief' | 'end' | 'range'); null = silence */
export function pieceFor(screen) {
  return { title: 'menu', overworld: 'menu', operator: 'menu', raid: 'raid_bed', debrief: null, end: 'anthem', range: null }[screen] ?? null;
}

const M = { cur: null, key: null, holdUntil: 0, wanted: 'menu' };

function makeEl(key) {
  const el = new Audio(A.base + FILES.music[key]);
  el.crossOrigin = 'anonymous';
  el.preload = 'auto';
  el.loop = !!PIECES[key]?.loop;
  const g = A.ctx.createGain();
  g.gain.value = 0;
  A.ctx.createMediaElementSource(el).connect(g).connect(A.bus.music);
  return { el, g, key };
}

function fadeOut(p, s = 1.2) {
  if (!p) return;
  const t = A.ctx.currentTime;
  p.g.gain.cancelScheduledValues(t);
  p.g.gain.setValueAtTime(p.g.gain.value, t);
  p.g.gain.linearRampToValueAtTime(0, t + s);
  p.gone = true;
  setTimeout(() => { p.el.pause(); p.el.removeAttribute('src'); p.el.load(); }, s * 1000 + 100);
}

/** Crossfades to piece `key` (null = silence). A held piece (anthem, lament, sting) plays out before the wanted one returns. */
export function playMusic(key, { hold = false, fade = 1.2 } = {}) {
  if (!A.ctx || typeof Audio === 'undefined') return;
  if (!hold) {
    M.wanted = key;
    if (performance.now() < M.holdUntil) return;
  }
  if (M.key === key && M.cur && !M.cur.el.paused) return;
  fadeOut(M.cur, fade);
  M.cur = null; M.key = key;
  if (!key || !FILES.music[key]) return;
  const p = (M.cur = makeEl(key)), t = A.ctx.currentTime;
  p.g.gain.setValueAtTime(0, t);
  p.g.gain.linearRampToValueAtTime(PIECES[key]?.gain ?? 0.6, t + fade);
  p.el.play().catch(() => { M.key = null; }); // autoplay not yet allowed: the next gesture retries via wanted
  if (hold) {
    M.holdUntil = Infinity;
    const done = () => { if (p.gone || M.cur !== p) return; M.holdUntil = 0; M.key = null; playMusic(M.wanted); };
    p.el.addEventListener('ended', done, { once: true });
    p.el.addEventListener('error', done, { once: true });
  }
}

/** Stops a held piece early (e.g. a raid starts during the anthem) */
function release() { M.holdUntil = 0; }

let lastLament = 0;
function lament() {
  if (performance.now() - lastLament < 15000) return;
  lastLament = performance.now();
  playMusic('lament', { hold: true, fade: 2.5 });
}

export function musicState() { return { playing: M.key, wanted: M.wanted, held: M.holdUntil > performance.now() }; }

export function wireMusic() {
  on('screen', (e) => { if (e.name === 'raid' || e.name === 'range') release(); playMusic(pieceFor(e.name)); });
  on('raid:start', () => { release(); playMusic('raid_bed'); });
  on('raid:end', (e) => {
    release();
    M.wanted = 'menu';
    playMusic(e.outcome === 'extracted' ? 'sting_extracted' : 'sting_killed', { hold: true, fade: 0.2 });
  });
  on('extract:near', () => { if (M.key === 'raid_bed') playMusic('sting_extract_start', { hold: true, fade: 0.5 }); });
  on('region:freed', () => { release(); playMusic('anthem', { hold: true, fade: 2 }); });
  on('campaign:won', () => { release(); playMusic('anthem', { hold: true, fade: 2 }); });
  // The campaign fires rebel:lost from applyRaid after a killed or timed-out raid (rebels are wounded, never gone for good in the
  // demo); the lament follows the sting rather than cutting it.
  on('rebel:lost', () => setTimeout(lament, 3500));
  on('campaign:lost', () => { release(); playMusic('sting_killed', { hold: true, fade: 0.2 }); setTimeout(lament, 3500); });
  // Browsers start audio only after a gesture: try the wanted piece on the first one
  if (typeof window !== 'undefined') {
    const kick = () => { if (!M.key || (M.cur && M.cur.el.paused)) { M.key = null; playMusic(M.wanted); } };
    for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, kick, { capture: true });
  }
}
