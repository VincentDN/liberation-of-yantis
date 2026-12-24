// LoYa: real frame times of the large test battles (99z) on a real graphics card: the beta site in a hidden, muted Chrome with a throwaway profile, in real time.
// node real-battle.mjs [outdir]   env: BATTLES=suburbs,crossroads  SIZES=heavy,large,huge  SCREENS=1080,4k  SECS=30  REPS=1  AB=EFC_ONE.off (each battle twice in turn, with that switch on = old way and off; AB=!EFC_CORE2.on: a switch that is off in the old way)  URL  CHROME  ARGS  PORT. Needs Node 22+, nothing to install.
// The player cannot die and is moved every 4 s to the rebels in the thick of it, looking at the nearest Occupier: the view a battle costs most in.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const E = process.env, OUT = process.argv[2] || path.dirname(fileURLToPath(import.meta.url)), URL0 = E.URL || 'https://vincentdn.github.io/liberation-of-yantis/beta/index.html', SECS = +(E.SECS || 30);
const CHROME = E.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', (E.LOCALAPPDATA || '') + '/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const SCREENS = { 1080: [1920, 1080, 1], '4k': [2194, 1234, 1.75], small: [640, 360, 1] }, wait = (ms) => new Promise((r) => setTimeout(r, ms)); // 4k: Vincent's screen, at Windows' 175 %
async function one(screen) {
  const [W, H, dpr] = SCREENS[screen], prof = fs.mkdtempSync(path.join(os.tmpdir(), 'loya-battle-')), port = +(E.PORT || 9379);
  const ch = spawn(CHROME, ['--headless=new', '--mute-audio', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--no-first-run', '--no-default-browser-check', '--disable-gpu-vsync', '--disable-frame-rate-limit', `--window-size=${W},${H}`, ...(E.ARGS || '').split(' ').filter(Boolean), 'about:blank'], { stdio: 'ignore' });
  try {
    let t = null; for (let i = 0; i < 60 && !t; i++) { await wait(500); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page'); } catch { /* not up yet */ } }
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let id = 0; const wq = new Map(), errors = [];
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const p = wq.get(d.id); wq.delete(d.id); d.error ? p[1](new Error(d.error.message)) : p[0](d.result); } else if (d.method === 'Runtime.exceptionThrown') errors.push((d.params.exceptionDetails.exception?.description || '').slice(0, 200)); };
    const send = (method, params = {}) => new Promise((a, b) => { wq.set(++id, [a, b]); ws.send(JSON.stringify({ id, method, params })); });
    const ev = async (f, ...a) => { const r = await send('Runtime.evaluate', { expression: typeof f === 'string' ? f : `(${f})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    await send('Page.enable'); await send('Runtime.enable'); await send('Page.setBypassCSP', { enabled: true }); await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: dpr, mobile: false });
    const chan = (/\/(beta|unstable)\//.exec(URL0) || [])[1], sk = (chan ? 'claudov-' + chan + ':' : '') + 'dc_settings', set = { quality: 'high', sv: 7, dynres: false, eco: false, map: 'simoun', mode: 'raid', difficulty: 1, fpsMax: '0', perf: true };
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('${sk}', ${JSON.stringify(JSON.stringify(set))}); window.MATCH_COUNTDOWN = 0; window.EFC_TEST = true;` });
    await send('Page.navigate', { url: URL0 });
    for (let i = 0; ; i++) { await wait(500); if (await ev(`typeof MATCH !== 'undefined' && MATCH.state === 'menu' && typeof efcBattleStart === 'function'`).catch(() => false)) break; if (i > 400) throw new Error('no menu with large battles'); }
    for (const battle of (E.BATTLES || 'suburbs,crossroads').split(',')) for (const size of (E.SIZES || 'heavy,large,huge').split(',')) for (let turn = 0; turn < +(E.REPS || 1) * (E.AB ? 2 : 1); turn++) {
      const old = !!E.AB && turn % 2 === 0;
      if (E.AB) await ev((sw, v) => { const [o, k] = sw.replace('!', '').split('.'); (0, eval)(o)[k] = sw[0] === '!' ? !v : v; for (const e of entities) if (e.model && e.model.gunKey) setSoldierGun(e.model, e.model.gunKey); }, E.AB, old);
      const t0 = Date.now(); await ev((b, s) => { UPD.busy = true; LOCK.fallback = true; EFC_BATTLE_FIGHT.wait = 5; if ($('efcDevMenu').open) $('efcDevMenu').close(); efcBattleStart(b, s); }, battle, size);
      for (let i = 0; !(await ev(`MATCH.state === 'playing' && MATCH.time > 0.5`)); i++) { await wait(300); if (i > 400) throw new Error('the battle never started'); }
      const load = Date.now() - t0;
      const second = await ev(() => { if (typeof EFC_CORE2 === 'undefined' || !EFC_CORE2.live) return false; EFC_C2P.w.postMessage({ id: 'measure', code: 'EFC_BATTLE_FIGHT.wait = 5; EFC_DEV.health = true; if (efcConvoyMap()) EFC_AMB.goAt = 0; 0' }); return true; }); // the soldiers live on the second core
      const r = await ev(async (secs) => {
        const base = frame, F = [], J = [], men = []; let last = 0, t0 = 0, hop = 0, end; const done = new Promise((r) => { end = r; }), me = PL.ent; EFC_DEV.health = true; if (efcConvoyMap()) EFC_AMB.goAt = 0;
        const look = () => { // into the thick of it
          const foes = efcBattleFoes(), R = EFC_ALLY.on.filter((b) => b.alive && !b.off); if (!foes.length || !R.length) return;
          const near = (b) => Math.min(...foes.map((f) => f.pos.distanceTo(b.pos))), b = R.reduce((a, c) => (near(c) < near(a) ? c : a)); me.pos.copy(b.pos); me.vel.set(0, 0, 0);
          const f = foes.reduce((a, c) => (c.pos.distanceTo(me.pos) < a.pos.distanceTo(me.pos) ? c : a)); PL.yaw = me.yaw = Math.atan2(-(f.pos.x - me.pos.x), -(f.pos.z - me.pos.z)); PL.pitch = me.pitch = 0;
        };
        frame = function () { // eslint-disable-line no-global-assign
          const n = performance.now(); if (!t0) t0 = n + 12000; if (n - t0 > hop * 4000 - 4000) { hop = Math.floor((n - t0) / 4000) + 2; look(); last = 0; }
          if (n > t0 && last) F.push(n - last); last = n; const x = base.apply(this, arguments); if (n > t0) { J.push(performance.now() - n); if (F.length % 60 === 0) men.push(entities.filter((e) => e.alive && !e.off).length); }
          if (n > t0 + secs * 1000 || MATCH.state !== 'playing') { frame = base; end(); } return x;
        };
        await Promise.race([done, new Promise((r) => setTimeout(r, secs * 1000 + 60000))]);
        const s = F.slice().sort((a, b) => a - b), n = s.length, at = (p) => +(s[Math.min(n - 1, Math.floor(n * p))] || 0).toFixed(1), sum = F.reduce((a, b) => a + b, 0), js = J.reduce((a, b) => a + b, 0) / J.length, d = renderer.getContext().getExtension('WEBGL_debug_renderer_info');
        return { fps: Math.round((1000 * n) / sum), p50: at(0.5), p95: at(0.95), p99: at(0.99), max: at(1), under60: +((100 * s.filter((x) => x > 16.7).length) / n).toFixed(1), js: +js.toFixed(1), men: [Math.min(...men), Math.max(...men)], fallen: EFC_BATTLE_FIGHT.fallen, calls: renderer.info.render.calls, draws: [renderer.domElement.width, renderer.domElement.height], gpu: d && renderer.getContext().getParameter(d.UNMASKED_RENDERER_WEBGL), result: EFC_LOYA_RAID.result || '' };
      }, SECS);
      fs.writeFileSync(path.join(OUT, `battle-${battle}-${size}-${screen}${old ? '-old' : ''}.jpg`), Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 })).data, 'base64'));
      console.log(JSON.stringify({ screen, battle, size, ...(E.AB ? { old } : {}), second, stillSecond: second && (await ev("EFC_CORE2.live || EFC_C2P.fail || 'over'")), step2: second ? +(await ev('EFC_C2P.ms || 0')).toFixed(1) : 0, load, ...r, errors: errors.splice(0).slice(0, 3) }));
      await ev(() => { pauseGame(); efcQuitAsk(); $('efcQuitGo').click(); }); for (let i = 0; i < 40 && !(await ev(`MATCH.state === 'menu' && !EFC_BATTLE.on`)); i++) await wait(300);
    }
    ws.close();
  } catch (e) { console.log(screen, 'FAILED', e.message); }
  ch.kill(); await wait(1500); try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch { console.log('left behind:', prof); }
}
for (const s of (E.SCREENS || '1080,4k').split(',')) await one(s);
