// Build number taps, headless and muted: one tap opens the changelog, seven quick taps the developer menu and not the changelog.
// What the changelog holds is checked by tools/dev/efc/test-loya-changelog.mjs. Usage: python3 build.py && node tools/dev/loya/test-changelog.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';

const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1280, h: 720, noMap: true });
page.setDefaultTimeout(90000);
const open = (id) => page.evaluate((id) => !!document.getElementById(id)?.open, id);
const opens = (id, want) => page.waitForFunction(([id, want]) => !!document.getElementById(id)?.open === want, [id, want], { polling: 50 });
try {
  if (await page.evaluate(() => document.getElementById('ui')?.classList.contains('efc-title'))) await page.keyboard.press('Enter');
  await page.click('#efcBuild');
  await opens('efcLoyaCl', true);
  assert.ok(await page.locator('.efc-cl-day li').count() > 0, 'the changelog lists its entries');
  assert.equal(await open('efcDevMenu'), false, 'one tap leaves the developer menu shut');
  await page.click('.efc-cl-x');
  await opens('efcLoyaCl', false);
  await page.evaluate(() => { for (let i = 0; i < 7; i++) document.getElementById('efcBuild').click(); });
  await opens('efcDevMenu', true);
  await page.waitForTimeout(600); // longer than the 400 ms a single tap waits before it opens the changelog
  assert.equal(await open('efcLoyaCl'), false, 'seven taps do not open the changelog as well');
  assert.deepEqual(errors, []);
  console.log('build number taps ok');
} finally { await browser.close(); }
