// Marching on the island map (G43): verifies moveTo, pause/play clock coupling, sea refusal, mid-march rerouting,
// reload persistence mid-march, and dialog blocking map orders.
// Usage: python3 build.py; node tools/dev/island/test-travel.mjs [dist]   Headless and muted.
import assert from 'node:assert/strict';
import path from 'node:path';
import {createRequire} from 'node:module';
import {KEY, first} from './island-saves.mjs';
import {serve} from '../efc/loya-screens-lib.mjs';

const DEST_A = {x: -224, z: -204}; // short march from lithia (~3.3 h)
const DEST_B = {x: -110, z: -230}; // longer march east toward vrisi (~25 h)
const DEST_C = {x: -194, z: -120}; // south toward oros-camp (~10 h)
const SEA = {x: -480, z: -480}; // open sea

const {chromium} = createRequire(import.meta.url)('playwright');
const srv = await serve(path.resolve(process.argv[2] || 'dist'));
const browser = await chromium.launch({
  executablePath: process.env.EFC_CHROMIUM || undefined,
  args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const errs = [];
const ready = page =>
  page.waitForFunction(() => window.PARP_MAP?.ready && document.querySelector('#loading').hidden, null, {timeout: 90000});

try {
  const page = await browser.newPage({viewport: {width: 1280, height: 720}, reducedMotion: 'reduce'});
  page.setDefaultTimeout(90000);
  page.on('pageerror', e => errs.push(e.message));

  const seed = first();
  seed.world.clock.speed = 0;
  seed.world.party = {x: -240, z: -190, route: null}; // lithia
  await page.addInitScript(
    ([k, v]) => {
      if (!sessionStorage.getItem('in')) {
        sessionStorage.setItem('in', '1');
        localStorage.setItem(k, v);
      }
    },
    [KEY, JSON.stringify(seed)],
  );
  await page.goto(`${srv.url}/island.html`);
  await ready(page);

  const snap = () =>
    page.evaluate(() => {
      const t = window.PARP_MAP.travel;
      const c = t.campaign.world.clock;
      return {
        x: t.party.x,
        z: t.party.z,
        route: t.party.route ? {leg: t.party.route.leg, start: t.party.route.points[0], end: t.party.route.points.at(-1)} : null,
        day: c.day,
        hour: c.hour,
        totalHours: c.day * 24 + c.hour,
        toast: document.querySelector('#toast')?.textContent || '',
      };
    });

  // 1. Order starts a march (and starts the clock if paused); paused, the band stands still; Play arrives and clock moves on by route hours.
  const orderA = await page.evaluate(d => {
    const r = window.PARP_MAP.travel.moveTo(d.x, d.z);
    const clockText = document.querySelector('#clock-state')?.textContent || '';
    window.PARP_MAP.setSpeed(0);
    return {r, clockText};
  }, DEST_A);
  assert.ok(orderA.r && orderA.r.time > 0, 'moveTo returns route with positive hours');
  assert.match(orderA.clockText, /^Running/, 'march order starts the clock');
  const a0 = await snap();
  assert.ok(a0.route, 'party has a route after moveTo');
  assert.match(a0.toast, /Marching to .* province/);

  await page.waitForTimeout(600);
  const aPaused = await snap();
  assert.equal(aPaused.x, a0.x, 'paused band does not move x');
  assert.equal(aPaused.z, a0.z, 'paused band does not move z');
  assert.equal(aPaused.totalHours, a0.totalHours, 'paused clock does not advance');

  await page.keyboard.press('3');
  await page.waitForFunction(() => !window.PARP_MAP.travel.party.route, null, {timeout: 90000});
  await page.evaluate(() => window.PARP_MAP.setSpeed(0));
  const aEnd = await snap();
  assert.ok(Math.hypot(aEnd.x - DEST_A.x, aEnd.z - DEST_A.z) < 6, `arrived near destA (${aEnd.x}, ${aEnd.z})`);
  const expectedHours = orderA.r.time * 0.6; // findPath().time is map seconds at speed 1; travel.js HOURS_PER_SECOND = 0.6
  assert.ok(
    Math.abs(aEnd.totalHours - a0.totalHours - expectedHours) < 0.5,
    `clock moved by route time (delta=${(aEnd.totalHours - a0.totalHours).toFixed(2)}, expected=${expectedHours.toFixed(2)})`,
  );

  // 2. Order onto open sea is refused, band does not move.
  const seaRes = await page.evaluate(d => window.PARP_MAP.travel.moveTo(d.x, d.z), SEA);
  assert.equal(seaRes, null, 'sea order returns null');
  const afterSea = await snap();
  assert.equal(afterSea.route, null, 'sea order sets no route');
  assert.equal(afterSea.toast, 'There is no way there: open sea.');
  assert.equal(afterSea.x, aEnd.x);
  assert.equal(afterSea.z, aEnd.z);

  // 3. New order during a march replaces the old one from where the band stands.
  const orderB = await page.evaluate(d => {
    const r = window.PARP_MAP.travel.moveTo(d.x, d.z);
    window.PARP_MAP.setSpeed(3);
    return r;
  }, DEST_B);
  assert.ok(orderB && orderB.time > 10, 'long march toward destB');
  await page.waitForFunction(
    ([sx, sz]) => {
      const p = window.PARP_MAP.travel.party;
      return p.route && Math.hypot(p.x - sx, p.z - sz) >= 6;
    },
    [aEnd.x, aEnd.z],
    {timeout: 90000},
  );
  await page.evaluate(() => window.PARP_MAP.setSpeed(0));
  const mid = await snap();
  assert.ok(mid.route, 'still marching before reroute');

  const orderC = await page.evaluate(d => {
    const r = window.PARP_MAP.travel.moveTo(d.x, d.z);
    window.PARP_MAP.setSpeed(0);
    return r;
  }, DEST_C);
  assert.ok(orderC && orderC.time > 2, 'reroute to destC succeeds');
  const rerouted = await snap();
  assert.ok(rerouted.route, 'route active after reroute');
  assert.ok(Math.hypot(rerouted.route.start.x - mid.x, rerouted.route.start.z - mid.z) < 5, 'new route starts where band stands');
  assert.ok(Math.hypot(rerouted.route.end.x - DEST_C.x, rerouted.route.end.z - DEST_C.z) < 6, 'new route ends near destC');
  assert.ok(Math.hypot(rerouted.route.end.x - DEST_B.x, rerouted.route.end.z - DEST_B.z) > 20, 'old destB replaced');

  // 4. Reload during a march preserves position, hour, and route ahead.
  await page.evaluate(() => window.PARP_MAP.travel.save());
  await page.reload({waitUntil: 'domcontentloaded'});
  await ready(page);
  const reloaded = await snap();
  assert.ok(Math.hypot(reloaded.x - rerouted.x, reloaded.z - rerouted.z) < 0.2, 'position kept after reload');
  assert.equal(reloaded.day, rerouted.day, 'day kept after reload');
  assert.ok(Math.abs(reloaded.hour - rerouted.hour) < 0.05, 'hour kept after reload');
  assert.ok(reloaded.route, 'route kept after reload');
  assert.ok(
    Math.hypot(reloaded.route.end.x - rerouted.route.end.x, reloaded.route.end.z - rerouted.route.end.z) < 0.5,
    'route destination kept after reload',
  );

  // 5. No order is taken while a dialog is open.
  await page.evaluate(() => {
    window.PARP_MAP.setSpeed(0);
    window.PARP_MAP.travel.stop();
  });
  assert.equal((await snap()).route, null);
  await page.keyboard.press('p');
  await page.waitForSelector('.band-panel:not([hidden])');
  await page.mouse.click(40, 360);
  await page.mouse.click(640, 220);
  await page.waitForTimeout(200);
  assert.equal((await snap()).route, null, 'clicks while band-panel is open issue no march order');

  assert.deepEqual(errs, [], 'no page errors');
  console.log('ok   travel: march/pause/play clock, sea refusal, reroute, reload mid-march, dialog blocks clicks');
} finally {
  await browser.close();
  srv.close();
}
