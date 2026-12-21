// Nothing in the browser console during play (card G25): the range and a Quick raid on Claudov, played as a player's page (title scene, lazy
// packs, the page's own CSP), give no console error or warning, no page error and no missing file. The walk itself is
// tools/dev/loya/console-sweep.mjs, which also covers the menus, the island and every other map. Run after python3 build.py:
// node tools/dev/efc/test-console-clean.mjs
import assert from 'node:assert/strict';
import { openSweep, runFlow } from '../loya/console-sweep.mjs';

const S = await openSweep({ log: true });
try {
  await Promise.all(['range', 'raid:claudov'].map((f) => runFlow(S, f, { secs: 60 })));
  assert.ok(S.fetched.size > 60, 'the game loaded its files: ' + S.fetched.size);
  assert.deepEqual(S.found.map((x) => `${x.kind} [${x.flow} / ${x.step}] ${x.text}`), [], 'console and network are clean');
  console.log(`console clean: ok (range and Claudov raid, ${S.fetched.size} files fetched)`);
} finally { await S.close(); }
