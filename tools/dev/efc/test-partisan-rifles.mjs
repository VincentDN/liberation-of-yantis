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
      const pose = VM_HIP[gun.kind] || VM_HIP.rifle;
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
    // LoYa P0-2: the AK-47 is the only moddable gun, so the Partisan rifles' parts no longer fit anything (their models stay)
    const parts = EFC_PARTISAN_ITEM_PARTS.filter(([, item]) => ATT[item.part.key].extPart).map(([id, item]) => {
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
  assert.equal(report.parts.length, 37);
  for (const { id, ...checks } of report.parts) assert.ok(Object.values(checks).every(Boolean), JSON.stringify({ id, ...checks }));

  // V1 + V2 viewmodel checks: restored 30e048a^ engine tables for non-AK guns, AK-only override on ak47 template, and blend back during reload/inspect/mag check
  const vmCheck = await page.evaluate(() => {
    const akIds = ['ak47', 'ak74m', 'ak15k', 'rpk', 'rpkc'];
    const nonAkIds = Object.keys(WEAPONS).filter((id) => !akIds.includes(id));
    const akModels = akIds.map((id) => {
      const g = buildGunModel(id);
      return {
        id,
        hasOv: !!g.efcVm,
        fovHip: g.efcVm?.fovHip,
        hip: g.efcVm?.hip?.slice(),
        bodyL: g.efcVm?.body?.L?.toArray(),
        bodyPoleL: g.efcVm?.body?.poleL?.toArray(),
        bodyLA: g.efcVm?.body?.LA?.toArray(),
        bodyPoleLA: g.efcVm?.body?.poleLA?.toArray(),
        hasHipOff: g.efcVm?.hipOff instanceof THREE.Vector3,
      };
    });
    const nonAkBad = nonAkIds.filter((id) => {
      const g = buildGunModel(id);
      return !!g.efcVm || efcVmFovHip(g, VM.fovHip) !== 58;
    });
    const akGun = buildGunModel('ak47');
    const m4Gun = buildGunModel('m4');
    const stepAction = (gun, action, data, dur, tAt, steps) => {
      VM.action = action;
      VM.actionData = data;
      VM.actionDur = dur;
      VM.actionT = 0;
      VM.actK = 1;
      let res = null;
      for (let i = 0; i < steps; i++) {
        VM.actionT = tAt * (i + 1) / steps;
        res = efcVmPoseStep(gun, VM_HIP.rifle, 1 / 60);
      }
      const sL = VM_BODY.L.clone(), pL = VM_BODY.poleL.clone();
      efcVmBodyApply(gun, 0, sL, pL);
      return {
        blend: EFC_AK_VM_STATE.blend,
        fov: efcVmFovHip(gun, VM.fovHip),
        hip: res ? res.hip.slice() : null,
        offErr: res ? res.off.distanceTo(gun.efcHip) : null,
        offOvErr: res ? res.off.distanceTo(gun.efcVm.hipOff) : null,
        sL: sL.toArray(),
        pL: pL.toArray(),
      };
    };
    let seq;
    try {
      EFC_AK_VM_STATE.m = null; EFC_AK_VM_STATE.raw = 0; EFC_AK_VM_STATE.blend = 0; EFC_AK_VM_STATE.wasWant = false;
      const idle = stepAction(akGun, null, null, 1, 0, 5);
      const reload = stepAction(akGun, 'reload', {}, 2.1, 0.8, 45);
      const reloadEnd = stepAction(akGun, 'reload', {}, 2.1, 2.1, 1);
      const afterReload = stepAction(akGun, null, null, 1, 0, 60);
      const inspect = stepAction(akGun, 'inspect', {}, 3.3, 1.0, 45);
      const magTap = stepAction(akGun, 'raidCheck', { kind: 'mag' }, 1.55, 0.6, 45);
      const magHeld = stepAction(akGun, 'raidCheck', { kind: 'magHeld', magazine: true }, Infinity, 2.3, 45);
      const listen = stepAction(akGun, 'raidCheck', { kind: 'listen' }, Infinity, 1.0, 45);
      const switchedNonAk = stepAction(m4Gun, 'reload', {}, 2.1, 0.8, 10);
      const switchedBlend = EFC_AK_VM_STATE.blend;
      seq = { idle, reload, reloadEnd, afterReload, inspect, magTap, magHeld, listen, switchedNonAk, switchedBlend };
    } finally {
      VM.action = null; VM.actionData = null; VM.actionDur = 1; VM.actionT = 0; VM.actK = 1;
      EFC_AK_VM_STATE.m = null; EFC_AK_VM_STATE.raw = 0; EFC_AK_VM_STATE.blend = 0; EFC_AK_VM_STATE.wasWant = false;
    }
    return {
      fovHip: VM.fovHip,
      hip: VM_HIP,
      body: { L: VM_BODY.L.toArray(), poleL: VM_BODY.poleL.toArray(), LA: VM_BODY.LA.toArray(), poleLA: VM_BODY.poleLA.toArray() },
      akModels, nonAkCount: nonAkIds.length, nonAkBad, seq,
    };
  });
  assert.equal(vmCheck.fovHip, 58);
  assert.deepEqual(vmCheck.hip, {
    rifle: [0.13, -0.15, -0.28, 0.07, 0.12, -0.04],
    smg: [0.13, -0.14, -0.28, 0.06, 0.12, -0.04],
    sniper: [0.14, -0.16, -0.26, 0.015, 0.08, -0.02],
    shotgun: [0.13, -0.144, -0.27, 0.02, 0.09, -0.03],
    pistol: [0.1, -0.088, -0.38, 0.03, 0.06, -0.02],
  });
  assert.deepEqual(vmCheck.body, {
    L: [-0.3, -0.14, -0.02], poleL: [-0.04, -0.3, -0.14],
    LA: [-0.3, -0.14, -0.02], poleLA: [0.0, -0.3, -0.12],
  });
  assert.equal(vmCheck.nonAkBad.length, 0, 'non-AK guns keep baseline FOV and no efcVm: ' + JSON.stringify(vmCheck.nonAkBad));
  assert.ok(vmCheck.nonAkCount >= 18, 'checked all non-AK guns: ' + vmCheck.nonAkCount);
  for (const m of vmCheck.akModels) {
    assert.ok(m.hasOv && m.hasHipOff, 'AK override attached on ' + m.id);
    assert.equal(m.fovHip, 52, m.id);
    assert.deepEqual(m.hip, [0.1125, -0.108, -0.228, 0.017, 0.004, 0.173], m.id);
    assert.deepEqual(m.bodyL, [-0.36, -0.32, 0.02], m.id);
    assert.deepEqual(m.bodyPoleL, [-0.60, -0.58, 0.04], m.id);
    assert.deepEqual(m.bodyLA, [-0.30, -0.29, 0.04], m.id);
    assert.deepEqual(m.bodyPoleLA, [-0.38, -0.60, 0.05], m.id);
  }
  const { idle, reload, reloadEnd, afterReload, inspect, magTap, magHeld, listen, switchedNonAk, switchedBlend } = vmCheck.seq;
  assert.equal(idle.blend, 0);
  assert.equal(idle.fov, 52);
  assert.deepEqual(idle.hip, [0.1125, -0.108, -0.228, 0.017, 0.004, 0.173]);
  assert.ok(idle.offOvErr < 1e-6);
  assert.deepEqual(idle.sL.map(v => +v.toFixed(4)), [-0.36, -0.32, 0.02]);
  assert.deepEqual(idle.pL.map(v => +v.toFixed(4)), [-0.60, -0.58, 0.04]);
  for (const [label, act] of [['reload', reload], ['inspect', inspect], ['magTap', magTap], ['magHeld', magHeld]]) {
    assert.ok(act.blend > 0.98, `${label} blends back toward pre-change pose: ${act.blend}`);
    assert.ok(act.fov > 57.8, `${label} FOV blends toward 58: ${act.fov}`);
    assert.ok(act.offErr < 0.002, `${label} grip offset blends to efcHip: ${act.offErr}`);
    assert.ok(Math.abs(act.hip[5] - (-0.04)) < 0.01, `${label} roll blends back: ${act.hip[5]}`);
    assert.ok(Math.abs(act.sL[1] - (-0.14)) < 0.01, `${label} left shoulder blends back: ${act.sL}`);
  }
  assert.equal(reloadEnd.blend, 0, 'action finishes back at AK pose');
  assert.ok(afterReload.blend < 1e-3 && afterReload.fov < 52.01, 'returns to AK idle after reload');
  assert.ok(listen.blend < 1e-3 && listen.fov < 52.01, 'listen mode keeps AK idle pose');
  assert.equal(switchedNonAk.hip, null);
  assert.equal(switchedBlend, 0);

  assert.deepEqual(errors, []);
  console.log(report.stats.length + ' imported rifle profiles plus the StG 44: hip anchors, iron sight lines, geometry, inventory, remote keys, and V1/V2 viewmodel overrides passed');
} finally {
  await browser.close();
}
