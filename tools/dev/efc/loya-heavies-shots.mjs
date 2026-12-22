// Pictures of the machine gunner and the grenadier (W93, 96f): from the front, from behind, and at 25 m beside an ordinary rifleman.
// Usage: python3 build.py; node tools/dev/efc/loya-heavies-shots.mjs <out prefix> [map] [w] [h]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
const prefix = process.argv[2] || '/tmp/heavies', map = process.argv[3] || 'claudov', w = +(process.argv[4] || 1280), h = +(process.argv[5] || 720);
mkdirSync(path.dirname(prefix), { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']), { page, errors } = await openGame({ browser, w, h, settings: { map, quality: 'medium' } });
const snap = async (name) => { await page.evaluate(() => { for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(1 / 30); } }); await page.screenshot({ path: `${prefix}-${name}.png` }); console.log(`${prefix}-${name}.png`); };
try {
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0; LOCK.fallback = true; EFC.cfg.graceTime = 0; EFC_HVY.two = 5; startMatch({}); matchTick(1 / 30, true);
    const men = entities.filter((e) => e.alive && efcBrkMan(e)), can = () => [men.find((e) => e.efcGunner), men.find((e) => e.efcLauncher)].every(Boolean);
    for (let i = 0; i < 9 && !can(); i++) { efcHvyClear(); efcHvyPick(); } if (!can()) throw new Error('no two: ' + men.map((e) => [e.name, e.skin, e.efcPost, e.efcShwMade, !!e.efcRto]).join(' | '));
    const G = entities.find((e) => e.efcGunner), L = entities.find((e) => e.efcLauncher), R = entities.find((e) => e.alive && efcBrkMan(e) && !e.efcHvyWas && !e.efcRto && !e.efcRunner), me = PL.ent;
    efcAbTube(L);
    for (const e of entities) if (!e.isPlayer && ![G, L, R].includes(e)) { e.off = true; e.alive = false; if (e.model) e.model.root.visible = false; }
    let at = null; for (let i = 0; i < NAV.count && !at; i += 3) { const x = NAV.nx[i], y = NAV.ny[i], z = NAV.nz[i]; if (NAV.comp[i] === NAV.mainComp && Math.abs(y - gy0(x, z)) < 0.1 && [-1.5, 0, 1.5].every((s) => lineClear(new V3(x + s, y + 0.6, z), new V3(x + s, y + 0.6, z + 26)) && lineClear(new V3(x, y + 0.6, z), new V3(x + s, y + 0.6, z)))) at = [x, y, z]; }
    window.PUT = (d, yaw) => { for (let i = 0; i < 14; i++) { [G, L, R].forEach((b, k) => { b.pos.set(at[0] + (k - 1) * 1.1, at[1], at[2]); b.vel.set(0, 0, 0); b.yaw = b.lookYaw = yaw; b.target = null; b.visible = false; b.senseT = 9; b.decideT = 99; b.path = null; b.tactic = 'fight'; b.move = 'stop'; b.moveT = 9; b.lastKnown.set(b.pos.x - Math.sin(yaw) * 20, b.pos.y, b.pos.z - Math.cos(yaw) * 20); });
      me.pos.set(at[0], at[1], at[2] + d); PL.yaw = me.yaw = 0; PL.pitch = d < 9 ? -0.05 : 0; me.health = 100; matchTick(1 / 30, true); } };
    EFC_ESC.off = true; $('msg').className = 'msg'; PUT(3.6, Math.PI + 0.35);
  });
  await snap('1-front'); await page.evaluate(() => PUT(3.6, 0.4)); await snap('2-back'); await page.evaluate(() => PUT(22, Math.PI)); await snap('3-far');
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
