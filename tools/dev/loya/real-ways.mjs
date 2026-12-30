// LoYa: how long the ways into a raid take on a real graphics card, an old build against a new one, in turns. Hidden, muted Chrome, a throwaway profile for every turn.
// NEW=dist OLD=dist-old node real-ways.mjs [out.json]   env: REPS=2 (turns each)  MAPS=outpost,simoun,floreal  BATTLE=crossroads  SIZE=huge  READ=15000 (ms the battle's summary is open)
// OLDPRE='EFC_KITLOAD.off = true': one build, the old way is that switch (leave OLD out)  HOLD=10000 (ms on the kit screen before Ready up; the longest gaps between two pictures there are noted)
// Q=high  CAMP=1 (the camp too: camp-time.mjs beside it)  W,H  CHROME  ARGS  PORT=9377  PORT0=8791. Needs Node 22+, nothing to install.
// raid: from Ready up to the raid's fifth picture, for the first time in this Chrome and once more in the same one (it remembers the shader programs). battle: from the click on the
// battle to its fifth picture, and from "Fight again". The page's files were read once before, so the network is not in it.
import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const E = process.env, here = path.dirname(fileURLToPath(import.meta.url)), DIR = { new: path.resolve(E.NEW || 'dist'), old: path.resolve(E.OLDPRE ? E.NEW || 'dist' : E.OLD || 'dist-old') }, W = +(E.W || 1920), H = +(E.H || 1080), PORT = +(E.PORT || 9377), PORT0 = +(E.PORT0 || 8791);
for (const d of Object.values(DIR)) if (!fs.existsSync(path.join(d, 'index.html'))) throw new Error('no index.html in ' + d);
const CHROME = E.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', (E.LOCALAPPDATA || '') + '/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const m = /^\/(old|new)\/(.*)$/.exec(decodeURIComponent(new URL(q.url, 'http://x').pathname)), f = m && path.join(DIR[m[1]], m[2] || 'index.html');
  if (!f || !f.startsWith(DIR[m[1]] + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'max-age=3600' }); fs.createReadStream(f).pipe(r);
}).listen(PORT0, '127.0.0.1');
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), results = [], OUT = process.argv[2] || path.join(here, 'real-ways.json');
/* In the page, before anything else */
const marks = () => {
  window.WAY = { t0: 0, n: 0, fifth: 0 }; const t = setInterval(() => {
    if (typeof frame !== 'function' || typeof UPD === 'undefined' || typeof EFC_LOYA_RAID === 'undefined') return; clearInterval(t); UPD.busy = true;
    const base = frame; frame = function (...a) { const live = MATCH.state === 'playing' && !EFC_LOYA_RAID.result, r = base.apply(this, a); if (live && WAY.t0 && ++WAY.n === 5) WAY.fifth = performance.now(); return r; }; // eslint-disable-line no-global-assign
  }, 5);
};
async function chrome(what, who, run) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'loya-perf-')), errors = [];
  const ch = spawn(CHROME, ['--headless=new', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + prof, '--no-first-run', '--no-default-browser-check', '--disable-gpu-vsync', '--disable-frame-rate-limit', `--window-size=${W},${H}`, ...(E.ARGS || '').split(' ').filter(Boolean), 'about:blank'], { stdio: 'ignore' });
  try {
    let t = null; for (let i = 0; i < 60 && !t; i++) { await wait(500); try { t = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((x) => x.type === 'page'); } catch { /* not up yet */ } }
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); let id = 0; const wq = new Map();
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const p = wq.get(d.id); wq.delete(d.id); d.error ? p[1](new Error(d.error.message)) : p[0](d.result); } else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 200)); };
    const send = (method, params = {}) => new Promise((a, b) => { wq.set(++id, [a, b]); ws.send(JSON.stringify({ id, method, params })); });
    const ev = async (f, ...a) => { const r = await send('Runtime.evaluate', { expression: `(${f})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    const until = async (f, secs, why) => { for (const end = Date.now() + secs * 1000; !await Promise.race([ev(f).catch(() => false), wait(5000)]); await wait(100)) // (a question asked while the page changes may never be answered)
      if (Date.now() > end) throw new Error(why); };
    const url = `http://127.0.0.1:${PORT0}/${who}/`, go = async (u) => { await ev(() => { if (typeof PAGE_LEAVE !== 'undefined') PAGE_LEAVE.ok = true; }); /* or the game's "leave the raid?" holds the page for ever */ await send('Page.navigate', { url: url + 'version.json' }); await wait(500); await send('Page.navigate', { url: url + u }); };
    await send('Page.enable'); await send('Runtime.enable'); await send('Page.setBypassCSP', { enabled: true }); await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const set = { quality: E.Q || 'high', sv: 7, dynres: false, eco: false, map: 'simoun', mode: 'raid', difficulty: 1, fpsMax: '0' };
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('dc_settings', ${JSON.stringify(JSON.stringify(set))}); (${marks})(); ${who === 'old' && E.OLDPRE ? `{ const t = setInterval(() => { if (typeof EFC_KITLOAD === 'undefined' || typeof EFC_AHEAD === 'undefined') return; clearInterval(t); ${E.OLDPRE}; }, 1); }` : ''}` });
    await go('index.html'); await until(() => typeof GPUX !== 'undefined' && GPUX.booted && MATCH.state === 'menu', 90, 'the menu never came'); await wait(4000);
    const r = await run({ ev, until, go }); results.push({ what, who, ...r, errors: errors.slice(0, 3) }); console.log(JSON.stringify(results.at(-1))); ws.close();
  } catch (e) { console.log(what, who, 'FAILED', e.message); results.push({ what, who, failed: e.message }); }
  ch.kill(); await wait(1500); try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch { console.log('left behind:', prof); }
  fs.writeFileSync(OUT, JSON.stringify(results, null, 1));
}
const raid = (map) => async ({ ev, until, go }) => {
  const op = { id: 'op-load', region: 'x', op: map === 'outpost' ? 'outpost' : 'checkpoint', map, seed: 11, night: false, weather: 'clear', response: 1, strength: 12, men: 12, force: 1, intent: 'capture', target: 'Oros', allies: [], rebel: { id: 'player', name: 'Lead rebel', level: 3, perks: {} } };
  const one = async () => {
    await ev((o) => localStorage.setItem('loya-op', o), JSON.stringify(op)); await go('index.html#loya-op');
    await until(() => !!document.querySelector('#scr-loyaop.on [data-lo=ready]'), 90, 'no operator screen'); const screen = await ev(() => Math.round(performance.now())); if (E.HOLD) await ev(() => { const G = window.GAPS = []; let last = performance.now(); const f = () => { const n = performance.now(); if (n - last > 34) G.push(Math.round(n - last)); last = n; if (!WAY.t0) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await wait(+(E.HOLD || 1500)); const gaps = E.HOLD ? await ev(() => GAPS.slice().sort((a, b) => b - a).slice(0, 6)) : undefined;
    await ev(() => { LOCK.fallback = true; WAY.t0 = performance.now(); document.querySelector('#scr-loyaop [data-lo=ready]').click(); }); await until(() => WAY.fifth > 0, 150, 'the raid never came');
    return { screen, gaps, ...await ev(() => ({ ms: Math.round(WAY.fifth - WAY.t0), map: MAPL.id, steps: MAPL.T.filter((x) => x[1] > 150), programs: renderer.info.programs.length })) };
  };
  const first = await one(), again = await one(); return { first, again };
};
const battle = async ({ ev, until }) => {
  await ev((id, size) => { LOCK.fallback = true; WAY.t0 = performance.now(); efcBattleStart(id, size); }, E.BATTLE || 'crossroads', E.SIZE || 'huge');
  const up = async () => { await until(() => WAY.fifth > 0, 150, 'the battle never came'); return ev(() => ({ ms: Math.round(WAY.fifth - WAY.t0), core2: EFC_CORE2.live, fail: EFC_C2P.fail, worker: EFC_C2P.info && EFC_C2P.info.ms, diff: (EFC_C2P.diff || []).length })); };
  const first = await up(); await wait(5000);
  await ev(() => { EFC.cfg.downedOff = true; for (let i = 0; i < 60 && !EFC_LOYA_RAID.result; i++) { PL.ent.protT = 0; applyDamage(PL.ent, 9999, entities.find((b) => b.squad === 'w'), 'test'); for (let q = 0; q < 60 && !EFC_LOYA_RAID.result; q++) matchTick(1 / 30, false); } });
  await until(() => !!EFC_SUM.s, 30, 'no summary'); await wait(+(E.READ || 15000));
  await ev(() => { WAY.n = WAY.fifth = 0; WAY.t0 = performance.now(); document.getElementById('efcSumAgain').click(); }); return { first, again: await up() };
};
const turns = async (f) => { for (let i = 0; i < +(E.REPS || 2); i++) for (const who of i % 2 ? ['new', 'old'] : ['old', 'new']) await f(who); }; // old new, new old: a PC that warms up favours neither
for (const m of (E.MAPS ?? 'outpost,simoun,floreal').split(',').filter(Boolean)) await turns((who) => chrome('raid ' + m, who, raid(m)));
if (E.BATTLE !== '0') await turns((who) => chrome('battle', who, battle));
if (E.CAMP) await turns((who) => new Promise((ok) => { console.log('camp', who); spawn(process.execPath, [path.join(here, 'camp-time.mjs')], { stdio: 'inherit', env: { ...E, AT: 'oros', WAYS: 'new', URL: `http://127.0.0.1:${PORT0}/${who}/index.html` } }).on('exit', ok); }));
srv.close();
console.table([...new Set(results.map((r) => r.what))].flatMap((what) => ['old', 'new'].map((who) => { const L = results.filter((r) => r.what === what && r.who === who && !r.failed); return { what, build: who, first: L.map((r) => r.first.ms).join(' '), again: L.map((r) => r.again.ms).join(' ') }; })));
