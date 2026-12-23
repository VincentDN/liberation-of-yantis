// What the size sweeps share: the five window sizes, the layout audit that runs in the page, the contact sheet (needs Pillow) and a small
// server for dist/ (the island page is ES modules, so it cannot be opened as a file). Used by loya-screens-sheet.mjs and ../island/island-screens.mjs.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export const SIZES = [[1024, 640], [1280, 720], [1920, 1080], [2560, 1440], [3440, 1440]];

/* ---------- Layout audit, in the page ---------- */
export const audit = () => {
  const vw = innerWidth, vh = innerHeight, out = { outside: [], cut: [], over: [], small: [] }, T = [];
  const clip = (el, r) => { // the part of r that its scrolling and clipping parents let through
    let q = { l: r.left, t: r.top, r: r.right, b: r.bottom };
    for (let p = el; p && p !== document.body; p = p.parentElement) {
      const st = getComputedStyle(p); if (st.overflowX === 'visible' && st.overflowY === 'visible') continue;
      const c = p.getBoundingClientRect(); q = { l: Math.max(q.l, c.left), t: Math.max(q.t, c.top), r: Math.min(q.r, c.right), b: Math.min(q.b, c.bottom) };
    }
    return q;
  };
  const scrolls = (el) => { for (let p = el; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) return true; return false; };
  const modal = [...document.querySelectorAll('[aria-modal="true"]:not([hidden])')].filter((e) => e.checkVisibility()).pop(); // what lies behind an open dialog is not looked at
  const walk = document.createTreeWalker(modal || document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const txt = n.textContent.trim(), el = n.parentElement; if (!txt || !el || el.closest('#efcCompass, .efc-osd, #labels, .sr-only, .efc-lo-tip, .efc-op-item, .efc-op-slot') || /^(SCRIPT|STYLE|NOSCRIPT|TITLE)$/.test(el.tagName)) continue;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    if (el.closest('.mbtn span')?.getBoundingClientRect().width <= 2) continue; // the menu lines' tooltip, for screen readers only until hovered
    const q = clip(el, r), w = q.r - q.l, h = q.b - q.t, name = txt.replace(/\s+/g, ' ').slice(0, 46);
    if (w < 1 || h < 1) { if (!scrolls(el)) out.cut.push(name + ' (hidden)'); continue; }
    const cx = (q.l + q.r) / 2, cy = (q.t + q.b) / 2, top = document.elementsFromPoint(cx, cy); // under another screen: not seen
    const cover = top.findIndex((e) => { const b = getComputedStyle(e).backgroundColor, m = /rgba?\((.*)\)/.exec(b), a = m ? +(m[1].split(',')[3] ?? 1) : 0; return a > 0.75 && !e.contains(el); });
    if (cover >= 0 && getComputedStyle(el).pointerEvents !== 'none' && (top.indexOf(el) < 0 || cover < top.indexOf(el))) continue;
    if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) { if (!scrolls(el)) out.outside.push(`${name} [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}]`); }
    else if ((r.width - w > 2 || r.height - h > 4) && !scrolls(el)) out.cut.push(`${name} (${Math.round(r.width - w)} x ${Math.round(r.height - h)} px)`);
    const px = parseFloat(getComputedStyle(el).fontSize) * (el.currentCSSZoom || 1);
    if (vh >= 1200 && px < 12) out.small.push(`${name} ${px.toFixed(1)} px`);
    T.push({ el, name, L: [...rg.getClientRects()].map((o) => clip(el, o)) }); // line by line: a text that wraps is not one box
  }
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
    const a = T[i], b = T[j]; if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const line = a.el.closest('label, p, li'); if (line && line.contains(b.el)) continue; // two pieces of one running text, wrapped
    for (const p of a.L) for (const q of b.L) {
      const w = Math.min(p.r, q.r) - Math.max(p.l, q.l), h = Math.min(p.b, q.b) - Math.max(p.t, q.t);
      if (w > 3 && h > 5) out.over.push(`${a.name} / ${b.name} (${Math.round(w)} x ${Math.round(h)})`);
    }
  }
  for (const k in out) out[k] = [...new Set(out[k])].slice(0, 12);
  return out;
};

/* One contact sheet: a row per screen, a column per size, each shot 360 px high. rows: { name: [png per size] } */
const py = `
import sys, json
from PIL import Image, ImageDraw, ImageFont
rows = json.loads(sys.argv[1]); out = sys.argv[2]; title = sys.argv[3]
H, G, L = 360, 12, 190
cols = [int(w * H / h) for w, h in json.loads(sys.argv[4])]
sheet = Image.new('RGB', (L + sum(cols) + G * (len(cols) + 1), 40 + len(rows) * (H + G + 22) + G), (20, 22, 18))
d = ImageDraw.Draw(sheet)
try: font = ImageFont.truetype('DejaVuSans-Bold.ttf', 17)
except Exception: font = ImageFont.load_default()
d.text((G, 10), title, fill=(230, 230, 220), font=font)
y = 40
for name, fs in rows:
    d.text((G, y + H // 2), name, fill=(230, 230, 220), font=font)
    x = L
    for f, cw in zip(fs, cols):
        im = Image.open(f).convert('RGB')
        sheet.paste(im.resize((cw, H), Image.LANCZOS), (x, y + 22)); d.text((x, y), f.rsplit('-', 1)[1][:-4], fill=(170, 170, 160), font=font)
        x += cw + G
    y += H + G + 22
sheet.save(out)
`;
export function contactSheet(rows, out, title) {
  execFileSync('python3', ['-c', py, JSON.stringify(Object.entries(rows)), out, title, JSON.stringify(SIZES)], { stdio: 'inherit' });
  console.log('sheet', out);
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
/* Serves root on a free port: { url, close } */
export async function serve(root) {
  const srv = http.createServer((q, r) => {
    const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(path.resolve(root)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${srv.address().port}`, close: () => srv.close() };
}
