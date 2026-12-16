// YANTIS.md hooks 8 and 12 (16 Dec 2026): the cosmetic origin line on the operator screen and "Yantis remembers." after the execution
// white. node tools/dev/efc/loya-belief-shots.mjs outdir   Real frames: slow.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';

const dir = path.resolve(process.argv[2] || 'belief-shots');
mkdirSync(dir, { recursive: true });
const OP = { id: 'op-1', region: 'north-coast', op: 'raid-depot', map: 'simoun', night: false, seed: 7,
  rebel: { id: 'mila', name: 'Mila', level: 3, perks: {}, cosmetics: { bandana: 1, shirt: 1, pants: 1, hat: 1 } } };
const browser = await launchEfcBrowser(['--mute-audio']);
// 1 and 2: operator screen (Edit rebel), then the execution screen over it
{
  const { page } = await openGame({ browser, w: 1280, h: 720, noMap: true, init: 'localStorage.removeItem("loya-rebel-look")' });
  page.setDefaultTimeout(120000);
  await page.evaluate((op) => efcEmit('loya:op', op), OP);
  await page.waitForFunction(() => UI.screen === 'loyaop' && EFC_LOYA_OP.drawn);
  await page.click('#efcLoActs [data-lo="rebel"]');
  await page.hover('#efcLoActs [data-lo="next"][data-slot="shirt"].efc-lo-val');
  await page.waitForTimeout(300);
  console.log('origin:', await page.evaluate(() => $('efcLoOrigin').textContent));
  await page.screenshot({ path: path.join(dir, 'operator-origin.png') });
  await page.evaluate(() => { EFC_EXH.shot = true; efcExhFlash(); efcExhMessage(); });
  await page.waitForTimeout(6000);
  console.log('remember:', await page.evaluate(() => EFC_EXH.mem.getAttribute('aria-label')));
  await page.screenshot({ path: path.join(dir, 'exec-remember.png') });
  await page.close();
}
await browser.close();
