// V4 bodycam feel (62b-efc-loya-bodycam.js): the camera trails, drops, twists and shakes, and the aim never moves: shots keep the
// gun's heading, the sights stay on the same point of the world. Scopes, reduced motion and the setting off hold still.
// BODYCAM_SHEET=<file.png> also writes a before / after contact sheet.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { openGame, startSolo } from './harness.mjs';

const sheet = process.env.BODYCAM_SHEET, [W, H] = sheet ? [960, 540] : [480, 270];
const { browser, page, errors } = await openGame({ w: W, h: H, settings: { quality: sheet ? 'high' : 'low' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  const pure = await page.evaluate(() => {
    const run = (hz) => { let o = 0; for (let i = 0; i < hz / 2; i++) o = efcBodycamLag(o, 3 / hz, 1 / hz); return o; };
    return { on: Settings.efcBodycam, at60: run(60), at144: run(144), cap: efcBodycamCap(9, 0.075), k: efcLensValues(1, 0).k, live: efcBodycamOn(), snd: efcBodycamSnd('crack') };
  });
  assert.equal(pure.on, true, 'on by default');
  assert.ok(pure.at60 < -0.1 && Math.abs(pure.at60 - pure.at144) < 0.015, 'the camera trails the turn alike at 60 and 144 Hz: ' + JSON.stringify(pure));
  assert.ok(pure.cap <= 0.075 && Math.abs(pure.k - 0.22) < 1e-9);
  assert.deepEqual([pure.live, pure.snd], [false, 1], 'nothing outside a raid');
  await startSolo(page);
  const r = await page.evaluate(() => {
    for (const e of entities) if (!e.isPlayer) e.off = true;
    const B = EFC_BODYCAM, dt = 1 / 60, out = {}, V = () => new THREE.Vector3();
    const still = () => { PL.punchP = PL.punchY = PL.rollP = PL.vpP = PL.vpY = PL.vrollP = PL.shake = PL.suppress = 0; };
    const settle = (n = 60) => { for (let i = 0; i < n; i++) matchTick(dt, false); still(); };
    const turn = (ads, n = 12) => { // a steady turn through the player's own yaw; aim drift off, so camFwd must equal yaw and pitch
      Settings.efcSteadyAim = false; settle();
      for (let i = 0; i < n; i++) { PL.yaw += 0.05; PL.ent.yaw = PL.yaw; VM.ads = ads; still(); matchTick(dt, false); }
      VM.ads = ads; still(); applyCamera(1e-6, MATCH.time, false);
      const f = camFwd(V()), base = new THREE.Euler(PL.pitch, PL.yaw, 0, 'YXZ'), want = V().set(0, 0, -1).applyEuler(base);
      camera.updateMatrixWorld(); camera.updateProjectionMatrix(); vmCamera.updateMatrixWorld(); vmCamera.updateProjectionMatrix();
      const w = camera.position.clone().addScaledVector(f, 200).project(camera), g = V().set(0, 0, -200).project(vmCamera);
      return { yaw: B.out.yaw, aim: f.angleTo(want), shift: Math.abs(w.x), gap: Math.hypot(w.x - g.x, w.y - g.y) };
    };
    out.hip = turn(0); out.ads = turn(1);
    const d = curW().def, fov = d.adsFov; d.adsFov = 0.27; out.scoped = turn(1); d.adsFov = fov;
    settle(); VM.ads = 0;
    applyCamera(dt, MATCH.time, false); const y1 = camera.position.y; Settings.efcBodycam = false; applyCamera(dt, MATCH.time, false);
    out.drop = camera.position.y - y1; out.off = turn(0); out.offSnd = efcBodycamSnd('whiz'); out.offK = efcLensValues(1, 0).k; Settings.efcBodycam = true;
    const kick = (v) => { B.st.kick = 0; efcBodycamKick({ recoil: { v } }); return B.st.kick; };
    out.kick = [kick(0.0078), kick(0.0165), kick(0.046)]; B.st.kick = 0;
    vmKick(d, false); out.fired = B.st.kick; settle(90); out.faded = B.st.kick;
    out.sup = [efcBodycamSup(0, 0), efcBodycamSup(0.5, 0), efcBodycamSup(1, 0)]; out.snd = efcBodycamSnd('whiz');
    PL.suppress = 1; efcLensSync(); out.uSup = EFC_LENS.pass.mat.uniforms.uSup.value; still();
    const mq = efcLensMotionMq; efcLensMotionMq = { matches: true }; out.rm = turn(0); PL.suppress = 1; out.rmSup = efcBodycamSup(1, 0); efcLensMotionMq = mq; still();
    return out;
  });
  console.log(JSON.stringify(r));
  assert.ok(r.hip.yaw < -0.04 && r.hip.yaw > -0.09, 'the camera trails a turn from the hip');
  assert.ok(Math.abs(r.ads.yaw) < Math.abs(r.hip.yaw) * 0.4 && Math.abs(r.ads.yaw) > 0.005, 'less while aiming');
  for (const k of ['hip', 'ads', 'scoped', 'off', 'rm']) assert.ok(r[k].aim < 2e-3, `${k}: shots keep the gun's heading (${r[k].aim})`);
  assert.ok(r.ads.shift > 0.01 && r.ads.gap < 0.004, 'the sight moves on screen and stays on the point of impact');
  assert.ok(Math.abs(r.scoped.yaw) < 1e-4, 'a scope holds still');
  assert.ok(Math.abs(r.drop - 0.08) < 0.01, 'chest height from the hip');
  assert.deepEqual([r.off.yaw, r.offSnd, r.offK], [0, 1, 0.16], 'setting off: the values from before');
  assert.ok(r.kick[0] < r.kick[1] && r.kick[1] < r.kick[2] && r.kick[2] <= 1 && r.fired > 0 && r.faded < 0.01, 'the shake follows the recoil and fades');
  assert.ok(r.sup[0] === 0 && r.sup[1] > 0 && r.sup[2] > r.sup[1] && r.uSup > 0 && r.rmSup === 0 && r.snd > 1);
  assert.equal(r.rm.yaw, 0, 'reduced motion: still');
  if (sheet) {
    const png = await page.evaluate(async ([W, H]) => {
      Settings.efcSteadyAim = true; const dt = 1 / 60, tiles = [];
      const y0 = PL.yaw, p0 = PL.ent.pos.clone();
      const snap = (on, mode) => {
        Settings.efcBodycam = on; PL.yaw = PL.ent.yaw = y0; PL.pitch = PL.ent.pitch = 0; PL.ent.pos.copy(p0); PL.ent.vel.set(0, 0, 0); PL.suppress = 0; VM.ads = 0; VM.swayTX = 0;
        for (let i = 0; i < 90; i++) matchTick(dt, false);
        const ads = mode === 'aim' ? 1 : 0;
        if (mode !== 'still') for (let i = 0; i < 12; i++) { PL.yaw += 0.05; PL.ent.yaw = PL.yaw; VM.swayTX -= 0.015; VM.ads = ads; matchTick(dt, false); }
        VM.ads = ads; if (mode === 'near') { PL.suppress = 0.9; }
        efcLensSync(); renderer.info.reset(); renderer.info.render.frame++; renderFrame(0); renderFrame(0);
        return renderer.domElement.toDataURL('image/jpeg', 0.92);
      };
      for (const [m, n] of [['still', 'Standing still'], ['turn', 'Turning left, from the hip'], ['aim', 'Turning left, aiming'], ['near', 'Near misses while turning']]) for (const on of [false, true]) tiles.push([`${n}: ${on ? 'after' : 'before'}`, snap(on, m)]);
      const L = 30, cv = document.createElement('canvas'); cv.width = W * 2; cv.height = (H + L) * 4; const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
      for (const [i, [label, url]] of tiles.entries()) {
        const im = new Image(); im.src = url; await im.decode(); const x = (i % 2) * W, y = Math.floor(i / 2) * (H + L);
        g.drawImage(im, x, y + L, W, H); g.fillStyle = '#e5e9e8'; g.font = '18px system-ui, sans-serif'; g.fillText(label, x + 10, y + 21);
      }
      return cv.toDataURL('image/png');
    }, [W, H]);
    fs.writeFileSync(sheet, Buffer.from(png.split(',')[1], 'base64')); console.log('sheet', sheet);
  }
  assert.deepEqual(errors, []);
  console.log('bodycam feel ok');
} finally { await browser.close(); }
