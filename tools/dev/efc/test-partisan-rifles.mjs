// Verify the raid model, item and loot entry for each Partisan rifle configuration.
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ noMap: true });
try {
  const report = await page.evaluate(() => {
    const stats = EFC_PARTISAN_PROFILES.map(([id, , template]) => {
      const def = WEAPONS[id];
      const gun = buildGunModel(id), world = buildWorldGun(id);
      const arms = makeArms([id]);
      const geo = worldGunGeometry(id);
      const pose = gun.efcAk ? EFC_HOLD.ak.hip : VM_HIP[gun.kind] || VM_HIP.rifle; // the AK family has its own resting pose (76i, V2)
      const shift = gun.gripR.clone().sub(gripsFor(template === 'ak47' && GUN_MODELS.ak47engine ? 'ak47engine' : template).R).applyEuler(new THREE.Euler(...pose.slice(3)));
      const eye = gun.efcIron;
      const triangles = level => Object.values(level).reduce((sum, mesh) => sum + (mesh?.index.count || 0) / 3, 0);
      return {
        id, armed: arms.slots[0]?.def.id === id,
        body: (() => { let mesh = false; gun.group.traverse(node => { if (node.isMesh && node.parent !== gun.mag) mesh = true; }); return mesh; })(),
        magazine: gun.mag.children.some(node => node.isMesh),
        world: world.group.children.length,
        lod: triangles(geo.lo) > 0 && triangles(geo.lo) < triangles(geo.hi),
        knownRemotely: netWeaponDef({ g: id }).id === id,
        loot: efcWeaponIds(['ar', 'smg', 'sniper']).includes('w_' + id),
        validWeight: efcCall('item:def', 'w_' + id)?.w > 0,
        hipMatchesTemplate: shift.add(gun.efcHip).length() < 0.00001,
        // BUG-1205-4: a model with its own optic aims through it (no irons); the others keep a clear iron sight line
        sightClearance: eye && (eye.own ? gun.sightY === eye.y : gun.adsZ - eye.rear >= 0.13 && eye.rear - eye.front >= 0.17 &&
          gun.sightY === eye.line && gun.sightX === eye.center),
      };
    });
    // LoYa: of the Partisan rifles only the SIG Spear and the RPK are moddable, with the spare parts EFC_GUNS_PARTISAN keeps (18j); the rest fits nothing (the models stay)
    const parts = EFC_PARTISAN_ITEM_PARTS.filter(([, item]) => ATT[item.part.key].extPart && !item.part.weapons.some(k => EFC_LOYA_MOD_GUNS.includes(k)) && item.part.weapons.length).map(([id, item]) => {
      const base = { id: 'w_' + item.part.weapons[0], n: 1 };
      return { id, fixed: !efcCall('weaponmods:fit', base, id) && !efcCall('weaponmods:slots', base).length,
        notLoot: !efcCall('weaponmods:parts').some(d => d.id === id), mesh: !!efcPartisanPartMesh(ATT[item.part.key].extPart) };
    });
    const stg = buildGunModel('stg44');
    const alias = ['w_stg44classic', 'w_stg44astraa', 'w_stg44astrab'].map((id) => efcItemNorm({ id, n: 1 })?.id);
    return { stats, parts, count: Object.keys(EFC_PARTISAN_MODELS).length, stgAligned: !!stg.efcHip && !!stg.efcIron, alias,
      stgVariants: Object.keys(WEAPONS).filter((k) => k.startsWith('stg44')) };
  });
  assert.equal(report.stats.length, 11); // owner, 5 Dec 2026: the Partisan StG 44 bodies and variants are gone
  assert.equal(report.stats.length, report.count);
  assert.deepEqual(report.stgVariants, ['stg44']);
  assert.deepEqual(report.alias, ['w_stg44', 'w_stg44', 'w_stg44'], 'old saves keep their StG 44 as ours');
  assert.ok(report.stgAligned);
  for (const checks of report.stats) {
    const { id, ...fields } = checks;
    assert.ok(Object.values(fields).every(Boolean), JSON.stringify({ id, ...fields }));
  }
  assert.equal(report.parts.length, 29);
  for (const { id, ...checks } of report.parts) assert.ok(Object.values(checks).every(Boolean), JSON.stringify({ id, ...checks }));

  assert.deepEqual(errors, []);
  console.log(report.stats.length + ' imported rifle profiles plus the StG 44: hip anchors, iron sight lines, geometry, inventory and remote keys passed');
} finally {
  await browser.close();
}
