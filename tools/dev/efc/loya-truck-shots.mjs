// The driving truck (97p) beside the parked army truck at the Oros crossroads, whole and burnt out, near and from 45 m.
// Usage: python3 build.py; node tools/dev/efc/loya-truck-shots.mjs <out prefix> [w] [h] ; WHAT=front,rear,far,wreck
import { openGame, launchEfcBrowser } from './harness.mjs';
const prefix = process.argv[2] || '/tmp/truck', w = +(process.argv[3] || 1280), h = +(process.argv[4] || 720);
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w, h, settings: { map: 'roadblock', quality: 'medium', mode: 'raid' } });
await page.evaluate(() => {
  EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; EFC_ESC.off = true; efcOn('damage', (d, v) => (v === PL.ent ? 0 : undefined)); EFC.services['dev:ignorePlayer'] = () => true;
  window.look = (x, y, z) => { const p = PL.ent.pos; PL.yaw = PL.ent.yaw = Math.atan2(-(x - p.x), -(z - p.z)); PL.pitch = Math.atan2(y - p.y - 1.6, Math.hypot(x - p.x, z - p.z)); };
  window.SNAP = (f) => { for (let i = 0; i < 6; i++) { f(); matchTick(1 / 30, true); } f(); for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(1 / 30); } return renderer.info.render.triangles; };
  window.requestAnimationFrame = () => 0; startMatch({}); for (let i = 0; i < 20; i++) matchTick(1 / 30, false);
  window.V = efcVehMake({ kind: 'truck', x: 25.5, z: 1.6, dir: -1, hold: true }); // (nose the same way as the parked one)
});
const at = { front: [18, -3.5], rear: [33.5, -2.5], far: [-19, 1], wreck: [18, -3.5] };
for (const k of (process.env.WHAT || 'front,rear,far,wreck').split(',')) {
  const n = await page.evaluate(([k, x, z]) => { if (k === 'wreck') { efcVehKill(V, PL.ent); V.burnT = 0; V.cookAt = 0; for (let i = 0; i < 240; i++) matchTick(1 / 30, false); } return SNAP(() => { PL.ent.pos.set(x, gy0(x, z), z); PL.ent.vel.set(0, 0, 0); look(25.5, 1.4, 4); }); }, [k, ...at[k]]);
  await page.screenshot({ path: `${prefix}_${k}.png`, timeout: 200000 }); console.log(k, n);
}
console.log('triangles', await page.evaluate(() => Object.entries(efcVehGeo('truck')).map(([k, g]) => k + ' ' + g.attributes.position.count / 3).join(', ')));
await browser.close(); if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
