// The SPAS-12's own model (18o; Vincent 23 Dec 2026, "The whole list"): every moving piece is there, the bolt goes back with the forend, a shell at
// a time goes in, its slots still take parts, and a sight takes the place of its irons.
// Usage: node tools/dev/efc/test-loya-spas12.mjs
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270, settings: { quality: 'low' } });
const ok = (s) => console.log('ok  ' + s);
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  await page.waitForFunction(() => EFC_LAZY.ready && !['none', 'loading'].includes(EFC_SPAS.state), null, { timeout: 60000, polling: 200 });
  const g = await page.evaluate(() => {
    const I = buildGunModel('spas12'), box = new THREE.Box3().setFromObject(I.group), W = buildWorldGun('spas12');
    let tri = 0; for (const n of Object.keys(EFC_SPAS.parts)) for (const p of EFC_SPAS.parts[n]) tri += p.geo.index.count / 3;
    const own = (K) => { const u = new Set(); K.group.traverse((o) => { if (o.isMesh) for (const n of Object.keys(EFC_SPAS.parts)) if (EFC_SPAS.parts[n].some((p) => p.geo === o.geometry)) u.add(n); }); return [...u].sort(); };
    const optic = Object.keys(ATT).filter((id) => ATT[id].slot === 'optic' && attFits(WEAPONS.spas12, id));
    const fitted = optic.map((id) => own(buildGunModel(weaponDef('spas12', [id]).key)));
    return { state: EFC_SPAS.state, parts: Object.keys(EFC_SPAS.parts).sort(), len: box.max.z - box.min.z, tri, world: W.group.children.length > 0, irons: own(I), optic: optic.length, clear: fitted.every((l) => !l.includes('irons') && !l.includes('post') && l.includes('receiver')),
      slots: WEAPONS.spas12.slots.join() === WEAPONS.rem870.slots.join(), mag: WEAPONS.spas12.mag, modes: EFC_FIRE_MODES.spas12 };
  });
  assert.equal(g.state, 'ready'); assert.deepEqual(g.parts, ['barrel', 'bolt', 'irons', 'post', 'pump', 'receiver', 'shield', 'stock', 'trigger']);
  assert.ok(g.len > 1.02 && g.len < 1.07 && g.tri > 6000 && g.tri < 12000 && g.world, JSON.stringify(g)); ok(`model: ${g.len.toFixed(2)} m, ${g.tri} triangles, a world model of its own`);
  assert.ok(g.irons.includes('irons') && g.irons.includes('post') && g.optic > 0 && g.clear, JSON.stringify(g)); ok(`${g.optic} sights fit, and its irons come off for them`);
  assert.deepEqual([g.slots, g.mag, g.modes], [true, 8, ['pump']]);
  const r = await page.evaluate(() => {
    for (const e of entities) if (!e.isPlayer) e.off = true;
    const tick = () => { PL.ent.health = 100; matchTick(1 / 60, false); };
    PL.ent.arms = makeArms([weaponDefByKey('spas12')]); VM.action = null; vmEquip(curW().def); for (let i = 0; i < 40; i++) tick();
    const w = curW(), m = VM.cur, P = m.efcSpas; let back = 0, apart = 0;
    ctlAction(PL.ent, 'pump', 0.55); for (let i = 0; i < 60; i++) { tick(); back = Math.max(back, P.bolt.position.z); apart = Math.max(apart, Math.abs(P.bolt.position.z - m.pump.position.z)); }
    const home = P.bolt.position.z; w.mag = 5; w.reserve = 20; startReload(); const seen = new Set(); let shell = false;
    for (let i = 0; i < 900 && (i < 5 || PL.ent.arms.reload || VM.action); i++) { tick(); seen.add(w.mag); shell ||= m.mag.visible || !!m.spare?.visible; }
    return { back, apart, home, seen: [...seen], mag: w.mag, reserve: w.reserve, shell };
  });
  assert.ok(r.back > 0.07 && r.apart < 1e-6 && Math.abs(r.home) < 1e-6, JSON.stringify(r)); ok('the bolt goes back and home with the forend');
  assert.deepEqual([r.seen, r.mag, r.reserve, r.shell], [[5, 6, 7, 8], 8, 17, true], JSON.stringify(r)); ok('reload: one shell at a time, up to eight');
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
