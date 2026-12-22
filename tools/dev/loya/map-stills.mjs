// Small stills for the Quick raid district picker (src/efc/90e-efc-loya-picker.js): each map's menu picture (assets/maps/<id>.webp, rendered from
// the map by tools/dev/illustrations.js) reduced to assets/loya/maps/<id>.webp, 800 x 450 and under 60 KB. stills.json keeps the condensate of
// the picture each still was made from: build.py leaves out a still whose picture has changed since, and the picker then shows the full picture.
// Run after replacing a menu picture: node tools/dev/loya/map-stills.mjs [id ...]   (default: every still that is missing or out of date)
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { REPO, launchEfcBrowser } from '../efc/harness.mjs';

const W = 800, H = 450, MAX = 60 * 1024, RETIRED = ['stratus', 'convoy', 'forest', 'river', 'roadblock', 'outpost', 'village']; // retired and campaign maps are not in the picker: no still
const SRC = path.join(REPO, 'assets/maps'), OUT = path.join(REPO, 'assets/loya/maps'), LIST = path.join(OUT, 'stills.json');
mkdirSync(OUT, { recursive: true });
const made = existsSync(LIST) ? JSON.parse(readFileSync(LIST, 'utf8')) : {}, asked = process.argv.slice(2);
const ids = readdirSync(SRC).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)).filter((id) => !RETIRED.includes(id));
const browser = await launchEfcBrowser(['--mute-audio']);
try {
  const page = await browser.newPage();
  for (const id of ids) {
    const data = readFileSync(path.join(SRC, id + '.webp')), sum = createHash('sha1').update(data).digest('hex').slice(0, 8), out = path.join(OUT, id + '.webp');
    if (asked.length ? !asked.includes(id) : made[id] === sum && existsSync(out)) continue;
    const url = await page.evaluate(async ({ src, W, H, MAX }) => {
      const img = new Image(); img.src = src; await img.decode();
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, W, H);
      for (let q = 0.76; q > 0.3; q -= 0.04) { const u = c.toDataURL('image/webp', q); if (u.length * 0.75 < MAX) return u; }
      throw new Error('too heavy');
    }, { src: 'data:image/webp;base64,' + data.toString('base64'), W, H, MAX });
    const webp = Buffer.from(url.split(',')[1], 'base64');
    writeFileSync(out, webp); made[id] = sum;
    console.log(`${id}: ${Math.round(webp.length / 1024)} KB`);
  }
  writeFileSync(LIST, JSON.stringify(Object.fromEntries(Object.entries(made).sort()), null, 1) + '\n');
} finally { await browser.close(); }
