// G36 shot script: captures every Settings tab at the five window sizes with developer mode OFF and ON
// into one labelled contact sheet (needs Pillow) and prints a DOM layout audit.
// Usage: node tools/dev/efc/loya-settings-shots.mjs out-dir sheet-name.png
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { openGame } from './harness.mjs';

const OUT = path.resolve(process.argv[2] || 'settings-shots');
const SHEET = process.argv[3] || '2026-12-21_settings-before.png';
const SIZES = [[1024, 640], [1280, 720], [1920, 1080], [2560, 1440], [3440, 1440]];
fs.mkdirSync(OUT, { recursive: true });

const { browser, page, errors } = await openGame({ noMap: true, w: 1280, h: 720, reducedMotion: 'reduce' });
page.setDefaultTimeout(90000);
const shots = {};
const issues = [];

try {
  await page.evaluate(() => { efcDevMode(false); uiOpen('options'); });
  await page.waitForSelector('#optMenu .tabs button');

  for (const dev of [false, true]) {
    await page.evaluate((on) => { efcDevMode(on); }, dev);
    const tabs = await page.evaluate(() => [...document.querySelectorAll('#optMenu .tabs button')].map((b, i) => [i, b.textContent.trim()]));
    for (const [ti, tname] of tabs) {
      const slug = tname.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const rowKey = `${dev ? 'dev-on' : 'dev-off'} / ${tname}`;
      shots[rowKey] = [];
      for (const [w, h] of SIZES) {
        await page.setViewportSize({ width: w, height: h });
        await page.evaluate((i) => {
          const btn = document.querySelectorAll('#optMenu .tabs button')[i];
          if (btn) btn.click();
          const box = document.querySelector('#optMenu .orows');
          if (box) box.scrollTop = 0;
        }, ti);
        await page.waitForTimeout(180);

        const audit = await page.evaluate(([vw, vh, devOn]) => {
          const box = document.querySelector('#optMenu .orows');
          if (!box) return { missing: true };
          const br = box.getBoundingClientRect();
          const hOverflow = box.scrollWidth - box.clientWidth;
          const visRows = [...box.querySelectorAll(':scope > *')].filter((el) => {
            const st = getComputedStyle(el);
            return st.display !== 'none' && st.visibility !== 'hidden' && el.getBoundingClientRect().height > 0;
          });
          const rects = visRows.map((el) => ({
            text: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 48),
            cls: el.className,
            r: el.getBoundingClientRect(),
          }));
          const overlaps = [];
          for (let i = 0; i < rects.length - 1; i++) {
            const a = rects[i].r, b = rects[i + 1].r;
            if (a.bottom > b.top + 2 && a.right > b.left + 2 && a.left < b.right - 2) {
              overlaps.push([rects[i].text, rects[i + 1].text, Math.round(a.bottom - b.top)]);
            }
          }
          const xCut = rects.filter((x) => x.r.right > br.right + 2 || x.r.left < br.left - 2 || x.r.right > vw + 1)
            .map((x) => ({ text: x.text, right: Math.round(x.r.right), boxRight: Math.round(br.right) }));
          const badSliders = [];
          for (const inp of box.querySelectorAll('input[type=range]')) {
            const row = inp.closest('.orow');
            if (!row || getComputedStyle(row).display === 'none') continue;
            const out = row.querySelector('output');
            const outRect = out && out.getBoundingClientRect();
            const rr = row.getBoundingClientRect();
            if (!out || !out.textContent.trim()) badSliders.push({ id: inp.id || inp.name, why: 'missing output' });
            else if (outRect.right > rr.right + 2 || outRect.height > 44) {
              badSliders.push({ id: inp.id || inp.name, why: 'clipped/tall output', txt: out.textContent.trim(), h: Math.round(outRect.height) });
            }
          }
          const smallText = [];
          if (vh >= 1200) {
            const seen = new Set();
            for (const el of box.querySelectorAll('*')) {
              const st = getComputedStyle(el);
              if (st.display === 'none' || st.visibility === 'hidden') continue;
              const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
              if (!ownText) continue;
              const fs = parseFloat(st.fontSize);
              if (fs < 12) {
                const k = `${Math.round(fs * 10) / 10}px:${el.textContent.trim().slice(0, 32)}`;
                if (!seen.has(k)) { seen.add(k); smallText.push(k); }
              }
            }
          }
          const bloodRows = [...box.querySelectorAll('.orow, h3, h4, .oh')].filter((el) => /Burst spray|Blood tuning/i.test(el.textContent));
          const bloodVis = bloodRows.filter((el) => getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 0).length;
          // Scroll to bottom and check last visible row reachability
          box.scrollTop = box.scrollHeight;
          const last = visRows[visRows.length - 1];
          const lastBottom = last ? last.getBoundingClientRect().bottom : 0;
          const scrollReachOk = !last || (lastBottom <= br.bottom + 2 && lastBottom <= vh + 1);
          const scrollGap = last ? Math.round(lastBottom - br.bottom) : 0;
          box.scrollTop = 0;
          // Min font inside .orow labels/hints/outputs
          const fsSample = {
            orow: visRows.find((e) => e.classList.contains('orow')) ? getComputedStyle(visRows.find((e) => e.classList.contains('orow'))).fontSize : null,
            oh: box.querySelector('.oh') ? getComputedStyle(box.querySelector('.oh')).fontSize : null,
            out: box.querySelector('output') ? getComputedStyle(box.querySelector('output')).fontSize : null,
          };
          return {
            devOn,
            rows: visRows.length,
            hOverflow,
            overlaps,
            xCut,
            badSliders,
            smallText,
            bloodVis,
            scrollReachOk,
            scrollGap,
            fsSample,
            scrollable: box.scrollHeight > box.clientHeight + 1,
          };
        }, [w, h, dev]);

        const flag = audit.missing || audit.hOverflow > 2 || audit.overlaps?.length || audit.xCut?.length || audit.badSliders?.length || audit.smallText?.length || !audit.scrollReachOk;
        console.log(`${flag ? 'WARN' : 'ok  '} [${dev ? 'dev1' : 'dev0'}] ${tname} ${w}x${h}`, JSON.stringify(audit));
        if (flag) issues.push({ dev, tab: tname, size: `${w}x${h}`, audit });

        const f = path.join(OUT, `${dev ? 'dev1' : 'dev0'}-${slug}-${w}x${h}.png`);
        await page.screenshot({ path: f, timeout: 120000 });
        shots[rowKey].push(f);
      }
    }
  }
} finally {
  await browser.close();
}

if (errors.length) console.log('page errors:\n' + errors.join('\n'));
console.log(`audit summary: ${issues.length} size/tab warnings`);

const py = `
import sys, json
from PIL import Image, ImageDraw, ImageFont
rows = json.loads(sys.argv[1]); out = sys.argv[2]; title = sys.argv[3]
H, G, L = 190, 8, 220
cols = [[Image.open(f) for f in fs] for _, fs in rows]
widths = [max(int(im.width * H / im.height) for im in col) for col in zip(*cols)]
W = L + sum(widths) + G * (len(widths) + 1); T = 40
sheet = Image.new('RGB', (W, T + len(rows) * (H + G + 20) + G), (20, 22, 18))
d = ImageDraw.Draw(sheet)
try: font = ImageFont.truetype('DejaVuSans-Bold.ttf', 15)
except Exception: font = ImageFont.load_default()
d.text((G, 10), title, fill=(230, 230, 220), font=font)
y = T
for (name, fs), col in zip(rows, cols):
    d.text((G, y + H // 2 - 8), name, fill=(230, 230, 220), font=font)
    x = L
    for f, im, cw in zip(fs, col, widths):
        t = im.resize((int(im.width * H / im.height), H))
        sheet.paste(t, (x, y + 20)); d.text((x, y), f.rsplit('-', 1)[1][:-4], fill=(170, 170, 160), font=font)
        x += cw + G
    y += H + G + 20
sheet.save(out)
`;
const sheetPath = path.join(OUT, SHEET);
execFileSync('python3', ['-c', py, JSON.stringify(Object.entries(shots)), sheetPath, `LoYa Settings sweep (${SHEET})`], { stdio: 'inherit' });
console.log('sheet', sheetPath);
