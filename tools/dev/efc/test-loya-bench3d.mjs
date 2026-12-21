// LoYa 3D workbench stage (50b-efc-loya-bench3d.js, Vincent 20 Dec): the range workbench draws the AK live on Partisan's lit bench,
// a part change rebuilds the gun on the bench, dragging turns it with handling foley, clicking a part picks its slot in the panel,
// arrow keys turn it, and closing stops the drawing. Run after python3 build.py.
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: 1280, h: 720, settings: { map: 'claudov', mode: 'raid', quality: 'low' } });
const ok = (name) => console.log('ok   ' + name);
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing'
    && EFC_LOYA_AK.state && EFC_LOYA_AK.state !== 'loading', null, { timeout: 400000, polling: 500 });
  await page.evaluate(() => { window.__foley = []; efcOn('workbench:turn-foley', (cue) => window.__foley.push(cue)); });
  const open = await page.evaluate(() => efcRangeTakeItem(EFC_RANGE.guns.find((g) => g.kind === 'bench')));
  assert.ok(open, 'the range bench opens');
  await page.evaluate(() => { GPUX.halt = true; }); // the range behind the dialog need not draw: software rendering is slow
  const dlg = page.locator('.efc-bench');
  await page.waitForFunction(() => EFC_B3.key === 'ak47' && EFC_B3.gun, null, { timeout: 30000 });
  const stage = await page.evaluate(() => ({ live: EFC_BENCH.live, canvas: !!document.querySelector('.efc-bench-stage canvas.efc-b3-canvas'), img: !!document.querySelector('.efc-bench-stage img') }));
  assert.deepEqual(stage, { live: true, canvas: true, img: false });
  ok('the bench draws the AK live, no flat picture');

  await dlg.locator('[data-part-slot=mag]').selectOption('part_ak_drum');
  await page.waitForFunction(() => EFC_B3.key === efcModDef({ ...EFC_BENCH.session.item, mods: { parts: EFC_BENCH.session.parts, finish: 'stock' } }).key, null, { timeout: 10000 });
  assert.match(await page.evaluate(() => EFC_B3.key), /ak_drum/);
  ok('a part change puts that build on the bench');

  const box = await dlg.locator('.efc-bench-stage').boundingBox();
  const yaw0 = await page.evaluate(() => EFC_B3.rot.yaw);
  await page.mouse.move(box.x + box.width * 0.1, box.y + box.height * 0.1); await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.12, { steps: 12 }); await page.mouse.up();
  const turn = await page.evaluate((y0) => ({ turned: Math.abs(EFC_B3.rot.yaw - y0) > 0.5, foley: window.__foley.filter((c) => c === 'handle').length }), yaw0);
  assert.ok(turn.turned && turn.foley >= 2, 'drag turns with handling foley ' + JSON.stringify(turn));
  ok('dragging turns the gun, with handling foley');

  // click the magazine: project the middle of the part to the screen
  await page.evaluate(() => efcB3Hero(true));
  await page.waitForTimeout(300);
  const at = await page.evaluate(() => {
    const S = EFC_B3; efcB3CamPlace(); S.scene.updateMatrixWorld(true); S.cam.updateMatrixWorld(true);
    const v = S.info.group.localToWorld(efcB3Aim('mag').at).project(S.cam), b = S.r.domElement.getBoundingClientRect();
    return { x: b.left + (v.x + 1) / 2 * b.width, y: b.top + (1 - v.y) / 2 * b.height };
  });
  await page.mouse.click(at.x, at.y);
  const picked = await page.evaluate(() => document.activeElement?.dataset.partSlot);
  assert.equal(picked, 'mag', 'clicking the magazine on the bench picks the magazine slot');
  await page.waitForFunction(() => EFC_B3.slot === 'mag' && !EFC_B3.move, null, { timeout: 30000 });
  assert.ok(await page.evaluate(() => EFC_B3.look.distanceTo(efcB3Aim('mag').at) < 1e-6 && EFC_B3.dist < EFC_B3.hero.dist - 0.3), 'the camera is on the magazine');
  ok('clicking a part on the gun snaps the camera to it and picks its slot in the panel');

  const sound = await page.evaluate(() => { const a = efcB3Ease(0, 1.7), b = efcB3Ease(1, 1.7), top = Math.max(...Array.from({ length: 101 }, (_, i) => efcB3Ease(i / 100, 1.7))); return [a, b, top]; });
  assert.ok(sound[0] === 0 && Math.abs(sound[1] - 1) < 1e-9 && sound[2] > 1.01 && sound[2] < 1.08, 'the snap overshoots a touch and lands ' + sound);

  // the underbarrel grip along its rail: -10, +10, the slider, the end stops, and by hand on the gun
  await dlg.locator('[data-part-slot=under]').selectOption('part_vgrip');
  const rail = dlg.locator('[data-bench-slot=under] .efc-bench-rail'), under = () => page.evaluate(() => EFC_B3.info.spec.pos?.under || 0);
  assert.equal(await dlg.locator('[data-bench-slot=mag] .efc-bench-rail').count(), 0, 'no slider for a magazine');
  await rail.locator('[data-rail-step="-10"]').click(); await rail.locator('[data-rail-step="-10"]').click();
  assert.equal(await under(), -20); assert.equal(await rail.locator('output').textContent(), '\u221220 mm');
  await rail.locator('[data-rail-step="10"]').click();
  assert.equal(await under(), -10);
  await rail.locator('input').focus(); await page.keyboard.press('End');
  assert.equal(await under(), 0); assert.equal(await rail.locator('[data-rail-step="10"]').getAttribute('aria-disabled'), 'true');
  await rail.locator('[data-rail-step="10"]').dispatchEvent('click');
  assert.equal(await under(), 0, 'the end of the rail holds');
  await page.waitForFunction(() => EFC_B3.slot === 'under' && !EFC_B3.move && !EFC_B3.slides.length, null, { timeout: 30000 });
  const grab = await page.evaluate(() => {
    const S = EFC_B3; S.reduce = true; S.pivot.rotation.set(S.rot.pitch, S.rot.yaw, 0); efcB3CamPlace(); S.scene.updateMatrixWorld(true); S.cam.updateMatrixWorld(true);
    const b = S.r.domElement.getBoundingClientRect(), at = efcB3Aim('under').at, px = (p) => { const v = S.info.group.localToWorld(p).project(S.cam); return { x: b.left + (v.x + 1) / 2 * b.width, y: b.top + (1 - v.y) / 2 * b.height }; };
    return [px(at.clone()), px(at.clone().setZ(at.z + 0.03))];
  });
  await page.mouse.move(grab[0].x, grab[0].y); await page.mouse.down(); await page.mouse.move(grab[1].x, grab[1].y, { steps: 6 }); await page.mouse.up();
  assert.equal(await under(), -30, 'dragging the grip 30 mm back slides it');
  ok('the grip slides in 10 mm steps by button, slider and hand');

  await dlg.locator('.efc-b3-whole').click();
  await page.waitForFunction(() => !EFC_B3.slot && !EFC_B3.move && Math.abs(EFC_B3.dist - EFC_B3.hero.dist) < 1e-6, null, { timeout: 30000 });
  ok('Whole gun brings the camera back');

  await dlg.locator('.efc-bench-stage').focus();
  const y1 = await page.evaluate(() => EFC_B3.rot.yaw);
  await page.keyboard.press('ArrowRight');
  assert.ok(await page.evaluate((y) => EFC_B3.rot.yaw > y + 0.1, y1), 'arrow keys turn the gun');
  ok('arrow keys turn the gun');

  await dlg.locator('.efc-bench-save').click();
  const held = await page.evaluate(() => [EFC.inv.slots.primary.mods.pos, curW().def.key, curW().def.pos]);
  assert.deepEqual(held, [{ under: -30 }, 'ak47~vgrip.ak_drum.at_ub3', { under: -30 }]);
  ok('the saved place is on the gun in hand');
  await page.waitForFunction(() => !EFC_BENCH.live, null, { timeout: 30000, polling: 100 }); // the close event comes a task after dialog.close()
  const after = await page.evaluate(() => ({ el: EFC_B3.el, gun: EFC_B3.gun, live: EFC_BENCH.live }));
  assert.deepEqual(after, { el: null, gun: null, live: false });
  ok('saving closes and stops the bench');
  assert.deepEqual(errors, []);
  ok('no page errors');
} finally { await browser.close(); }
