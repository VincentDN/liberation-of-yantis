// Resolution sweep (card G13): every LoYa screen at the five window sizes AGENTS.md lists, as contact sheets plus a layout audit
// (text outside the window, text cut off by its box, lines printed over each other, text under 12 px at 1440 high).
// node tools/dev/efc/loya-screens-sheet.mjs out-dir [label]   -> out-dir/<screen>-<w>x<h>.png, out-dir/sheet[-label]-<group>.png, out-dir/audit.json
// The groups do not depend on each other: run them as separate processes at the same time. GROUPS=menu,slice,result,raid,range (default all) and SCREENS=name,name pick a part. Needs a built dist/ and Pillow. Headless and
// muted. The menu, stash and island in the campaign's own look are in loya-layout-sheet.mjs, every Settings tab in loya-settings-shots.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { launchEfcBrowser, openGame, startSolo } from './harness.mjs';

const OUT = path.resolve(process.argv[2] || 'screens-shots'), LABEL = process.argv[3] || '';
const SIZES = [[1024, 640], [1280, 720], [1920, 1080], [2560, 1440], [3440, 1440]];
const GROUPS = (process.env.GROUPS || 'menu,slice,result,raid,range').split(','), ONLY = process.env.SCREENS ? process.env.SCREENS.split(',') : null;
fs.mkdirSync(OUT, { recursive: true });
const CAMPAIGN = { version: 1, id: 'c1', world: { clock: { day: 10 } }, band: { fighters: { mila: { class: 'marksman', xp: 0, wounded: false, career: 90, homeName: 'Vrisi', joined: 1 } } } };
const SEED = `if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(CAMPAIGN))}); localStorage.removeItem('loya-result'); }`;

/* ---------- The screens: [group, name, set-up in the page] ---------- */
const mapLoad = (id) => { // the map loading screen as menuLoading fills it (09e-menus.js), held open
  if (id === 'range') efcRangeRegister();
  const m = mapById(id), ml = $('matchload');
  $('mlName').textContent = m.name; $('mlDesc').textContent = m.desc || ''; efcCall('load:screen', m); ml.classList.remove('hidden');
};
const SCREENS = {
  menu: {
    'title': (p) => p.evaluate(() => uiOpen('main')),
    'quick-raid': (p) => p.evaluate(() => uiOpen('raid', ['main'])),
    'quick-raid-maps': (p) => p.evaluate(() => { uiOpen('raid', ['main']); lmPush(EFC_UI.raidL, 'map'); }),
    'settings-bodycam': (p) => p.evaluate(() => {
      $('scr-raid').classList.add('hidden'); uiOpen('options');
      for (const b of document.querySelectorAll('#optMenu .tabs button')) if (/video|graphics|display/i.test(b.textContent)) b.click();
      const h = [...document.querySelectorAll('#optMenu .orows > *')].find((e) => e.textContent.trim() === 'Bodycam'); if (h) h.scrollIntoView({ block: 'start' });
    }),
    'credits': (p) => p.evaluate(() => $('efcCreditsBtn').click()),
    'changelog': async (p) => { await p.evaluate(() => uiOpen('main')); await p.evaluate(() => efcLoyaChangelogOpen()); },
    'loading-start': async (p) => { await p.evaluate(() => { $('efcLoyaCl')?.close(); const l = $('loading'); l.classList.remove('hidden', 'done', 'out'); l.style.cssText = 'display:grid;opacity:1;visibility:visible'; }); },
    'loading-range': async (p) => { await p.evaluate(() => { $('loading').style.cssText = ''; $('loading').classList.add('hidden'); }); await p.evaluate(mapLoad, 'range'); },
    'loading-raid': (p) => p.evaluate(mapLoad, 'floreal'),
  },
  slice: {
    'slice-title': (p) => p.evaluate(() => uiOpen('main')),
    'slice-quick-raid': (p) => p.evaluate(() => uiOpen('raid', ['main'])),
    'slice-maps': (p) => p.evaluate(() => { uiOpen('raid', ['main']); lmPush(EFC_UI.raidL, 'map'); }),
    'slice-operator': async (p) => { await p.evaluate(() => { uiOpen('raid', ['main']); EFC_UI.map = 'embruns'; $('efcRaidGo').click(); }); await p.waitForFunction(() => UI.screen === 'loyaop', null, { timeout: 60000 }); await p.waitForTimeout(2500); },
  },
  result: {
    'summary': (p) => p.evaluate(() => {
      EFC.loya.test = true; EFC_LOYA_RAID.test = true; EFC_LVL.force = true;
      const op = { id: 'op-lvl', op: 'depot', map: 'embruns', seed: 7, rebel: { id: 'mila', name: 'Mila', level: 1, perks: {}, home: 'Vrisi', days: 271 } };
      Settings.map = 'embruns'; EFC.loya.op = op; efcCall('loya:start', { op, rebel: op.rebel }); PL.shots = 20; PL.hits = 9; PL.hsKills = 2;
      efcEmit('raid:over', { result: 'extracted', kills: 3, time: 600, extract: 'North gate', value: 14000, items: ['pack_s', 'ammo_545', 'pack_s', 'ammo_545', 'pack_s', 'ammo_545', 'pack_s', 'ammo_545'].map((id) => ({ id })) });
    }),
    'level-up': async (p) => { await p.evaluate(() => { efcSumLeave('hideout'); efcLvlSkip(); }); },
  },
  raid: {
    'mag-check': (p) => p.evaluate(() => {
      for (const e of entities) if (!e.isPlayer) e.off = true;
      PL.noFireT = 0; const tick = (n) => { for (let i = 0; i < n; i++) { PL.ent.health = 100; matchTick(1 / 60, true); } };
      tick(10); document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', bubbles: true })); tick(170);
    }),
    'kill-skull': (p) => p.evaluate(() => {
      document.activeElement.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyR', bubbles: true })); for (let i = 0; i < 90; i++) matchTick(1 / 60, true);
      window.__each = () => { efcHitXShow(false, true); efcSkullShow(); for (const a of document.getAnimations()) if (/^efc(Skull|HitX)/.test(a.animationName)) { a.pause(); a.currentTime = 420; } };
    }),
    'click-to-play': (p) => p.evaluate(() => { window.__each = null; $('efcSkull')?.classList.remove('on'); $('efcHitX')?.classList.remove('kill', 'on'); LOCK.fallback = false; showLockPrompt(true); $('lockPrompt').classList.add('show'); efcLockPromptText(); }),
    'execution': (p) => p.evaluate(() => {
      LOCK.fallback = true; showLockPrompt(false); EFC_LOYA_OP.rebel = { id: 'mila', name: 'Mila' }; EFC_EXH.shot = true; efcExhFlash(); EFC_EXH.flash.getAnimations().forEach((a) => a.finish());
      EFC_EXH.el.style.transition = EFC_EXH.mem ? 'none' : ''; efcExhMessage(); EFC_EXH.el.classList.add('show'); efcExhRemember(); EFC_EXH.mem.style.transition = 'none';
    }),
  },
  range: {
    'fox-talk': (p) => p.evaluate(() => {
      for (let k = 0; k < 60; k++) matchTick(1 / 30, false);
      efcFoxTalk(); efcFoxTalkPick(EFC_FOX_TALK.topics.map((t, i) => [t.a.join('').length, i]).sort((a, b) => b[0] - a[0])[0][1]); // the longest answer
    }),
    'tuning-board': (p) => p.evaluate(() => { efcFoxTalkClose(true); LOCK.fallback = true; efcTuneOpen(); for (let k = 0; k < 10; k++) matchTick(1 / 30, false); }),
  },
};

/* ---------- Layout audit, in the page ---------- */
const audit = () => {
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
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const txt = n.textContent.trim(), el = n.parentElement; if (!txt || !el || el.closest('#efcCompass, .efc-osd') || /^(SCRIPT|STYLE|NOSCRIPT|TITLE)$/.test(el.tagName)) continue;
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
    T.push({ el, name, q });
  }
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
    const a = T[i], b = T[j]; if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const w = Math.min(a.q.r, b.q.r) - Math.max(a.q.l, b.q.l), h = Math.min(a.q.b, b.q.b) - Math.max(a.q.t, b.q.t);
    if (w > 3 && h > 5) out.over.push(`${a.name} / ${b.name} (${Math.round(w)} x ${Math.round(h)})`);
  }
  for (const k in out) out[k] = [...new Set(out[k])].slice(0, 12);
  return out;
};

const browser = await launchEfcBrowser(['--mute-audio']);
const shots = {}, found = {}, errors = [];
const OPEN = {
  menu: { noMap: true }, slice: { noMap: true, hash: '?slice=1' }, result: { noMap: true, reducedMotion: 'reduce' }, raid: { settings: { map: 'claudov' } },
  range: { hash: '#range', noMap: true, settings: { map: 'claudov', mode: 'raid', quality: 'low' } },
};
try {
  for (const g of GROUPS) {
    const names = Object.keys(SCREENS[g]).filter((n) => !ONLY || ONLY.includes(n)); if (!names.length) continue;
    const { page, errors: errs } = await openGame({ browser, w: 1280, h: 720, init: SEED, ...OPEN[g] });
    page.setDefaultTimeout(120000);
    const live = g === 'raid' || g === 'range';
    if (g === 'range') await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
    if (live) await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
    if (g === 'raid') await startSolo(page);
    for (const name of names) {
      await SCREENS[g][name](page);
      for (const [w, h] of SIZES) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(live ? 150 : name.endsWith('title') ? 1000 : 350);
        await page.evaluate((live) => { if (window.__each) window.__each(); if (live) { renderFrame(0); renderFrame(0); } }, live);
        const f = path.join(OUT, `${name}-${w}x${h}.png`);
        await page.screenshot({ path: f, timeout: 300000 });
        (shots[g] ||= {})[name] = [...(shots[g][name] || []), f];
        const a = await page.evaluate(audit), bad = Object.entries(a).filter(([, v]) => v.length);
        found[`${name} ${w}x${h}`] = Object.fromEntries(bad);
        console.log(`${bad.length ? 'LOOK' : 'ok  '} ${name} ${w}x${h}` + bad.map(([k, v]) => `\n       ${k}: ${v.join(' | ')}`).join(''));
      }
    }
    errors.push(...errs.map((e) => `${g}: ${e}`));
    await page.close();
  }
} finally { await browser.close(); }
fs.writeFileSync(path.join(OUT, 'audit.json'), JSON.stringify(found, null, 1));
if (errors.length) console.log('page errors:\n' + errors.join('\n'));

// one contact sheet per group: a row per screen, a column per size, each shot 360 px high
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
for (const [g, rows] of Object.entries(shots)) {
  const sheet = path.join(OUT, `sheet${LABEL ? '-' + LABEL : ''}-${g}.png`);
  execFileSync('python3', ['-c', py, JSON.stringify(Object.entries(rows)), sheet, `LoYa screens, ${g} ${LABEL}`.trim(), JSON.stringify(SIZES)], { stdio: 'inherit' });
  console.log('sheet', sheet);
}
