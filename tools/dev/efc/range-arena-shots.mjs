// Tutorial arena pictures (owner, 11 Dec 2026): an overhead of the arena behind the range and player views from the doors, the platform
// and the Marksman's perch. node tools/dev/efc/range-arena-shots.mjs outdir   Renders real frames: slow with software GL.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame } from './harness.mjs';

const dir = path.resolve(process.argv[2] || 'arena-shots');
mkdirSync(dir, { recursive: true });
const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: 1600, h: 900, settings: { map: 'claudov', mode: 'raid', quality: 'high' } });
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; for (let k = 0; k < 60; k++) matchTick(1 / 30, false); for (const el of document.querySelectorAll('.efc-range-h,.efc-range-p')) el.style.display = 'none'; });
  const views = process.argv[3] === 'exec' ? [] : [
    ['overhead', { cam: [0, 30, 4], look: [0, 0, -17], fov: 62 }],
    ['west-door', { pos: [-3.6, 0, -6.9], at: [-2, 1.4, -24] }],
    ['east-door', { pos: [3.6, 0, -6.9], at: [1, 1.4, -24] }],
    ['platform', { pos: [12.4, 2.4, -25.6], at: [-2, 1.0, -8] }],
    ['perch', { pos: [-12.6, 2.4, -27.0], at: [3, 1.0, -8] }],
  ];
  for (const [name, v] of views) {
    const info = await page.evaluate((v) => {
      const me = PL.ent;
      if (v.pos) {
        for (let k = 0; k < 20; k++) { me.pos.set(...v.pos); me.vel.set(0, 0, 0); me.health = 100; matchTick(1 / 30, false); }
        const eye = entEye(me, new THREE.Vector3()), d = new THREE.Vector3(...v.at).sub(eye);
        PL.yaw = Math.atan2(-d.x, -d.z); PL.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
        for (let k = 0; k < 4; k++) { me.pos.set(...v.pos); me.health = 100; matchTick(1 / 30, false); }
        $('msg').className = 'msg'; HUD.msgT = 0;
        renderFrame(0); renderFrame(0);
      } else {
        me.pos.set(0, 0, 8); matchTick(1 / 30, false); renderFrame(0);
        const f = camera.fov; camera.fov = v.fov; camera.position.set(...v.cam); camera.lookAt(...v.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        if (VM.holder) VM.holder.visible = false;
        renderer.render(scene, camera);
        camera.fov = f; camera.updateProjectionMatrix(); if (VM.holder) VM.holder.visible = true;
      }
      return EFC_ROOMS.wardens.filter((e) => e.alive).map((e) => [+e.pos.x.toFixed(1), +e.pos.z.toFixed(1)]);
    }, v);
    const out = path.join(dir, name + '.png');
    await page.screenshot({ path: out, timeout: 300000 });
    console.log(name, out, JSON.stringify(info));
  }
  // the execution in the arena (owner, 11 Dec 2026): downed, a Warden walks up with his pistol; then the shot's flash and line
  await page.evaluate(() => { localStorage.removeItem('loya-range-exec-seen'); efcRoomsReset(); PL.ent.pos.set(-7, 0, -8); PL.ent.health = 100; PL.yaw = 0; PL.pitch = 0; });
  const ex = await page.evaluate(() => {
    for (let k = 0; k < 30 * 90; k++) {
      matchTick(1 / 30, false);
      if (!EFC_ROOMS.down) { PL.ent.pos.x = -7; PL.ent.pos.z = -8; }
      if (EFC_EXH.final) break;
    }
    for (let k = 0; k < 12; k++) matchTick(1 / 30, false);
    renderFrame(0); renderFrame(0);
    return { final: EFC_EXH.final, lock: !!(EFC_ROOMS.down && EFC_ROOMS.down.lock) };
  });
  await page.screenshot({ path: path.join(dir, 'execution.png'), timeout: 300000 });
  await page.evaluate(() => { for (let k = 0; k < 30 * 8 && !(EFC_ROOMS.down && EFC_ROOMS.down.dead); k++) matchTick(1 / 30, false); for (let k = 0; k < 45; k++) matchTick(1 / 30, false); renderFrame(0); });
  await page.waitForTimeout(1800);
  await page.screenshot({ path: path.join(dir, 'execution-shot.png'), timeout: 300000 });
  console.log('execution', JSON.stringify(ex));
  console.log(errors.length ? errors : 'no page errors');
} finally { await browser.close(); }
