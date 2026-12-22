// Gun credit signs over the range tables (docs/loya/RELEASE-OWN-NAME.md, N3): the player's view from the spawn spot, closer at the table,
// the new-guns cabinet's sign, and a wide view that shows the signs beside the firing lanes.
// node tools/dev/efc/range-credits-shots.mjs outdir [w h]   Renders real frames: slow with software GL.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame } from './harness.mjs';

const dir = path.resolve(process.argv[2] || 'range-credits-shots');
mkdirSync(dir, { recursive: true });
const w = +(process.argv[3] || 1920), h = +(process.argv[4] || 1080);
const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w, h, settings: { map: 'claudov', mode: 'raid', quality: 'high' } });
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; for (let k = 0; k < 60; k++) matchTick(1 / 30, false); });
  const views = [
    ['from-spawn', { pos: ['spawn', 0, 4.2], at: [5.5, 2.2, 3.4] }],
    ['at-the-table', { pos: [4.1, 0, 3.4], at: [5.5, 2.35, 3.4] }],
    ['new-guns-table', { pos: [-2.4, 0, 4.4], at: [-5.5, 2.1, 4.4] }],
    ['wide', { cam: [-1.0, 3.0, 13.0], look: [3.0, 1.9, 4.0], fov: 70 }],
  ];
  for (const [name, v] of views) {
    await page.evaluate((v) => {
      const me = PL.ent;
      if (v.pos) {
        if (typeof v.pos[0] !== 'number') v.pos[0] = EFC_RANGE_SPAWN.x;
        for (let k = 0; k < 20; k++) { me.pos.set(...v.pos); me.vel.set(0, 0, 0); me.health = 100; matchTick(1 / 30, false); }
        const eye = entEye(me, new THREE.Vector3()), d = new THREE.Vector3(...v.at).sub(eye);
        PL.yaw = Math.atan2(-d.x, -d.z); PL.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
        for (let k = 0; k < 30; k++) { me.pos.set(...v.pos); me.health = 100; matchTick(1 / 30, false); }
        efcRangePick(); $('msg').className = 'msg'; HUD.msgT = 0;
        renderer.info.reset(); renderFrame(0); renderer.info.reset(); renderFrame(0);
      } else {
        renderer.info.reset(); renderFrame(0);
        const f = camera.fov; camera.fov = v.fov; camera.position.set(...v.cam); camera.lookAt(...v.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        if (VM.holder) VM.holder.visible = false;
        renderer.info.reset(); renderer.render(scene, camera);
        camera.fov = f; camera.updateProjectionMatrix(); if (VM.holder) VM.holder.visible = true;
      }
    }, v);
    await page.screenshot({ path: path.join(dir, name + '.png'), timeout: 300000 });
    console.log(name);
  }
  if (errors.length) console.log(errors.join('\n'));
} finally { await browser.close(); }
