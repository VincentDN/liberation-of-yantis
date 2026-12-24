// LoYa G23: every LoYa screen works from the keyboard, with visible focus. Drives each one with real key presses only: open, Tab and
// Shift+Tab round, activate a control, Escape out; every stop must be inside the screen and look different with the focus than without.
// Screens: changelog, operator screen (and Edit rebel), Hideout quick buttons and right-click menu, Settings AI rows, summary and
// level-up, Kaiser Cat's talk, the range tuning board, the island's introduction, band panel, kit and end screen. PART=menu|range|island
// runs one part. Headless and muted; run after python3 build.py: node tools/dev/efc/test-loya-keyboard.mjs
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser, REPO } from './harness.mjs';

const PART = process.env.PART || '';
const ok = (m) => console.log('ok   ' + m);
const browser = await launchEfcBrowser(['--mute-audio']);

/* In the page: what has the focus, whether it is in the box, and whether it shows (its style, its label's and its dot's change on blur) */
const FOCUS = () => {
  const look = (el) => {
    for (const a of el.getAnimations({ subtree: true })) a.finish();
    const out = [], own = [el, el.querySelector('b'), el.querySelector(':scope > span'), el.parentElement].filter(Boolean);
    const add = (s) => out.push(s.color, s.outlineStyle === 'none' ? '' : s.outlineWidth + s.outlineColor, s.boxShadow, s.backgroundColor, s.backgroundImage, s.borderColor);
    for (const e of own) add(getComputedStyle(e));
    for (const e of [el, el.parentElement]) for (const p of ['::before', '::after']) { const s = getComputedStyle(e, p); out.push(s.content); if (s.content !== 'none') { out.push(s.opacity, s.transform); add(s); } }
    return JSON.stringify(out);
  };
  window.__focus = (root) => {
    const a = document.activeElement;
    if (!a || a === document.body) return { name: 'nothing', inside: false, shown: false };
    const on = look(a); a.blur(); const off = look(a); a.focus({ preventScroll: true });
    const r = a.getBoundingClientRect();
    const name = (a.getAttribute('aria-label') || a.textContent || a.id || a.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
    return { name, inside: !!a.closest(root), shown: on !== off && r.width > 0 && r.height > 0 };
  };
};
/* n presses of Tab (or Shift+Tab): every stop visible, and inside root unless the browser's own chrome is next (page screens: open = true) */
async function walk(page, root, n, { key = 'Tab', open = false } = {}) {
  const names = [];
  for (let i = 0; i < n; i++) {
    await page.keyboard.press(key);
    const f = await page.evaluate((r) => __focus(r), root);
    if (open && f.name === 'nothing') continue;
    assert.ok(f.inside, `${root}: ${key} left the screen for "${f.name}" after ${names.join(' > ')}`);
    assert.ok(f.shown, `${root}: the focus on "${f.name}" does not show`);
    names.push(f.name);
  }
  return names;
}
const focus = (page, sel) => page.evaluate((s) => document.querySelector(s).focus(), sel);
const active = (page, sel) => page.evaluate((s) => !!document.activeElement?.matches(s), sel);

async function menu() {
  const save = { version: 1, id: 'c1', world: { clock: { day: 10 } }, band: { fighters: { mila: { class: 'marksman', xp: 0, wounded: false, career: 90, homeName: 'Vrisi', joined: 1 } } } };
  const { page, errors } = await openGame({ browser, w: 1280, h: 720, noMap: true, reducedMotion: 'reduce',
    init: `localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(save))}); localStorage.removeItem('loya-result');` });
  page.setDefaultTimeout(30000);
  await page.evaluate(FOCUS);
  // a screen puts the focus on its first button one picture after it opens: past that one, or it takes the focus from what the test chose
  const screen = async (name) => { await page.waitForFunction((n) => UI.screen === n && !UI.busy, name); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); };

  await focus(page, '#efcBuild'); await page.keyboard.press('Enter');
  await page.waitForSelector('#efcLoyaCl[open]');
  assert.ok((await walk(page, '#efcLoyaCl', 4, { open: true })).includes('Close'));
  const top = () => page.evaluate(() => document.querySelector('.efc-cl-body').scrollTop);
  await focus(page, '.efc-cl-x');
  await page.keyboard.press('ArrowDown'); const one = await top();
  await page.keyboard.press('PageDown'); const two = await top();
  assert.ok(one > 0 && two > one + 200, `the scroll keys move the list (${one}, ${two})`);
  await page.keyboard.press('Home'); assert.equal(await top(), 0);
  assert.ok(await active(page, '.efc-cl-x'), 'the focus stays in the window');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#efcLoyaCl[open]').count(), 0);
  assert.ok(await active(page, '#efcBuild'), 'Escape gives the focus back to the build number');
  ok('changelog: opens with Enter, scrolls with the keys, Escape closes it');

  await page.evaluate(() => efcEmit('loya:op', { id: 'op-1', region: 'north', op: 'raid-depot', map: 'simoun', seed: 7, rebel: { id: 'r2', name: 'Mira', level: 3, perks: {} } }));
  await screen('loyaop');
  await focus(page, '#efcLoActs [data-lo="ready"]');
  const op = await walk(page, '#scr-loyaop', 8, { open: true });
  assert.deepEqual(op.slice(0, 3), ['Edit loadout', 'Edit rebel', 'Back to the island']);
  assert.match(op[3], /^The rebel\./); assert.match(op[4], /^Long rifle/);
  // arrow keys and the gamepad (body.kbnav, body.padnav): the engine's ring stays off the rebel and the rows, the menu's line and dot show
  for (const nav of ['kbnav', 'padnav']) {
    const ring = await page.evaluate((n) => {
      document.activeElement.blur(); document.body.classList.remove('kbnav', 'padnav'); document.body.classList.add(n);
      const cv = document.querySelector('.efc-lo-model canvas'), it = document.querySelector('#efcLoKit .efc-it'), out = [];
      for (const el of [cv, it]) { el.focus({ focusVisible: false }); const s = getComputedStyle(el); out.push(s.boxShadow); if (el === cv) out.push(s.outlineStyle, getComputedStyle(cv.parentElement, '::before').width, getComputedStyle(cv.parentElement, '::after').height); }
      document.body.classList.remove(n); return out;
    }, nav);
    assert.deepEqual(ring, ['none', 'none', '8px', '1px', 'none'], nav);
  }
  await focus(page, '#efcLoActs [data-lo="rebel"]'); await page.keyboard.press('Enter');
  assert.ok(await active(page, '.efc-lo-val'), 'Edit rebel starts on the first slot');
  const reb = await walk(page, '#scr-loyaop', 4);
  assert.match(reb[0], /^Next /); assert.match(reb[1], /^Previous /);
  assert.equal((await walk(page, '#scr-loyaop', 1, { key: 'Shift+Tab' }))[0], reb[2]);
  const skin = await page.evaluate(() => Settings.skin); await page.keyboard.press('Enter');
  assert.notEqual(await page.evaluate(() => Settings.skin), skin, 'Enter on a slot changes it');
  await page.keyboard.press('Escape');
  assert.ok(await active(page, '[data-lo="rebel"]'), 'Escape returns to the Edit rebel line');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => UI.screen), 'loyaop', 'a campaign operation has no main menu behind it (90e-efc-loya-return.js)');
  await page.evaluate(() => uiOpen('main'));
  await page.evaluate(() => efcEmit('loya:op', { id: 'q', op: 'raid', map: 'claudov', quick: true, free: true, rebel: { id: 'r1', name: 'Rebel', level: 1 } }));
  await screen('loyaop'); await focus(page, '#efcLoActs [data-lo="ready"]');
  assert.ok(!(await walk(page, '#scr-loyaop', 6, { open: true })).some((n) => /rifle/i.test(n)), 'the free kit is read only: no dead stops');
  await page.keyboard.press('Escape'); await page.evaluate(() => uiOpen('main'));
  // scouting unarmed: walk in, the hidden pistol, back; nothing on you to stop at
  await page.evaluate(() => efcEmit('loya:op', { id: 's', op: 'ambush', map: 'claudov', scout: true, free: true, region: 'agia-marina', place: 'Marezha', seed: 5, allies: [], rebel: { id: 'player', name: 'Ana', level: 1, perks: {} } }));
  await screen('loyaop'); await focus(page, '#efcLoActs [data-lo="ready"]');
  const sc = await walk(page, '#scr-loyaop', 4, { open: true }); assert.match(sc[0], /^Hidden pistol/); assert.ok(!sc.some((n) => /rifle/i.test(n)), sc.join(' > '));
  await focus(page, '#efcLoActs [data-lo="pistol"]'); await page.keyboard.press('Enter');
  assert.match(await page.evaluate(() => document.activeElement.textContent), /Hidden pistol: yes/i, 'the focus stays on the pistol'); assert.match(await page.locator('#scr-loyaop dl').textContent(), /A pistol under the coat/);
  await page.evaluate(() => uiOpen('main'));
  ok('operator screen: actions, rebel, loadout, Edit rebel, Escape one step at a time');

  // Quick raid: the arrows go through every time of day (W67)
  await page.evaluate(() => { Settings.efcRaidTime = 'day'; uiOpen('raid', ['main']); }); await screen('raid');
  for (let i = 0; i < 12 && !(await page.evaluate(() => /^Time/i.test((document.activeElement.closest('.lm-row, .mrow, button') || document.activeElement).textContent.trim()))); i++) await page.keyboard.press('ArrowDown');
  const times = [];
  for (const k of ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft']) { await page.keyboard.press(k); times.push(await page.evaluate(() => Settings.efcRaidTime)); }
  assert.deepEqual(times, ['dusk', 'night', 'dusk', 'day', 'dawn'], 'left and right change the time of day');
  await page.evaluate(() => uiOpen('main')); ok('Quick raid: the time of day with the arrow keys');

  await page.evaluate(() => uiOpen('hideout', ['main'])); await screen('hideout');
  await focus(page, '#scr-hideout [data-back]');
  const ho = await walk(page, '#scr-hideout', 24, { open: true });
  for (const b of ['Sort stash', 'Stash loot', 'Equip basic loadout', 'Equip ammo']) assert.ok(ho.some((n) => n.startsWith(b)), b + ' in ' + ho.join(' > '));
  await focus(page, '[data-lo-inv="sort"]'); await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => EFC_HO.note), 'Stash sorted.');
  const slot = '#scr-hideout [data-op-key="primary"]';
  const ctx = async () => { await focus(page, slot); await page.keyboard.press('Shift+F10'); await page.waitForSelector('.efc-lo-ctx button:focus'); };
  await ctx(); assert.ok((await page.evaluate(() => __focus('.efc-lo-ctx'))).shown);
  await page.keyboard.press('ArrowDown'); assert.ok((await page.evaluate(() => __focus('.efc-lo-ctx'))).inside);
  for (const key of ['Escape', 'Tab', 'Enter']) {
    if (key !== 'Escape') await ctx();
    await page.keyboard.press(key);
    assert.equal(await page.locator('.efc-lo-ctx').count(), 0, key + ' closes the menu');
    assert.ok(await active(page, slot), key + ' gives the focus back to the weapon');
  }
  await page.keyboard.press('Escape'); await screen('main');
  ok('Hideout: quick buttons and the item menu');

  await page.evaluate(() => uiOpen('options', ['main'])); await screen('options');
  await focus(page, '#optMenu .tabs button');
  const set = await walk(page, '#scr-options', 16);
  assert.ok(set.some((n) => n.startsWith('Difficulty')) && set.some((n) => n.startsWith('Reaction time')), set.join(' > '));
  await page.evaluate(() => [...document.querySelectorAll('#optMenu .orow')].find((r) => r.textContent.startsWith('Difficulty')).focus());
  const ai = () => page.evaluate(() => [Settings.efcAiPreset, Settings.efcAi_react]);
  const a0 = await ai(); await page.keyboard.press('ArrowRight'); const a1 = await ai();
  assert.equal(+a1[0], +a0[0] + 1); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowRight');
  const a2 = await ai(); assert.equal(a2[0], 'custom'); assert.ok(a2[1] > a1[1]);
  await page.keyboard.press('Escape'); await screen('main');
  ok('Settings: AI preset and sliders');

  await page.evaluate(() => uiOpen('options', ['main'])); await screen('options');
  await page.evaluate(() => [...document.querySelectorAll('#optMenu .tabs button')].find((b) => b.textContent === 'Handbook').focus()); await page.keyboard.press('Enter'); await page.waitForSelector('.efc-hb');
  const entries = await page.locator('.efc-hb').count(), hb = await walk(page, '#scr-options', entries + 8, { open: true }); // every entry, however many there are
  assert.ok(entries > 20 && hb.includes('Scouting a town unarmed'), hb.join(' > '));
  await page.evaluate(() => [...document.querySelectorAll('.efc-hb')].at(-1).focus()); await page.keyboard.press('Enter');
  const hbOpen = await page.evaluate(() => { const a = document.activeElement, p = a.nextElementSibling, r = p.getBoundingClientRect(), b = p.closest('.orows, #optMenu').getBoundingClientRect(); return [a.getAttribute('aria-expanded'), p.hidden, r.top < Math.min(innerHeight, b.bottom)]; });
  assert.deepEqual(hbOpen, ['true', false, true], 'Enter opens the entry and its text is in view'); await page.keyboard.press('Enter');
  assert.equal(await page.locator('.efc-hb[aria-expanded="true"]').count(), 0, 'Enter again closes it');
  await page.keyboard.press('Escape'); await screen('main');
  ok('Handbook: every entry from the keyboard');

  await page.evaluate(() => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; EFC_LVL.force = true;
    const op = { id: 'op-k', op: 'depot', map: 'claudov', seed: 7, rebel: { id: 'mila', name: 'Mila', level: 1, perks: {} } };
    EFC.loya.op = op; efcCall('loya:start', { op, rebel: op.rebel });
    efcEmit('raid:over', { result: 'extracted', kills: 3, time: 600, extract: 'North gate', value: 4000, items: [{ id: 'pack_s' }] });
  });
  await page.waitForSelector('#efcSumAgain:focus');
  assert.equal(await page.locator('#efcSumHide').isHidden(), true, 'one button leads back to the island, not two with the same label');
  await walk(page, '#efcSum', 1); assert.ok(await active(page, '#efcSumAgain'), 'Tab stays on the summary button');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#efcLvlGo:focus');
  assert.deepEqual(new Set([...await walk(page, '#efcLvl', 2), ...await walk(page, '#efcLvl', 2, { key: 'Shift+Tab' })]), new Set(['Continue']));
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#efcLvl').isHidden(), true);
  ok('summary and level-up: Tab stays in, Enter goes on');
  assert.deepEqual(errors, []);
  await page.close();
}

async function range() {
  const { page, errors } = await openGame({ browser, hash: '#range', noMap: true, w: 960, h: 540, reducedMotion: 'reduce', settings: { map: 'claudov', mode: 'raid', quality: 'low' } });
  await page.waitForFunction(() => EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 300 });
  await page.evaluate(FOCUS);
  await page.evaluate(() => {
    GPUX.halt = true; LOCK.fallback = true;
    window.__at = (x, z, tx, ty, tz) => {
      PL.ent.pos.set(x, 0, z); PL.ent.vel.set(0, 0, 0);
      for (let k = 0; k < 5; k++) matchTick(1 / 30, false);
      camera.position.set(x, 1.62, z); camera.lookAt(tx, ty, tz); camera.updateMatrixWorld(); return efcRangePick()?.kind;
    };
    for (let k = 0; k < 60; k++) matchTick(1 / 30, false);
  });
  assert.equal(await page.evaluate(() => __at(-2.5, 16.2, -3.8, 1.95, 16.2)), 'npc');
  await page.keyboard.press('f'); await page.waitForSelector('.efc-fox.on');
  const talk = await walk(page, '.efc-fox', 6);
  assert.equal(new Set(talk).size, 5); assert.equal(talk[5], talk[0], 'Tab goes round');
  assert.match((await walk(page, '.efc-fox', 2, { key: 'Shift+Tab' }))[1], /Goodbye/);
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  assert.match(await page.textContent('.efc-fox-btn:focus'), /Go on/, 'Enter asks'); while (/Go on|something else/.test(await page.textContent('.efc-fox-btn:focus'))) await page.keyboard.press('Enter');
  assert.equal(await page.locator('.efc-fox-btn.seen').count(), 1, 'and Enter reads on, back to the questions');
  await page.keyboard.press('Escape'); assert.equal(await page.locator('.efc-fox.on').count(), 0);
  ok('Kaiser Cat: Tab and arrows go round, Enter asks, Escape ends the talk');

  assert.equal(await page.evaluate(() => { const B = EFC_TUNE.board, x = (B.x0 + B.x1) / 2; return __at(x, -1.4, x, 1.4, -3); }), 'tune');
  await page.keyboard.press('f'); await page.waitForSelector('.efc-tune.on input:focus');
  const n = await page.locator('.efc-tune :is(button, input)').count(), tune = await walk(page, '.efc-tune', n);
  assert.equal(tune.length, n); assert.ok(await active(page, '#efcTuneSpot'), 'one full round of ' + n);
  await page.keyboard.press('Tab'); await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(() => EFC_TUNE.vals.react.toFixed(2) === (+document.activeElement.value).toFixed(2) && document.activeElement.dataset.k), 'react');
  await page.keyboard.press('Escape'); assert.equal(await page.locator('.efc-tune.on').count(), 0);
  ok('tuning board: Tab goes round, arrows move a slider, Escape closes it');
  assert.deepEqual(errors, []);
  await page.close();
}

async function island() {
  const root = path.join(REPO, 'dist');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
  const srv = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(q.url.split('?')[0])), (e, d) => {
    r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(d);
  }));
  await new Promise((done) => srv.listen(0, '127.0.0.1', done));
  const errors = [], page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(`http://127.0.0.1:${srv.address().port}/island.html#new`);
    await page.waitForSelector('.opening-skip:focus', { timeout: 60000 });
    await page.evaluate(FOCUS);
    assert.equal(new Set(await walk(page, '.campaign-opening', 3)).size, 2);
    await page.keyboard.press('Escape'); await page.waitForSelector('.campaign-opening', { state: 'detached' });
    await focus(page, '[data-label="Party"]'); await page.keyboard.press('Enter');
    await page.waitForSelector('.band-panel:not([hidden])');
    await walk(page, '.band-panel', 8); await walk(page, '.band-panel', 10, { key: 'Shift+Tab' });
    await focus(page, '.kit-open'); await page.keyboard.press('Enter');
    await page.waitForSelector('.kit-screen:not([hidden]) .inv-item:focus');
    await walk(page, '.kit-screen', 5);
    await page.keyboard.press('Escape'); assert.ok(await active(page, '.kit-open'), 'back on the kit button');
    await page.keyboard.press('Escape'); assert.ok(await active(page, '[data-label="Party"]'), 'back on Rebel band');
    await page.evaluate(async () => { const { showEnding } = await import(new URL('island/loya/ending.js', location.href).href); showEnding(JSON.parse(localStorage.getItem('loya-campaign-v1'))); });
    await page.waitForSelector('.loya-end[data-ready]', { timeout: 60000 });
    assert.equal(new Set(await walk(page, '.loya-end', 3)).size, 2);
    await page.keyboard.press('Escape'); await page.waitForSelector('.loya-end', { state: 'detached' });
    assert.ok(await active(page, '[data-label="Party"]'), 'the end screen gives the focus back');
    assert.deepEqual(errors, []);
    ok('island: introduction, band panel, kit and end screen keep Tab in, Escape goes back one step');
  } finally { srv.close(); }
}

try {
  for (const [name, part] of Object.entries({ menu, range, island })) if (!PART || PART === name) await part();
  console.log('loya keyboard: ok');
} finally { await browser.close(); }
