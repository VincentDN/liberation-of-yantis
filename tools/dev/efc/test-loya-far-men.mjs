// LoYa: a soldier's gun is one piece and his shadow is one piece (89o-efc-loya-farmen.js), and it looks as before. Men in a ring at 4 to 60 m, one frozen
// moment, drawn the old way (EFC_ONE.off, guns built again in the same hands) and the new way: the same picture but for a few edge pixels, far fewer draws;
// the magazine comes apart when it is pulled; a far man is posed every other step with the time of both and moves on in between. Headless, muted.
// SHOT=dir writes both pictures.
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { openGame, launchEfcBrowser } from './harness.mjs';
const { browser, page, errors } = await openGame({ noMap: true, browser: await launchEfcBrowser(['--mute-audio']), w: 480, h: 270, settings: { map: 'claudov', mode: 'raid', quality: 'high', dynres: false } });
try {
  const r = await page.evaluate(async () => {
    LOCK.fallback = true; await mapEnsure('claudov'); window.requestAnimationFrame = () => 1; const out = {};
    startMatch({}); let T = performance.now(); const go = (n) => { for (let i = 0; i < n; i++) frame(T += 16.7); }; go(20);
    const me = PL.ent, men = entities.filter((e) => !e.isPlayer && e.model).slice(0, 14), keys = ['ak74m', 'qhb', 'spear', 'rpk', 'm9', 'ak47', 'svd'].filter((k) => WEAPONS[k]);
    const W = 960, H = 540, rt = new THREE.WebGLRenderTarget(W, H), clear = renderer.autoClear;
    const open = (p) => { if (rayWorld(p.x, p.y + 1.5, p.z, 0.3, 0.9, 0.3, 60)) return 0; let n = 0; for (let i = 0; i < 12; i++) n += Math.min(60, (rayWorld(p.x, p.y + 1.5, p.z, Math.sin(i * TAU / 12), 0, Math.cos(i * TAU / 12), 60) || { t: 60 }).t); return n; };
    const spots = []; for (let x = -60; x <= 60; x += 6) for (let z = -60; z <= 60; z += 6) { const h = rayWorld(me.pos.x + x, 40, me.pos.z + z, 0, -1, 0, 80); if (h && 40 - h.t < 3) spots.push(new V3(me.pos.x + x, 40 - h.t, me.pos.z + z)); } const at = spots.map((p) => [open(p), p]).sort((a, b) => b[0] - a[0])[0][1];
    const place = () => men.forEach((e, i) => { e.off = false; e.alive = true; e.sprinting = false; e.yaw = i; e.vel.set(0, 0, 0); const a = i * TAU / men.length, d = 4 + (i * 9) % 56; e.pos.set(at.x + Math.sin(a) * d, at.y, at.z + Math.cos(a) * d); });
    men.forEach((e, i) => setSoldierGun(e.model, keys[i % keys.length])); place(); for (const e of men) for (let k = 0; k < 20; k++) animSoldier(e, 1 / 60);
    camera.position.copy(at).setY(at.y + 1.7);
    const again = () => { for (const e of men) { const g = e.model.gun; setSoldierGun(e.model, e.model.gunKey); e.model.gun.position.copy(g.position); e.model.gun.quaternion.copy(g.quaternion); if (e.model.lod.hiOn) setGunLod(e.model.gun, true); } };
    const shot = () => {
      let calls = 0, soldier = 0; const own = new Set(); for (const e of men) e.model.root.traverse((o) => own.add(o)); const rb = renderer.renderBufferDirect;
      for (let i = 0; i < 2; i++) { calls = soldier = 0; renderer.renderBufferDirect = function (c, s, g, m, o) { calls++; if (own.has(o)) soldier++; return rb.apply(this, arguments); }; updateSoldierLods(); updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true; renderer.info.reset(); renderFrame(0); renderer.renderBufferDirect = rb; }
      renderer.setRenderTarget(rt); renderer.autoClear = true; renderer.render(scene, camera); renderer.autoClear = clear; const p = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, p); renderer.setRenderTarget(null); return { p, calls, soldier };
    };
    const diff = (a, b) => { let n = 0, sum = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d > 6) n++; sum += d; } return [n, +(sum / (W * H)).toFixed(4)]; };
    const png = (p) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), d = x.createImageData(W, H); for (let y = 0; y < H; y++) d.data.set(p.subarray(y * W * 4, y * W * 4 + W * 4), (H - 1 - y) * W * 4); for (let q = 3; q < d.data.length; q += 4) d.data[q] = 255; x.putImageData(d, 0, 0); return c.toDataURL(); };
    out.views = []; out.png = [];
    for (let k = 0; k < 6; k++) {
      camera.rotation.set(-0.05, k * TAU / 6, 0, 'YXZ'); camera.updateMatrixWorld(true);
      EFC_ONE.off = true; again(); shot(); const a = shot(), a2 = shot(); EFC_ONE.off = false; again(); shot(); const b = shot(); const vis = men.map((e) => e.model.root.visible); men.forEach((e) => { e.model.root.visible = false; }); const none = shot(); men.forEach((e, i) => { e.model.root.visible = vis[i]; });
      out.views.push({ same: diff(a.p, a2.p), now: diff(a.p, b.p), men: diff(a.p, none.p), calls: [a.calls, b.calls], soldier: [a.soldier, b.soldier] }); out.png.push(png(a.p), png(b.p));
    }
    // a joined shadow that cannot be made (the points are gone from memory): body and gun stay two things, each once (the list once grew without end here)
    { updateSoldierLods(); const make = efcOneShadow, once = () => { const l = efcSceneShadow(false, () => {}).children; return [l.length, new Set(l).size]; }; EFC_SCENE.frame++; const joined = once(); efcOneShadow = () => null; EFC_SCENE.frame++; out.apart = [...joined, ...once()]; efcOneShadow = make; EFC_SCENE.frame++; } // eslint-disable-line no-func-assign
    // the magazine
    const e = men[0], M = e.model, G = M.gun, fixed = () => G.children.find((m) => m.userData.efcMag && m.visible && m.layers.mask !== MASK_SHADOW), f = (n) => { const d = camera.getWorldDirection(new V3()).setY(0).normalize(); return at.clone().addScaledVector(d, n); };
    e.pos.copy(f(6)); for (let i = 0; i < 3; i++) animSoldier(e, 1 / 60); updateSoldierLods(); const g0 = fixed(); out.mag = [g0.userData.efcMag.layers.mask]; for (const m of M.magParts) m.position.set(0, -0.05, 0); updateSoldierLods(); out.mag.push(g0.userData.efcMag.layers.mask, g0.geometry === g0.userData.efcOwn[0]); shot(); out.pulled = M.lod.lo.geometry.attributes.normal !== undefined;
    // posing: a far man in the picture
    const pose = (where, dt) => { const got = [], base = poseSoldier; let jump = 0; poseSoldier = function (x, d) { if (x === e) got.push(d); return base.apply(this, arguments); }; e.pos.copy(where); for (let i = 0; i < 90; i++) animSoldier(e, 1 / 60); updateSoldierLods(); const p = M.bones[0].position.clone(), side = new V3(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(0.05); got.length = 0; EFC_ANIML.on = true; EFC_ANIML.frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (let i = 0; i < 8; i++) { e.pos.add(side); animSoldier(e, dt); jump = Math.max(jump, Math.abs(M.bones[0].position.distanceTo(p) - 0.05)); p.copy(M.bones[0].position); } EFC_ANIML.on = false; poseSoldier = base; return { n: got.length, sum: +got.reduce((a, b) => a + b, 0).toFixed(3), jump: +jump.toFixed(3) }; };
    out.far = pose(f(45), 1 / 60); out.near = pose(f(6), 1 / 60); out.slow = pose(f(45), 1 / 20);
    return out;
  });
  if (process.env.SHOT) r.png.forEach((u, i) => fs.writeFileSync(`${process.env.SHOT}/men-${i >> 1}-${i % 2 ? 'new' : 'old'}.png`, Buffer.from(u.split(',')[1], 'base64')));
  delete r.png; console.log(JSON.stringify(r)); console.log(errors.slice(0, 3));
  assert.ok(r.views.some((v) => v.men[0] > 500), 'there are men to see');
  for (const v of r.views) assert.ok(v.now[0] - v.same[0] < Math.max(40, v.men[0] * 0.02), 'the men look as before');
  assert.ok(r.apart[0] === r.apart[1] && r.apart[2] === r.apart[3] && r.apart[2] > r.apart[0], 'without the joined shadow: body and gun, each once');
  const s = (i) => r.views.reduce((a, v) => a + v.soldier[i], 0); assert.ok(s(1) < s(0) * 0.6, 'far fewer draws for the men');
  assert.ok(r.mag[0] === 0 && r.mag[1] !== 0 && r.mag[2], 'the magazine comes apart when it is pulled');
  assert.ok(r.far.n === 4 && Math.abs(r.far.sum - 8 / 60) < 0.02 && r.far.jump < 0.03, 'a far man: every other step, and moving on in between'); assert.equal(r.near.n, 8); assert.equal(r.slow.n, 8);
  assert.deepEqual(errors, []); console.log('far men: OK');
} finally { await browser.close(); }
