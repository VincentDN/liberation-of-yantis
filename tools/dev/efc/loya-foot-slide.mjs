// How far soldiers' feet slide, and how far they are from the ground (U24). Muted, nothing drawn.
//   node tools/dev/efc/loya-foot-slide.mjs [patch.js]     patch.js: source run in the page first (to try a change on a published build)
// Lab: one man moved over a made-up floor (flat, slope, stairs). Raid: every living man of a real fight, RAID=map (default simoun, 0: none).
// slide: centimetres a foot on the ground moves for every metre walked (standing: centimetres a second). off: mean and worst distance in
// centimetres between the sole and the ground, of the foot that carries him. EFC_TEST_URL plays the public beta, which has the walking clips.
import { readFileSync } from 'node:fs';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';
import { footLab, footRaid } from './foot-slide.mjs';
const map = process.env.RAID || 'simoun', browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, noMap: true, settings: { map: map === '0' ? 'simoun' : map, minutes: 60, quality: 'low' } });
try {
  page.setDefaultTimeout(600000);
  await page.evaluate((m) => { window.requestAnimationFrame = () => 0; return mapEnsure(m); }, map === '0' ? 'simoun' : map);
  if (process.argv[2]) await page.addScriptTag({ content: readFileSync(process.argv[2], 'utf8') });
  await startSolo(page);
  console.log('clips', await page.evaluate(() => !!locoInit()));
  if (map !== '0') console.log('raid', map, JSON.stringify(await page.evaluate(footRaid, +(process.env.SEC || 60)), null, 1));
  console.log(Object.entries(await page.evaluate(footLab)).map(([k, r]) => k.padEnd(18) + JSON.stringify(r)).join('\n'));
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
