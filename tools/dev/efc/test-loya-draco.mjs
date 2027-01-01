// The Draco from the range table built out to an AK-15K on the range workbench (F11; both are AKMS builds since 1 Jan 2027, 18q): saved, shown on the
// bench, reloaded. That the builds are the guns they were: test-loya-ak-platform.mjs.
// EFC_TEST_URL=http://127.0.0.1:8000/index.html node tools/dev/efc/test-loya-draco.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: 960, h: 540, settings: { map: 'claudov', mode: 'raid', quality: 'low' } });
const ok = (name) => console.log('ok   ' + name);
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 120000, polling: 300 });
  await page.evaluate(() => efcLazyStart('test'));
  await page.waitForFunction(() => EFC_LAZY.ready, null, { timeout: 60000, polling: 200 });

  // the range workbench: Draco in, AK-15K out, saved and reloaded
  const open = await page.evaluate(() => { const took = efcRangeTake('draco'); for (let k = 0; k < 30; k++) matchTick(1 / 30, false); return [!!took, efcCall('weaponmods:openRange')]; });
  assert.deepEqual(open, [true, true]);
  const dlg = page.locator('.efc-bench');
  for (const [slot, id] of Object.entries({ handguard: 'ak_15k', grip: 'drc_grip', stock: 'drc_stock', mag: 'ak_polymer' })) await dlg.locator(`[data-part-slot=${slot}]`).selectOption('part_' + id);
  if (process.env.GUNS_SHOT) await page.screenshot({ path: process.env.GUNS_SHOT + '/bench-draco.png' });
  await dlg.locator('.efc-bench-save').click();
  await page.waitForFunction(() => !efcUiOverlayOpen(), null, { timeout: 30000, polling: 100 });
  const bench = await page.evaluate(() => {
    for (let k = 0; k < 30; k++) matchTick(1 / 30, false);
    const W = curW(), out = [W.def.id, W.def.name, W.def.att.length, EFC_RBENCH.item.gun.userData.key === W.def.key];
    W.mag = 5; startReload(); for (let t = 0; W.mag < W.def.mag && t < 8; t += 1 / 30) matchTick(1 / 30, false);
    return [...out, W.mag];
  });
  assert.deepEqual(bench, ['ak47', 'AK-15K', 4, true, 30]);
  ok('range workbench: built out, saved, shown on the bench and reloaded');
  assert.deepEqual(errors, []);
  ok('no page errors');
} finally {
  await browser.close();
}
