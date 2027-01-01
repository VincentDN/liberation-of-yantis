// How loud the raid's sounds are next to each other (LoYa W114). The game's own code plays each sound into an offline copy of its own audio
// graph (same packs, buses, distance law, reverb and limiter), at the distance you would hear it from; nothing comes out of a speaker.
// For each sound: loudness (loudest 400 ms, K-weighted, LUFS), peak, and what it leaves of two sounds you must hear: a Warden walking 8 m
// away and a Warden speaking 20 m away. "Left" is the best third-octave band of that sound over this one, in dB, on a take of each at the
// same moment; under about -4 dB nothing of it gets through.
// "Over" is how far its best band stands above the open-air ambience of the map: under about 5 dB nobody notices it.
// Usage: node tools/dev/loya/sound-levels.mjs [out folder] [only=name,name] [try='code'] ...   (after python3 build.py; about two minutes)
// Or: ... maps=claudov,meltem (maps=all: every raid map, about five minutes, or four runs at once with a quarter of the maps each): each map's own wind for its whole loop, dry, in rain, and with its
// single gusts, against a Warden walking 8 m away on the grounds of that map. "Least" is what is left of his step in the worst moment, "covered"
// the share of the time under -4 dB.
// Or: ... guns=1 (guns=rifle,ak: only these): every gun's sound as the player's own shot, at eight distances, suppressed, and two seconds of full fire (U17).
// Writes levels.json and one WAV per sound. The list is ROWS; a new sound is one line.
import fs from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';

const args = process.argv.slice(2), OUT = path.resolve(args.find((a) => !a.includes('=')) || 'audio-out/levels');
const maps = (args.find((a) => a.startsWith('maps=')) || '').slice(5).split(',').filter(Boolean);
const extra = args.filter((a) => a.startsWith('try=')).map((a, i) => ['try-' + (i + 1), 'try', 6, a.slice(4)]); // try=code: any other sound
const only = (args.find((a) => a.startsWith('only=')) || '').slice(5).split(',').filter(Boolean);
fs.mkdirSync(OUT, { recursive: true });

/* name, group, seconds, code run in the page. P(d): a place d m ahead; T(s): what follows starts s later; song(id, d): 97n's chain */
export const ROWS = [
  ['ref-own-step', 'ref', 0.9, "sfxStep(null, 0.18, 'gravel')"],
  ['ref-warden-step-8m', 'ref', 0.9, "sfxStep(P(8), 0.26, 'gravel')"],
  ['ref-warden-step-15m', 'ref', 0.9, "sfxStep(P(15), 0.26, 'gravel')"],
  ['ref-warden-voice-20m', 'ref', 3, 'voice(20)'],
  ['ref-warden-voice-40m', 'ref', 3, 'voice(40)'],
  ['ref-shot-30m', 'ref', 2.5, "sfxGun('rifle', P(30))"],
  ['ref-ambience', 'ref', 6, 'bed()'],
  ['handset-in-15m', 'operator', 1.2, 'efcHearRadio(man(15), "in")'],
  ['handset-out-15m', 'operator', 1.2, 'efcHearRadio(man(15), "out")'],
  ['open-line-15m', 'operator', 2.4, 'efcHearRadio(man(15), "open")'],
  ['operator-talk-15m', 'operator', 1.2, 'efcRtoNoise(man(15))'],
  ['cache-up', 'cache', 1.4, "efcHear('cacheUp', P(0), true)"],
  ['cache-down', 'cache', 1.4, "efcHear('cacheDown', P(1.5))"],
  ['sandbag-5m', 'engineers', 1.2, "efcHear('bag', P(5))"],
  ['digging-5m', 'engineers', 1.2, "sfxAt('i_dirt', P(5), 0.3)"],
  ['mine-set-5m', 'engineers', 1.4, "efcHear('mineSet', P(5)); sfxClick(P(5), 500, 0.35)"],
  ['mine-up-5m', 'engineers', 1.2, "efcHear('mineUp', P(5)); sfxClick(P(5), 600, 0.3)"],
  ['medic-4m', 'medic', 1.2, "efcHear('care', P(4))"],
  ['medic-done-4m', 'medic', 1.2, "efcHear('careDone', P(4))"],
  ['rocket-tube-6m', 'rockets', 1.4, "efcHear('tube', P(6))"],
  ['patrol-15m', 'patrol', 1.2, "efcHear('march', P(15))"],
  ['patrol-30m', 'patrol', 1.2, "efcHear('march', P(30))"],
  ['mine-tick-5m', 'minefield', 0.8, 'sfxClick(P(5), 1900, 0.35)'],
  ['mine-tick-1.5m', 'minefield', 0.8, 'sfxClick(P(1.5), 1900, 0.35)'],
  ['mine-earth', 'minefield', 0.8, "efcMineDig('earth')"],
  ['launcher-thump-6m', 'blasts', 1.2, 'efcAbThump(P(6))'],
  ['jammer', 'blasts', 1.4, 'efcAbWhine()'],
  ['rain', 'weather', 6, 'rain()'],
  ['thunder-soft', 'weather', 9, 'rain(EFC_WX.thunder.gain[0])'],
  ['thunder-loud', 'weather', 9, 'rain(EFC_WX.thunder.gain[1])'],
  ...['march', 'shift', 'evening'].flatMap((s) => [5, 15, 35].map((d) => [`music-${s}-${d}m`, 'music', 12, `song('occupier-${s}', ${d})`])),
  // several at once, as in a raid
  ['scene-post', 'scene', 12, "bed(); song('occupier-shift', 15); for (let i = 0; i < 7; i++) { T(2 + i * 0.62); sfxStep(P(8), 0.26, 'gravel'); } T(7.5); voice(20)"],
  ['scene-operator', 'scene', 9, "bed(); T(1.5); efcHearRadio(man(15), 'in'); for (const t of [2.4, 3.3, 4.2]) { T(t); efcRtoNoise(man(15)); } T(5.2); efcHearRadio(man(15), 'out')"],
  ['scene-cache', 'scene', 8, "bed(); for (let i = 0; i < 10; i++) { T(1 + i * 0.62); sfxStep(P(8), 0.26, 'gravel'); } T(3.1); efcHear('cacheUp', P(0), true)"],
  ['scene-storm', 'scene', 12, "bed(); rain(EFC_WX.thunder.gain[1]); for (let i = 0; i < 14; i++) { T(1 + i * 0.62); sfxStep(P(8), 0.26, 'gravel'); } T(5); voice(20)"],
];

const browser = await launchEfcBrowser(['--mute-audio']);
const { page } = await openGame({ browser, w: 320, h: 180, settings: { map: 'claudov' } });
if (process.env.SET) await page.evaluate((c) => { (0, eval)(c); }, process.env.SET); // SET='AMB_CALM.ratio = 3': try a value without a build
await page.evaluate(async () => {
  window.requestAnimationFrame = () => 0;
  const SR = 48000, need = [...SFX_GAME, 'inventory_foley', 'amb_rain', ...Object.keys(SFX_PACKS).filter((k) => /bark|radio/.test(k))];
  await mapEnsure('claudov'); const air = CURMAP.def.sound; need.push(air.pack);
  const tunes = {}; let off, shift;
  const graph = (dur) => { // initAudio builds the whole graph on whatever AudioContext it finds
    off = new OfflineAudioContext(2, Math.ceil(SR * dur), SR); const Real = window.AudioContext; window.AudioContext = function () { return off; };
    AU.ctx = null; AU.ready = false; try { initAudio(); } finally { window.AudioContext = Real; }
    shift = 0.05; Object.defineProperty(off, 'currentTime', { get: () => shift });
  };
  graph(1);
  for (const k of new Set(need)) if (SFX_PACKS[k] && await sfxLoad(k)) await sfxWakeAll(k);
  window.shiftNow = () => shift; const P = (d) => new V3(0, 1.6, -d), man = (d) => ({ pos: new V3(0, 0.4, -d) }), T = (s) => { shift = 0.05 + s; };
  const real = Math.random, airTake = SFX.bank.get('a_bed')[0]; // kept: the menu lets go of the map and its pack later
  window.LV = {
    packs: need.filter((k) => !sfxReady(k)),
    async tune(id) { return (tunes[id] ??= await off.decodeAudioData(await (await fetch(efcMusicUrl(id))).arrayBuffer())); },
    async render(name, dur, code, seed) {
      for (const m of code.matchAll(/song\('([\w-]+)'/g)) await LV.tune(m[1]);
      Math.random = efcRng(seed); graph(dur + 0.1); sfxVerbSetup();
      camera.position.set(0, 1.6, 0); camera.rotation.set(0, 0, 0); camera.updateMatrixWorld(true); AU.master.gain.value = AU.wpnVol.gain.value = 1;
      for (const g of [AU.world.gain, AU.wpnG.gain, AU.hud.gain]) g.value = 1;
      SFX.last.clear(); PL.ent.pos.set(0, 0, 0); EFC_RTO.job = null; EFC_LISTEN.on = false;
      new Function('P', 'T', 'man', 'voice', 'bed', 'rain', 'song', code)(P, T, man, voice, bed, rain, song);
      const b = await off.startRendering(); Math.random = real; EFC_WX.voice = null;
      const pcm = new Int16Array(b.length * 2), L = b.getChannelData(0), R = b.getChannelData(1);
      for (let i = 0; i < b.length; i++) { pcm[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; pcm[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; }
      const u8 = new Uint8Array(pcm.buffer); let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s);
    },
  };
  function voice(d) { const e = SFX.bank.get('bark_w_search'), t = e[Math.floor(Math.random() * e.length)]; sfxPlay('bark_w_search', auOut(P(d), 0.1, 0.95, 1.05, 6), shift, { e: t }); }
  function bed() { sfxPlay('a_bed', ambCalm(off, AU.bus), shift, { loop: true, off: 3, gain: air.bed || 0.5, e: airTake }); }
  function rain(boom) {
    const lp = off.createBiquadFilter(), out = off.createGain(); lp.type = 'lowpass'; lp.frequency.value = 16000; out.gain.value = EFC_WX.snd.out; lp.connect(out); out.connect(AU.bus);
    sfxPlay('lx_rain', lp, shift, { loop: true, off: 2 }); if (boom) sfxPlay('lx_thunder', lp, shift + 0.8, { gain: boom });
  }
  // a map's bed through its own ambStart; gust: one of its single gusts on top, 8 m away
  window.wind = (S, wet, gust) => {
    AMB.out = null; AMB.def = Object.assign({}, S, { loops: null, fountain: 0, spots: [] }); AMB.pack = S.pack; const r = Math.random; Math.random = () => 0; ambStart(); Math.random = r;
    AMB.out.gain.cancelScheduledValues(0); AMB.out.gain.value = 1; AU.windOut.gain.cancelScheduledValues(0); AU.windOut.gain.value = 0;
    if (wet) rain(); if (gust) sfxEmitter('a_gust', P(8), { gain: gust.gain, ref: gust.ref || 8, roll: gust.roll || 1, max: 400, air: 120, dest: AMB.out, verb: 0.25 });
  };
  window.wardenStep = (d, ground) => { const p = P(d); sfxStep(p, 0.26, ground); sfxPlay('lx_plate', auOut(p, 0.03, 1.3), shift + 0.02, { gain: 0.26 * EFC_FIELD.gain.plate }); }; // as 97 adds them in a raid
  LV.map = async (id) => {
    await mapEnsure(id); const S = CURMAP.def.sound, n = {}, N = NAV.nx.length; if (S) { await sfxLoad(S.pack); await sfxWakeAll(S.pack); } window.LV.S = S;
    for (let i = 0; i < 400; i++) { const k = Math.floor(i * N / 400), g = surfaceAt(new V3(NAV.nx[k], NAV.ny[k], NAV.nz[k])) || 'concrete'; n[g] = (n[g] || 0) + 1 / 4; }
    return { bed: S && S.bed, pack: S && S.pack, gust: S && (S.spots || []).find((q) => q.id === 'a_gust'), grounds: Object.entries(n).filter((e) => e[1] >= 10).sort((a, b) => b[1] - a[1]) };
  };
  function song(id, d) { // 97n's nodes, with the decoded file in place of the stream
    const C = EFC_PMU, s = off.createBufferSource(); s.buffer = tunes[id]; const o = auOut(P(d), C.verb - Math.min(d / 60, 0.5), C.gain, C.roll, C.ref); s.connect(o); s.start(shift, 14);
  }
});

/* ---------- measuring ---------- */
const SR = 48000, N = 4096, HOP = 1024;
const BANDS = Array.from({ length: 17 }, (_, i) => 200 * 2 ** (i / 3)); // third octaves, 200 Hz to 8 kHz
function biquad(x, [b0, b1, b2, a1, a2]) { const y = new Float64Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
const kw = (x) => biquad(biquad(x, [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]), [1, -2, 1, -1.99004745483398, 0.99007225036621]); // ITU-R BS.1770
function lufs(ch) { // the loudest 400 ms
  const n = ch[0].length, W = 0.4 * SR, sum = new Float64Array(n + 1), K = ch.map(kw); for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + K[0][i] ** 2 + K[1][i] ** 2;
  let best = 0; for (let i = 0; i + W <= n; i += 480) best = Math.max(best, sum[i + W] - sum[i]); return -0.691 + 10 * Math.log10(best / W + 1e-12);
}
function fft(re, im) {
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let l = 2; l <= N; l <<= 1) for (let k = 0, h = l / 2; k < h; k++) { const c = Math.cos(-2 * Math.PI * k / l), s = Math.sin(-2 * Math.PI * k / l); for (let i = k; i < N; i += l) { const q = i + h, r = re[q] * c - im[q] * s, m = re[q] * s + im[q] * c; re[q] = re[i] - r; im[q] = im[i] - m; re[i] += r; im[i] += m; } }
}
function bands(ch) { // power of each third octave in every 85 ms frame
  const out = []; for (let s = 0; s + N <= ch[0].length; s += HOP) {
    const E = new Float64Array(BANDS.length); for (const x of ch) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = x[s + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); fft(re, im); for (let k = 1; k < N / 2; k++) { const b = Math.round(3 * Math.log2(k * SR / N / 200)); if (b >= 0 && b < BANDS.length) E[b] += re[k] ** 2 + im[k] ** 2; } }
    out.push(E);
  } return out;
}
const dB = (v) => 10 * Math.log10(v + 1e-9), med = (L) => [...L].sort((a, b) => a - b)[L.length >> 1], r1 = (v) => Math.round(v * 10) / 10;
function split(pcm) { const n = pcm.length / 2, L = new Float64Array(n), R = new Float64Array(n); for (let i = 0; i < n; i++) { L[i] = pcm[2 * i] / 32768; R[i] = pcm[2 * i + 1] / 32768; } return [L, R]; }
function wav(file, pcm) {
  const h = Buffer.alloc(44), n = pcm.byteLength; h.write('RIFF', 0); h.writeUInt32LE(36 + n, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(n, 40); fs.writeFileSync(file, Buffer.concat([h, Buffer.from(pcm.buffer, pcm.byteOffset, n)]));
}

const take = async (name, secs, code, seed) => { const b = Buffer.from(await page.evaluate((a) => LV.render(...a), [name, secs, code, seed]), 'base64'); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
if (maps.length) {
  const ids = maps[0] === 'all' ? await page.evaluate(() => Object.keys(MAP_DEFS)) : maps, steps = {}, rows = [];
  console.log('map'.padEnd(13) + 'bed'.padEnd(18) + 'ground'.padEnd(12) + ' LUFS | dry: least covered | gust: least covered | rain: least covered');
  for (const id of ids) {
    const M = await page.evaluate((i) => LV.map(i), id).catch((e) => ({ error: e.message.split('\n')[0] })); if (!M.bed) { console.log(id.padEnd(13) + (M.error || 'no recorded wind')); continue; }
    const beds = {}, kinds = { dry: ['wind(LV.S)', 28], rain: ['wind(LV.S, true)', 28], ...(M.gust ? { gust: ['wind(LV.S, false, ' + JSON.stringify(M.gust) + ')', 8] } : {}) };
    for (const [k, [code, secs]] of Object.entries(kinds)) { const pcm = await take(id, secs, code, 1); if (k !== 'gust') wav(path.join(OUT, `wind-${id}-${k}.wav`), pcm); beds[k] = bands(split(pcm)); if (k === 'dry') M.lufs = r1(lufs(split(pcm))); }
    const walk = `for (let i = 0; i < 24; i++) { T(1 + i * 0.62); wardenStep(8, '${M.grounds[0][0]}'); }`; // to listen to
    for (const [k, wet] of [['walk', false], ['walk-rain', true]]) wav(path.join(OUT, `wind-${id}-${k}.wav`), await take(k, 17, `wind(LV.S, ${wet}); ${walk}`, 1));
    for (const [g] of M.grounds) {
      if (!steps[g]) { const T = []; for (let q = 1; q <= 5; q++) T.push(split(await take('step', 0.9, `wardenStep(8, '${g}')`, q))); const v = T.map(lufs), F = bands(T[v.indexOf(med(v))]); steps[g] = BANDS.map((_, b) => Math.max(...F.map((f) => f[b]))); }
      const row = { map: id, pack: M.pack, bed: M.bed, ground: g, lufs: M.lufs };
      for (const [k, F] of Object.entries(beds)) { const left = F.map((f) => Math.max(...steps[g].map((v, b) => dB(v) - dB(f[b])))); row[k] = [r1(Math.min(...left)), Math.round(100 * left.filter((v) => v < -4).length / left.length)]; }
      rows.push(row); console.log(id.padEnd(13) + (M.pack.slice(4) + ' ' + M.bed).padEnd(18) + g.padEnd(12) + String(M.lufs).padStart(5) + ' |' + ['dry', 'gust', 'rain'].map((k) => (row[k] ? String(row[k][0]).padStart(9) + (row[k][1] + ' %').padStart(7) : ''.padStart(16)) + '   ').join('|'));
    }
  }
  fs.writeFileSync(path.join(OUT, 'wind.json'), JSON.stringify(rows, null, 1)); await browser.close(); process.exit(0);
}
const gunArg = (args.find((a) => a.startsWith('guns=')) || '').slice(5);
if (gunArg) { // one row a sound: who uses it, loudness at each distance, the loudest sample and the clicks of full fire
  const kinds = await page.evaluate(() => { const K = {}; for (const [id, d] of Object.entries(WEAPONS)) if (d.sound) { const k = K[d.sound] || (K[d.sound] = { ids: [], rpm: 0, auto: false }); k.ids.push(id); k.rpm = Math.max(k.rpm, d.rpm || 0); k.auto ||= !!d.auto; } efcRaidLive = () => true; efcRaidMode = () => true; return K; });
  const rows = [], pick = gunArg === '1' ? null : gunArg.split(','), lev = async (name, secs, code) => { const L = []; let keep; for (let seed = 1; seed <= 3; seed++) { const pcm = await take(name, secs, code, seed), T = split(pcm); L.push([lufs(T), 20 * Math.log10(T[0].reduce((m, v) => Math.max(m, Math.abs(v)), 1e-6)), pcm]); } L.sort((a, b) => a[0] - b[0]); keep = L[L.length >> 1]; wav(path.join(OUT, `gun-${name}.wav`), keep[2]); return keep; };
  const DS = [8, 25, 39, 41, 70, 119, 121, 200], bank = (k, d) => page.evaluate(([k, d]) => { const S = gunSndOf(k), B = d ? efcGunBank(S, d) : null; return B ? B.id : d ? (d < GUN_NEAR ? 'g_' + S.bank + '_near' : 'g_far_' + S.cls) : ''; }, [k, d]);
  console.log('sound'.padEnd(14) + '    own' + DS.map((d) => (d + ' m').padStart(7)).join('') + ' | suppressed own, 8 m | full fire, peak | guns');
  for (const [k, K] of Object.entries(kinds)) {
    if (pick && !pick.includes(k)) continue; const r = { sound: k, ids: K.ids, at: {}, bank: {} };
    r.own = r1((await lev(`${k}-own`, 1.2, `sfxGun('${k}', null)`))[0]);
    for (const d of DS) { r.at[d] = r1((await lev(`${k}-${d}m`, 1 + d / 343, `sfxGun('${k}', P(${d}))`))[0]); r.bank[d] = await bank(k, d); }
    for (const [c, a] of [['sOwn', 'null'], ['s8', 'P(8)']]) r[c] = r1((await lev(`${k}-${c}`, 1.2, `sfxGun('${k}_s', ${a})`))[0]);
    const f = await lev(`${k}-full`, 2, `for (let t = 0; t < 1.5; t += ${60 / (K.rpm || 60)}) { T(t); sfxGun('${k}', null); }`); r.full = r1(f[0]); r.peak = r1(f[1]);
    rows.push(r); console.log(k.padEnd(14) + [r.own, ...Object.values(r.at)].map((v) => String(v).padStart(7)).join('') + ' |' + [r.sOwn, r.s8].map((v) => String(v).padStart(7)).join('') + '      |' + String(r.full).padStart(6) + String(r.peak).padStart(7) + '   | ' + K.ids.join(' ') + ' | ' + [...new Set(Object.values(r.bank))].join(' '));
  }
  fs.writeFileSync(path.join(OUT, 'guns.json'), JSON.stringify(rows, null, 1)); await browser.close(); process.exit(0);
}
const missing = await page.evaluate(() => LV.packs); if (missing.length) console.log('packs not loaded:', missing.join(', '));
const cues = {}, out = []; let air = null;
for (const [name, group, secs, code] of [...ROWS, ...extra]) {
  if (only.length && group !== 'ref' && group !== 'try' && !only.includes(name)) continue;
  const takes = []; for (let seed = 1; seed <= (secs > 4 ? 1 : 5); seed++) { const b = Buffer.from(await page.evaluate((a) => LV.render(...a), [name, secs, code, seed]), 'base64'); takes.push(new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))); }
  const T = takes.map(split), loud = T.map(lufs), mid = loud.indexOf(med(loud)), F = bands(T[mid]);
  if (name === 'ref-warden-step-8m' || name === 'ref-warden-voice-20m') cues[name] = BANDS.map((_, b) => Math.max(...F.map((f) => f[b])));
  if (name === 'ref-ambience') air = BANDS.map((_, b) => med(F.map((f) => f[b])));
  const row = { name, group, lufs: r1(loud[mid]), spread: r1(Math.max(...loud) - Math.min(...loud)), peak: r1(20 * Math.log10(T[mid].reduce((m, c) => c.reduce((q, v) => Math.max(q, Math.abs(v)), m), 1e-6))) };
  row.F = F; wav(path.join(OUT, name + '.wav'), takes[mid]); out.push(row);
}
for (const row of out) row.over = r1(Math.max(...row.F.map((f) => Math.max(...f.map((v, b) => dB(v) - dB(air[b]))))));
for (const row of out) for (const [k, c] of [['step', cues['ref-warden-step-8m']], ['voice', cues['ref-warden-voice-20m']]]) {
  const left = row.F.map((f) => Math.max(...c.map((v, b) => dB(v) - dB(f[b])))); row[k] = r1(Math.min(...left)); row[k + 'Gone'] = r1(left.filter((v) => v < -4).length * HOP / SR);
}
for (const row of out) delete row.F;
fs.writeFileSync(path.join(OUT, 'levels.json'), JSON.stringify(out, null, 1));
console.log('sound'.padEnd(24) + ' LUFS spread  peak   over | step left, s gone | voice left, s gone');
for (const o of out) console.log(o.name.padEnd(24) + [o.lufs, o.spread, o.peak, o.over, o.step, o.stepGone, o.voice, o.voiceGone].map((v) => String(v).padStart(7)).join(''));
await browser.close();
