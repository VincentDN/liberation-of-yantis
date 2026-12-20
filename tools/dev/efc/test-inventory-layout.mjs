import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ noMap: true, w: 2048, h: 980 });
try {
  // the starter AK-47 is equipped in the long rifle slot since 6 Dec 2026: put it back in the stash so the stash workbench button shows
  await page.evaluate(() => { efcCall('stash:toStash', 'primary'); uiOpen('hideout'); });
  for (const viewport of [{ width: 2048, height: 980 }, { width: 960, height: 600 }]) {
    await page.setViewportSize(viewport);
    const width = viewport.width;
    const inventory = await page.locator('#scr-hideout .efc-op-layout').boundingBox();
    const operator = await page.locator('#efcOpHideout').boundingBox();
    assert.equal(await page.locator('#scr-hideout .efc-op-bottom').count(), 0, 'Hideout has no unused quick-slots bottom bar');
    assert.equal(await page.locator('#scr-hideout .efc-op-attachments').count(), 0, 'Hideout has no long rifle attachments list');
    assert.ok(inventory.width >= width - 72, 'Hideout uses the viewport width with desktop gutters');
    assert.ok(Math.abs(inventory.x * 2 + inventory.width - width) < 2, 'Hideout is centered');
    assert.ok(Math.abs(operator.x * 2 + operator.width - width) < 2, 'Operator stays centered between the grids');
    const rifle = page.locator('#efcOpStash [data-efc-id="w_ak47"]');
    if (await rifle.getAttribute('aria-pressed') !== 'true') await rifle.click();
    await page.locator('[data-op-stash-bench]').click();
    const dialog = page.locator('.efc-bench');
    assert.deepEqual(await dialog.boundingBox(), { x: 0, y: 0, ...viewport });
    const stage = await dialog.locator('.efc-bench-stage').boundingBox();
    assert.deepEqual(await dialog.locator('.efc-bench-stage :is(iframe, img, canvas)').boundingBox(), stage, 'Workbench preview fills its stage');
    const save = await dialog.locator('.efc-bench-save').boundingBox();
    assert.ok(save.y + save.height <= viewport.height, 'Save is visible when space is tight');
    await dialog.locator(width > 960 ? '.efc-bench-close' : '.efc-bench-save').click();
    assert.equal(await dialog.isVisible(), false);
  }
  // resolution sweep (16 Dec): the Hideout backpack grid fits whole in its column at the small window sizes (no inner scroll, no cut)
  await page.evaluate(() => { document.querySelector('.efc-bench')?.remove(); uiOpen('hideout'); });
  for (const viewport of [{ width: 1024, height: 640 }, { width: 1280, height: 720 }, { width: 2560, height: 1440 }]) {
    await page.setViewportSize(viewport);
    const fit = await page.evaluate(() => {
      const box = document.querySelector('#efcOpHideoutGrids'), grid = box.querySelector('.efc-op-section:last-child > .efc-op-grid');
      return { scroll: box.scrollHeight - box.clientHeight, inside: grid.getBoundingClientRect().bottom <= box.getBoundingClientRect().bottom + 1 };
    });
    assert.deepEqual(fit, { scroll: 0, inside: true }, `${viewport.width}x${viewport.height}: backpack grid fits`);
  }
  await page.evaluate(() => {
    EFC.inv = efcCall('inv:new');
    efcUirOpen('inv');
  });
  for (const viewport of [{ width: 2048, height: 980 }, { width: 960, height: 600 }]) {
    await page.setViewportSize(viewport);
    assert.deepEqual(await page.locator('#efcInv .efc-op-box').boundingBox(), { x: 0, y: 0, ...viewport });
  }
  assert.deepEqual(errors, []);
  console.log('Hideout, raid inventory, and workbench use the centered viewport layout on both desktop sizes');
} finally { await browser.close(); }
