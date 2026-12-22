// The sculpted occupiers (93i-efc-loya-occupiers.js) in a real raid, seen as enemies: standing guard, walking, aiming at the player, crouched, shot.
// node tools/dev/efc/loya-occupier-shots.mjs <out-dir> [skins] ; MAP=simoun W=1000 H=640 POSES=guard,walk,aim,crouch,dead,back,front0,front1,face0,face1  -> <out-dir>/<pose>.png  Muted.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';
const dir = path.resolve(process.argv[2] || 'occupier-shots'), skins = (process.argv[3] || 'grenadier,jumper').split(',');
const poses = (process.env.POSES || 'guard,walk,aim,crouch,dead,back').split(',');
mkdirSync(dir, { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, noMap: true, w: +(process.env.W || 1000), h: +(process.env.H || 640), settings: { map: process.env.MAP || 'simoun', minutes: 60, efcBodycam: false, quality: process.env.QUALITY || 'high' } });
try {
  await page.evaluate((m) => { window.requestAnimationFrame = () => 0; return mapEnsure(m); }, process.env.MAP || 'simoun');
  await startSolo(page);
  await page.addStyleTag({ content: '#hud, .hud, #efcBodycam, #msg, #ringOut, #efcListen, .efcr-bar { visibility: hidden !important; }' });
  for (const pose of poses) {
    const r = await page.evaluate(([pose, skins]) => {
      if (!window.__set) {
        for (let i = 0; i < 15; i++) matchTick(1 / 30, false);
        const W = entities.filter((e) => !e.isPlayer && e.squad === 'w' && !e.efcMarksman && !e.efcShw && e.alive).slice(0, skins.length);
        // open, level ground near the start: both stand on it, the camera has room in front
        let best = null;
        for (let i = 0; i < NAV.count && !best; i += 7) {
          if (NAV.comp[i] !== NAV.mainComp) continue;
          const x = NAV.nx[i], z = NAV.nz[i], y = NAV.ny[i]; if (Math.abs(y - gy0(x, z)) > 0.1) continue;
          let ok = true;
          for (let a = 0; a < 16 && ok; a++) { const X = x + Math.sin(a * TAU / 16) * 7, Z = z + Math.cos(a * TAU / 16) * 7; ok = Math.abs(gy0(X, Z) - y) < 0.35 && lineClear(new V3(x, y + 0.7, z), new V3(X, gy0(X, Z) + 0.7, Z)); }
          if (ok) best = [x, y, z];
        }
        window.__set = { W, best };
        for (const e of entities) if (!e.isPlayer && !W.includes(e)) { e.alive = false; e.off = true; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
        W.forEach((e, i) => { e.skin = skins[i]; soldierLook(e.model, skins[i], skinRel(e)); if (skins[i] === 'riot') { efcCall('shield:make', e); efcShwArm(e); } });
      }
      const { W, best } = window.__set; if (!best) return 'no open ground';
      const [x, y, z] = best, n = W.length, me = PL.ent, face = pose === 'back' ? Math.PI : 0;
      // the engine's own animation, driven by hand (animSoldier, 06b-soldier.js): no AI, so each pose is the one asked for
      const step = (e, i, f) => {
        const mv = pose === 'walk' ? f * 1.7 / 30 : 0, cr = pose === 'crouch';
        e.pos.set(x + (i - (n - 1) / 2) * 1.5, gy0(x, z), z - 1 + mv); e.yaw = Math.PI + face; e.pitch = 0; e.vel.set(0, 0, mv ? 1.7 : 0);
        e.crouch = cr; e.crouchAmt = cr ? 1 : 0; e.onGround = true; e.sprinting = false; e.reloading = 0; e.target = pose === 'aim' ? me : null; e.visible = pose === 'aim'; e.lastShotT = pose === 'aim' ? MATCH.time : -9;
        const S = e.model; S.lk = S.lkV = S.lkT = S.lkp = S.lkpV = S.lkP = 0; // eyes front
        animSoldier(e, 1 / 30);
      };
      me.pos.set(x, y, z + 6);
      W.forEach((e, i) => {
        e.alive = true; e.respawnT = 99; e.model.rag = null;
        for (let f = 0; f < 47; f++) step(e, i, f);
        if (pose === 'dead') { e.alive = false; e.lastForce = null; for (let f = 0; f < 60; f++) animSoldier(e, 1 / 30); }
      });
      for (const e of W) if (e.efcShw) efcShwPlace(e, 1 / 30);
      vmScene.visible = false; if (me.model) me.model.root.visible = false;
      W.forEach((e) => { if (e.model.lod.hi) setSoldierLod(e.model, true); });
      const t = W[0].model.bones[SB.PEL].getWorldPosition(new V3()), t2 = W[n - 1].model.bones[SB.PEL].getWorldPosition(new V3()); t.add(t2).multiplyScalar(0.5);
      camera.position.set(t.x + (pose === 'aim' ? 1.4 : pose === 'walk' ? -1.5 : 0.5), y + (pose === 'dead' ? 2.2 : 1.45), t.z + 3.1); camera.lookAt(new V3(t.x, y + (pose === 'dead' ? 0.2 : pose === 'crouch' ? 0.65 : 0.92), t.z));
      const one = /^(?:front|face)(\d)$/.exec(pose); // front0, front1...: one soldier alone, whole figure
      if (one) { const h = W[+one[1]].pos; W.forEach((e, i) => { e.model.root.visible = i === +one[1]; if (e.model.gun) e.model.gun.visible = i === +one[1]; }); camera.position.set(h.x - 1.7, y + 1.2, h.z + 2.5); camera.lookAt(new V3(h.x, y + 0.95, h.z)); }
      if (pose.startsWith('face')) { const b = W[+one[1]].model.bones[SB.HEA], h = b.getWorldPosition(new V3()), f = new V3(0.5, 0, -0.87).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize(); camera.position.set(h.x + f.x, h.y + 0.1, h.z + f.z); camera.lookAt(new V3(h.x, h.y + 0.05, h.z)); } // faceN: his helmet
      camera.fov = one ? 40 : 44; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      for (let i = 0; i < 40; i++) clothUpdate(1 / 30); // the Marksman's cloak settles
      for (let i = 0; i < 2; i++) { renderer.info.reset(); /* (skeletons follow the frame number) */ waterUpdate(1); updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderFrame(0); }
      return W.map((e) => [e.skin, e.model.lod.rel, e.alive]);
    }, [pose, skins]);
    await page.screenshot({ path: path.join(dir, pose + '.png'), timeout: 300000 });
    console.log(pose, JSON.stringify(r));
  }
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
