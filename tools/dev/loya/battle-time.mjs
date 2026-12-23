// LoYa: how a large test battle (99z) goes without a player: who is left every 20 s of game time, and what the logic costs.
// node battle-time.mjs <battle> [size] [seconds]   env TUNE='{"tough":2}' (EFC_BATTLE_FIGHT), HZ=60 steps a second (30). The player stands where he started, unhurt, with his four.
import { openGame } from '../efc/harness.mjs';
const [id, size = 'large', secs = '240'] = process.argv.slice(2), { browser, page, errors } = await openGame({ noMap: true });
await page.evaluate(([id, size, tune]) => { LOCK.fallback = true; Object.assign(EFC_BATTLE_FIGHT, tune); efcBattleStart(id, size); }, [id, size, JSON.parse(process.env.TUNE || '{}')]);
await page.waitForFunction(() => MATCH.state === 'playing', null, { timeout: 300000, polling: 300 });
const r = await page.evaluate(([secs, hz]) => {
  EFC_DEV.health = true; if (efcConvoyMap()) EFC_AMB.goAt = 0; const out = []; let ms = 0, n = 0, worst = 0;
  for (let i = 0; i <= secs * hz && MATCH.state === 'playing' && !EFC_LOYA_RAID.result; i++) {
    if (i % (20 * hz) === 0) {  const E = efcCall('esc:level'); out.push([MATCH.time | 0, 'rebels', EFC_ALLY.on.filter((b) => b.alive).length, 'foes', efcBattleFoes().length, 'fallen', EFC_BATTLE_FIGHT.fallen, 'fresh', EFC_BATTLE_FIGHT.fresh, 'to come', EFC_DEF.on ? efcDefLeft() - efcBattleFoes().length : efcBattleToCome(), 'hq', E.tier, E.squads, E.mortars, E.drones, 'ms', +(ms / Math.max(1, n)).toFixed(1), EFC_DEF.on ? EFC_DEF.phase : ''].join(' ')); ms = n = 0; }
    const a = performance.now(); matchTick(1 / hz, false); const d = performance.now() - a; ms += d; n++; worst = Math.max(worst, d);
  }
  return { out, worst: Math.round(worst), end: EFC_LOYA_RAID.result && $('efcSumTitle').textContent };
}, [+secs, +(process.env.HZ || 30)]);
console.log(id, size, r.end || 'still on', 'slowest step', r.worst, 'ms\n' + r.out.join('\n')); if (errors.length) console.log(errors.slice(0, 3)); await browser.close();
