// LoYa P0-2 and P0-3: the low-poly AK-47 (18g-efc-loya-ak.js, assets/guns/akm.glb) loads and replaces the engine AK, each workbench part
// shows its own mesh and changes the gun's numbers, no other gun is moddable, and the range's AK parts table (66-efc-range-akparts.js)
// holds every AK part and fits it to the AK in hand. Run after python3 build.py, over http:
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
    for (const key of efcAkPartKeys()) {
      const def = weaponDef('ak47', [key]);
      rows[key] = { fits: def.att.includes(key), meshes: count(def.key) !== factory || (key === 'xmag' && buildGunModel(def.key).magExt > 1), part: efcAkPartModel(key).children.length > 0 };
    }
    const full = weaponDef('ak47', ['ak_hex', 'acog', 'ak_railhg', 'ak_rk1', 'laser', 'ak_rk3', 'ak_pt1', 'ak_drum']);
    return { state: EFC_LOYA_AK.state, nodes: Object.keys(EFC_LOYA_AK.parts || {}).length, rows, full: [full.att.length, full.mag, !!full.silent, full.laser === true],
      others: Object.keys(WEAPONS).filter((k) => k !== 'ak47' && efcCall('weaponmods:slots', { id: 'w_' + k, n: 1 })?.length), loot: efcCall('weaponmods:parts').length };
  });
  assert.equal(gun.state, 'ready', 'the AK file loaded');
  assert.equal(gun.nodes, 19, 'base, rail and every part node');
  for (const [key, row] of Object.entries(gun.rows)) assert.ok(row.fits && row.meshes && row.part, key + ' ' + JSON.stringify(row));
  assert.deepEqual(gun.full, [8, 75, true, true], 'a full eight-part build: drum, hex can, laser');
  assert.deepEqual(gun.others, [], 'every other gun stays fixed');
  assert.equal(gun.loot, Object.keys(gun.rows).length);
  ok(`AK-47 from the gun file, ${gun.loot} parts each with its own mesh, eight at once, no other gun moddable`);

  const table = await page.evaluate(() => {
    for (let k = 0; k < 30; k++) matchTick(1 / 30, false);
    const parts = EFC_RANGE.guns.filter((g) => g.kind === 'akpart'), top = EFC_RANGE.cab.h, C = EFC_AKPARTS;
    const off = parts.filter((p) => { const b = new THREE.Box3().setFromObject(p.obj.children[0], true); return b.min.y < top - 0.01 || b.min.y > top + 0.05 || b.min.x < C.x0 - 0.1 || b.max.x > C.x1 + 0.1; }).map((p) => p.wkey);
    const take = (key) => efcRangeTakeItem(parts.find((p) => p.wkey === key));
    const fitted = ['ak_drum', 'red', 'ak_pt1'].map(take);
    const a = [curW().def.id, curW().def.att.slice(), curW().mag];
    take('ak_bakelite'); take('red'); // another magazine in the same slot, the red dot off again
    return { n: parts.length, keys: efcAkPartKeys().length, off, fitted, a, b: [curW().def.att.slice(), curW().mag] };
  });
  assert.equal(table.n, table.keys, 'every AK part lies on the table');
  assert.deepEqual(table.off, [], 'every part rests on the cabinet top');
  assert.deepEqual(table.fitted, [true, true, true]);
  assert.deepEqual(table.a, ['ak47', ['red', 'ak_drum', 'ak_pt1'], 75]);
  assert.deepEqual(table.b, [['ak_bakelite', 'ak_pt1'], 30]);
  ok(`AK parts table: ${table.n} parts on the cabinet, F fits a part to the AK, swaps a slot and takes a part off`);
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
