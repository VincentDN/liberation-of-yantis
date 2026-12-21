// LoYa campaign op loot (G01): starting kit items carried back are excluded from loya-result items, carriedValue and XP;
// only newly picked-up items (and extra units stacked onto a starting item) count. Quick raids keep excluding their free kit.
// Headless and muted: node tools/dev/efc/test-loya-op-loot.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';

const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1280, h: 720, settings: { map: 'claudov' },
  init: "localStorage.removeItem('efc_stash_v1'); localStorage.removeItem('loya-result');" });
page.setDefaultTimeout(90000);
try {
  async function runRaid({ op, quick, add = [], resetStash = false }) {
    return page.evaluate(async ({ op, quick, add, resetStash }) => {
      EFC.loya.test = true; EFC_LOYA_RAID.test = true;
      if (resetStash && !efcCall('stash:reset')) throw new Error('stash:reset failed');
      localStorage.removeItem('loya-result');
      const useOp = quick ? efcLoyaOpenQuick('claudov', { free: true }) : op;
      const started = efcCall('loya:start', { op: useOp, rebel: useOp.rebel });
      LOCK.fallback = true; startMatch({});
      for (let i = 0; i < 10 && MATCH.state === 'playing'; i++) matchTick(1 / 30, false);
      const startValue = efcRaidValue(efcCall('inv:all', EFC.inv) || []);
      const primaryFree = !!(EFC.inv && EFC.inv.slots && EFC.inv.slots.primary && EFC.inv.slots.primary.free);
      const added = add.map((it) => ({ id: it.id, ok: !!efcCall('inv:add', EFC.inv, it) }));
      efcRaidExtract(efcCall('map:data').extracts[0]);
      for (let i = 0; i < 150 && !EFC_LOYA_RAID.result; i++) matchTick(1 / 30, false);
      const stateResult = efcCall('loya:raidState').result;
      efcSumLeave('hideout');
      await new Promise((r) => setTimeout(r, 50));
      return { started, startValue, primaryFree, added, stateResult, result: JSON.parse(localStorage.getItem('loya-result') || 'null') };
    }, { op, quick, add, resetStash });
  }

  // 1. Campaign op with starter kit + 1 picked-up loot_wrench (value 800)
  const r1 = await runRaid({
    op: { id: 'op-loot-1', region: 'oros', op: 'depot', map: 'claudov', night: false, seed: 42, rebel: { id: 'r1', name: 'Mira', perks: {} } },
    add: [{ id: 'loot_wrench', n: 1 }],
  });
  assert.equal(r1.started, true);
  assert.ok(r1.startValue > 10000, `expected starter kit value > 10000, got ${r1.startValue}`);
  assert.deepEqual(r1.added, [{ id: 'loot_wrench', ok: true }]);
  assert.equal(r1.result.opId, 'op-loot-1');
  assert.equal(r1.result.outcome, 'extracted');
  assert.deepEqual(r1.result.items, ['loot_wrench']);
  assert.equal(r1.result.carriedValue, 800);
  assert.equal(r1.result.xp, 54);

  // 2. Campaign op with starter kit + nothing picked up
  const r2 = await runRaid({
    op: { id: 'op-loot-2', region: 'oros', op: 'depot', map: 'claudov', night: false, seed: 42, rebel: { id: 'r1', name: 'Mira', perks: {} } },
    resetStash: true,
  });
  assert.equal(r2.result.opId, 'op-loot-2');
  assert.equal(r2.result.outcome, 'extracted');
  assert.deepEqual(r2.result.items, []);
  assert.equal(r2.result.carriedValue, 0);
  assert.equal(r2.result.xp, 50);

  // 3. Campaign op with extra stackable item already in starter kit (med_bandage x1 merged onto x2) + loot_tobacco (450)
  const r3 = await runRaid({
    op: { id: 'op-loot-3', region: 'oros', op: 'depot', map: 'claudov', night: false, seed: 42, rebel: { id: 'r1', name: 'Mira', perks: {} } },
    resetStash: true,
    add: [{ id: 'med_bandage', n: 1 }, { id: 'loot_tobacco', n: 1 }],
  });
  assert.deepEqual(r3.added, [{ id: 'med_bandage', ok: true }, { id: 'loot_tobacco', ok: true }]);
  assert.equal(r3.result.opId, 'op-loot-3');
  assert.equal(r3.result.outcome, 'extracted');
  assert.deepEqual(r3.result.items, ['med_bandage', 'loot_tobacco']);
  assert.equal(r3.result.carriedValue, 750);
  assert.equal(r3.result.xp, 54);

  // 4. Quick raid (free kit) keeps excluding the free rifle and counts picked-up loot
  const r4 = await runRaid({
    quick: true,
    resetStash: true,
    add: [{ id: 'loot_tobacco', n: 1 }],
  });
  assert.equal(r4.primaryFree, true);
  assert.deepEqual(r4.added, [{ id: 'loot_tobacco', ok: true }]);
  assert.equal(r4.result.quick, true);
  assert.equal(r4.result.outcome, 'extracted');
  assert.deepEqual(r4.result.items, ['loot_tobacco']);
  assert.equal(r4.result.carriedValue, 450);
  assert.equal(r4.result.xp, 52);

  assert.deepEqual(errors, []);
  console.log('test-loya-op-loot ok');
} finally { await browser.close(); }
