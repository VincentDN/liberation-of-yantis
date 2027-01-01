// The PKM (18n, 76l; Vincent 23 Dec 2026, "The whole list"): its own model with every moving piece, a hundred rounds, scarce (the armoured column and the
// band's PKM classes only), a reload that opens the cover, takes the box off, puts one on with its belt and shuts the cover.
// Usage: node tools/dev/efc/test-loya-pkm.mjs
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270, settings: { quality: 'low' } });
const ok = (s) => console.log('ok  ' + s);
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  await page.waitForFunction(() => EFC_LAZY.ready && !['none', 'loading'].includes(EFC_PKM.state), null, { timeout: 60000, polling: 200 });
  const g = await page.evaluate(() => {
    const I = buildGunModel('pkm'), box = new THREE.Box3().setFromObject(I.group), W = buildWorldGun('pkm'), d = efcItemDef('w_pkm');
    let tri = 0; for (const n of Object.keys(EFC_PKM.parts)) for (const p of EFC_PKM.parts[n]) tri += p.geo.index.count / 3;
    const crates = new Set(); for (const t of Object.keys(EFC_LOOT)) for (let i = 0; i < 400; i++) for (const it of efcCall('loot:roll', t, Math.random)) crates.add(it.id);
    return { state: EFC_PKM.state, parts: Object.keys(EFC_PKM.parts).sort(), len: box.max.z - box.min.z, tri, world: W.group.children.length > 0, slot: d.weapon.slot, w: d.w, mag: WEAPONS.pkm.mag, bipod: WEAPONS.pkm.bipod, modes: EFC_FIRE_MODES.pkm,
      found: crates.has('w_pkm'), ally: EFC_ALLY_GUNS.pkm, column: efcCargoList({ pkm: 2 }).map((i) => i.id), old: !!efcItemNorm({ id: 'cargo_pkm', n: 1 }), rate: efcBrkWeight(WEAPONS.pkm) === efcBrkWeight(WEAPONS.rpk) };
  });
  assert.equal(g.state, 'ready'); assert.deepEqual(g.parts, ['barrel', 'belt', 'bipod', 'bolt', 'cover', 'grip', 'handle', 'mag', 'receiver', 'stock', 'trigger']);
  assert.ok(g.len > 1.15 && g.len < 1.25 && g.tri > 5000 && g.tri < 11000 && g.world, JSON.stringify(g)); ok(`model: ${g.len.toFixed(2)} m, ${g.tri} triangles, a world model of its own`);
  assert.deepEqual([g.slot, g.w, g.mag, g.bipod, g.modes], ['primary', 7.5, 100, true, ['auto']]);
  assert.equal(g.found, false, 'never in a crate'); assert.deepEqual(g.ally, ['w_pkm']); assert.deepEqual(g.column, ['w_pkm', 'w_pkm']); assert.ok(g.old && g.rate); ok('scarce: no crate has one, the armoured column and the PKM classes do; an old save\'s cargo PKM still reads');
  const r = await page.evaluate(() => {
    for (const e of entities) if (!e.isPlayer) e.off = true;
    const tick = () => { PL.ent.health = 100; matchTick(1 / 60, false); }, out = [];
    PL.ent.arms = makeArms([weaponDefByKey('pkm')]); VM.action = null; vmEquip(curW().def); for (let i = 0; i < 30; i++) tick();
    const w = curW(), m = VM.cur, P = m.efcPkm;
    w.mag = 50; for (let i = 0; i < 10; i++) tick(); const y0 = P.belt.position.y; w.mag = 49; tick(); tick(); const climbs = P.belt.position.y > y0; for (let i = 0; i < 10; i++) tick(); const back = Math.abs(P.belt.position.y - y0) < 1e-6;
    for (const n of [30, 0]) {
      w.reserve = 200; w.mag = n; for (let i = 0; i < 8; i++) tick();
      const o = { n, belt0: P.belt.visible, open: 0, off: false, held: false, pull: 0, t: 0 }; startReload();
      do { tick(); o.t++; o.open = Math.min(o.open, P.cover.rotation.x); o.off ||= !m.mag.visible; o.held ||= !!m.spare?.visible && P.belt.visible && P.belt.position.distanceTo(m.spare.position) < 0.02; o.pull = Math.max(o.pull, m.efcCharge.position.z); } while ((VM.action || PL.reload || PL.ent.ctl?.reload) && o.t < 900);
      for (let i = 0; i < 30; i++) tick();
      Object.assign(o, { shut: Math.abs(P.cover.rotation.x) < 1e-6, mag: w.mag, belt: P.belt.visible }); out.push(o);
    }
    return { climbs, back, out };
  });
  assert.ok(r.climbs && r.back, 'the belt climbs one round per shot');
  for (const o of r.out) { assert.ok(o.open < -1 && o.off && o.held && o.shut && o.mag === 100 && o.belt, JSON.stringify(o)); assert.equal(o.belt0, o.n > 0); assert.equal(o.pull > 0.08, o.n === 0, 'the handle is hauled back only after an empty box'); }
  ok(`reload: cover, box, belt, cover; ${(r.out[0].t / 60).toFixed(1)} s, ${(r.out[1].t / 60).toFixed(1)} s after an empty box`);
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
