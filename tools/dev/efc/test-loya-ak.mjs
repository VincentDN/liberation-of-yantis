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
    const count = (key) => { const ids = []; buildGunModel(key).group.traverse((o) => { if (o.isMesh) ids.push(o.geometry.uuid + o.material.uuid); }); return ids.sort().join(); };
    const factory = count('ak47'), rows = {};
    for (const key of efcCall('weaponmods:parts').filter((d) => d.part.weapons.includes('ak47')).map((d) => d.part.key)) {
      const def = weaponDef('ak47', [key]);
      rows[key] = { fits: def.att.includes(key), meshes: count(def.key) !== factory || (key === 'xmag' && buildGunModel(def.key).magExt > 1) };
    }
    const full = weaponDef('ak47', ['ak_hex', 'acog', 'ak_railhg', 'ak_rk1', 'laser', 'ak_rk3', 'ak_pt1', 'ak_drum']);
    return { state: EFC_LOYA_AK.state, nodes: Object.keys(EFC_LOYA_AK.parts || {}).length, rows, full: [full.att.length, full.mag, !!full.silent, full.laser === true],
      others: Object.keys(WEAPONS).filter((k) => k !== 'ak47' && efcCall('weaponmods:slots', { id: 'w_' + k, n: 1 })?.length), loot: efcCall('weaponmods:parts').filter((d) => efcCall('weaponmods:fit', { id: 'w_ak47', n: 1 }, d.id)).length };
  });
  assert.equal(gun.state, 'ready', 'the AK file loaded');
  assert.equal(gun.nodes, 22, 'base, rail, every part node, the long and heavy handguards made from the wood one, and the sawn-off stock');
  for (const [key, row] of Object.entries(gun.rows)) assert.ok(row.fits && row.meshes, key + ' ' + JSON.stringify(row));
  assert.deepEqual(gun.full, [8, 75, true, true], 'a full eight-part build: drum, hex can, laser');
  assert.ok(gun.others.length === 13 && !['ak74m', 'rpk', 'rpkc', 'draco', 'ak15k', 'sks'].some((k) => gun.others.includes(k)), 'every other gun of the range (test-loya-allguns.mjs)');
  assert.ok(!gun.others.includes('rpg'), 'the launcher stays fixed');
  assert.equal(gun.loot, Object.keys(gun.rows).length);
  ok(`AKMS (Zenitco base, wood from the gun file), ${gun.loot} parts each with its own mesh, eight at once`);

  // S26: handguard and barrel are one "Barrel" slot; the short and long ones move sight and muzzle, not the hands
  const barrel = await page.evaluate(() => {
    const at = (...att) => { const I = buildGunModel(weaponDef('ak47', att).key); return { I, tip: I.muzzle.position.z, mount: I.mount.muzzle.z, hand: I.gripL.toArray().map((v) => +v.toFixed(3)).join(), sight: I.sightY }; };
    const std = at(), rail = at('ak_railhg'), short = at('ak_carbine'), long = at('ak_long'), d = (a, b) => [a.tip - b.tip, a.mount - b.mount].map((v) => +v.toFixed(3));
    const brake = [at('ak_railhg', 'ak_dtk1'), at('ak_carbine', 'ak_dtk1')];
    const tint = (I) => { let painted = 0, warm = 0; I.group.traverse((o) => { if (!o.isMesh) return; if (o.material.userData.paint) painted++; else if (o.material.color.r - o.material.color.b > 0.05 && o.material.color.r > 2 * o.material.color.g) warm++; }); return [painted, warm]; };
    // a build saved before the merge: ids only, in the old catalogue order
    const old = efcItemNorm({ id: 'w_ak47', n: 1, mag: 30, res: 0, mods: { parts: ['part_ak_dtk1', 'part_ak_rk1', 'part_ak_railhg', 'part_ak_rk3', 'part_ak_pt1'], finish: 'stock' } });
    const row = efcCall('weaponmods:slots', old).find((r) => r.slot === 'handguard');
    return { rail: d(rail, std), short: d(short, rail), long: d(long, std), brake: d(brake[1], brake[0]), hands: [short.hand === rail.hand, long.hand === std.hand],
      sights: [rail, short, long, at('ak_heavy')].every((b) => Math.abs(b.sight - std.sight) < 1e-6), heavy: d(at('ak_heavy'), std), wood: tint(std.I),
      old: [old.mods.parts.length, row.label, row.item.id], one: weaponDef('ak47', ['ak_long', 'ak_railhg']).att.length };
  });
  assert.deepEqual(barrel, { rail: [0, 0], short: [0.05, 0.05], long: [-0.1, -0.1], brake: [0.05, 0.05], hands: [true, true], sights: true, heavy: [-0.04, -0.04], wood: [0, 4], old: [5, 'Barrel', 'part_ak_railhg'], one: 1 });
  ok('one Barrel slot: short is 5 cm shorter, long 10 cm longer, hands and sight line stay; a build saved before keeps its five parts');

  // S27: barrel types by role, and the furniture paint: a setting (mods.paint), not a part
  const s27 = await page.evaluate(() => {
    const num = (...att) => { const d = weaponDef('ak47', att); return [Math.round(d.dmg[0]), Math.round(d.rpm)]; };
    const item = (mods) => efcItemNorm({ id: 'w_ak47', n: 1, mag: 30, res: 0, mods }), paints = Object.keys(EFC_PAINTS);
    const look = (gun, att) => { let painted = 0, warm = 0; buildGunModel(weaponDef(gun, att).key).group.traverse((o) => { if (!o.isMesh) return; const m = o.material, c = m.color; if (m.userData.paint) painted++; else if (c && !m.userData.camo && c.r - c.b > 0.05 && c.r > 2 * c.g) warm++; }); return [painted, warm]; };
    const world = (gun, id) => { const m = buildWorldGun(weaponDef(gun, ['paint_' + id]).key).group.children.filter((o) => o.material === efcPaintSet(id).world); return m.length > 0; };
    const camo = weaponDef('ak47', ['ak_heavy', 'paint_grey'], 'foret');
    return { std: num(), short: num('ak_carbine'), heavy: num('ak_heavy'), names: Object.values(efcCall('weaponmods:paintOptions', { id: 'w_ak47' })),
      m4: efcCall('weaponmods:paintOptions', { id: 'w_m4' }), free: efcCall('weaponmods:paintOptions', { id: 'w_ak47', free: true }),
      ak: look('ak47', ['paint_grey']), full: look('ak47', ['ak_railhg', 'ak_rk3', 'ak_pt1', 'paint_grey']), sks: look('sks', ['paint_grey']), rpk: look('rpk', ['paint_grey']),
      worlds: ['ak47', 'sks', 'rpk'].every((g) => paints.every((id) => world(g, id))),
      saved: item({ parts: ['part_ak_heavy'], finish: 'stock', paint: 'bakelite' }).mods, only: item({ parts: [], finish: 'stock', paint: 'grey' }).mods,
      bad: [item({ parts: [], finish: 'stock', paint: 'pink' }).mods, item({ parts: [], finish: 'stock', paint: 'constructor' }).mods, efcItemNorm({ id: 'w_m4', n: 1, mods: { parts: [], finish: 'stock', paint: 'grey' } }).mods],
      khaki: [item({ parts: ['part_ak_khaki', 'part_ak_long'], finish: 'stock' }).mods, efcItemNorm({ id: 'part_ak_khaki', n: 1 }).id], // the old khaki stash part
      net: netWeaponDef({ w: 'ak47', g: camo.key }).key === camo.key, swap: efcModApply(item({ parts: [], finish: 'stock', paint: 'grey' }), ['part_red'], 'stock').mods,
      off: efcModApply(item({ parts: [], finish: 'stock', paint: 'grey' }), [], 'stock', undefined, '').mods };
  });
  assert.deepEqual([s27.std, s27.short, s27.heavy], [[38, 600], [30, 780], [49, 432]], 'damage and rounds a minute: Short fires faster and lighter, Heavy slower and harder');
  assert.deepEqual(s27.names, ['Wood (factory)', 'Bakelite', 'Feldgrau', 'Khaki green', 'Black', 'Grey', 'Sand', 'Pale Wood']);
  assert.deepEqual([s27.m4, s27.free], [null, null], 'no paint for a gun without wood, nor for the free kit gun');
  assert.deepEqual(s27.ak, [3, 1], 'all three wooden pieces; the one warm mesh left is the copper of the top round');
  assert.ok(s27.full[0] >= 3 && s27.sks[0] > 0 && s27.sks[1] === 0 && s27.rpk[0] > 0, 'railed furniture, the SKS and the RPK take it too: ' + JSON.stringify([s27.full, s27.sks, s27.rpk]));
  assert.ok(s27.worlds, 'every paint shows on the world models in its own colour');
  assert.deepEqual([s27.saved, s27.only], [{ parts: ['part_ak_heavy'], finish: 'stock', paint: 'bakelite' }, { parts: [], finish: 'stock', paint: 'grey' }]);
  assert.deepEqual(s27.bad, [undefined, undefined, undefined]);
  assert.deepEqual(s27.khaki, [{ parts: ['part_ak_long'], finish: 'stock', paint: 'khaki' }, 'loot_tobacco'], 'an old khaki build keeps its colour');
  assert.ok(s27.net);
  assert.deepEqual([s27.swap, s27.off], [{ parts: ['part_red'], finish: 'stock', paint: 'grey' }, undefined], 'a part swap in the raid keeps the paint; factory wood takes it off');
  ok('barrel types change damage and rate of fire; five paints on the AKMS, SKS and RPK, first person and world, saved, sent over the network, old khaki builds kept');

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
  await dlg.locator('.efc-bench-paint input[value=grey]').check();
  assert.match(await dlg.locator('.efc-bench-stats').textContent(), /^75 rounds · Damage 38 · .*· 600 rpm/);
  await dlg.locator('.efc-bench-save').click();
  // a dialog's close event comes a task after dialog.close(), and it is what hides the overlay: wait for it
  await page.waitForFunction(() => !efcUiOverlayOpen(), null, { timeout: 30000, polling: 100 });
  const saved = await page.evaluate(() => {
    for (let k = 0; k < 10; k++) matchTick(1 / 30, false);
    const onBench = EFC_RBENCH.item.gun.userData.key === curW().def.key && EFC_RBENCH.item.gun.parent === EFC_RBENCH.item.obj;
    return [EFC_BENCH.dialog.open, efcUiOverlayOpen(), MATCH.state, curW().def.att.slice(), curW().mag, onBench];
  });
  assert.deepEqual(saved, [false, false, 'playing', ['red', 'ak_drum', 'ak_pt1', 'paint_grey'], 75, true]);
  ok('range workbench: F opens the workbench screen for the AK in hand, all nine slots and the paint, the saved build is in hand and on the bench');
  const slow = await page.evaluate(() => {
    const rank = EFC_SLOWMO.perk.rank, used = efcSlowmoPress(), r = [rank, used, EFC_SLOWMO.factor, EFC_SLOWMO.perk.charge];
    for (let k = 0; k < 150; k++) matchTick(1 / 30, false);
    return r.concat([!EFC_SLOWMO.perk.on && EFC_SLOWMO.perk.charge < 4]);
  });
  assert.deepEqual(slow, [3, true, 0.5, 4, true], 'slow-mo at its top rank in the range');
  ok('slow-mo at rank 3 in the range: half speed for 4 s, then the bar refills');
  assert.deepEqual(errors, []);
  ok('no page errors');
} finally {
  await browser.close();
}
