// Pictures of the player's mines on the convoy road: held, being buried, on the road, going off under a truck.
// Usage: python3 build.py; node tools/dev/efc/loya-mine-shots.mjs <out prefix> [w] [h]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
const prefix = process.argv[2] || '/tmp/mines', w = +(process.argv[3] || 1280), h = +(process.argv[4] || 720);
mkdirSync(path.dirname(prefix), { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w, h, settings: { map: 'convoy', quality: 'medium' } });
const shot = async (name, f) => { await page.evaluate(f); await page.screenshot({ path: `${prefix}_${name}.png`, timeout: 300000 }); };
try {
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0; efcCall('stash:setFreeKit', true); EFC.loya.test = true; EFC_LOYA_RAID.test = true;
    const op = { id: 's', region: 'vrisi', op: 'column', map: 'convoy', night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} } };
    efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({});
    for (let i = 0; i < 10; i++) matchTick(1 / 30, false);
    for (const e of entities) if (!e.isPlayer) { e.efcOff = e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
    EFC_AMB.goAt = Infinity; for (let i = 0; i < 3; i++) efcCall('inv:add', EFC.inv, { id: 'mine_at', n: 1 });
    window.T = (s, view) => { const n = Math.max(1, Math.round(s * 30)); for (let i = 0; i < n; i++) { PL.ent.health = 100; matchTick(1 / 30, i >= n - 3 || !!view); } };
    window.SNAP = () => { for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); composer.render(); } };
    const me = PL.ent; me.pos.set(-16, gy0(-16, 0.6), 0.6); PL.yaw = me.yaw = Math.PI / 2; PL.pitch = me.pitch = -0.5; T(1);
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX', bubbles: true }));
  });
  await shot('1-held', () => { T(0.55, true); SNAP(); });
  await shot('2-buried', () => { T(1.05, true); SNAP(); });
  await shot('3-on-the-road', () => { T(1, true); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyX', bubbles: true })); efcCall('mines:lay', { x: -18.2, z: 1.9 }); T(1.2, true); PL.pitch = PL.ent.pitch = -0.42; T(0.2, true); SNAP(); });
  await shot('4-under-a-truck', () => {
    const me = PL.ent; me.pos.set(-8, gy0(-8, 11), 11); PL.crouchToggle = false; PL.yaw = me.yaw = Math.atan2(-(-19 - me.pos.x), -(0 - me.pos.z)); PL.pitch = me.pitch = -0.05; T(0.6);
    const V = efcVehMake({ kind: 'truck', x: -32, z: 0, dir: 1, hold: true }); V.v = V.want = 9; for (let i = 0; i < 120 && V.alive; i++) T(1 / 30, true); for (let i = 0; i < 7; i++) { T(1 / 30, true); updateFx(1 / 30); } SNAP();
  });
  console.log('shots at', prefix); if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
