/* Escape From Claudov radio intercept (owner, 6 Dec 2026), decoded on hold Y in LoYa (roadmap S20, Vincent 8, 9 and 11 Dec 2026).
   What the player hears and reads when the Wardens lose contact with a wiped post ('radio:lostContact', 40b-efc-lost-contact.js; a post
   wiped by silent takedowns, 10-efc-raid-takedown.js, ends here too, since those kills raise no call of their own). A squelch and radio
   static open the call, Warden command calls the lost squad by callsign into silence, then orders the search and a Warden acknowledges,
   in our invented language (pack barks, keys radio_*; see efcRadioSound), as a quiet, distant, garbled transmission.
   S20: the caption sits bottom left above the "R CHECK" key hint and is drawn like the bodycam OSD (64-efc-bodycam-hud.js: EFC OSD type,
   chromatic fringe, slight curve; no box, no edge line, no label above it), in radio green so it never reads as a bark caption. It shows
   in the Yantis script only, behind a Y key cap. Holding Y (bind 'radioDecode', rebindable in Controls; T stays slow-mo) decodes it
   letter by letter into English, and lifts the call's voice while held (listening in). Decoded letters stay decoded for that message;
   the caption stays up while the player is still decoding. Other systems can put a line on the same net with
   efcEmit('radio:intercept', { text, secs }) (secs: how long the sound runs, 0 for text only).
   Heard by every player in the raid, wherever they are (it is the enemy net, picked up). Captions follow Settings.efcBarkCaptions;
   voices follow Settings.efcBarkVoice. Reduced motion: no scramble, Y decodes at once. */
BIND_DEFS.push(['radioDecode', 'KeyY', 'Decode enemy radio (hold)']);
bindRebuild();
const EFC_RADIO_UI = {
  root: null, line: null, t: 0, dur: 6, log: null,
  text: '', spans: [], prog: 0, step: -1, done: false,
  decodeSecs: 1.2, // s of holding Y to decode a whole line
  after: 3, // s the decoded line stays up at least
  listen: 1.8, // voice gain while Y is held
  out: null, // { node, base } of the call that plays now
};

function efcRadioUiInit() {
  const style = document.createElement('style');
  style.textContent = `
    #efcRadio { position: absolute; left: calc(44 * var(--bp)); bottom: calc(56 * var(--bp)); pointer-events: none; display: none; --bp: var(--p, calc(var(--app-h, 100vh) / 540)); --ca: 2;
      max-width: 44vw; color: #a9f59a; text-transform: uppercase; white-space: normal; align-items: baseline; gap: calc(3 * var(--bp));
      font: 400 calc(10 * var(--bp))/calc(14 * var(--bp)) "EFC OSD", ui-monospace, monospace; letter-spacing: 0;
      text-shadow: calc(-.5 * var(--ca) * var(--bp)) 0 0 rgba(235,52,40,.8), calc(.5 * var(--ca) * var(--bp)) 0 0 rgba(70,140,255,.8),
        0 0 calc(1.3 * var(--bp)) rgba(0,0,0,.75), 0 0 calc(2.5 * var(--bp)) rgba(169,245,154,.18);
      transform: rotateX(-5deg) rotateY(6deg); transform-origin: 0 100%; }
    #efcRadio.show { display: flex; }
    #hud:has(#efcOsdBL.show) > #efcRadio { bottom: calc(84 * var(--bp)); }
    #efcRadio .k { flex: none; display: inline-block; min-width: calc(7 * var(--bp)); height: calc(11 * var(--bp)); padding: 0 calc(2 * var(--bp)); line-height: calc(11 * var(--bp));
      text-align: center; color: #101010; background: #e6e6e0; text-shadow: none;
      box-shadow: calc(-.5 * var(--ca) * var(--bp)) 0 0 rgba(235,52,40,.6), calc(.5 * var(--ca) * var(--bp)) 0 0 rgba(70,140,255,.6); }
    #efcRadio.done .k { display: none; }
    #efcRadio .y { font-family: "EFC Yantis", "EFC OSD", monospace; }
    #efcRadio .g { opacity: .7; }
    body #hud.efc-raid.efc-hud-bodycam > #efcRadio { visibility: visible; }`;
  document.head.append(style);
  const R = EFC_RADIO_UI;
  R.root = document.createElement('div');
  R.root.id = 'efcRadio'; R.root.setAttribute('role', 'status'); R.root.setAttribute('aria-live', 'polite');
  R.root.innerHTML = '<span class="k"></span><span class="l"></span>';
  R.line = R.root.lastChild;
  $('hud').append(R.root);
}
function efcRadioLine(call) { return `We lost contact with squad ${call}! Investigate.`; }
function efcRadioLetter(ch) { return /\p{L}/u.test(ch); }
function efcRadioCalm() { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; }
function efcRadioHeld() { return typeof KEYS !== 'undefined' && !!KEYS.KeyY && efcRaidMode() && MATCH.state === 'playing'; }

/* A new line on the net: every letter in Yantis, nothing decoded */
function efcRadioShow(text, secs = 0) {
  const R = EFC_RADIO_UI;
  if (!R.root) efcRadioUiInit();
  R.text = String(text || ''); R.prog = 0; R.step = -1; R.done = false;
  R.root.firstChild.textContent = keyLabel(bindOf('radioDecode'));
  R.line.textContent = '';
  R.spans = [...R.text].map((ch) => {
    const s = document.createElement('span'); s.textContent = ch;
    if (efcRadioLetter(ch)) s.className = 'y';
    R.line.appendChild(s); return s;
  });
  R.root.classList.remove('show', 'done'); void R.root.offsetWidth; R.root.classList.add('show');
  R.t = MATCH.time + Math.max(R.dur, secs + 1.5);
}
/* Holding Y moves the decode front left to right: letters behind it are English, letters at it flicker, letters ahead stay Yantis */
function efcRadioDecode(dt) {
  const R = EFC_RADIO_UI;
  if (!R.t || R.done) return;
  if (efcRadioHeld()) {
    R.prog = efcRadioCalm() ? 1 : Math.min(1, R.prog + dt / R.decodeSecs);
    R.t = Math.max(R.t, MATCH.time + 1.5);
  }
  const step = Math.floor(R.prog * 40);
  if (step === R.step) return;
  R.step = step;
  const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', n = R.spans.length;
  R.spans.forEach((s, i) => {
    const ch = R.text[i]; if (!efcRadioLetter(ch)) return;
    const start = (i / n) * 0.7;
    if (R.prog >= start + 0.3) { s.className = ''; s.textContent = ch; }
    else if (R.prog >= start && R.prog > 0) { s.className = Math.random() < 0.6 ? 'y' : 'g'; s.textContent = L[(Math.random() * 26) | 0]; }
  });
  if (R.prog >= 1) { R.done = true; R.root.classList.add('done'); R.t = Math.max(R.t, MATCH.time + R.after); if (R.log) R.log.push({ t: MATCH.time, k: 'decoded', text: R.text }); }
}
/* Listening in: the call's voice comes up while Y is held */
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
function efcRadioTake(bank, n) { const takes = SFX.bank.get(bank); return takes[((n % takes.length) + takes.length) % takes.length]; }
/* The banks and pauses of one intercept: [bank, take index seed, pause after] */
function efcRadioPlan(d) {
  const has = (b) => typeof sfxHas === 'function' && sfxHas(b), call = 'radio_call_' + String(d.call || '').split(' ')[0].toLowerCase(), k = d.post | 0;
  if (has(call) && has('radio_order') && has('radio_ack'))
    return { far: true, steps: [[call, k, EFC_RADIO_GAIN.silence], ['radio_order', k * 3 + 1, 0.45], ['radio_ack', k * 5 + 2, 0.2]] };
  return { far: false, steps: [['bark_x_lost', k, 0.35], ['bark_w_search', k + 1, 0.35]].filter((s) => has(s[0])) };
}
function efcRadioSound(d) {
  if (typeof AU === 'undefined' || !AU.ready || !AU.ctx || !AU.noise || !AU.hud) return 0;
  const plan = efcRadioPlan(d), ctx = AU.ctx, t = ctx.currentTime + 0.05, out = ctx.createGain();
  out.gain.value = plan.far ? EFC_RADIO_GAIN.far : EFC_RADIO_GAIN.fallback; out.connect(AU.hud);
  const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), drive = ctx.createWaveShaper();
  hp.type = 'highpass'; hp.frequency.value = plan.far ? 300 : 500; lp.type = 'lowpass'; lp.frequency.value = plan.far ? 3200 : 2400;
  const curve = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 127.5 - 1; curve[i] = Math.tanh((plan.far ? 1 : 2.6) * x); } drive.curve = curve;
  hp.connect(lp); lp.connect(drive); drive.connect(out);
  EFC_RADIO_UI.out = { node: out, base: out.gain.value };
  efcRadioSquelch(out, t, 0.35);
  let at = t + 0.22, end = at + 1.2;
  const voice = typeof Settings === 'undefined' || Settings.efcBarkVoice !== false;
  for (const [bank, n, pause] of voice ? plan.steps : []) {
    const e = efcRadioTake(bank, n), v = sfxPlay(bank, hp, at, { e, gain: plan.far ? 1 : 1.1 });
    if (!v) continue;
    at += e.d + pause; end = at;
    if (!plan.far) efcRadioSquelch(out, at - 0.3, 0.25);
  }
  // static under the whole call, softer when the takes carry their own
  const s = ctx.createBufferSource(), sf = ctx.createBiquadFilter(), sg = ctx.createGain(), bedGain = EFC_RADIO_GAIN.staticBed * (plan.far ? 0.6 : 1);
  s.buffer = AU.noise; s.loop = true; sf.type = 'bandpass'; sf.frequency.value = 1500; sf.Q.value = 0.8;
  sg.gain.setValueAtTime(0.0001, t); sg.gain.exponentialRampToValueAtTime(bedGain, t + 0.1); sg.gain.setValueAtTime(bedGain, end); sg.gain.exponentialRampToValueAtTime(0.0001, end + 0.25);
  s.connect(sf); sf.connect(sg); sg.connect(out); s.start(t); s.stop(end + 0.3);
  efcRadioSquelch(out, end, 0.3);
  return end - t + 0.4;
}

efcOn('radio:lostContact', (d) => {
  if (!efcRaidMode() || !d) return;
  const secs = efcRadioSound(d);
  const R = EFC_RADIO_UI;
  if (R.log) R.log.push({ t: MATCH.time, call: d.call, secs });
  if (typeof Settings !== 'undefined' && Settings.efcBarkCaptions === false) return;
  efcRadioShow(efcRadioLine(d.call), secs);
});
efcOn('radio:intercept', (d) => {
  if (!efcRaidMode() || !d || !d.text) return;
  if (typeof Settings !== 'undefined' && Settings.efcBarkCaptions === false) return;
  efcRadioShow(d.text, +d.secs || 0);
});
efcOn('tick', (dt) => {
  const R = EFC_RADIO_UI;
  efcRadioDecode(dt || 0);
  efcRadioListen();
  if (R.root && R.t && MATCH.time > R.t) { R.root.classList.remove('show'); R.t = 0; }
});
function efcRadioUiHide() { const R = EFC_RADIO_UI; if (R.root) R.root.classList.remove('show'); R.t = 0; R.out = null; }
efcOn('raid:begin', efcRadioUiHide);
efcOn('raid:over', efcRadioUiHide);
efcOn('match:left', efcRadioUiHide);
