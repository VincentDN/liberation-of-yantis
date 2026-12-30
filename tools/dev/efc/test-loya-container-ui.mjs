// Arranging a crate during a raid (G46): mouse drag to free/taken cells, keyboard pick up / arrows / edge clamp / put down,
// clearing picked state on close or crate switch, and hiding the arrange button on dropped bags.
// Usage: python3 build.py; node tools/dev/efc/test-loya-container-ui.mjs   (run with EFC_SEED=1, 2, 3)
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

const KEEP = 'PL.ent.health = 100; if (window.efcTestPin) PL.ent.pos.copy(window.efcTestPin);';
const { browser, page, errors } = await openGame({
  settings: { map: 'claudov', mode: 'raid', minutes: 60 },
  w: 1280,
  h: 720,
  reducedMotion: 'reduce',
});
page.setDefaultTimeout(90000);

const cellCenter = async (index) => {
  const loc = page.locator(`#efcLootGrid [data-cell="${index}"]`);
  await loc.scrollIntoViewIfNeeded();
  const box = await loc.boundingBox();
  assert.ok(box, `cell ${index} has bounding box`);
  return [box.x + box.width / 2, box.y + box.height / 2];
};
const entriesOf = (cid) =>
  page.evaluate(
    (id) =>
      (efcCall('world:list') || [])
        .find((c) => c.id === id)
        .grid.entries.map((e) => ({ id: e.item.id, x: e.x, y: e.y })),
    cid,
  );
const findItem = (entries, id) => entries.find((e) => e.id === id);

try {
  await startSolo(page);
  await page.evaluate(() => { GPUX.halt = true; });
  await simRun(page, 2, KEEP);

  const setup = await page.evaluate(() => {
    const list = (efcCall('world:list') || []).filter((c) => c.kind === 'crate' && c.grid && c.grid.cols >= 3 && c.grid.rows >= 2);
    const c1 = list[0], c2 = list[1];
    PL.ent.pos.set(c1.x + 0.8, c1.y, c1.z);
    window.efcTestPin = PL.ent.pos.clone();
    window.efcTestTimer = setInterval(() => { PL.ent.health = 100; PL.ent.pos.copy(window.efcTestPin); }, 20);
    efcWorldSendGrid(c1, {
      cols: c1.grid.cols,
      rows: c1.grid.rows,
      entries: [
        { item: efcItemNorm({ id: 'loot_keys', n: 1 }), x: 0, y: 0, rotated: false },
        { item: efcItemNorm({ id: 'med_bandage', n: 1 }), x: 1, y: 0, rotated: false },
      ],
    });
    efcUirOpen('loot', c1.id);
    return { c1: c1.id, c2: c2.id, c2Pos: { x: c2.x + 0.8, y: c2.y, z: c2.z }, cols: c1.grid.cols, rows: c1.grid.rows };
  });
  await simRun(page, 0.3, KEEP);

  await page.click('#efcLootArrangeToggle');
  assert.equal(await page.getAttribute('#efcLootArrangeToggle', 'aria-expanded'), 'true');
  assert.equal(await page.evaluate(() => $('efcLootArrange').hidden), false);

  const { cols, rows } = setup;
  // 1. Mouse drag: free cell moves the item in the crate itself; taken cell changes nothing and loses nothing.
  {
    const [sx, sy] = await cellCenter(0);
    const [fx, fy] = await cellCenter(2); // (2, 0) is free
    await page.mouse.move(sx, sy);
    await page.mouse.down();
    await page.mouse.move(fx, fy, { steps: 6 });
    await page.mouse.up();
    await simRun(page, 0.3, KEEP);
    const afterFree = await entriesOf(setup.c1);
    assert.deepEqual(findItem(afterFree, 'loot_keys'), { id: 'loot_keys', x: 2, y: 0 });
    assert.deepEqual(findItem(afterFree, 'med_bandage'), { id: 'med_bandage', x: 1, y: 0 });
    assert.equal(afterFree.length, 2);

    const [sx2, sy2] = await cellCenter(2);
    const [tx, ty] = await cellCenter(1); // (1, 0) is taken by med_bandage
    await page.mouse.move(sx2, sy2);
    await page.mouse.down();
    await page.mouse.move(tx, ty, { steps: 6 });
    await page.mouse.up();
    await simRun(page, 0.3, KEEP);
    const afterTaken = await entriesOf(setup.c1);
    assert.deepEqual(afterTaken, afterFree, 'dropping onto a taken cell changes nothing and loses nothing');
  }

  // 2. Keyboard: pick up, arrows clamp at edges, put down at free cell (0, 1).
  {
    await page.focus('#efcLootGrid [data-cell="2"]');
    await page.keyboard.press('Enter');
    assert.ok(await page.evaluate(() => EFC_CONTAINER_UI.picked !== null), 'Enter picks up item');

    for (let i = 0; i < cols + 2; i++) await page.keyboard.press('ArrowLeft');
    for (let i = 0; i < rows + 2; i++) await page.keyboard.press('ArrowUp');
    assert.equal(await page.evaluate(() => EFC_CONTAINER_UI.cell), 0, 'arrows clamp at top-left edge');

    for (let i = 0; i < cols + 2; i++) await page.keyboard.press('ArrowRight');
    for (let i = 0; i < rows + 2; i++) await page.keyboard.press('ArrowDown');
    assert.equal(await page.evaluate(() => EFC_CONTAINER_UI.cell), cols * rows - 1, 'arrows clamp at bottom-right edge');

    // Navigate back to (0, 1) and put down.
    for (let i = 0; i < cols - 1; i++) await page.keyboard.press('ArrowLeft');
    for (let i = 0; i < rows - 2; i++) await page.keyboard.press('ArrowUp');
    assert.equal(await page.evaluate(() => EFC_CONTAINER_UI.cell), cols, 'cursor at (0, 1)');
    await page.keyboard.press('Enter');
    await simRun(page, 0.3, KEEP);

    assert.equal(await page.evaluate(() => EFC_CONTAINER_UI.picked), null, 'Enter puts item down');
    const afterKeys = await entriesOf(setup.c1);
    assert.deepEqual(findItem(afterKeys, 'loot_keys'), { id: 'loot_keys', x: 0, y: 1 });
    assert.deepEqual(findItem(afterKeys, 'med_bandage'), { id: 'med_bandage', x: 1, y: 0 });
    assert.equal(afterKeys.length, 2);
  }

  // 3. Close panel or open another crate with something picked up: nothing stays picked up, item count stays 2.
  {
    await page.focus(`#efcLootGrid [data-cell="${cols}"]`);
    await page.keyboard.press('Enter');
    assert.ok(await page.evaluate(() => EFC_CONTAINER_UI.picked !== null));
    await page.evaluate(() => efcUirClose());
    await simRun(page, 0.2, KEEP);
    assert.equal(await page.evaluate(() => EFC_CONTAINER_UI.picked), null, 'closing clears picked item');
    assert.equal((await entriesOf(setup.c1)).length, 2, 'closing keeps all items');

    await page.evaluate((cid) => efcUirOpen('loot', cid), setup.c1);
    await simRun(page, 0.2, KEEP);
    await page.click('#efcLootArrangeToggle');
    await page.focus(`#efcLootGrid [data-cell="${cols}"]`);
    await page.keyboard.press('Enter');
    assert.ok(await page.evaluate(() => EFC_CONTAINER_UI.picked !== null));
    await page.evaluate(({ c2, pos }) => {
      PL.ent.pos.set(pos.x, pos.y, pos.z);
      window.efcTestPin.set(pos.x, pos.y, pos.z);
      efcUirOpen('loot', c2);
    }, { c2: setup.c2, pos: setup.c2Pos });
    await simRun(page, 0.2, KEEP);
    assert.equal(await page.evaluate(() => EFC_CONTAINER_UI.picked), null, 'opening another crate clears picked item');
    assert.equal((await entriesOf(setup.c1)).length, 2, 'switching crates keeps all items in first crate');
  }

  // 4. Dropped bag has no arrange button.
  {
    await page.evaluate(() => {
      const before = new Set((efcCall('world:list') || []).map((c) => c.id));
      efcCall('world:spawn', 'drop', PL.ent.pos.clone(), [efcItemNorm({ id: 'med_bandage', n: 1 })], '');
      const drop = (efcCall('world:list') || []).find((c) => !before.has(c.id) && c.kind === 'drop');
      efcUirOpen('loot', drop.id);
    });
    await simRun(page, 0.2, KEEP);
    const dropUi = await page.evaluate(() => ({
      toggleHidden: $('efcLootArrangeToggle').hidden,
      boxHidden: $('efcLootArrange').hidden,
    }));
    assert.equal(dropUi.toggleHidden, true, 'dropped bag hides arrange toggle');
    assert.equal(dropUi.boxHidden, true, 'dropped bag hides arrange grid');
  }

  await page.evaluate(() => clearInterval(window.efcTestTimer));
  assert.deepEqual(errors, [], 'no page errors');
  console.log('ok   loya-container-ui: mouse drag, keyboard clamp/place, close/switch clear, drop hides arrange');
} finally {
  await browser.close();
}
