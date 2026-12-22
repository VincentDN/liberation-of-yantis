// The beta site's check tells a new deploy from a real failure (tools/dev/loya/live-tries.mjs, GREATEST.md W108). No browser, no network: a
// made-up site and clock. node tools/dev/efc/test-live-tries.mjs
import assert from 'node:assert/strict';
import { playFlow } from '../loya/live-tries.mjs';
const A = 'a'.repeat(12), B = 'b'.repeat(12), MIN = 60000, STOP = ['stopped: page.evaluate: Execution context was destroyed, most likely because of a navigation'];
/* site(t): what is served at minute t ; plays: one function per try, given the minute it starts, each lasting `len` minutes */
async function run(site, play, len = 2, until = 25) {
  let t = 0, n = 0; const starts = [];
  const r = await playFlow('menu', { until: until * MIN, now: () => t, wait: async (ms) => { t += ms; }, served: async () => site(t / MIN),
    attempt: async () => { const at = t / MIN; starts.push(at); const x = play(at, n++); t += len * MIN; return { builds: [], ...x }; } });
  return { ...r, starts };
}
const at = (build, page = build, script = true) => ({ build, page, script }), fine = { bad: [] };

let r = await run(() => at(A), () => fine); assert.equal(r.verdict, 'ok'); assert.equal(r.tries, 1);
r = await run(() => at(A), (t, n) => (n ? fine : { bad: STOP, builds: [A] })); assert.equal(r.verdict, 'ok', 'one hiccup is forgiven');
r = await run(() => at(A), () => ({ bad: ['pageerror x'], builds: [A] })); assert.deepEqual([r.verdict, r.tries], ['failed', 2], 'a broken site is red after two tries');
// b3f3ffe4: version.json is new at the start of the second try already, the page still old: it waits instead of playing the old page
r = await run((t) => (t < 1 ? at(A) : t < 8 ? at(B, A, false) : at(B)), (t) => (t < 8 ? { bad: STOP, builds: [A, B] } : fine)); assert.equal(r.verdict, 'ok'); assert.equal(r.tries, 2); assert.ok(r.starts[1] >= 8, 'played again once the page was the new one');
// the runner's fetch gets the new page while the browser was served the old one: the page's own build tells
r = await run(() => at(B), (t, n) => (n < 2 ? { bad: STOP, builds: [A, B] } : fine)); assert.deepEqual([r.verdict, r.tries], ['ok', 3]);
// a new build that is itself broken stays red
r = await run((t) => (t < 1 ? at(A) : at(B)), () => ({ bad: ['pageerror x'], builds: [] })); assert.deepEqual([r.verdict, r.tries], ['failed', 3]);
// a deploy whose game script never arrives is a real failure, also when nothing else changes any more
r = await run(() => at(A, A, false), () => ({ bad: ['http [load] 404 game/game.x.js'], builds: [A] })); assert.equal(r.verdict, 'failed'); assert.ok(r.starts[0] >= 12, 'after waiting for it');
// a page that keeps reloading itself without any new build is a real failure too
r = await run(() => at(A), () => ({ bad: STOP, builds: [A] })); assert.equal(r.verdict, 'failed');
// a deploy every minute: nothing was proved, and the newest build's own check follows
let k = 0; r = await run(() => { const b = (k++).toString(16).padStart(12, '0'); return at(b); }, () => ({ bad: STOP, builds: [] })); assert.equal(r.verdict, 'open');
// the site down: red
r = await run(() => at(null, null, false), () => ({ bad: ['request ERR_FAILED'] }), 2, 40); assert.equal(r.verdict, 'failed');
console.log('test-live-tries ok');
