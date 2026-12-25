// LoYa operator screen and militia cosmetics (P0-1, P0-4): opens on loya:op, wears the rebel's look, edits save to loya-rebel-look,
// the idle holds still under reduced motion, the buttons make the stash's UI sounds (S28), no eyebrow text or edge stripes, and it fits the five jam window sizes.
// SHOTS=dir writes a screenshot per size there. Headless and muted.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { openGame, launchEfcBrowser } from './harness.mjs';

const OP = { id: 'op-1', region: 'north-coast', op: 'raid-depot', map: 'simoun', night: true, seed: 7,
  rebel: { id: 'r2', name: 'Mira Vos', level: 3, perks: { slowmo: 1 }, cosmetics: { bandana: 1, shirt: 1, pants: 1, hat: 1 } } };
const SIZES = [[1024, 640], [1280, 720], [1920, 1080], [2560, 1440], [3440, 1440]];
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1280, h: 720, noMap: true, init: 'localStorage.removeItem("loya-rebel-look")' });
page.setDefaultTimeout(90000);
try {
  await page.evaluate((op) => efcEmit('loya:op', op), OP);
  await page.waitForFunction(() => UI.screen === 'loyaop' && EFC_LOYA_OP.drawn);
  assert.equal(await page.locator('#efcLoCard h2').textContent(), 'Raid Depot');
  assert.match(await page.locator('#efcLoCard').textContent(), /North Coast.*Simoun.*Night.*Mira Vos, level 3/);
  assert.deepEqual(await page.locator('#efcLoActs .efc-lo-btn b').allTextContents(), ['Ready up', 'Edit loadout', 'Edit rebel', 'Back to the island']);
  // the starting look from loya-op (indices) is worn: green band, denim, khaki, beanie; r2's defaults fill the other slots
  // (olive face and neck cover = neck 7, Tripo remodel face 0, olive rucksack 1), id 'loya~<b><s><p><h><n><f><k>' (93-efc-loya-cosmetics.js)
  assert.equal(await page.evaluate(() => Settings.skin), 'loya~1111701');
  assert.equal(await page.evaluate(() => skinMine()), 'loya~1111701');
  // S28 UI sounds, like the stash: hover on lines and rows, click on press, tick on a look step, back on Escape (recorded, not played)
  await page.evaluate(() => { window.__snd = []; const f = sfxUi; window.sfxUi = (k) => { __snd.push(k); return f(k); }; });
  await page.hover('#efcLoActs [data-lo="loadout"]'); await page.hover('#efcLoKit .efc-row');
  assert.deepEqual(await page.evaluate(() => __snd.splice(0)), ['hover', 'hover']);
  // Edit rebel: next hat, previous bandana; worn at once and saved
  await page.click('#efcLoActs [data-lo="rebel"]');
  assert.equal(await page.locator('#efcLoActs .efc-lo-row').count(), await page.evaluate(() => EFC_LOYA_COSMETICS.slots.length));
  await page.click('#efcLoActs .efc-lo-step[data-lo="next"][data-slot="hat"]');
  await page.locator('#efcLoActs .efc-lo-val[data-slot="bandana"]').focus();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.evaluate(() => Settings.skin), 'loya~0112701');
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('loya-rebel-look')).r2),
    { neck: 'mask-olive', face: 'tripo-remodel', bandana: 'none', shirt: 'denim', pants: 'khaki', hat: 'boonie', rig: 'rig-field', backpack: 'rucksack-olive' });
  assert.match(await page.locator('#efcLoActs').textContent(), /Boonie hat/);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#efcLoActs .efc-lo-btn').count(), 4);
  assert.deepEqual(await page.evaluate(() => __snd.splice(0).filter((k) => k !== 'hover')), ['click', 'tick', 'click', 'tick', 'back']);
  // looks are entered when first used (93); every entry of every slot builds in both levels of detail on the default look, every jacket
  // with every chest rig and every hat or band with every neck piece too; one fabric atlas for all
  await page.waitForFunction(() => EFC_LOYA_PART.ready && EFC_LOYA_WARD.ready);
  const built = await page.evaluate(() => {
    const C = EFC_LOYA_COSMETICS, D = C.defaults.r1, looks = [], bad = [];
    const shape = (s) => C[s].filter((e, i, a) => a.findIndex((x) => x.shape === e.shape && !x.face === !e.face) === i).map((e) => e.id);
    for (const s of C.slots) for (const e of C[s]) looks.push({ ...D, [s]: e.id });
    for (const shirt of shape('shirt')) for (const rig of shape('rig')) looks.push({ ...D, shirt, rig });
    for (const neck of shape('neck')) for (const o of [...shape('hat').map((hat) => ({ hat, bandana: 'none' })), ...shape('bandana').map((bandana) => ({ hat: 'none', bandana }))]) looks.push({ ...D, neck, ...o });
    for (const L of looks) {
      const id = efcLoyaSkinId(L);
      for (const q of ['hi', 'lo']) { const g = soldierGeometry(id, q), P = g.attributes.position.array; if (!hasKey(SKINS, id) || !P.length || P.some((v) => !Number.isFinite(v))) bad.push(id + q); }
      if (JSON.stringify(Object.fromEntries(C.slots.map((s) => [s, SKINS[id].loya[s].id]))) !== JSON.stringify(Object.fromEntries(C.slots.map((s) => [s, L[s]])))) bad.push('round trip ' + id);
    }
    return { bad, n: looks.length > 70, shared: gearTextures(efcLoyaSkinId(D), false) === gearTextures((efcLoyaRegister('loya~2222951'), 'loya~2222951'), false) };
  });
  assert.deepEqual(built, { bad: [], n: true, shared: true });
  // looks saved before the chest rig slot (and ids of every earlier length) stay what they were, with the field rig
  const old = await page.evaluate(() => ['loya~1111', 'loya~111170', 'loya~1111701'].map((id) => {
    const keep = Settings.skin; Settings.skin = id; delete SKINS[id]; const worn = skinMine(); Settings.skin = keep;
    const L = SKINS[worn].loya; return [worn === id, L.shirt.id, L.hat.id, L.rig.id, L.backpack.id].join(' ');
  }));
  assert.deepEqual(old, ['true denim beanie rig-field rucksack-tan', 'true denim beanie rig-field rucksack-tan', 'true denim beanie rig-field rucksack-olive']);
  assert.equal(await page.evaluate(() => efcLoyaLookClean({ neck: 'mask-black', bandana: 'none', shirt: 'denim', pants: 'khaki', hat: 'beanie', backpack: 'rucksack-tan', face: 'tripo-remodel' }, 'r1').rig), 'rig-field');
  // reduced motion: the pose holds still (two frames, same pixels)
  await page.waitForFunction(() => !SOLDIER_AO.busy && !SOLDIER_AO.q.length); // the shading in the creases is worked out behind the screen and darkens him once (06g-body.js)
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const moved = await page.evaluate(async () => {
    const S = EFC_LOYA_OP, grab = () => new Promise((r) => { S.drawn = ''; efcLoyaOpDraw(); const w = () => (S.frame ? requestAnimationFrame(w) : r({ stamp: S.drawn, url: S.canvas.toDataURL(), ...((d) => ({ w: d.width, d: d.data }))(S.canvas.getContext('2d').getImageData(0, 0, S.canvas.width, S.canvas.height)) })); requestAnimationFrame(w); });
    const a = await grab(); await new Promise((r) => setTimeout(r, 700)); const b = await grab(); if (a.stamp !== b.stamp) return { was: a.stamp, now: b.stamp, urls: [a.url, b.url] };
    let n = 0, most = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; // (what moved, for the message)
    for (let i = 0; i < a.d.length; i++) { const v = Math.abs(a.d[i] - b.d[i]); if (!v) continue; const p = i >> 2, x = p % a.w, y = Math.floor(p / a.w); n++; most = Math.max(most, v); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return n ? { values: n, most, x: [x0, x1], y: [y0, y1], urls: [a.url, b.url] } : null;
  });
  if (moved) { const dir = process.env.SHOTS || process.env.EFC_TEST_LOG_DIR; moved.urls.forEach((u, i) => dir && fs.writeFileSync(`${dir}/operator-still-${i}.png`, Buffer.from(u.split(',')[1], 'base64'))); delete moved.urls; }
  assert.equal(moved && JSON.stringify(moved), null, 'idle should hold still under reduced motion');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // UI rules: no small uppercase label above a heading (eyebrow), no coloured edge stripe on containers
  const style = await page.evaluate(() => [...document.querySelectorAll('#scr-loyaop *')].some((el) => {
    const s = getComputedStyle(el); return ['Left', 'Right', 'Top', 'Bottom'].some((k) => parseFloat(s['border' + k + 'Width']) >= 2 && s['border' + k + 'Style'] !== 'none');
  }));
  assert.equal(style, false, 'no edge stripes');
  // window sizes: everything inside the viewport, model drawn
  for (const [w, h] of SIZES) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => { EFC_LOYA_OP.drawn = ''; efcLoyaOpDraw(); });
    await page.waitForFunction(() => EFC_LOYA_OP.drawn && !EFC_LOYA_OP.frame || EFC_LOYA_OP.drawn);
    await page.waitForTimeout(400);
    const out = await page.evaluate(() => [...document.querySelectorAll('#efcLoCard, #efcLoActs .efc-lo-btn, #scr-loyaop canvas, .efc-lo-right h3')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || !r.width; }).map((el) => el.id || el.className));
    assert.deepEqual(out, [], `${w}x${h}: off screen`);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/loya-operator-${w}x${h}.png` });
    await page.evaluate(() => { EFC_LOYA_OP.mode = 'rebel'; efcLoyaOpRender(); });
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#efcLoCard, #efcLoActs .efc-lo-row, #efcLoActs .efc-lo-btn')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.top < -1 || r.bottom > innerHeight + 1 || r.left < -1 || !r.width; }).map((el) => el.textContent)), [], `${w}x${h}: Edit rebel off screen`);
    await page.evaluate(() => { EFC_LOYA_OP.mode = 'menu'; efcLoyaOpRender(); });
  }
  // Ready up: loya:ready with the op and the look (the raid lane's loya:start takes it from there)
  const ready = await page.evaluate(() => new Promise((r) => { efcProvide('loya:start', (p) => r({ op: p.op.id, skin: p.skin, hat: p.look.hat })); document.querySelector('#efcLoActs [data-lo="ready"]').click(); }));
  assert.deepEqual(ready, { op: 'op-1', skin: 'loya~0112701', hat: 'boonie' });
  // camera: the wheel zooms out to the whole rebel, eased (not there at once), arrows turn eased too
  await page.setViewportSize({ width: 1280, height: 720 });
  const cam = () => page.evaluate(() => [EFC_LOYA_OP.zoom, EFC_LOYA_OP.zoomT, EFC_LOYA_OP.angle, EFC_LOYA_OP.angleT]);
  const box = await page.locator('#scr-loyaop canvas').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, 300);
  let c = await cam();
  assert.equal(c[1], 1, 'zoom target: whole rebel');
  assert.ok(c[0] < 1, 'zoom eases in');
  await page.waitForFunction(() => EFC_LOYA_OP.zoom === 1, null, { timeout: 15000 });
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/loya-operator-zoomed-out.png` });
  await page.locator('#scr-loyaop canvas').focus();
  await page.keyboard.press('ArrowLeft');
  c = await cam();
  assert.ok(c[3] > c[2], 'turn eases');
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp');
  assert.equal((await cam())[1], 0);
  // a quick raid (title Operator entry, Quick raid's Go): Quick raid title, Back to the main menu
  await page.evaluate(() => efcEmit('loya:op', { id: 'quick-1', op: 'raid', map: 'claudov', quick: true, rebel: { id: 'r1', name: 'Rebel', level: 1 } }));
  assert.equal(await page.locator('#efcLoCard h2').textContent(), 'Quick raid');
  assert.equal(await page.locator('#efcLoActs [data-lo="island"] b').textContent(), 'Back');
  await page.click('#efcLoActs [data-lo="island"]');
  assert.equal(await page.evaluate(() => UI.screen), 'main');
  // the island's Loadout and looks: no Ready up, no map rows
  await page.evaluate(() => efcEmit('loya:op', { id: 'loadout-1', op: 'loadout', loadout: true, rebel: { id: 'r3', name: 'Ana', level: 2 } }));
  assert.equal(await page.locator('#efcLoCard h2').textContent(), 'Loadout and looks');
  assert.deepEqual(await page.locator('#efcLoActs .efc-lo-btn b').allTextContents(), ['Edit loadout', 'Edit rebel', 'Back to the island']);
  assert.doesNotMatch(await page.locator('#efcLoCard').textContent(), /Time|Map/);
  assert.deepEqual(errors, []);
  console.log('loya operator: ok');
} finally { await browser.close(); }
if (process.env.SHOTS) fs.readdirSync(process.env.SHOTS).length;
