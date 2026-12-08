// Audio settings: defaults, load/save in localStorage, and the settings panel (mute, master and four bus volumes, captions).
export const AUDIO_KEY = 'loya-audio-v1';
export const DEFAULTS = { muted: false, master: 0.8, sfx: 0.9, voice: 0.9, music: 0.6, ui: 0.7, captions: true };
const LABELS = { master: 'Master', sfx: 'Effects', voice: 'Voices', music: 'Music', ui: 'Interface' };

/* Pure: settings merged over the defaults, every volume clamped to 0..1 */
export function normalise(s) {
  const out = { ...DEFAULTS };
  if (s && typeof s === 'object') {
    for (const k of Object.keys(LABELS)) if (Number.isFinite(+s[k])) out[k] = Math.min(1, Math.max(0, +s[k]));
    if (typeof s.muted === 'boolean') out.muted = s.muted;
    if (typeof s.captions === 'boolean') out.captions = s.captions;
  }
  return out;
}

export function loadAudioSettings(storage) {
  try { return normalise(JSON.parse(storage?.getItem(AUDIO_KEY) || 'null')); } catch { return normalise(null); }
}

export function saveAudioSettings(storage, s) {
  try { storage?.setItem(AUDIO_KEY, JSON.stringify(normalise(s))); } catch { /* private mode: keep it for this session only */ }
}

/**
 * Builds the audio settings panel in `container`. `api` = { get() -> settings, set(partial) } (audio.js passes its own).
 * Returns the panel element. Every control is a native input, so it works with the keyboard and shows focus.
 */
export function buildAudioPanel(container, api) {
  const s = api.get();
  const panel = document.createElement('fieldset');
  panel.className = 'audio-panel';
  panel.innerHTML = '<legend>Sound</legend>';
  const row = (label, input) => {
    const l = document.createElement('label');
    l.className = 'audio-row';
    const span = document.createElement('span');
    span.textContent = label;
    l.append(span, input);
    panel.appendChild(l);
    return input;
  };
  const check = (label, key) => {
    const c = document.createElement('input');
    c.type = 'checkbox'; c.checked = !!s[key]; c.name = 'audio-' + key;
    c.addEventListener('change', () => api.set({ [key]: c.checked }));
    return row(label, c);
  };
  check('Mute all', 'muted');
  for (const [key, label] of Object.entries(LABELS)) {
    const r = document.createElement('input');
    r.type = 'range'; r.min = '0'; r.max = '100'; r.step = '5'; r.value = String(Math.round(s[key] * 100)); r.name = 'audio-' + key;
    r.setAttribute('aria-label', label + ' volume');
    const out = document.createElement('output');
    out.textContent = r.value;
    r.addEventListener('input', () => { out.textContent = r.value; api.set({ [key]: +r.value / 100 }); });
    row(label, r).after(out);
  }
  check('Captions for enemy voices', 'captions');
  container.appendChild(panel);
  return panel;
}
