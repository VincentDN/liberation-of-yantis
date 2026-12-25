// LoYa: an old build against a new one on a real graphics card, in turns, when a change has no switch of its own. Serves two built folders and lets real-gpu.mjs play the heaviest raids on each.
// NEW=dist OLD=dist-old node real-old-new.mjs [outdir]   env: REPS=3 (times each build has its turn)  PORT0=8791  and all of real-gpu.mjs (MAPS CASES QS SECS WARM W H CHROME ARGS).
// ALSO='EFC_X.off = true': a third turn, the new build with that switch.  FIXED=1: the very same fight in all of them, compared picture by picture (leave initAudio out of PRE).
// OLD may hold only the files that differ (index.html, game/*.js): the rest comes from NEW. Needs Node 22+, nothing to install; real-gpu.mjs and play-bot.js beside it.
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const E = process.env, here = path.dirname(fileURLToPath(import.meta.url)), OUT = path.resolve(process.argv[2] || path.join(here, 'old-new')), NEW = path.resolve(E.NEW || 'dist'), OLD = path.resolve(E.OLD || 'dist-old'), REPS = +(E.REPS || 3), port = +(E.PORT0 || 8791);
for (const d of [NEW, OLD]) if (!fs.existsSync(path.join(d, 'index.html'))) throw new Error('no index.html in ' + d);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const srv = http.createServer((q, r) => {
  const m = /^\/(old|new)\/(.*)$/.exec(decodeURIComponent(new URL(q.url, 'http://x').pathname)); let f = null;
  if (m) for (const d of m[1] === 'old' ? [OLD, NEW] : [NEW]) { const p = path.join(d, m[2] || 'index.html'); if (p.startsWith(d + path.sep) && fs.existsSync(p) && fs.statSync(p).isFile()) { f = p; break; } }
  if (!f) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
}).listen(port, '127.0.0.1');
const WHO = ['old', 'new', ...(E.ALSO ? ['also'] : [])], all = Object.fromEntries(WHO.map((w) => [w, []]));
for (let i = 0; i < REPS; i++) for (const who of i % 2 ? WHO.slice().reverse() : WHO) { // old new, new old, ...: a PC that slowly warms up favours neither
  const dir = path.join(OUT, `${i + 1}-${who}`); fs.mkdirSync(dir, { recursive: true });
  await new Promise((ok) => { spawn(process.execPath, [path.join(here, 'real-gpu.mjs'), dir], { stdio: 'inherit', env: { ...E, FLIP: '0', PRE: (E.PRE || '') + (who === 'also' ? ';' + E.ALSO : ''), URL: `http://127.0.0.1:${port}/${who === 'old' ? 'old' : 'new'}/index.html` } }).on('exit', ok); });
  try { all[who].push(...JSON.parse(fs.readFileSync(path.join(dir, 'results.json'), 'utf8')).results); } catch (e) { console.log(who, 'no results', e.message); }
}
srv.close();
const mid = (l) => { const s = l.slice().sort((a, b) => a - b), n = s.length; return n ? +((s[(n - 1) >> 1] + s[n >> 1]) / 2).toFixed(2) : null; }, rows = [];
for (const k of new Set(WHO.flatMap((w) => all[w]).map((x) => `${x.map} ${x.quiet ? 'quiet' : 'worst'} ${x.q}`))) for (const who of WHO) {
  const l = all[who].filter((x) => !x.failed && `${x.map} ${x.quiet ? 'quiet' : 'worst'} ${x.q}` === k).map((x) => x.now);
  rows.push({ raid: k, build: who, runs: l.length, ...Object.fromEntries(['mean', 'p50', 'p95', 'p99', 'max', 'over16'].map((n) => [n, mid(l.map((x) => x[n]))])) });
}
const beside = (k) => WHO.map((who) => { const l = all[who].flatMap((x) => x.after?.[k] || []); return { after: k, build: who, times: l.length, middle: mid(l), longest: Math.max(0, ...l) }; });
// FIXED=1: the same picture against itself. Each picture's time is the middle of its runs, so what this PC did meanwhile drops out
if (E.FIXED === '1') for (const k of new Set(all.new.filter((x) => x.pics).map((x) => `${x.map} ${x.q}`))) {
  const of = (w, f) => { const l = all[w].filter((x) => x.pics && `${x.map} ${x.q}` === k).map((x) => x[f]), n = Math.min(...l.map((a) => a.length)); return Array.from({ length: n }, (_, i) => mid(l.map((a) => a[i]))); };
  console.log(k, 'same fight:', new Set(WHO.flatMap((w) => all[w]).filter((x) => x.sums && `${x.map} ${x.q}` === k).map((x) => x.sums.join())).size === 1);
  console.table(WHO.map((w) => { const P = of(w, 'pics'), J = of(w, 'ours'), s = P.slice().sort((a, b) => a - b), at = (p) => s[Math.floor((s.length - 1) * p)], m = (l) => +(l.reduce((a, b) => a + b, 0) / l.length).toFixed(2); return { build: w, pictures: P.length, mean: m(P), ours: m(J), p95: at(0.95), p99: at(0.99), max: at(1), over16: P.filter((x) => x > 16.7).length, over12: P.filter((x) => x > 12).length }; }));
}
console.table(rows); if (E.BUSY === '1') console.table(['door', 'gun', 'nade'].flatMap(beside)); // ms: the longest of the four pictures after each
 fs.writeFileSync(path.join(OUT, 'old-new.json'), JSON.stringify({ rows, all }, null, 1));
