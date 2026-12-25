// LoYa: how long the island's page and the game's page take to open over a real connection: a server here, with the round trip and the speed of a line acted by Chrome.
// Headless, muted. node tools/dev/loya/page-time.mjs [island|game|both=both]   env: DIST=another build's dist, RTT=40 (ms), MBIT=50, RUNS=1, LIST=1 (every file, when asked and when in),
// OP=1 (the game page as the island's button opens it), PROF=1 (what the processor does). First: nothing kept; again: the page was open before in the same browser (files and worker kept).
import { createSecureServer } from 'node:http2'; import { execFileSync } from 'node:child_process'; import { mkdtempSync, readFileSync, statSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, extname, resolve, sep } from 'node:path'; import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib'; import { launchEfcBrowser } from '../efc/harness.mjs';
const E = process.env, root = resolve(E.DIST || join(resolve(fileURLToPath(import.meta.url), '../../../..'), 'dist')), what = process.argv[2] || 'both', packed = new Map();
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const keys = mkdtempSync(join(tmpdir(), 'loya-page-')); // many files at once over one connection, as GitHub Pages: a browser only does that with a certificate, so one is made here
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', join(keys, 'k'), '-out', join(keys, 'c'), '-days', '2', '-subj', '/CN=127.0.0.1'], { stdio: 'ignore' });
const server = createSecureServer({ key: readFileSync(join(keys, 'k')), cert: readFileSync(join(keys, 'c')), allowHTTP1: true }, (req, res) => {
  const p = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  try {
    if (!p.startsWith(root + sep)) throw 0; const st = statSync(p), tag = `"${st.size}-${st.mtimeMs | 0}"`; if (!st.isFile()) throw 0;
    if (req.headers['if-none-match'] === tag) { res.writeHead(304); res.end(); return; }
    let b = readFileSync(p); const h = { 'content-type': types[extname(p)] || 'application/octet-stream', 'cache-control': 'max-age=600', etag: tag }; // ten minutes and packed, as GitHub Pages does
    if (/html|js|json|css|svg/.test(extname(p))) { if (!packed.has(p)) packed.set(p, gzipSync(b)); b = packed.get(p); h['content-encoding'] = 'gzip'; }
    res.writeHead(200, h); res.end(b);
  } catch { res.writeHead(404); res.end(); }
}).listen(0);
const at = `https://127.0.0.1:${server.address().port}/`, READY = {
  island: () => window.LOYA_ISLAND_READY || (document.querySelector('#loading') ? getComputedStyle(document.querySelector('#loading')).display === 'none' || document.querySelector('#loading').classList.contains('done') : false),
  game: () => typeof GPUX !== 'undefined' && GPUX.booted,
};
for (const kind of what === 'both' ? ['island', 'game'] : [what]) for (let i = 0; i < +(E.RUNS || 1); i++) {
  const b = await launchEfcBrowser(['--mute-audio', '--ignore-certificate-errors']), ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, bypassCSP: true, ignoreHTTPSErrors: true });
  for (const turn of ['first', 'again']) {
    const page = await ctx.newPage(), c = await ctx.newCDPSession(page); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: +(E.RTT || 40), downloadThroughput: +(E.MBIT || 50) * 125000, uploadThroughput: 1250000 });
    if (E.PROF) { await c.send('Profiler.enable'); await c.send('Profiler.start'); }
    await page.goto(at + (kind === 'island' ? 'island.html' : 'index.html'), { waitUntil: 'commit' }); await page.waitForFunction(READY[kind], null, { timeout: 90000, polling: 30 });
    const warn = []; page.on('console', (m) => { if (/preload/.test(m.text())) warn.push(m.text().slice(0, 200)); });
    const r = await page.evaluate(() => ({ ready: Math.round(performance.now()), paint: Math.round((performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime || 0), res: performance.getEntriesByType('resource').map((e) => [Math.round(e.startTime), Math.round(e.responseEnd), Math.round(e.transferSize / 1024), e.name.split('/').slice(3).join('/').slice(0, 90)]) }));
    const before = r.res.filter((x) => x[1] <= r.ready), js = before.filter((x) => /\.m?js/.test(x[3])); console.log(kind, turn, JSON.stringify({ paint: r.paint, ready: r.ready, files: before.length, kB: before.reduce((n, x) => n + x[2], 0), scripts: js.length, lastScript: Math.max(0, ...js.map((x) => x[1])) }));
    if (E.LIST) for (const x of r.res) console.log('  ' + x.join('\t'));
    if (E.PROF) { const P = (await c.send('Profiler.stop')).profile, N = new Map(P.nodes.map((n) => [n.id, n])), S = new Map(); P.samples.forEach((id, j) => { const f = N.get(id).callFrame, k = `${f.functionName || '(anonymous)'} ${f.url.split('/').pop().slice(0, 24)}:${f.lineNumber + 1}`; S.set(k, (S.get(k) || 0) + P.timeDeltas[j] / 1000); }); console.log([...S].sort((x, y) => y[1] - x[1]).slice(0, 25).map(([k, v]) => `${v.toFixed(0).padStart(7)} ${k}`).join('\n')); }
    await page.waitForTimeout(turn === 'first' ? 2500 : 0); await page.close();
  }
  await b.close();
}
server.close();
