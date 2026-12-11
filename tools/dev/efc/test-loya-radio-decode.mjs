// LoYa S20 (Vincent 8, 9 and 11 Dec 2026; 50-efc-ui-radio.js): a radio intercept shows bottom left in the Yantis script behind a Y key
// cap, and holding Y decodes it letter by letter into English; released, the decoded letters stay; T stays slow-mo.
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 960, h: 540 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; Settings.mode = 'raid'; });
  await startSolo(page);
  await simRun(page, 0.5);
  const r = await page.evaluate(() => {
    const R = EFC_RADIO_UI, step = (n) => { for (let i = 0; i < n; i++) matchTick(1 / 30, false); };
    const letters = () => R.spans.filter((s, i) => /\p{L}/u.test(R.text[i]));
    R.log = [];
    efcEmit('radio:lostContact', { post: 2, call: 'Echo', at: MATCH.time });
    step(3);
    const el = $('efcRadio'), cs = getComputedStyle(el), box = el.getBoundingClientRect();
    const before = { shown: el.classList.contains('show'), key: el.querySelector('.k').textContent, keyShown: getComputedStyle(el.querySelector('.k')).display !== 'none',
      yantis: letters().every((s) => s.className === 'y'), text: el.querySelector('.l').textContent, left: box.left, bottom: innerHeight - box.bottom,
      border: cs.borderTopWidth, bg: cs.backgroundImage, font: cs.fontFamily };
    KEYS.KeyY = true; step(15); // half the decode time
    const half = { english: letters().filter((s) => s.className === '').length, of: letters().length };
    KEYS.KeyY = false; step(30); // released: the line stays where it got to
    const held = letters().filter((s) => s.className === '').length;
    KEYS.KeyY = true; step(45); KEYS.KeyY = false;
    const after = { done: R.done, english: letters().every((s) => s.className === '' && s.textContent === s.textContent.toUpperCase() || s.className === ''),
      text: el.querySelector('.l').textContent, keyShown: getComputedStyle(el.querySelector('.k')).display !== 'none', log: R.log.map((x) => x.k || 'call') };
    // the generic net line, and the bind
    efcEmit('radio:intercept', { text: 'Column moving to the north road.' }); step(2);
    const other = { text: el.querySelector('.l').textContent, yantis: letters().every((s) => s.className === 'y') };
    step(30 * 12);
    return { before, half, held, after, other, gone: !el.classList.contains('show'), bind: bindOf('radioDecode'), slowmo: EFC_SLOWMO.key, canon: keyCanon('KeyY') };
  });
  assert.ok(r.before.shown && r.before.keyShown && r.before.key === 'Y', JSON.stringify(r.before));
  assert.ok(r.before.yantis, 'every letter shows in Yantis before Y is held');
  assert.equal(r.before.text, 'We lost contact with squad Echo! Investigate.');
  assert.ok(r.before.left < 960 * 0.2 && r.before.bottom < 540 * 0.25, 'bottom left ' + JSON.stringify(r.before));
  assert.equal(r.before.border, '0px', 'no edge line'); assert.equal(r.before.bg, 'none', 'no box');
  assert.match(r.before.font, /EFC OSD/);
  assert.ok(r.half.english > 0 && r.half.english < r.half.of, 'half a hold decodes part of the line ' + JSON.stringify(r.half));
  assert.equal(r.held, r.half.english, 'releasing Y keeps the decoded letters');
  assert.ok(r.after.done && r.after.english && !r.after.keyShown, JSON.stringify(r.after));
  assert.ok(r.after.log.includes('decoded'));
  assert.ok(r.other.yantis && r.other.text === 'Column moving to the north road.', JSON.stringify(r.other));
  assert.ok(r.gone, 'the line goes after its time');
  assert.deepEqual([r.bind, r.canon, r.slowmo], ['KeyY', 'KeyY', 'KeyT']);
  assert.deepEqual(errors, []);
  console.log('radio decode ok', JSON.stringify({ half: r.half, held: r.held }));
} finally { await browser.close(); }
