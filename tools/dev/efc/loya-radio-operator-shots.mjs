// Pictures of the radio operator (W61, 96e): on guard, calling HQ on one knee, and found while listening (hold 1).
// Usage: python3 build.py; node tools/dev/efc/loya-radio-operator-shots.mjs <out prefix> [map] [w] [h]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
const prefix = process.argv[2] || '/tmp/radio-operator', map = process.argv[3] || 'claudov', w = +(process.argv[4] || 1280), h = +(process.argv[5] || 720);
mkdirSync(path.dirname(prefix), { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']), { page, errors } = await openGame({ browser, w, h, settings: { map, quality: 'medium' } });
const snap = async (name) => { await page.evaluate(() => { for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(1 / 30); } }); await page.screenshot({ path: `${prefix}_${name}.png`, timeout: 300000 }); };
try {
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0; LOCK.fallback = true; EFC.cfg.graceTime = 0; startMatch({}); matchTick(1 / 30, true);
    const b = window.B = entities.find((e) => e.efcRto), me = PL.ent;
    for (const e of entities) if (!e.isPlayer && e !== b) { e.off = true; e.alive = false; if (e.model) e.model.root.visible = false; }
    // open ground with room for both: he stands there, the player `d` metres in front
    let at = null; for (let i = 0; i < NAV.count && !at; i += 5) { const x = NAV.nx[i], y = NAV.ny[i], z = NAV.nz[i]; if (NAV.comp[i] !== NAV.mainComp || Math.abs(y - gy0(x, z)) > 0.1 || !lineClear(new V3(x, y + 0.6, z), new V3(x + 1, y + 0.6, z + 10)) || !lineClear(new V3(x, y + 6, z), new V3(x + 1, y + 1.6, z + 10))) continue; at = [x, y, z]; }
    window.STAND = (d) => { b.pos.set(...at); b.yaw = b.lookYaw = Math.PI + 0.5; me.pos.set(at[0] + 0.5, at[1], at[2] + d); PL.yaw = me.yaw = Math.atan2(me.pos.x - b.pos.x, me.pos.z - b.pos.z); PL.pitch = 0.02; };
    window.RUN = (n, f) => { for (let i = 0; i < n; i++) { f(); me.health = 100; matchTick(1 / 30, true); $('msg').classList.contains('k-kill') && ($('msg').className = 'msg'); } };
    EFC_ESC.off = true; EFC_DEV.aggro = false; $('msg').className = 'msg'; b.decideT = 99; RUN(12, () => { STAND(5); b.target = null; b.visible = false; b.senseT = 9; });
  });
  await snap('1-guard');
  await page.evaluate(() => { EFC_ESC.off = false; B.lastKnown.set(B.pos.x - 3, B.pos.y, B.pos.z + 9); efcRtoStart(B, efcWardenPost(B), null, true); RUN(45, () => { STAND(4.2); B.senseT = 9; B.lastKnown.set(B.pos.x - 6, B.pos.y, B.pos.z + 9); }); });
  await snap('2-calling');
  await page.evaluate(() => { EFC_RTO.job = null; efcRtoShow(); EFC_ESC.off = true; KEYS.Digit1 = true; efcListenKey(true); EFC_LISTEN.press.t = -1e9; RUN(50, () => { KEYS.Digit1 = true; STAND(16); B.senseT = 9; B.visible = false; B.target = null; B.decideT = 99; }); });
  await snap('3-listening');
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
