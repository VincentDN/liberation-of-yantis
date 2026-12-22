// S56 Yantov Outskirts (Khamsin) screenshots, after yantov-suburbs-shots.mjs: free-camera views (no HUD, no viewmodel), one PNG per view, named
// <out-prefix>_<view>.png. node tools/dev/efc/yantov-hill-shots.mjs <out-prefix> [view,...]   Real frames, slow with software GL. Muted.
// SHOT_INIT='window.EFC_KHAMSIN_DESERT = true' shoots the old Khamsin for a before/after. W, H, DPR for the size.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';

const VIEWS = {
  main: { cam: [3.5, 1.7, -24], look: [2, 5, 40] }, // Main street towards the bell tower
  south: { cam: [-28, 1.7, 14], look: [-6, 8, 80] }, // the southern half of Long street, the citadel over the roofs
  long: { cam: [-27.5, 1.7, -24], look: [-28, 5, 40] }, // Long street, same way
  bridge: { cam: [4.7, 5.2, -7], look: [6, 6, 60] }, // from the footbridge towards the city
  north: { cam: [-2, 1.7, 38], look: [-3, 7, -60] }, // the other way: the water tower and the olive terraces
  market: { cam: [7, 1.7, 6.8], look: [18, 2.2, -5] }, // under the market's cloths
  yard: { cam: [22, 1.7, 18.5], look: [32, 3, -20] }, // the container yard
  base: { cam: [30, 1.7, 47], look: [-20, 5, 44] }, // the city road, along the south houses
  roof: { cam: [1.5, 9.5, 6], look: [9, 8.5, 80] }, // over Main street: the bell tower, the citadel, the glass towers
  roof2: { cam: [-3, 7.5, 18], look: [8, 9, 80] },
  high: { cam: [-70, 62, -120], look: [15, -5, 60] }, // over the hill: the village and the city beyond
  highn: { cam: [60, 45, 95], look: [-5, 0, -40] }, // back at the village and its terraces
};
const prefix = path.resolve(process.argv[2] || 'yantov-hill'), want = (process.argv[3] || Object.keys(VIEWS).join(',')).split(',');
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: +(process.env.W || 1600), h: +(process.env.H || 900), settings: { map: 'sable', minutes: 60, quality: 'high' }, init: process.env.SHOT_INIT });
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
      PL.ent.health = 100; matchTick(1 / 30, false); if (PL.ent.model) PL.ent.model.root.visible = false;
      vmScene.visible = false; camera.position.set(...V.cam); camera.lookAt(new V3(...V.look)); camera.updateMatrixWorld();
      for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderFrame(0); }
    }, V);
    const out = `${prefix}_${v}.png`;
    await page.screenshot({ path: out, timeout: 300000 });
    console.log('shot', out);
  }
  if (errors.length) console.log(errors);
} finally { await browser.close(); }
