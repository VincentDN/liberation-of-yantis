// LoYa W96: while the island map is on screen its page fetches the first raid's files (island/loya/ahead.js). Checked in the built game: every
// file of the list is in dist/, none is asked for before the map stands, all of them come, one at a time, and a second visit asks for none
// (the service worker kept them); a connection set to save data fetches nothing. Usage: node tools/dev/island/test-ahead.mjs [dist]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2] || 'dist', types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml'};
let open = 0, most = 0; const asked = [];
const srv = http.createServer((q, r) => { const f = decodeURIComponent(q.url.split('?')[0]), slow = /^\/(characters|guns|sfx|tex|game)\//.test(f); if (slow) { asked.push(f.slice(1)); most = Math.max(most, ++open); }
  fs.readFile(path.join(root, f), (e, d) => { r.writeHead(e ? 404 : 200, {'content-type': types[path.extname(f)] || 'application/octet-stream'}); r.end(d); if (slow) open--; }); });
await new Promise(r => srv.listen(0, r));
const U = `http://localhost:${srv.address().port}`, b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}), errs = [];
const state = p => p.evaluate(() => import('pp/loya/ahead.js').then(m => ({...m.AHEAD})));
const done = async p => { for (const end = Date.now() + 240000; Date.now() < end; await p.waitForTimeout(500)) { const a = await state(p); if (a.state === 'done' || a.state === 'off') return a; } throw new Error('never finished: ' + JSON.stringify(await state(p))); };
try {
  const cx = await b.newContext({viewport: {width: 640, height: 360}}), p = await cx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(U + '/index.html'); await p.evaluate(() => navigator.serviceWorker.register('sw.js', {scope: './'}).then(() => navigator.serviceWorker.ready)); await p.goto('about:blank'); asked.length = most = 0;
  await p.goto(U + '/island.html#new'); const list = await p.evaluate(() => JSON.parse(document.querySelector('meta[name="efc-ahead"]').content));
  assert.ok(list.length > 40); assert.equal(new Set(list).size, list.length); for (const f of list) assert.ok(fs.existsSync(path.join(root, f)), f);
  await p.waitForFunction(() => window.PARP_MAP?.campaign, null, {timeout: 90000}); assert.deepEqual(asked.filter(f => list.includes(f)), [], 'nothing before the map stands');
  const a = await done(p); assert.deepEqual([a.failed, a.kept + a.fetched], [0, list.length]); assert.equal(most, 1, 'one at a time');
  asked.length = 0; await p.reload(); const again = await done(p); assert.deepEqual([again.kept, again.fetched, asked.filter(f => list.includes(f)).length], [list.length, 0, 0], 'kept: nothing asked twice');
  const save = await (await b.newContext({viewport: {width: 640, height: 360}})).newPage(); await save.addInitScript(() => Object.defineProperty(navigator, 'connection', {value: {saveData: true}})); asked.length = 0;
  await save.goto(U + '/island.html#new'); assert.equal((await done(save)).state, 'off'); assert.deepEqual(asked.filter(f => list.includes(f)), []);
  assert.deepEqual(errs, []); console.log('island fetches ahead: ok', JSON.stringify(a));
} finally { await b.close(); srv.close(); }
