// U15: the same build looks the same wherever it is drawn. Every gun of the workbench, as it leaves the factory and in a full build: the gun other people see
// (near, small on screen, far) against the workbench's own model, outline and colours (gun-places.js); a finish and a paint; few pieces to draw. Then the
// pictures in lists and on the card (the build, its rounds, its weight) and a gun put down in a raid, which lies there itself.
// Pictures: gun-places-sheet.mjs. EFC_TEST_URL=http://127.0.0.1:8000/index.html node tools/dev/efc/test-loya-gun-places.mjs [guns]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { openGame, startSolo } from './harness.mjs';

const only = process.argv[2]?.split(',');
const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; efcLazyStart('test'); });
  await page.waitForFunction(() => EFC_LAZY.ready && !Object.values(EFC_GLBGUN.state).includes('loading'), null, { timeout: 90000, polling: 200 });
  await page.addScriptTag({ content: fs.readFileSync(new URL('./gun-places.js', import.meta.url), 'utf8') + '\nwindow.PLACES = PLACES;' });
  const r = await page.evaluate((only) => {
    const P = PLACES, bad = []; let builds = 0; P.init();
    for (const gun of EFC_LOYA_MOD_GUNS.filter((g) => WEAPONS[g] && (!only || only.includes(g)))) {
      const item = { id: 'w_' + gun, n: 1 }, slots = {}; for (const d of efcCall('weaponmods:parts')) if (efcCall('weaponmods:fit', item, d.id)) (slots[ATT[d.part.key].slot] ||= []).push(d.id);
      const full = efcModApply(item, Object.values(slots).map((l) => l[l.length - 1]), 'stock'), all = [item, full];
      if (gun === 'ak47') all.push(efcModApply(item, ['part_holo', 'part_ak_b33'], 'stock', undefined, 'khaki'));
      for (const it of all) {
        const key = efcModDef(it).key, z = P.z(key), a = P.shot(P.bench(key), z); builds++;
        // [outline, patches of another colour]: the light versions lose small things, and where two tans meet
        for (const [step, shape, off] of [['hi', 0.01, 0.1], [0, 0.07, 0.32], [1, 0.13, 0.45]]) { const d = P.diff(a, P.shot(P.world(key, step), z)); if (!(d.shape <= shape && d.off <= off)) bad.push(key + ' ' + step + ' ' + JSON.stringify(d)); }
        const one = efcOneWorldGun(key).group.children.filter((m) => m.userData.gunLod === 'hi').length; if (one > 2) bad.push(key + ' takes ' + one + ' pieces on a man, on the ground or on a rack');
      }
    }
    const camo = Object.keys(EFC_MOD_FINISHES).find((k) => k !== 'stock'), painted = buildWorldGun(efcModDef(efcModApply({ id: 'w_ak47', n: 1 }, [], camo)).key).group.children.some((m) => m.material.userData.camo || m.material === camoWorldMaterial(camo));
    return { bad, builds, painted };
  }, only);
  console.log(r.builds + ' builds'); assert.deepEqual(r.bad, []); assert.ok(r.painted, 'a finish shows on the gun other people see');

  const s = await page.evaluate(async () => {
    const it = efcItemNorm(efcModApply({ id: 'w_ak47', n: 1 }, ['part_holo', 'part_ak_b33', 'part_ak_drum'], 'stock')), plain = efcItemNorm({ id: 'w_ak47', n: 1 }), box = document.createElement('div'), out = {};
    box.innerHTML = efcThumbRow(it) + efcThumbRow(plain) + efcThumbRow(efcItemNorm({ id: 'med_kit', n: 1 })); document.body.append(box);
    out.ids = [...box.querySelectorAll('img')].map((i) => i.dataset.efcThumb); out.key = efcModDef(it).key;
    out.urls = out.ids.map((id) => efcThumbRender(id, 'row')); efcEmit('thumb:ready', out.ids[0], 'row'); out.shown = box.querySelector('img').src === out.urls[0];
    const card = efcPvItem(box.querySelector('[data-efc-id]')), stats = Object.fromEntries(efcPvStats(card, efcUiDef(card.id)).map((r) => [r[0], r[1]])); out.stats = stats; out.mag = efcModDef(it).mag; out.w = efcUiKg(efcItemWeight(it));
    box.remove(); return out;
  });
  assert.deepEqual(s.ids, ['w_ak47@' + s.key, 'w_ak47', 'med_kit'], 'a gun with parts has a picture of its own');
  assert.ok(s.urls.every(Boolean) && s.urls[0] !== s.urls[1] && s.shown, 'drawn, another picture than the factory gun, and put in its row');
  assert.equal(s.stats.Magazine, s.mag + ' rounds', 'the card counts the magazine that is on it'); assert.equal(s.stats.Weight, s.w, 'and weighs the parts');

  await startSolo(page);
  const d = await page.evaluate(() => {
    for (let i = 0; i < 30; i++) matchTick(1 / 30, false);
    const it = efcModApply({ id: 'w_ak47', n: 1, mag: 20 }, ['part_holo', 'part_ak_b33'], 'stock'), had = new Set(EFC_WM.meshes.keys()); efcCall('world:put', null, it); efcCall('world:put', null, { id: 'med_kit', n: 1 });
    const fresh = [...EFC_WM.meshes].filter(([k]) => !had.has(k)).map(([k, m]) => ({ k, m })), gun = fresh.find((f) => f.m.userData.efcGun), other = fresh.find((f) => !f.m.userData.efcGun); if (!gun || !other) return { n: fresh.length };
    for (let i = 0; i < 3; i++) matchTick(1 / 30, false);
    const g = gun.m.children[0], b = new THREE.Box3().setFromObject(g, true), out = { key: gun.m.userData.efcGun, want: efcModDef(it).key, gap: b.min.y - gun.m.position.y, tall: b.max.y - b.min.y, near: g.visible && gun.m.userData.efcHi, pouch: other.m.geometry === efcWmGeo('drop', false) };
    camera.position.x += 30; efcWmGunLod(gun.m); out.small = g.visible && !gun.m.userData.efcHi; camera.position.x += 30; efcWmGunLod(gun.m); out.gone = !g.visible; camera.position.x -= 60;
    efcWorldMeshDel(gun.k); out.left = EFC_WM.guns.size; return out;
  });
  assert.equal(d.key, d.want, 'the gun put down is the one from the hands ' + JSON.stringify(d));
  assert.ok(Math.abs(d.gap - 0.004) < 0.003 && d.tall < 0.12, 'on its side, on the ground: ' + JSON.stringify(d));
  assert.ok(d.near && d.small && d.gone && d.pouch && d.left === 0, JSON.stringify(d));
  assert.deepEqual(errors, []);
  console.log('ok');
} finally { await browser.close(); }
