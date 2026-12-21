// Time to first paint and to the main menu (N cold starts, median), then memory at the menu and after 60 s of a raid: JS heap after a
// forced GC, and the resident memory of the page process and of the graphics process (software GPU here: textures sit in the second one).
// Served from this machine, so times have no download in them. Usage: node tools/dev/loya/load-time.mjs [map=embruns] [runs=3]
import { createServer } from 'node:http';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(resolve(fileURLToPath(import.meta.url), '../../../..'), 'dist'), map = process.argv[2] || 'embruns', runs = +(process.argv[3] || 3);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const server = createServer((req, res) => {
  const p = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  try { if (!p.startsWith(root + sep) || !statSync(p).isFile()) throw 0; res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p)); } catch { res.writeHead(404); res.end(); }
}).listen(0);
process.env.EFC_TEST_URL = `http://127.0.0.1:${server.address().port}/index.html`;
const { openGame, startSolo, simRun, launchEfcBrowser } = await import('../efc/harness.mjs');
const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
// resident memory (MB) of our browser's processes, by type; the marker argument tells this browser from any other on the machine
const mark = '--efc-load-time=' + process.pid;
const rss = () => {
  const out = {};
  for (const d of readdirSync('/proc').filter((q) => /^\d+$/.test(q))) try {
    const cmd = readFileSync(`/proc/${d}/cmdline`, 'utf8'), st = readFileSync(`/proc/${d}/status`, 'utf8');
    let q = d, ours = false; for (let k = 0; k < 6 && +q > 1 && !ours; k++) { ours = readFileSync(`/proc/${q}/cmdline`, 'utf8').includes(mark); q = /PPid:\s+(\d+)/.exec(readFileSync(`/proc/${q}/status`, 'utf8'))[1]; }
    const t = (/--type=([a-z-]+)/.exec(cmd) || [])[1]; if (ours && t) out[t] = Math.max(out[t] || 0, Math.round(+(/VmRSS:\s+(\d+)/.exec(st) || [0, 0])[1] / 1024));
  } catch { /* process gone */ }
  return out;
};
const heap = async (page) => { const c = await page.context().newCDPSession(page); await c.send('HeapProfiler.collectGarbage'); const h = await c.send('Runtime.getHeapUsage'); return Math.round(h.usedSize / 1e6); };
const paint = [], menu = [], bytes = [];
for (let i = 0; i < runs; i++) {
  const browser = await launchEfcBrowser(['--mute-audio', mark]), t0 = Date.now();
  const { page } = await openGame({ browser, noMap: true, w: 960, h: 540, keepCsp: true, settings: { map } }); menu.push(Date.now() - t0);
  const r = await page.evaluate(() => { const fp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0; return { fp, b: performance.getEntriesByType('resource').filter((e) => e.responseEnd < fp).reduce((s, e) => s + (e.encodedBodySize || 0), performance.getEntriesByType('navigation')[0].encodedBodySize || 0) }; });
  paint.push(Math.round(r.fp)); bytes.push(r.b);
  if (i === runs - 1) {
    console.log(JSON.stringify({ map, firstPaintMs: med(paint), menuMs: med(menu), allMenuMs: menu, bytesBeforePaintMB: +(med(bytes) / 1e6).toFixed(1), menuHeapMB: await heap(page), menuRssMB: rss() }));
    const t = Date.now(); await page.evaluate((m) => mapEnsure(m), map); const mapMs = Date.now() - t;
    await startSolo(page); const ran = await simRun(page, 60); await page.waitForTimeout(3000);
    console.log(JSON.stringify({ map, mapBuildMs: mapMs, ranS: Math.round(ran), raidHeapMB: await heap(page), raidRssMB: rss() }));
  }
  await browser.close();
}
server.close();
