// Size sweep and keyboard check of the island page: every panel, card, warning and banner the campaign can show, at the five window sizes
// AGENTS.md lists, with the layout audit of the game's own sweep (tools/dev/efc/loya-screens-sheet.mjs), then once round with Tab.
//   python3 build.py; node tools/dev/island/island-screens.mjs out-dir [label]
//   -> out-dir/<screen>-<w>x<h>.png, out-dir/sheet[-label]-<group>.png, out-dir/audit.json; exit code 1 when something is wrong
// PART=map,cards,band,kit,fight,end,save,people,saves,defeat,large (default all; separate processes at the same time are fine) and SCREENS=name,name pick a part. SHOTS=0: the
// checks without pictures (what CI runs). Headless, muted. The saves come from island-saves.mjs. A new panel gets one line in SCREENS.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {KEY, first, late, hunted, besieged, yantov, yantovHeld, caught, report, walked, free, armed, damaged, voice, digging, atTheGates, geared, savesFull, defeated, largeBattle} from './island-saves.mjs';
import {SIZES, audit, contactSheet, serve} from '../efc/loya-screens-lib.mjs';
const {chromium} = createRequire(import.meta.url)('playwright');

const OUT = path.resolve(process.argv[2] || 'island-shots'), LABEL = process.argv[3] || '', SHOTS = process.env.SHOTS !== '0';
const GROUPS = (process.env.PART || 'map,cards,band,kit,fight,end,save,people,saves,defeat,large').split(','), ONLY = process.env.SCREENS ? process.env.SCREENS.split(',') : null;
fs.mkdirSync(OUT, {recursive: true});

/* ---------- The screens: [save, set-up in the page, root for the keyboard check (null: no keys)] ---------- */
const at = (x, z, d) => p => p.evaluate(([x, z, d]) => { const {travel, cam} = PARP_MAP; travel.look(x, z); cam.td = d; }, [x, z, d]);
const band = sel => async p => {
  await p.keyboard.press('p');
  await p.waitForSelector('.band-panel:not([hidden])');
  await p.evaluate(s => (window.__each = () => (s ? document.querySelector(s).scrollIntoView({block: 'start'}) : (document.querySelector('.band-panel').scrollTop = 0))), sel);
};
const kit = (id, gear = [], sel = '') => async p => {
  await band('')(p);
  await p.click(`.kit-open[data-id=${id}]`);
  await p.waitForSelector('#raid-gear');
  for (const g of gear) await p.click(`[data-gear="${g}"]`);
  await p.evaluate(s => (window.__each = () => (s ? document.querySelector(s).scrollIntoView({block: 'start'}) : (document.querySelector('.kit-screen').scrollTop = 0))), sel);
};
const meet = async p => { await p.waitForSelector('.encounter:not([hidden])', {timeout: 60000}); await p.evaluate(() => (window.__each = () => (document.querySelector('.encounter').scrollTop = 0))); };
const meetAt = (id, sel = '') => async p => {
  await p.evaluate(async id => {
    const C = await import('pp/shared/campaign/contacts.js'), c = PARP_MAP.travel.campaign;
    PARP_MAP.campaign.showEncounter({id, source: C.sourceFor(c, id), at: {x: PARP_MAP.travel.party.x, z: PARP_MAP.travel.party.z}});
  }, id);
  await meet(p);
  if (sel) await p.evaluate(s => (window.__each = () => document.querySelector(s).scrollIntoView({block: 'center'})), sel);
};
const banner = ids => async p => {
  await p.evaluate(async ids => {
    const V = await import('pp/loya/victory.js'), c = structuredClone(PARP_MAP.travel.campaign), was = V.freedSet(c);
    for (const id of ids) {
      const [s, d] = id.split('/'), w = (c.world.settlements[s] ||= {});
      if (d) (w.districts ||= []).push(d); else Object.assign(w, {owner: 'resistance', garrison: 0, militia: 0});
    }
    const timers = window.setTimeout; window.setTimeout = () => 0; // it stays
    V.celebrate(c, was); window.setTimeout = timers;
  }, ids);
};
const ending = v => async p => { await p.waitForSelector(v === 'names' ? '.loya-end-names li:last-child.on' : '.loya-end[data-ready]', {timeout: 120000}); };
const FIGHTERS = '.command-panel, .campaign-reports, .timebar, .loya-bar, #raid-report';
const SCREENS = {
  map: {
    'first-morning': [first, null, FIGHTERS],
    'late-war': [late, null, FIGHTERS],
    'after-intro': [() => { const c = first(); c.world.openingSeen = false; return c; }, async p => { await p.click('.opening-skip'); await p.waitForTimeout(4000); await p.waitForFunction(() => { const q = [...document.querySelectorAll('.plate-party')].find(e => /roadblock/.test(e.textContent)).getBoundingClientRect(), r = document.querySelector('.campaign-reports').getBoundingClientRect(); return q.right < r.left; }, null, {timeout: 20000}); }],
    'camp-hunted': [hunted, null, FIGHTERS],
    'column-late': [besieged, p => p.waitForSelector('.objective-relief:not([hidden])'), FIGHTERS],
    'column-and-camp': [() => besieged(true), p => p.waitForSelector('.objective-relief:not([hidden])'), FIGHTERS],
    'dig-in': [digging, p => p.waitForSelector('.objective-dig:not([hidden])'), FIGHTERS],
    'dug-in': [() => digging(true), p => p.waitForFunction(() => /dug in/.test(document.querySelector('.objective-relief').textContent)), FIGHTERS],
    'journal-open': [late, p => p.evaluate(() => { document.querySelector('#command-journal').click(); for (const d of document.querySelectorAll('.campaign-help, .legend')) d.open = true; }), FIGHTERS],
    'yantov-districts': [yantov, async p => { await meet(p); await p.keyboard.press('Escape'); await at(212, 158, 95)(p); await p.waitForTimeout(3000); }, FIGHTERS],
  },
  cards: {
    'raid-report': [report, p => p.waitForSelector('#raid-report'), FIGHTERS],
    'raid-report-quiet': [() => report(true), p => p.waitForSelector('#raid-report'), FIGHTERS],
    'scout-report': [walked, p => p.waitForSelector('#raid-report'), FIGHTERS],
    'banner-town': [late, banner(['agia-marina'])],
    'banner-two': [late, banner(['agia-marina', 'fort-orion'])],
    'banner-district': [yantov, async p => { await meet(p); await p.keyboard.press('Escape'); await banner(['kastro/oldtown'])(p); }],
  },
  band: {
    'band': [late, band(''), '.band-panel'],
    'band-people': [late, band('#town-moods')],
    'band-camp': [hunted, band('#camp-title')],
    'band-standard': [late, band('#standard-kinds')],
    'band-village': [late, band('#village-services')],
    'village-talk': [late, async p => { await band('#village-services')(p); await p.evaluate(() => { window.__each = null; document.querySelector('#village-talk').click(); }); }, '.village-dialogue'],
  },
  // what a fighter carries in a raid, above their grid kit (W100)
  kit: {
    'kit-gear': [geared, kit('mila', ['gun:ak74m', 'body:plates', 'head:helmet', 'sight:scope', 'muzzle:suppressor']), '.kit-screen'],
    'kit-nothing': [first, kit('mila'), '.kit-screen'],
    'kit-grid': [geared, kit('dragan', [], '.kit-screen .raid-gear + *')],
  },
  fight: {
    'enc-town': [() => late('agia-marina', 3), meet, '.encounter'],
    'enc-scout': [() => late('agia-marina', 3), async p => { await meet(p); await p.evaluate(() => (window.__each = () => document.querySelector('.enc-scout').scrollIntoView({block: 'center'}))); }],
    'enc-yantov': [yantov, meet, '.encounter'],
    'enc-yantov-held': [yantovHeld, meet, '.encounter'],
    'enc-convoy': [late, meetAt('supply-convoy'), '.encounter'],
    'enc-patrol': [late, meetAt('orion-patrol'), '.encounter'],
    'enc-open': [() => late('lithia', 60), meetAt('raiders'), '.encounter'],
    'enc-dusk': [() => { const c = late('agia-marina', 3); c.world.clock.hour = 19.5; return c; }, meet],
    'enc-defend': [atTheGates, meet, '.encounter'],
    'enc-camp': [caught, meetAt('raiders'), '.encounter'],
    'enc-scatter': [() => caught(true), meetAt('raiders'), '.encounter'],
    'enc-resolved': [armed, async p => { await meetAt('orion-patrol')(p); await p.evaluate(() => document.querySelector('#enc-auto').click()); await p.waitForSelector('#enc-report-close'); }, '.encounter'],
  },
  end: {
    'names-6': [() => ({...free(6), ending: {day: 40, hour: 9, seen: false}}), ending('names'), '.loya-end'],
    'names-28': [() => ({...free(28), ending: {day: 40, hour: 9, seen: false}}), ending('names'), '.loya-end'],
    'last-shot': [() => free(6), ending('shot'), '.loya-end'],
  },
  // before the map is there (loya/save-rescue.js)
  save: {
    'save-copy': [() => damaged(true), null, '.save-rescue'],
    'save-none': [() => damaged(false), null, '.save-rescue'],
  },
  // the person who speaks for a place, with the longest things they say
  people: Object.fromEntries(
    [['myrtia', 'died'], ['fort-orion', 'freed'], ['korfos', 'with'], ['pelekas', 'afraid'], ['agia-marina', 'died']].map(([id, what]) => [`talk-${id}`, [() => voice(id, what), async p => {
      await band('#village-services')(p);
      await p.evaluate(() => { window.__each = null; document.querySelector('#village-talk').click(); });
      await p.waitForFunction(() => document.querySelector('.village-portrait img').naturalWidth);
    }, '.village-dialogue']]),
  ),
  // saves to go back to and questions before losing a campaign (G48)
  saves: {
    'saves-empty': [late, async p => { await p.evaluate(() => localStorage.removeItem('loya-campaign-v1-saves')); await band('#saves-title')(p); }, '.band-panel'],
    'saves-full': [savesFull, band('#saves-title'), '.band-panel'],
    'ask-back': [savesFull, async p => { await band('#saves-title')(p); await p.evaluate(() => { window.__each = null; document.querySelector('.save-back').click(); }); await p.waitForSelector('.save-rescue'); }, '.save-rescue'],
    'ask-new': [late, null, '.save-rescue'],
  },
  defeat: {
    'defeat': [defeated, p => p.waitForSelector('.save-rescue'), '.save-rescue'],
  },
  large: {
    'enc-large': [largeBattle, meet, '.encounter'],
  },
};

/* ---------- Once round with Tab ---------- */
/* Every stop must show the focus and be in view: inside the window, and not under a sticky line or another panel */
async function tabRound(page, root, max = 90) {
  const bad = [], seen = new Set();
  await page.evaluate(() => (window.__each = null));
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(root => {
      const a = document.activeElement;
      if (!a || a === document.body) return {end: true};
      a.dataset.sweep ||= String((window.__n = (window.__n || 0) + 1));
      const name = (a.getAttribute('aria-label') || a.textContent || a.id || a.tagName).trim().replace(/\s+/g, ' ').slice(0, 44);
      const look = () => {
        for (const x of a.getAnimations({subtree: true})) x.finish();
        return JSON.stringify([a, a.parentElement].flatMap(e => [null, '::before', '::after'].map(q => { const s = getComputedStyle(e, q); return [s.color, s.outlineStyle, s.outlineWidth, s.boxShadow, s.backgroundColor, s.borderColor, s.opacity, s.content]; })));
      };
      const r = a.getBoundingClientRect(), on = look();
      a.blur(); const off = look(); a.focus({preventScroll: true});
      const y = Math.min(r.bottom - 3, Math.max(r.top + 3, (r.top + r.bottom) / 2)), x = r.left + Math.min(r.width / 2, 40), hit = document.elementFromPoint(x, y);
      return {id: a.dataset.sweep, name, inside: !!a.closest(root) || a.id === 'stage', shown: on !== off || a.matches(root), stage: a.id === 'stage',
        seen: r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1 && !!hit && (a.contains(hit) || hit.contains(a) || !!hit.closest('label')?.contains(a)), box: [r.left, r.top, r.right, r.bottom].map(Math.round)};
    }, root);
    if (f.end) continue;
    if (seen.has(f.id)) break;
    seen.add(f.id);
    if (!f.inside) bad.push(`${f.name}: outside the panel`);
    if (!f.shown) bad.push(`${f.name}: the focus does not show`);
    if (!f.seen && !f.stage) bad.push(`${f.name}: out of sight [${f.box}]`);
  }
  return {stops: seen.size, bad};
}

const srv = await serve(path.resolve('dist')), errors = [], found = {}, shots = {};
const browser = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
try {
  for (const g of GROUPS)
    for (const [name, [make, setUp, root]] of Object.entries(SCREENS[g])) {
      if (ONLY && !ONLY.includes(name)) continue;
      const made = make(), {save, result, raw} = made.save || made.raw ? made : {save: made};
      const page = await browser.newPage({viewport: {width: 1280, height: 720}, reducedMotion: 'reduce'});
      page.setDefaultTimeout(60000);
      page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(([k, c, r, raw]) => {
        if (sessionStorage.getItem('in')) return;
        sessionStorage.setItem('in', 1);
        for (const [q, v] of Object.entries(raw || {[k]: JSON.stringify(c)})) localStorage.setItem(q, v);
        if (r) localStorage.setItem('loya-result', JSON.stringify(r));
      }, [KEY, save || null, result || null, raw || null]);
      await page.goto(`${srv.url}/island.html${name === 'last-shot' ? '#end' : name === 'ask-new' ? '#start-over' : ''}`, {timeout: 90000});
      if (g === 'save' || name === 'ask-new') await page.waitForSelector('.save-rescue');
      else await page.waitForFunction(() => window.PARP_MAP?.campaign && document.querySelector('#loading').hidden, null, {timeout: 90000});
      if (name === 'last-shot') { await page.waitForSelector('.loya-end[data-at="names"]'); await page.keyboard.press('Escape'); }
      if (setUp) await setUp(page);
      if (g !== 'map' && g !== 'save' && name !== 'ask-new') await page.evaluate(() => PARP_MAP.renderer.setAnimationLoop(null)); // the picture behind a panel may stand still
      for (const [w, h] of SIZES) {
        await page.setViewportSize({width: w, height: h});
        await page.waitForTimeout(g === 'map' ? 700 : name === 'last-shot' ? 2000 : 250);
        await page.evaluate(() => window.__each?.());
        if (SHOTS) {
          const f = path.join(OUT, `${name}-${w}x${h}.png`);
          await page.screenshot({path: f, timeout: 120000});
          ((shots[g] ||= {})[name] ||= []).push(f);
        }
        const a = await page.evaluate(audit), bad = Object.entries(a).filter(([, v]) => v.length);
        if (bad.length) found[`${name} ${w}x${h}`] = Object.fromEntries(bad);
        console.log(`${bad.length ? 'LOOK' : 'ok  '} ${name} ${w}x${h}` + bad.map(([k, v]) => `\n       ${k}: ${v.join(' | ')}`).join(''));
      }
      if (root)
        for (const [w, h] of [SIZES[0], SIZES[1]]) {
          await page.setViewportSize({width: w, height: h});
          await page.waitForTimeout(300);
          const {stops, bad} = await tabRound(page, root);
          if (bad.length || !stops) found[`${name} keys ${w}x${h}`] = {keys: bad};
          console.log(`${bad.length || !stops ? 'LOOK' : 'ok  '} ${name} keys ${w}x${h}: ${stops} stops` + bad.map(b => `\n       ${b}`).join(''));
        }
      await page.close();
    }
} finally {
  await browser.close();
  srv.close();
}
fs.writeFileSync(path.join(OUT, 'audit.json'), JSON.stringify(found, null, 1));
if (SHOTS) for (const [g, rows] of Object.entries(shots)) contactSheet(rows, path.join(OUT, `sheet${LABEL ? '-' + LABEL : ''}-${g}.png`), `The island, ${g} ${LABEL}`.trim());
if (errors.length) console.log('page errors:\n' + errors.join('\n'));
const n = Object.keys(found).length;
for (const [k, v] of Object.entries(found)) console.log(`LOOK ${k} ${JSON.stringify(v)}`); // again at the end: run-all.sh shows only the last lines
console.log(n || errors.length ? `island screens: ${n} to look at` : 'island screens: ok');
process.exitCode = n || errors.length ? 1 : 0;
