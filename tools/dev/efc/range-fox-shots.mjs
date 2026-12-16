// Neuralfox and Grey on the range platform (ROADMAP S31): player views of the two, a three-quarter view and the talk dialogue.
// node tools/dev/efc/range-fox-shots.mjs outdir [w h]   Renders real frames: slow with software GL.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame } from './harness.mjs';

const dir = path.resolve(process.argv[2] || 'fox-shots');
mkdirSync(dir, { recursive: true });
const w = +(process.argv[3] || 1600), h = +(process.argv[4] || 900);
const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w, h, settings: { map: 'claudov', mode: 'raid', quality: 'high' } });
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; for (let k = 0; k < 60; k++) matchTick(1 / 30, false); document.querySelector('.efc-range-h').style.display = 'none'; });
  const views = [
    ['approach', { pos: [-0.6, 0, 12.6], at: [-3.8, 1.9, 16.0] }],
    ['at-the-rail', { pos: [-2.45, 0, 16.0], at: [-3.8, 2.05, 16.2] }],
    ['grey', { pos: [-5.1, 0.7, 13.6], at: [-6.3, 1.95, 14.75], t: 2.2 }],
    ['grey-rest', { pos: [-5.1, 0.7, 13.6], at: [-6.3, 1.75, 14.75], t: 5.5 }],
    ['three-quarter', { pos: [-2.4, 0, 14.9], at: [-3.75, 1.85, 16.2] }],
    ['side', { cam: [-3.2, 2.0, 13.4], look: [-3.8, 1.5, 16.2], fov: 50 }],
  ];
  for (const [name, v] of views) {
    await page.evaluate((v) => {
      const me = PL.ent;
      if (v.t != null) { EFC_FOX.t = v.t; efcFoxStep(0); }
      if (v.pos) {
        for (let k = 0; k < 20; k++) { me.pos.set(...v.pos); me.vel.set(0, 0, 0); me.health = 100; matchTick(1 / 30, false); }
        const eye = entEye(me, new THREE.Vector3()), d = new THREE.Vector3(...v.at).sub(eye);
        PL.yaw = Math.atan2(-d.x, -d.z); PL.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
        for (let k = 0; k < 30; k++) { me.pos.set(...v.pos); me.health = 100; matchTick(1 / 30, false); }
        if (v.t != null) { EFC_FOX.t = v.t; efcFoxStep(0); }
        efcRangePick(); $('msg').className = 'msg'; HUD.msgT = 0;
        renderer.info.reset(); renderFrame(0); renderer.info.reset(); renderFrame(0); // a new frame each time, so the skinned bodies take their pose
      } else {
        me.pos.set(-2.5, 0, 16.25); for (let k = 0; k < 30; k++) matchTick(1 / 30, false); renderer.info.reset(); renderFrame(0);
        const f = camera.fov; camera.fov = v.fov; camera.position.set(...v.cam); camera.lookAt(...v.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        if (VM.holder) VM.holder.visible = false;
        document.querySelector('.efc-range-p').style.display = 'none';
        renderer.info.reset(); renderer.render(scene, camera);
        camera.fov = f; camera.updateProjectionMatrix(); if (VM.holder) VM.holder.visible = true;
      }
    }, v);
    await page.screenshot({ path: path.join(dir, name + '.png'), timeout: 300000 });
    await page.evaluate(() => { document.querySelector('.efc-range-p').style.display = ''; });
    console.log(name);
  }
  // the talk: from the rail, F on him, then the first question
  await page.evaluate(() => {
    const me = PL.ent; me.pos.set(-2.45, 0, 16.0);
    const eye = entEye(me, new THREE.Vector3()), d = new THREE.Vector3(-3.8, 2.05, 16.2).sub(eye);
    PL.yaw = Math.atan2(-d.x, -d.z); PL.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
    for (let k = 0; k < 10; k++) matchTick(1 / 30, false);
    camera.updateMatrixWorld(); efcRangePick();
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', key: 'f', bubbles: true }));
    dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF', key: 'f', bubbles: true }));
    dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit1', key: '1', bubbles: true }));
    for (let k = 0; k < 30; k++) matchTick(1 / 30, false);
    renderer.info.reset(); renderFrame(0); renderer.info.reset(); renderFrame(0); // a new frame each time, so the skinned bodies take their pose
  });
  await page.screenshot({ path: path.join(dir, 'talk.png'), timeout: 300000 });
  console.log('talk', await page.evaluate(() => ({ open: EFC_FOX_TALK.open, say: document.querySelector('.efc-fox-say')?.textContent.slice(0, 60) })));
  console.log(errors.length ? errors : 'no page errors');
} finally { await browser.close(); }
