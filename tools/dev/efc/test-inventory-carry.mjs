// B3 (Vincent 16 Dec): the backpack carries 45 squares at rebel level 1, rising to 70 at level 10; weight never stops ordinary loot first.
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ noMap: true });
try {
  const fill = () => page.evaluate(() => {
    EFC_CARRY.at = -1e9;
    const inv = efcInvNew(); inv.slots.pack = { id: 'pack_s', n: 1 };
    while (efcInvAdd(inv, { id: 'loot_tobacco', n: 1 }));
    return { used: efcGridUsed(efcGridLoadout(inv).pack), limit: efcCall('carry:squares'), level: efcCall('carry:level'), kg: efcInvCap(inv) };
  });
  const lvl1 = await fill();
  assert.deepEqual([lvl1.level, lvl1.limit, lvl1.used], [1, 45, 45], 'an unleveled rebel fills 45 squares');
  assert.ok(lvl1.kg >= 45, 'the weight limit is at least one kg per square');
  assert.deepEqual(await page.evaluate(() => [1, 2, 5, 10].map((l) => efcCarrySquares(l))), [45, 48, 56, 70]);
  // a level 10 fighter in the campaign save (career XP 2700) gets the full 70 squares
  await page.evaluate(() => localStorage.setItem(EFC_LOYA_KEYS.campaign, JSON.stringify({ band: { fighters: { player: { career: 2700 } } } })));
  const lvl10 = await fill();
  assert.deepEqual([lvl10.level, lvl10.limit, lvl10.used], [10, 70, 70], 'a level 10 rebel fills the whole backpack');
  // the operation's rebel wins over the campaign roster
  await page.evaluate(() => { EFC.loya.op = { id: 't', rebel: { level: 4 } }; });
  assert.equal((await fill()).limit, 53);
  // Pack mule: 10 squares more at any level, on an extra row once the 70 are full
  const mule = async (level) => { await page.evaluate((l) => { EFC.loya.op = { id: 't', rebel: { level: l, perks: { mule: 1 } } }; }, level); const f = await fill(); return [f.limit, f.used, f.kg >= f.limit]; };
  assert.deepEqual([await mule(1), await mule(10)], [[55, 55, true], [80, 80, true]]);
  await page.evaluate(() => { EFC.loya.op = null; localStorage.removeItem(EFC_LOYA_KEYS.campaign); });
  // the backpack counter reads used/limit
  await page.evaluate(() => { EFC_CARRY.at = -1e9; uiOpen('hideout'); });
  const label = await page.locator('#efcOpHideoutGrids .efc-op-section .lbl span').last().textContent();
  assert.match(label, /^\d+\/45$/, 'Backpack counter shows the 45-square limit: ' + label);
  assert.deepEqual(errors, []);
  console.log('Carry: 45 squares at level 1, 70 at level 10, operation rebel first, counter used/limit');
} finally { await browser.close(); }
