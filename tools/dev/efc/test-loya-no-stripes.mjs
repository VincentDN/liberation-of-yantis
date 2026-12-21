// Vincent's rule: no coloured stripes on container edges, and no gold fade behind a chosen menu row. Walks every element of the game page
// and the island page, hidden ones too, and fails on a box with one thick edge (border or inset shadow); then checks that the chosen row
// of Quick raid and Settings is marked as the main menu does, with the flat green dot. SHOT=dir also writes screenshots.
// Headless and muted: node tools/dev/efc/test-loya-no-stripes.mjs
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchEfcBrowser, openGame, REPO } from './harness.mjs';

const SHOT = process.env.SHOT;
const scan = () => {
  const bad = new Set();
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg, #touch')) continue; // touch controls: phones are out of scope
    const s = getComputedStyle(el), name = el.id ? '#' + el.id : el.tagName.toLowerCase() + '.' + [...el.classList].join('.');
    const seen = (c) => !/rgba\(.*, 0\)|transparent/.test(c);
    const w = ['Left', 'Top', 'Right', 'Bottom'].map((k) => (s['border' + k + 'Style'] !== 'none' && seen(s['border' + k + 'Color']) ? parseFloat(s['border' + k + 'Width']) : 0));
    const small = parseFloat(s.width) === 0; // arrows drawn with borders
    if (!small && !el.matches('.tabs button') && w.some((v, i) => v >= 2 && w[(i + 2) % 4] < 2)) bad.add(`${name} border ${w.join('/')}`);
    const m = /(?:^|, )(rgba?\([^)]*\)) (-?\d+)px (-?\d+)px 0px 0px inset/.exec(s.boxShadow);
    if (m && seen(m[1]) && Math.abs(+m[2]) + Math.abs(+m[3]) >= 2) bad.add(`${name} shadow ${m[0]}`);
  }
  return [...bad];
};
const mark = (sel) => {
  const el = document.querySelector(sel), s = getComputedStyle(el), d = getComputedStyle(el, '::before');
  return { bg: s.backgroundImage, shadow: s.boxShadow, dot: d.backgroundColor, round: d.borderRadius, w: d.width, opacity: d.opacity, fade: d.backgroundImage };
};
const DOT = { bg: 'none', shadow: 'none', dot: 'rgb(26, 107, 94)', round: '50%', w: '8px', opacity: '1', fade: 'none' };
const browser = await launchEfcBrowser(['--mute-audio']);
try {
  const { page, errors } = await openGame({ browser, w: 1280, h: 720, noMap: true, reducedMotion: 'reduce' });
  const shot = async (n) => { if (SHOT) await page.screenshot({ path: path.join(SHOT, n + '.png') }); };
  await page.evaluate(() => uiOpen('raid', ['main'])); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#efcRaidList .lrow').focus()); await page.waitForTimeout(100);
  assert.deepEqual(await page.evaluate(mark, '#efcRaidList .lrow:focus'), DOT, 'Quick raid: the chosen row has the green dot only');
  await shot('quick-raid');
  await page.evaluate(() => lmPush(EFC_UI.raidL, 'map')); await page.waitForTimeout(400);
  assert.deepEqual(await page.evaluate(mark, '#efcRaidList .lrow.cur'), DOT, 'the open row beside the map list');
  assert.deepEqual(await page.evaluate(scan), [], 'game page, Quick raid');
  await shot('map-list');
  await page.evaluate(() => uiOpen('options')); await page.waitForTimeout(400);
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(100);
  assert.deepEqual(await page.evaluate(mark, '#optMenu .orow.onav:focus, #optMenu .orow.onav:focus-within'), DOT, 'Settings: the chosen row');
  assert.deepEqual(await page.evaluate(scan), [], 'game page, Settings');
  await shot('settings');
  assert.deepEqual(errors, []);
  await page.close();

  const isl = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  await isl.goto(pathToFileURL(path.join(REPO, 'dist/island.html')).href);
  await isl.waitForTimeout(1500);
  // the encounter's fighter list is only built during an encounter: a stand-in with the same classes
  await isl.evaluate(() => { const u = document.createElement('ul'); u.className = 'enc-fighters'; u.innerHTML = '<li>Mila</li><li class="hurt">Ana</li>'; document.body.append(u); document.body.classList.add('campaign-active'); });
  assert.deepEqual(await isl.evaluate(scan), [], 'island page');
  console.log('no stripes: ok');
} finally { await browser.close(); }
