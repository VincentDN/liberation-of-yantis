// LoYa: how long the camp by the fire takes to open (W112), from the island's button (the page is asked for) to the first picture you can walk in, and where the
// time goes. Hidden, muted Chrome with a throwaway profile, the page's files read once before so that the network is not in it.
// node camp-time.mjs   env: URL, AT=oros,ghoravi  RUNS=1  WAYS=new,old (old: everything a raid loads, EFC_HOME_QUICK.off)  W,H  CHROME  ARGS  PORT. Needs Node 22+.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const E = process.env, URL0 = E.URL || 'https://vincentdn.github.io/liberation-of-yantis/beta/index.html', W = +(E.W || 1920), H = +(E.H || 1080), here = path.dirname(fileURLToPath(import.meta.url));
const CHROME = E.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', (E.LOCALAPPDATA || '') + '/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), q = E.Q || 'high', side = path.join(here, 'loya-home-save.mjs');
const { homeSave } = await import(new URL(fs.existsSync(side) ? './loya-home-save.mjs' : '../efc/loya-home-save.mjs', import.meta.url).href), save = homeSave();
/* In the page, before anything else: the moments of the opening, in ms since the page was asked for */
const marks = () => {
  const C = window.CAMP_T = { gaps: [] }, now = () => Math.round(performance.now()), mark = (k) => { if (C[k] === undefined) C[k] = now(); };
  let last = performance.now(); setInterval(() => { const n = performance.now(); if (n - last > 100) C.gaps.push(Math.round(n - last)); last = n; }, 10);
  const t = setInterval(() => {
    if (typeof efcHomeStart !== 'function' || typeof EFC_FOLK === 'undefined' || typeof startMatch !== 'function') return; clearInterval(t); mark('script');
    if (window.CAMP_OLD && typeof EFC_HOME_QUICK !== 'undefined') EFC_HOME_QUICK.off = true;
    UPD.busy = true; // no reload for a new build in the middle of it
    const w = (k, f) => async function (...a) { mark(k + '0'); try { return await f.apply(this, a); } finally { mark(k + '1'); } }, s = (k, f) => function (...a) { mark(k + '0'); try { return f.apply(this, a); } finally { mark(k + '1'); } };
    /* eslint-disable no-global-assign */
    menuLoading = w('screen', menuLoading); mapEnsure = w('map', mapEnsure); efcGunWarmLoad = w('guns', efcGunWarmLoad); efcSoundWarmWait = w('sounds', efcSoundWarmWait); mapCompile = w('compile', mapCompile);
    efcHomeFolkBuild = s('folk', efcHomeFolkBuild); startMatch = s('start', startMatch);
    const b = setInterval(() => { if (GPUX.booted) { mark('booted'); clearInterval(b); } }, 5);
    const base = frame; frame = function (...a) { const live = MATCH.state === 'playing' && EFC_HOME.on, n = now(), had = live && !C.fifth && new Set(renderer.info.programs), r = base.apply(this, a); if (had) for (const p of renderer.info.programs) if (!had.has(p)) (C.late ||= []).push(p.name || p.type); if (live) { if (C.first === undefined) C.firstStart = n; mark('first'); C.frames = (C.frames || 0) + 1; if (C.frames === 5) mark('fifth'); } return r; };
  }, 1);
};
async function one(at, old) {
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
    const chan = (/\/(beta|unstable)\//.exec(URL0) || [])[1], sk = (chan ? 'claudov-' + chan + ':' : '') + 'dc_settings', set = { quality: q, sv: 7, dynres: false, eco: false, map: 'simoun', mode: 'raid', difficulty: 1, fpsMax: '0', perf: true };
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('${sk}', ${JSON.stringify(JSON.stringify(set))}); window.CAMP_OLD = ${old}; for (const k of ['loya-campaign-v1', '${chan ? 'claudov-' + chan + ':' : ''}loya-campaign-v1']) localStorage.setItem(k, ${JSON.stringify(JSON.stringify(save))}); (${marks})();` });
    // the menu first, once: the files are then on this machine, as for somebody who comes from the island map
    await send('Page.navigate', { url: URL0 }); for (let i = 0; !await ev(`typeof GPUX !== 'undefined' && GPUX.booted`).catch(() => false); i++) { if (i > 600) throw new Error('the menu never came'); await wait(500); }
    await wait(3000); await send('Page.navigate', { url: new URL('version.json', URL0).href }); await wait(500);
    await send('Page.navigate', { url: URL0 + '#camp=Camp&at=' + at });
    for (let i = 0; !await ev('!!window.CAMP_T && CAMP_T.fifth > 0').catch(() => false); i++) { if (i > 600) throw new Error('the camp never opened: ' + await ev('MAPL.msg')); await wait(500); }
    const r = await ev(() => ({ ...CAMP_T, gaps: CAMP_T.gaps.sort((a, b) => b - a).slice(0, 6), site: EFC_HOME.site, map: MAPL.id, steps: MAPL.T.filter((x) => x[1] > 100), warm: EFC_GUNWARM.last && { n: EFC_GUNWARM.last.keys.length, ms: EFC_GUNWARM.last.ms, looks: EFC_GUNWARM.last.looks, pics: EFC_GUNWARM.last.pics }, programs: renderer.info.programs.length, audio: !!AU.ctx }));
    console.log(JSON.stringify({ at, way: old ? 'old' : 'new', total: r.first, ...r, errors: errors.slice(0, 3) })); ws.close();
  } catch (e) { console.log(at, old, 'FAILED', e.message); }
  ch.kill(); await wait(1500); try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch { console.log('left behind:', prof); }
}
for (const at of (E.AT || 'oros,ghoravi,myrtia,lithia,korfos').split(',')) for (let i = 0; i < +(E.RUNS || 1); i++) for (const way of (E.WAYS || 'new').split(',')) await one(at, way === 'old');
