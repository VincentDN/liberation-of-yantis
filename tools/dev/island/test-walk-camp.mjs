// "Walk the camp" on the island map (island/loya/walk-camp.js, GREATEST.md W16): in the party card, after a raid on the report too; it saves,
// then opens the game page at the camp under the camp's own name; a camp that moved says so. No campaign time passes.
// Usage: python3 build.py; node tools/dev/island/test-walk-camp.mjs [dist]   SHOT=file writes a PNG.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2] || 'dist', KEY = 'loya-campaign-v1';
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.wasm': 'application/wasm'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const U = `http://localhost:${srv.address().port}`, errs = [];
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
async function open(save) {
  const pg = await b.newPage({viewport: {width: 1280, height: 720}}); pg.on('pageerror', e => errs.push(e.message));
  if (save) await pg.addInitScript(([k, c]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(c)); }, [KEY, save]);
  await pg.goto(`${U}/island.html${save ? '' : '#new'}`, {timeout: 90000});
  await pg.waitForFunction(k => window.PARP_MAP?.campaign && localStorage.getItem(k), KEY, {timeout: 90000}); return pg;
}
const saved = pg => pg.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
async function walk(save, shot) {
  const pg = await open(save); await pg.waitForSelector('.party-card .loya-walk-camp', {timeout: 60000}); if (shot) { await pg.waitForTimeout(2000); await pg.screenshot({path: shot}); }
  await pg.route(/index\.html/, r => r.fulfill({contentType: 'text/html', body: '<p>game</p>'}));
  await pg.locator('.party-card .loya-walk-camp').click(); await pg.waitForURL(/index\.html#camp=/, {timeout: 60000});
  const [, name, at, wx] = /^#camp=([^&]*)&at=([^&]*)(?:&wx=(.*))?$/.exec(new URL(pg.url()).hash), out = {wx, name: decodeURIComponent(name), at, clock: (await saved(pg)).world.clock, war: await pg.evaluate(() => JSON.parse(localStorage.getItem('loya-camp-war')))}; await pg.close(); return out;
}
try {
  const p0 = await open(null), c = await saved(p0); await p0.close();
  c.world.openingSeen = true; c.world.clock = {day: 3, hour: 12, speed: 0};
  const fight = (weather, day, hour) => ({seq: 1, day, hour, kind: 'result', source: 'korfos', outcome: 'won', weather}); // W73: the camp has the weather of a fight of the last twelve hours
  const [home, moved] = await Promise.all([walk({...c, log: [fight('rain', 3, 7)]}, process.env.SHOT), walk({...c, log: [fight('clear', 3, 11)], world: {...c.world, camp: {id: 'lithia', ready: null}, burnt: ['oros-camp']}})]);
  assert.equal(home.name, 'Oros Camp'); assert.equal(moved.name, 'The camp at Lithia'); assert.deepEqual([home.at, moved.at], ['oros-camp', 'lithia']); assert.deepEqual([home.clock.day, Math.floor(home.clock.hour)], [3, 12]);
  assert.deepEqual([home.war.day, home.war.done, Array.isArray(home.war.shut)], [3, [], true], 'W98: what they talk about goes along');
  assert.deepEqual([home.wx, moved.wx], ['rain', undefined]);
  const roll = await (async () => { const pg = await open(c); try { return await pg.evaluate(async ([c, old]) => { const {dayWeather} = await import('pp/loya/day.js'), n = {}; for (let day = 3; day < 303; day++) { const w = dayWeather({...c, log: [old], world: {clock: {day, hour: 20}}}); n[w] = (n[w] || 0) + 1; } return n; }, [c, fight('rain', 3, 7)]); } finally { await pg.close(); } })();
  assert.ok(roll.clear > 180 && roll.clear < 250 && roll.fog > 20 && roll.rain > 20, `most days are dry: ${JSON.stringify(roll)}`);
  assert.deepEqual(errs, []); console.log('walk the camp: ok');
} finally { await b.close(); srv.close(); }
