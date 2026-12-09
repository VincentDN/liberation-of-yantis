// LoYa fix F2: slow-mo on T is a ranked rebel perk (rank 1 0.8x 2 s / 35 s, rank 2 0.65x 3 s / 28 s, rank 3 0.5x 4 s / 22 s, no perk = rank 1, the demo base EFC_SLOWMO_BASE).
import { openGame } from './harness.mjs';

const fails = [];
const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
const ranks = { 1: [0.8, 2, 35], 2: [0.65, 3, 28], 3: [0.5, 4, 22] };
for (const rank of [0, 1, 2, 3]) {
  const r = await page.evaluate((rank) => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true;
    if (MATCH.state !== 'menu') toMenu('main');
    efcCall('loya:start', { op: { id: 'op' + rank, map: 'claudov', op: 'depot', seed: 7, rebel: { name: 'Teo', perks: { slowmo: rank } } } });
    LOCK.fallback = true; startMatch({});
    const tick = (s) => { const t0 = MATCH.time; for (let i = 0; i < Math.round(s * 30); i++) matchTick(1 / 30, false); return MATCH.time - t0; };
    tick(1);
    const T = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyT', bubbles: true }));
    T(); tick(0.5);
    const slow = tick(1); // one real second inside the burst
    const perk = efcCall('slowmo:perk');
    tick(5); // burst over, ramp back
    const after = tick(1);
    const coolLeft = efcCall('slowmo:perk').cool;
    T(); tick(0.2); const blocked = EFC_SLOWMO.on; // on cooldown: nothing
    tick(coolLeft + 0.5); T(); tick(0.5); const again = EFC_SLOWMO.on;
    efcRaidEnd('mia', 0); tick(0.2); efcSumLeave('hideout');
    return { rank: perk.rank, slow, after, coolLeft, blocked, again };
  }, rank);
  console.log(JSON.stringify(r));
  const want = Math.max(1, rank); // a rebel without the perk still has rank 1 (core, 9 Dec)
  if (r.rank !== want) fails.push(`rank ${rank}: perk rank read as ${r.rank}, want ${want}`);
  const [f, d, c] = ranks[want];
  if (Math.abs(r.slow - f) > 0.02) fails.push(`rank ${rank}: speed ${r.slow}, want ${f}`);
  if (Math.abs(r.after - 1) > 1e-3) fails.push(`rank ${rank}: burst did not end after ${d} s`);
  if (Math.abs(r.coolLeft - (c - (6.5 - d) + 0)) > 1.2) fails.push(`rank ${rank}: cooldown left ${r.coolLeft}, want about ${c - (6.5 - d)}`);
  if (r.blocked) fails.push(`rank ${rank}: T worked during the cooldown`);
  if (!r.again) fails.push(`rank ${rank}: T did not work after the cooldown`);
}
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 5));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-slowmo ok');
