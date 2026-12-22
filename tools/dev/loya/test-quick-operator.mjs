// Operator screen outside the campaign, headless and muted: the title's Operator entry and Quick raid's Go both open it, and Ready up
// starts a raid from each. Usage: python3 build.py && node tools/dev/loya/test-quick-operator.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';

const browser = await launchEfcBrowser(['--mute-audio']);
try {
  for (const entry of ['operator', 'quick']) {
    const { page, errors } = await openGame({ browser, w: 1280, h: 720, noMap: true });
    page.setDefaultTimeout(180000);
    const screen = (name) => page.waitForFunction((name) => UI.screen === name, name, { polling: 100 });
    if (await page.evaluate(() => document.getElementById('ui')?.classList.contains('efc-title'))) await page.keyboard.press('Enter');
    if (entry === 'quick') { await page.click('#efcMmRaid'); await screen('raid'); await page.click('#efcRaidGo'); } else await page.click('#efcMmOperator');
    await screen('loyaop');
    await page.click('#scr-loyaop [data-lo=ready]');
    await page.waitForFunction(() => MATCH.state === 'playing' && EFC_RAID.state === 'live', null, { polling: 300 });
    assert.equal(await page.evaluate(() => MATCH.mode), 'raid', entry + ': Ready up starts a raid');
    assert.deepEqual(errors, [], entry);
    console.log(entry, 'ok');
    await page.close();
  }
} finally { await browser.close(); }
