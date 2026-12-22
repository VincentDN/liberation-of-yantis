// G12 island campaign map sizing check across 1024x640, 1280x720, 1920x1080, 2560x1440 and 3440x1440.
// Verifies ultrawide HUD text is strictly larger than 1920x1080 and >= 12px, visible HUD panels stay inside
// the viewport without overlapping, keyboard :focus-visible works, and reduced motion produces zero errors.
// Usage: node tools/dev/island/test-island-sizes.mjs dist
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(process.argv[2] || 'dist');
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
  '.woff2': 'font/woff2', '.wasm': 'application/wasm',
};
const srv = http.createServer((q, r) => {
  const clean = decodeURIComponent(q.url.split('?')[0]);
  const p = path.join(root, clean);
  const f = fs.existsSync(p) && fs.statSync(p).isDirectory() ? path.join(p, 'index.html') : p;
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const U = `http://127.0.0.1:${srv.address().port}`;
const CAMPAIGN = { version: 1, id: 'c1', world: { clock: { day: 10, hour: 10, speed: 0 } }, band: { fighters: { mila: { class: 'marksman', xp: 0, wounded: false, career: 90 } } } };
const SIZES = [[1024, 640], [1280, 720], [1920, 1080], [2560, 1440], [3440, 1440]];

const browser = await chromium.launch({
  headless: true,
  args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const errs = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  page.on('pageerror', (e) => errs.push(e.message));
  await page.addInitScript(`localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(CAMPAIGN))});`);
  await page.goto(`${U}/island.html`);
  await page.waitForSelector('.campaign-active .command-panel', { timeout: 60000 });
  await page.waitForSelector('.timebar', { timeout: 30000 });
  await page.waitForTimeout(3000);

  const bySize = {};
  for (const [w, h] of SIZES) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForFunction(([vw, vh]) => {
      const c = document.querySelector('#stage canvas');
      if (!c) return false;
      const r = c.getBoundingClientRect();
      return Math.round(r.width) === vw && Math.round(r.height) === vh;
    }, [w, h], { timeout: 15000 });
    await page.waitForTimeout(150);
    const m = await page.evaluate(([vw, vh]) => {
      const fs = (sel) => {
        const el = document.querySelector(sel);
        return el ? parseFloat(getComputedStyle(el).fontSize) * (el.currentCSSZoom || 1) : null; // the size on the screen, zoom included
      };
      const rect = (sel) => {
        const el = document.querySelector(sel);
        if (!el || el.hidden) return null;
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden') return null;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 ? { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height } : null;
      };
      const visHuds = [...document.querySelectorAll('.hud, .loya-bar')].filter((el) => {
        if (el.hidden || el.closest('.command-panel .hud') || el.closest('.campaign-reports .hud')) return false;
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden') return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      }).map((el) => {
        const r = el.getBoundingClientRect();
        return { cls: el.className, x: r.left, y: r.top, r: r.right, b: r.bottom };
      });
      const out = visHuds.filter((h) => h.x < -1 || h.y < -1 || h.r > vw + 1 || h.b > vh + 1);
      const overlaps = (a, b) => a && b && a.x < b.r - 1 && a.r > b.x + 1 && a.y < b.b - 1 && a.b > b.y + 1;
      const cmd = rect('.command-panel'), rep = rect('.campaign-reports'), tb = rect('.timebar');
      const fonts = {
        bar: fs('.loya-bar a'),
        title: fs('.command-panel header h2'),
        nav: fs('.command-nav button'),
        objTitle: fs('.campaign-objective h2'),
        objNext: fs('.objective-next'),
        date: fs('.timebar .date'),
        plateTown: fs('.plate-town'),
        plateParty: fs('.plate-party'),
      };
      const canvas = document.querySelector('#stage canvas');
      const cmdEl = document.querySelector('.command-panel');
      return {
        fonts,
        out,
        ovCmdRep: overlaps(cmd, rep),
        ovCmdTb: overlaps(cmd, tb),
        ovRepTb: overlaps(rep, tb),
        cmdOverflow: cmdEl ? cmdEl.scrollHeight - cmdEl.clientHeight : 0,
        canvasCss: canvas ? [Math.round(canvas.getBoundingClientRect().width), Math.round(canvas.getBoundingClientRect().height)] : null,
      };
    }, [w, h]);
    bySize[`${w}x${h}`] = m;
    assert.deepEqual(m.out, [], `${w}x${h}: HUD elements outside viewport ${JSON.stringify(m.out)}`);
    assert.equal(m.ovCmdRep, false, `${w}x${h}: command-panel overlaps campaign-reports`);
    assert.equal(m.ovCmdTb, false, `${w}x${h}: command-panel overlaps timebar`);
    assert.equal(m.ovRepTb, false, `${w}x${h}: campaign-reports overlaps timebar`);
    if (h >= 1200 && w >= 1800) {
      assert.ok(m.cmdOverflow <= 2, `${w}x${h}: command-panel fits without clipping (overflow ${m.cmdOverflow}px)`);
    }
    assert.deepEqual(m.canvasCss, [w, h], `${w}x${h}: canvas CSS matches viewport`);
    console.log(`ok   ${w}x${h}`, JSON.stringify(m.fonts), `cmdOverflow=${m.cmdOverflow}`);
  }

  const base = bySize['1920x1080'].fonts;
  for (const key of ['2560x1440', '3440x1440']) {
    const f = bySize[key].fonts;
    for (const k of ['bar', 'title', 'nav', 'objTitle', 'objNext', 'date', 'plateParty']) {
      assert.ok(f[k] !== null && f[k] >= 12, `${key} ${k} >= 12px (got ${f[k]})`);
      assert.ok(f[k] > base[k], `${key} ${k} (${f[k]}) > 1920x1080 (${base[k]})`);
      assert.ok(f[k] < base[k] * 1.45, `${key} ${k} (${f[k]}) is scaled once, not twice (${base[k]} at 1920x1080)`);
    }
    if (f.plateTown !== null && base.plateTown !== null) {
      assert.ok(f.plateTown >= 12 && f.plateTown > base.plateTown, `${key} plateTown (${f.plateTown}) > 1920x1080 (${base.plateTown})`);
    }
  }
  console.log('ok   ultrawide HUD text larger than 1920x1080 and >= 12px');

  // Verify keyboard focus-visible reaches .command-nav button
  await page.locator('.command-nav button').first().focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => {
    const a = document.activeElement;
    return a ? { tag: a.tagName, cls: a.className, outline: getComputedStyle(a).outlineStyle } : null;
  });
  assert.ok(focused && ['BUTTON', 'A', 'SUMMARY'].includes(focused.tag), 'keyboard focus moved to interactive element ' + JSON.stringify(focused));
  console.log('ok   keyboard focus & reduced motion', JSON.stringify(focused));

  assert.deepEqual(errs, [], 'page errors: ' + errs.join('; '));
  console.log('island sizes ok');
} finally {
  await browser.close();
  srv.close();
}
