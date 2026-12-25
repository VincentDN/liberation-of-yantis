// LoYa: a stand-in for a weaker PC. The beta site in a hidden, muted Chrome with a throwaway profile on a real graphics card, its page slowed down by
// Chrome's own processor throttle: x1, x2 ... take turns inside one raid, so they are compared on the same fight. Also timed: our code per stage and the graphics card.
// node weak-pc.mjs [outdir], with play-bot.js beside it.   env: URL  MAPS=lotissement  CASES=worst,quiet  QS=low,medium,high (auto: automatic quality, moving)  RATES=1,2,3,4
//   ROUNDS=3 (times each rate comes round)  SLICE=5 (s)  W,H  GPUNAME='ANGLE (Intel, Intel(R) UHD Graphics 620 ...)' what the game is told the card is   AB='EFC_LOW.off' a switch that is
//   set to true for half of the slices ("off:"); with EFC_EASE.off the other half eases at STEP=3 all the time (STEP=auto: as it decides by itself)   LOADRATE=1 the slowdown while the page and the map load   PRE=code run in the page before the raid   THEN=code run once the raid is on, such as 'efcUirOpen("inv")' to measure with the inventory open   CHROME ARGS PORT
// What it cannot show: a weak graphics card (gpu ms are this card's), a processor with fewer cores or that slows down when hot (only the page's own thread is slowed), little or slow memory.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const E = process.env, here = path.dirname(fileURLToPath(import.meta.url)), OUT = process.argv[2] || here, URL0 = E.URL || 'https://vincentdn.github.io/liberation-of-yantis/beta/index.html', W = +(E.W || 1920), H = +(E.H || 1080), WARM = +(E.WARM || 45);
const RATES = (E.RATES || '1,2,3,4').split(',').map(Number), ROUNDS = +(E.ROUNDS || 3), SLICE = +(E.SLICE || 5);
const CHROME = E.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', (E.LOCALAPPDATA || '') + '/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), bot = fs.readFileSync(path.join(here, 'play-bot.js'), 'utf8'), results = [];
async function one(map, quiet, q) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'loya-weak-')), port = +(E.PORT || 9381);
  const ch = spawn(CHROME, ['--headless=new', '--mute-audio', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--no-first-run', '--no-default-browser-check', ...(q === 'auto' ? [] : ['--disable-gpu-vsync', '--disable-frame-rate-limit']), `--window-size=${W},${H}`, ...(E.ARGS || '').split(' ').filter(Boolean), 'about:blank'], { stdio: 'ignore' });
  try {
    let t = null; for (let i = 0; i < 60 && !t; i++) { await wait(500); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page'); } catch { /* not up yet */ } }
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let id = 0; const wq = new Map(), errors = [];
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const p = wq.get(d.id); wq.delete(d.id); d.error ? p[1](new Error(d.error.message)) : p[0](d.result); } else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 200)); };
    const send = (method, params = {}) => new Promise((a, b) => { wq.set(++id, [a, b]); ws.send(JSON.stringify({ id, method, params })); });
    const ev = async (f, ...a) => { const r = await send('Runtime.evaluate', { expression: typeof f === 'string' ? f : `(${f})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    await send('Page.enable'); await send('Runtime.enable'); await send('Page.setBypassCSP', { enabled: true }); await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const chan = (/\/(beta|unstable)\//.exec(URL0) || [])[1], sk = (chan ? 'claudov-' + chan + ':' : '') + 'dc_settings', set = { quality: q, sv: 10, dynres: q === 'auto', eco: false, map, mode: 'raid', difficulty: 1, fpsMax: '0', perf: true };
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('${sk}', ${JSON.stringify(JSON.stringify(set))}); window.MATCH_COUNTDOWN = 0; window.EFC_TEST = true;
      ${E.GPUNAME ? `{ const g = WebGL2RenderingContext.prototype, f = g.getParameter; g.getParameter = function (k) { return k === 37446 ? ${JSON.stringify(E.GPUNAME)} : f.call(this, k); }; }` : ''}` });
    const slow = (rate) => send('Emulation.setCPUThrottlingRate', { rate }); await slow(+(E.LOADRATE || 1));
    const t0 = Date.now(); await send('Page.navigate', { url: URL0 });
    for (let i = 0; ; i++) { await wait(500); if (await ev(`typeof MATCH !== 'undefined' && MATCH.state === 'menu'`).catch(() => false)) break; if (i > 600) throw new Error('the menu never came'); }
    const menu = Date.now() - t0; await ev(bot + ';0'); if (E.PRE) await ev(E.PRE + ';0');
    const ally = (n, c) => ({ id: n, name: n, class: c, level: 5 }), all = [ally('mila', 'marksman'), ally('dragan', 'machinegunner'), ally('ivana', 'medic'), ally('petar', 'grenadier')];
    const op = { id: 'op-worst', region: 'kastro', seed: 11, night: !quiet, weather: quiet ? 'clear' : 'rain', allies: quiet ? all.slice(0, 1) : all, rebel: { id: 'player', name: 'Lead', level: 5, perks: { slowmo: 1 } }, news: [], response: quiet ? 0 : 3, op: 'depot', level: 'compound', map,
      volunteers: quiet ? [] : ['Khorava', 'Velekha', 'Marezha', 'Myrtia', 'Ghoravi'].map((from, i) => ({ id: 'from-' + i, name: from, from, class: 'volunteer', level: 1 })), strength: quiet ? 12 : 260, men: quiet ? 12 : 260, force: quiet ? 1 : 2.29 };
    const load = await ev(async (op) => {
      UPD.busy = true; let s = 12345; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; BOT.hook(); BOT.tough = 0;
      efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; const t0 = performance.now(); await mapEnsure(op.map); return Math.round(performance.now() - t0);
    }, op);
    await slow(1);
    const info = await ev(async (warm) => {
      const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 1; const gl = renderer.getContext(), names = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']; for (const n of names) gl[n] = () => {};
      startMatch({}); await BOT.step(1); const m0 = MATCH.time, live = BOT.live.bind(BOT); BOT.live = () => live() && MATCH.time - m0 < warm; await BOT.objective(); BOT.live = live;
      for (const n of names) delete gl[n]; window.requestAnimationFrame = raf;
      const S = window.WEAK = { k: '', from: 0, of: {} }; let last = 0; const base = frame, rec = pfrFrame;
      const of = () => (S.of[S.k] ||= { F: [], J: [], L: new Array(7).fill(0), calls: 0, tris: 0, gpu: [], look: [], S: [0, 0, 0, 0] });
      pfrFrame = function (now, iv, cpu) { if (S.k && now > S.from) { const o = of(); for (let i = 0; i < 7; i++) o.L[i] += PFR.lap[i]; } return rec.apply(this, arguments); };
      frame = function (t) { // the game's own loop, turning on the spot
        const n = performance.now(); if (S.k && n > S.from && last) of().F.push(n - last); last = n; PL.yaw = PL.ent.yaw += 0.35 * Math.min(0.05, S.dt = (n - (S.t || n)) / 1000); S.t = n;
        const x = base.apply(this, arguments); if (S.k && n > S.from) { const o = of(); o.J.push(performance.now() - n); if (typeof EFC_EASE !== 'undefined') o.S[EFC_EASE.step]++; o.calls += renderer.info.render.calls; o.tris += renderer.info.render.triangles; if (DYN.gpu) o.gpu.push(DYN.gpu); } return x;
      };
      requestAnimationFrame(frame); const d = gl.getExtension('WEBGL_debug_renderer_info');
      return { gpuName: d && gl.getParameter(d.UNMASKED_RENDERER_WEBGL), map: MAPL.id, men: entities.filter((e) => e.alive && !e.off).length, tier: RQ.tier, cores: navigator.hardwareConcurrency };
    }, WARM);
    if (E.THEN) await ev(E.THEN + ';0'); await wait(6000); const moves = [], AB = E.AB ? ['', 'off:'] : ['']; // the late shaders and the first seconds
    for (let r = 0; r < ROUNDS; r++) for (const rate of r % 2 ? RATES.slice().reverse() : RATES) for (const ab of (r + RATES.indexOf(rate)) % 2 ? AB.slice().reverse() : AB) {
      if (E.AB) await ev(`${E.AB} = ${!!ab}; ${/EFC_LOW/.test(E.AB) ? 'efcLowApply();' : ''} ${/EFC_EASE/.test(E.AB) ? (E.STEP === 'auto' ? 'if (EFC_EASE.off) efcEaseSet(0);' : `EFC_EASE.every = 1e9; efcEaseSet(EFC_EASE.off ? 0 : ${+(E.STEP || 3)});`) : ''} 0`); await slow(rate); await ev((k) => { WEAK.from = performance.now() + 900; WEAK.k = k; }, ab + 'x' + rate); await wait(SLICE * 1000 + 900);
      moves.push(await ev(() => { WEAK.k = ''; return [RQ.tier, +RQ.scale.toFixed(2), renderer.domElement.width, entities.filter((e) => e.alive && !e.off).length, typeof EFC_EASE !== 'undefined' ? EFC_EASE.step : 0]; }));
    }
    await slow(1);
    const r = await ev(() => {
      const out = {}, sum = (l) => l.reduce((a, b) => a + b, 0);
      for (const [k, o] of Object.entries(WEAK.of)) { const s = o.F.slice().sort((a, b) => a - b), n = s.length, at = (p) => +(s[Math.min(n - 1, Math.floor(n * p))] || 0).toFixed(1), j = o.J.length; out[k] = { fps: +((1000 * n) / sum(o.F)).toFixed(1), p50: at(0.5), p95: at(0.95), p99: at(0.99), max: at(1), over17: +((100 * s.filter((v) => v > 16.9).length) / n).toFixed(1), over33: +((100 * s.filter((v) => v > 33.4).length) / n).toFixed(1), js: +(sum(o.J) / j).toFixed(2), stages: Object.fromEntries(PFR_STEPS.map((n, i) => [n, +(o.L[i] / j).toFixed(2)])), gpu: +(sum(o.gpu) / (o.gpu.length || 1)).toFixed(2), calls: Math.round(o.calls / j), ktris: Math.round(o.tris / j / 1000), frames: n, steps: o.S }; }
      return { size: [renderer.domElement.width, renderer.domElement.height], tex: renderer.info.memory, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0, state: MATCH.state, rates: out };
    });
    fs.writeFileSync(path.join(OUT, `weak-${map}-${quiet ? 'quiet' : 'worst'}-${q}.jpg`), Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 })).data, 'base64'));
    const x = { map, quiet, q, menu, load, ...info, ...r, moves, errors: errors.slice(0, 3) }; results.push(x);
    console.log(`\n${map} ${quiet ? 'quiet' : 'heavy'} ${q}: menu ${menu} ms, map ${load} ms, ${info.men} men, ${r.size.join('x')} of ${W}x${H}, ${info.gpuName}`); for (const [k, v] of Object.entries(r.rates)) console.log(' ' + k.padEnd(8) + JSON.stringify(v)); if (q === 'auto' || E.AB) console.log(' moves ' + JSON.stringify(moves)); if (errors.length) console.log(errors.slice(0, 3)); ws.close();
  } catch (e) { console.log(map, quiet, q, 'FAILED', e.message); results.push({ map, quiet, q, failed: e.message }); }
  ch.kill(); await wait(1500); try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch { console.log('left behind:', prof); }
}
for (const map of (E.MAPS || 'lotissement').split(',')) for (const quiet of (E.CASES || 'worst,quiet').split(',')) for (const q of (E.QS || 'low,medium,high').split(',')) await one(map, quiet === 'quiet', q);
fs.writeFileSync(path.join(OUT, E.NAME || 'weak.json'), JSON.stringify({ at: new Date().toISOString(), cpu: os.cpus()[0].model, env: { RATES, SLICE, ROUNDS, GPUNAME: E.GPUNAME, AB: E.AB, LOADRATE: E.LOADRATE }, results }, null, 1));
