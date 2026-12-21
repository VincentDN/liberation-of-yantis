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

  // click the magazine: project its anchor to the screen
  await page.evaluate(() => { EFC_B3.rot.vy = EFC_B3.rot.vp = 0; EFC_B3.rot.yaw = -0.42; EFC_B3.rot.pitch = 0.14; });
  await page.waitForTimeout(300);
  const at = await page.evaluate(() => {
    const S = EFC_B3, I = S.info, p = new THREE.Vector3(0, I.magHome.y - 0.06, I.magHome.z);
    S.scene.updateMatrixWorld(true); const v = I.group.localToWorld(p).project(S.cam), b = S.r.domElement.getBoundingClientRect();
    return { x: b.left + (v.x + 1) / 2 * b.width, y: b.top + (1 - v.y) / 2 * b.height };
  });
  await page.mouse.click(at.x, at.y);
  const picked = await page.evaluate(() => document.activeElement?.dataset.partSlot);
  assert.equal(picked, 'mag', 'clicking the magazine on the bench picks the magazine slot');
  ok('clicking a part on the gun picks its slot in the panel');

  await dlg.locator('.efc-bench-stage').focus();
  const y1 = await page.evaluate(() => EFC_B3.rot.yaw);
  await page.keyboard.press('ArrowRight');
  assert.ok(await page.evaluate((y) => EFC_B3.rot.yaw > y + 0.1, y1), 'arrow keys turn the gun');
  ok('arrow keys turn the gun');

  await dlg.locator('.efc-bench-close').click();
  await page.waitForFunction(() => !EFC_BENCH.live, null, { timeout: 30000, polling: 100 }); // the close event comes a task after dialog.close()
  const after = await page.evaluate(() => ({ el: EFC_B3.el, gun: EFC_B3.gun, live: EFC_BENCH.live }));
  assert.deepEqual(after, { el: null, gun: null, live: false });
  ok('closing stops the bench');
  assert.deepEqual(errors, []);
  ok('no page errors');
} finally { await browser.close(); }
