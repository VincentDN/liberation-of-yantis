// U13 test: in a raid, played frame by frame with the bodycam on, the mark of a red dot, holographic sight and 4x stays on the shot's line
// (efcAimDir, the function ctlShoot uses) while the player walks, turns and fires; the housing is what moves. Back in its place out of aim.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const run = await page.evaluate(() => {
    let now = performance.now(); const out = {}, px = (v) => [v.x * 960, v.y * 540]; // in px at 1080p
    for (const k of ['red', 'holo', 'acog']) {
      vmEquip(weaponDef('ak47', [k])); const m = VM.cur, tip = efcReticleTip(m, new THREE.Vector3()), o = out[k] = { gap: 0, housing: 0, hidden: 0 }, home = m.dot.position.clone();
      for (let i = 0; i < 90; i++) {
        VM.ads = 1; VM.lower = VM.lowerTarget = 0; PL.yaw += 0.02 * Math.sin(i / 7); PL.pitch += 0.006 * Math.cos(i / 5); PL.bobA = 1; VM.bobAmt = 1; if (i % 6 === 0) { vmKick(VM.curDef, true); efcBodycamKick(VM.curDef); }
        PL.ent.yaw = PL.yaw; PL.ent.pitch = PL.pitch; applyCamera(1 / 60, now += 16, false);
        updateViewmodel(1 / 60, { ads: true, sprint: false, speed: 3, grounded: true, crouch: false, empty: false, lat: 2, fwd: 2, fire: true, wall: 0, slide: 0 });
        if (i < 5) continue;
        VM.root.updateMatrixWorld(true); camera.updateMatrixWorld(); vmCamera.updateMatrixWorld();
        const a = px(m.dot.localToWorld(tip.clone()).project(vmCamera)), b = px(camera.position.clone().addScaledVector(efcAimDir(camFwd(new THREE.Vector3()), 1), 100).project(camera)), c = px(m.dot.parent.localToWorld(home.clone()).project(vmCamera));
        if (m.dot.visible) o.gap = Math.max(o.gap, Math.hypot(a[0] - b[0], a[1] - b[1])); else o.hidden++;
        o.housing = Math.max(o.housing, Math.hypot(a[0] - c[0], a[1] - c[1]));
        if (m.dotInk && m.dotInk.position.distanceTo(m.dotInk.userData.efcRest) - m.dot.position.distanceTo(m.dot.userData.efcRest) > 1e-9) o.ink = 'left behind';
      }
      VM.ads = 0; efcReticleLag(); o.back = m.dot.position.distanceTo(home) < 1e-9 && m.dot.visible;
    }
    vmEquip(WEAPONS.l96); VM.ads = 1; efcReticleLag(); out.scope = EFC_RETICLE_LAG.dot === null; out.bodycam = efcBodycamOn();
    return out;
  });
  console.log(JSON.stringify(run));
  for (const k of ['red', 'holo', 'acog']) { const o = run[k]; assert.ok(o.gap < 1, k + ': mark on the shot, off by ' + o.gap); assert.ok(o.housing > 2, k + ': the housing moves'); assert.equal(o.hidden, 0, k + ' hidden'); assert.ok(o.back && !o.ink, k + ' back in place'); }
  assert.ok(run.scope && run.bodycam);
  assert.deepEqual(errors, []);
  console.log('reticle on the shot ok');
} finally { await browser.close(); }
