// Map ownership, aftermath, and sight-ring markers (G44): complements test-freedom.mjs (totals) and test-districts.mjs (near/far).
// Checks: freedom flag/pole/cloth instance matrices around Agia Marina (freed -> retaken -> freed again),
// Yantov district name uniqueness and .free ownership toggling, aftermathLook/pruneAftermath and old-save pruning,
// and sight rings for the band and active hunter columns.
// Usage: python3 build.py; node tools/dev/island/test-map-marks.mjs [dist]   Headless and muted.
import './pp.mjs';
import assert from 'node:assert/strict';
import path from 'node:path';
import {createRequire} from 'node:module';
import {KEY, first, hunted} from './island-saves.mjs';
import {serve} from '../efc/loya-screens-lib.mjs';

const {DISTRICTS} = await import('pp/loya/districts.js');
const {SMOKE_HOURS, AFTERMATH_HOURS, aftermathLook, pruneAftermath, isGone} = await import('pp/shared/campaign/contacts.js');
const {isOut, sentTo} = await import('pp/shared/campaign/hunt.js');

// 1. Pure aftermath rules: smoke thins over 2 days (48 h), wrecks/scorch over 2 weeks (336 h), old marks pruned.
{
  assert.equal(SMOKE_HOURS, 48);
  assert.equal(AFTERMATH_HOURS, 14 * 24);
  const c = {world: {clock: {day: 20, hour: 10}, aftermath: []}};
  const atAge = h => {
    const total = c.world.clock.day * 24 + c.world.clock.hour - h;
    return {id: `m-${h}`, kind: 'wreck', x: 0, z: 0, day: Math.floor(total / 24), hour: total % 24};
  };
  assert.deepEqual(aftermathLook(c, atAge(0)), {smoke: 1, remains: 1});
  assert.equal(aftermathLook(c, atAge(24)).smoke, 0.5);
  assert.equal(aftermathLook(c, atAge(48)).smoke, 0);
  assert.equal(aftermathLook(c, atAge(7 * 24)).remains, 0.5);
  assert.equal(aftermathLook(c, atAge(14 * 24)).remains, 0);

  c.world.aftermath = [atAge(0), atAge(335), atAge(336), atAge(400)];
  const kept = pruneAftermath(c);
  assert.deepEqual(kept.map(m => m.id), ['m-0', 'm-335']);
  assert.deepEqual(c.world.aftermath.map(m => m.id), ['m-0', 'm-335']);
}

const {chromium} = createRequire(import.meta.url)('playwright');
const srv = await serve(path.resolve(process.argv[2] || 'dist'));
const browser = await chromium.launch({
  executablePath: process.env.EFC_CHROMIUM || undefined,
  args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const errs = [];

async function openSave(save) {
  const page = await browser.newPage({viewport: {width: 1280, height: 720}, reducedMotion: 'reduce'});
  page.setDefaultTimeout(90000);
  page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(
    ([k, v]) => {
      if (!sessionStorage.getItem('in')) {
        sessionStorage.setItem('in', '1');
        localStorage.setItem(k, v);
      }
    },
    [KEY, JSON.stringify(save)],
  );
  await page.goto(`${srv.url}/island.html`);
  await page.waitForFunction(() => window.PARP_MAP?.ready && document.querySelector('#loading').hidden, null, {timeout: 90000});
  return page;
}

const freedomNear = (page, x, z, radius = 45) =>
  page.evaluate(
    ([tx, tz, r]) => {
      const [cloths, poles, doors] = window.PARP_MAP.freedom.group.children.filter(o => o.isInstancedMesh);
      const countNear = mesh => {
        const arr = mesh.instanceMatrix.array;
        let n = 0;
        for (let i = 0; i < mesh.count; i++) {
          const mx = arr[i * 16 + 12],
            mz = arr[i * 16 + 14];
          if (Math.hypot(mx - tx, mz - tz) <= r) n++;
        }
        return n;
      };
      return {cloths: countNear(cloths), poles: countNear(poles), doors: countNear(doors)};
    },
    [x, z, radius],
  );

const districtState = async page => {
  const n = await page.evaluate(() => {
    const m = window.PARP_MAP;
    m.travel.look(222, 156);
    Object.assign(m.cam, {tx: 222, tz: 156, td: 180, tyaw: 0, x: 222, z: 156, d: 180, yaw: 0});
    return m.performance.frames;
  });
  await page.waitForFunction(n => window.PARP_MAP.performance.frames >= n + 2, n, {timeout: 60000});
  return page.evaluate(() => {
    const els = [...document.querySelectorAll('.plate-district')];
    return {
      total: els.length,
      names: els.map(e => e.textContent),
      free: els.filter(e => e.classList.contains('free')).map(e => e.textContent).sort(),
    };
  });
};

const sightState = page =>
  page.evaluate(() => {
    const g = window.PARP_MAP.scene.getObjectByName('sight-rings');
    const vis = g.children.filter(o => o.visible).map(o => o.name);
    const band = vis.includes('sight-band');
    const hunters = vis
      .filter(n => n.startsWith('sight-') && n !== 'sight-band' && n !== 'sight-camp-hunt' && n !== 'sight-first-hour')
      .sort();
    return {band, hunters};
  });

try {
  // 2. Freedom flags/cloth instance matrices (freed -> retaken -> freed again) & district names/ownership.
  {
    const save = first();
    save.world.clock.speed = 0;
    save.world.settlements['agia-marina'] = {owner: 'resistance', garrison: 0, militia: 0};
    save.world.settlements.kastro = {owner: 'invader', districts: []};
    const page = await openSave(save);

    const freed1 = await freedomNear(page, -290, 0);
    assert.ok(freed1.cloths > 0, `expected flags in freed Agia Marina: ${JSON.stringify(freed1)}`);
    assert.equal(freed1.poles, freed1.cloths);
    assert.ok(freed1.doors > 0, `expected door cloth in freed Agia Marina: ${JSON.stringify(freed1)}`);

    const dist0 = await districtState(page);
    assert.equal(dist0.total, DISTRICTS.length);
    assert.equal(new Set(dist0.names).size, DISTRICTS.length, 'each district has one unique label');
    assert.deepEqual(dist0.free, []);

    await page.close();

    // Retake Agia Marina and free two Yantov districts; verify on a fresh page load.
    const page2 = await openSave(
      (() => {
        const s = first();
        s.world.clock.speed = 0;
        s.world.settlements['agia-marina'] = {owner: 'invader', garrison: 4, militia: 2};
        s.world.settlements.kastro = {owner: 'invader', districts: ['harbour', 'oldtown']};
        return s;
      })(),
    );
    const retaken = await freedomNear(page2, -290, 0);
    assert.deepEqual(retaken, {cloths: 0, poles: 0, doors: 0}, 'retaken Agia Marina clears flags/poles/cloth');
    const dist2 = await districtState(page2);
    assert.equal(dist2.total, DISTRICTS.length);
    assert.deepEqual(dist2.free, ['Harbour', 'Old Town']);
    await page2.close();

    // Free Agia Marina again -> flags/poles/cloth return.
    const page3 = await openSave(
      (() => {
        const s = first();
        s.world.clock.speed = 0;
        s.world.settlements['agia-marina'] = {owner: 'resistance', garrison: 0, militia: 0};
        return s;
      })(),
    );
    const freed2 = await freedomNear(page3, -290, 0);
    assert.ok(freed2.cloths > 0 && freed2.poles === freed2.cloths && freed2.doors > 0, `re-freed Agia Marina: ${JSON.stringify(freed2)}`);
    await page3.close();
  }

  // 3. Old save with aftermath marks on the built page + sight rings with no hunters.
  {
    const s = first();
    s.world.clock = {day: 20, hour: 10, speed: 0};
    s.world.aftermath = [
      {id: 'fresh-wreck', kind: 'wreck', x: -200, z: -180, day: 20, hour: 8},
      {id: 'mid-raid', kind: 'raid', x: -220, z: -160, day: 17, hour: 10},
      {id: 'old-wreck', kind: 'wreck', x: -230, z: -170, day: 5, hour: 10},
    ];
    const page = await openSave(s);
    const after = await page.evaluate(() => ({
      count: window.PARP_MAP.aftermath.count,
      ids: (window.PARP_MAP.travel.campaign.world.aftermath || []).map(a => a.id).sort(),
    }));
    assert.equal(after.count, 2);
    assert.deepEqual(after.ids, ['fresh-wreck', 'mid-raid']);

    const rings0 = await sightState(page);
    assert.equal(rings0.band, true, 'band sight ring visible');
    assert.deepEqual(rings0.hunters, [], 'no hunter rings when no column is out');
    await page.close();
  }

  // 4. Hunter column sight rings: one ring per active hunter column, gone when the column is destroyed/cleared.
  {
    const hs = hunted();
    hs.world.clock.speed = 0;
    const expectedHunters = Object.keys(hs.world.hunters || {})
      .filter(id => (isOut(hs, id) || sentTo(hs, id)) && !isGone(hs, id) && Number.isFinite(hs.world.hunters[id]?.x))
      .map(id => `sight-${id}`)
      .sort();
    assert.ok(expectedHunters.length >= 1, `expected at least 1 active hunter in hunted() save, got ${JSON.stringify(hs.world.hunters)}`);

    const page = await openSave(hs);
    const rings1 = await sightState(page);
    assert.equal(rings1.band, true, 'band sight ring visible with hunters');
    assert.deepEqual(rings1.hunters, expectedHunters, 'one sight ring per active hunter column');
    await page.close();

    // Clear the hunter columns and confirm their rings are gone while the band ring stays.
    const cleared = structuredClone(hs);
    cleared.world.hunters = {};
    cleared.world.campHunt = {state: 'quiet', clues: 0};
    const page2 = await openSave(cleared);
    const rings2 = await sightState(page2);
    assert.equal(rings2.band, true, 'band sight ring stays visible after hunters clear');
    assert.deepEqual(rings2.hunters, [], 'hunter sight rings gone when columns are gone');
    await page2.close();
  }

  assert.deepEqual(errs, [], 'no page errors');
  console.log('ok   map-marks: freedom matrices, district labels/owners, aftermath prune, sight rings');
} finally {
  await browser.close();
  srv.close();
}
