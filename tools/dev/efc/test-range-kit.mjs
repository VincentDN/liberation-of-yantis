// Range kit (Vincent, 16 Dec 2026): the player starts on the Tutorial & Firing Range with 2 field dressings, and the reset button heals
// him to full and tops his dressings back to 2. Run after python3 build.py: node tools/dev/efc/test-range-kit.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, settings: { map: 'claudov', mode: 'raid' } });
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
  const r = await page.evaluate(() => {
    for (let k = 0; k < 30; k++) matchTick(1 / 30, false);
    const n = () => EFC.inv.bag.filter((s) => s.id === 'med_bandage').reduce((a, s) => a + s.n, 0);
    const start = n();
    EFC.inv.bag = EFC.inv.bag.filter((s) => s.id !== 'med_bandage'); PL.ent.health = 30;
    efcRangeTakeItem(EFC_RANGE.guns.find((g) => g.kind === 'button'));
    const after = n(), hp = PL.ent.health;
    efcInvAdd(EFC.inv, { id: 'med_bandage', n: 3 }); efcRoomsReset();
    return { start, after, hp, extra: n() };
  });
  console.log(JSON.stringify(r));
  assert.equal(r.start, 2, '2 dressings at the start'); assert.equal(r.after, 2, 'reset tops them back to 2'); assert.equal(r.hp, 100, 'reset heals');
  assert.equal(r.extra, 2, 'extra dressings go back to 2');
  console.log('ok   the range kit: 2 dressings at the start, the reset button heals and tops them back to 2');
  assert.deepEqual(errors, []); console.log('ok   no page errors');
} finally { await browser.close(); }
