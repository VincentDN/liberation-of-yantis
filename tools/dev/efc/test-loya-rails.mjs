// LoYa rail positions (18h-efc-loya-rails.js, Vincent 21 Dec: Partisan's +10 -10 slider): clean positions, the gun key both ways, old
// saves, the stash save, and a part that takes its sight, laser and support hand along. Run after python3 build.py.
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ noMap: true, w: 1152, h: 720 });
const ok = (name) => console.log('ok   ' + name);
try {
  await page.evaluate(() => { efcLazyStart('test'); });
  await page.waitForFunction(() => EFC_LAZY.ready && EFC_LOYA_AK.state === 'ready', null, { timeout: 300000 });
  const norm = await page.evaluate(() => {
    const n = (parts, pos) => efcItemNorm({ id: 'w_ak47', n: 1, mods: { parts, finish: 'stock', pos } }).mods;
    return [n(['part_red']), n(['part_red'], { optic: 0 }), n(['part_red'], { optic: -24, under: -10, mag: 10 }), n(['part_red'], { optic: 999 }),
      n(['part_red'], { optic: 'x' }), n(['part_red'], [1]), n(['part_red', 'part_ak_b33'], { optic: -60 }), n(['part_agrip', 'part_ak_bakelite'], { under: -80 })].map((m) => m.pos || null);
  });
  assert.deepEqual(norm, [null, null, { optic: -20 }, { optic: 40 }, null, null, { optic: -40 }, { under: -30 }]);
  ok('positions snap to 10 mm, stay on the rail and only follow fitted parts; saves without them are left as they were');

  const keys = await page.evaluate(() => [['part_red'], ['part_red', 'part_vgrip', 'part_laser']].flatMap((parts) => ['stock', 'foret'].map((finish) => {
    const def = efcModDef({ id: 'w_ak47', n: 1, mods: { parts, finish, pos: { optic: -20, under: -30, side: 10 } } }), again = weaponDefByKey(def.key);
    return [def.key, again === def, efcWorldItem({ id: 'w_ak47', n: 1, mods: { parts, finish, pos: { optic: -20 } } }).mods.pos.optic, def.adsTime === weaponDef('ak47', def.att, def.camo).adsTime,
      Object.values(worldGunGeometry(def.key).hi).some(Boolean)];
  })));
  assert.deepEqual(keys.map((k) => k[0]), ['ak47~red.at_ob2', 'ak47~red.at_ob2~foret', 'ak47~red.vgrip.laser.at_ob2ub3sf1', 'ak47~red.vgrip.laser.at_ob2ub3sf1~foret']);
  assert.ok(keys.every((k) => k[1] && k[2] === -20 && k[3] && k[4]), JSON.stringify(keys));
  ok('the gun key carries the places and reads back to the same gun, with the same numbers');

  const moved = await page.evaluate(() => {
    const at = (key, slot) => { const I = buildGunModel(key); I.group.updateMatrixWorld(true); const b = new THREE.Box3(); efcRailParts(I, slot).forEach((o) => b.expandByObject(o)); return { z: b.min.z, x: b.min.x, ads: I.adsZ, dot: I.dot && I.dot.getWorldPosition(new THREE.Vector3()).z, hand: I.gripL.z, laser: I.laser && I.laser.z, rail: I.mount.optic.y, y: b.min.y }; };
    return { red: [at('ak47~red', 'optic'), at('ak47~red.at_ob2', 'optic')], grip: ['vgrip', 'ak_rk1'].map((p) => [at('ak47~' + p, 'under'), at('ak47~' + p + '.at_ub3', 'under')]),
      laser: [at('ak47~laser', 'side'), at('ak47~laser.at_sf1', 'side')], b33: at('ak47~red.ak_b33', 'optic'),
      flank: ((I) => { I.group.updateMatrixWorld(true); const b = new THREE.Box3(); efcRailParts(I, 'side').forEach((o) => b.expandByObject(o)); return { side: I.mount.side.x, beam: I.laser.x, out: b.max.x }; })(buildGunModel('ak47~laser')) };
  });
  const near = (a, b, why) => assert.ok(Math.abs(a - b) < 1e-4, why + ': ' + a + ' / ' + b);
  const [r0, r1] = moved.red; near(r1.z - r0.z, 0.02, 'sight'); near(r1.ads - r0.ads, 0.02, 'eye'); near(r1.dot - r0.dot, 0.02, 'dot');
  for (const [g0, g1] of moved.grip) { near(g1.z - g0.z, 0.03, 'grip'); near(g1.hand - g0.hand, 0.03, 'support hand'); }
  near(moved.laser[1].z - moved.laser[0].z, -0.01, 'laser box'); near(moved.laser[1].laser - moved.laser[0].laser, -0.01, 'laser beam');
  // the box itself: the short rail it brings (19) starts inside the wood
  assert.ok(moved.flank.side > 0.01 && moved.flank.beam > moved.flank.side && moved.flank.out > moved.flank.beam, 'the laser is on the outside of the right flank: ' + JSON.stringify(moved.flank));
  assert.ok(moved.b33.y < moved.b33.rail + 0.001, 'a sight stands on the B-33, not over it');
  ok('sight, eye, dot, laser and support hand move with their part');

  await page.evaluate(() => {
    efcStash().items = [{ id: 'w_ak47', n: 1, mag: 25, res: 50, mods: { parts: ['part_red'], finish: 'stock' } }];
    efcStash().loadout = efcInvNew(); efcStashSave(); uiGo('hideout');
  });
  await page.locator('#efcOpStash [data-efc-id="w_ak47"]').click();
  await page.locator('[data-op-stash-bench]').click();
  const bench = page.locator('.efc-bench');
  await bench.locator('[data-bench-slot=optic] [data-rail-step="-10"]').click();
  await bench.locator('.efc-bench-save').click();
  const saved = await page.evaluate(() => { efcStashCur = null; const it = efcCall('stash:get').items[0]; return [it.mods, it.mag, efcModApply(it, ['part_holo'], 'stock').mods.pos, efcModApply(it, [], 'desert').mods]; });
  assert.deepEqual(saved, [{ parts: ['part_red'], finish: 'stock', pos: { optic: -10 } }, 25, { optic: -10 }, { parts: [], finish: 'desert' }]);
  ok('the stash keeps the place through a save and reload, and drops it with the part');
  assert.deepEqual(errors, []);
  ok('no page errors');
} finally { await browser.close(); }
