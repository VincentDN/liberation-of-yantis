// Island perk rules (island/loya/perks.js), no browser: slow-mo's first rank is free, so the first purchase gives rank 2; old saves keep
// what they paid for, and points spent past the top rank come back.  node tools/dev/island/test-perks.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../../island/loya/perks.js', import.meta.url), 'utf8');
const P = await import('data:text/javascript,' + encodeURIComponent(src));
const base = Number(/const EFC_SLOWMO_BASE = (\d)/.exec(readFileSync(new URL('../../../src/efc/78-efc-slowmo.js', import.meta.url), 'utf8'))[1]);
assert.equal(P.PERKS.slowmo.free, base, 'free slow-mo ranks differ from the raid');
const at = (level, perks) => ({ career: P.LEVEL_XP[level], perks });
const look = f => [P.perkRank(f, 'slowmo'), P.perkPoints(f)];

const f = at(3); // two points: one purchase, felt at once
assert.deepEqual(look(f), [1, 2]);
assert.ok(P.choosePerk(f, 'slowmo')); assert.deepEqual(look(f), [2, 0]); assert.equal(P.perkMap(f).slowmo, 2);
assert.ok(!P.choosePerk(f, 'slowmo'));
const top = at(10); let n = 0; while (P.choosePerk(top, 'slowmo')) n++;
assert.deepEqual([n, ...look(top)], [2, 3, 5]);

assert.deepEqual(look(at(3, ['slowmo'])), [2, 0]); // old saves: one, two and three purchases
assert.deepEqual(look(at(5, ['slowmo', 'slowmo'])), [3, 0]);
const three = at(7, ['slowmo', 'slowmo', 'slowmo']); assert.deepEqual(look(three), [3, 2]); // the third purchase's 2 points return
assert.ok(P.choosePerk(three, 'tough')); assert.deepEqual([three.perks, P.perkPoints(three)], [['slowmo', 'slowmo', 'tough'], 1]);
assert.deepEqual(P.perkMap(at(2, ['steady'])), { slowmo: 1, steady: 1, mule: 0, tough: 0 });
console.log('island perks: ok');
