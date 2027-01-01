import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
try {
  await page.evaluate(() => efcLazyStart('test'));
  await page.waitForFunction(() => EFC_LAZY.ready && !['', 'loading'].includes(EFC_STG44.state), null, { timeout: 60000, polling: 200 });
  const geometry = await page.evaluate(() => {
    const fp = buildGunModel('stg44'), world = buildWorldGun('stg44');
    const count = (group) => { let n = 0; group.traverse(mesh => { if (mesh.isMesh) n += (mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.attributes.position.count) / 3; }); return n; };
    return { state: EFC_STG44.state, triangles: count(fp.group), worldLow: count(world.group.children.find(m => m.userData.gunLod === 'lo')), groups: ['trigger', 'selector', 'catch', 'round'].filter(k => fp.efcStg?.[k]).length, bolt: !!fp.efcCharge, fpMagazine: fp.mag.children.length, worldHi: world.group.children.some(m => m.userData.gunLod === 'hi'),
      worldLo: world.group.children.some(m => m.userData.gunLod === 'lo'), sight: fp.sightY, item: efcCall('item:def', 'w_stg44'),
      loot: JSON.stringify(EFC_LOOT).includes('w_stg44') };
  });
  // our own model (18k, tools/dev/loya/build-stg44.py) replaced the box-built one on 22 Dec 2026
  assert.equal(geometry.state, 'ready');
  assert.ok(geometry.triangles > 10000 && geometry.triangles <= 30000, `triangles ${geometry.triangles}`);
  assert.ok(geometry.worldLow <= 7000, `far model ${geometry.worldLow}`);
  assert.equal(geometry.groups, 4, 'trigger, selector, magazine catch and chambered round move on their own'); assert.ok(geometry.bolt);
  assert.ok(geometry.fpMagazine && geometry.worldHi && geometry.worldLo && geometry.sight > 0);
  assert.equal(geometry.item.weapon.fam, 'rifle');
  assert.ok(geometry.loot);
  await startSolo(page);
  const result = await page.evaluate(() => {
    GPUX.halt = true;
    efcOn('damage', (dmg, v) => v === PL.ent ? 0 : undefined);
    PL.ent.arms = makeArms(['stg44']);
    vmEquip(WEAPONS.stg44);
    const w = curW(), d = w.def;
    PL.adsWant = true;
    for (let i = 0; i < 45; i++) matchTick(1 / 30, false);
    const ads = PL.ent.arms.adsW;
    for (let i = 0; i < 60 && w.mag === 25; i++) { PL.held = PL.queued = true; matchTick(1 / 30, false); }
    PL.held = PL.queued = false;
    const spent = w.mag;
    ctlStartReload(PL.ent);
    for (let i = 0; i < 150; i++) matchTick(1 / 30, false);
    const damage = d.dmg[0] + (d.dmg[1] - d.dmg[0]) * Math.min(1, Math.max(0, (25 - d.range[0]) / (d.range[1] - d.range[0])));
    return { ads, spent, reloaded: w.mag, shots: Math.ceil(100 / damage), ttk: (Math.ceil(100 / damage) - 1) * 60 / d.rpm };
  });
  assert.ok(result.ads > 0.9);
  assert.equal(result.spent, 24);
  assert.equal(result.reloaded, 25);
  assert.equal(result.shots, 3);
  assert.ok(result.ttk > 0.2 && result.ttk < 0.3);
  // the moving parts: the bolt runs on a shot, the lever follows the fire mode, both reloads and the inspection are the gun's own
  const moves = await page.evaluate(() => {
    const m = VM.cur, w = curW(), tick = (n) => { let back = 0, press = 0; for (let i = 0; i < n; i++) { matchTick(1 / 60, false); back = Math.max(back, m.efcCharge.position.z); press = Math.max(press, m.efcStg.catch.position.length()); } return [back, press]; };
    PL.adsWant = false; tick(40); w.reserve = 100;
    const rest = m.efcCharge.position.z, table = (e) => efcReloadTable('reload', { empty: e }, w.def, m);
    PL.held = PL.queued = true; const shot = tick(3)[0]; PL.held = PL.queued = false; tick(30);
    w.mag = 5; startReload(); const norm = tick(200); w.mag = 0; startReload(); const empty = tick(220);
    vmStartAction('inspect', 1); const dur = VM.actionDur, look = tick(Math.ceil(dur * 60) + 20);
    return { rest, shot, norm: norm[0], empty: empty[0], look: look[0], dur, home: m.efcCharge.position.z, mag: w.mag, ev: [table(false), table(true)].map((t) => t.ev.map((e) => e[1])) };
  });
  assert.equal(moves.rest, 0); assert.equal(moves.home, 0); assert.equal(moves.mag, 25);
  assert.ok(moves.shot > 0.02, 'the bolt runs on a shot ' + moves.shot);
  assert.ok(moves.norm < 1e-6 && moves.empty > 0.06, 'only the empty reload works the bolt ' + JSON.stringify(moves));
  assert.ok(moves.look > 0.01 && moves.look < moves.empty && Math.abs(moves.dur - 4.4) < 1e-6, 'the inspection eases the bolt back');
  assert.deepEqual(errors, []);
  console.log('StG 44 geometry, loot, ADS, live firing, reload and 25 m damage model passed', result);
} finally {
  await browser.close();
}
