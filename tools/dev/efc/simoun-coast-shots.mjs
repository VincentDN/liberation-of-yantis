// F6 Simoun coast screenshots: free-camera views (no HUD, no viewmodel), one PNG per view, named <out-prefix>_<view>.png.
// node tools/dev/efc/simoun-coast-shots.mjs <out-prefix> [view,...]   Real frames, slow with software GL. Muted.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';

const VIEWS = {
  gara: { cam: [-57, 9.2, 24], look: [-130, 1, 40] }, // the sniper gara, looking out to sea
  high: { cam: [10, 45, 40], look: [-80, 0, -5] }, // over the camps, the whole west half and the coast
  oasis: { cam: [4, 3.2, 4], look: [-60, 2, 0] }, // point B, looking west past the wreck
  camp: { cam: [6, 3.0, 36], look: [-10, 2, 26] }, // the north camp
  east: { cam: [-40, 30, 10], look: [160, 0, -20] }, // over the wreck, looking inland over the map to the hills
  south: { cam: [-70, 14, 40], look: [-90, 0, -150] }, // over the north-west dunes, down the coast to the south headland
  rock: { cam: [53.5, 11, 4.5], look: [0, 2, 0] }, // the great rock, looking back over the map
};
const prefix = path.resolve(process.argv[2] || 'simoun-coast'), want = (process.argv[3] || Object.keys(VIEWS).join(',')).split(',');
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1600, h: 900, settings: { map: 'simoun', minutes: 60, quality: 'high' }, init: process.env.SHOT_INIT });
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
      PL.ent.health = 100; matchTick(1 / 30, false);
      vmScene.visible = false; camera.position.set(...V.cam); camera.lookAt(new V3(...V.look)); camera.updateMatrixWorld();
      renderer.info.reset(); renderFrame(0); renderFrame(0);
    }, V);
    const out = `${prefix}_${v}.png`;
    await page.screenshot({ path: out, timeout: 300000 });
    console.log('shot', out);
  }
  if (errors.length) console.log(errors);
} finally { await browser.close(); }
