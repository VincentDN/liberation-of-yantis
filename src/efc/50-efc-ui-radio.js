/* Escape From Claudov radio intercept (owner, 6 Dec 2026), decoded on hold 1 in LoYa (Y until 11 Dec) (roadmap S20, Vincent 8, 9 and 11 Dec 2026).
   What the player hears and reads when the Wardens lose contact with a wiped post ('radio:lostContact', 40b-efc-lost-contact.js; a post
   wiped by silent takedowns, 10-efc-raid-takedown.js, ends here too, since those kills raise no call of their own). A squelch and radio
   static open the call, Warden command calls the lost squad by callsign into silence, then orders the search and a Warden acknowledges,
   in our invented language (pack barks, keys radio_*; see efcRadioSound), as a quiet, distant, garbled transmission.
   S20 (Vincent's mockup and notes, 11 Dec): bottom left, on the line above the "R CHECK" key hint and drawn like the bodycam OSD
   (64-efc-bodycam-hud.js: EFC OSD type, chromatic fringe, slight curve; no edge line, no label above it), "1 LISTEN" shows for the
   whole raid. While enemy radio chatter is on the net, LISTEN turns into a short dark box where the newest line scrolls round in the
   Imperial script (S57). Holding Y, the listening mode (78b-efc-loya-listen.js; T stays slow-mo), shows the full lines (up to three), which
   roll in above the key cap and decode letter by letter into English, and lifts the call's voice. Decoded letters stay decoded; a line stays up while the player is still decoding it. Other systems can put a line on the same net with
   efcEmit('radio:intercept', { text, secs }) (secs: how long the sound runs, 0 for text only).
   Heard by every player in the raid, wherever they are (it is the enemy net, picked up). Captions follow Settings.efcBarkCaptions;
   voices follow Settings.efcBarkVoice. Reduced motion: no scramble, Y decodes at once. */
const EFC_RADIO_UI = {
  root: null, full: null, run: null, t: 0, dur: 6, log: null,
  lines: [], // [{ el, y, until }] oldest first: the lines on the net now (efcImperialMake decodes)
  max: 3, // lines shown at once while listening
  decodeSecs: 1.2, // s of listening to decode a whole line
  after: 3, // s a decoded line stays up at least
  tickRate: 0.11, // s per character of the collapsed ticker's scroll
  listen: 1.8, // voice gain while 1 is held
  out: null, // { node, base } of the call that plays now
  queue: [], // [{ t, text, secs }] captions waiting for their line's voice (S52 exchanges)
  calls: [], // [{ stage, start, end, lines }] the exchanges on the net, in MATCH.time
  gap: 2.4, // s between captions when no voice plays
};

function efcRadioUiInit() {
  const style = document.createElement('style');
  style.textContent = `
    #efcRadio { position: absolute; left: calc(44 * var(--bp)); bottom: calc(56 * var(--bp)); pointer-events: none; display: none; --bp: var(--p, calc(var(--app-h, 100vh) / 540)); --ca: 2;
      flex-direction: column; align-items: flex-start; gap: calc(3 * var(--bp)); max-width: 44vw; color: #f6f4ec; text-transform: uppercase; white-space: normal;
      font: 400 calc(10 * var(--bp))/calc(14 * var(--bp)) "EFC OSD", ui-monospace, monospace; letter-spacing: 0;
      text-shadow: calc(-.5 * var(--ca) * var(--bp)) 0 0 rgba(235,52,40,.8), calc(.5 * var(--ca) * var(--bp)) 0 0 rgba(70,140,255,.8),
        0 0 calc(1.3 * var(--bp)) rgba(0,0,0,.75), 0 0 calc(2.5 * var(--bp)) rgba(246,244,236,.16);
      transform: rotateX(-5deg) rotateY(6deg); transform-origin: 0 100%; }
    #efcRadio.show, #efcRadio.idle { display: flex; }
    #hud:has(#efcOsdBL.show) > #efcRadio { bottom: calc(84 * var(--bp)); }
    #efcRadio .efcr-full { display: none; font-size: calc(10 * var(--bp) * var(--cap, 1)); line-height: calc(14 * var(--bp) * var(--cap, 1)); flex-direction: column; gap: calc(2 * var(--bp)); }
    #efcRadio.listen .efcr-full { display: flex; }
    #efcRadio .efcr-ln { animation: efc-radio-roll .25s steps(4, end); }
    #efcRadio .efcr-bar { display: flex; align-items: center; gap: calc(3 * var(--bp)); height: calc(14 * var(--bp)); }
    #efcRadio .efcr-k { flex: none; display: inline-block; min-width: calc(7 * var(--bp)); height: calc(11 * var(--bp)); padding: 0 calc(2 * var(--bp)); line-height: calc(11 * var(--bp));
      text-align: center; color: #101010; background: #e6e6e0; text-shadow: none;
      box-shadow: calc(-.5 * var(--ca) * var(--bp)) 0 0 rgba(235,52,40,.6), calc(.5 * var(--ca) * var(--bp)) 0 0 rgba(70,140,255,.6); }
    #efcRadio .efcr-lbl { display: none; }
    #efcRadio.idle .efcr-lbl, #efcRadio.listen .efcr-lbl { display: inline; }
    #efcRadio.show:not(.listen) .efcr-lbl { display: none; }
    #efcRadio .efcr-tick { display: none; }
    #efcRadio.show:not(.listen) .efcr-tick { display: block; width: calc(64 * var(--bp)); height: calc(11 * var(--bp)); overflow: hidden; background: rgba(28,28,26,.55); }
    #efcRadio .efcr-run { display: inline-block; padding-left: calc(2 * var(--bp)); white-space: pre; line-height: calc(11 * var(--bp)); font-family: "EFC Imperial", "EFC OSD", monospace;
      animation: efc-radio-tick linear infinite; }
    @keyframes efc-radio-tick { to { transform: translateX(-50%); } }
    @keyframes efc-radio-roll { from { transform: translateY(70%); opacity: .4; } to { transform: none; opacity: 1; } }
    @media (prefers-reduced-motion: reduce) { #efcRadio .efcr-run, #efcRadio .efcr-ln { animation: none; } }
    body #hud.efc-raid.efc-hud-bodycam > #efcRadio { visibility: visible; }`;
  document.head.append(style);
  const R = EFC_RADIO_UI;
  R.root = document.createElement('div');
  R.root.id = 'efcRadio'; R.root.setAttribute('role', 'status'); R.root.setAttribute('aria-live', 'polite');
  R.root.innerHTML = '<div class="efcr-full"></div><div class="efcr-bar"><span class="efcr-k"></span><span class="efcr-lbl">LISTEN</span><span class="efcr-tick"><span class="efcr-run"></span></span></div>';
  R.full = R.root.firstChild; R.run = R.root.querySelector('.efcr-run');
  $('hud').append(R.root);
}
function efcRadioLine(call) { return `We lost contact with squad ${call}! Investigate.`; }
/* Listening (hold 1), or S51 (Vincent 11 Dec): downed, when every line on the net reads in English */
function efcRadioHeld() { return (typeof efcListenOn === 'function' && efcListenOn()) || !!(typeof PL !== 'undefined' && PL.ent && PL.ent.alive && PL.ent.efcDowned); }
/* "1 LISTEN" for the whole live raid, while the player is up */
function efcRadioIdle() {
  const R = EFC_RADIO_UI;
  if (!efcRaidLive() || !PL.ent || !PL.ent.alive || PL.ent.efcDowned) { if (R.root) R.root.classList.remove('idle'); return; }
  if (!R.root) efcRadioUiInit();
  const k = R.root.querySelector('.efcr-k'), key = keyLabel(bindOf('w1'));
  if (k.textContent !== key) k.textContent = key;
  R.root.classList.add('idle');
}

/* The collapsed callout (Vincent's 11 Dec mockup): the newest line in Imperial, scrolling round in a short box beside the Y key cap */
function efcRadioTicker() {
  const R = EFC_RADIO_UI, last = R.lines[R.lines.length - 1], text = last ? last.y.text.join('') : '';
  if (R.run.__t === text) return;
  R.run.__t = text; R.run.textContent = text ? `${text}   ${text}   ` : '';
  R.run.style.animationDuration = `${Math.max(3, (text.length + 3) * R.tickRate).toFixed(2)}s`;
}
/* A new line on the net: every letter in Imperial, nothing decoded. Shown in full only while listening; otherwise in the ticker. */
function efcRadioShow(text, secs = 0) {
  const R = EFC_RADIO_UI;
  if (!R.root) efcRadioUiInit();
  R.root.querySelector('.efcr-k').textContent = keyLabel(bindOf('w1'));
  const el = document.createElement('div'); el.className = 'efcr-ln';
  R.full.appendChild(el);
  R.lines.push({ el, y: efcImperialMake(el, text), until: MATCH.time + Math.max(R.dur, secs + 1.5) });
  while (R.lines.length > R.max) R.lines.shift().el.remove();
  R.y = R.lines[R.lines.length - 1].y; // newest line (tests)
  efcRadioTicker();
  R.root.classList.add('show');
  R.t = Math.max(...R.lines.map((l) => l.until));
}
/* Listening shows the full lines and moves their decode fronts; a line stays up while it is still being decoded */
function efcRadioDecode(dt) {
  const R = EFC_RADIO_UI;
  if (!R.root) return;
  const held = efcRadioHeld();
  R.root.classList.toggle('listen', held);
  if (!R.lines.length) return;
  for (const l of R.lines) {
    if (held && !l.y.done) l.until = Math.max(l.until, MATCH.time + 1.5);
    if (efcImperialAdvance(l.y, held ? dt : 0, R.decodeSecs)) {
      l.until = Math.max(l.until, MATCH.time + R.after);
      if (R.log) R.log.push({ t: MATCH.time, k: 'decoded', text: l.y.text.join('') });
    }
  }
  const before = R.lines.length;
  R.lines = R.lines.filter((l) => { if (MATCH.time <= l.until) return true; l.el.remove(); return false; });
  if (R.lines.length !== before) efcRadioTicker();
  R.t = R.lines.length ? Math.max(...R.lines.map((l) => l.until)) : 0;
  if (!R.lines.length) R.root.classList.remove('show');
}
/* Listening in: the call's voice comes up while 1 is held */
function efcRadioListen() {
  const o = EFC_RADIO_UI.out; if (!o || !AU.ctx) return;
  const want = o.base * (efcRadioHeld() ? EFC_RADIO_UI.listen : 1);
  if (o.want !== want) { o.want = want; o.node.gain.setTargetAtTime(want, AU.ctx.currentTime, 0.08); }
}

/* Radio sound: squelch, static bed, voice takes, squelch out. Dedicated takes (x4 batch, 6 Dec 2026; tools/sfx/radio_far.py) are
   already distant and garbled at -28 LUFS: command calls the lost squad by callsign (radio_call_<callsign>), a dead pause of static,
   an order (radio_order) and a Warden acknowledging (radio_ack). Without them the call falls back to bark_x_lost + bark_w_search
   through the narrow band and drive below. EFC_RADIO_GAIN keeps the whole intercept well under the near barks. */
const EFC_RADIO_GAIN = { far: 0.75, fallback: 0.5, staticBed: 0.035, silence: 1.3 };
function efcRadioSquelch(dest, t, gain) {
  const ctx = AU.ctx, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = AU.noise; f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 1.2;
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + 0.2);
}
/* Walkie-talkie key beeps (Vincent's CC0 picks, 11 Dec 2026, simplified the same night to one of each; tools/sfx/c52_radio_beeps.py):
   'in' as a speaker keys up, 'out' as he lets go. Returns the beep's length in s, or 0 when the pack is not loaded (callers fall back
   to the squelch). */
const EFC_RADIO_BEEP = { in: 0.42, out: 0.42 };
function efcRadioBeep(dest, t, kind, n = 0) {
  const bank = 'radio_key_' + kind;
  if (typeof sfxHas !== 'function' || !sfxHas(bank)) return 0;
  const e = efcRadioTake(bank, n);
  return sfxPlay(bank, dest, t, { e, gain: EFC_RADIO_BEEP[kind] }) ? e.d : 0;
}
function efcRadioTake(bank, n) {
  const takes = SFX.bank.get(bank), e = takes[((n % takes.length) + takes.length) % takes.length];
  if (e.b || typeof sfxWake !== 'function') return e;
  sfxWake(e); const j = sfxDecodedIdx(takes); return j >= 0 ? takes[j] : e; // S50: take not decoded yet (decoded on first use): a ready one this time
}
/* The banks and pauses of one intercept: [bank, take index seed, pause after] */
function efcRadioPlan(d) {
  const has = (b) => typeof sfxHas === 'function' && sfxHas(b), call = 'radio_call_' + String(d.call || '').split(' ')[0].toLowerCase(), k = d.post | 0;
  const ex = d.exchange; // S52 (50b-efc-radio-chatter.js): the lines of one exchange, gaps shorter as the stage climbs (4 steps on itself)
  if (ex && ex.lines.every((l) => has(l.bank))) {
    const gap = [0.55, 0.4, 0.22, -0.12][Math.min(4, ex.stage || 1) - 1];
    return { far: true, stage: ex.stage || 1, steps: ex.lines.map((l, i) => [l.bank, (Math.random() * 8) | 0, l.bank.startsWith('radio_call_') ? EFC_RADIO_GAIN.silence : gap, i]) };
  }
  if (has(call) && has('radio_order') && has('radio_ack'))
    return { far: true, stage: 1, steps: [[call, k, EFC_RADIO_GAIN.silence], ['radio_order', k * 3 + 1, 0.45], ['radio_ack', k * 5 + 2, 0.2]] };
  return { far: false, stage: 1, steps: [['bark_x_lost', k, 0.35], ['bark_w_search', k + 1, 0.35]].filter((s) => has(s[0])) };
}
function efcRadioSound(d) {
  if (typeof AU === 'undefined' || !AU.ready || !AU.ctx || !AU.noise || !AU.hud) return 0;
  const plan = efcRadioPlan(d), ctx = AU.ctx, t = ctx.currentTime + 0.05, out = ctx.createGain(), rough = (plan.stage || 1) - 1; // 0..3
  out.gain.value = (plan.far ? EFC_RADIO_GAIN.far : EFC_RADIO_GAIN.fallback) * (1 + 0.1 * rough);
  const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), drive = ctx.createWaveShaper();
  hp.type = 'highpass'; hp.frequency.value = plan.far ? 300 : 500; lp.type = 'lowpass'; lp.frequency.value = plan.far ? 3200 : 2400;
  const curve = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 127.5 - 1; curve[i] = Math.tanh((plan.far ? 1 + 0.55 * rough : 2.6) * x); } drive.curve = curve;
  hp.connect(lp); lp.connect(drive); drive.connect(out);
  // layered with any other call on the net (50c-efc-loya-radio-mix.js): one in front, the rest low-passed and quieter behind it
  const call = efcRadioMixAdd(out, plan.stage); call.base = out.gain.value; efcRadioMixLayer(true);
  if (!efcRadioMixBeep(call, t, 'in', 0)) efcRadioSquelch(call.beep, t, 0.35);
  let at = t + 0.22, end = at + 1.2;
  const voice = typeof Settings === 'undefined' || Settings.efcBarkVoice !== false;
  if (d.exchange) d.exchange.at = [];
  for (const [bank, n, pause, line] of voice ? plan.steps : []) {
    const e = efcRadioTake(bank, n), keyed = line > 0 && efcRadioMixBeep(call, at, 'in', n) ? 0.2 : 0; // each speaker keys up...
    const v = sfxPlay(bank, hp, at + keyed, { e, gain: plan.far ? 1 : 1.1 });
    if (!v) continue;
    if (d.exchange && line !== undefined) d.exchange.at[line] = at + keyed - t; // when each line starts, for its caption
    at += keyed + e.d;
    const off = efcRadioMixBeep(call, at - 0.06, 'out', n + (line | 0)); // ...and lets go
    at += (off ? off * 0.6 : 0) + pause; end = at;
    if (!plan.far) efcRadioSquelch(call.beep, at - 0.3, 0.25);
  }
  // static under the whole call, softer when the takes carry their own
  const s = ctx.createBufferSource(), sf = ctx.createBiquadFilter(), sg = ctx.createGain(), bedGain = EFC_RADIO_GAIN.staticBed * (plan.far ? 0.6 : 1) * (1 + 0.45 * rough);
  s.buffer = AU.noise; s.loop = true; sf.type = 'bandpass'; sf.frequency.value = 1500; sf.Q.value = 0.8;
  sg.gain.setValueAtTime(0.0001, t); sg.gain.exponentialRampToValueAtTime(bedGain, t + 0.1); sg.gain.setValueAtTime(bedGain, end); sg.gain.exponentialRampToValueAtTime(0.0001, end + 0.25);
  s.connect(sf); sf.connect(sg); sg.connect(out); s.start(t); s.stop(end + 0.3);
  if (!plan.steps.length || !voice) efcRadioSquelch(call.beep, end, 0.3);
  call.end = end + 0.4;
  return end - t + 0.4;
}

/* One exchange on the net (S52): its sound, then each line's caption as its voice starts (every EFC_RADIO_UI.gap s without voices).
   U25: calls that overlap were written through each other, line by line. Now the captions follow the voices' own order (50c): only the call in
   front is written, the most urgent and among equals the first. An equal one is written from where it comes to the front; one a more urgent call cuts into is not taken up again. */
function efcRadioPlayExchange(ex, d = {}) {
  const R = EFC_RADIO_UI, secs = efcRadioSound({ ...d, exchange: ex });
  if (R.log) R.log.push({ t: MATCH.time, call: d.call, secs, exchange: ex.id, stage: ex.stage });
  if (typeof Settings !== 'undefined' && Settings.efcBarkCaptions === false) return secs;
  const now = MATCH.time, call = { stage: ex.stage || 1, start: now, end: now + Math.max(secs, ex.lines.length * R.gap), lines: [] };
  ex.lines.forEach((l, i) => {
    const at = ex.at && ex.at[i] !== undefined ? ex.at[i] : i * R.gap, next = ex.at && ex.at[i + 1] !== undefined ? ex.at[i + 1] : at + R.gap;
    call.lines.push({ t: now + at, text: l.text, secs: Math.max(1, (secs || next) - at) });
  });
  const over = (o, c, t) => o !== c && t >= o.start && (o.stage > c.stage || (o.stage === c.stage && R.calls.indexOf(o) < R.calls.indexOf(c) && t < o.end)); // o keeps c's line at t off the screen
  R.calls = R.calls.filter((c) => now < c.end).concat(call);
  R.queue = R.calls.flatMap((c) => c.lines.filter((l) => !l.shown && !R.calls.some((o) => over(o, c, l.t)))).sort((a, b) => a.t - b.t); // shown from the next tick on: another loss may be called in this one
  return secs;
}
function efcRadioQueue() {
  const R = EFC_RADIO_UI;
  while (R.queue.length && R.queue[0].t <= MATCH.time) { const q = R.queue.shift(); q.shown = true; efcRadioShow(q.text, q.secs); }
}
efcOn('radio:lostContact', (d) => {
  if (!efcRaidMode() || !d) return;
  const ex = efcRadioEscalate(d);
  if (ex.lines[0].bank.startsWith('radio_call_')) ex.lines[0].text = efcRadioLine(d.call);
  efcRadioPlayExchange(ex, d);
});
efcOn('radio:intercept', (d) => {
  if (!efcRaidMode() || !d || !d.text) return;
  if (typeof Settings !== 'undefined' && Settings.efcBarkCaptions === false) return;
  efcRadioShow(d.text, +d.secs || 0);
});
efcOn('tick', (dt) => {
  efcRadioQueue();
  efcRadioIdle();
  efcRadioDecode(dt || 0);
  efcRadioListen();
});
function efcRadioUiHide() { const R = EFC_RADIO_UI; for (const l of R.lines) l.el.remove(); R.lines = []; R.queue = []; R.calls = []; R.y = null; if (R.root) { R.root.classList.remove('show', 'listen', 'idle'); efcRadioTicker(); } R.t = 0; R.out = null; }
efcOn('raid:begin', efcRadioUiHide);
efcOn('raid:over', efcRadioUiHide);
efcOn('match:left', efcRadioUiHide);
