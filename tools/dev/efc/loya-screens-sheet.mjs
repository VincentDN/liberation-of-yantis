// Resolution sweep (card G13): every LoYa screen at the five window sizes AGENTS.md lists, as contact sheets plus a layout audit
// (text outside the window, text cut off by its box, lines printed over each other, text under 12 px at 1440 high).
// node tools/dev/efc/loya-screens-sheet.mjs out-dir [label]   -> out-dir/<screen>-<w>x<h>.png, out-dir/sheet[-label]-<group>.png, out-dir/audit.json
// The groups do not depend on each other: run them as separate processes at the same time. PART=menu,slice,result,raid,range (default all; not GROUPS, which bash keeps for itself) and SCREENS=name,name pick a part. Needs a built dist/ and Pillow. Headless and
// muted. The menu, stash and island in the campaign's own look are in loya-layout-sheet.mjs, every Settings tab in loya-settings-shots.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { launchEfcBrowser, openGame, startSolo } from './harness.mjs';
import { SIZES, audit, contactSheet } from './loya-screens-lib.mjs';

const OUT = path.resolve(process.argv[2] || 'screens-shots'), LABEL = process.argv[3] || '';
const GROUPS = (process.env.PART || 'menu,slice,result,raid,range').split(','), ONLY = process.env.SCREENS ? process.env.SCREENS.split(',') : null;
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

for (const [g, rows] of Object.entries(shots)) contactSheet(rows, path.join(OUT, `sheet${LABEL ? '-' + LABEL : ''}-${g}.png`), `LoYa screens, ${g} ${LABEL}`.trim());
