// Pictures of the allied militia in a raid: them beside you with a line of banter, and the order menu.
// Usage: python3 build.py; node tools/dev/efc/loya-ally-shots.mjs <out prefix> [map] [w] [h]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
const prefix = process.argv[2] || '/tmp/allies', map = process.argv[3] || 'claudov', w = +(process.argv[4] || 1280), h = +(process.argv[5] || 720);
mkdirSync(path.dirname(prefix), { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w, h, settings: { map, quality: 'medium' } });
try {
  await page.evaluate((map) => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true;
    const allies = [['mila', 'Mila', 'marksman'], ['dragan', 'Dragan', 'machinegunner'], ['ivana', 'Ivana', 'insurgent'], ['petar', 'Petar', 'insurgent']].map(([id, name, c]) => ({ id, name, class: c, level: 2 }));
    const op = { id: 's', region: 'oros', op: 'checkpoint', map, night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies };
    efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({});
    for (const e of entities) if (!e.isPlayer && !e.efcAlly) { e.off = true; e.alive = false; if (e.model) e.model.root.visible = false; }
    for (let i = 0; i < 30; i++) matchTick(1 / 30, false);
    // a few steps ahead of you, so the picture has them all
    const me = PL.ent, A = EFC_ALLY.on; let best = null;
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, w = rayWorld(me.pos.x, me.pos.y + 1.5, me.pos.z, -Math.sin(a), 0, -Math.cos(a), 25, 1), d = w ? w.t : 25; if (!best || d > best.d) best = { a, d }; }
    PL.yaw = me.yaw = best.a; PL.pitch = -0.12; const f = [-Math.sin(best.a), -Math.cos(best.a)], r = [Math.cos(best.a), -Math.sin(best.a)];
    A.forEach((b, i) => { const d = 4 + (i % 2) * 1.3, s = [-1.9, -0.6, 0.8, 2.2][i]; b.pos.set(me.pos.x + f[0] * d + r[0] * s, me.pos.y, me.pos.z + f[1] * d + r[1] * s); b.pos.y = groundHeight(b.pos.x, b.pos.z, me.pos.y + 0.8); b.yaw = b.lookYaw = best.a + [0.7, -0.7, 2.4, -2.4][i]; b.efcAlly.slot = b.pos.clone(); });
    document.querySelector('#msg, #hudMsg')?.replaceChildren(); window.SNAP = () => { for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(0); } };
    for (let i = 0; i < 6; i++) matchTick(1 / 30, true);
    efcBanterSay(A[1], EFC_BANTER_LINES.MILITIA[0][0][1], 'chat', 0, 60); efcBanterTick(); SNAP();
  }, map);
  await page.screenshot({ path: `${prefix}_beside-you.png`, timeout: 300000 });
  await page.evaluate(() => { efcOrdOpen(); EFC_ORD.down = true; efcOrdPick(1); efcBanterClear(); SNAP(); });
  await page.screenshot({ path: `${prefix}_orders.png`, timeout: 300000 });
  console.log('shots at', prefix); if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
