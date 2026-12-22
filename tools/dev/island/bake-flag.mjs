// Draws the island map's Yantis flag from the owner's seahorse arms (assets/brand/yantis-resistance-seahorse-coa.svg, white) on the
// same deep green as the menu flag (tools/dev/efc/brand-yantis-flag.mjs): the cloth for the map's flags and the arms alone for the
// name plates. Flat colours on purpose: it is read at a few dozen pixels.
// Usage, from the repo root: node tools/dev/island/bake-flag.mjs   (needs Playwright with Chromium)
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
const GREEN = '#0e4f47', OUT = 'island/assets/textures/';
const src = 'data:image/svg+xml;base64,' + fs.readFileSync('assets/brand/yantis-resistance-seahorse-coa.svg').toString('base64');
const b = await chromium.launch(), pg = await b.newPage();
for (const [name, w, h, green, fill] of [['yantis-flag.png', 416, 256, GREEN, 0.86], ['yantis-seahorse.png', 64, 80, null, 1]]) {
  const data = await pg.evaluate(async ({src, w, h, green, fill}) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    if (green) { g.fillStyle = green; g.fillRect(0, 0, w, h); }
    const k = Math.min(w / img.naturalWidth, h / img.naturalHeight) * fill, iw = img.naturalWidth * k, ih = img.naturalHeight * k;
    g.imageSmoothingQuality = 'high'; g.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
    return c.toDataURL('image/png').split(',')[1];
  }, {src, w, h, green, fill});
  fs.writeFileSync(OUT + name, Buffer.from(data, 'base64'));
  console.log(OUT + name, fs.statSync(OUT + name).size, 'bytes');
}
await b.close();
