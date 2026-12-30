// LoYa: an ordinary heavy raid in real time on a real graphics card, everything on one core against the soldiers on the second one, whole raids in turns. Hidden, muted Chrome, a throwaway profile each.
// node real-raid.mjs [outdir]   env: URL  MAPS=lotissement,embruns  WAYS='core2=0,core2=all' (what follows the ? in the address)  REPS=3  SECS=40  W,H  CHROME  ARGS  PORT. Needs Node 22+, nothing to install.
// BENCH=1: instead, the #bench flight, with a processor profile of its start: what the page did in the longest gap between two pictures (Vincent's report of 30 Dec has 650 ms there).
// The player cannot die and is moved every 4 s to the ally nearest the enemy, looking at that enemy.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const E = process.env, OUT = path.resolve(process.argv[2] || path.dirname(fileURLToPath(import.meta.url))), URL0 = E.URL || 'https://vincentdn.github.io/liberation-of-yantis/beta/index.html', W = +(E.W || 1920), H = +(E.H || 1080), SECS = +(E.SECS || 40), REPS = +(E.REPS || 3);
const CHROME = E.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', (E.LOCALAPPDATA || '') + '/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), results = []; fs.mkdirSync(OUT, { recursive: true });
async function chrome(name, run) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'loya-raid-')), port = +(E.PORT || 9383), errors = [];
  const ch = spawn(CHROME, ['--headless=new', '--mute-audio', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--no-first-run', '--no-default-browser-check', '--disable-gpu-vsync', '--disable-frame-rate-limit', `--window-size=${W},${H}`, ...(E.ARGS || '').split(' ').filter(Boolean), 'about:blank'], { stdio: 'ignore' });
  try {
    let t = null; for (let i = 0; i < 60 && !t; i++) { await wait(500); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page'); } catch { /* not up yet */ } }
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let id = 0; const wq = new Map();
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const p = wq.get(d.id); wq.delete(d.id); d.error ? p[1](new Error(d.error.message)) : p[0](d.result); } else if (d.method === 'Runtime.exceptionThrown') errors.push((d.params.exceptionDetails.exception?.description || '').slice(0, 200)); };
    const send = (method, params = {}) => new Promise((a, b) => { wq.set(++id, [a, b]); ws.send(JSON.stringify({ id, method, params })); });
    const ev = async (f, ...a) => { const r = await send('Runtime.evaluate', { expression: `(${f})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    const until = async (f, secs, why) => { for (const end = Date.now() + secs * 1000; !await Promise.race([ev(f).catch(() => false), wait(5000)]); await wait(100)) if (Date.now() > end) throw new Error(why); };
    await send('Page.enable'); await send('Runtime.enable'); await send('Page.setBypassCSP', { enabled: true }); await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const chan = (/\/(beta|unstable)\//.exec(URL0) || [])[1], sk = (chan ? 'claudov-' + chan + ':' : '') + 'dc_settings', set = { quality: 'high', sv: 7, dynres: false, eco: false, map: 'simoun', mode: 'raid', difficulty: 1, fpsMax: '0', perf: true };
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('${sk}', ${JSON.stringify(JSON.stringify(set))});` });
    const go = async (u) => { await ev(() => { if (typeof PAGE_LEAVE !== 'undefined') PAGE_LEAVE.ok = true; }); await send('Page.navigate', { url: 'about:blank' }); await wait(300); await send('Page.navigate', { url: u }); };
    const x = { name, ...await run({ ev, until, go, send, pre: chan ? 'claudov-' + chan + ':' : '' }), errors: errors.slice(0, 3) }; results.push(x); console.log(JSON.stringify({ ...x, rows: undefined })); ws.close();
  } catch (e) { console.log(name, 'FAILED', e.message, errors.slice(0, 2)); results.push({ name, failed: e.message }); }
  ch.kill(); await wait(1500); try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch { console.log('left behind:', prof); }
  fs.writeFileSync(path.join(OUT, E.BENCH ? 'bench.json' : 'raids.json'), JSON.stringify(results, null, 1));
}
const menu = `() => typeof MATCH !== 'undefined' && MATCH.state === 'menu' && typeof GPUX !== 'undefined' && GPUX.booted`;
const raid = (map, way) => async ({ ev, until, go, pre }) => {
  const ally = (n, c) => ({ id: n, name: n, class: c, level: 5 });
  const op = { id: 'op-real', region: 'kastro', seed: 11, night: true, weather: 'rain', allies: [ally('mila', 'marksman'), ally('dragan', 'machinegunner'), ally('ivana', 'medic'), ally('petar', 'grenadier')], rebel: { id: 'player', name: 'Lead', level: 5, perks: {} }, news: [], response: 3, op: 'depot', level: 'compound', map,
    volunteers: ['Khorava', 'Velekha', 'Marezha', 'Myrtia', 'Ghoravi'].map((from, i) => ({ id: 'from-' + i, name: from, from, class: 'volunteer', level: 1 })), strength: 260, men: 260, force: 2.29 };
  await go(URL0); await until(menu, 180, 'the menu never came');
  await ev((k, o) => localStorage.setItem(k, o), pre + 'loya-op', JSON.stringify(op)); await go(URL0 + '?' + way + '#loya-op');
  await until(() => !!document.querySelector('#scr-loyaop.on [data-lo=ready]'), 180, 'no operator screen'); await wait(1500);
  const t0 = Date.now(); await ev(() => { UPD.busy = true; LOCK.fallback = true; document.querySelector('#scr-loyaop [data-lo=ready]').click(); });
  await until(() => MATCH.state === 'playing' && MATCH.time > 0.5, 180, 'the raid never came'); const load = Date.now() - t0;
  const second = await ev(() => { EFC_DEV.health = true; const on = EFC_CORE2.live; if (on) EFC_C2P.w.postMessage({ id: 'measure', code: 'EFC_DEV.health = true; 0' }); return on; });
  const r = await ev(async (secs) => {
    const base = frame, F = [], J = [], men = []; let last = 0, t0 = 0, hop = 0, end; const done = new Promise((ok) => { end = ok; }), me = PL.ent;
    const look = () => {
      const foes = entities.filter((e) => e.alive && !e.off && e.squad === 'w'), R = EFC_ALLY.on.filter((b) => b.alive && !b.off); if (!foes.length) return;
      const near = (b) => foes.reduce((a, c) => (c.pos.distanceTo(b.pos) < a.pos.distanceTo(b.pos) ? c : a)), b = R.length ? R.reduce((a, c) => (near(c).pos.distanceTo(c.pos) < near(a).pos.distanceTo(a.pos) ? c : a)) : me, f = near(b);
      me.pos.copy(b.pos); me.vel.set(0, 0, 0); PL.yaw = me.yaw = Math.atan2(-(f.pos.x - me.pos.x), -(f.pos.z - me.pos.z)); PL.pitch = me.pitch = 0;
    };
    frame = function () { // eslint-disable-line no-global-assign
      const n = performance.now(); if (!t0) t0 = n + 12000; if (n - t0 > hop * 4000 - 4000) { hop = Math.floor((n - t0) / 4000) + 2; look(); last = 0; }
      if (n > t0 && last) F.push(n - last); last = n; const x = base.apply(this, arguments); if (n > t0) { J.push(performance.now() - n); if (F.length % 60 === 0) men.push(entities.filter((e) => e.alive && !e.off).length); }
      if (n > t0 + secs * 1000 || MATCH.state !== 'playing') { frame = base; end(); } return x;
    };
    await Promise.race([done, new Promise((ok) => setTimeout(ok, secs * 1000 + 60000))]);
    const s = F.slice().sort((a, b) => a - b), n = s.length, at = (p) => +(s[Math.min(n - 1, Math.floor(n * p))] || 0).toFixed(1), sum = (l) => l.reduce((a, b) => a + b, 0), d = renderer.getContext().getExtension('WEBGL_debug_renderer_info');
    return { map: MAPL.id, frames: n, fps: Math.round((1000 * n) / sum(F)), p50: at(0.5), p95: at(0.95), p99: at(0.99), max: at(1), over17: +((100 * s.filter((v) => v > 16.9).length) / n).toFixed(1), js: +(sum(J) / J.length).toFixed(2), men: [Math.min(...men), Math.max(...men)], state: MATCH.state, result: EFC_LOYA_RAID.result || '', stillSecond: EFC_CORE2.live, fail: EFC_C2P.fail, stats: EFC_C2P.stats, gpu: d && renderer.getContext().getParameter(d.UNMASKED_RENDERER_WEBGL) };
  }, SECS);
  return { way, second, load, ...r };
};
/* The bench flight as Vincent starts it, with the first 12 s profiled */
const bench = async ({ ev, until, go, send }) => {
  await go(URL0); await until(menu, 180, 'the menu never came');
  await ev(() => { sessionStorage.setItem('efc_bench_route', JSON.stringify({ map: 'claudov', levels: ['auto'], rows: [], viewport: [innerWidth, innerHeight], startedAt: new Date().toISOString() })); });
  await ev(() => { PAGE_LEAVE.ok = true; }); await send('Page.navigate', { url: URL0 + '?b=1#bench' });
  await until(() => typeof EFC_BENCH_CAPTURE !== 'undefined' && typeof frame === 'function', 180, 'the bench page never came');
  await ev(() => { UPD.busy = true; const g = window.BGAPS = [], base = frame; let last = 0; frame = function () { const n = performance.now(), B = EFC_BENCH_CAPTURE.start; if (B !== null && last && n - last > 50) g.push([Math.round(last - B), Math.round(n - last), Math.round(performance.timeOrigin * 1000 + last * 1000)]); last = n; return base.apply(this, arguments); }; performance.mark('x'); }); // eslint-disable-line no-global-assign
  await send('Profiler.enable'); await send('Profiler.setSamplingInterval', { interval: 500 }); await until(() => MAPL.id === 'claudov' || MATCH.state !== 'menu', 180, 'no map');
  await send('Profiler.start'); const mark = await ev(() => performance.now()); await until(() => EFC_BENCH_CAPTURE.start !== null && performance.now() - EFC_BENCH_CAPTURE.start > 12000, 180, 'the flight never began');
  const { profile } = await send('Profiler.stop'), start = await ev(() => EFC_BENCH_CAPTURE.start);
  await until(() => EFC_BENCH_CAPTURE.start === null || EFC_BENCH_CAPTURE.label === null, 150, 'the flight never ended'); const gaps = await ev(() => BGAPS), row = await ev(() => (JSON.parse(localStorage.getItem(EFC_BENCH_KEEP) || '[]')[0]?.rows || [])[0]);
  const G = gaps.filter((g) => g[0] > 0 && g[0] < 12000).sort((a, b) => b[1] - a[1])[0], own = new Map(), nodes = new Map(profile.nodes.map((n) => [n.id, n.callFrame.functionName + ' ' + n.callFrame.url.split('/').pop().slice(0, 14) + ':' + (n.callFrame.lineNumber + 1)]));
  if (G) { const a = profile.startTime + (start + G[0] - mark) * 1000, b = a + G[1] * 1000; let t = profile.startTime; profile.samples.forEach((s, i) => { t += profile.timeDeltas[i]; if (t > a && t < b) own.set(nodes.get(s), (own.get(nodes.get(s)) || 0) + (profile.timeDeltas[i + 1] || 0) / 1000); }); }
  return { gaps: gaps.map((g) => g.slice(0, 2)), longest: G && G.slice(0, 2), inIt: [...own].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => [k, Math.round(v)]), worst: row?.worstFrameMs, over100: row?.hitchesOver100Ms, median: row?.frameMedianMs };
};
if (E.BENCH) for (let i = 0; i < +(E.REPS || 2); i++) await chrome('bench ' + (i + 1), bench);
else { const ways = (E.WAYS || 'core2=0,core2=all').split(','); for (const map of (E.MAPS || 'lotissement,embruns').split(',')) for (let i = 0; i < REPS; i++) for (const way of i % 2 ? ways.slice().reverse() : ways) await chrome(`${map} ${way} ${i + 1}`, raid(map, way)); }
