// Every weapon on the firing range can be modded (18p; Vincent 25 Dec 2026): each opens at the range bench from the slot it is carried in, each part
// that is offered fits, shows, counts and survives a save and the gun key, no slot is offered that nothing goes on, sights and muzzles sit on the bore.
// EFC_TEST_URL=http://127.0.0.1:8000/index.html node tools/dev/efc/test-loya-allguns.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: 960, h: 540, settings: { map: 'claudov', mode: 'raid', quality: 'low' } });
const ok = (name) => console.log('ok   ' + name);
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 120000, polling: 300 });
  await page.evaluate(() => efcLazyStart('test'));
  await page.waitForFunction(() => EFC_LAZY.ready && EFC_MOSIN.parts && EFC_PKM.parts && EFC_STG44.parts && EFC_SAK.parts && EFC_RPKC_GLB.parts && !Object.values(EFC_GLBGUN.state).includes('loading'), null, { timeout: 60000, polling: 200 });
  const table = await page.evaluate(() => EFC_RANGE.guns.filter((g) => g.kind === 'weapon').map((g) => g.wkey));
  // three of them are ready builds of the AKMS: taken, each is that gun with its parts on
  const builds = { draco: 'Draco', ak15k: 'AK-15K', rpkc: 'Super Heavy AKMS' }, guns = table.filter((g) => !builds[g]);
  assert.ok(guns.length >= 14 && Object.keys(builds).every((g) => table.includes(g)), String(table));
  assert.deepEqual(await page.evaluate((ids) => ids.map((id) => { const ok = efcRangeTake(id); for (let k = 0; k < 40; k++) matchTick(1 / 30, false); const d = curW().def; return [ok, d.id, d.name]; }), Object.keys(builds)), Object.values(builds).map((n) => [true, 'ak47', n]));
  assert.deepEqual(await page.evaluate((guns) => guns.filter((g) => !EFC_LOYA_MOD_GUNS.includes(g)), guns), [], 'every range gun is moddable');

  const seen = {};
  for (let i = 0; i < guns.length; i += 6) Object.assign(seen, await page.evaluate((some) => Object.fromEntries(some.map((gun) => {
    const item = { id: 'w_' + gun, n: 1 }, bad = [], per = {}, box = new THREE.Box3();
    const look = (key) => {
      const I = buildGunModel(key), ids = [I.magExt || 1]; I.group.updateMatrixWorld(true);
      I.group.traverse((o) => { if (o.isMesh) { box.setFromObject(o); ids.push(o.material.color ? o.material.color.getHex() : 0, o.material.opacity, ...box.min.toArray(), ...box.max.toArray(), o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count); } });
      return ids.map((n) => n.toFixed(4)).join();
    };
    const factory = look(gun), base = WEAPONS[gun];
    for (const d of efcCall('weaponmods:parts').filter((d) => efcCall('weaponmods:fit', item, d.id))) {
      const slot = efcCall('weaponmods:fit', item, d.id), norm = efcItemNorm({ ...item, mods: { parts: [d.id], finish: 'foret' } }), def = efcCall('weaponmods:definition', norm);
      per[slot] = (per[slot] || 0) + 1;
      const stat = JSON.stringify([def.mods, def.mag]) !== JSON.stringify([base.mods, base.mag]) || slot === 'furniture';
      const shows = slot === 'furniture' || slot === 'ammo' || look(weaponDef(gun, [d.part.key]).key) !== factory;
      if (!def.att.includes(d.part.key) || !shows || !stat || !buildWorldGun(def.key).group.children.length || netWeaponDef({ w: gun, g: def.key }).key !== def.key) bad.push([d.id, shows, stat]);
      const I = buildGunModel(weaponDef(gun, [d.part.key]).key), R = EFC_XG[gun];
      if (R && slot === 'muzzle' && Math.abs(I.muzzle.position.x - (R.x || 0)) > 1e-4) bad.push([d.id, 'off the bore']);
      if (R && slot === 'optic' && Math.abs((I.sightX || 0) - (d.part.key === 'mos_pu' ? EFC_MOS_PU.x : (R.o && R.o.x) || R.x || 0)) > 1e-4) bad.push([d.id, 'sight off its line']);
    }
    const slots = efcCall('weaponmods:slots', item).map((s) => s.slot);
    return [gun, { bad, per, empty: slots.filter((s) => !per[s]), hidden: Object.keys(per).filter((s) => !slots.includes(s)), free: efcCall('weaponmods:slots', { ...item, free: true }).length }];
  })), guns.slice(i, i + 6)));
  console.log(JSON.stringify(Object.entries(seen).filter(([, r]) => r.bad.length + r.empty.length + r.hidden.length + r.free)));
  for (const [gun, r] of Object.entries(seen)) {
    assert.deepEqual([r.bad, r.empty, r.hidden, r.free], [[], [], [], 0], gun);
    assert.ok(Object.keys(r.per).length >= 3 && r.per.muzzle >= 1, gun + ' ' + JSON.stringify(r.per));
  }
  ok(guns.length + ' range guns: ' + Object.entries(seen).map(([g, r]) => g + ' ' + Object.values(r.per).reduce((a, b) => a + b)).join(', '));

  // magazine sizes, the scoped rifle under another sight, sliders at both ends
  const m = await page.evaluate(() => {
    const mag = (g, k) => weaponDef(g, [k]).mag, bad = []; let n = 0;
    for (const gun of Object.keys(EFC_XG)) for (const [slot, ids] of [['optic', ['red', 'holo', 'acog']], ['under', ['vgrip', 'agrip']], ['side', ['laser', 'scout']]]) for (const id of ids) {
      const plain = weaponDef(gun, [id]); if (!plain.att.includes(id)) continue;
      for (const mm of efcRailTravel(gun, slot, plain.att) || []) {
        if (!mm) continue; n++;
        const def = efcRailDef(plain, { [slot]: mm }), z = (key) => { const I = buildGunModel(key), b = new THREE.Box3(); I.group.updateMatrixWorld(true); efcRailParts(I, slot).forEach((o) => b.expandByObject(o)); return b.min.z; };
        if (Math.abs(z(def.key) - z(plain.key) + mm / 1000) > 1e-4) bad.push(def.key);
      }
    }
    return { mags: [mag('mp5', 'smg_xmag'), mag('aa12', 'aa12_drum'), mag('rem870', 'gun_tube') - WEAPONS.rem870.mag, mag('ppsh41', 'ppsh_35'), mag('pkm', 'pkm_200'), mag('ak74m', 'pc7b6bd1c9'), mag('m9', 'pistol_xmag')],
      scope: [WEAPONS.mk14.scope, weaponDef('mk14', ['red']).scope, weaponDef('mk14', ['sil']).scope], bad, n };
  });
  assert.deepEqual(m.mags, [45, 20, 2, 35, 200, 95, 23]);
  assert.deepEqual(m.scope.map(Boolean), [true, false, true]);
  assert.deepEqual(m.bad, []); assert.ok(m.n > 150, String(m.n));
  ok('magazines, the Mk 14 without its scope, ' + m.n + ' slider ends');

  // each gun taken off the table opens at the bench from its own slot and keeps what is saved there; one part of each kind at once
  const saved = await page.evaluate((guns) => {
    const bad = [];
    for (const gun of guns) {
      if (!efcRangeTake(gun)) { bad.push([gun, 'not taken']); continue; }
      for (let k = 0; k < 40 && curW().def.id !== gun; k++) matchTick(1 / 30, false); // the gun carried until now is put away first
      const slot = efcBenchRangeSlot(), item = EFC.inv.slots[slot];
      if (!item || item.id !== 'w_' + gun) { bad.push([gun, slot, item && item.id]); continue; }
      const parts = [], used = new Set();
      for (const d of efcCall('weaponmods:parts')) { const s = efcCall('weaponmods:fit', item, d.id); if (s && s !== 'furniture' && !used.has(s)) { used.add(s); parts.push(d.id); } }
      if (!efcBenchRangeSave(parts, 'stock', {}, '')) { bad.push([gun, 'not saved', parts]); continue; }
      for (let k = 0; k < 40 && curW().def.id !== gun; k++) matchTick(1 / 30, false);
      const W = curW();
      if (W.def.id !== gun || W.def.att.length !== parts.length || EFC_RBENCH.item.gun.userData.key !== W.def.key) bad.push([gun, W.def.key, parts.length]);
    }
    return bad;
  }, guns);
  assert.deepEqual(saved, []);
  ok('every gun: taken, saved with a part in every slot, in hand and on the bench');

  // through the screen itself, a gun of the second slot with a rifle also carried
  for (const [gun, parts, mag] of [['m9', { optic: 'part_red', mag: 'part_pistol_xmag' }, 23], ['pkm', { muzzle: 'part_gun_brake', mag: 'part_pkm_200' }, 200]]) {
    assert.deepEqual(await page.evaluate((gun) => { efcRangeTake(gun); for (let k = 0; k < 30; k++) matchTick(1 / 30, false); return efcCall('weaponmods:openRange'); }, gun), true, gun);
    const dlg = page.locator('.efc-bench');
    for (const [slot, id] of Object.entries(parts)) await dlg.locator(`[data-part-slot=${slot}]`).selectOption(id);
    if (process.env.GUNS_SHOT) await page.screenshot({ path: process.env.GUNS_SHOT + '/bench-' + gun + '.png' });
    await dlg.locator('.efc-bench-save').click();
    await page.waitForFunction(() => !efcUiOverlayOpen(), null, { timeout: 30000, polling: 100 });
    assert.deepEqual(await page.evaluate(() => { for (let k = 0; k < 30; k++) matchTick(1 / 30, false); const W = curW(); return [W.def.id, W.def.att.length, W.mag]; }), [gun, 2, mag]);
  }
  ok('range workbench screen: the M9 and the PKM in hand');
  assert.deepEqual(errors, []);
  ok('no page errors');
} finally {
  await browser.close();
}
