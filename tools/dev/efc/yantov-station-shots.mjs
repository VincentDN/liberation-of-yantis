// S56 Yantov Central Station (Val-Blanc) screenshots, after yantov-shots.mjs: free-camera views (no HUD, no viewmodel), one PNG per view,
// named <out-prefix>_<view>.png. node tools/dev/efc/yantov-station-shots.mjs <out-prefix> [view,...]   Real frames, slow with software GL. Muted.
// SHOT_INIT='window.EFC_GIVRE_ALPINE = window.EFC_DEPRECATED_MAPS = true' shoots the old snowy station for a before/after.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';

const VIEWS = {
  street: { cam: [-0.6, 1.9, 20.5], look: [-0.4, 3.6, 4] }, // station street, north to the station
  platform: { cam: [-10.6, 2.1, 18], look: [-14, 3, -12] }, // the platform, the tracks and the train shed
  hall: { cam: [3.6, 1.7, 4.5], look: [-7, 2.4, -3] }, // inside the station hall
  yard: { cam: [9.5, 1.7, -7.5], look: [16, 2.6, 6] }, // station yard to the timber yard
  city: { cam: [21, 13, 40], look: [-30, 12, -30] }, // over the roofs to the retaining wall, the cathedral and the citadel
  high: { cam: [36, 46, 62], look: [-22, 0, -22] }, // high over the south-east corner: the whole district and the city behind
  towers: { cam: [-20, 1.7, -30], look: [-12, 6, 20] }, // the tracks, south to the tunnel
};
const prefix = path.resolve(process.argv[2] || 'yantov-station'), want = (process.argv[3] || Object.keys(VIEWS).join(',')).split(',');
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1600, h: 900, settings: { map: 'givre', minutes: 60, quality: 'high' }, init: process.env.SHOT_INIT });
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
    await page.evaluate((V) => {
      PL.ent.health = 100; matchTick(1 / 30, false); PL.ent.pos.set(-20, 0, 44); if (PL.ent.model) PL.ent.model.root.visible = false;
      vmScene.visible = false; camera.position.set(...V.cam); camera.lookAt(new V3(...V.look)); camera.updateMatrixWorld();
      renderer.info.reset(); renderFrame(0); renderFrame(0);
    }, V);
    const out = `${prefix}_${v}.png`;
    await page.screenshot({ path: out, timeout: 300000 });
    console.log('shot', out);
  }
  if (errors.length) console.log(errors);
} finally { await browser.close(); }
