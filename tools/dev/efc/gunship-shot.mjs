// S47 gunship screenshots: the wreck seen from about 13 m, and (with 'fly') the fly-over seen from the ground.
// node tools/dev/efc/gunship-shot.mjs out.png <map> [fly]   Renders real frames: slow with software GL. Muted.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';

const out = path.resolve(process.argv[2] || 'gunship.png'), map = process.argv[3] || 'claudov', fly = process.argv[4] === 'fly';
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1280, h: 720, settings: { map, minutes: 60, quality: 'medium' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const info = await page.evaluate(([fly, ANG]) => {
    for (let i = 0; i < 15; i++) matchTick(1 / 30, false);
    for (const e of entities) if (!e.isPlayer) { e.alive = false; e.off = true; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
    const me = PL.ent, w = EFC_GUNSHIP.wreckObj.spot;
    let best = null;
    // a ground spot about 13 m off the wreck's flank with a clear line to it
    for (let k = 0; k < 32; k++) {
      const a = (w.yaw || 0) + Math.PI / 2 + (k % 2 ? 1 : -1) * Math.floor(k / 2) * 0.2, d = 13 + (k % 3);
      const x = w.x + Math.sin(a) * d, z = w.z + Math.cos(a) * d, y = groundHeight(x, z, 50);
      if (y - (RELIEF.on ? reliefAt(x, z) : 0) > 0.5) continue;
      if (lineClear(new V3(x, y + 1.6, z), new V3(w.x, (RELIEF.on ? reliefAt(w.x, w.z) : 0) + 1, w.z))) { best = [x, y, z]; break; }
    }
    if (!best) best = [w.x + 13, 0, w.z];
    const hold = () => { me.pos.set(best[0], best[1], best[2]); me.health = 100; };
    if (fly) {
      EFC_GUNSHIP.force = 'now'; EFC_GUNSHIP.pass = 12; EFC_GUNSHIP.at = 0;
      for (let i = 0; i < 30 * 12; i++) { hold(); matchTick(1 / 30, false); const h = EFC_GUNSHIP.fly; if (h && h.t > h.len * 0.43) break; }
      const h = EFC_GUNSHIP.fly, d = new V3().subVectors(h.pos, entEye(me, new V3()));
      PL.yaw = Math.atan2(-d.x, -d.z); PL.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)) - 0.12;
    } else for (let i = 0; i < 10; i++) { hold(); matchTick(1 / 30, false); }
    matchTick(1 / 30, false);
    let cam = null;
    if (!fly) {
      // a free camera (no viewmodel) about 11 m off the wreck, 3.5 m up, on the first side with a clear view
      const g = RELIEF.on ? reliefAt(w.x, w.z) : 0, c = new V3(w.x, g + 1, w.z);
      for (let k = 0; k < 16 && !cam; k++) {
        const a = (w.yaw || 0) + 1.2 + ANG + k * TAU / 16, p = new V3(w.x + Math.sin(a) * 11, 0, w.z + Math.cos(a) * 11);
        p.y = Math.max(g, RELIEF.on ? reliefAt(p.x, p.z) : 0) + 2.4;
        if (lineClear(p, new V3(c.x, g + 3.2, c.z))) cam = p;
      }
      cam = cam || new V3(w.x + 11, g + 6, w.z);
      vmScene.visible = false; camera.position.copy(cam); camera.lookAt(c); camera.updateMatrixWorld();
    }
    $('msg').className = 'msg'; HUD.msgT = 0;
    renderFrame(0); renderFrame(0);
    return { spot: best.map((v) => +v.toFixed(1)), wreck: [+w.x.toFixed(1), +w.z.toFixed(1)], fly: !!EFC_GUNSHIP.fly, cam: cam && cam.toArray().map((v) => +v.toFixed(1)) };
  }, [fly, Number(process.argv[5] || 0)]);
  await page.addStyleTag({ content: '#hud, .hud, #efcBodycam, #msg { visibility: hidden !important; }' });
  mkdirSync(path.dirname(out), { recursive: true });
  await page.screenshot({ path: out, timeout: 300000 });
  console.log('gunship shot', out, info, errors.length ? errors : '');
} finally { await browser.close(); }
