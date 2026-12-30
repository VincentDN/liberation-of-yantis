// LoYa: real frame times of the heaviest raids on a real graphics card. Opens the beta site in a hidden, muted Chrome with a throwaway profile.
// node real-gpu.mjs [outdir], with play-bot.js beside it.   env: URL, MAPS=claudov,lotissement  QS=high  W,H  SECS=40  CHROME=path  ARGS=extra chrome flags  PORT  FLIP=0 (the joined pieces stay on)  BUSY=1 (doors, gun changes, grenades)  EARLY='code run before the map loads, such as initAudio()'  PRE='code run before the raid starts'  FIXED=1 (one clock and one set of dice: the fights begin alike and drift apart slowly)  TRACE=1 (records what each picture's time goes to, for late-why.mjs)  STILL=1 with FIXED (nobody moves, you turn round: the very same pictures in every run). Needs Node 22+, nothing to install.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const E = process.env, here = path.dirname(fileURLToPath(import.meta.url)), OUT = process.argv[2] || here, URL0 = E.URL || 'https://vincentdn.github.io/liberation-of-yantis/beta/index.html', W = +(E.W || 1920), H = +(E.H || 1080), SECS = +(E.SECS || 40), WARM = +(E.WARM || 45);
const CHROME = E.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', (E.LOCALAPPDATA || '') + '/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), bot = fs.readFileSync(path.join(here, 'play-bot.js'), 'utf8'), results = [];
async function one(map, quiet, q) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'loya-perf-')), port = +(E.PORT || 9377);
  const ch = spawn(CHROME, ['--headless=new', '--mute-audio', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--no-first-run', '--no-default-browser-check', '--disable-gpu-vsync', '--disable-frame-rate-limit', `--window-size=${W},${H}`, ...(E.ARGS || '').split(' ').filter(Boolean), 'about:blank'], { stdio: 'ignore' });
  try {
    let t = null; for (let i = 0; i < 60 && !t; i++) { await wait(500); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page'); } catch { /* not up yet */ } }
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let id = 0, traced; const wq = new Map(), errors = [], trace = new Promise((ok) => { traced = ok; });
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const p = wq.get(d.id); wq.delete(d.id); d.error ? p[1](new Error(d.error.message)) : p[0](d.result); } else if (d.method === 'Tracing.tracingComplete') traced(d.params.stream); else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 200)); };
    const send = (method, params = {}) => new Promise((a, b) => { wq.set(++id, [a, b]); ws.send(JSON.stringify({ id, method, params })); });
    const ev = async (f, ...a) => { const r = await send('Runtime.evaluate', { expression: typeof f === 'string' ? f : `(${f})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    await send('Page.enable'); await send('Runtime.enable'); await send('Page.setBypassCSP', { enabled: true }); await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const chan = (/\/(beta|unstable)\//.exec(URL0) || [])[1], sk = (chan ? 'claudov-' + chan + ':' : '') + 'dc_settings', set = { quality: q, sv: 7, dynres: false, eco: false, map, mode: 'raid', difficulty: 1, fpsMax: '0', perf: true };
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('${sk}', ${JSON.stringify(JSON.stringify(set))}); window.MATCH_COUNTDOWN = 0; window.EFC_TEST = true;` });
    const t0 = Date.now(); await send('Page.navigate', { url: URL0 });
    for (let i = 0; ; i++) { await wait(500); if (await ev(`typeof MATCH !== 'undefined' && MATCH.state === 'menu'`).catch(() => false)) break; if (i > 600) throw new Error('the menu never came'); }
    const menu = Date.now() - t0; await ev(bot + ';0');
    const ally = (n, c) => ({ id: n, name: n, class: c, level: 5 }), all = [ally('mila', 'marksman'), ally('dragan', 'machinegunner'), ally('ivana', 'medic'), ally('petar', 'grenadier')];
    const op = { id: 'op-worst', region: 'kastro', seed: 11, night: !quiet, weather: quiet ? 'clear' : 'rain', allies: quiet ? all.slice(0, 1) : all, rebel: { id: 'player', name: 'Lead', level: 5, perks: { slowmo: 1 } }, news: [], response: quiet ? 0 : 3, op: 'depot', level: 'compound', map,
      volunteers: quiet ? [] : ['Khorava', 'Velekha', 'Marezha', 'Myrtia', 'Ghoravi'].map((from, i) => ({ id: 'from-' + i, name: from, from, class: 'volunteer', level: 1 })), strength: quiet ? 12 : 260, men: quiet ? 12 : 260, force: quiet ? 1 : 2.29 };
    if (E.EARLY) await ev(E.EARLY + ';0');
    const info = await ev(async (op, warm, pre, fixed, still) => {
      UPD.busy = true; // a new build on the site must not reload the page in the middle of a run (09h-update.js)
      let s = 12345; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; BOT.hook(); BOT.tough = 0;
      efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; const t0 = performance.now(); await mapEnsure(op.map); const load = Math.round(performance.now() - t0);
      const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 1; const gl = renderer.getContext(), names = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']; for (const n of names) gl[n] = () => {};
      if (pre) (0, eval)(pre);
      if (fixed) { s = 555; window.REALNOW = performance.now.bind(performance); window.CLOCK = 1e6; performance.now = () => CLOCK; Date.now = () => 1.8e12 + CLOCK; LAG.on = false; BOT_ARM.map = null; // (their guns were drawn while the map loaded)
        // the dice start again for every step and every man: something drawn once more here than there cannot turn the whole fight
        let k = 0; const again = (f, key) => function (...a) { s = Math.imul(key(a) + 1, 0x9E3779B1) | 0; return f.apply(this, a); };
        matchTick = again(matchTick, () => ++k * 64); updateBot = again(updateBot, ([b]) => k * 64 + 1 + entities.indexOf(b)); spawnEntity = again(spawnEntity, ([e]) => 7e6 + entities.indexOf(e)); } // eslint-disable-line no-global-assign, no-func-assign
      startMatch({}); if (still) { matchTick(1 / 30, false); matchTick = () => {}; } else { if (fixed) s = 777; await BOT.step(1); } const m0 = MATCH.time, live = BOT.live.bind(BOT); BOT.live = () => live() && MATCH.time - m0 < warm; if (!still) await BOT.objective(); BOT.live = live;
      for (const n of names) delete gl[n]; window.requestAnimationFrame = raf;
      const d = gl.getExtension('WEBGL_debug_renderer_info'); requestAnimationFrame(frame);
      return { gpu: d && gl.getParameter(d.UNMASKED_RENDERER_WEBGL), map: MAPL.id, load, men: entities.filter((e) => e.alive && !e.off).length, t: MATCH.time, night: efcCall('raid:night'), weather: efcCall('raid:weather'), size: [renderer.domElement.width, renderer.domElement.height], small: typeof EFC_SMALL !== 'undefined', state: MATCH.state };
    }, op, WARM, E.PRE || '', E.FIXED === '1', E.STILL === '1');
    const shot = async (n) => fs.writeFileSync(path.join(OUT, `${map}-${quiet ? 'quiet' : 'worst'}-${q}-${n}.jpg`), Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 })).data, 'base64'));
    // TRACE=1: Chrome's own recording of the measured part and a list of what every program on the PC used, for late-why.mjs
    let other = null; const seen = [];
    if (E.TRACE === '1') {
      other = os.platform() === 'win32'
        ? spawn('powershell', ['-NoProfile', '-Command', "while ($true) { $t = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds(); 'T ' + $t; Get-Process | Where-Object { $_.CPU } | ForEach-Object { '' + $_.Id + ' ' + [math]::Round($_.CPU * 1000) + ' ' + $_.ProcessName }; Start-Sleep -Milliseconds 500 }"], { stdio: ['ignore', 'pipe', 'ignore'] })
        : spawn('sh', ['-c', 'while :; do echo "T $(date +%s%3N)"; for f in /proc/[0-9]*/stat; do awk \'{ n = $2; gsub(/[() ]/, "", n); print $1, ($14 + $15) * 10, n }\' $f 2>/dev/null; done; sleep 0.5; done'], { stdio: ['ignore', 'pipe', 'ignore'] });
      let rest = ''; other.stdout.on('data', (b) => { const l = (rest + b).split(/\r?\n/); rest = l.pop(); for (const x of l) if (x.startsWith('T ')) seen.push([+x.slice(2), {}]); else if (seen.length) { const [id, ms, ...n] = x.split(' '); if (+ms > 0) seen[seen.length - 1][1][id + ' ' + n.join(' ')] = +ms; } });
      await send('Tracing.start', { transferMode: 'ReturnAsStream', traceConfig: { recordMode: 'recordUntilFull', traceBufferSizeInKb: 800000, includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'v8', 'disabled-by-default-v8.gc', 'blink.user_timing', '__metadata', 'disabled-by-default-v8.cpu_profiler'], excludedCategories: ['*'] } });
    }
    // the game's own loop, turning on the spot and shooting; every 2 s the joined pieces (89g, 89i, 89j) go off and on again
    const r = await ev(async (secs, flip, busy, fixed, still, trace) => {
      const pic = [], laps = new Array(PFR_STEPS.length).fill(0); let gpu = 0; if (trace) { const rec = pfrFrame; pfrFrame = function () { for (let i = 0; i < laps.length; i++) laps[i] = PFR.lap[i]; return rec.apply(this, arguments); }; }
      const A = { now: [], old: [] }, js = { now: [], old: [] }, base = frame, bones = (old) => { for (const e of entities) if (e.model) for (const b of e.model.bones) b.quaternion._onChange(old ? () => b.rotation.setFromQuaternion(b.quaternion, undefined, false) : () => {}); };
      const calls = { now: 0, old: 0 }; let old = false, last = 0, t0 = 0, sw = 0, end;
      const done = new Promise((r) => { end = r; });
      // BUSY=1: what a player does and a man turning on the spot does not: through a door every 4 s, the other gun every 5 s, a grenade every 6 s. after: the longest of the four pictures that follow each
      const next = { door: 2000, gun: 3000, nade: 4000 }, after = { door: [], gun: [], nade: [] }; let inside = false, watch = null, left = 0;
      const did = (k, every) => { next[k] += every; after[k].push(0); watch = after[k]; left = 4; };
      const busyDo = (t) => {
        if (t > next.door) { did('door', 4000); inside = !inside; efcSpaceApply(inside ? 'room_s' : 'urban'); }
        else if (t > next.gun) { did('gun', 5000); quickSwap(); }
        else if (t > next.nade) { did('nade', 6000); const me = PL.ent, d = new V3(-Math.sin(me.yaw), 0.35, -Math.cos(me.yaw)); spawnNade(me, entEye(me, new V3()).addScaledVector(d, 0.6), d.multiplyScalar(13), 2.2, NADE_IDS[0]); }
      };
      // FIXED=1: 60 pictures to a second of the raid however fast they are drawn, and one clock for the whole game: the same fight picture by picture in every run (sum: where everybody stands, to check that)
      const real = fixed ? REALNOW : null, pics = [], ours = [], sums = [];
      if (fixed) frame = function () { // eslint-disable-line no-global-assign
        const n = real(), i = pics.length; if (last) pics.push(+(n - last).toFixed(2)); last = n; CLOCK += 1000 / 60;
        if (busy && i) busyDo(i * 1000 / 60); if (!still) BOT.shoot(); PL.yaw = PL.ent.yaw += 0.006; const x = base.call(this, CLOCK); ours.push(+(real() - n).toFixed(2)); calls.now += renderer.info.render.calls;
        if (i % 300 === 0) if (i === 0) sums.push(+Math.random().toFixed(4)); if (i % 300 === 0) sums.push(+entities.reduce((a, e) => a + (e.alive ? 1000 : 0) + e.pos.x + e.pos.z * 3, 0).toFixed(3));
        if (i >= secs * 60) { frame = base; A.now = pics; js.now = ours; end(); } return x;
      }; else frame = function (t) { // eslint-disable-line no-global-assign
        const n = performance.now(); if (!t0) { t0 = n + 5000; sw = t0; }
        const k = old ? 'old' : 'now'; if (n > t0 && last && n - sw > 250) { A[k].push(n - last); }
        if (left && last) { left--; watch[watch.length - 1] = Math.max(watch[watch.length - 1], +(n - last).toFixed(1)); } last = n; if (trace && n > t0) { performance.mark('efcpic'); gpu = DYN.gpu; } if (busy && n > t0) busyDo(n - t0); BOT.shoot(); PL.yaw = PL.ent.yaw += 0.006; const x = base.apply(this, arguments);
        if (n > t0 && n - sw > 250) { js[k].push(performance.now() - n); if (trace) pic.push([Date.now(), +(performance.now() - n).toFixed(2), +(gpu || 0).toFixed(2), entities.filter((e) => e.alive && !e.off).length, laps.map((v) => +v.toFixed(2))]); calls[k] += renderer.info.render.calls; }
        if (flip && n > t0 && n - sw > 2000) { sw = n; old = !old; EFC_SCENE.off = EFC_LITE.off = old; bones(old); }
        if (n > t0 + secs * 1000) { frame = base; EFC_SCENE.off = EFC_LITE.off = false; bones(false); end(); } return x;
      };
      await Promise.race([done, new Promise((r) => setTimeout(r, secs * 1000 + 120000))]);
      const f = (l) => { const s = l.slice().sort((a, b) => a - b), n = s.length, at = (p) => +(s[Math.min(n - 1, Math.floor(n * p))] || 0).toFixed(2); return { frames: n, mean: +(l.reduce((a, b) => a + b, 0) / n).toFixed(2), p50: at(0.5), p95: at(0.95), p99: at(0.99), max: at(1), over16: +(100 * s.filter((v) => v > 16.7).length / n).toFixed(1), over22: +(100 * s.filter((v) => v > 22.2).length / n).toFixed(1) }; };
      return { ...(trace ? { pic, steps: PFR_STEPS } : {}), ...(fixed ? { pics, ours, sums } : {}), ...(busy ? { after } : {}), now: f(A.now), old: f(A.old), jsNow: f(js.now), jsOld: f(js.old), calls: { now: Math.round(calls.now / js.now.length), old: Math.round(calls.old / js.old.length) }, tex: renderer.info.memory, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0, state: MATCH.state, men: entities.filter((e) => e.alive && !e.off).length };
    }, SECS, E.FLIP !== '0', E.BUSY === '1', E.FIXED === '1', E.STILL === '1', E.TRACE === '1');
    if (other) {
      other.kill(); await send('Tracing.end'); const h = await trace, f = fs.openSync(path.join(OUT, `${map}-${q}-trace.json`), 'w');
      for (;;) { const c = await send('IO.read', { handle: h, size: 1 << 20 }); fs.writeSync(f, c.base64Encoded ? Buffer.from(c.data, 'base64') : c.data); if (c.eof) break; }
      fs.closeSync(f); await send('IO.close', { handle: h }); fs.writeFileSync(path.join(OUT, `${map}-${q}-pics.json`), JSON.stringify({ pic: r.pic, steps: r.steps, seen, own: ch.pid, cores: os.cpus().length })); r.pic = r.steps = undefined;
    }
    await shot('view');
    const x = { map, quiet, q, menu, ...info, ...r, men: info.men, menEnd: r.men, errors: errors.slice(0, 3) }; results.push(x); console.log(JSON.stringify({ ...x, pics: undefined, ours: undefined })); ws.close();
  } catch (e) { console.log(map, quiet, q, 'FAILED', e.message); results.push({ map, quiet, q, failed: e.message }); }
  ch.kill(); await wait(1500); try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch { console.log('left behind:', prof); }
}
for (const q of (E.QS || 'high').split(',')) for (const map of (E.MAPS || 'claudov,lotissement').split(',')) for (const quiet of (E.CASES || 'worst,quiet').split(',')) await one(map, quiet === 'quiet', q);
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ at: new Date().toISOString(), cpu: os.cpus()[0].model, results }, null, 1));
