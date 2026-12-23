/* LoYa difficulty (roadmap A3, A4; Vincent 11 Dec): enemy AI presets Easy, Casual, Gamer Dad, Skynet in Settings (Game tab, never a
   dev menu), plus detailed AI sliders that the presets fill in. Ported from Claudov's bot table DIFF (07-bots.js: Recrue, Régulier,
   Vétéran become Easy, Casual, Gamer Dad; Skynet is a new fourth row past Vétéran). Settings.difficulty stays the base preset index;
   Settings.efcAiPreset is '0'..'3' or 'custom'; the sliders are Settings.efcAi_<knob>. botDiff() reads efcAiDiff(b) in solo: the
   player's row, or for an elite Warden one step above it. Knobs without a slider (lag, flinch, flair, spin, startle) follow the base. */
const EFC_AI_NAMES = ['Easy', 'Casual', 'Gamer Dad', 'Skynet 💀'];
const EFC_AI_HINTS = [
  'Slow reactions and loose aim, to learn the island.',
  'A fair opponent who aims and reacts like an average player.',
  'Quick reactions and accurate fire. They jump, slide and flank like real players.',
  'Merciless: near-instant reactions, tight aim, they hunt you down and do not forget.',
];
DIFF.push({ name: 'Skynet', react: [0.1, 0.18], err: 0.035, settle: 0.45, head: 0.22, turn: 9, dmg: 1.15, nade: 1.0, see: 1.35, lag: 0.06, flinch: 0.5, tokens: 4, mem: 9, flair: 1.15, chase: 25, spin: 7, startle: [0.15, 0.25] });
DIFF.forEach((d, i) => { d.name = EFC_AI_NAMES[i].replace(' 💀', ''); });
for (let i = 0; i < EFC_AI_HINTS.length; i++) DIFF_HINT[i] = EFC_AI_HINTS[i];
/* Sliders: [knob, label (hint), min, max, step, format, read from a DIFF row, write into a resolved row] */
const efcAiPct = (v) => Math.round(v * 100) + ' %';
const EFC_AI_KNOBS = [
  ['react', 'Reaction time (seconds from spotting you to the first shot)', 0.05, 1, 0.01, (v) => v.toFixed(2) + ' s', (d) => d.react[0], (o, v, d) => { o.react = [v, v * d.react[1] / d.react[0]]; }],
  ['err', 'Aim error (how far their shots drift, at 10 m)', 0.02, 0.15, 0.005, (v) => Math.round(v * 1000) + ' cm', (d) => d.err],
  ['settle', 'Aim settle time (seconds for their aim to tighten on you)', 0.2, 2.5, 0.05, (v) => v.toFixed(2) + ' s', (d) => d.settle],
  ['head', 'Headshot chance', 0, 0.4, 0.01, efcAiPct, (d) => d.head],
  ['dmg', 'Damage to you', 0.4, 1.5, 0.05, efcAiPct, (d) => d.dmg],
  ['tokens', 'Enemies aiming at you at once (the rest lay suppressing fire)', 1, 6, 1, (v) => String(v), (d) => d.tokens],
  ['nade', 'Grenade use', 0, 1, 0.05, efcAiPct, (d) => d.nade],
  ['see', 'Spotting speed', 0.3, 1.8, 0.05, efcAiPct, (d) => d.see],
  ['mem', 'Memory (seconds they keep looking where they last saw you)', 1, 15, 0.5, (v) => v.toFixed(1) + ' s', (d) => d.mem],
  ['chase', 'Chase time (seconds they hunt you after you break contact)', 4, 40, 1, (v) => v + ' s', (d) => d.chase],
  ['turn', 'Turn speed', 2, 12, 0.2, (v) => Math.round((v / DIFF[2].turn) * 100) + ' %', (d) => d.turn],
];
const EFC_AI = { solo: null, elite: null };
function efcAiBase() { return clamp(Settings.difficulty | 0, 0, DIFF.length - 1); }
/* Fill the sliders from preset i */
function efcAiFill(i) { for (const k of EFC_AI_KNOBS) Settings['efcAi_' + k[0]] = k[6](DIFF[i]); }
/* Resolve the player's row and the elite row (one step above) from the settings; called on load and on every change */
function efcAiResolve() {
  const b = efcAiBase(), up = Math.min(b + 1, DIFF.length - 1);
  if (Settings.efcAiPreset !== 'custom') { EFC_AI.solo = DIFF[b]; EFC_AI.elite = DIFF[up]; return; }
  const row = (shift) => {
    const D = DIFF[b], U = DIFF[up], o = { ...D, name: 'Custom' };
    for (const k of EFC_AI_KNOBS) {
      let v = Number(Settings['efcAi_' + k[0]]);
      if (!isFinite(v)) v = k[6](D);
      if (shift) v += k[6](U) - k[6](D); // elite: the same step as from the base preset to the next one
      v = clamp(v, k[0] === 'turn' ? 1 : 0.001, 99);
      if (k[0] === 'tokens') v = Math.max(1, Math.round(v));
      if (k[7]) k[7](o, v, D); else o[k[0]] = v;
    }
    return o;
  };
  EFC_AI.solo = row(false); EFC_AI.elite = row(true);
}
/* botDiff hook (07-bots.js): solo only; online keeps the host's lobby row */
function efcAiDiff(b) {
  if (!EFC_AI.solo) efcAiResolve();
  return b && b.efcElite && efcRaidMode() ? EFC_AI.elite : EFC_AI.solo;
}
function efcAiPresetPick() {
  const p = Settings.efcAiPreset;
  if (p !== 'custom') { Settings.difficulty = clamp(p | 0, 0, DIFF.length - 1); efcAiFill(Settings.difficulty); }
  efcAiResolve(); saveSettings();
}
function efcAiSliderMoved() { Settings.efcAiPreset = 'custom'; efcAiResolve(); saveSettings(); }
function efcAiReset() { Settings.efcAiPreset = String(efcAiBase()); efcAiFill(efcAiBase()); efcAiResolve(); saveSettings(); syncOptions(); if (typeof sfxUi === 'function') sfxUi('click'); }
/* First run or older save: the preset follows Settings.difficulty, the sliders follow the preset */
if (Settings.efcAiPreset === undefined || (Settings.efcAiPreset !== 'custom' && !(Settings.efcAiPreset in DIFF))) Settings.efcAiPreset = String(efcAiBase());
for (const k of EFC_AI_KNOBS) if (!isFinite(Number(Settings['efcAi_' + k[0]]))) Settings['efcAi_' + k[0]] = k[6](DIFF[efcAiBase()]);
efcAiResolve();
/* Settings rows: a group at the top of the Game tab (mountOptions in 09e-menus.js draws them) */
(function efcAiRows() {
  const presets = EFC_AI_NAMES.map((n, i) => [String(i), n]).concat([['custom', 'Custom']]);
  const rows = [
    ['head', 'Enemy AI'],
    ['select', 'efcAiPreset', 'Difficulty (Easy: slow and loose. Casual: a fair fight. Gamer Dad: sharp. Skynet: merciless. Elite posts play one step harder.)', presets, efcAiPresetPick],
    ...EFC_AI_KNOBS.map((k) => ['range', 'efcAi_' + k[0], k[1], k[2], k[3], k[4], k[5], efcAiSliderMoved]),
    ['button', 'Reset sliders to the preset', efcAiReset],
  ];
  OPT_TABS[0][1].unshift(...rows);
})();
