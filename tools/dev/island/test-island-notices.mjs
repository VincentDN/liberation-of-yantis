// Island loading and multi-tab notices (G40): loader error state when a map asset fails, loaderProgress clamping and unknown state,
// and the stale-campaign notice across two tabs of one browser context.
// Note: tools/dev/island/test-save-rescue.mjs checks createStore staleness in Node only; all three checks here cover the page and loader.
// Usage: python3 build.py; node tools/dev/island/test-island-notices.mjs [dist]   Headless and muted.
import assert from 'node:assert/strict';
import path from 'node:path';
import {createRequire} from 'node:module';
import {KEY, first} from './island-saves.mjs';
import {serve} from '../efc/loya-screens-lib.mjs';

const {chromium} = createRequire(import.meta.url)('playwright');
const srv = await serve(path.resolve(process.argv[2] || 'dist'));
const browser = await chromium.launch({
  executablePath: process.env.EFC_CHROMIUM || undefined,
  args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const errs = [];
const ready = page =>
  page.waitForFunction(() => window.PARP_MAP?.campaign && document.querySelector('#loading').hidden, null, {timeout: 90000});

try {
  // 1. Blocked map asset ends in the loader's error state with a message, not an endless spinner.
  {
    const p = await browser.newPage({viewport: {width: 1280, height: 720}, reducedMotion: 'reduce'});
    p.setDefaultTimeout(30000);
    await p.route('**/rebel-militia.glb', r => r.abort());
    await p.goto(`${srv.url}/island.html`, {waitUntil: 'domcontentloaded'});
    await p.waitForSelector('.nk-loader[data-state="error"]', {timeout: 30000});
    const st = await p.evaluate(() => {
      const cover = document.querySelector('#loading');
      const card = cover?.querySelector('.nk-loader');
      const bar = card?.querySelector('.nk-bar');
      return {
        coverHidden: cover?.hidden,
        state: card?.dataset.state,
        role: card?.getAttribute('role'),
        text: card?.querySelector('.nk-text')?.textContent || '',
        barHidden: bar ? bar.hidden : true,
      };
    });
    assert.equal(st.coverHidden, false, 'loading cover stays visible on error');
    assert.equal(st.state, 'error');
    assert.equal(st.role, 'alert');
    assert.match(st.text, /could not load|loading failed/i);
    assert.match(st.text, /reload/i);
    assert.equal(st.barHidden, true, 'progress bar is hidden on error');
    await p.close();
  }

  // 2 & 3 share one browser context so tab 1 and tab 2 share localStorage and receive storage events.
  const ctx = await browser.newContext({viewport: {width: 1280, height: 720}, reducedMotion: 'reduce'});
  const seed = first();
  seed.world.clock.day = 2;
  seed.world.clock.speed = 0; // avoid 5s auto-save racing while tab 2 boots
  const tab1 = await ctx.newPage();
  tab1.setDefaultTimeout(90000);
  tab1.on('pageerror', e => errs.push(`tab1: ${e.message}`));
  await tab1.addInitScript(
    ([k, v]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, v);
    },
    [KEY, JSON.stringify(seed)],
  );
  await tab1.goto(`${srv.url}/island.html`);
  await ready(tab1);

  // 2. loaderProgress clamps below 0 and above 1, and shows no number when progress is unknown.
  const progress = await tab1.evaluate(async () => {
    const {loaderProgress} = await import('/island/shared/loader.js');
    const host = document.createElement('div');
    host.className = 'nk-cover';
    const inner = document.createElement('div');
    inner.className = 'nk-loader';
    inner.append(Object.assign(document.createElement('span'), {className: 'nk-text', textContent: 'Test'}));
    host.append(inner);
    const snap = p => {
      loaderProgress(host, p);
      const bar = inner.querySelector('.nk-bar');
      const caption = inner.querySelector('.nk-progress-text');
      return {
        valuenow: bar.getAttribute('aria-valuenow'),
        hasValuenow: bar.hasAttribute('aria-valuenow'),
        indeterminate: bar.classList.contains('indeterminate'),
        varP: bar.firstChild.style.getPropertyValue('--p'),
        caption: caption.textContent || '',
      };
    };
    return {
      low: snap(-0.5),
      high: snap(2.4),
      mid: snap(0.37),
      nil: snap(null),
      undef: snap(undefined),
    };
  });
  assert.equal(progress.low.valuenow, '0');
  assert.equal(progress.low.varP, '0');
  assert.equal(progress.low.indeterminate, false);
  assert.match(progress.low.caption, /\b0%/);
  assert.equal(progress.high.valuenow, '100');
  assert.equal(progress.high.varP, '1');
  assert.equal(progress.high.indeterminate, false);
  assert.match(progress.high.caption, /\b100%/);
  assert.equal(progress.mid.valuenow, '37');
  assert.equal(progress.mid.varP, '0.37');
  assert.equal(progress.mid.indeterminate, false);
  assert.match(progress.mid.caption, /\b37%/);
  for (const [label, s] of [
    ['null', progress.nil],
    ['undefined', progress.undef],
  ]) {
    assert.equal(s.hasValuenow, false, `${label}: no aria-valuenow`);
    assert.equal(s.indeterminate, true, `${label}: indeterminate`);
    assert.doesNotMatch(s.caption, /\d/, `${label}: no number shown`);
  }

  // 3. Two tabs on the same campaign: tab 1 is healthy until tab 2 boots and saves; tab 1 shows the notice once, stops writing, and Reload brings in tab 2's progress.
  assert.equal(await tab1.locator('#campaign-stale').count(), 0, 'tab 1 has no stale notice before tab 2 opens');
  const saved3 = await tab1.evaluate(() => {
    window.PARP_MAP.travel.campaign.world.clock.day = 3;
    return window.PARP_MAP.travel.save();
  });
  assert.equal(saved3, true, 'tab 1 can save before tab 2 opens');

  const tab2 = await ctx.newPage();
  tab2.setDefaultTimeout(90000);
  tab2.on('pageerror', e => errs.push(`tab2: ${e.message}`));
  await tab2.goto(`${srv.url}/island.html`);
  await ready(tab2);

  assert.equal(await tab2.locator('#campaign-stale').count(), 0, 'active tab 2 has no stale notice');

  await tab1.waitForSelector('#campaign-stale[role="alertdialog"]', {timeout: 15000});
  const notice = await tab1.evaluate(() => {
    const box = document.querySelector('#campaign-stale');
    return {
      count: document.querySelectorAll('#campaign-stale').length,
      text: box?.textContent || '',
      focusedReload: document.activeElement === box?.querySelector('button'),
    };
  });
  assert.equal(notice.count, 1);
  assert.match(notice.text, /This campaign changed in another tab/);
  assert.equal(notice.focusedReload, true, 'Reload button receives focus');

  const saved11 = await tab2.evaluate(() => {
    window.PARP_MAP.travel.campaign.world.clock.day = 11;
    return window.PARP_MAP.travel.save();
  });
  assert.equal(saved11, true, 'tab 2 saves day 11');

  const attempt = await tab1.evaluate(k => {
    window.PARP_MAP.travel.campaign.world.clock.day = 99;
    const ok = window.PARP_MAP.travel.save();
    return {
      ok,
      count: document.querySelectorAll('#campaign-stale').length,
      storedDay: JSON.parse(localStorage.getItem(k)).world.clock.day,
    };
  }, KEY);
  assert.equal(attempt.ok, false, 'stale tab 1 refuses to save');
  assert.equal(attempt.count, 1, 'stale notice is shown only once');
  assert.equal(attempt.storedDay, 11, 'stored save still holds tab 2 day 11');

  await Promise.all([tab1.waitForNavigation({waitUntil: 'domcontentloaded'}), tab1.click('#campaign-stale button')]);
  await ready(tab1);
  assert.equal(await tab1.locator('#campaign-stale').count(), 0);
  assert.equal(await tab1.evaluate(() => window.PARP_MAP.travel.campaign.world.clock.day), 11);

  assert.deepEqual(errs, [], 'no page errors on clean checks');
  await ctx.close();
  console.log('ok   island-notices: loader error, loaderProgress clamp/unknown, two-tab stale notice and reload');
} finally {
  await browser.close();
  srv.close();
}
