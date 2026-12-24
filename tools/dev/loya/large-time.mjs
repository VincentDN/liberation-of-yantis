// LoYa: how a large battle of the campaign (SC7) goes without a player: who is left every 30 s of game time. As battle-time.mjs, from the island's own operation.
// node tools/dev/loya/large-time.mjs <city|fort|hold|column> [district] [seconds]   env TUNE='{"tough":2}' (EFC_BATTLE_FIGHT), CORE2=0 (at most Large)
import { openGame } from '../efc/harness.mjs';
import { sendOff } from '../efc/large-ops.mjs';
const [kind, district = '', secs = '240'] = process.argv.slice(2), { op } = sendOff(kind, district || undefined), { browser, page, errors } = await openGame({ noMap: true });
await page.evaluate(([op, tune, core2]) => { EFC.loya.test = true; LOCK.fallback = true; efcLargeWeak = () => false; EFC_LARGE.core2 = () => core2; Object.assign(EFC_BATTLE_FIGHT, tune); op.map = efcLoyaMissionMap(op) || op.map; efcCall('loya:start', { op, rebel: op.rebel }); }, [op, JSON.parse(process.env.TUNE || '{}'), process.env.CORE2 !== '0']); // eslint-disable-line no-undef
await page.waitForFunction(() => MATCH.state === 'playing', null, { timeout: 300000, polling: 300 });
const r = await page.evaluate((secs) => {
  EFC_DEV.health = true; if (efcConvoyMap()) EFC_AMB.goAt = 0; const out = [];
  for (let i = 0; i <= secs * 30 && MATCH.state === 'playing' && !EFC_LOYA_RAID.result; i++) {
    if (i % 900 === 0) out.push(`${MATCH.time | 0} s: rebels ${EFC_ALLY.on.filter((b) => b.alive).length} + ${EFC_BATTLE_FIGHT.fresh}, foes ${efcBattleFoes().length} + ${EFC_DEF.on ? '' : efcBattleToCome()}, down ${EFC_BATTLE_FIGHT.lost} / ${EFC_BATTLE_FIGHT.fallen}${EFC_DEF.on ? ' ' + EFC_DEF.phase : ''}`);
    matchTick(1 / 30, false);
  }
  return { map: MAPL.id, out };
}, +secs);
console.log(kind, district, r.map, '\n  ' + r.out.join('\n  ')); if (errors.length) console.log(errors.slice(0, 3)); await browser.close();
