// Pictures of the Occupier's minefields (97n): from afar, at the tape, crouched before a mine, lifting it. Usage: python3 build.py;
// node tools/dev/efc/loya-minefield-shots.mjs <out prefix> [map] [night]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
const prefix = process.argv[2] || '/tmp/minefields', map = process.argv[3] || 'roadblock', night = process.argv[4] === 'night';
mkdirSync(path.dirname(prefix), { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']), { page, errors } = await openGame({ browser, w: 1280, h: 720, settings: { map, quality: 'medium' } });
const shot = async (name, f, a) => { await page.evaluate(f, a); await page.screenshot({ path: `${prefix}_${name}.png`, timeout: 300000 }); };
try {
  await page.evaluate(async ({ map, night }) => {
    window.requestAnimationFrame = () => 0; efcCall('stash:setFreeKit', true); EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true;
    const op = { id: 's', region: 'x', op: 'checkpoint', map, night, seed: 42, response: 3, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies: [] };
    efcCall('loya:start', { op, rebel: op.rebel }); await mapEnsure(map); startMatch({});
    for (const e of entities) if (!e.isPlayer) { e.efcOff = e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
    window.T = (s) => { const n = Math.max(1, Math.round(s * 30)); for (let i = 0; i < n; i++) { PL.ent.health = 100; matchTick(1 / 30, i >= n - 3); } };
    window.SNAP = () => { for (let i = 0; i < 2; i++) { updateShadows(); renderer.shadowMap.needsUpdate = true; for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); composer.render(); } };
    const F = window.F = EFC_MF.fields[0]; window.AT = (d, u, pitch, t) => { const me = PL.ent, [x, z] = efcMfXZ(F, u, -d); me.pos.set(x, groundHeight(x, z, F.y + 1, 0.1), z); PL.yaw = me.yaw = Math.atan2(-(t.x - x), -(t.z - z)); PL.pitch = me.pitch = pitch; T(0.6); for (const m of F.mines) m.lamp.visible = true; SNAP(); };
  }, { map, night });
  await shot('1-far', () => AT(15, 3, -0.06, F));
  await shot('2-tape', () => AT(6, 1, -0.22, F));
  await shot('3-mine', () => { PL.crouchToggle = true; T(0.7); const m = F.mines[0].p, [x, z] = [m.x - F.x, m.z - F.z]; AT((F.rows - 1) * 1.1 + 1.5, x * F.c - z * F.s + 0.2, -0.62, m); });
  await shot('4-lift', () => { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX', bubbles: true })); T(1.9); SNAP(); });
  console.log('shots at', prefix, await page.evaluate(() => JSON.stringify([F.mines.length, efcCall('mines:state')]))); if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
