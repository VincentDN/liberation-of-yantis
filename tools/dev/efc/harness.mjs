// Shared test harness: opens the built game headless and steps the game logic without rendering.
// import { openGame, simRun } from './harness.mjs'
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
/* Every page a test opens draws the same random numbers on every run, and starts each raid from a fixed one (how many the menu used before it
   depends on the speed of the machine). So a test plays the same raids each time, and a failure can be repeated. A test that sets its own
   Math.random keeps it. EFC_SEED=n plays other raids: loop over a few to find a check that only holds by luck. EFC_SEED=random: the game's own chance. */
export const SEED = process.env.EFC_SEED || '1';
let pages = 0;
/* For page.addInitScript; each page gets its own numbers (two players must not make the same ids). The raid (startMatch, matchTick) has a row of its
   own: a sound that is ready a moment later, and draws its numbers then, changes nothing in it. */
export function seedScript(n = pages++) {
  if (SEED === 'random') return '';
  return `{ const s0 = ${(+SEED * 1000003 + n * 7919) >>> 0}; let a = s0, raid = s0, raids = 0, inside = 0;
    Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const own = (f, first) => function (...o) { if (first) raid = (s0 + ++raids * 104729) >>> 0; if (!inside++ || first) a = raid; try { return f.apply(this, o); } finally { if (!--inside) { raid = a; a = (raid ^ 0x5BD1E995) >>> 0; } } };
    document.addEventListener('DOMContentLoaded', () => { if (typeof startMatch !== 'function' || typeof matchTick !== 'function') return; startMatch = own(startMatch, true); matchTick = own(matchTick); }); }`;
}
/* A test that steps the game itself replaces requestAnimationFrame first. The picture already asked for would still run once, somewhere in the test and
   as long as the machine was slow (up to 0.1 s of game time): it goes to the test's own function instead, which drops it or keeps it for later.
   One asked for through the kept original always runs. */
const NO_LAST_FRAME = `{ const raf = window.requestAnimationFrame.bind(window), ours = (f) => { const kept = window.requestAnimationFrame !== ours; return raf((t) => { if (kept || window.requestAnimationFrame === ours) f(t); else window.requestAnimationFrame(f); }); }; window.requestAnimationFrame = ours; }`;
const GAME_URL = process.env.EFC_TEST_URL || pathToFileURL(path.join(REPO, 'dist/index.html')).href;

export function launchEfcBrowser(extraArgs = []) {
  return chromium.launch({
    executablePath: process.env.EFC_CHROMIUM || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
      ...(GAME_URL.startsWith('file:') ? ['--allow-file-access-from-files'] : []), ...extraArgs],
  });
}

/* o.settings: merged into the saved settings (map, mode, difficulty...). o.w, o.h: viewport. o.init: script run before the page.
   o.reducedMotion: 'reduce' to emulate prefers-reduced-motion (idle previews hold still: fewer redraws in slow UI tests).
   Returns { browser, page, errors }. The page is at the main menu with the map built. */
export async function openGame(o = {}) {
  const settings = Object.assign({ quality: 'low', sv: 7, dynres: false, eco: false, map: 'simoun', mode: 'raid', difficulty: 1 }, o.settings || {});
  const browser = o.browser || await launchEfcBrowser();
  const page = await browser.newPage({ bypassCSP: !o.keepCsp, viewport: { width: o.w || 480, height: o.h || 270 }, ...(o.reducedMotion ? { reducedMotion: o.reducedMotion } : {}) });
  // against the deployed /beta/ or /unstable/ site (EFC_TEST_URL) the game reads its keys with the channel in front (docs/loya/BRIDGE.md)
  const chan = (/\/(beta|unstable)\//.exec(process.env.EFC_TEST_URL || '') || [])[1], sk = (chan ? 'claudov-' + chan + ':' : '') + 'dc_settings';
  await page.addInitScript(`try{if(!localStorage.getItem('${sk}'))localStorage.setItem('${sk}', ${JSON.stringify(JSON.stringify(settings))})}catch(e){}; window.MATCH_COUNTDOWN = 0; window.EFC_TEST = true;`);
  await page.addInitScript(seedScript() + NO_LAST_FRAME);
  if (o.init) await page.addInitScript(o.init);
  const errors = [];
  page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|ERR_INTERNET|net::|Failed to load resource/.test(m.text())) errors.push('[console] ' + m.text()); });
  await page.route('**/*', (r) => ((GAME_URL.startsWith('file:') ? r.request().url().startsWith('file:') : new URL(r.request().url()).origin === new URL(GAME_URL).origin) ? r.continue() : r.abort()));
  await page.goto(o.hash ? new URL(o.hash, GAME_URL).href : GAME_URL);
  await page.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'menu', null, { timeout: 300000, polling: 300 });
  // Above 175 pictures a second the game moves half of the soldiers in each picture (HF.k, src/01-core.js), by the picture's number. A test that steps
  // the raid itself draws none, so that number stands still and one half would never move. A quick machine reaches that speed on the menu.
  await page.evaluate(() => { HF.k = 1; hfUpdate = () => {}; }); // eslint-disable-line no-func-assign, no-undef
  if (!o.noMap) await page.evaluate(() => mapEnsure(Settings.map));
  return { browser, page, errors };
}
/* Starts a solo match (no pointer lock needed). */
export async function startSolo(page) { await page.evaluate(() => { LOCK.fallback = true; startMatch({}); }); }
/* Steps the game logic for `seconds` of game time at 30 Hz with no rendering. Returns the game seconds actually run
   (it stops early when the match leaves the playing state). `each` is an optional function body string run every step. */
export async function simRun(page, seconds, each) {
  return page.evaluate(([seconds, each]) => {
    const fn = each ? new Function(each) : null, dt = 1 / 30; let n = 0;
    for (; n < seconds * 30 && MATCH.state === 'playing'; n++) { matchTick(dt, false); if (fn) fn(); }
    return n / 30;
  }, [seconds, each || '']);
}
