// Audio engine core: context, buses, lazy sample packs, levelled one-shots in 2D or 3D, reverb sends and the listener.

/* The manifest (data/audio.json, written by the port tool): packs of keyed takes, music files, measured levels. Fetched by
   initAudio relative to index.html; tests pass it in. */
export let FILES = { packs: {}, music: {}, lufs: {} };
export function setFiles(f) { FILES = f; }

export const BUSES = ['sfx', 'voice', 'music', 'ui'];

/* Loudness each kind of sound is levelled to (dBFS, loudest 100 ms RMS window; data/audio.json `lufs` holds each key's own level,
   measured by the port tool, so nobody has to listen to balance the mix). */
export const TARGET = {
  own: -11, world: -13, crack: -17, reload: -21, foley: -24, step: -27, impact: -21, marker: -17,
  bark: -15, pain: -16, ui: -25, loot: -22, body: -19,
};

/* Pure: a 0..1 slider value to a gain (squared, so the slider feels even to the ear) */
export function sliderGain(v) {
  const x = Math.min(1, Math.max(0, Number(v) || 0));
  return x * x;
}

/* Pure: gain that brings a key measured at `lufs` to the level of `kind` */
export function levelGain(lufs, kind) {
  if (typeof lufs !== 'number' || !(kind in TARGET)) return 1;
  return Math.min(8, Math.pow(10, (TARGET[kind] - lufs) / 20));
}

/* Pure: index of the next take, never the one played last when there is a choice */
export function pickTake(n, last, rnd = Math.random) {
  if (n <= 1) return 0;
  const i = Math.floor(rnd() * (n - 1));
  return last === undefined || last < 0 ? Math.floor(rnd() * n) : i >= last ? i + 1 : i;
}

/* Pure: low-pass cutoff (Hz) for air absorption over d metres; air < 1 for takes already recorded at a distance */
export function airCutoff(d, air = 1) {
  return Math.max(1400, 20000 * Math.exp(-(d * air) / 160));
}

/** Which pack holds a key (null if none) */
export function packOf(key) {
  for (const [pack, keys] of Object.entries(FILES.packs)) if (keys[key]) return pack;
  return null;
}

export const A = {
  ctx: null, master: null, bus: {}, verb: {}, buffers: new Map(), packs: new Map(), last: new Map(),
  listener: null, base: '', log: [], rate: 1, slowLp: [],
};

export function audioReady() { return !!A.ctx; }

/** Builds the context and the bus graph: each bus -> master -> limiter -> speakers. Safe to call where Web Audio is missing. */
export function createGraph(base = '') {
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC || A.ctx) return !!A.ctx;
  A.base = base;
  const ctx = (A.ctx = new AC({ latencyHint: 'interactive' }));
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -6; limiter.knee.value = 4; limiter.ratio.value = 12; limiter.attack.value = 0.002; limiter.release.value = 0.12;
  A.master = ctx.createGain();
  A.master.connect(limiter).connect(ctx.destination);
  for (const b of BUSES) {
    A.bus[b] = ctx.createGain();
    if (b === 'sfx' || b === 'voice') { // slow-mo low-pass, wide open until setSlow
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = 0.5;
      A.bus[b].connect(lp).connect(A.master); A.slowLp.push(lp);
    } else A.bus[b].connect(A.master);
  }
  for (const space of ['open', 'urban']) {
    const c = ctx.createConvolver(), g = ctx.createGain();
    g.gain.value = 0.5; c.connect(g).connect(A.bus.sfx);
    A.verb[space] = c;
  }
  const resume = () => { if (ctx.state !== 'running') ctx.resume().catch(() => {}); };
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, resume, { capture: true });
  return true;
}

/** Fetches and decodes every take of a pack once; resolves when done (never rejects). */
export function loadPack(name) {
  if (!A.ctx || !FILES.packs[name]) return Promise.resolve();
  if (A.packs.has(name)) return A.packs.get(name);
  const jobs = [];
  for (const files of Object.values(FILES.packs[name])) {
    for (const f of files) {
      jobs.push(fetch(A.base + f).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status + ' ' + f))))
        .then((b) => A.ctx.decodeAudioData(b)).then((buf) => A.buffers.set(f, buf))
        .catch((e) => A.log.push('load ' + f + ': ' + e.message)));
    }
  }
  const p = Promise.all(jobs).then(() => {
    for (const [space, key] of [['open', 'ir_open'], ['urban', 'ir_urban']]) {
      const f = FILES.packs[name][key]?.[0];
      if (f && A.buffers.get(f)) A.verb[space].buffer = A.buffers.get(f);
    }
  });
  A.packs.set(name, p);
  return p;
}

/* Pure: slow-mo audio for a time scale (1 = normal): low-pass cutoff (Hz) and pitch factor for new sounds */
export function slowParams(scale = 1) {
  const k = Math.min(1, Math.max(0, (1 - scale) / 0.5)); // 0 at full speed, 1 at half speed
  return { cutoff: Math.round(20000 * Math.pow(0.06, k)), rate: 1 - 0.18 * k };
}

/** Slow-mo on the sfx and voice buses: muffled and a little lower while the raid's time scale is below 1 */
export function setSlow(scale = 1) {
  const p = slowParams(scale);
  A.rate = p.rate;
  if (!A.ctx) return;
  const t = A.ctx.currentTime;
  for (const lp of A.slowLp) lp.frequency.setTargetAtTime(p.cutoff, t, scale < 1 ? 0.08 : 0.25);
}

export function hasKey(key) {
  const pack = packOf(key);
  return !!pack && FILES.packs[pack][key].some((f) => A.buffers.has(f));
}

/** Listener follows an object with matrixWorld or position (a camera); read when a sound starts and every frame by audio.js */
export function setListener(obj) { A.listener = obj; }

export function listenerPos() {
  const o = A.listener;
  if (!o) return { x: 0, y: 0, z: 0 };
  const e = o.matrixWorld?.elements;
  return e ? { x: e[12], y: e[13], z: e[14] } : o.position || { x: 0, y: 0, z: 0 };
}

export function syncListener() {
  const o = A.listener, L = A.ctx?.listener;
  if (!o || !L || !o.matrixWorld) return;
  const e = o.matrixWorld.elements, t = A.ctx.currentTime;
  const p = [e[12], e[13], e[14]], f = [-e[8], -e[9], -e[10]], u = [e[4], e[5], e[6]];
  if (L.positionX) {
    L.positionX.setValueAtTime(p[0], t); L.positionY.setValueAtTime(p[1], t); L.positionZ.setValueAtTime(p[2], t);
    L.forwardX.setValueAtTime(f[0], t); L.forwardY.setValueAtTime(f[1], t); L.forwardZ.setValueAtTime(f[2], t);
    L.upX.setValueAtTime(u[0], t); L.upY.setValueAtTime(u[1], t); L.upZ.setValueAtTime(u[2], t);
  } else {
    L.setPosition(...p); L.setOrientation(...f, ...u);
  }
}

export function dist(pos) {
  if (!pos) return 0;
  const l = listenerPos();
  return Math.hypot(pos.x - l.x, pos.y - l.y, pos.z - l.z);
}

/**
 * Plays one take of `key`. opts: bus ('sfx'), kind (levelling, see TARGET), gain, rate, delay (s), pos ({x,y,z} for 3D),
 * air (absorption factor), verb (send 0..1), space ('open'|'urban'), ref (panner ref distance), stop (s, fade out after).
 * Returns the source node or null (not loaded, no context).
 */
export function play(key, opts = {}) {
  if (!A.ctx) return null;
  const pack = packOf(key);
  const files = pack && FILES.packs[pack][key].filter((f) => A.buffers.has(f));
  if (!files || !files.length) { if (pack) loadPack(pack); return null; }
  const i = pickTake(files.length, A.last.get(key));
  A.last.set(key, i);
  const ctx = A.ctx, t = ctx.currentTime + (opts.delay || 0);
  const src = ctx.createBufferSource();
  src.buffer = A.buffers.get(files[i]);
  const slow = opts.bus === 'ui' || opts.bus === 'music' ? 1 : A.rate;
  src.playbackRate.value = slow * (opts.rate || 1) * (1 + (Math.random() - 0.5) * (opts.vary ?? 0.04));
  const g = ctx.createGain();
  g.gain.value = (opts.gain ?? 1) * levelGain(FILES.lufs[key], opts.kind);
  let node = src;
  if (opts.pos) {
    syncListener();
    const d = dist(opts.pos), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = airCutoff(d, opts.air ?? 1);
    const pan = ctx.createPanner();
    pan.panningModel = 'equalpower'; pan.distanceModel = 'inverse';
    pan.refDistance = opts.ref || 2; pan.rolloffFactor = 1; pan.maxDistance = 10000;
    if (pan.positionX) { pan.positionX.value = opts.pos.x; pan.positionY.value = opts.pos.y; pan.positionZ.value = opts.pos.z; }
    else pan.setPosition(opts.pos.x, opts.pos.y, opts.pos.z);
    node.connect(lp); lp.connect(pan); node = pan;
  }
  node.connect(g);
  g.connect(A.bus[opts.bus || 'sfx']);
  if (opts.verb && A.verb[opts.space || 'open']?.buffer) {
    const s = ctx.createGain(); s.gain.value = opts.verb; g.connect(s).connect(A.verb[opts.space || 'open']);
  }
  if (opts.stop) { g.gain.setValueAtTime(g.gain.value, t + opts.stop); g.gain.linearRampToValueAtTime(0, t + opts.stop + 0.06); }
  src.start(t);
  A.log.push(key);
  if (A.log.length > 60) A.log.shift();
  return src;
}
