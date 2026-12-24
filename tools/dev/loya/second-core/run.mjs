// LoYa: runs a large battle in a Web Worker with the built game script and prints what a step costs there (docs/loya/LARGE-BATTLES.md, step 1).
// python3 build.py && node tools/dev/loya/second-core/run.mjs [steps.js]   prints ms per step, per part, and errors
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'); const HERE = import.meta.dirname, D = path.join(HERE, '../../../../dist');
const srv = http.createServer((q, s) => { const p = decodeURIComponent(q.url.split('?')[0]); const f = p === '/blank' ? null : path.join(D, p); if (!f) { s.setHeader('content-type', 'text/html'); return s.end('<p>'); } fs.readFile(f, (e, b) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader('content-type', /\.js$/.test(f) ? 'text/javascript' : 'application/octet-stream'); s.end(b); }); }).listen(0);
const O = 'http://localhost:' + srv.address().port, html = fs.readFileSync(D + '/index.html', 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((s) => !/peerjs/.test(s)), texts = {}; for (const m of html.matchAll(/<script id="(\w+)" type="application\/json">([^]*?)<\/script>/g)) texts[m[1]] = m[2];
const b = await chromium.launch({ args: ['--mute-audio'] }), p = await b.newPage(); p.on('console', (m) => console.log(m.text())); await p.goto(O + '/blank');
await p.evaluate((CORE2) => { window.W = new Worker(CORE2); let n = 0; const w = {}; W.onmessage = (e) => { const d = e.data; if (d.log) return console.log('[w] ' + d.log.slice(0, 700)); if (d.id in w) { w[d.id](d); delete w[d.id]; } }; W.onerror = (e) => console.log('worker error', e.message, e.lineno); window.ASK = (m) => new Promise((r) => { m.id = ++n; w[n] = r; W.postMessage(m); }); }, /name="efc-core2" content="([^"]+)"/.exec(html)[1]);
const ask = async (m) => { const r = await p.evaluate((m) => ASK(m), m); if (r.err) console.log('ERR ' + r.err.slice(0, 1500)); return r.v; };
const metas = {}; for (const m of html.matchAll(/<meta name="([\w-]+)"[^>]*? content=(?:"([^"]*)"|'([^']*)')/g)) metas[m[1]] = (m[2] ?? m[3]).replace(/&quot;/g, '"').replace(/&amp;/g, '&');
console.log(Object.keys(metas).join());
await ask({ texts, metas, scripts });
const steps = fs.readFileSync(process.argv[2] || path.join(HERE, 'battle.js'), 'utf8').split('//---'); for (const c of steps) console.log('=>', JSON.stringify(await ask({ code: c })));
await b.close(); srv.close();
