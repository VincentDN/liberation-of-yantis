// S56 Yantov Old Town (Meltem) screenshots, after yantov-shots.mjs: free-camera views (no HUD, no viewmodel), one PNG per view, named
// <out-prefix>_<view>.png. node tools/dev/efc/yantov-oldtown-shots.mjs <out-prefix> [view,...]   Real frames, slow with software GL. Muted.
// SHOT_INIT='window.EFC_MELTEM_CLASSIC = window.EFC_DEPRECATED_MAPS = true' shoots the old Cycladic island for a before/after.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';

const VIEWS = {
  square: { cam: [-15.2, 1.7, 9.5], look: [6, 6, -3] }, // the church square: plane tree, church, the citadel behind
  citadel: { cam: [-15.4, 1.7, 7.5], look: [60, 25, -4] }, // from the quay up the town to the citadel
  lane: { cam: [19, 1.7, 13], look: [19, 3.4, -10] }, // an upper lane
  terraces: { cam: [13.5, 5.1, 37], look: [120, 24, -20] }, // from the south terraces to the citadel and the cathedral
  waterfront: { cam: [-28.6, 1.7, 38], look: [-22, 3, 5] }, // the quay north, boats and the tavern
  pier: { cam: [-41.4, 1.9, 3.5], look: [0, 9, -8] }, // from the end of the pier back to the town
  sea: { cam: [-75, 16, 30], look: [90, 16, -10] }, // from the bay: the district under the citadel
  high: { cam: [-60, 60, 105], look: [120, 0, -20] }, // high over the shore: the district in the city
  harbour: { cam: [-19, 5.2, 21], look: [-100, 6, 150] }, // tavern roof to the harbour lights
};
const prefix = path.resolve(process.argv[2] || 'yantov-oldtown'), want = (process.argv[3] || Object.keys(VIEWS).join(',')).split(',');
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1600, h: 900, settings: { map: 'meltem', minutes: 60, quality: 'high' }, init: process.env.SHOT_INIT });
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
      PL.ent.health = 100; matchTick(1 / 30, false); PL.ent.pos.set(28, 0, 46); if (PL.ent.model) PL.ent.model.root.visible = false;
      vmScene.visible = false; camera.position.set(...V.cam); camera.lookAt(new V3(...V.look)); camera.updateMatrixWorld();
      for (let i = 0; i < 2; i++) { waterUpdate(1); updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(0); } // (the game loop, stopped here, floats the boats and aims the shadows at the camera)
      return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
    }, V);
    const out = `${prefix}_${v}.png`;
    await page.screenshot({ path: out, timeout: 300000 });
    console.log('shot', out, JSON.stringify(info));
  }
  if (errors.length) console.log(errors);
} finally { await browser.close(); }
