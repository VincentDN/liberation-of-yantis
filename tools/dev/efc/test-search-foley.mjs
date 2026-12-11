// Search foley (src/efc/81c-efc-loya-search-foley.js): holding F on a container plays a start cue, rummage beats by container kind,
// then a settle on open or a fade on cancel. Run: node tools/dev/efc/test-search-foley.mjs (after python3 build.py)
import { openGame, launchEfcBrowser } from './harness.mjs';

let failed = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) failed++; };
const browser = await launchEfcBrowser(['--autoplay-policy=no-user-gesture-required', '--mute-audio']);
const { page, errors } = await openGame({ browser });
const R = await page.evaluate(async () => {
  initAudio(); sfxLoad('handling');
  for (let i = 0; i < 300 && !(sfxReady('inventory_foley') && sfxReady('handling')); i++) { efcInvFoleyLoad(); await new Promise((r) => setTimeout(r, 100)); }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const run = async (kind, need, finish) => {
    EFC_SND.log = []; EFC_UIR.panel = null;
    EFC_UIR.near = { id: 'c-' + kind, kind };
    const H = EFC_UIR.hold = { id: 'c-' + kind, t: 0, need };
    const t0 = performance.now();
    while (performance.now() - t0 < need * 1000) { H.t = (performance.now() - t0) / 1000; efcSrchfTick(); await wait(30); }
    EFC_UIR.hold = null; if (finish) EFC_UIR.panel = 'loot';
    efcSrchfTick(); EFC_UIR.panel = null;
    return EFC_SND.log.map((l) => l.id);
  };
  return { crate: await run('crate', 2, true), bag: await run('bag', 1.5, false), body: await run('body', 2, true), drop: await run('drop', 0.3, true),
    idle: (EFC_SND.log = [], efcSrchfTick(), EFC_SND.log.length) };
});
ok(R.crate[0] === 'hf_clunk' && R.crate.length >= 7, 'crate: lid then rummage ' + R.crate.length + ' ' + R.crate.join(','));
ok(R.crate.at(-1) === 'invf_metal_place', 'crate: settles when the panel opens');
ok(R.crate.slice(1).every((b, i, a) => !i || b !== a[i - 1]), 'crate: no bank twice in a row');
ok(R.bag[0] === 'hf_ratchet' && R.bag.some((b) => b.startsWith('invf_fabric')), 'bag: zip then fabric ' + R.bag.join(','));
ok(R.bag.at(-1) === 'invf_fabric_place', 'bag: cancel lets the flap settle');
ok(R.body.includes('invf_fabric_pick') && !R.body.includes('hf_clunk'), 'body: cloth and kit, no lid ' + R.body.join(','));
ok(R.drop.length === 1, 'drop: one grab ' + R.drop.join(','));
ok(R.idle === 0, 'no sound without a hold');
ok(!errors.length, 'no page errors ' + errors.slice(0, 3).join(' | '));
await browser.close();
console.log(failed ? failed + ' failed' : 'all passed');
process.exit(failed ? 1 : 0);
