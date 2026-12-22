// STEADY AIM test (A1-A2, 76d-efc-steady-aim.js): Shift while aiming holds the breath (steady, zoom, drain), Shift at the hip still
// sprints, running out winds the aim until a release, and the Settings switches turn it off. No rendering.
// node tools/dev/efc/test-steady-aim.mjs   (needs a build: python3 build.py)
import { openGame, startSolo, simRun } from './harness.mjs';

let fails = 0;
const ok = (cond, msg, extra) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!cond) fails++; };
const { browser, page, errors } = await openGame({ settings: { map: 'claudov' }, browser: await (await import('./harness.mjs')).launchEfcBrowser(['--mute-audio', '--autoplay-policy=no-user-gesture-required']) });
try {
  await startSolo(page);
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; }); // only simRun moves the game: it stands still while the mix checks wait
  await page.evaluate(() => { try { initAudio(); } catch (e) { /* no audio: the mix checks below are skipped */ } });
  await simRun(page, 2);
  // keep the player alive and alone, standing still
  const freeze = 'PL.ent.health = 100; for (const b of entities) if (b !== PL.ent) b.alive = false;';
  const st = () => page.evaluate(() => ({ breath: PL.breath, holding: PL.holding, k: EFC_STEADY.k, ads: VM.ads, sprint: PL.sprinting, fov: camera.fov,
    sway: efcSteadySway(false), zoom: efcSteadyFov(), snd: EFC_STEADY_SND.last, focus: EFC_STEADY_SND.focus,
    lp: EFC_STEADY_SND.nodes ? EFC_STEADY_SND.nodes.lp.frequency.value : null, au: !!AU.ready, out: EFC_STEADY.out, aimed: EFC_STEADY.aimed }));

  // The filter eases on the audio clock, which falls behind the simulated seconds (further on a slow machine): wait for where it ends up
  const lpReaches = (below, hz) => page.waitForFunction(([below, hz]) => { const v = EFC_STEADY_SND.nodes.lp.frequency.value; return below ? v < hz : v > hz; }, [below, hz], { timeout: 30000, polling: 50 })
    .then(() => true, () => false);

  // aim, no Shift: drift on, no hold
  await page.evaluate(() => { PL.adsWant = true; KEYS.ShiftLeft = false; });
  await simRun(page, 1.5, freeze);
  const aim = await st();
  ok(aim.aimed && aim.ads > 0.9, 'aiming down sights', aim);
  ok(aim.sway > 0.3 && !aim.holding, 'iron sight drift without the hold', aim.sway);

  // Shift while aiming: holds, steadies, zooms, no sprint
  await page.evaluate(() => { KEYS.ShiftLeft = true; KEYS.KeyW = true; });
  await simRun(page, 1, freeze);
  const hold = await st();
  ok(hold.holding && hold.k > 0.9, 'Shift while aiming holds the breath', hold);
  ok(!hold.sprint, 'no sprint while aiming with Shift down', hold.sprint);
  ok(hold.sway < aim.sway * 0.2, 'drift calmed by the hold', { before: aim.sway, after: hold.sway });
  ok(hold.fov < aim.fov * 0.9, 'view zooms in', { before: aim.fov, after: hold.fov });
  ok(hold.breath < 0.8 && hold.breath > 0.6, 'breath drains (4 s per breath)', hold.breath);
  ok(hold.snd === 'in' && hold.focus === 1, 'inhale and focus mix on hold', { snd: hold.snd, focus: hold.focus });
  if (hold.au) ok(await lpReaches(true, 3000), 'world low-pass closes while holding', (await st()).lp); else console.log('SKIP audio context not running');

  // run it out: winded, no hold until Shift is let go
  await simRun(page, 3.5, freeze);
  const out = await st();
  ok(out.out && !out.holding, 'breath runs out and the hold stops', out);
  ok(out.sway > aim.sway, 'winded aim drifts harder', { normal: aim.sway, winded: out.sway });
  ok(out.snd === 'gasp' && out.focus === 0, 'gasp when the breath runs out, focus released', { snd: out.snd, focus: out.focus });
  if (out.au) ok(await lpReaches(false, 15000), 'world low-pass opens again', (await st()).lp);
  await simRun(page, 1.5, freeze);
  ok(!(await st()).holding, 'no new hold while Shift stays down');
  await page.evaluate(() => { KEYS.ShiftLeft = false; });
  await simRun(page, 0.5, freeze);
  await page.evaluate(() => { KEYS.ShiftLeft = true; });
  await simRun(page, 0.3, freeze);
  ok((await st()).holding, 'hold again after a release once some breath is back');
  await page.evaluate(() => { KEYS.ShiftLeft = false; });
  await simRun(page, 0.2, freeze);
  ok((await st()).snd === 'out', 'exhale on release');
  ok(await page.evaluate(() => efcGunVolume() === 0.5), 'gunshot volume at 50 % by default');

  // wounded: no breathing loop (Vincent, 11 Dec)
  const bodyReady = await page.evaluate(async () => { EFC_WOUND.breathOn = !!globalThis.EFC_T_ON; try { await sfxLoad('realism_body'); } catch (e) { /* offline pack */ } return efcWoundReady(); });
  ok(bodyReady, 'wound sound pack loaded (so the next check means something)');
  await simRun(page, 1, 'PL.ent.health = 20;');
  ok(await page.evaluate(() => EFC_WOUND.breath === null && PL.ent.health < 60), 'no wounded breathing loop below 60 health');
  // hip: Shift sprints
  await page.evaluate(() => { PL.adsWant = false; KEYS.ShiftLeft = true; KEYS.KeyW = true; });
  await simRun(page, 1.5, 'PL.ent.health = 100;');
  const hip = await st();
  ok(hip.sprint && !hip.holding, 'Shift at the hip sprints', hip);

  // Settings off: no drift on irons, no hold, no zoom
  await page.evaluate(() => { KEYS.KeyW = false; KEYS.ShiftLeft = false; Settings.efcSteadyAim = false; PL.adsWant = true; });
  await simRun(page, 1.5, freeze);
  await page.evaluate(() => { KEYS.ShiftLeft = true; });
  await simRun(page, 0.8, freeze);
  const off = await st();
  ok(!off.holding && off.sway === 0 && off.zoom === 1, 'Steady aim off: engine behaviour (scopes only)', off);
} finally {
  ok(!errors.length, 'no page errors', errors.slice(0, 3));
  await browser.close();
}
console.log(fails ? `${fails} FAILED` : 'ALL PASS');
process.exit(fails ? 1 : 0);
