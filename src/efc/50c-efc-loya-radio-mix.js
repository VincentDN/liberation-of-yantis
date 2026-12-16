/* Enemy radio layering (Vincent, 16 Dec 2026: "layering multiple enemy radio voices is messy. The radio in out bleeps become very
   noticeable when repeated over and over. ... pushes multiple radio voices into layers, where others are more background (underwater
   lowpass effect maybe), others are more prominent"). Every intercept efcRadioSound plays (50-efc-ui-radio.js) is one call on the
   mix. Only one call is in front at a time: the most urgent stage, and among equals the one that started first, so a line is not
   buried halfway through. The others sit behind it, low-passed ("underwater") and quieter, deeper the further back they are; when the
   front call ends the next one comes up smoothly. Key beeps: a call behind is silent on its beeps (they come back if it moves to the
   front), the front call's beeps of one kind keep EFC_RADIO_MIX.beepGap s apart, and each beep varies a little in pitch and level so
   the single in and out take does not sound stamped. Listening (hold 1) lifts the front call (efcRadioListen). */
const EFC_RADIO_MIX = {
  calls: [], // [{ out, lp, g, beep, stage, start, end, depth, beeps: [{ t, kind }] }] in AudioContext time
  layers: [{ lp: 18000, gain: 1 }, { lp: 650, gain: 0.36 }, { lp: 420, gain: 0.2 }], // front, behind, further behind (and beyond)
  beepGap: 1.1, // s between two audible beeps of the same kind
  ramp: 0.12, // s time constant of a layer move
  log: null,
};
/* A new call: its layer chain (out -> low-pass -> layer gain -> HUD bus) and a beep gain under out. Returns the call; set .end later. */
function efcRadioMixAdd(out, stage) {
  const M = EFC_RADIO_MIX, ctx = AU.ctx, lp = ctx.createBiquadFilter(), g = ctx.createGain(), beep = ctx.createGain();
  lp.type = 'lowpass'; lp.Q.value = 0.9; lp.frequency.value = M.layers[0].lp; g.gain.value = 0;
  out.connect(lp); lp.connect(g); g.connect(AU.hud); beep.connect(out);
  const c = { out, lp, g, beep, stage: stage || 1, start: ctx.currentTime, end: Infinity, depth: -1, beeps: [] };
  M.calls.push(c);
  efcRadioMixLayer(true);
  return c;
}
/* Order the calls on the net and move each to its layer: most urgent stage in front, then the earliest */
function efcRadioMixLayer(force) {
  const M = EFC_RADIO_MIX, ctx = AU.ctx; if (!ctx) return;
  const now = ctx.currentTime, before = M.calls.length;
  M.calls = M.calls.filter((c) => now <= c.end + 0.3);
  if (!force && M.calls.length === before) return;
  M.calls.sort((a, b) => b.stage - a.stage || a.start - b.start);
  M.calls.forEach((c, i) => {
    if (c.depth === i) return;
    const L = M.layers[Math.min(i, M.layers.length - 1)], fresh = c.depth < 0, tau = fresh ? 0.005 : M.ramp;
    c.depth = i;
    c.lp.frequency.setTargetAtTime(L.lp, now, tau); c.g.gain.setTargetAtTime(L.gain, now, tau);
    c.beep.gain.setTargetAtTime(i ? 0 : 1, now, fresh ? 0.005 : 0.03);
    if (i && c.base) c.out.gain.setTargetAtTime(c.base, now, M.ramp); // listening only lifts the front call
    if (M.log) M.log.push({ t: now, stage: c.stage, start: c.start, depth: i });
  });
  const front = M.calls[0];
  EFC_RADIO_UI.out = front ? { node: front.out, base: front.base } : null;
}
/* A key beep on a call: always scheduled on the call's beep gain (silent while it is behind), skipped when the front already has one
   of this kind within beepGap s. Returns the beep's length in s, or 0. */
function efcRadioMixBeep(c, t, kind, n) {
  const M = EFC_RADIO_MIX;
  if (!c.depth && M.calls.some((o) => !o.depth && o.beeps.some((b) => b.kind === kind && Math.abs(b.t - t) < M.beepGap))) return 0;
  const bank = 'radio_key_' + kind;
  if (typeof sfxHas !== 'function' || !sfxHas(bank)) return 0;
  const e = efcRadioTake(bank, n), rate = 0.95 + Math.random() * 0.1;
  if (!sfxPlay(bank, c.beep, t, { e, rate, gain: EFC_RADIO_BEEP[kind] * (0.8 + Math.random() * 0.25) })) return 0;
  c.beeps.push({ t, kind });
  return e.d / rate;
}
function efcRadioMixReset() { EFC_RADIO_MIX.calls = []; }
efcOn('tick', () => { if (EFC_RADIO_MIX.calls.length) efcRadioMixLayer(false); });
efcOn('raid:begin', efcRadioMixReset);
efcOn('raid:over', efcRadioMixReset);
efcOn('match:left', efcRadioMixReset);
