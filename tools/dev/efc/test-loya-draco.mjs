// The Draco that builds out to an AK-15K (18l, roadmap F11): every part fits, shows and counts, each build step has its own true sight line,
// the full build shoots like the AK-15K, and the range workbench takes the gun from one end to the other.
// EFC_TEST_URL=http://127.0.0.1:8000/index.html node tools/dev/efc/test-loya-draco.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: 960, h: 540, settings: { map: 'claudov', mode: 'raid', quality: 'low' } });
const ok = (name) => console.log('ok   ' + name), FULL = ['drc_ak15', 'drc_cover', 'drc_grip', 'drc_stock', 'drc_mag'];
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 120000, polling: 300 });
  await page.evaluate(() => efcLazyStart('test'));
  await page.waitForFunction(() => EFC_LAZY.ready, null, { timeout: 60000, polling: 200 });

  const parts = await page.evaluate(() => {
    const item = { id: 'w_draco', n: 1 }, bad = [], per = {}, base = WEAPONS.draco;
    const look = (key) => { const I = buildGunModel(key), ids = [String(I.magExt || 1)]; I.group.updateMatrixWorld(true); I.group.traverse((o) => { if (o.isMesh) { const g = o.geometry; ids.push(g.attributes.position.count + o.material.uuid + o.getWorldPosition(new V3()).toArray().map((v) => v.toFixed(4))); } }); return ids.sort().join(); };
    const factory = look('draco');
    for (const d of efcCall('weaponmods:parts').filter((p) => efcCall('weaponmods:fit', item, p.id))) {
      const slot = efcCall('weaponmods:fit', item, d.id), def = efcCall('weaponmods:definition', efcItemNorm({ ...item, mods: { parts: [d.id], finish: 'foret' } }));
      per[slot] = (per[slot] || 0) + 1;
      if (!def.att.includes(d.part.key) || look(weaponDef('draco', [d.part.key]).key) === factory || !buildWorldGun(def.key).group.children.length || netWeaponDef({ w: 'draco', g: def.key }).key !== def.key
        || JSON.stringify([def.mods, def.mag]) === JSON.stringify([base.mods, base.mag])) bad.push(d.id);
    }
    return { bad, per, slots: efcCall('weaponmods:slots', item).map((s) => s.slot).sort() };
  });
  assert.deepEqual(parts.bad, [], 'every part fits, shows and counts');
  assert.deepEqual(parts.slots, ['grip', 'handguard', 'mag', 'muzzle', 'optic', 'rail', 'side', 'stock', 'under']);
  for (const s of parts.slots) assert.ok(parts.per[s] >= 1, s);
  ok(Object.values(parts.per).reduce((a, b) => a + b) + ' parts, each fits, shows, counts and survives save and network');

  const r = await page.evaluate((FULL) => {
    const num = (d) => ({ range: d.range, spread: d.spread, v: d.recoil.v, h: d.recoil.h, ads: d.adsTime, move: d.move, dmg: d.dmg, rpm: d.rpm });
    const tris = (I) => { let n = 0; I.group.traverse((o) => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return Math.round(n); };
    const at = (...att) => { const I = buildGunModel(weaponDef('draco', att).key); return { sight: [I.sightX, I.sightY, I.adsZ].map((v) => +v.toFixed(4)), tip: +I.muzzle.position.z.toFixed(3), tris: tris(I) }; };
    return { full: num(weaponDef('draco', FULL)), ak: num(WEAPONS.ak15k), base: num(WEAPONS.draco), draco: at(), cover: at('drc_cover'), ak15: at('drc_ak15'), all: at(...FULL) };
  }, FULL);
  const near = (a, b, what) => [a].flat().forEach((v, i) => assert.ok(Math.abs(v - [b].flat()[i]) <= Math.abs([b].flat()[i]) * 0.03 + 1e-9, `${what}: ${v} against ${[b].flat()[i]}`));
  for (const k of Object.keys(r.ak)) if (r.ak[k] !== undefined) near(r.full[k], r.ak[k], 'full build ' + k);
  assert.ok(r.base.v > r.ak.v && r.base.spread[1] > r.ak.spread[1] && r.base.range[0] < r.ak.range[0] && r.base.ads < r.ak.ads, 'the plain Draco kicks more, aims wider, reaches less, comes up faster');
  assert.ok(r.all.tip < r.draco.tip - 0.08, 'the AK-15K barrel is longer');
  assert.equal(new Set([r.draco, r.cover, r.ak15, r.all].map((x) => x.sight.join())).size, 4, 'each mix of rear and front sight has its own line');
  for (const x of [r.draco, r.all]) assert.ok(x.tris > 2000 && x.tris < 30000, 'triangles ' + x.tris);
  ok(`the full build shoots like the AK-15K; ${r.draco.tris} triangles plain, ${r.all.tris} built out`);

  // the furniture paints (18gb) go on the wood and nothing else, first person and world
  const paint = await page.evaluate(() => {
    const mats = (key) => { const out = []; buildGunModel(key).group.traverse((o) => { if (o.isMesh) out.push(o.material); }); return out; };
    const def = efcCall('weaponmods:definition', efcItemNorm({ id: 'w_draco', n: 1, mods: { parts: [], finish: 'stock', paint: 'khaki' } }));
    const hit = (key) => mats(key).filter((m) => m.userData.paint === 'khaki').length, world = (key) => buildWorldGun(key).group.children.some((m) => m.material === efcPaintSet('khaki').world);
    return [def.att.join(), hit(def.key), hit('draco'), world(def.key), world('draco'), mats(def.key).length === mats('draco').length];
  });
  assert.deepEqual(paint, ['paint_khaki', 1, 0, true, false, true]);
  ok('furniture paint: the wood takes it, in hand and in the world');

  // the range workbench: Draco in, AK-15K out, saved and reloaded
  const open = await page.evaluate(() => { const took = efcRangeTake('draco'); for (let k = 0; k < 30; k++) matchTick(1 / 30, false); return [!!took, efcCall('weaponmods:openRange')]; });
  assert.deepEqual(open, [true, true]);
  const dlg = page.locator('.efc-bench');
  for (const [slot, id] of Object.entries({ handguard: 'drc_ak15', rail: 'drc_cover', grip: 'drc_grip', stock: 'drc_stock', mag: 'drc_mag' })) await dlg.locator(`[data-part-slot=${slot}]`).selectOption('part_' + id);
  if (process.env.GUNS_SHOT) await page.screenshot({ path: process.env.GUNS_SHOT + '/bench-draco.png' });
  await dlg.locator('.efc-bench-save').click();
  await page.waitForFunction(() => !efcUiOverlayOpen(), null, { timeout: 30000, polling: 100 });
  const bench = await page.evaluate(() => {
    for (let k = 0; k < 30; k++) matchTick(1 / 30, false);
    const W = curW(), out = [W.def.id, W.def.att.length, EFC_RBENCH.item.gun.userData.key === W.def.key];
    W.mag = 5; startReload(); for (let t = 0; W.mag < W.def.mag && t < 8; t += 1 / 30) matchTick(1 / 30, false);
    return [...out, W.mag];
  });
  assert.deepEqual(bench, ['draco', 5, true, 30]);
  ok('range workbench: built out, saved, shown on the bench and reloaded');
  assert.deepEqual(errors, []);
  ok('no page errors');
} finally {
  await browser.close();
}
