// G11 shot script: captures the in-raid inventory (#efcInv) and loot panel (#efcLoot) at the five window sizes
// with DOM sizing metrics and a labelled contact sheet (needs Pillow).
// Usage: node tools/dev/efc/loya-inventory-shots.mjs out-dir [label]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { openGame, startSolo, simRun } from './harness.mjs';

const OUT = path.resolve(process.argv[2] || 'inventory-shots');
const LABEL = process.argv[3] || '';
const SIZES = [[1024, 640], [1280, 720], [1920, 1080], [2560, 1440], [3440, 1440]];
fs.mkdirSync(OUT, { recursive: true });

const { browser, page, errors } = await openGame({
  settings: { map: 'claudov', mode: 'raid', minutes: 60 },
  w: 1280,
  h: 720,
  reducedMotion: 'reduce',
});
page.setDefaultTimeout(90000);
const KEEP = 'PL.ent.health = 100; if (window.efcTestPin) PL.ent.pos.copy(window.efcTestPin);';
const shots = {};

try {
  await startSolo(page);
  await page.evaluate(() => { GPUX.halt = true; });
  await simRun(page, 2, KEEP);
  const crate = await page.evaluate(() => {
    const p = PL.ent.pos, list = (efcCall('world:list') || []).filter((c) => c.kind === 'crate' && c.grid);
    list.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    const c = list[0];
    PL.ent.pos.set(c.x + 0.8, c.y, c.z);
    window.efcTestPin = PL.ent.pos.clone();
    setInterval(() => { PL.ent.health = 100; PL.ent.pos.copy(window.efcTestPin); }, 20);
    const inv = efcCall('inv:new');
    inv.slots.primary = EFC.inv.slots.primary;
    inv.slots.sidearm = EFC.inv.slots.sidearm;
    inv.slots.pack = efcItemNorm({ id: 'pack_l', n: 1 });
    EFC.inv = inv;
    for (const id of ['med_bandage', 'w_ak47', 'part_red']) efcCall('inv:add', EFC.inv, efcItemNorm({ id, n: 1 }));
    inv.slots.primary = null;
    efcCall('world:put', c.id, efcItemNorm({ id: 'loot_keys', n: 1 }));
    efcEmit('inv:changed');
    return { id: c.id };
  });
  await simRun(page, 0.5, KEEP);

  for (const [panelName, openFn] of [['loot', (cid) => efcUirOpen('loot', cid)], ['inv', () => efcUirOpen('inv')]]) {
    await page.evaluate(openFn, crate.id);
    await simRun(page, 0.3, KEEP);
    const rootSel = panelName === 'loot' ? '#efcLoot' : '#efcInv';
    for (const [w, h] of SIZES) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(300);
      const metrics = await page.evaluate((sel) => {
        const root = document.querySelector(sel);
        const fs = (q) => { const el = root.querySelector(q); return el ? getComputedStyle(el).fontSize : null; };
        const rect = (q) => {
          const el = root.querySelector(q);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
        };
        const box = rect('.efc-op-box');
        const layout = rect('.efc-op-layout');
        const lootGrid = rect('#efcOpLootGrid .efc-op-grid');
        const grids = root.querySelector('.efc-op-grids');
        return {
          box,
          layout,
          lootGrid,
          gridsScroll: grids ? grids.scrollHeight - grids.clientHeight : null,
          h2: fs('.efc-bh h2'),
          itemLabel: fs('.efc-op-item > span:last-child'),
          slot: fs('.efc-op-slot'),
          quick: fs('.efc-op-quick button'),
          keys: fs('.efc-bh .efc-keys'),
          ground: fs('.efc-op-ground'),
        };
      }, rootSel);
      console.log(`${panelName} ${w}x${h}`, JSON.stringify(metrics));
      const f = path.join(OUT, `${panelName}-${w}x${h}.png`);
      await page.screenshot({ path: f, timeout: 120000 });
      (shots[panelName] ||= []).push(f);
    }
    await page.evaluate(() => efcUirClose());
  }
} finally {
  await browser.close();
}

if (errors.length) console.log('page errors:\n' + errors.join('\n'));

const py = `
import sys, json
from PIL import Image, ImageDraw, ImageFont
rows = json.loads(sys.argv[1]); out = sys.argv[2]; title = sys.argv[3]
H, G, L = 300, 12, 120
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
execFileSync('python3', ['-c', py, JSON.stringify(rows), sheet, `LoYa raid inventory ${LABEL}`.trim()], { stdio: 'inherit' });
console.log('sheet', sheet);
