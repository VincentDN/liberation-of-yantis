// LoYa S7 check, headless and muted: a won capture of Marezha (id agia-marina) is put in the save, the island reopens and must show the liberation banner.
// Usage: python3 build.py; node tools/dev/island/test-victory.mjs dist
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2];
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const U = `http://localhost:${srv.address().port}`;
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const pg = await b.newPage({viewport: {width: 1280, height: 720}}); const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.goto(`${U}/island.html#new`); await pg.waitForTimeout(5000); await pg.click('.opening-skip').catch(() => {}); await pg.waitForTimeout(1500);
const snap = await pg.evaluate(() => localStorage.getItem('loya-campaign-v1'));
const p2 = await b.newPage({viewport: {width: 1280, height: 720}}); await pg.close();
await p2.addInitScript(raw => { if (sessionStorage.getItem('done')) return; sessionStorage.setItem('done', 1); const c = JSON.parse(raw); const seq = Math.max(0, ...c.log.map(e => e.seq || 0)) + 1;
  c.log.push({day: 1, hour: 10, kind: 'result', encounter: 'agia-marina-1', source: 'agia-marina', intent: 'capture', outcome: 'won', level: 'compound', at: {x: -290, z: 0}, kills: 5, wounded: [], loot: 0, seq});
  localStorage.setItem('loya-campaign-v1', JSON.stringify(c)); }, snap);
// the banner takes itself down after 10.5 s, sooner than a slow machine finishes loading the island: keep its text the moment it is added
await p2.addInitScript(() => new MutationObserver(() => { const b = document.querySelector('.loya-victory'); if (b) window.__banner = b.innerText; }).observe(document, {childList: true, subtree: true}));
const pgx = p2; p2.on('pageerror', e => errs.push(e.message)); await p2.goto(`${U}/island.html`);
await p2.waitForFunction(() => window.__banner, null, {timeout: 60000}).catch(() => {}); if (process.env.SHOT) await p2.screenshot({path: process.env.SHOT});
console.log(await p2.evaluate(() => { const c = JSON.parse(localStorage.getItem('loya-campaign-v1')); return JSON.stringify([c.world.seen, c.log.slice(-2), c.world.settlements['agia-marina']]); }));
const banner = await p2.evaluate(() => window.__banner || 'no banner');
console.log(banner, errs);
if (!/Post Sirius is Marezha again\./i.test(banner) || errs.length) process.exitCode = 1;
await b.close(); srv.close();
