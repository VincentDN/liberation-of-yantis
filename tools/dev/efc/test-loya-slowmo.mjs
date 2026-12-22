// LoYa slow-mo on T (78-efc-slowmo.js): a ranked rebel perk that runs on a charge bar (Vincent, 22 Dec). T starts it, T again stops it and
// keeps the rest, it stops by itself when empty and refills while off. Rank 1 0.8x, 2 s bar, 35 s to refill; rank 2 0.65x 3 s / 28 s;
// rank 3 0.5x 4 s / 22 s; no perk = rank 1 (EFC_SLOWMO_BASE). The bar shows only while it is not full.
import { openGame } from './harness.mjs';

const fails = [];
const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
await page.evaluate(() => { window.requestAnimationFrame = () => 0; }); // the test steps the clock itself
const ranks = { 1: [0.8, 2, 35], 2: [0.65, 3, 28], 3: [0.5, 4, 22] };
for (const rank of [0, 1, 2, 3]) {
  const r = await page.evaluate((rank) => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true;
    if (MATCH.state !== 'menu') toMenu('main');
    efcCall('loya:start', { op: { id: 'op' + rank, map: 'claudov', op: 'depot', seed: 7, rebel: { name: 'Teo', perks: { slowmo: rank } } } });
    LOCK.fallback = true; startMatch({});
    for (const e of entities) if (!e.isPlayer) e.off = true;
    const tick = (s) => { const t0 = MATCH.time; for (let i = 0; i < Math.round(s * 30); i++) { PL.ent.health = 100; matchTick(1 / 30, false); } return MATCH.time - t0; };
    const T = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyT', bubbles: true }));
    const charge = () => efcCall('slowmo:perk').charge, shown = () => !!EFC_SLOWMO.bar && !EFC_SLOWMO.bar.hidden;
    tick(1);
    const o = { rank: efcCall('slowmo:perk').rank, full: charge(), shownFull: shown() };
    // two bursts from one bar
    T(); tick(0.5); o.shownBurst = shown(); T(); o.offAtOnce = !EFC_SLOWMO.on; o.afterBurst = charge();
    tick(1); o.refilled = charge() - o.afterBurst; o.speedBetween = tick(0.2) / 0.2;
    T(); o.second = EFC_SLOWMO.on; tick(0.5); o.slow = tick(0.5) / 0.5;
    // to the end: stops by itself
    tick(charge() + 0.1); o.emptyOff = !EFC_SLOWMO.on; o.empty = charge();
    T(); o.blocked = !EFC_SLOWMO.on; tick(1); o.after = tick(1);
    tick(EFC_SLOWMO_RANKS[o.rank].refill / 2 - 2); o.half = charge();
    tick(EFC_SLOWMO_RANKS[o.rank].refill / 2 + 1); o.fullAgain = charge(); o.shownEnd = shown();
    efcRaidEnd('mia', 0); tick(0.2); efcSumLeave('hideout');
    return o;
  }, rank);
  console.log(JSON.stringify(r));
  const want = Math.max(1, rank), [f, d, c] = ranks[want]; // a rebel without the perk still has rank 1 (core, 9 Dec)
  const near = (a, b, e) => Math.abs(a - b) <= e, ok = (v, m) => { if (!v) fails.push(`rank ${rank}: ${m}`); };
  ok(r.rank === want, `perk rank read as ${r.rank}, want ${want}`);
  ok(r.full === d && !r.shownFull, 'starts full, with no bar on screen');
  ok(r.shownBurst, 'the bar shows during a burst');
  ok(r.offAtOnce && near(r.afterBurst, d - 0.5, 0.01), `T again stops it and keeps the rest (${r.afterBurst})`);
  ok(near(r.refilled, d / c, 0.01), `refills between bursts (${r.refilled})`);
  ok(near(r.speedBetween, 1, 1e-3), 'full speed between bursts');
  ok(r.second && near(r.slow, f, 0.02), `second burst from the same bar at ${f}x (${r.slow})`);
  ok(r.emptyOff && r.empty < 0.05, 'stops by itself when empty');
  ok(r.blocked, 'T does nothing on an empty bar');
  ok(near(r.after, 1, 1e-3), 'full speed after the bar ran out');
  ok(near(r.half, d / 2, d * 0.05), `half full after half the refill time (${r.half})`);
  ok(r.fullAgain === d && !r.shownEnd, 'full again, bar gone');
}
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 5));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-slowmo ok');
