// LoYa: where the time goes from the island's button (the raid's page is asked for) to the first pictures of the raid, on the processor. Headless with a software
// graphics card, which would hide what a PC does: so by default the card is acted (CARD=real: the software one). Nothing is drawn, and a shader program is ready
// SHADER ms after its turn comes on one of 4 compiling threads, in the background, as Chrome does on a PC; asking for one too soon stands still until it is ready.
// 100 ms makes "Compiling shaders" take about as long as on Rocinante. The times are not a PC's: compare builds in turns, one run at a time.
// node tools/dev/loya/load-profile.mjs [map=outpost] [runs=1]   env: DIST=another build's dist, CARD=real, SHADER=100, WARM=1 (the page was opened once before: files, code and prepared data
// are kept, as for a second raid of the evening), TOP=25, Q=high, READ=ms on the operator screen before Ready up, INC=name,name (time inside these functions, everything they call included)
import { createServer } from 'node:http'; import { readFileSync, statSync, writeFileSync } from 'node:fs'; import { join, extname, resolve, sep } from 'node:path'; import { fileURLToPath } from 'node:url';
import { launchEfcBrowser } from '../efc/harness.mjs';
const E = process.env, root = resolve(E.DIST || join(resolve(fileURLToPath(import.meta.url), '../../../..'), 'dist')), map = process.argv[2] || 'outpost', runs = +(process.argv[3] || 1);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const server = createServer((req, res) => {
  const p = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  try { if (!p.startsWith(root + sep)) throw 0; const st = statSync(p); if (!st.isFile()) throw 0; const tag = `"${st.size}-${st.mtimeMs | 0}"`; // kept for ten minutes, as GitHub Pages says
    if (req.headers['if-none-match'] === tag) { res.writeHead(304); res.end(); return; }
    res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream', 'cache-control': 'max-age=600', etag: tag }); res.end(readFileSync(p)); } catch { res.writeHead(404); res.end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/index.html`;
const op = { id: 'op-load', region: 'x', op: map === 'outpost' ? 'outpost' : 'checkpoint', map, seed: 11, night: false, weather: 'clear', response: 1, strength: 12, men: 12, force: 1, intent: 'capture', target: 'Oros', allies: [], rebel: { id: 'player', name: 'Lead rebel', level: 3, perks: {} } };
const set = { quality: E.Q || 'high', sv: 7, dynres: false, eco: false, map: 'simoun', mode: 'raid', difficulty: 1 };
/* In the page before anything else: the moments of the loading */
const marks = () => {
  const T = window.LOAD_T = {}, mark = (k) => { if (T[k] === undefined) T[k] = Math.round(performance.now()); };
  const t = setInterval(() => {
    if (typeof mapEnsure !== 'function' || typeof startMatch !== 'function' || typeof GPUX === 'undefined') return; clearInterval(t); mark('script'); UPD.busy = true;
    /* eslint-disable no-global-assign */
    const w = (k, f) => async function (...a) { mark(k + '0'); try { return await f.apply(this, a); } finally { mark(k + '1'); } };
    mapEnsure = w('map', mapEnsure); mapCompile = w('compile', mapCompile); efcGunWarmLoad = w('guns', efcGunWarmLoad); efcSoundWarmWait = w('sounds', efcSoundWarmWait);
    const sm = startMatch; startMatch = function (...a) { mark('start0'); try { return sm.apply(this, a); } finally { mark('start1'); } };
    const b = setInterval(() => { if (GPUX.booted) { mark('booted'); clearInterval(b); } }, 5);
    const base = frame; frame = function (...a) { const live = MATCH.state === 'playing', r = base.apply(this, a); if (live) { T.frames = (T.frames || 0) + 1; mark('first'); if (T.frames === 5) mark('fifth'); } return r; };
  }, 1);
};
/* The acted graphics card, before any page script */
const card = (cost) => {
  const G = WebGL2RenderingContext.prototype, K = 'KHR_parallel_shader_compile', DONE = 0x91B1, born = new WeakMap(), lanes = [0, 0, 0, 0], N = window.CARD_N = { programs: 0, stood: 0, stoodMs: 0 };
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer', 'generateMipmap', 'readPixels', 'clear', 'finish']) G[n] = () => {};
  const ext = G.getExtension; G.getExtension = function (n) { return n === K ? { COMPLETION_STATUS_KHR: DONE } : ext.call(this, n); };
  const link = G.linkProgram; G.linkProgram = function (p) { const i = lanes.indexOf(Math.min(...lanes)); born.set(p, lanes[i] = Math.max(performance.now(), lanes[i]) + cost); N.programs++; link.call(this, p); };
  const read = (p) => { const t = p && born.get(p), t0 = performance.now(); if (!t || t <= t0) return; N.stood++; while (performance.now() < t); N.stoodMs += Math.round(performance.now() - t0); };
  const param = G.getProgramParameter; G.getProgramParameter = function (p, k) { if (k === DONE) return !(born.get(p) > performance.now()); read(p); return param.call(this, p, k); };
  for (const n of ['useProgram', 'getProgramInfoLog', 'getActiveUniform', 'getActiveAttrib', 'getUniformLocation', 'getAttribLocation']) { const o = G[n]; G[n] = function (p, ...a) { read(p); return o.call(this, p, ...a); }; }
};
const all = [], GL = /readRenderTargetPixels|^gl\.|^tex(Sub)?(Image|Storage)|^(G\.<computed>|read$|compileShader|linkProgram|getProgram|getShader|getUniform|getActive|bufferData|bufferSubData|finish|readPixels|drawElements|drawArrays|useProgram|uniform|generateMipmap|clear$|shaderSource)/;
for (let i = 0; i < runs; i++) {
  const browser = await launchEfcBrowser(['--mute-audio', '--autoplay-policy=no-user-gesture-required']), ctx = await browser.newContext({ viewport: { width: 320, height: 180 }, bypassCSP: true }), errors = [];
  const open = async (profile) => {
    const page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url.replace('index.html', 'version.json'));
    await page.evaluate(([s, o]) => { localStorage.setItem('dc_settings', s); localStorage.setItem('loya-op', o); }, [JSON.stringify(set), JSON.stringify(op)]);
    if (E.CARD !== 'real') await page.addInitScript(`(${card})(${+(E.SHADER || 100)});`); await page.addInitScript(`(${marks})();`); await page.addInitScript('Math.random = (() => { let a = 7; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();');
    const c = await ctx.newCDPSession(page); if (profile) { await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 1000 }); await c.send('Profiler.start'); }
    await page.goto(url + '#loya-op'); await page.waitForFunction(() => document.querySelector('#scr-loyaop.on [data-lo=ready]'), null, { timeout: 90000, polling: 50 });
    await page.waitForTimeout(+(E.READ || 0)); // the player looks at the operator screen
    await page.evaluate(() => { LOCK.fallback = true; LOAD_T.ready = Math.round(performance.now()); document.querySelector('#scr-loyaop [data-lo=ready]').click(); });
    await page.waitForFunction(() => LOAD_T.fifth, null, { timeout: 200000, polling: 100 });
    const at = await page.evaluate(() => performance.now()), prof = profile && (await c.send('Profiler.stop')).profile; // (page clock at the end of the profile: lines the two up)
    if (!profile) await page.waitForTimeout(3000);
    const r = await page.evaluate(() => ({ t: LOAD_T, map: MAPL.id, steps: MAPL.T, boot: BOOT_T, warm: EFC_GUNWARM.last && { n: EFC_GUNWARM.last.keys.length, ms: EFC_GUNWARM.last.ms, looks: EFC_GUNWARM.last.looks.ms, pics: EFC_GUNWARM.last.pics.ms }, sounds: EFC_SOUNDWARM.last, programs: renderer.info.programs.length, card: window.CARD_N, guns: EFC_GUNWARM.last && EFC_GUNWARM.last.keys, seed: EFC_W.seed, keys: renderer.info.programs.map((p) => [p.name, p.usedTimes, p.cacheKey.replace(/\s+/g, ' ')]) }));
    await page.close(); return { ...r, prof, at };
  };
  if (E.WARM) await open(false);
  const r = await open(E.PROF !== '0'); all.push(r); console.log(JSON.stringify({ ...r, prof: undefined, at: undefined, keys: undefined, errors: errors.slice(0, 3) })); await browser.close();
  if (!r.prof) continue;
  const P = r.prof, nodes = new Map(P.nodes.map((n) => [n.id, n])), self = new Map(), up = new Map(), add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
  for (const n of P.nodes) for (const c of n.children || []) up.set(c, n.id);
  const nameOf = (n) => `${n.callFrame.functionName || '(anonymous)'} ${n.callFrame.url.split('/').pop().slice(0, 14)}:${n.callFrame.lineNumber + 1}`, ms = new Map(); P.samples.forEach((s, j) => add(ms, s, P.timeDeltas[j] / 1000));
  const inc = new Map(); for (const [id, v] of ms) { add(self, nameOf(nodes.get(id)), v); const seen = new Set(); for (let q = id; q; q = up.get(q)) { const k = nameOf(nodes.get(q)); if (!seen.has(k)) { seen.add(k); add(inc, k, v); } } }
  // between the marks: our own code, calls to the graphics card (or waits inside them), and nothing on the main thread (downloads, decoding, compiling in the background)
  const T = Object.entries(r.t).filter(([k]) => k !== 'frames').sort((a, b) => a[1] - b[1]), split = T.map(() => [0, 0, 0]); let clock = r.at - (P.endTime - P.startTime) / 1000;
  P.samples.forEach((id, j) => { const d = P.timeDeltas[j] / 1000; clock += d; let q = T.length - 1; while (q >= 0 && T[q][1] > clock) q--; if (q < 0) return; const n = nodes.get(id), f = n.callFrame.functionName; split[q][/^\((idle|program)\)$/.test(f) ? 2 : GL.test(f) ? 1 : 0] += d; });
  console.log('FROM THE MARK ON: ms, of which our code / graphics calls / main thread free'); T.forEach(([k, t], q) => { if (q < T.length - 1) console.log(`${k.padEnd(9)} ${String(T[q + 1][1] - t).padStart(6)}  ${split[q].map((v) => v.toFixed(0).padStart(6)).join('')}`); });
  if (E.PHASE) { const [from, to] = E.PHASE.split(',').map((k) => r.t[k]), S2 = new Map(), I2 = new Map(); let c = r.at - (P.endTime - P.startTime) / 1000; // PHASE=map0,compile0: only between two marks
    P.samples.forEach((id, j) => { const d = P.timeDeltas[j] / 1000; c += d; if (c < from || c > to) return; add(S2, nameOf(nodes.get(id)), d); const seen = new Set(); for (let q = id; q; q = up.get(q)) { const k = nameOf(nodes.get(q)); if (!seen.has(k)) { seen.add(k); add(I2, k, d); } } }); self.clear(); inc.clear(); for (const [k, v] of S2) self.set(k, v); for (const [k, v] of I2) inc.set(k, v); }
  if (E.SAVE) writeFileSync(E.SAVE, JSON.stringify({ keys: r.keys, t: r.t, at: r.at, P }));
  const show = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${v.toFixed(0).padStart(7)} ${k}`).join('\n');
  console.log('SELF, ms\n' + show(self, +(E.TOP || 25))); console.log('WITH WHAT THEY CALL, ms\n' + show(E.INC ? new Map([...inc].filter(([k]) => E.INC.split(',').some((x) => k.startsWith(x)))) : inc, +(E.TOP || 25) * 2));
}
server.close();
