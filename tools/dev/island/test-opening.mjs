// LoYa campaign opening (YANTIS.md hook 6, card G04): verifies Vincent's seven opening lines appear in order with readable
// beat durations, no overflow at 1280x720 and 3440x1440, pause toggles aria-pressed, and skip closes the dialog and sets openingSeen.
// Usage: python3 build.py && node tools/dev/island/test-opening.mjs [dist] ; SHOT_DIR=dir writes PNGs.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';

const root = process.argv[2] || 'dist';
const shotDir = process.env.SHOT_DIR || '';
const EXPECTED = [
  'THIS IS YANTIS.',
  'THIS IS YOUR HOME.',
  'THEY HAVE TAKEN IT FROM YOU.',
  'THEY HAVE TAKEN YOUR LAND.',
  'DESTROY THE INVADER.',
  'TAKE HIS WEAPONS.',
  'FREE YANTIS!',
];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0].split('#')[0]) || 'index.html');
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
}).listen(0);
const U = `http://localhost:${srv.address().port}`;
const b = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errs = [];
try {
  if (shotDir) fs.mkdirSync(shotDir, { recursive: true });

  // 1. Reduced motion at 1280x720: module timing check + all 7 lines in order + pause + skip
  const pg = await b.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  pg.on('pageerror', (e) => errs.push('1280-rm: ' + e.message));
  await pg.goto(`${U}/island.html#new`, { timeout: 90000 });
  await pg.waitForSelector('.campaign-opening[open] .opening-copy', { timeout: 60000 });
  const modCheck = await pg.evaluate(async () => {
    const m = await import('./island/map/campaign-opening.js');
    const durations = new Array(m.OPENING_LINES.length).fill(0);
    const order = [];
    for (let t = 0; t <= m.OPENING_DURATION; t += 0.1) {
      const idx = m.openingBeat(t);
      if (idx >= 0) {
        durations[idx] += 0.1;
        if (order.at(-1) !== idx) order.push(idx);
      }
    }
    return { lines: m.OPENING_LINES, dur: m.OPENING_DURATION, order, durations: durations.map((d) => +d.toFixed(1)) };
  });
  assert.deepEqual(modCheck.lines, EXPECTED, 'exact 7 approved lines');
  assert.deepEqual(modCheck.order, [0, 1, 2, 3, 4, 5, 6], 'beats appear strictly in order');
  for (let i = 0; i < modCheck.durations.length; i++) {
    assert.ok(modCheck.durations[i] >= 2.8, `beat ${i} duration too short: ${modCheck.durations[i]} s`);
  }
  const copy1280 = await pg.locator('.opening-copy').textContent();
  assert.equal(copy1280.trim(), EXPECTED.join('\n\n'), 'reduced-motion shows all 7 lines in order');
  const fit1280 = await pg.evaluate(() => {
    const d = document.querySelector('.campaign-opening');
    return { sw: d.scrollWidth, cw: d.clientWidth, sh: d.scrollHeight, ch: d.clientHeight };
  });
  assert.ok(fit1280.sw <= fit1280.cw + 1, 'no horizontal overflow at 1280x720: ' + JSON.stringify(fit1280));
  if (shotDir) await pg.screenshot({ path: path.join(shotDir, '2026-12-20_opening-1280-all.png') });

  // Pause toggles aria-pressed, Skip closes and sets openingSeen
  await pg.click('.opening-pause', { timeout: 15000 });
  assert.equal(await pg.getAttribute('.opening-pause', 'aria-pressed'), 'true');
  // Resume and pause again in one step: with reduced motion the text closes by itself after 12 s, which slow software rendering reaches
  const toggled = await pg.evaluate(() => { const p = document.querySelector('.opening-pause'); return [0, 1].map(() => { p.click(); return p.getAttribute('aria-pressed'); }); });
  assert.deepEqual(toggled, ['false', 'true']);
  await pg.click('.opening-skip', { timeout: 15000 });
  await pg.waitForFunction(() => !document.querySelector('.campaign-opening'), null, { timeout: 15000 });
  const saved = await pg.evaluate(() => JSON.parse(localStorage.getItem('loya-campaign-v1') || 'null'));
  assert.equal(saved && saved.world && saved.world.openingSeen, true, 'skip marks openingSeen = true');
  await pg.close();

  // 2. Normal motion at 1280x720: beat 0 appears and renders cleanly
  const pgNorm = await b.newPage({ viewport: { width: 1280, height: 720 } });
  pgNorm.on('pageerror', (e) => errs.push('1280-norm: ' + e.message));
  await pgNorm.goto(`${U}/island.html#new`, { timeout: 90000 });
  await pgNorm.waitForSelector('.campaign-opening[open] .opening-copy', { timeout: 60000 });
  await pgNorm.waitForFunction(() => (document.querySelector('.opening-copy')?.textContent || '').trim() === 'THIS IS YANTIS.', null, { timeout: 90000 });
  if (shotDir) await pgNorm.screenshot({ path: path.join(shotDir, '2026-12-20_opening-1280-beat0.png') });
  await pgNorm.close();

  // 3. Reduced motion at 3440x1440: verify layout and no horizontal overflow
  const pgWide = await b.newPage({ viewport: { width: 3440, height: 1440 }, reducedMotion: 'reduce' });
  pgWide.on('pageerror', (e) => errs.push('3440-rm: ' + e.message));
  await pgWide.goto(`${U}/island.html#new`, { timeout: 90000 });
  await pgWide.waitForSelector('.campaign-opening[open] .opening-copy', { timeout: 60000 });
  const fit3440 = await pgWide.evaluate(() => {
    const d = document.querySelector('.campaign-opening');
    return { sw: d.scrollWidth, cw: d.clientWidth, text: document.querySelector('.opening-copy').textContent.trim() };
  });
  assert.equal(fit3440.text, EXPECTED.join('\n\n'));
  assert.ok(fit3440.sw <= fit3440.cw + 1, 'no horizontal overflow at 3440x1440: ' + JSON.stringify(fit3440));
  if (shotDir) await pgWide.screenshot({ path: path.join(shotDir, '2026-12-20_opening-3440-all.png') });
  await pgWide.close();

  assert.deepEqual(errs, []);
  console.log('island opening: ok', JSON.stringify(modCheck.durations));
} finally { await b.close(); srv.close(); }
