// Night raids (96b-efc-loya-night.js): the same street views of a map at night (or by day), no HUD, no viewmodel. Muted.
// node tools/dev/efc/loya-night-shots.mjs <out-prefix> <map> [night|day] [clear|fog|rain] ; W=1600 H=900 QUALITY=high VIEWS=0,1 (default all)  -> <out-prefix>_<map>_<night|day>_<i>.png
// Views: the map's art camera, then eye height at three hidden inserts looking at the nearest guard post.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';
const prefix = path.resolve(process.argv[2]), map = process.argv[3], when = process.argv[4] || 'night', sky = process.argv[5] || 'clear';
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, noMap: true, w: +(process.env.W || 1600), h: +(process.env.H || 900), settings: { map, minutes: 60, quality: process.env.QUALITY || 'high' } });
try {
  await page.evaluate(([map, night, sky]) => { window.requestAnimationFrame = () => 0; EFC_NIGHT.on = night; EFC_NIGHT.map = map; EFC_WX.kind = sky; EFC_WX.map = map; return mapEnsure(map); }, [map, when === 'night', sky]);
  await startSolo(page);
  const views = await page.evaluate(() => {
    for (let i = 0; i < 15; i++) matchTick(1 / 30, false);
    for (const e of entities) if (!e.isPlayer) { e.alive = false; e.off = true; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
    const A = CURMAP.def.art, D = efcCall('map:data'), out = A ? [[A.cam, A.look, A.fov || 60]] : [];
    for (const i of [0, 1, 2]) {
      const p = D.inserts[i % D.inserts.length], g = D.guards.slice().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[1] || D.guards[0];
      out.push([[p.x, groundHeight(p.x, p.z, (p.y || gy0(p.x, p.z)) + 0.5) + 1.7, p.z], [g.x, (g.y || 0) + 4, g.z], 75]);
    }
    return out;
  });
  await page.addStyleTag({ content: '#hud, .hud, #efcBodycam, #msg, #ringOut, #efcListen, .efcr-bar { visibility: hidden !important; }' });
  mkdirSync(path.dirname(prefix), { recursive: true });
  const only = process.env.VIEWS ? process.env.VIEWS.split(',').map(Number) : null;
  for (let i = 0; i < views.length; i++) {
    if (only && !only.includes(i)) continue;
    await page.evaluate(([cam, look, fov]) => {
      PL.ent.health = 100; matchTick(1 / 30, false); if (PL.ent.model) PL.ent.model.root.visible = false;
      vmScene.visible = false; camera.position.set(...cam); camera.lookAt(new V3(...look)); camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      for (let i = 0; i < 2; i++) { waterUpdate(1); efcWxRainUpdate(1 + i, 0.05); updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderFrame(0); }
    }, views[i]);
    const out = `${prefix}_${map}_${when}${sky === 'clear' ? '' : '-' + sky}_${i}.png`;
    await page.screenshot({ path: out, timeout: 300000 });
    console.log('shot', out);
  }
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
