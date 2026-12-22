// LoYa W15 in the raid (99c-efc-loya-moods.js): green cloth where the people are with you, the Occupier's notices where they are afraid,
// nothing where they only watch, in a defence too, gone with the raid; and two people of a town that rises fight beside you without bringing
// more enemies. Headless and muted: node tools/dev/efc/test-loya-moods.mjs [map]
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const map = process.argv[2] || 'claudov', browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, settings: { map } });
try {
  const S = await page.evaluate((map) => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; const out = {};
    const go = (mood, more) => {
      if (MATCH.state === 'playing') efcCall('raid:leave'); // (ending a raid drops its operation)
      efcSumHide(); EFC_LOYA_RAID.result = null;
      const op = { id: 'm' + mood, region: 'agia-marina', op: 'depot', map, night: false, seed: 42, force: 1.6, intent: 'capture', target: 'Marezha', mood, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies: [{ id: 'mila', name: 'Mila', class: 'marksman', level: 2 }], volunteers: [], ...more };
      efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({}); matchTick(1 / 30, false);
      const at = EFC_MOOD.at.map((p) => p); let gap = 99; for (const a of at) for (const b of at) if (a !== b) gap = Math.min(gap, Math.hypot(a.x - b.x, a.z - b.z));
      return { ...efcCall('moods:shown'), gap, inScene: scene.children.filter((o) => o.name === 'town mood').length, names: EFC_ALLY.on.map(efcAllyFull), foes: entities.filter((e) => !e.off && e.alive && !allied(e, PL.ent)).length };
    };
    for (const m of ['shut', 'afraid', 'watching', 'with']) out[m] = go(m);
    out.ready = go('ready', { volunteers: [{ id: 'from-agia-marina', name: 'Ana', from: 'Marezha', class: 'volunteer', level: 1 }, { id: 'from-agia-marina-2', name: 'Luka', from: 'Marezha', class: 'volunteer', level: 1 }] });
    out.card = (EFC_LOYA_OP.op = { op: 'depot', mood: 'ready', region: 'agia-marina', map }, EFC_LOYA_OP.rebel = { name: 'x', level: 1 }, efcLoyaOpCardHtml()); EFC_LOYA_OP.op = null;
    out.none = go(null); go('with'); efcEmit('match:left'); out.after = efcCall('moods:shown').n;
    return out;
  }, map);
  console.log(JSON.stringify({ ...S, card: undefined }));
  for (const [m, kind] of [['shut', 'paper'], ['afraid', 'paper'], ['with', 'cloth'], ['ready', 'cloth']]) { assert.equal(S[m].kind, kind, m); assert.ok(S[m].n >= 4 && S[m].gap >= 5, `${m}: ${S[m].n}`); assert.equal(S[m].inScene, 1); }
  assert.ok(S.ready.n > S.with.n && S.shut.n > S.afraid.n);
  for (const m of ['watching', 'none']) assert.deepEqual([S[m].n, S[m].inScene], [0, 0], m);
  assert.equal(S.after, 0);
  assert.deepEqual(S.ready.names, ['Mila', 'Ana from Marezha', 'Luka from Marezha']); assert.equal(S.ready.foes, S.with.foes, 'they bring no more enemies');
  assert.match(S.card, /<dt>People<\/dt><dd>Ready to rise/);
  assert.deepEqual(errors, []);
  console.log('ok loya moods');
} finally { await browser.close(); }
