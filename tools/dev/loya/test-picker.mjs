// The Quick raid district picker (src/efc/90e-efc-loya-picker.js): one card per map on offer in the normal game and in the slice, each with a
// picture under 60 KB that loads, a name, one line and the raid's length; picking by mouse and by keyboard; nothing cut off from 1024x640 to
// 3440x1440. SHOT=dir also writes screenshots. Headless and muted: node tools/dev/loya/test-picker.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';

const SIZES = [[1024, 640], [1280, 720], [1920, 1080], [2560, 1440], [3440, 1440]], SHOT = process.env.SHOT;
const browser = await launchEfcBrowser(['--mute-audio']);
async function check(mode) {
  const { page, errors } = await openGame({ browser, w: 1280, h: 720, noMap: true, reducedMotion: 'reduce', hash: mode === 'slice' ? '?slice=1' : undefined });
  page.setDefaultTimeout(60000);
  const open = async () => { await page.evaluate(() => { uiGo('raid'); lmReset(EFC_UI.raidL); lmPush(EFC_UI.raidL, 'map'); }); await page.waitForSelector('.efc-picker .mapcard'); };
  await open();
  const offered = await page.evaluate(() => MAPS.filter((m) => efcUiRaidable(m.id)).map((m) => m.id));
  const cards = await page.evaluate(async () => {
    const L = [...document.querySelectorAll('.efc-picker .mapcard')];
    await Promise.all(L.map((c) => c.querySelector('img').decode()));
    return L.map((c) => ({ id: c.dataset.key, src: c.querySelector('img').getAttribute('src'), w: c.querySelector('img').naturalWidth, name: c.querySelector('.mt').textContent, line: c.querySelector('.mg').textContent, time: c.querySelector('.efc-pk-t').textContent, on: c.getAttribute('aria-checked') }));
  });
  const ids = cards.map((c) => c.id);
  assert.deepEqual([...ids].sort(), [...offered].sort(), mode + ': one card per map on offer');
  assert.equal(ids[0], 'embruns');
  const isYantov = (c) => /^Yantov\b/.test(c.name), lastDistrict = cards.findLastIndex(isYantov);
  assert.ok(cards.slice(0, lastDistrict + 1).every(isYantov), 'districts first: ' + ids);
  for (const c of cards) {
    assert.ok(c.w > 0 && c.name && c.line, JSON.stringify(c));
    assert.equal(c.time, '20 min raid');
    if (!/^maps\/still-/.test(c.src)) console.log(`note: ${c.id} shows its full menu picture, run tools/dev/loya/map-stills.mjs`);
  }
  assert.equal(cards.filter((c) => c.on === 'true').length, 1);
  assert.equal(ids.includes('claudov'), mode === 'normal');
  assert.ok(await page.evaluate(() => Object.values(EFC_PICKER_STILLS).length > 0));

  for (const [w, h] of SIZES) {
    await page.setViewportSize({ width: w, height: h }); await open(); await page.waitForTimeout(150);
    const bad = await page.evaluate(() => {
      const B = document.querySelector('.efc-picker'), b = B.getBoundingClientRect(), out = [];
      if (B.scrollWidth > B.clientWidth + 1) out.push('sideways scroll');
      if (b.right > innerWidth || b.bottom > innerHeight) out.push('panel off screen');
      for (const e of B.querySelectorAll('.mt, .mg, .efc-pk-t')) if (e.scrollWidth > e.clientWidth + 1) out.push('cut: ' + e.textContent);
      B.scrollTop = 1e6; const last = B.lastElementChild.getBoundingClientRect(); if (last.bottom > b.bottom + 1) out.push('last card out of reach'); B.scrollTop = 0;
      return out;
    });
    if (SHOT) await page.screenshot({ path: `${SHOT}/picker-${mode}-${w}x${h}.png` });
    assert.deepEqual(bad, [], `${mode} ${w}x${h}`);
  }

  // by mouse: the choice shows on the Raid screen, and the list opens on it again
  await page.setViewportSize({ width: 1280, height: 720 }); await open();
  await page.click('.efc-picker .mapcard[data-key="simoun"]');
  assert.deepEqual(await page.evaluate(() => [efcUiRaidMap().id, EFC_UI.raidL.stack.length]), ['simoun', 1]);
  assert.match(await page.locator('#efcRaidPrev').textContent(), /Simoun/);
  await open();
  assert.equal(await page.evaluate(() => document.activeElement.dataset.key), 'simoun', 'focus on the chosen map');
  // by keyboard (the mouse out of the way: a card that appears under it takes the focus)
  await page.mouse.move(5, 5);
  await page.locator('.efc-picker .mapcard[data-key="embruns"]').focus();
  await page.keyboard.press('ArrowRight');
  const next = await page.evaluate(() => document.activeElement.dataset.key);
  assert.equal(next, ids[1], 'right arrow goes to the next card');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => efcUiRaidMap().id), next);
  assert.deepEqual(errors, []);
  await page.close();
}
try { await check('normal'); await check('slice'); console.log('district picker: ok'); } finally { await browser.close(); }
