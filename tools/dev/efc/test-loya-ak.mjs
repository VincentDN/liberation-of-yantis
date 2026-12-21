// LoYa P0-2 and P0-3: the AKMS (18g-efc-loya-ak.js: Claudov's AK-74M Zenitco with the AKMN wood from assets/guns/akm.glb) loads, each workbench part
// shows its own mesh and changes the gun's numbers, no other gun is moddable, and the range workbench (66-efc-range-workbench.js)
// opens the workbench screen for the AK in hand. Run after python3 build.py, over http:
// EFC_TEST_URL=http://127.0.0.1:8000/index.html node tools/dev/efc/test-loya-ak.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: 960, h: 540, settings: { map: 'claudov', mode: 'raid', quality: 'low' } });
const ok = (name) => console.log('ok   ' + name);
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing'
    && EFC_LOYA_AK.state && EFC_LOYA_AK.state !== 'loading', null, { timeout: 400000, polling: 500 });
  const gun = await page.evaluate(() => {
    const count = (key) => { const ids = []; buildGunModel(key).group.traverse((o) => { if (o.isMesh) ids.push(o.geometry.uuid); }); return ids.sort().join(); };
    const factory = count('ak47'), rows = {};
    for (const key of efcCall('weaponmods:parts').map((d) => d.part.key)) {
      const def = weaponDef('ak47', [key]);
      rows[key] = { fits: def.att.includes(key), meshes: count(def.key) !== factory || (key === 'xmag' && buildGunModel(def.key).magExt > 1) };
    }
    const full = weaponDef('ak47', ['ak_hex', 'acog', 'ak_railhg', 'ak_rk1', 'laser', 'ak_rk3', 'ak_pt1', 'ak_drum']);
    return { state: EFC_LOYA_AK.state, nodes: Object.keys(EFC_LOYA_AK.parts || {}).length, rows, full: [full.att.length, full.mag, !!full.silent, full.laser === true],
      others: Object.keys(WEAPONS).filter((k) => k !== 'ak47' && efcCall('weaponmods:slots', { id: 'w_' + k, n: 1 })?.length), loot: efcCall('weaponmods:parts').length };
  });
  assert.equal(gun.state, 'ready', 'the AK file loaded');
  assert.equal(gun.nodes, 19, 'base, rail and every part node');
  for (const [key, row] of Object.entries(gun.rows)) assert.ok(row.fits && row.meshes, key + ' ' + JSON.stringify(row));
  assert.deepEqual(gun.full, [8, 75, true, true], 'a full eight-part build: drum, hex can, laser');
  assert.deepEqual(gun.others, [], 'every other gun stays fixed');
  assert.equal(gun.loot, Object.keys(gun.rows).length);
  ok(`AKMS (Zenitco base, wood from the gun file), ${gun.loot} parts each with its own mesh, eight at once, no other gun moddable`);

  const bench = await page.evaluate(() => {
    for (let k = 0; k < 30; k++) matchTick(1 / 30, false);
    const it = EFC_RANGE.guns.find((g) => g.kind === 'bench'), b = new THREE.Box3().setFromObject(it.gun, true);
    return { found: !!it, gunOnTop: b.min.y > EFC_RBENCH.top - 0.01 && b.min.y < EFC_RBENCH.top + 0.05, open: efcRangeTakeItem(it),
      dialog: EFC_BENCH.dialog.open, overlay: efcUiOverlayOpen(), held: curW().def.id, slots: EFC_BENCH.dialog.querySelectorAll('[data-part-slot]').length };
  });
  assert.deepEqual(bench, { found: true, gunOnTop: true, open: true, dialog: true, overlay: true, held: 'ak47', slots: 9 });
  const dlg = page.locator('.efc-bench');
  await dlg.locator('[data-part-slot=optic]').selectOption('part_red');
  await dlg.locator('[data-part-slot=mag]').selectOption('part_ak_drum');
  await dlg.locator('[data-part-slot=stock]').selectOption('part_ak_pt1');
  assert.match(await dlg.locator('.efc-bench-stats').textContent(), /75 rounds/);
  await dlg.locator('.efc-bench-save').click();
  // a dialog's close event comes a task after dialog.close(), and it is what hides the overlay: wait for it
  await page.waitForFunction(() => !efcUiOverlayOpen(), null, { timeout: 30000, polling: 100 });
  const saved = await page.evaluate(() => {
    for (let k = 0; k < 10; k++) matchTick(1 / 30, false);
    const onBench = EFC_RBENCH.item.gun.userData.key === curW().def.key && EFC_RBENCH.item.gun.parent === EFC_RBENCH.item.obj;
    return [EFC_BENCH.dialog.open, efcUiOverlayOpen(), MATCH.state, curW().def.att.slice(), curW().mag, onBench];
  });
  assert.deepEqual(saved, [false, false, 'playing', ['red', 'ak_drum', 'ak_pt1'], 75, true]);
  ok('range workbench: F opens the workbench screen for the AK in hand, all nine slots, the saved build is in hand and on the bench');
  const slow = await page.evaluate(() => {
    const rank = EFC_SLOWMO.perk.rank, used = efcSlowmoPress(), r = [rank, used, EFC_SLOWMO.factor, EFC_SLOWMO.perk.left];
    for (let k = 0; k < 150; k++) matchTick(1 / 30, false);
    return r.concat([EFC_SLOWMO.perk.cool > 0]);
  });
  assert.deepEqual(slow, [3, true, 0.5, 4, true], 'slow-mo at its top rank in the range');
  ok('slow-mo at rank 3 in the range: half speed for 4 s, then the cooldown');
  assert.deepEqual(errors, []);
  ok('no page errors');
} finally {
  await browser.close();
}
