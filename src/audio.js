// Audio lane entry: initAudio(settings) builds the mixer (sfx, voice, music, ui buses) and wires every sound to events; core calls it once.
import { A, BUSES, createGraph, setFiles, setListener, syncListener, sliderGain, loadPack } from './audio-core.js';
import { loadAudioSettings, saveAudioSettings, normalise, buildAudioPanel } from './audio-settings.js';
import { wireGuns } from './audio-guns.js';
import { wireWorld } from './audio-world.js';
import { wireVoice, setCaptions } from './audio-voice.js';
import { wireMusic } from './audio-music.js';

const store = () => (typeof localStorage !== 'undefined' ? localStorage : null);
let S = normalise(null), started = false;

function apply() {
  if (!A.ctx) return;
  const t = A.ctx.currentTime;
  A.master.gain.setTargetAtTime(S.muted ? 0 : sliderGain(S.master), t, 0.03);
  for (const b of BUSES) A.bus[b].gain.setTargetAtTime(sliderGain(S[b]), t, 0.03);
  setCaptions(S.captions);
}

/**
 * Starts audio once. settings: optional overrides of the saved settings ({ muted, master, sfx, voice, music, ui, captions }).
 * opts.camera: the listener (any object with matrixWorld); can also be set later with setListener. opts.base: URL prefix.
 * Resolves when the manifest is in and the UI pack is decoded; the game never waits on it.
 */
export async function initAudio(settings = {}, opts = {}) {
  S = normalise({ ...loadAudioSettings(store()), ...(settings || {}) });
  if (opts.camera) setListener(opts.camera);
  if (started) { apply(); return; }
  started = true;
  if (!createGraph(opts.base || '')) return;
  apply();
  wireGuns(); wireWorld(); wireVoice(); wireMusic();
  const tick = () => { syncListener(); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  try {
    const r = await fetch((opts.base || '') + 'data/audio.json');
    setFiles(await r.json());
  } catch (e) {
    A.log.push('manifest: ' + e.message);
    return;
  }
  await loadPack('ui');
  // Gun, body and voice packs (about 3 MB) load in the background after the first frame; music streams when it plays.
  setTimeout(() => { loadPack('gun'); loadPack('body'); loadPack('voice'); }, 1500);
}

/** bus = 'master' | 'sfx' | 'voice' | 'music' | 'ui'; v = 0..1. Saved. */
export function setVolume(bus, v) {
  if (bus !== 'master' && !BUSES.includes(bus)) return;
  S = normalise({ ...S, [bus]: v });
  saveAudioSettings(store(), S);
  apply();
}

/** Mutes or unmutes everything. Saved. */
export function mute(on) {
  S = normalise({ ...S, muted: !!on });
  saveAudioSettings(store(), S);
  apply();
}

export function audioSettings() { return { ...S }; }

/** Adds the sound settings panel (mute, volumes, captions) to a container, e.g. core's settings screen. */
export function openAudioSettings(container) {
  return buildAudioPanel(container, {
    get: () => ({ ...S }),
    set: (p) => { S = normalise({ ...S, ...p }); saveAudioSettings(store(), S); apply(); },
  });
}

/** Debug view for tests and the console: context state, loaded packs, last sounds played */
export function audioDebug() {
  return { state: A.ctx?.state || 'none', packs: [...A.packs.keys()], buffers: A.buffers.size, log: [...A.log], settings: { ...S } };
}

export { setListener };
