/* LoYa search foley (Vincent, 11 Dec 2026): while F is held to search a container, hands rummage through it until the loot panel opens.
   No new recordings: every beat is a take from the inventory_foley pack (81-efc-inv-foley.js, credited in assets/sfx/credits.json) or
   the engine's handling bank (hf_*), picked by container kind, pitched and spaced at random so no two searches sound alike.
   The hold itself stays in 50-efc-ui-raid.js (EFC_UIR.hold); this file only listens to it each raid step. Opening the panel keeps its
   own inv_search cue (45-efc-sounds.js); a cancelled search fades the hands out and lets the lid or flap settle. */
/* Per kind: open = start cue [bank, delay s, gain, rate]; loop = beats picked at random; gap = [min, max] s between beats;
   done = extra cue when the panel opens; shut = cue when the search is cancelled */
const EFC_SRCHF_KIND = {
  crate: {
    open: [['hf_clunk', 0, 0.55, 0.8], ['hf_slide', 0.07, 0.3, 0.8]],
    loop: [['invf_metal_pick', 0.5], ['invf_part_pick', 0.45], ['invf_small_place', 0.45], ['invf_ammo_pick', 0.4], ['invf_mag_place', 0.4], ['hf_clunk', 0.25]],
    gap: [0.16, 0.34], done: [['invf_metal_place', 0, 0.4, 0.95]], shut: [['hf_clunk', 0, 0.35, 0.78]],
  },
  locker: {
    open: [['hf_handle', 0, 0.55, 0.82], ['hf_ratchet', 0.06, 0.35, 0.75], ['hf_slide', 0.14, 0.35, 0.7]],
    loop: [['invf_metal_place', 0.4], ['invf_fabric_pick', 0.5], ['invf_small_pick', 0.45], ['invf_med_pick', 0.35], ['hf_handle', 0.25]],
    gap: [0.18, 0.38], done: [], shut: [['hf_hit', 0, 0.4, 0.8]],
  },
  bag: {
    open: [['hf_ratchet', 0, 0.4, 0.62], ['invf_fabric_pick', 0.05, 0.55, 1.05]],
    loop: [['invf_fabric_pick', 0.55], ['invf_fabric_place', 0.5], ['invf_small_pick', 0.4], ['invf_med_pick', 0.4], ['invf_ammo_pick', 0.35]],
    gap: [0.14, 0.3], done: [['invf_fabric_place', 0, 0.35, 1.05]], shut: [['invf_fabric_place', 0, 0.35, 0.95]],
  },
  body: {
    open: [['invf_fabric_pick', 0, 0.6, 0.9], ['invf_plate_pick', 0.1, 0.3, 1.0]],
    loop: [['invf_fabric_pick', 0.55], ['invf_fabric_place', 0.5], ['invf_mag_pick', 0.45], ['invf_ammo_pick', 0.35], ['invf_plate_place', 0.25]],
    gap: [0.2, 0.42], done: [], shut: [['invf_fabric_place', 0, 0.3, 0.9]],
  },
  drop: { open: [['invf_small_pick', 0, 0.5, 1]], loop: [], gap: [1, 1], done: [], shut: [] }, // a 0.3 s grab: one pick is the whole search
};
const EFC_SRCHF = { hold: null, kind: null, next: 0, voices: [], last: null, gain: 0.85 };

function efcSrchfOut() { return typeof auOut === 'function' ? auOut(null, 0.05, 1) : AU.bus; }
/* One take into out at t; a missing bank (pack still loading) is skipped. Kept in voices so a cancel can fade it. */
function efcSrchfPlay(bank, out, t, gain, rate, kind) {
  if (!sfxHas(bank)) return null;
  const v = sfxPlay(bank, out, t, { gain: gain * EFC_SRCHF.gain * Math.pow(10, rand(-1.5, 1.5) / 20), rate: rate * rand(0.95, 1.05) });
  if (!v) return null;
  EFC_SRCHF.voices.push({ v, end: t + v.e.d / (rate || 1) + 0.05 });
  if (typeof EFC_SND !== 'undefined' && EFC_SND.log) EFC_SND.log.push({ kind: 'search_' + kind, id: bank, t });
  return v;
}
function efcSrchfSeq(seq, kind, t0) { const out = efcSrchfOut(); for (const [b, dt, g, r] of seq) efcSrchfPlay(b, out, t0 + dt, g, r, kind); }
/* Next rummage beat: a different bank than the last one, a gap long enough that beats never smear */
function efcSrchfBeat(K, kind, t) {
  const pool = K.loop.filter((l) => l[0] !== EFC_SRCHF.last && sfxHas(l[0]));
  if (!pool.length) return;
  const [bank, g] = pool[Math.floor(Math.random() * pool.length)];
  EFC_SRCHF.last = bank;
  efcSrchfPlay(bank, efcSrchfOut(), t, g * rand(0.75, 1), rand(0.9, 1.1), kind);
}
function efcSrchfStop(t, done) {
  const K = EFC_SRCHF_KIND[EFC_SRCHF.kind];
  if (!done) for (const x of EFC_SRCHF.voices) if (x.end > t) sfxFadeOut(x.v, t, 0.05);
  EFC_SRCHF.voices = [];
  if (K) efcSrchfSeq(done ? K.done : K.shut, EFC_SRCHF.kind, t + (done ? 0.02 : 0.06));
  EFC_SRCHF.hold = null; EFC_SRCHF.kind = null; EFC_SRCHF.last = null;
}
/* Each raid step: follow EFC_UIR.hold (a new object per F press, null once the panel opens or the search is cancelled) */
function efcSrchfTick() {
  if (typeof EFC_UIR === 'undefined' || typeof AU === 'undefined' || !AU.ctx || !AU.ready) return;
  const H = EFC_UIR.hold, now = AU.ctx.currentTime;
  if (EFC_SRCHF.hold && H !== EFC_SRCHF.hold) efcSrchfStop(now, EFC_UIR.panel === 'loot');
  if (!H || H === EFC_SRCHF.hold) {
    const K = H && EFC_SRCHF_KIND[EFC_SRCHF.kind];
    // schedule a little ahead so frame hitches never leave a hole; never past the end of the hold
    while (K && K.loop.length && EFC_SRCHF.next < now + 0.12 && EFC_SRCHF.next < now + (H.need - H.t)) {
      efcSrchfBeat(K, EFC_SRCHF.kind, Math.max(now, EFC_SRCHF.next));
      EFC_SRCHF.next = Math.max(now, EFC_SRCHF.next) + rand(K.gap[0], K.gap[1]);
    }
    EFC_SRCHF.voices = EFC_SRCHF.voices.filter((x) => x.end > now);
    return;
  }
  const c = EFC_UIR.near && EFC_UIR.near.id === H.id ? EFC_UIR.near : null;
  const kind = c && EFC_SRCHF_KIND[c.kind] ? c.kind : 'crate';
  EFC_SRCHF.hold = H; EFC_SRCHF.kind = kind; EFC_SRCHF.last = null;
  const K = EFC_SRCHF_KIND[kind];
  efcSrchfSeq(K.open, kind, now);
  EFC_SRCHF.next = now + 0.22 + rand(0, 0.08); // hands go in after the lid, door or flap
}
efcOn('tick', efcSrchfTick);
efcOn('raid:over', () => { if (EFC_SRCHF.hold && typeof AU !== 'undefined' && AU.ctx) efcSrchfStop(AU.ctx.currentTime, false); });
