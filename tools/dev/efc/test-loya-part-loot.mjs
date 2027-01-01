// U63: every attachment (but those only for the dealer's guns, 1 Jan 2027) can be found in a raid, the good ones too, and says which of your guns it goes on. Rolls the built game's own tables for a
// small map's worth of containers (3 weapons crates, 11 crates) and six bodies, 3,000 raids. node tools/dev/efc/test-loya-part-loot.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';
const { browser, page, errors } = await openGame({ noMap: true });
try {
  const r = await page.evaluate(() => {
    const rng = efcRng(11), got = {}, loose = {}, N = 3000, parts = efcCall('weaponmods:parts').filter((p) => efcLootPartUse(p.id)), fine = new Set(parts.filter((p) => p.value >= 2000).map((p) => p.id)); let good = 0;
    for (let i = 0; i < N; i++) {
      let any = false;
      const add = (L) => { for (const it of L) if (EFC_MOD_PARTS[it.id]) loose[it.id] = (loose[it.id] || 0) + 1; for (const it of L) for (const id of [it.id, ...(it.mods?.parts || [])]) if (EFC_MOD_PARTS[id]) { got[id] = (got[id] || 0) + 1; any ||= fine.has(id); } };
      for (let j = 0; j < 3; j++) add(efcCall('loot:roll', 'weapons', rng)); for (let j = 0; j < 11; j++) add(efcCall('loot:roll', 'crate', rng)); for (let j = 0; j < 6; j++) add(efcCall('loot:roll', 'warden', rng, { weapon: 'ak47' }));
      good += any;
    }
    const inv = { slots: { primary: { id: 'w_ak47', n: 1 }, sidearm: { id: 'w_m9', n: 1 } } }, fits = (id) => efcPartFits(id, inv).mine;
    return { n: parts.length, rare: parts.map((p) => [p.name, (got[p.id] || 0) / N]).sort((a, b) => a[1] - b[1]).slice(0, 5), all: Object.values(loose).reduce((a, b) => a + b, 0) / N, good: good / N,
      red: fits('part_red'), sak: [fits('part_sak_drum'), efcPartFits('part_sak_drum', inv).others] };
  });
  console.log(JSON.stringify(r)); assert.deepEqual(errors, []);
  assert.ok(r.rare[0][1] > 1 / 250, `the rarest part, ${r.rare[0][0]}, at least once in 250 raids`);
  assert.ok(r.good > 0.5 && r.good < 0.9, `a good part lies in most raids, not in all: ${r.good}`); assert.ok(r.all < 8, `loose parts do not flood a raid (those on a gun come with it): ${r.all}`);
  assert.deepEqual(r.red, ['AKMS', 'M9']); assert.deepEqual(r.sak, [[], ['SAK-21']]);
  console.log('part loot: ok');
} finally { await browser.close(); }
