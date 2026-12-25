// LoYa: an old build against a new one on a real graphics card, in turns, when a change has no switch of its own. Serves two built folders and lets real-gpu.mjs play the heaviest raids on each.
// NEW=dist OLD=dist-old node real-old-new.mjs [outdir]   env: REPS=3 (times each build has its turn)  PORT0=8791  and all of real-gpu.mjs (MAPS CASES QS SECS WARM W H CHROME ARGS).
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
const all = { old: [], new: [] };
for (let i = 0; i < REPS; i++) for (const who of i % 2 ? ['new', 'old'] : ['old', 'new']) { // old new, new old, ...: a PC that slowly warms up favours neither
  const dir = path.join(OUT, `${i + 1}-${who}`); fs.mkdirSync(dir, { recursive: true });
  await new Promise((ok) => { spawn(process.execPath, [path.join(here, 'real-gpu.mjs'), dir], { stdio: 'inherit', env: { ...E, FLIP: '0', URL: `http://127.0.0.1:${port}/${who}/index.html` } }).on('exit', ok); });
  try { all[who].push(...JSON.parse(fs.readFileSync(path.join(dir, 'results.json'), 'utf8')).results); } catch (e) { console.log(who, 'no results', e.message); }
}
srv.close();
const mid = (l) => { const s = l.slice().sort((a, b) => a - b), n = s.length; return n ? +((s[(n - 1) >> 1] + s[n >> 1]) / 2).toFixed(2) : null; }, rows = [];
for (const k of new Set([...all.old, ...all.new].map((x) => `${x.map} ${x.quiet ? 'quiet' : 'worst'} ${x.q}`))) for (const who of ['old', 'new']) {
  const l = all[who].filter((x) => !x.failed && `${x.map} ${x.quiet ? 'quiet' : 'worst'} ${x.q}` === k).map((x) => x.now);
  rows.push({ raid: k, build: who, runs: l.length, ...Object.fromEntries(['mean', 'p50', 'p95', 'p99', 'max', 'over16'].map((n) => [n, mid(l.map((x) => x[n]))])) });
}
const beside = (k) => ['old', 'new'].map((who) => { const l = all[who].flatMap((x) => x.after?.[k] || []); return { after: k, build: who, times: l.length, middle: mid(l), longest: Math.max(0, ...l) }; });
console.table(rows); if (E.BUSY === '1') console.table(['door', 'gun', 'nade'].flatMap(beside)); // ms: the longest of the four pictures after each
 fs.writeFileSync(path.join(OUT, 'old-new.json'), JSON.stringify({ rows, all }, null, 1));
