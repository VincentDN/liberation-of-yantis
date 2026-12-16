// S56 Yantov Harbour (Kervénec) screenshots, after simoun-coast-shots.mjs: free-camera views (no HUD, no viewmodel), one PNG per view,
// named <out-prefix>_<view>.png. node tools/dev/efc/yantov-shots.mjs <out-prefix> [view,...]   Real frames, slow with software GL. Muted.
// SHOT_INIT='window.EFC_KERVENEC_BRETON = true' shoots the old Breton port for a before/after.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';

const VIEWS = {
  harbour: { cam: [-75, 16, 34], look: [100, 14, -20] }, // from the outer harbour: the quays, the fish market, the city and its landmarks
  quay: { cam: [-27, 1.7, 40], look: [-24, 2.5, 0] }, // the south quay down to the dock and its trawler
  street: { cam: [10, 1.7, 39], look: [11, 3.5, -10] }, // harbour street, north from the car park
  market: { cam: [-13, 1.7, 13], look: [6, 2.2, -6] }, // inside the fish market
  high: { cam: [-40, 55, 95], look: [140, 0, -60] }, // high over the south arm: the district, the cathedral, the citadel, the towers
  sea: { cam: [-26, 2, -40], look: [-120, 4, -10] }, // north quay, out to sea and the harbour lights
};
const prefix = path.resolve(process.argv[2] || 'yantov-harbour'), want = (process.argv[3] || Object.keys(VIEWS).join(',')).split(',');
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1600, h: 900, settings: { map: 'embruns', minutes: 60, quality: 'high' }, init: process.env.SHOT_INIT });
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
      PL.ent.health = 100; matchTick(1 / 30, false); PL.ent.pos.set(-41.5, 0, -43.5); if (PL.ent.model) PL.ent.model.root.visible = false;
      vmScene.visible = false; camera.position.set(...V.cam); camera.lookAt(new V3(...V.look)); camera.updateMatrixWorld();
      renderer.info.reset(); renderFrame(0); renderFrame(0);
    }, V);
    const out = `${prefix}_${v}.png`;
    await page.screenshot({ path: out, timeout: 300000 });
    console.log('shot', out);
  }
  if (errors.length) console.log(errors);
} finally { await browser.close(); }
