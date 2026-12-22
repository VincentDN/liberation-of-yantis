// Resolution sweep contact sheet: main menu, stash, operator screen, extract result and island page at the five window sizes.
// node tools/dev/efc/loya-layout-sheet.mjs out-dir [label]  -> out-dir/<screen>-<w>x<h>.png and out-dir/sheet[-label].png (needs Pillow).
// Serves dist/ itself on a free port (the island page is ES modules, so not file://). Headless and muted. Needs a built dist/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { REPO, launchEfcBrowser } from './harness.mjs';

const OUT = path.resolve(process.argv[2] || 'layout-shots');
const LABEL = process.argv[3] || '';
const SIZES = [[1024, 640], [1280, 720], [1920, 1080], [2560, 1440], [3440, 1440]];
const ONLY = (process.env.SCREENS || 'menu,stash,operator,result,island').split(',');
fs.mkdirSync(OUT, { recursive: true });

const DIST = path.join(REPO, 'dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  const p = path.join(DIST, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  const f = fs.existsSync(p) && fs.statSync(p).isDirectory() ? path.join(p, 'index.html') : p;
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const BASE = `http://127.0.0.1:${server.address().port}/`;
process.env.EFC_TEST_URL = BASE;
const { openGame } = await import('./harness.mjs?url=' + encodeURIComponent(BASE));

const OP = { id: 'op-1', region: 'north-coast', op: 'raid-depot', map: 'simoun', night: true, seed: 7,
  rebel: { id: 'r2', name: 'Mira Vos', level: 3, perks: { slowmo: 1 }, cosmetics: { bandana: 1, shirt: 1, pants: 1, hat: 1 } } };
const CAMPAIGN = { version: 1, id: 'c1', world: { clock: { day: 10, hour: 10, speed: 0 } }, band: { fighters: { mila: { class: 'marksman', xp: 0, wounded: false, career: 90 } } } };
const browser = await launchEfcBrowser(['--mute-audio']);
const errors = [];
const settle = (page, ms = 700) => page.waitForTimeout(ms);

const SCREENS = {
  async menu(page) { await page.evaluate(() => uiOpen('main')); await page.locator('#menuBg.intro-ready').waitFor({ timeout: 90000 }).catch(() => {}); },
  async stash(page) { await page.evaluate(() => uiOpen('hideout')); },
  async operator(page) {
    await page.evaluate((op) => efcEmit('loya:op', op), OP);
    await page.waitForFunction(() => UI.screen === 'loyaop' && EFC_LOYA_OP.drawn, null, { timeout: 90000 });
  },
  async result(page) {
    await page.evaluate(() => {
      EFC.loya.test = true; EFC_LOYA_RAID.test = true;
      const op = { id: 'op-lvl', op: 'depot', map: 'claudov', seed: 7, rebel: { id: 'mila', name: 'Mila', level: 1, perks: {} } };
      EFC.loya.op = op; efcCall('loya:start', { op, rebel: op.rebel });
      PL.shots = 20; PL.hits = 9; PL.hsKills = 2;
      efcEmit('raid:over', { result: 'extracted', kills: 3, time: 600, extract: 'North gate', value: 4000, items: [{ id: 'pack_s' }, { id: 'ammo_545' }] });
    });
  },
};

const shots = {};
try {
  for (const name of ONLY.filter((n) => n !== 'island')) {
    const { page } = await openGame({ browser, w: 1280, h: 720, noMap: name !== 'result',
      init: `localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(CAMPAIGN))}); localStorage.removeItem('loya-result'); localStorage.removeItem('loya-rebel-look');` });
    page.on('pageerror', (e) => errors.push(name + ': ' + e.message));
    page.setDefaultTimeout(90000);
    await SCREENS[name](page);
    for (const [w, h] of SIZES) {
      await page.setViewportSize({ width: w, height: h });
      if (name === 'operator') await page.evaluate(() => { EFC_LOYA_OP.drawn = ''; efcLoyaOpDraw(); });
      await settle(page, name === 'menu' ? 1500 : 900);
      const f = path.join(OUT, `${name}-${w}x${h}.png`);
      await page.screenshot({ path: f });
      (shots[name] ||= []).push(f);
      console.log('shot', path.basename(f));
    }
    await page.close();
  }
  if (ONLY.includes('island')) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => errors.push('island: ' + e.message));
    await page.addInitScript(`localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(CAMPAIGN))});`);
    await page.goto(BASE + 'island.html');
    await page.waitForTimeout(12000);
    for (const [w, h] of SIZES) {
      await page.setViewportSize({ width: w, height: h });
      await settle(page, 1500);
      const f = path.join(OUT, `island-${w}x${h}.png`);
      await page.screenshot({ path: f });
      (shots.island ||= []).push(f);
      console.log('shot', path.basename(f));
    }
  }
} finally { await browser.close(); server.close(); }
if (errors.length) console.log('page errors:\n' + errors.join('\n'));

// contact sheet: one row per screen, one column per size, each shot scaled to 300 px high, labelled
const py = `
import sys, json
from PIL import Image, ImageDraw, ImageFont
rows = json.loads(sys.argv[1]); out = sys.argv[2]; title = sys.argv[3]
H, G, L = 300, 12, 150
cols = [[Image.open(f) for f in fs] for _, fs in rows]
widths = [max(int(im.width * H / im.height) for im in col) for col in zip(*cols)]
W = L + sum(widths) + G * (len(widths) + 1); T = 40
sheet = Image.new('RGB', (W, T + len(rows) * (H + G + 22) + G), (20, 22, 18))
d = ImageDraw.Draw(sheet)
try: font = ImageFont.truetype('DejaVuSans-Bold.ttf', 18)
except Exception: font = ImageFont.load_default()
d.text((G, 10), title, fill=(230, 230, 220), font=font)
y = T
for (name, fs), col in zip(rows, cols):
    d.text((G, y + H // 2), name, fill=(230, 230, 220), font=font)
    x = L
    for f, im, cw in zip(fs, col, widths):
        t = im.resize((int(im.width * H / im.height), H))
        sheet.paste(t, (x, y + 22)); d.text((x, y), f.rsplit('-', 1)[1][:-4], fill=(170, 170, 160), font=font)
        x += cw + G
    y += H + G + 22
sheet.save(out)
`;
const rows = Object.entries(shots);
const sheet = path.join(OUT, LABEL ? `sheet-${LABEL}.png` : 'sheet.png');
execFileSync('python3', ['-c', py, JSON.stringify(rows), sheet, `LoYa resolution sweep ${LABEL}`.trim()], { stdio: 'inherit' });
console.log('sheet', sheet);
