// LoYa: a large battle as a player gets it (docs/loya/LARGE-BATTLES.md): dist/ from a web server, no EFC_TEST, the page's content policy in force, in real
// time. It runs on the second core without being asked, ?core2=0 is the old way, and playing again starts a new worker. Run after python3 build.py: node tools/dev/efc/test-loya-core2-on.mjs
import { createServer } from 'node:http'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png' };
const server = createServer((q, r) => { const p = path.join(root, path.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^\/beta/, '').replace(/\/$/, '/index.html')); try { const b = readFileSync(p); r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ executablePath: process.env.EFC_CHROMIUM || undefined, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0; const ok = (v, t, x = '') => { console.log(v ? 'ok  ' : 'FAIL', t, v ? '' : JSON.stringify(x)); if (!v) bad++; };
const page = await browser.newPage({ viewport: { width: 480, height: 270 } }), errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (/second core|Content Security/.test(m.text())) errs.push(m.text().slice(0, 300)); });
await page.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 })); // (a test machine may have two)
const until = async (f, secs) => { for (const end = Date.now() + secs * 1000; Date.now() < end;) { if (await page.evaluate(f).catch(() => false)) return true; await page.waitForTimeout(300); } return false; }; // (waitForFunction needs eval, which the policy forbids)
const open = async (q) => { await page.goto(`http://127.0.0.1:${server.address().port}/beta/${q}`); return until(() => MATCH.state === 'menu', 120); };
const battle = async () => { await page.evaluate(() => { LOCK.fallback = true; UPD.busy = true; EFC_CORE2.wait = 170000; efcBattleStart('suburbs', 'large'); }); return until(() => MATCH.state === 'playing' && MATCH.time > 1, 200); };
try {
  ok(await open('?core2=0'), 'the menu'); ok(await page.evaluate(() => !EFC_CORE2.on), '?core2=0 is the old way');
  await open(''); ok(await page.evaluate(() => EFC_CORE2.on && !EFC_CORE2.all && !window.EFC_TEST), 'on for large battles, not for other raids');
  for (const what of ['a battle', 'the same battle again']) {
    ok(await battle(), what + ' starts'); await page.waitForTimeout(15000);
    const s = await page.evaluate(() => ({ state: MATCH.state, t: MATCH.time, live: EFC_CORE2.live, fail: EFC_C2P.fail, steps: EFC_C2P.stats.steps, diff: (EFC_C2P.diff || []).slice(0, 3), took: EFC_C2P.info && EFC_C2P.info.took }));
    ok(s.live && !s.fail && s.steps > 20, what + ' runs on the second core', s); ok(!s.diff.length, 'both sides started the same', s.diff); console.log('ready after', JSON.stringify(s.took));
    await page.evaluate(() => { pauseGame(); efcQuitAsk(); $('efcQuitGo').click(); }); ok(await until(() => MATCH.state === 'menu' && !EFC_BATTLE.on && !EFC_C2P.w, 60), 'and the worker is gone after it');
  }
  ok(!errs.length, 'no errors', [...new Set(errs)].slice(0, 4));
} finally { await browser.close(); server.close(); }
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
