// LoYa: the whole performance check on Vincent's PC (card U02 and the easing's savings one by one), in order, from one command. Everything on one build with its switches, served from this folder.
// node run.mjs   env: ONLY=maps,kit  FROM=late  TRIAL=1 (minimal lengths, to see that every step works)  CHROME  ARGS  GAP=20 (s of rest between steps)
// A step that is done is skipped when the command is given again (delete out/done.json to begin anew); a file named STOP beside this one ends the run after the current step.
// Results: out/<step>/, out/run.log, and out/SUMMARY.txt (the lines that count). Hidden, muted Chrome with throwaway profiles; nothing else on the PC is touched. ../BUSY.txt says that it runs.
import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const E = process.env, here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, 'out'), T = E.TRIAL === '1'; fs.mkdirSync(out, { recursive: true });
const dist = path.resolve(E.DIST || path.join(here, 'dist'));
/* A build that came over in pieces, <name>.tar.00 and on */
function unpack(name, has) {
  if (fs.existsSync(path.join(here, has))) return; const parts = fs.readdirSync(here).filter((f) => f.startsWith(name + '.tar.')).sort(); if (!parts.length) throw new Error('no ' + has);
  const tar = path.join(here, name + '.tar'); fs.writeFileSync(tar, ''); for (const p of parts) fs.appendFileSync(tar, fs.readFileSync(path.join(here, p)));
  const r = spawnSync('tar', ['-xf', name + '.tar'], { cwd: here, encoding: 'utf8' }); if (r.status) throw new Error('unpacking failed: ' + r.stderr); fs.rmSync(tar);
}
if (!E.DIST) unpack('dist', 'dist/index.html');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const srv = http.createServer((q, r) => {
  const f = path.join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(dist + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Content-Length': fs.statSync(f).size, 'Cache-Control': 'max-age=3600' }); fs.createReadStream(f).pipe(r);
}); await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const SITE = `http://127.0.0.1:${srv.address().port}/index.html`;
const log = (s) => { console.log(s); fs.appendFileSync(path.join(out, 'run.log'), s + '\n'); }, wait = (ms) => new Promise((r) => setTimeout(r, ms)), clock = () => new Date().toISOString().slice(11, 19);
const node = (step, name, script, args, env = {}) => new Promise((ok) => {
  const dir = path.join(out, step); fs.mkdirSync(dir, { recursive: true }); const f = fs.createWriteStream(path.join(dir, name + '.txt')); let all = '';
  const p = spawn(process.execPath, [path.join(here, script), ...args], { cwd: here, env: { ...E, URL: SITE, ...env } }); log(`${clock()}   ${step}/${name}`);
  const kill = setTimeout(() => { log(`${step}/${name}: over 25 minutes, stopped`); p.kill(); }, 25 * 60000); for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { f.write(d); all += d; });
  p.on('close', (c) => { clearTimeout(kill); f.end(); if (c || /FAILED/.test(all)) log(`   !! ${step}/${name}: exit ${c} ${(/.*FAILED.*/.exec(all) || [''])[0].slice(0, 300)}`); ok(all); });
});
const sum = (s) => { fs.appendFileSync(path.join(out, 'SUMMARY.txt'), s + '\n'); console.log(s); }, cut = (o) => ({ fps: o.fps, p50: o.p50, p95: o.p95, p99: o.p99, over17: o.over17 ?? o.under60 ?? o.over16, js: o.js, gpu: o.gpu, calls: o.calls });
const load = (step, f) => { try { return JSON.parse(fs.readFileSync(path.join(out, step, f), 'utf8')); } catch { return null; } };
const weakSum = (step, f, what) => { for (const x of load(step, f)?.results || []) for (const [k, v] of Object.entries(x.rates || { failed: { p50: x.failed } })) sum(`${what} | ${x.map} ${x.q} | ${k} | ${JSON.stringify(cut(v))}${v.steps ? ' steps ' + v.steps : ''}`); };
const lines = (what, txt) => { for (const l of txt.split('\n')) if (l.startsWith('{')) { const o = JSON.parse(l); sum(`${what} | ${o.battle || o.map || o.what || o.name || ''} ${o.way || o.who || ''} ${o.old === undefined ? '' : o.old ? 'OLD' : 'NEW'} | ${JSON.stringify(o.first ? { first: o.first.ms, again: o.again?.ms, gaps: [o.first.gaps, o.again?.gaps] } : { ...cut(o), men: o.men, second: o.second, still: o.stillSecond, load: o.load })}`); } };
const R = (n) => (T ? 1 : n), dirOf = (...a) => path.join(out, ...a), battle = { SCREENS: T ? 'small' : '1080', SECS: T ? 3 : 30 };
const uns = (l) => `window.UNS = { set off(v) { for (const o of [${l}]) o.on = !v; }, get off() { return ![${l}][0].on; } }; UNS.off = false`;
const LEVERS = { none: '{}', unseen: '{ unseen: 3 }', seen: '{ unseen: 3, seen: 6 }', farShadows: '{ near: 1, far: 4, turn: 0.026, move: 0.3 }', turnShadows: '{ near: 1, far: 2, turn: 0.08, move: 0.6 }', nearShadows: '{ near: 2, far: 2, turn: 0.026, move: 0.3 }' };
const lever = async (n, rate, tag) => { await node('easing', `${n}-${tag}`, 'weak-pc.mjs', [dirOf('easing')], { AB: 'EFC_EASE.off', STEP: '3', CASES: 'worst', QS: 'high', RATES: rate, ROUNDS: R(6), SLICE: T ? 2 : 8, PRE: `EFC_EASE.max = 3; EFC_EASE.steps[3] = Object.assign({ unseen: 1, bend: 1 }, ${LEVERS[n]})`, NAME: `${n}-${tag}.json` });
  weakSum('easing', `${n}-${tag}.json`, `easing ${n} ${tag} (off: = without)`); const r = load('easing', `${n}-${tag}.json`)?.results?.[0]?.rates; return r ? { gain: r['off:x' + rate].over17 - r['x' + rate].over17, p95: r['off:x' + rate].p95 - r['x' + rate].p95 } : null; };
const STEPS = [
  ['unseen', 'soldiers behind walls (off: and OLD = everybody drawn)', async () => {
    for (const [name, list, rounds, q] of [['both', 'EFC_UNSEEN, EFC_CALM', 8, 'medium'], ['both', 'EFC_UNSEEN, EFC_CALM', 8, 'high'], ['pace', 'EFC_CALM', 4, 'high']]) {
      await node('unseen', `${name}-${q}`, 'weak-pc.mjs', [dirOf('unseen')], { MAPS: 'lotissement', CASES: 'worst', QS: q, RATES: '1,2', ROUNDS: R(rounds), SLICE: T ? 2 : 5, AB: 'UNS.off', PRE: uns(list) + (name === 'pace' ? '; EFC_UNSEEN.on = true' : ''), NAME: `${name}-${q}.json` }); weakSum('unseen', `${name}-${q}.json`, 'unseen ' + name); }
    for (const core of [0, 1]) { fs.mkdirSync(dirOf('unseen', 'core2-' + core), { recursive: true }); lines(`unseen, Huge, core2=${core}`, await node('unseen', 'battle-core2-' + core, 'real-battle.mjs', [dirOf('unseen', 'core2-' + core)], { URL: `${SITE}?core2=${core}`, BATTLES: T ? 'suburbs' : 'suburbs,orion', SIZES: T ? 'heavy' : 'huge', REPS: R(2), AB: '!EFC_UNSEEN.on', ...battle })); } }],
  ['maps', 'map drawing (off: and split = the old way)', async () => {
    const run = async (n, name, env) => { fs.mkdirSync(dirOf('maps', name), { recursive: true }); await node('maps', name, 'weak-pc.mjs', [dirOf('maps', name)], { CASES: 'worst', QS: 'high', RATES: '1,2', ROUNDS: R(3), SLICE: T ? 2 : 5, ...env }); weakSum('maps', name + '/weak.json', 'maps ' + name); };
    await run(0, 'in-turns', { AB: 'EFC_CELLS.off', MAPS: T ? 'sable' : 'elatos,sable,meltem' }); for (const [i, old] of (T ? [true] : [true, false, false, true]).entries()) await run(i + 1, `${i + 1}-${old ? 'split' : 'cells'}`, { PRE: old ? 'EFC_CELLS.split = true' : '', MAPS: T ? 'sable' : 'elatos,sable' }); }],
  ['shapes', 'our own processor work (shapes=0 is the old way)', async () => {
    for (const core of [0, 1]) for (let r = 0; r < R(core ? 2 : 3); r++) for (const s of r % 2 ? [1, 0] : [0, 1]) { const n = `core2-${core}-shapes-${s}-${r + 1}`; fs.mkdirSync(dirOf('shapes', n), { recursive: true });
      lines(`shapes=${s}, core2=${core}`, await node('shapes', n, 'real-battle.mjs', [dirOf('shapes', n)], { URL: `${SITE}?core2=${core}&shapes=${s}`, BATTLES: T ? 'suburbs' : 'suburbs,crossroads', SIZES: T ? 'heavy' : 'huge', ...battle })); } }],
  ['core2', 'ordinary raids on the second core', async () => lines('core2', await node('core2', 'raids', 'real-raid.mjs', [dirOf('core2')], { REPS: R(3), MAPS: T ? 'lotissement' : 'lotissement,embruns', SECS: T ? 3 : 40, ...(T ? { W: 640, H: 360 } : {}) }))],
  ['kit', 'loading behind the kit screen, 10 s there (old = the switch off)', async () => lines('kit', await node('kit', 'ways', 'real-ways.mjs', [dirOf('kit', 'ways.json')], { NEW: dist, OLDPRE: 'EFC_KITLOAD.off = true', HOLD: 10000, REPS: R(2), MAPS: T ? 'outpost' : 'outpost,simoun', BATTLE: '0' }))],
  ['late', 'what late pictures spend their time on', async () => {
    const env = { FLIP: 0, MAPS: 'lotissement', CASES: 'worst', QS: 'high', WARM: 3, SECS: T ? 4 : 20, BUSY: 1, EARLY: 'initAudio()', PRE: 'EFC_DEV.health = true' }, ARGS = (E.ARGS || '') + ' --autoplay-policy=no-user-gesture-required';
    for (let i = 1; i <= R(3); i++) { const d = dirOf('late', String(i)); fs.mkdirSync(d, { recursive: true }); await node('late', 'record-' + i, 'real-gpu.mjs', [d], { ...env, ARGS, TRACE: 1 }); sum(await node('late', 'why-' + i, 'late-why.mjs', [d])); for (const f of fs.readdirSync(d)) if (f.endsWith('-trace.json')) fs.rmSync(path.join(d, f)); }
    fs.mkdirSync(dirOf('late', 'plain'), { recursive: true }); await node('late', 'plain', 'real-gpu.mjs', [dirOf('late', 'plain')], { ...env, ARGS, TRACE: 0 }); for (const x of load('late', 'plain/results.json')?.results || []) sum('late, without recording | ' + JSON.stringify(x.now || x.failed)); }],
  ['bench', 'the freeze at the start of the #bench flight', async () => { const t = await node('bench', 'bench', 'real-raid.mjs', [dirOf('bench')], { BENCH: 1, REPS: R(2), ...(T ? { W: 640, H: 360 } : {}) }); for (const l of t.split('\n')) if (l.startsWith('{')) sum('bench | ' + l); }],
  ['easing', 'each saving of the easing on its own, at half speed', async () => {
    const G = {}, names = T ? ['none', 'unseen'] : Object.keys(LEVERS); for (const n of names) G[n] = await lever(n, '2', 'first'); const noise = Math.abs(G.none?.gain ?? 99);
    for (const n of names.slice(1)) if (G[n] && G[n].gain > noise && G[n].p95 >= 0) { const again = await lever(n, '2', 'again'), normal = await lever(n, '1', 'normal'); sum(`easing ${n}: gain first ${G[n].gain.toFixed(1)}, again ${again?.gain.toFixed(1)}, at normal speed ${normal?.gain.toFixed(1)} points; control ${noise.toFixed(1)}`); }
    else sum(`easing ${n}: no gain beyond the control (${G[n]?.gain.toFixed(1)} against ${noise.toFixed(1)} points)`); }],
  ['memory', 'the memory pause (U03): beta 738b5bf4 against the same with it', async () => {
    unpack('memory', 'memory/new/index.html'); const env = { NEW: path.join(here, 'memory', 'new'), OLD: path.join(here, 'memory', 'old'), MAPS: 'lotissement', CASES: 'worst', QS: 'high', WARM: 3, PRE: 'EFC_DEV.health = true' };
    const t = await node('memory', 'times', 'real-old-new.mjs', [dirOf('memory', 'times')], { ...env, TRACE: 0, SECS: T ? 3 : 60, REPS: R(3) }); sum(t.split('\n').filter((l) => /[│┌├└]/.test(l)).join('\n'));
    for (let i = 1; i <= R(2); i++) { // one pair at a time: a recording is 1 to 3 GB
      const d = dirOf('memory', 'trace-' + i); await node('memory', 'trace-' + i, 'real-old-new.mjs', [d], { ...env, TRACE: 1, SECS: T ? 3 : 20, REPS: 1 });
      for (const who of ['old', 'new']) { sum(`memory, recorded ${i}, ${who}`); sum(await node('memory', `why-${i}-${who}`, 'late-why.mjs', [path.join(d, '1-' + who)])); for (const f of fs.readdirSync(path.join(d, '1-' + who))) if (f.endsWith('-trace.json')) fs.rmSync(path.join(d, '1-' + who, f)); } } }],
];
const doneFile = path.join(out, 'done.json'), done = fs.existsSync(doneFile) ? JSON.parse(fs.readFileSync(doneFile)) : {}, busy = path.join(here, '..', 'BUSY.txt'), only = E.ONLY?.split(','), names = STEPS.map((s) => s[0]);
for (const n of [...(only || []), ...(E.FROM ? [E.FROM] : [])]) if (!names.includes(n)) throw new Error(`no step "${n}": ${names.join(' ')}`);
if (fs.existsSync(busy)) throw new Error('BUSY.txt is there: something else is measuring (or a run was cut off: then delete it)');
fs.writeFileSync(busy, 'roci-check runs since ' + new Date().toISOString());
const load0 = async () => { const a = os.cpus(); await wait(3000); const b = os.cpus(); let idle = 0, all = 0; b.forEach((c, i) => { for (const k in c.times) { const d = c.times[k] - a[i].times[k]; all += d; if (k === 'idle') idle += d; } }); return Math.round(100 * (1 - idle / all)); };
try {
  log(`== ${new Date().toISOString()} ${os.cpus()[0].model}, build ${(/cod-build" content="(\w+)/.exec(fs.readFileSync(path.join(dist, 'index.html'), 'utf8')) || [])[1]}`);
  for (const [name, what, run] of STEPS) {
    if (done[name] || (only && !only.includes(name)) || (E.FROM && names.indexOf(name) < names.indexOf(E.FROM))) continue; if (fs.existsSync(path.join(here, 'STOP'))) { log('STOP: ended before ' + name); break; }
    const t = Date.now(), used = await load0(); log(`${clock()} ${name}: ${what}. The PC's processor before it: ${used} % busy`); sum(`\n## ${name}: ${what} (processor ${used} % busy before it)`); await run();
    done[name] = { at: new Date().toISOString(), minutes: +((Date.now() - t) / 60000).toFixed(1), busy: used }; fs.writeFileSync(doneFile, JSON.stringify(done, null, 1)); log(`${clock()} ${name} done in ${done[name].minutes} min`); await wait(T ? 0 : +(E.GAP || 20) * 1000);
  }
} finally { fs.rmSync(busy, { force: true }); srv.close(); }
log('finished');
