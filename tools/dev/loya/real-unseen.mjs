// LoYa: men behind walls not drawn (89y) and calm unseen men at a slower pace (89z), on a real graphics card, on and off in turns inside the same fight. About 20 minutes.
// node real-unseen.mjs [outdir]   env: DIST=./dist (the build to serve, on this machine only; or URL=the site), SKIP=raid|battle. Hidden, muted Chrome, through weak-pc.mjs, real-battle.mjs and play-bot.js beside it.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.resolve(process.argv[2] || path.join(here, 'unseen-out')), dist = path.resolve(process.env.DIST || path.join(here, 'dist')), E = process.env; for (const d of ['', 'core2-0', 'core2-1']) fs.mkdirSync(path.join(out, d), { recursive: true });
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.opus': 'audio/ogg' };
const srv = http.createServer((q, r) => {
  const f = path.join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(dist + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream', 'Content-Length': fs.statSync(f).size }); fs.createReadStream(f).pipe(r);
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const URL0 = E.URL || `http://127.0.0.1:${srv.address().port}/index.html`;
const run = (name, script, args, env) => new Promise((ok) => {
  const log = fs.createWriteStream(path.join(out, name + '.txt')), p = spawn(process.execPath, [path.join(here, script), ...args], { env: { ...E, URL: URL0, ...env } }); console.log('---', name);
  for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { log.write(d); process.stdout.write(d); }); p.on('close', (c) => { log.end(); console.log('exit', c); ok(); });
});
// one switch for what is compared: UNS.off = true is the old way
const PRE = (list) => `window.UNS = { set off(v) { for (const o of [${list}]) o.on = !v; }, get off() { return ![${list}][0].on; } }; UNS.off = false`;
if (E.SKIP !== 'raid') for (const [name, list, rounds] of [['both', 'EFC_UNSEEN, EFC_CALM', 8], ['pace', 'EFC_CALM', 4]]) for (const q of ['medium', 'high']) {
  if (name === 'pace' && q === 'medium') continue; const pre = PRE(list) + (name === 'pace' ? '; EFC_UNSEEN.on = true' : ''); // (the pace alone: beside 89y, which tells it who is behind a wall)
  await run(`raid-${name}-${q}`, 'weak-pc.mjs', [out], { MAPS: 'lotissement', CASES: 'worst', QS: q, RATES: '1,2', ROUNDS: rounds, SLICE: 5, AB: 'UNS.off', PRE: pre, NAME: `raid-${name}-${q}.json` });
}
if (E.SKIP !== 'battle') for (const core of [0, 1]) await run('battle-core2-' + core, 'real-battle.mjs', [path.join(out, 'core2-' + core)], { URL: `${URL0}?core2=${core}`, BATTLES: 'suburbs,orion', SIZES: 'huge', SCREENS: '1080', SECS: 30, REPS: 2, AB: '!EFC_UNSEEN.on' });
srv.close();
