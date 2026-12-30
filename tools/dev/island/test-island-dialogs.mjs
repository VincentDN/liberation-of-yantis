// Island stacked dialog focus trap, keyboard isolation, and focus restoration (G41).
// Note: island-screens.mjs checks that Tab reaches controls; this test checks Tab/Shift+Tab trapping in a stacked dialog,
// page key isolation while dialogs are open, and focus restoration (including when the opener element is removed).
// Usage: python3 build.py; node tools/dev/island/test-island-dialogs.mjs [dist]   Headless and muted.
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

try {
  const page = await browser.newPage({viewport: {width: 1280, height: 720}, reducedMotion: 'reduce'});
  page.setDefaultTimeout(90000);
  page.on('pageerror', e => errs.push(e.message));
  const seed = first();
  seed.world.clock.speed = 0;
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
  await page.waitForFunction(() => window.PARP_MAP?.ready && document.querySelector('#loading').hidden, null, {timeout: 90000});

  const activeInfo = () =>
    page.evaluate(() => {
      const a = document.activeElement;
      if (!a) return {none: true};
      a.dataset.g41Id ||= String((window.__g41Seq = (window.__g41Seq || 0) + 1));
      return {
        id: a.dataset.g41Id,
        inKit: !!a.closest('.kit-screen'),
        inBand: !!a.closest('.band-panel'),
        isParty: a === document.querySelector('[data-label="Party"]'),
        isMilaKit: a.matches('.kit-open[data-id="mila"]'),
        isAnyKit: a.matches('.kit-open'),
      };
    });

  // 1. Open band, then a kit on top, with the keyboard; Tab and Shift+Tab stay inside the kit; closing gives focus back to its opener.
  await page.focus('[data-label="Party"]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.band-panel:not([hidden])');

  await page.focus('.kit-open[data-id="mila"]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.kit-screen:not([hidden]) .inv-item');

  const focusables = await page.evaluate(() => {
    const sel =
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea, summary, [tabindex]:not([tabindex="-1"])';
    const top = document.querySelector('.kit-screen');
    const all = [...top.querySelectorAll(sel)].filter(x => !x.closest('[hidden]') && x.checkVisibility());
    all.forEach((el, i) => {
      el.dataset.g41Id = `kit-${i}`;
    });
    return {count: all.length, firstId: all[0]?.dataset.g41Id, lastId: all.at(-1)?.dataset.g41Id};
  });
  assert.ok(focusables.count >= 2, `expected at least 2 focusable controls in .kit-screen, got ${focusables.count}`);

  // Move to the last focusable item, then verify Tab wraps to first, and walk N + 3 steps staying inside.
  await page.evaluate(id => document.querySelector(`[data-g41-id="${id}"]`)?.focus(), focusables.lastId);
  await page.keyboard.press('Tab');
  let cur = await activeInfo();
  assert.equal(cur.inKit, true, 'Tab from last stays in kit');
  assert.equal(cur.id, focusables.firstId, 'Tab from last wraps to first');

  const tabSteps = Math.min(focusables.count + 4, 80);
  const tabSeen = new Set([cur.id]);
  for (let i = 0; i < tabSteps; i++) {
    await page.keyboard.press('Tab');
    cur = await activeInfo();
    assert.equal(cur.inKit, true, `Tab step ${i + 1} stays in kit`);
    tabSeen.add(cur.id);
  }
  assert.ok(tabSeen.size >= 2, 'Tab moves through kit controls');

  // Move to the first focusable item, then verify Shift+Tab wraps to last, and walk N + 3 steps staying inside.
  await page.evaluate(id => document.querySelector(`[data-g41-id="${id}"]`)?.focus(), focusables.firstId);
  await page.keyboard.press('Shift+Tab');
  cur = await activeInfo();
  assert.equal(cur.inKit, true, 'Shift+Tab from first stays in kit');
  assert.equal(cur.id, focusables.lastId, 'Shift+Tab from first wraps to last');

  for (let i = 0; i < tabSteps; i++) {
    await page.keyboard.press('Shift+Tab');
    cur = await activeInfo();
    assert.equal(cur.inKit, true, `Shift+Tab step ${i + 1} stays in kit`);
  }

  // Close kit with Escape -> focus returns to Mila's kit button in the still-open band panel.
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.querySelector('.kit-screen').hidden), true);
  assert.equal(await page.evaluate(() => document.querySelector('.band-panel').hidden), false);
  assert.equal((await activeInfo()).isMilaKit, true, 'closing kit restores focus to Mila kit opener');

  // 2. While a dialog is open, Space and map keys do not start the clock or move the map.
  const camSnap = () =>
    page.evaluate(() => {
      const {tx, tz, td, tyaw} = window.PARP_MAP.cam;
      return {
        tx,
        tz,
        td,
        tyaw,
        clock: document.querySelector('#clock-state')?.textContent || '',
        pausedPressed: document.querySelector('[data-speed="0"]')?.getAttribute('aria-pressed'),
      };
    });
  const assertSameCam = (before, after, label) => {
    assert.equal(after.clock, 'Paused', `${label}: clock stays paused`);
    assert.equal(after.pausedPressed, 'true', `${label}: pause button stays pressed`);
    for (const k of ['tx', 'tz', 'td', 'tyaw']) {
      assert.ok(Math.abs(after[k] - before[k]) < 1e-6, `${label}: cam.${k} moved (${before[k]} -> ${after[k]})`);
    }
  };
  const sendMapKeys = async keys => {
    for (const k of keys) {
      await page.keyboard.down(k);
      await page.waitForTimeout(80);
      await page.keyboard.up(k);
    }
    await page.waitForTimeout(250);
  };

  // Focus a non-button title in .band-panel so Space tests the global map shortcut, not button activation.
  await page.evaluate(() => {
    const h = document.querySelector('#band-title');
    h.tabIndex = -1;
    h.focus();
  });
  const bandBefore = await camSnap();
  assert.equal(bandBefore.clock, 'Paused');
  await sendMapKeys([' ', '1', '2', '3', '=', '-', 'w', 'a', 's', 'd', 'q', 'e', 'ArrowUp', 'ArrowRight']);
  assertSameCam(bandBefore, await camSnap(), 'band-panel open');

  // Stack .kit-screen on top of .band-panel and repeat.
  await page.focus('.kit-open[data-id="mila"]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.kit-screen:not([hidden]) .inv-item');
  await page.evaluate(() => {
    const h = document.querySelector('#kit-title');
    h.tabIndex = -1;
    h.focus();
  });
  const kitBefore = await camSnap();
  await sendMapKeys([' ', '1', 'w', 'q', '=']);
  assertSameCam(kitBefore, await camSnap(), 'kit-screen open');

  // Close kit then band -> focus returns to Party button; pressing 1 on #stage starts the clock (proving keys work outside dialogs).
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.querySelector('.kit-screen').hidden), true);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.querySelector('.band-panel').hidden), true);
  assert.equal((await activeInfo()).isParty, true, 'closing band restores focus to Party button');

  await page.focus('#stage');
  await page.keyboard.press('1');
  assert.equal((await camSnap()).clock, 'Running · 1×', 'map key 1 starts clock when no dialog is open');
  await page.keyboard.press(' ');
  assert.equal((await camSnap()).clock, 'Paused', 'Space pauses clock again');

  // 3. Opener removed before close -> focus goes to the fallback and nothing throws.
  await page.evaluate(() => {
    const b = document.createElement('button');
    b.id = 'temp-opener';
    b.type = 'button';
    b.textContent = 'Temp opener';
    document.body.append(b);
    b.focus();
  });
  await page.keyboard.press('p');
  await page.waitForSelector('.band-panel:not([hidden])');
  await page.evaluate(() => document.querySelector('#temp-opener')?.remove());
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.querySelector('.band-panel').hidden), true);
  assert.equal((await activeInfo()).isParty, true, 'removed band opener falls back to Party button');

  // Kit opener removed while kit is open -> falls back to another .kit-open button.
  await page.keyboard.press('p');
  await page.waitForSelector('.band-panel:not([hidden])');
  await page.focus('.kit-open[data-id="mila"]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.kit-screen:not([hidden]) .inv-item');
  await page.evaluate(() => document.querySelector('.kit-open[data-id="mila"]')?.remove());
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.querySelector('.kit-screen').hidden), true);
  assert.equal((await activeInfo()).isAnyKit, true, 'removed kit opener falls back to another .kit-open button');

  // Direct rememberFocus(null) with removed element does not throw.
  await page.evaluate(async () => {
    const {rememberFocus} = await import('/island/shared/modal.js');
    const tmp = document.createElement('button');
    document.body.append(tmp);
    tmp.focus();
    const restore = rememberFocus(null);
    tmp.remove();
    restore();
  });

  assert.deepEqual(errs, [], 'no page errors');
  console.log('ok   island-dialogs: Tab/Shift+Tab trap, key isolation, focus return and removed-opener fallback');
} finally {
  await browser.close();
  srv.close();
}
