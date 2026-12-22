// LoYa operation flow, headless and muted: index.html#loya-op opens the operator screen on the campaign's operation and stays there,
// Ready up starts that operation's raid. Usage: python3 build.py && node tools/dev/loya/test-op-flow.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';

const OP = { id: 'op1', region: 'ilyra', op: 'checkpoint', map: 'claudov', night: false, seed: 7,
  rebel: { id: 'r1', name: 'Mira', level: 1, perks: { slowmo: 1 }, cosmetics: {} } };
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1280, h: 720, noMap: true, hash: '#loya-op',
  init: `localStorage.setItem('loya-op', ${JSON.stringify(JSON.stringify(OP))});` });
page.setDefaultTimeout(180000);
const shown = () => page.evaluate(() => [...document.querySelectorAll('.scr.on')].map((e) => e.id));
try {
  await page.waitForFunction(() => document.getElementById('scr-loyaop')?.classList.contains('on'), null, { polling: 100 });
  await page.waitForTimeout(1500);
  assert.deepEqual(await shown(), ['scr-loyaop'], 'no other screen takes over from the operator screen');
  assert.deepEqual(await page.evaluate(() => [EFC.loya.op.id, EFC.loya.op.map]), [OP.id, OP.map]);
  assert.match(await page.locator('#scr-loyaop').textContent(), /Mira/, 'the operation names its rebel');
  await page.click('#scr-loyaop [data-lo=ready]');
  await page.waitForFunction(() => MATCH.state === 'playing' && EFC_RAID.state === 'live', null, { polling: 300 });
  assert.deepEqual(await page.evaluate(() => [MATCH.mode, Settings.map]), ['raid', OP.map]);
  assert.deepEqual(errors, []);
  console.log('operation flow ok');
} finally { await browser.close(); }
