// Screenshots of Yantov's Classical Centre (Hortus, src/efc/84g-efc-yantov-centre.js), after yantov-shots.mjs: free-camera views, no HUD, no
// viewmodel, one PNG per view, named <out-prefix>_<view>.png. Each view's draw calls and triangles are printed.
// node tools/dev/efc/yantov-centre-shots.mjs <out-prefix> [view,...]   Real frames, slow with software GL. Muted.
// SHOT_INIT='window.EFC_HORTUS_CLASSIC = true; window.EFC_DEPRECATED_MAPS = true' shoots the old garden for a before/after.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';

const VIEWS = {
  cathedral: { cam: [3, 1.7, -17], look: [-16, 14, -100] }, // from the north canal: the orangery, the dome close behind
  library: { cam: [0, 1.7, 18], look: [0, 8, 60] }, // the south avenue, the orangery, the library's pediment over it
  glasshouse: { cam: [-13, 1.7, 0], look: [10, 3.5, 0] }, // the plaza (elite post), the towers through the glass
  steps: { cam: [-18, 9, -44], look: [-18, 16, -120] }, // over the north wall: the arcades and the cathedral steps
  belltower: { cam: [-10, 5, -30], look: [-76, 14, -51] }, // west over the rose garden
  terrace: { cam: [33, 5.3, 8], look: [-20, 12, -120] }, // the bamboo terrace
  high: { cam: [40, 60, 120], look: [-20, 5, -60] }, // the whole district and the skyline
};
const prefix = path.resolve(process.argv[2] || 'yantov-centre'), want = (process.argv[3] || Object.keys(VIEWS).join(',')).split(',');
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1600, h: 900, settings: { map: 'floreal', minutes: 60, quality: 'high' }, init: process.env.SHOT_INIT });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  await page.evaluate(() => {
    for (let i = 0; i < 15; i++) matchTick(1 / 30, false);
    for (const e of entities) if (!e.isPlayer) { e.alive = false; e.off = true; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
  });
  await page.addStyleTag({ content: '#hud, .hud, #efcBodycam, #msg, #ringOut, #efcListen, .efcr-bar { visibility: hidden !important; }' });
  mkdirSync(path.dirname(prefix), { recursive: true });
  for (const v of want) {
    const V = VIEWS[v]; if (!V) continue;
    const info = await page.evaluate((V) => {
      PL.ent.health = 100; matchTick(1 / 30, false); PL.ent.pos.set(-25, 0, -46); if (PL.ent.model) PL.ent.model.root.visible = false;
      vmScene.visible = false; camera.position.set(...V.cam); camera.lookAt(new V3(...V.look)); camera.updateMatrixWorld();
      renderFrame(0); renderer.info.reset(); renderFrame(0);
      return `${renderer.info.render.calls} calls, ${Math.round(renderer.info.render.triangles / 1000)}k triangles`;
    }, V);
    const out = `${prefix}_${v}.png`;
    await page.screenshot({ path: out, timeout: 300000 });
    console.log('shot', out, info);
  }
  if (errors.length) console.log(errors);
} finally { await browser.close(); }
