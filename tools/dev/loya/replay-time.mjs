// LoYa: how long a large test battle (99z) takes to come up, and the same battle again after its summary ("Fight again"). Headless, muted, nothing drawn; on the
// processor only, so compare builds in turns, never with a PC. node tools/dev/loya/replay-time.mjs [battle=crossroads] [size=huge] [agains=2]
// env READ=ms the summary is looked at (4000), DIST=another build's dist, CORE2=0 (everything on one core), AHEAD=0 (no worker started while the summary shows). Prints for each: ms from the click to the first picture, and what
// the second core did (ms since it began: menu, models, map, all).
import path from 'node:path'; import { pathToFileURL } from 'node:url';
if (process.env.DIST) process.env.EFC_TEST_URL = pathToFileURL(path.resolve(process.env.DIST, 'index.html')).href;
const { openGame, launchEfcBrowser } = await import('../efc/harness.mjs');
const [id = 'crossroads', size = 'huge', n = '2'] = process.argv.slice(2), READ = +(process.env.READ || 4000);
const { browser, page, errors } = await openGame({ noMap: true, w: 320, h: 180, browser: await launchEfcBrowser(['--mute-audio', '--allow-file-access-from-files']), settings: { quality: 'high' } });
try {
  await page.evaluate(([c2, off]) => {
    const gl = renderer.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer', 'generateMipmap']) gl[k] = () => {};
    LOCK.fallback = true; EFC_CORE2.on = !c2; EFC_CORE2.wait = 170000; window.T0 = 0; window.SEEN = null;
    const f = frame; frame = function (...a) { const live = MATCH.state === 'playing' && !EFC_LOYA_RAID.result, r = f.apply(this, a); if (live && T0 && !SEEN) SEEN = Math.round(performance.now() - T0); return r; }; // eslint-disable-line no-global-assign
  if (typeof EFC_C2_AHEAD !== 'undefined') EFC_C2_AHEAD.off = off;
  }, [process.env.CORE2 === '0', process.env.AHEAD === '0']);
  const up = async (what) => {
    await page.waitForFunction(() => SEEN, null, { timeout: 170000, polling: 100 });
    const r = await page.evaluate(() => ({ ms: SEEN, live: EFC_CORE2.live, fail: EFC_C2P.fail, diff: (EFC_C2P.diff || []).length, core: EFC_C2P.info && { ms: EFC_C2P.info.ms, ...EFC_C2P.info.took }, men: entities.filter((e) => !e.off).length, used: typeof EFC_C2_AHEAD !== 'undefined' ? EFC_C2_AHEAD.used : 0 }));
    console.log(what.padEnd(8), JSON.stringify(r));
  };
  await page.evaluate(([i, s]) => { T0 = performance.now(); efcBattleStart(i, s); }, [id, size]); await up('first');
  for (let k = 0; k < +n; k++) {
    await page.waitForTimeout(3000); const st = await page.evaluate(() => EFC_C2P.stats.steps);
    await page.evaluate(() => { EFC.cfg.downedOff = true; for (let i = 0; i < 60 && !EFC_LOYA_RAID.result; i++) { PL.ent.protT = 0; applyDamage(PL.ent, 9999, entities.find((b) => b.squad === 'w'), 'test'); for (let q = 0; q < 60 && !EFC_LOYA_RAID.result; q++) matchTick(1 / 30, false); } });
    await page.waitForFunction(() => EFC_SUM.s, null, { timeout: 30000, polling: 100 }); await page.waitForTimeout(READ); console.log('         steps in 3 s', st, 'and at the summary: live', await page.evaluate(() => [EFC_CORE2.live, EFC_C2P.fail].join(' ')));
    await page.evaluate(() => { SEEN = null; T0 = performance.now(); $('efcSumAgain').click(); }); await up('again');
  }
  if (errors.length) console.log(errors.length, errors[0]);
} finally { await browser.close(); }
