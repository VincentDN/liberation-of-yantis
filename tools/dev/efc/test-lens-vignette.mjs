// Lens vignette and turn blur: slightly darker corners, clear edges and no round mask (also for a save that had it on), a blur only
// while turning, settings off. LENS_SHEET=1 writes outbound/wip-images/<UTC>-lens-vignette.png.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, REPO } from './harness.mjs';

const W = 640, H = 360;
const { browser, page, errors } = await openGame({ w: W, h: H, settings: { quality: 'medium', efcLensMask: true, efcLensMaskDefault2: true } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  const pure = await page.evaluate(() => ({ still: efcLensBlurVec(0, 0), slow: efcLensBlurVec(3, 0), fast: efcLensBlurVec(10, 0).map((v) => +v.toFixed(4)) }));
  assert.deepEqual(pure.still, [0, 0]); assert.deepEqual(pure.slow, [0, 0]); assert.deepEqual(pure.fast, [-0.0025, 0]);
  await startSolo(page);
  const shot = (o) => page.evaluate((o) => {
    for (const e of entities) if (!e.isPlayer) e.off = true;
    Settings.efcLensBlur = o.blur; EFC_LENS.vigStrength = o.vig; EFC_LENS.grain = EFC_BODYCAM.lens.grain = 0;
    if (!o.hold) for (let k = 0; k < 6; k++) matchTick(1 / 30, false); // hold: the same moment as the shot before
    EFC_LENS.prev = { now: performance.now() / 1000 - 1 / 30, yaw: PL.yaw - (o.turn || 0) / 30, pitch: PL.pitch };
    efcLensSync();
    renderer.info.reset(); renderer.info.render.frame++; renderFrame(0);
    const c = renderer.domElement, g = document.createElement('canvas'); g.width = c.width; g.height = c.height;
    const x = g.getContext('2d'); x.drawImage(c, 0, 0);
    const W = c.width, H = c.height, at = (px, py) => { const v = Array.from(x.getImageData(px, py, 8, 8).data).filter((_, i) => i % 4 !== 3); return v.reduce((a, b) => a + b, 0) / v.length; };
    const corners = [[4, 4], [W - 12, 4], [4, H - 12], [W - 12, H - 12]].map((p) => at(...p)), edges = [[0, H / 2 - 4], [W - 8, H / 2 - 4], [W / 2 - 4, 0], [W / 2 - 4, H - 8]].map((p) => at(...p));
    return { url: c.toDataURL('image/png'), corners, edges, blur: EFC_LENS.blur.slice() };
  }, o);
  const vig = await page.evaluate(() => EFC_LENS.vigStrength);
  const plain = await shot({ vig: 0, blur: true }), on = await shot({ vig, blur: true, hold: true });
  const turn = await shot({ vig, blur: true, turn: 8 }), turnOff = await shot({ vig, blur: false, turn: 8 });
  const share = (k) => on[k].map((v, i) => +(v / plain[k][i]).toFixed(2));
  for (const v of share('corners')) assert.ok(v > 0.5 && v < 0.85, 'corners a little darker, never black: ' + share('corners'));
  for (const v of share('edges')) assert.ok(v > 0.94 && v < 1.06, 'the middle of every edge stays clear, no circle: ' + share('edges'));
  assert.deepEqual(plain.blur, [0, 0]); assert.ok(Math.abs(turn.blur[0]) > 0.002, 'turning blurs: ' + turn.blur);
  assert.deepEqual(turnOff.blur, [0, 0], 'blur setting off');
  await page.evaluate(() => { Settings.efcLensBlur = true; });
  if (process.env.LENS_SHEET) {
    const png = await page.evaluate(async ([tiles, W, H]) => {
      const L = 26, cv = document.createElement('canvas'); cv.width = W * 2; cv.height = (H + L) * 2;
      const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
      for (const [i, [label, url]] of tiles.entries()) {
        const im = new Image(); im.src = url; await im.decode();
        const x = (i % 2) * W, y = Math.floor(i / 2) * (H + L);
        g.drawImage(im, x, y + L, W, H); g.fillStyle = '#e5e9e8'; g.font = '15px system-ui, sans-serif'; g.fillText((i + 1) + '. ' + label, x + 8, y + 18);
      }
      return cv.toDataURL('image/png');
    }, [[['Lens, no vignette', plain.url], ['Lens with the corner vignette', on.url], ['Turning at 8 rad/s: motion blur', turn.url], ['Blur off, turning', turnOff.url]], W, H]);
    const stamp = new Date().toISOString().replace('T', '_').replace(/:/g, '').slice(0, 17);
    const out = path.join(REPO, 'outbound/wip-images', `${stamp}-lens-vignette.png`);
    fs.writeFileSync(out, Buffer.from(png.split(',')[1], 'base64'));
    console.log('sheet', out);
  }
  assert.deepEqual(errors, []);
  console.log('lens vignette and blur ok', JSON.stringify({ corners: share('corners'), edges: share('edges'), blur: turn.blur }));
} finally { await browser.close(); }
