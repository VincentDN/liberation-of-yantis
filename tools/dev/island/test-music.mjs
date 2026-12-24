// The island's music (island/loya/music.js): a song handed over by the game goes on where it was, the next ones follow by themselves in its mood,
// a page opened without one plays too, another song (victory) makes it step aside, the switch and the game's volume hold.
// Usage: python3 build.py; node tools/dev/island/test-music.mjs [dist]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2] || 'dist';
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.wasm': 'application/wasm'};
const srv = http.createServer((q, r) => { // with range requests, or a song could not be sought
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    const type = types[path.extname(p)] || 'application/octet-stream', m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '');
    if (!m) { r.writeHead(200, {'content-type': type, 'accept-ranges': 'bytes', 'content-length': d.length}); r.end(d); return; }
    const a = +m[1], b = m[2] ? Math.min(+m[2], d.length - 1) : d.length - 1;
    r.writeHead(206, {'content-type': type, 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${b}/${d.length}`, 'content-length': b - a + 1}); r.end(d.subarray(a, b + 1));
  });
}).listen(0);
const U = `http://localhost:${srv.address().port}`, errs = [];
const b = await chromium.launch({args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const state = pg => pg.evaluate(async () => { const s = (await import('./island/loya/music.js')).musicState(); delete s.audio; return s; });
async function until(pg, f, arg) { // (waitForFunction takes a promise for a yes, and the module is only reached through one)
  const test = new Function('s', 'arg', 'return ' + f); let s = null;
  for (let k = 0; k < 300; k++) { s = await state(pg).catch(() => null); if (s && test(s, arg)) return; await new Promise(r => setTimeout(r, 200)); }
  throw new Error(`never: ${f} ${JSON.stringify(s)}`);
}
const end = pg => pg.evaluate(async () => { const a = (await import('./island/loya/music.js')).musicState().audio; if (!isFinite(a.duration)) await new Promise((ok) => a.addEventListener('loadedmetadata', ok, { once: true })); a.currentTime = a.duration - 0.3; });
async function open(init) {
  const pg = await (await b.newContext({viewport: {width: 1280, height: 720}})).newPage(); pg.on('pageerror', e => errs.push(e.message));
  if (init) await pg.addInitScript(init);
  await pg.goto(`${U}/island.html#new`, {timeout: 90000}); return pg;
}
try {
  const [a, c] = await Promise.all([
    open(() => { if (!sessionStorage.getItem('was')) { sessionStorage.setItem('was', '1'); localStorage.setItem('loya-volume', '0.2'); sessionStorage.setItem('loya-music', JSON.stringify({id: 'radio-lailo-a', url: '', at: 60, t: Date.now(), vol: 0.2, mood: 'sad', left: 2})); } }),
    open(null),
  ]);
  // handed over (without an address here: the page finds its own)
  await until(a, 's.playing && s.at > 0.2');
  let s = await state(a); assert.equal(s.id, 'radio-lailo-a'); assert.ok(s.at > 60 && s.at < 110, 'goes on where it was: ' + s.at); assert.ok(Math.abs(s.level - 0.15) < 1e-6, 'the game\'s volume: ' + s.level);
  const SAD = (await a.evaluate(async () => (await import('./island/loya/songs.js')).MOODS.sad.plain));
  for (let k = 0; k < 2; k++) { const from = (await state(a)).id; await end(a); await until(a, 's.id !== arg && s.playing', from); s = await state(a); assert.ok(SAD.includes(s.id), s.id); }
  { const from = s.id; await end(a); await until(a, 's.id !== arg && s.playing', from); s = await state(a); assert.equal(s.left, 0); }
  console.log('ok the song goes on, two more sad ones, then the usual list, never a stop');

  // opened by itself: it plays, and opens to full sound once the map is up
  await until(c, 's.playing && s.at > 0.2'); s = await state(c); assert.ok(s.id && s.open && s.level > 0.2, JSON.stringify(s));
  // another song of the page
  await c.evaluate(async () => { const o = window.other = new Audio(JSON.parse(document.querySelector('meta[name="efc-music"]').content)['folk-mandolin']); o.volume = 0.5; dispatchEvent(new CustomEvent('loya-song', {detail: o})); await o.play(); });
  await until(c, '!s.playing'); await c.evaluate(() => window.other.pause()); await until(c, 's.playing');
  // the switch, kept over a reload; the song handed on when the page is left
  await c.waitForFunction(() => document.querySelector('.command-utilities #campaign-music'), null, {timeout: 60000});
  await c.evaluate(() => document.querySelector('#campaign-music').click()); await until(c, '!s.playing && !s.on');
  assert.equal(await c.locator('#campaign-music').textContent(), 'Music off');
  await c.evaluate(() => document.querySelector('#campaign-music').click()); await until(c, 's.playing');
  const was = (await state(c)).id; await c.reload({timeout: 90000}); await until(c, 's.playing'); assert.equal((await state(c)).id, was, 'a reload goes on with the same song');
  if (process.env.SHOT) { await c.waitForFunction(() => document.querySelector('.command-utilities #campaign-music') && document.querySelector('#loading').hidden, null, {timeout: 60000}); await c.waitForTimeout(1500); await c.screenshot({path: process.env.SHOT}); }
  assert.deepEqual(errs, []); console.log('island music: ok');
} finally { await b.close(); srv.close(); }
