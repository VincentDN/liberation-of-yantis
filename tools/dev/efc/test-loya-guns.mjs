// The M4A1, SIG Spear, SKS, RPK (18i, 18j; Vincent 21 Dec 2026) StG 44 (18k, 22 Dec) and SAK-21 (18m, 23 Dec) on the workbench, next to the AK (test-loya-ak.mjs): every part fits and
// changes the gun, first person and world, saves keep the build, the range bench works on the gun in hand, the SKS changes how it reloads.
// EFC_TEST_URL=http://127.0.0.1:8000/index.html node tools/dev/efc/test-loya-guns.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: 960, h: 540, settings: { map: 'claudov', mode: 'raid', quality: 'low' } });
const ok = (name) => console.log('ok   ' + name);
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 120000, polling: 300 });
  await page.evaluate(() => efcLazyStart('test'));
  await page.waitForFunction(() => EFC_LAZY.ready && ![EFC_RPKC_GLB.state, EFC_STG44.state, EFC_SAK.state].some((s) => ['', 'loading'].includes(s)), null, { timeout: 60000, polling: 200 });
  const SLOTS = ['optic', 'muzzle', 'handguard', 'under', 'side', 'grip', 'stock', 'mag'];
  const guns = await page.evaluate(() => Object.fromEntries(['m4', 'spear', 'sks', 'rpk', 'stg44', 'sak21'].map((gun) => {
    const item = { id: 'w_' + gun, n: 1 }, bad = [], per = {};
    const look = (key) => { const I = buildGunModel(key), ids = [String(I.magExt || 1)], b = new THREE.Box3(); I.group.traverse((o) => { if (o.isMesh) { o.updateWorldMatrix(true, false); const p = o.getWorldPosition(new V3()); ids.push(o.geometry.uuid + o.material.uuid + p.toArray().map((v) => v.toFixed(4))); } }); return ids.sort().join(); };
    const factory = look(gun), parts = efcCall('weaponmods:parts').filter((d) => efcCall('weaponmods:fit', item, d.id));
    for (const d of parts) {
      const slot = efcCall('weaponmods:fit', item, d.id), norm = efcItemNorm({ ...item, mods: { parts: [d.id], finish: 'foret' } }), def = efcCall('weaponmods:definition', norm);
      per[slot] = (per[slot] || 0) + 1;
      const world = buildWorldGun(def.key), base = WEAPONS[gun], stat = JSON.stringify([def.mods, def.mag]) !== JSON.stringify([base.mods, base.mag]);
      if (!def.att.includes(d.part.key) || look(weaponDef(gun, [d.part.key]).key) === factory || !world.group.children.length || weaponDefByKey(def.key).key !== def.key
        || netWeaponDef({ w: gun, g: def.key }).key !== def.key || !(stat || slot === 'furniture')) bad.push(d.id);
    }
    return [gun, { bad, per, slots: efcCall('weaponmods:slots', item).map((s) => s.slot).sort(), free: efcCall('weaponmods:slots', { ...item, free: true }).length }];
  })));
  for (const [gun, r] of Object.entries(guns)) {
    assert.deepEqual(r.bad, [], gun + ': every part fits, shows and counts');
    assert.deepEqual(r.slots, [...SLOTS, ...(gun === 'stg44' ? ['furniture'] : [])].sort(), gun);
    assert.equal(r.free, 0, 'a free kit gun stays as it is');
    for (const s of SLOTS) assert.ok(r.per[s] >= 1, gun + ' ' + s);
  }
  ok('M4, SIG Spear, SKS, RPK, StG 44 and SAK-21: ' + Object.entries(guns).map(([g, r]) => g + ' ' + Object.values(r.per).reduce((a, b) => a + b)).join(', ') + ' parts, each fits, shows, counts and survives save and network');

  const m = await page.evaluate(() => {
    const at = (gun, ...att) => { const d = weaponDef(gun, att), I = buildGunModel(d.key); return { d, I, tip: +I.muzzle.position.z.toFixed(3), x: Math.abs(I.sightX || 0) < 1e-6 }; };
    const out = {};
    for (const gun of ['m4', 'spear', 'sks', 'rpk', 'stg44', 'sak21']) {
      const std = at(gun), s = at(gun, ({ stg44: 'stg', sak21: 'sak' }[gun] || gun) + '_short'), red = at(gun, 'red');
      out[gun] = [s.tip > std.tip, s.d.range[0] < std.d.range[0], red.x && red.I.sightY > (gun === 'spear' || gun === 'm4' ? 0.06 : gun === 'sak21' ? 0.12 : std.I.sightY)];
    }
    const rounds = ['m4_20', 'm4_40', 'm4_drum', 'spear_25', 'sks_20', 'sks_30', 'rpk_waffle', 'rpk_30', 'stg_poly', 'sak_20', 'sak_40', 'sak_drum'].map((k) => weaponDef(k.replace(/^stg_/, 'stg44_').replace(/^sak_/, 'sak21_').split('_')[0], [k]).mag);
    const can = weaponDef('spear', ['spear_slx']), sks = weaponDef('sks', ['sks_30']);
    return { out, rounds, silent: can.silent, tube: [WEAPONS.sks.tube, weaponDef('sks', ['sks_20']).tube, sks.tube, buildGunModel(sks.key).tubeFed] };
  });
  assert.deepEqual(m.out, { m4: [true, true, true], spear: [true, true, true], sks: [true, true, true], rpk: [true, true, true], stg44: [true, true, true], sak21: [true, true, true] }, 'short barrels are shorter, optics sit over the bore');
  assert.deepEqual(m.rounds, [20, 40, 60, 25, 20, 30, 40, 30, 30, 20, 40, 60]);
  assert.equal(m.silent, true);
  assert.deepEqual(m.tube.map(Boolean), [true, true, false, false], 'only the detachable magazine changes the SKS reload');
  ok('barrel lengths, sight lines, magazine sizes, suppressor and the SKS reload');

  // rail sliders: at both ends of every travel the part has moved by just that much, the sight, laser and hand with it
  const rails = await page.evaluate(() => {
    const bad = []; let n = 0;
    const at = (key, slot) => { const I = buildGunModel(key), b = new THREE.Box3(); I.group.updateMatrixWorld(true); efcRailParts(I, slot).forEach((o) => b.expandByObject(o)); return { z: b.min.z, with: slot === 'optic' ? I.adsZ : slot === 'under' ? I.gripL.z : I.laser ? I.laser.z : null }; };
    for (const gun of ['m4', 'spear', 'sks', 'rpk', 'stg44', 'sak21']) for (const [slot, parts] of [['optic', ['red', 'holo', 'acog', 'rpk_dot']], ['under', ['vgrip', 'agrip']], ['side', ['laser', 'scout']]]) for (const p of parts) for (const hg of ['', gun === 'sks' || gun === 'rpk' ? gun + '_rail' : ({ stg44: 'stg', sak21: 'sak' }[gun] || gun) + '_short']) {
      const att = weaponDef(gun, [hg, p].filter(Boolean)).att; if (!att.includes(p)) continue;
      const t = efcRailTravel(gun, slot, att); if (!t) continue;
      for (const mm of t) {
        if (!mm) continue; n++;
        const def = efcRailDef(weaponDef(gun, att), { [slot]: mm }), a = at(weaponDef(gun, att).key, slot), b = at(def.key, slot), d = -mm / 1000;
        if (Math.abs(b.z - a.z - d) > 1e-4 || (a.with !== null && Math.abs(b.with - a.with - d) > 1e-4)) bad.push([def.key, b.z - a.z, b.with - a.with]);
      }
    }
    return { bad, n };
  });
  assert.deepEqual(rails.bad, []); assert.ok(rails.n > 40, String(rails.n));
  ok('rail sliders on all six guns: part, sight, laser and support hand travel together (' + rails.n + ' ends)');

  // the SAK-21's file came with a sight and a grip: neither is left on the factory gun, its bolt moves, a paint covers the tan and nothing else
  const sak = await page.evaluate(() => {
    const mats = (key) => { const out = []; buildGunModel(key).group.traverse((o) => { if (o.isMesh) out.push(o.material.userData.paint || ''); }); return out; }, I = buildGunModel('sak21'), b = new THREE.Box3();
    for (const p of EFC_SAK.parts.body.concat(EFC_SAK.parts.handguard)) b.union(p.geo.boundingBox);
    const plain = mats('sak21'), black = mats(weaponDef('sak21', ['paint_black']).key), world = (key) => buildWorldGun(key).group.children.some((m) => m.material === efcPaintSet('black').world);
    return { top: b.max.y < 0.115, low: EFC_SAK.parts.handguard.every((p) => p.geo.boundingBox.min.y > 0.01), bolt: I.efcCharge.children.length, plain: plain.filter(Boolean).length, black: black.filter((m) => m === 'black').length, same: plain.length === black.length,
      world: [world('sak21'), world(weaponDef('sak21', ['paint_black']).key)], option: efcCall('weaponmods:paintOptions', { id: 'w_sak21', n: 1 })[''] };
  });
  assert.deepEqual(sak, { top: true, low: true, bolt: 2, plain: 0, black: 7, same: true, world: [false, true], option: 'Tan (factory)' });
  ok('SAK-21: no sight or grip left on the bare gun, a bolt of its own, paint on the tan only');

  // an old save: a plain gun, and one with a part that no longer fits it
  assert.deepEqual(await page.evaluate(() => [efcItemNorm({ id: 'w_m4', n: 1, mag: 30, res: 0 })?.id, !!efcItemNorm({ id: 'w_rpk', n: 1, mag: 10, res: 0, mods: { parts: ['part_m4_drum'], finish: 'stock' } })?.mods]), ['w_m4', false]);

  // the range workbench takes the gun in hand
  for (const [gun, parts, mag] of [['m4', { optic: 'part_acog', handguard: 'part_m4_quad', mag: 'part_m4_drum' }, 60], ['sks', { grip: 'part_sks_pistol', mag: 'part_sks_30' }, 30], ['sak21', { optic: 'part_red', under: 'part_vgrip', stock: 'part_sak_prs', mag: 'part_sak_40' }, 40]]) {
    const open = await page.evaluate((gun) => { const took = efcRangeTake(gun); for (let k = 0; k < 30; k++) matchTick(1 / 30, false); return [!!took, efcCall('weaponmods:openRange'), EFC_BENCH.dialog.querySelector('h2').textContent]; }, gun);
    assert.deepEqual(open.slice(0, 2), [true, true], gun + ' ' + open);
    const dlg = page.locator('.efc-bench');
    for (const [slot, id] of Object.entries(parts)) await dlg.locator(`[data-part-slot=${slot}]`).selectOption(id);
    if (process.env.GUNS_SHOT) await page.screenshot({ path: process.env.GUNS_SHOT + '/bench-' + gun + '.png' });
    await dlg.locator('.efc-bench-save').click();
    await page.waitForFunction(() => !efcUiOverlayOpen(), null, { timeout: 30000, polling: 100 });
    const r = await page.evaluate(() => {
      for (let k = 0; k < 30; k++) matchTick(1 / 30, false);
      const W = curW(), out = [W.def.id, W.def.att.length, W.mag, EFC_RBENCH.item.gun.userData.key === W.def.key];
      W.mag = 5; startReload(); let t = 0; const seen = new Set();
      while (W.mag < W.def.mag && t < 8) { matchTick(1 / 30, false); seen.add(W.mag); t += 1 / 30; }
      return [...out, W.mag, seen.size, t < 5];
    });
    assert.deepEqual(r, [gun, Object.keys(parts).length, mag, true, mag, 2, true], gun + ': saved, on the bench, reloads in one go');
  }
  ok('range workbench: the M4, the SKS and the SAK-21 in hand are worked on, saved, shown on the bench, and reload by magazine');
  assert.deepEqual(errors, []);
  ok('no page errors');
} finally {
  await browser.close();
}
