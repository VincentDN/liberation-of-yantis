// LoYa: what happens in the slowest single pictures of a heavy raid, headless: the game's own frames, 60 a second of game time, nothing drawn (graphics calls are empty), always the same dice.
// node slow-frames.mjs [map] [secs]   env: BATTLE=suburbs SIZE=huge (a large battle instead, on one core)  OP='{"op":"column"}'  QUALITY=high  SEED=1  TOP=12 (pictures shown)  SKIP=5 (s left out at the start)  PRE='code run in the page first'  SHOW='an expression to print at the end'
//   PLAY=0 (no throws, reloads or gun changes by the player)  THROTTLE=1  JSON=file (every picture's ms, to compare runs)  ALLOC=1 (instead: what fills the memory, KB a picture by function)  DIST=folder of another build  ARGS='--js-flags=--trace-gc' (browser flags, ; between)
// First the spread, then for each slow picture what it did more of than an ordinary one (the game's events in it, graphics uploads, functions), then the same summed over the slowest 2 %.
// ms are this machine's: compare runs. A single slow picture may be the machine's: believe what comes back in several runs, or what names its own cause.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const E = process.env, here = path.dirname(fileURLToPath(import.meta.url)); if (E.DIST) E.EFC_TEST_URL = pathToFileURL(path.resolve(E.DIST, 'index.html')).href;
const { openGame, launchEfcBrowser } = await import('../efc/harness.mjs'), [map = 'claudov', secs = '60'] = process.argv.slice(2), TOP = +(E.TOP || 12), SLOW = +(E.SLOW || 2) / 100;
const ally = (id, c) => ({ id, name: id, class: c, level: 5 }), op = { id: 'op-worst', region: 'kastro', seed: 11, night: true, weather: 'rain', allies: [ally('mila', 'marksman'), ally('dragan', 'machinegunner'), ally('ivana', 'medic'), ally('petar', 'grenadier')], rebel: { id: 'player', name: 'Lead', level: 5, perks: { slowmo: 1 } }, news: [], response: 3, op: 'depot', level: 'compound', map, volunteers: ['Khorava', 'Velekha', 'Marezha', 'Myrtia', 'Ghoravi'].map((from, i) => ({ id: 'from-' + i, name: from, from, class: 'volunteer', level: 1 })), strength: 260, men: 260, force: 2.29, ...JSON.parse(E.OP || '{}') };
const { browser, page, errors } = await openGame({ browser: await launchEfcBrowser(['--mute-audio', ...(E.ARGS || '').split(';').filter(Boolean)]), noMap: true, w: 1920, h: 1080, settings: { quality: E.QUALITY || 'high', difficulty: 1, dynres: false, fpsMax: '0' } });
await page.evaluate(fs.readFileSync(path.join(here, 'play-bot.js'), 'utf8'));
await page.evaluate(async ([op, seed, pre, battle, size]) => {
  let s = seed * 7919; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  UPD.busy = true; if (!battle) EFC.loya.test = EFC_LOYA_RAID.test = true; LOCK.fallback = true; BOT.hook(); BOT.tough = 0; if (pre) (0, eval)(pre);
  try { initAudio(); } catch { /* no sound device */ } await new Promise((r) => setTimeout(r, 4000)); window.GO = !battle;
  if (battle) { EFC_CORE2.on = false; /* both halves in one: a worker cannot follow pictures made without a pause */ const gl = renderer.getContext(); for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) gl[n] = () => {}; EFC_BATTLE_FIGHT.wait = 5; efcBattleStart(battle, size); } else { efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; await mapEnsure(op.map); }
}, [op, +(E.SEED || 1), E.PRE || '', E.BATTLE || '', E.SIZE || 'huge']);
if (E.BATTLE) await page.waitForFunction(() => MATCH.state === 'playing', null, { timeout: 90000, polling: 200 });
await page.evaluate((skip) => {
  window.requestAnimationFrame = () => 1; const gl = renderer.getContext(); window.GLC = {};
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer', 'generateMipmap']) gl[n] = () => {};
  const px = (a) => (typeof a[a.length - 1] === 'object' && a[a.length - 1] && (a[a.length - 1].width || a[a.length - 1].videoWidth) ? a[a.length - 1].width * a[a.length - 1].height * 4 : a.find((x) => x && x.byteLength)?.byteLength || 0);
  for (const n of ['texImage2D', 'texSubImage2D', 'texStorage2D', 'texImage3D', 'texSubImage3D', 'compressedTexImage2D', 'bufferData', 'bufferSubData', 'compileShader', 'linkProgram', 'getProgramParameter', 'getProgramInfoLog', 'getShaderParameter', 'readPixels', 'finish', 'getError', 'renderbufferStorage', 'clientWaitSync', 'createTexture', 'createBuffer', 'createFramebuffer', 'checkFramebufferStatus']) {
    const f = gl[n]; gl[n] = function (...a) { const t = performance.now(); try { return f.apply(gl, a); } finally { const c = GLC[n] || (GLC[n] = [0, 0, 0]); c[0]++; c[1] += performance.now() - t; c[2] += px(a); } };
  }
  if (GO) startMatch({}); window.T = performance.now(); window.F = []; window.EVS = []; const em = efcEmit; efcEmit = function (n, ...a) { if (F.rec && !/^(tick|frame|hud:|sound|step)/.test(n) && EVS.length < 40) EVS.push(n); return em.call(this, n, ...a); }; // eslint-disable-line no-global-assign
  const add = scene.add.bind(scene); window.ADDED = 0; scene.add = function (...o) { ADDED += o.length; return add(...o); };
  window.ONE = () => { EVS.length = 0; ADDED = 0; for (const k in GLC) GLC[k][0] = GLC[k][1] = GLC[k][2] = 0; const a = performance.now(); frame(T += 1000 / 60); const b = performance.now(); void document.documentElement.offsetHeight; /* what the browser does by itself between two pictures: not counted */ if (F.rec) F.push([a, b - a, MATCH.time, EVS.slice(), Object.entries(GLC).filter(([, v]) => v[1] > 0.3 || v[2] > 1e5 || /compile|link|read|finish/.test('') ).map(([k, v]) => k + ' x' + v[0] + ' ' + v[1].toFixed(1) + 'ms ' + Math.round(v[2] / 1024) + 'K'), ADDED, entities.filter((e) => e.alive && !e.off).length]); };
  window.LIVE = () => (GO ? BOT.live() : MATCH.state === 'playing');
  BOT.step = function (s, each) { for (let i = 0; i < s * 60 && LIVE() && !(F.rec && MATCH.time > F.end); i++) { if (each && each(1 / 60) === true) return true; ACT(); this.shoot(); ONE(); } return false; };
  let k = 0; window.PLAY = true; window.ACT = () => { k++; if (!PLAY || !PL.ent.alive || !F.rec) return; const me = PL.ent;
    if (k % 240 === 0) { const ids = NADE_IDS, type = ids[(k / 240) % ids.length], a = entEye(me, new V3()), d = new V3(-Math.sin(me.yaw), 0.35, -Math.cos(me.yaw)); PL.nadeType = type; EVS.push('throw ' + type); spawnNade(me, a.addScaledVector(d, 0.6), d.multiplyScalar(13), 2.2, type); }
    if (me.ammoLeft === 0 || k % 900 === 0) startReload(); if (k % 1500 === 0) quickSwap(); PL.held = k % 180 < 50; if (k % 180 === 0) PL.queued = true; };
  for (let i = 0; i < 60 * skip; i++) ONE();
}, +(E.SKIP || 5));
const cdp = await page.context().newCDPSession(page); if (E.THROTTLE) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +E.THROTTLE });
if (E.ALLOC) { await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.startSampling', { samplingInterval: 65536, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); }
await cdp.send('Profiler.enable'); if (!E.ALLOC) await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); if (!E.ALLOC) await cdp.send('Profiler.start');
const r = await page.evaluate(([secs, play]) => {
  PLAY = play; window.slowMark = () => { const t = performance.now(); let x = 0; while (performance.now() - t < 6) x += Math.sqrt(x + 1); return t; };
  const t0 = slowMark(); F.rec = true; F.end = MATCH.time + secs; const from = MATCH.time;
  if (GO) { BOT.objective(); while (LIVE() && MATCH.time < F.end) { const m = MATCH.time; BOT.step(1); if (MATCH.time === m) break; } }
  else while (LIVE() && MATCH.time < F.end) { if (F.length % 240 === 0) { const foes = efcBattleFoes(), R = EFC_ALLY.on.filter((b) => b.alive && !b.off), me = PL.ent; if (foes.length && R.length) { const near = (b) => Math.min(...foes.map((f) => f.pos.distanceTo(b.pos))), b = R.reduce((a, c) => (near(c) < near(a) ? c : a)); me.pos.copy(b.pos); me.vel.set(0, 0, 0); const f = foes.reduce((a, c) => (c.pos.distanceTo(me.pos) < a.pos.distanceTo(me.pos) ? c : a)); PL.yaw = me.yaw = Math.atan2(-(f.pos.x - me.pos.x), -(f.pos.z - me.pos.z)); PL.pitch = me.pitch = 0; } } ACT(); ONE(); }
  return { t0, from, F: F.slice(), state: MATCH.state };
}, [+secs, E.PLAY !== '0']);
if (E.SHOW) console.log(JSON.stringify(await page.evaluate(E.SHOW), null, 1));
if (E.ALLOC) {
  const { profile: H } = await cdp.send('HeapProfiler.stopSampling'), own = {}, all = {}, nn = r.F.length, name = (x) => (x.callFrame.functionName || '(anon)') + ':' + (x.callFrame.lineNumber + 1);
  const walk = (x, up) => { const k = name(x), me = x.selfSize, first = !up.has(k); if (first) up.add(k); own[k] = (own[k] || 0) + me; let t = me; for (const c of x.children) t += walk(c, up); if (first) { all[k] = (all[k] || 0) + t; up.delete(k); } return t; }; const total = walk(H.head, new Set());
  const list = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, +(E.TOP || 45)).map(([k, v]) => (v / 1024 / nn).toFixed(2).padStart(7) + ' ' + k), A = list(own), B = list(all); console.log(map, 'pictures', nn, 'KB a picture', (total / 1024 / nn).toFixed(1)); A.forEach((a, i) => console.log(a.padEnd(50) + (B[i] || ''))); await browser.close(); process.exit(0);
}
const { profile } = await cdp.send('Profiler.stop'), by = new Map(profile.nodes.map((n) => [n.id, n])), par = new Map(); for (const n of profile.nodes) for (const c of n.children || []) par.set(c, n.id);
let at = profile.startTime, off = null; const S = profile.samples.map((id, i) => { at += profile.timeDeltas[i]; if (off === null && by.get(id).callFrame.functionName.endsWith('slowMark')) off = at / 1000 - r.t0; return [at, id]; });
const F = r.F, n = F.length, sorted = F.map((f) => f[1]).sort((a, b) => a - b), q = (p) => sorted[Math.min(n - 1, Math.floor(n * p))].toFixed(1), med = +q(0.5), key = (x) => (x.callFrame.functionName || '(anon)') + ':' + (x.callFrame.lineNumber + 1);
console.log(E.BATTLE ? E.BATTLE + ' ' + (E.SIZE || 'huge') : map, 'pictures', n, r.state, '| ms: median', q(0.5), '95 %', q(0.95), '99 %', q(0.99), '99.9 %', q(0.999), 'longest', q(1), '| over 2x median', F.filter((f) => f[1] > 2 * med).length, '| over 3x', F.filter((f) => f[1] > 3 * med).length, '| men', F[0][6], '->', F[n - 1][6]);
if (E.JSON) fs.writeFileSync(E.JSON, JSON.stringify(F.map((f) => [+f[2].toFixed(2), +f[1].toFixed(2), f[3], f[4]])));
// each sample into its picture, inclusive per function. A gap of over 1.5 ms between two samples (they come every 0.2 ms) is this machine giving the processor to somebody else: taken off, unless it is memory being collected
const inc = F.map(() => ({})), deep = {}, stall = F.map(() => 0); let fi = 0;
for (let i = 0; i < S.length - 1; i++) {
  const t = S[i][0] / 1000 - off; while (fi < n - 1 && t >= F[fi + 1][0]) fi++; if (t < F[fi][0] || t > F[fi][0] + F[fi][1]) continue;
  let d = profile.timeDeltas[i + 1] / 1000; const me = by.get(S[i][1]), o = inc[fi], seen = new Set(), gc = me.callFrame.functionName === '(garbage collector)'; if (d > 1.5 && !gc) { stall[fi] += d - 0.25; d = 0.25; }
  const path = []; for (let k = S[i][1]; k; k = par.get(k)) path.push(k); path.forEach((k, j) => { const kk = key(by.get(k)); if (!seen.has(kk)) { seen.add(kk); o[kk] = (o[kk] || 0) + d; const D = deep[kk] || (deep[kk] = [0, 0]); D[0] += path.length - j; D[1]++; } });
  const own = 'own ' + key(me); o[own] = (o[own] || 0) + d;
}
F.forEach((f, i) => { f[1] = Math.max(0, f[1] - stall[i]); }); const s2 = F.map((f) => f[1]).sort((a, b) => a - b), q2 = (p) => s2[Math.min(n - 1, Math.floor(n * p))].toFixed(1), m2 = +q2(0.5);
console.log('without this machine\'s own interruptions: median', q2(0.5), '95 %', q2(0.95), '99 %', q2(0.99), '99.9 %', q2(0.999), 'longest', q2(1), '| over 2x median', F.filter((f) => f[1] > 2 * m2).length, '| over 3x', F.filter((f) => f[1] > 3 * m2).length, '| memory collected', F.reduce((a, f, i) => a + (inc[i]['(garbage collector):0'] || 0), 0).toFixed(0), 'ms in all, longest', Math.max(...inc.map((o) => o['(garbage collector):0'] || 0)).toFixed(1));
const order = F.map((f, i) => i).sort((a, b) => F[b][1] - F[a][1]), usual = order.slice(Math.floor(n * 0.3), Math.floor(n * 0.7)), base = {}; for (const i of usual) for (const k in inc[i]) base[k] = (base[k] || 0) + inc[i][k] / usual.length;
const more = (o, m) => { const L = Object.entries(o).map(([k, v]) => [k, v - (base[k] || 0)]).filter(([k, v]) => v > m && !/^(own )?(\(root\)|evaluate|frame|window\.ONE|goTo|objective|step|\(program\)):/.test(k)).sort((a, b) => b[1] - a[1]), dp = (k) => (deep[k] ? deep[k][0] / deep[k][1] : 0); return L.filter(([k, v]) => k.startsWith('own ') || !L.some(([k2, v2]) => k2 !== k && !k2.startsWith('own ') && v2 > v * 0.93 && v2 <= v * 1.03 && dp(k2) > dp(k))); }; // of a chain of callers only the innermost
for (const i of order.slice(0, TOP)) { const f = F[i]; console.log('\n' + f[1].toFixed(1) + ' ms at ' + (f[2] - r.from).toFixed(2) + ' s | events: ' + (f[3].join(' ') || '-') + ' | graphics: ' + (f[4].join(', ') || '-') + ' | scene.add ' + f[5]); console.log('   ' + more(inc[i], 0.5).slice(0, 26).map(([k, v]) => k + ' +' + v.toFixed(1)).join('  ')); }
const slow = order.slice(0, Math.max(1, Math.round(n * SLOW))), sum = {}; for (const i of slow) for (const k in inc[i]) sum[k] = (sum[k] || 0) + inc[i][k] / slow.length;
console.log('\nthe slowest ' + SLOW * 100 + ' % (' + slow.length + ' pictures), ms more than an ordinary one:'); const M = more(sum, 0.08), A = M.filter((m) => !m[0].startsWith('own ')).slice(0, 50), B = M.filter((m) => m[0].startsWith('own ')).slice(0, 50); for (let i = 0; i < Math.max(A.length, B.length); i++) console.log(((A[i] ? A[i][1].toFixed(2).padStart(6) + ' ' + A[i][0] : '')).padEnd(56) + (B[i] ? B[i][1].toFixed(2).padStart(6) + ' ' + B[i][0].slice(4) : ''));
if (errors.length) console.log(errors.slice(0, 3)); await browser.close();
