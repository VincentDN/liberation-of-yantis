// Gun model credits (docs/loya/RELEASE-OWN-NAME.md, N2 and N3): NOTICE.md is up to date with assets/models-credits.json, every gun on
// both range tables has a ledger row or is built in code, the two range credit signs list exactly those guns, and the Credits screen lists
// every ledger row. Run after python3 build.py: node tools/dev/loya/test-models-credits.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { openGame, REPO } from '../efc/harness.mjs';

execFileSync('python3', [path.join(REPO, 'tools/dev/loya/models-credits.py'), '--check'], { stdio: 'inherit' });
const ledger = JSON.parse(readFileSync(path.join(REPO, 'assets/models-credits.json'), 'utf8'));
for (const m of ledger.models) {
  assert.ok(m.title && m.author && m.licence && /^https:\/\/sketchfab\.com\/3d-models\//.test(m.source), 'ledger row complete: ' + m.id);
  assert.ok(['page', 'file'].includes(m.check), 'licence source recorded: ' + m.id);
}
const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, settings: { map: 'claudov', mode: 'raid' } });
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
  const r = await page.evaluate(() => {
    const sign = (s) => s && s.userData.efcCredits;
    const main = sign(EFC_RCRED.mainSign), test = sign(EFC_RCRED.testSign);
    uiGo('credits'); const items = [...document.querySelectorAll('#efcCrGuns li')].map((li) => li.dataset.model), code = document.getElementById('efcCrGunsCode').textContent; uiBack();
    return {
      mainKeys: efcRangeWeaponKeys(), testKeys: efcTestGunKeys(), weapons: Object.keys(WEAPONS),
      main: main && { rows: main.rows.map((x) => x.wkey), missing: main.rows.filter((x) => x.missing).map((x) => x.wkey), code: main.code },
      test: test && { rows: test.rows.map((x) => x.wkey), missing: test.rows.filter((x) => x.missing).map((x) => x.wkey), code: test.code },
      items, code, pack: !!efcPp19Url(),
      mainPos: EFC_RCRED.mainSign.position.toArray(), line: EFC_RANGE_LINE, spawn: EFC_RANGE_SPAWN,
    };
  });
  for (const [name, keys, s] of [['main table', r.mainKeys, r.main], ['new-guns table', r.testKeys, r.test]]) {
    if (!keys.length) { assert.ok(!s, name + ' is gone, its sign too (1 Jan 2027)'); continue; }
    assert.ok(s, name + ' has its credits sign');
    assert.deepEqual(s.missing, [], name + ': every gun has a credit (add it to assets/models-credits.json)');
    assert.deepEqual([...s.rows, ...s.code].sort(), [...keys].sort(), name + ': the sign covers exactly the guns on the table');
  }
  for (const m of ledger.models) for (const w of m.weapons || []) if (w !== 'pp19' || r.pack) assert.ok(r.weapons.includes(w), `${m.id}: weapon ${w} exists`); // the PP-19-01's file is sealed: a build without the key has no such gun
  assert.deepEqual(r.items, ledger.models.map((m) => m.id), 'Credits screen lists every ledger row');
  assert.equal(r.code, ledger.in_code.line);
  // out of the line of fire: behind the firing line and over the table, above head height, within reading distance of the spawn
  assert.ok(r.mainPos[2] < r.line - 8 && r.mainPos[1] > 2 && Math.hypot(r.mainPos[0] - r.spawn.x, r.mainPos[2] - r.spawn.z) < 4.5, 'main sign placement ' + r.mainPos);
  assert.deepEqual(errors, []);
  console.log(`gun credits: ${r.main.rows.length} + ${r.test ? r.test.rows.length : 0} credited, ${r.main.code.length} built in code, ${r.items.length} ledger rows on the Credits screen: ok`);
} finally { await browser.close(); }
