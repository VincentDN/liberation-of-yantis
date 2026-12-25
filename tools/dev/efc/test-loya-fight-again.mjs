// LoYa: "Fight again" after a large battle (99zz, EFC_C2_AHEAD): the next battle's worker comes up while the summary shows, the same battle takes it over and both sides
// start the same; choosing another battle, or an operation that is not the very same, lets it go. Run after python3 build.py: node tools/dev/efc/test-loya-fight-again.mjs
import { openGame } from './harness.mjs';
let bad = 0; const ok = (c, t, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + t, c ? '' : JSON.stringify(x).slice(0, 600)); if (!c) bad++; };
const { browser, page, errors } = await openGame({ noMap: true, w: 320, h: 180 });
const until = (f, secs = 120) => page.waitForFunction(f, null, { timeout: secs * 1000, polling: 200 });
const fall = async () => { // you are killed, the summary shows
  await page.waitForTimeout(1000); await page.evaluate(() => { EFC.cfg.downedOff = true; for (let i = 0; i < 60 && !EFC_LOYA_RAID.result; i++) { PL.ent.protT = 0; applyDamage(PL.ent, 9999, entities.find((b) => b.squad === 'w'), 'test'); for (let k = 0; k < 60 && !EFC_LOYA_RAID.result; k++) matchTick(1 / 30, false); } });
  await until(() => EFC_SUM.s && EFC_C2_AHEAD.C, 30);
};
const state = () => page.evaluate(() => ({ live: EFC_CORE2.live, fail: EFC_C2P.fail, diff: (EFC_C2P.diff || ['not compared']).slice(0, 4), used: EFC_C2_AHEAD.used, ahead: !!EFC_C2_AHEAD.C, op: EFC_LOYA_RAID.op.id, steps: EFC_C2P.stats.steps }));
try {
  await page.evaluate(() => {
    const gl = renderer.getContext(); for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer', 'generateMipmap']) gl[n] = () => {};
    window.MADE = []; const W = window.Worker; window.Worker = function (...a) { const w = new W(...a), end = w.terminate.bind(w); w.terminate = () => { w.gone = true; end(); }; if (/core2/.test(String(a[0]))) MADE.push(w); return w; };
    LOCK.fallback = true; EFC_CORE2.on = true; EFC_CORE2.wait = 170000; efcBattleStart('suburbs', 'heavy');
  });
  await until(() => MATCH.state === 'playing' && EFC_CORE2.live); const a = await state(); ok(!a.ahead && a.used === 0, 'nothing ahead during a battle', a);
  await fall(); ok(await page.evaluate(() => EFC_C2_AHEAD.C.w !== EFC_C2P.w && !EFC_C2P.w.gone), 'the battle behind the summary keeps its own');
  const other = await page.evaluate(() => { const A = EFC_C2_AHEAD, keep = [A.C, A.op], job = structuredClone(A.C.job); job.op.seed++; const fake = { ...A.C, w: { terminate() { window.LET = true; } } }; A.C = fake; const r = efcC2AheadTake(job); [A.C, A.op] = keep; return [r, window.LET]; });
  ok(other[0] === null && other[1], 'another operation does not get it', other);
  await until(() => EFC_C2_AHEAD.C && EFC_C2_AHEAD.C.held.some((m) => m.k === 'ready'));
  await page.evaluate(() => { window.CLICK = performance.now(); $('efcSumAgain').click(); }); await until(() => MATCH.state === 'playing' && EFC_CORE2.live && !EFC_SUM.s); await page.waitForTimeout(1500);
  const b = await state(), made = await page.evaluate(() => MADE.map((w) => !!w.gone)); ok(b.used === 1 && b.live && !b.fail && b.op !== a.op, 'the same battle again, with the worker that was ready', b);
  ok(!b.diff.length, 'both sides started the same', b.diff); ok(b.steps > a.steps + 5, 'and it plays', [a.steps, b.steps]); ok(made.length === 2 && made[0] && !made[1], 'two workers made, the first is gone', made);
  await fall(); await page.evaluate(() => $('efcSumHide').click()); await until(() => MATCH.state === 'menu' && !EFC_BATTLE.on, 30); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !EFC_C2_AHEAD.C && MADE.length === 3 && MADE.every((w) => w.gone)), 'choosing another battle: no worker is left', await page.evaluate(() => MADE.map((w) => !!w.gone)));
  ok(!errors.length, 'no errors', errors.slice(0, 2));
} finally { await browser.close(); }
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
