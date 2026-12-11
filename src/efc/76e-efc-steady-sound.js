/* Steady aim sound (Vincent, 11 Dec 2026: "needs some kind of sound effect for holding your breath, and a little tweak of the
   surrounding sound, like you are focusing"). The breath is the engine's own filtered-noise voice (nz, src/05-audio.js), synthesised,
   so there is no sample to credit: a drawn-in inhale when the hold starts, a let-go exhale when it ends, and a sharp gasp then a ragged
   exhale when the breath runs out. While held, the world and ambience bus (AU.duckG, after the engine's own shot duck) passes a
   low-pass and dips a few dB: distant sound goes soft, gunfire and your own body stay as they are. One setting in Audio, Raid realism. */
Settings.efcSteadySound ??= true;
const EFC_STEADY_SND = {
  lp: 2600, lpOpen: 20000, dip: 0.62, // focus: low-pass corner (Hz) and world gain while holding
  in: 0.12, out: 0.35, // focus ease in and out (time constants, s)
  vol: 0.06, // breath level on the direct bus
  was: false, nodes: null, focus: 0, last: '',
};

/* The focus filter, spliced once per audio context: AU.duckG -> lp -> g -> AU.world */
function efcSteadySndNodes() {
  const S = EFC_STEADY_SND;
  if (S.nodes && S.nodes.ctx === AU.ctx) return S.nodes;
  if (!AU.ctx || !AU.duckG || !AU.world) return null;
  const ctx = AU.ctx, lp = ctx.createBiquadFilter(), g = ctx.createGain();
  lp.type = 'lowpass'; lp.frequency.value = S.lpOpen; lp.Q.value = 0.5;
  AU.duckG.disconnect(); AU.duckG.connect(lp); lp.connect(g); g.connect(AU.world);
  return (S.nodes = { ctx, lp, g });
}

function efcSteadyFocus(on) {
  const S = EFC_STEADY_SND; S.focus = on ? 1 : 0;
  const n = efcSteadySndNodes(); if (!n) return;
  const t = AU.ctx.currentTime, tau = on ? S.in : S.out;
  n.lp.frequency.cancelScheduledValues(t); n.lp.frequency.setTargetAtTime(on ? S.lp : S.lpOpen, t, tau);
  n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(on ? S.dip : 1, t, tau);
}

/* One breath gesture on the direct bus: 'in', 'out' or 'gasp' */
function efcSteadyBreath(kind) {
  EFC_STEADY_SND.last = kind;
  if (!AU.ready || !AU.ctx || typeof nz !== 'function') return;
  const t = AU.ctx.currentTime, v = EFC_STEADY_SND.vol, o = uiOut(1);
  if (kind === 'in') { // drawn in through the nose and mouth, rising
    nz(o, t, 0.5, 'bandpass', 700, 1600, 1.1, v, 0.32);
    nz(o, t + 0.05, 0.42, 'highpass', 2400, 3200, 0.7, v * 0.35, 0.3);
  } else if (kind === 'out') { // let go, falling
    nz(o, t, 0.75, 'bandpass', 1300, 450, 0.9, v * 0.9, 0.04);
    nz(o, t, 0.5, 'lowpass', 900, 300, 0.7, v * 0.5, 0.03);
  } else { // ran out: a sharp gasp, then a ragged exhale
    nz(o, t, 0.28, 'bandpass', 1500, 2600, 1.4, v * 1.5, 0.05);
    for (let i = 0; i < 3; i++) nz(o, t + 0.32 + i * 0.26, 0.3, 'bandpass', 1100 - i * 150, 500, 1, v * (0.9 - i * 0.2), 0.03);
  }
}

/* From efcSteadyTick (76d) each frame: holding now, and whether this frame ran the breath out */
function efcSteadySoundTick(holding, ranOut) {
  const S = EFC_STEADY_SND, on = Settings.efcSteadySound !== false;
  if (holding !== S.was) {
    if (on) efcSteadyBreath(holding ? 'in' : ranOut ? 'gasp' : 'out');
    S.was = holding;
  }
  const want = on && holding ? 1 : 0;
  if (want !== S.focus) efcSteadyFocus(!!want);
}

/* Leaving a raid or dying never leaves the world muffled */
function efcSteadySoundReset() { EFC_STEADY_SND.was = false; if (EFC_STEADY_SND.focus) efcSteadyFocus(false); }
efcOn('raid:begin', efcSteadySoundReset);
efcOn('raid:over', efcSteadySoundReset);
efcOn('match:left', efcSteadySoundReset);
efcOn('downed', efcSteadySoundReset);
/* Dead, paused or back at the menus while focused (the steady tick stops running): open the mix again */
efcOn('tick', () => {
  if (EFC_STEADY_SND.focus && (typeof PL === 'undefined' || !PL.ent || !PL.ent.alive || MATCH.state !== 'playing')) efcSteadySoundReset();
});
