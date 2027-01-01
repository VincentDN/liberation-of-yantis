// The AK Platform and the guns that are gone (docs/loya/GUNS.md FG1, ZN1, ZN7; Vincent, 1 Jan 2027): the RPK Custom, the Draco and the AK-15K can be built
// exactly as an AKMS, with a solid magazine and a sight that stands clear; sand goes on every AKMS part; builds name themselves; every gun you owned becomes
// one that stays; the range table and every man's gun are of the guns left. Run after python3 build.py: node tools/dev/efc/test-loya-ak-platform.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ noMap: true, w: 320, h: 180 });
const ok = (t) => console.log('ok   ' + t);
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; efcLazyStart('test'); });
  await page.waitForFunction(() => EFC_LAZY.ready && EFC_LOYA_AK.state === 'ready' && EFC_RPKC_GLB.parts && EFC_MOSIN.parts, null, { timeout: 90000, polling: 200 });

  const built = await page.evaluate(() => {
    const box = (I) => { I.group.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(I.group); return [b.min, b.max].flatMap((v) => [v.x - (I.sightX || 0), v.y, v.z]); }; // about the gun's middle: the old files stood a centimetre to the left
    const tris = (I) => { let n = 0; I.group.traverse((o) => { if (o.isMesh && o.visible) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
    const num = (d) => ({ dmg: d.dmg, rpm: d.rpm, mag: d.mag });
    return Object.fromEntries(['rpkc', 'draco', 'ak15k'].map((k) => {
      const d = efcGunOf('w_' + k).def, was = buildGunModel(k), is = buildGunModel(d.key), a = box(was), b = box(is); let clear = 0;
      is.mag.traverse((o) => { if (o.isMesh && o.material.transparent) clear++; });
      return [k, { key: d.key, name: d.name, apart: Math.max(...a.map((v, i) => Math.abs(v - b[i]))), tris: [tris(was), tris(is)], muzzle: Math.hypot(was.muzzle.position.y - is.muzzle.position.y, was.muzzle.position.z - is.muzzle.position.z), lift: is.sightY - was.sightY, clear, was: num(WEAPONS[k]), is: num(d), remote: netWeaponDef({ w: 'ak47', g: d.key }).key === d.key }];
    }));
  });
  console.log(JSON.stringify(built));
  assert.deepEqual(Object.values(built).map((b) => b.name), ['Super Heavy AKMS', 'Draco', 'AK-15K']);
  for (const [k, b] of Object.entries(built)) {
    assert.ok(b.apart < 0.006, `${k} has the shape it had: ${b.apart}`); assert.ok(b.muzzle < 0.01 && Math.abs(b.tris[0] - b.tris[1]) < 20, k + ' muzzle and faces');
    assert.ok(Math.abs(b.is.dmg[0] - b.was.dmg[0]) < 0.6 && Math.abs(b.is.rpm - b.was.rpm) < 6 && b.is.mag === b.was.mag, k + ' shoots as it did'); assert.ok(b.remote && b.clear === 0, k);
  }
  ok('RPK Custom, Draco and AK-15K rebuilt as an AKMS, face for face, numbers as they were; magazine solid, sight 4 mm higher');
  assert.ok(built.rpkc.lift > 0.004, 'its sight stands clear of the furniture');

  const sand = await page.evaluate(() => {
    const item = { id: 'w_ak47', n: 1 }, bad = [];
    for (const d of efcCall('weaponmods:parts').filter((p) => efcCall('weaponmods:fit', item, p.id))) {
      const it = efcItemNorm({ ...item, mods: { parts: [d.id], finish: 'stock', paint: 'sand' } }), def = it && efcCall('weaponmods:definition', it); if (!def || !def.att.some((a) => a === 'paint_sand')) { bad.push(d.id); continue; }
      try { buildGunModel(def.key); buildWorldGun(def.key); } catch (e) { bad.push(d.id + ' ' + e.message); }
    }
    return { bad, offer: !!efcPaintSet('sand') };
  });
  assert.deepEqual(sand, { bad: [], offer: true }); ok('sand on an AKMS with any part');

  const own = await page.evaluate(() => {
    const keep = ['m4', 'mp5', 'm9', 'ak47', 'vector', 'm82', 'rem870', 'stg44', 'ppsh41', 'spas12', 'mosin', 'sak21', 'pkm'], all = Object.keys(WEAPONS).filter((k) => !['rpg', 'revolver'].includes(k)), out = { all: all.length, bad: [] };
    const parts = Object.keys(EFC_MOD_PARTS);
    // a save with every gun there was, each with two parts on it, in and out of the loadout
    const items = all.map((k, i) => ({ id: 'w_' + k, n: 1, mag: 5, res: 20, mods: { parts: ['part_red', parts[i * 3 % parts.length]], finish: 'stock' } }));
    localStorage.setItem('efc_stash_v1', JSON.stringify({ v: 2, items: [...items.slice(2), ...parts.map((id) => ({ id, n: 1 }))], loadout: { slots: { primary: items.find((i) => i.id === 'w_rpk'), sidearm: items.find((i) => i.id === 'w_mp7') }, bag: [] } }));
    const st = efcStashLoad(), got = [...st.items, ...efcCall('inv:all', st.loadout)], guns = got.filter((i) => efcItemDef(i.id).kind === 'weapon');
    for (const g of guns) { if (!keep.includes(g.id.slice(2))) out.bad.push(g.id); if (g.mag + g.res < 25) out.bad.push('rounds ' + JSON.stringify(g)); for (const p of (g.mods && g.mods.parts) || []) if (!efcCall('weaponmods:fit', g, p)) out.bad.push(g.id + ' ' + p); }
    out.guns = [guns.length, items.length - 2 + 2]; out.loose = got.filter((i) => i.id.startsWith('part_')).reduce((n, i) => n + i.n, 0) + got.filter((i) => i.id.startsWith('loot_')).reduce((n, i) => n + i.n, 0); out.parts = parts.length;
    const again = JSON.stringify(st); localStorage.setItem('efc_stash_v1', again); out.same = JSON.stringify(efcStashLoad()) === again; localStorage.removeItem('efc_stash_v1');
    return out;
  });
  console.log(JSON.stringify(own));
  assert.deepEqual(own.bad, []); assert.equal(own.same, true, 'loading it again changes nothing'); assert.ok(own.guns[0] >= own.guns[1] - 2 && own.guns[0] <= own.guns[1], 'one in, one out'); assert.ok(own.loose >= own.parts, 'no part lost');
  ok(`a save with all ${own.all} guns: each one a gun that stays, rounds and parts kept`);

  const men = await page.evaluate(() => {
    const gone = []; for (const k of Object.keys(EFC_ARMS)) { const d = efcArmDef(k), it = efcItemOfGun(d.key); if (EFC_RETIRED[d.id] || !it || efcGunDefOf(it) !== d) gone.push(k); }
    function efcGunDefOf(it) { return efcCall('weaponmods:definition', it) || WEAPONS[it.id.slice(2)]; }
    return { gone, range: efcRangeWeaponKeys().filter((k) => EFC_RETIRED[k] && !['draco', 'ak15k', 'rpkc'].includes(k)), plat: efcItemTitleHtml(efcGunOf('w_rpk').item), mos: ['w_svd', 'w_mk14'].map((id) => { const d = efcGunOf(id).def; return [d.name, d.scope, d.mag, Math.round(d.dmg[0])]; }) };
  });
  assert.deepEqual([men.gone, men.range], [[], []]); assert.match(men.plat, /^Super Heavy AKMS <small class="efc-plat">AK Platform<\/small>$/); assert.deepEqual(men.mos, [['Scoped Mosin', true, 5, 84], ['Heavy Mosin', true, 5, 110]]);
  ok('enemies and the range table: only guns that are left; names with the platform after them; the two sniper Mosins');
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
