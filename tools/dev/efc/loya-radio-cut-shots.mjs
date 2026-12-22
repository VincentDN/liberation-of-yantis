// Pictures of the enemy radio set (W7, 96d): standing with the F prompt, destroyed, and found while listening (hold 1).
// Usage: python3 build.py; node tools/dev/efc/loya-radio-cut-shots.mjs <out prefix> [map] [w] [h]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
const prefix = process.argv[2] || '/tmp/radio-cut', map = process.argv[3] || 'outpost', w = +(process.argv[4] || 1280), h = +(process.argv[5] || 720);
mkdirSync(path.dirname(prefix), { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']), { page, errors } = await openGame({ browser, w, h, settings: { map, quality: 'medium' } });
const snap = async (name) => { await page.evaluate(() => { for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(1 / 30); } }); await page.screenshot({ path: `${prefix}_${name}.png`, timeout: 300000 }); };
try {
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0; LOCK.fallback = true; startMatch({});
    for (const e of entities) if (!e.isPlayer) { e.off = true; e.alive = false; if (e.model) e.model.root.visible = false; }
    window.STAND = (d, side) => { const S = EFC_CUT.set, me = PL.ent, a = S.yaw + side; me.pos.set(S.x + Math.sin(a) * d, S.y, S.z + Math.cos(a) * d); PL.yaw = me.yaw = Math.atan2(me.pos.x - S.x, me.pos.z - S.z); PL.pitch = -0.2; for (let i = 0; i < 20; i++) matchTick(1 / 60, true); $('msg').className = 'msg'; };
    STAND(1.9, 0.35);
  });
  await snap('1-standing');
  await page.evaluate(() => { efcCutHurt(500, PL.ent); for (let i = 0; i < 12; i++) matchTick(1 / 60, true); });
  await snap('2-dead');
  await page.evaluate(() => { efcCutBegin(); const I = efcCall('map:data').inserts.slice().sort((a, b) => hyp(a.x - EFC_CUT.set.x, a.z - EFC_CUT.set.z) - hyp(b.x - EFC_CUT.set.x, b.z - EFC_CUT.set.z))[0], S = EFC_CUT.set, me = PL.ent;
    const x = lerp(I.x, S.x, 0.45), z = lerp(I.z, S.z, 0.45), n = navNode(x, gy0(x, z), z); me.pos.set(NAV.nx[n], NAV.ny[n], NAV.nz[n]); PL.yaw = me.yaw = Math.atan2(me.pos.x - S.x, me.pos.z - S.z); PL.pitch = 0;
    KEYS.Digit1 = true; efcListenKey(true); EFC_LISTEN.press.t = -1e9; $('msg').className = 'msg'; for (let i = 0; i < 60; i++) { KEYS.Digit1 = true; matchTick(1 / 30, true); } });
  console.log(await page.evaluate(() => [EFC_LISTEN.on, EFC_LISTEN.block, MATCH.state, PL.ent.alive, EFC_CUT.mark && EFC_CUT.mark.textContent]));
  await snap('3-listening');
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
