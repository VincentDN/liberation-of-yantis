// LoYa: how long a map takes to load on a real graphics card, and how long the loading page stands still. Hidden, muted Chrome, a throwaway profile for every
// load (so no program is remembered). Each map is loaded with the textures' programs prepared ahead (W51, texLabWarm) and the old way, in turns.
// node real-load.mjs   env: URL, MAPS=lotissement,embruns  RUNS=2  W,H  CHROME=path  ARGS=extra chrome flags  PORT. Needs Node 22+, nothing to install.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process';
const E = process.env, URL0 = E.URL || 'https://vincentdn.github.io/liberation-of-yantis/beta/index.html', W = +(E.W || 1920), H = +(E.H || 1080);
const CHROME = E.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', (E.LOCALAPPDATA || '') + '/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), q = 'high';
async function one(map, old) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'loya-perf-')), port = +(E.PORT || 9377);
  const ch = spawn(CHROME, ['--headless=new', '--mute-audio', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--no-first-run', '--no-default-browser-check', '--disable-gpu-vsync', '--disable-frame-rate-limit', `--window-size=${W},${H}`, ...(E.ARGS || '').split(' ').filter(Boolean), 'about:blank'], { stdio: 'ignore' });
  try {
    let t = null; for (let i = 0; i < 60 && !t; i++) { await wait(500); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page'); } catch { /* not up yet */ } }
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let id = 0; const wq = new Map(), errors = [];
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const p = wq.get(d.id); wq.delete(d.id); d.error ? p[1](new Error(d.error.message)) : p[0](d.result); } else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 200)); };
    const send = (method, params = {}) => new Promise((a, b) => { wq.set(++id, [a, b]); ws.send(JSON.stringify({ id, method, params })); });
    const ev = async (f, ...a) => { const r = await send('Runtime.evaluate', { expression: typeof f === 'string' ? f : `(${f})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    await send('Page.enable'); await send('Runtime.enable'); await send('Page.setBypassCSP', { enabled: true }); await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const chan = (/\/(beta|unstable)\//.exec(URL0) || [])[1], sk = (chan ? 'claudov-' + chan + ':' : '') + 'dc_settings', set = { quality: q, sv: 7, dynres: false, eco: false, map, mode: 'raid', difficulty: 1, fpsMax: '0', perf: true };
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('${sk}', ${JSON.stringify(JSON.stringify(set))}); window.MATCH_COUNTDOWN = 0; window.EFC_TEST = true;` });
    const t0 = Date.now(); await send('Page.navigate', { url: URL0 });
    for (let i = 0; ; i++) { await wait(500); if (await ev(`typeof MATCH !== 'undefined' && MATCH.state === 'menu'`).catch(() => false)) break; if (i > 600) throw new Error('the menu never came'); }
    const menu = Date.now() - t0;
    const r = await ev(async (map, old) => {
      UPD.busy = true; // a new build on the site must not reload the page in the middle of a load (09h-update.js)
      // the old way: nothing prepared, every material thrown away at once
      if (old) { TLAB.off = true; Object.defineProperty(TLAB, 'hold', { get: () => null, set() {} }); }
      let tex = 0, last = performance.now(), on = true; const gaps = [], bt = buildTextures, ch = new MessageChannel();
      buildTextures = function () { const t = performance.now(); bt.apply(this, arguments); tex = performance.now() - t; }; // eslint-disable-line no-global-assign
      ch.port1.onmessage = () => { const n = performance.now(); if (n - last > 50) gaps.push(Math.round(n - last)); last = n; if (on) setTimeout(() => ch.port2.postMessage(0), 4); }; ch.port2.postMessage(0);
      const t0 = performance.now(); await mapEnsure(map); const load = Math.round(performance.now() - t0); await new Promise((r) => setTimeout(r, 50)); on = false;
      const d = renderer.getContext().getExtension('WEBGL_debug_renderer_info'), s = gaps.slice().sort((a, b) => b - a);
      return { gpu: d && renderer.getContext().getParameter(d.UNMASKED_RENDERER_WEBGL), parallel: renderer.extensions.has('KHR_parallel_shader_compile'), load, buildTextures: Math.round(tex), longest: s.slice(0, 5), stillTotal: s.reduce((a, b) => a + b, 0), steps: MAPL.T.filter((x) => x[1] > 150), ahead: TLAB.last };
    }, map, old);
    console.log(JSON.stringify({ map, way: old ? 'old' : 'new', menu, ...r, errors: errors.slice(0, 3) })); ws.close();
  } catch (e) { console.log(map, old, 'FAILED', e.message); }
  ch.kill(); await wait(1500); try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch { console.log('left behind:', prof); }
}
for (const map of (E.MAPS || 'lotissement,embruns').split(',')) for (let i = 0; i < +(E.RUNS || 2); i++) for (const old of i % 2 ? [false, true] : [true, false]) await one(map, old);
