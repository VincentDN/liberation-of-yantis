// S56 Yantov Suburbs (French Dream) screenshots, after yantov-shots.mjs: free-camera views (no HUD, no viewmodel), one PNG per view, named
// <out-prefix>_<view>.png. node tools/dev/efc/yantov-suburbs-shots.mjs <out-prefix> [view,...]   Real frames, slow with software GL. Muted.
// SHOT_INIT='window.EFC_SUBURBS_FRENCH = true; window.EFC_DEPRECATED_MAPS = true' shoots the old French Dream for a before/after.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';

const VIEWS = {
  street: { cam: [22, 1.9, -5.5], look: [-60, 3, -6] }, // from the turning circle down Hill street, the towers over the roofs
  city: { cam: [-31, 1.7, -1], look: [-120, 4, -50] }, // the west end: the road drops off the terrace towards the city
  garden: { cam: [-7.5, 1.7, 26], look: [-16, 1.2, 19] }, // a walled garden and its pool
  villas: { cam: [-18, 1.7, 0.4], look: [4, 3, 13] }, // the south side of the street
  high: { cam: [75, 50, 70], look: [-90, -10, -40] }, // over the hill: the district, the towers, the old town, the citadel
  common: { cam: [-20, 1.7, 33.5], look: [10, 2.6, 30] }, // the south common
};
const prefix = path.resolve(process.argv[2] || 'yantov-suburbs'), want = (process.argv[3] || Object.keys(VIEWS).join(',')).split(',');
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1600, h: 900, settings: { map: 'lotissement', minutes: 60, quality: 'high' }, init: process.env.SHOT_INIT });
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
      PL.ent.health = 100; matchTick(1 / 30, false); PL.ent.pos.set(0, 0, 37.5); if (PL.ent.model) PL.ent.model.root.visible = false;
      vmScene.visible = false; camera.position.set(...V.cam); camera.lookAt(new V3(...V.look)); camera.updateMatrixWorld();
      renderer.info.reset(); renderFrame(0); renderFrame(0);
    }, V);
    const out = `${prefix}_${v}.png`;
    await page.screenshot({ path: out, timeout: 300000 });
    console.log('shot', out);
  }
  if (errors.length) console.log(errors);
} finally { await browser.close(); }

