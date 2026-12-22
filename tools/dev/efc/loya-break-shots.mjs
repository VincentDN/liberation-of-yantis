// Pictures of W6 (40h-efc-warden-break.js): two Wardens falling back past the player, and one pinned flat under fire.
// Usage: python3 build.py; node tools/dev/efc/loya-break-shots.mjs <out prefix> [map] [w] [h]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
const prefix = process.argv[2] || '/tmp/break', map = process.argv[3] || 'outpost', w = +(process.argv[4] || 1280), h = +(process.argv[5] || 720);
mkdirSync(path.dirname(prefix), { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w, h, settings: { map, quality: 'medium' } });
const scene = (kind) => page.evaluate((kind) => {
  window.requestAnimationFrame = () => 0; // (no drawing between the pictures)
  const me = PL.ent, run = (n, draw) => { for (let i = 0; i < n; i++) { me.health = 1e6; EFC_RAID.hold = 0; matchTick(1 / 30, draw); } };
  if (!window.READY) { window.READY = true; LOCK.fallback = true; startMatch({}); Math.random = efcRng(5); run(40); EFC_ESC.off = true; EFC_DEV.health = true; }
  const all = efcWardenBots().filter((b) => b.squad === 'w' && !b.efcMarksman).slice(0, 2), p = efcCall('warden:posts')[0];
  for (const b of efcWardenBots()) if (!all.includes(b)) { b.off = true; b.alive = false; b.respawnT = Infinity; b.model.root.visible = false; }
  EFC.cfg.graceTime = 0; me.efcGrace = { on: false }; EFC_BRK.next = 1e9;
  // an open lane: the longest free line from the post
  let L = null; for (const id of efcPostNodes(p)) for (let a = 0; a < TAU; a += 0.4) { const x = NAV.nx[id], y = NAV.ny[id], z = NAV.nz[id], r = rayWorld(x, y + 0.7, z, -Math.sin(a), 0, -Math.cos(a), 30, 1), d = r ? r.t : 30; if (!L || d > L.d) L = { x, y, z, a, d }; }
  const f = [-Math.sin(L.a), -Math.cos(L.a)]; me.pos.set(L.x, L.y, L.z); me.vel.set(0, 0, 0); PL.yaw = me.yaw = L.a; PL.pitch = -0.06;
  all.forEach((b, i) => {
    b.efcShw = null; b.off = false; b.efcOff = false; b.efcPost = p.i; b.efcSpot = new V3(L.x + f[0] * (6 + i * 2) + f[1] * (i ? 1.2 : -1), L.y, L.z + f[1] * (6 + i * 2) - f[0] * (i ? 1.2 : -1)); b.efcSpot.yaw = L.a; b.efcStarted = true; spawnEntity(b); initTactics(b); b.pos.y = groundHeight(b.pos.x, b.pos.z, L.y + 0.8);
  });
  if (kind === 'run') { for (const b of all) { b.lookYaw = b.yaw = L.a; b.efcFall = { t0: MATCH.time, life: b.spawnAt, to: { post: null, x: L.x + f[0] * L.d * 0.95, y: L.y, z: L.z + f[1] * L.d * 0.95, r: 1 }, foe: me, spot: null, stopAt: 1e9, stopEnd: 0, near: MATCH.time, best: Infinity, repath: 0 }; } run(16, true); }
  else { PL.yaw = me.yaw = L.a - 0.3; const b = all[0]; all[1].off = true; all[1].alive = false; all[1].model.root.visible = false; b.lookYaw = b.yaw = L.a + Math.PI; b.visible = true; b.target = me; b.tactic = 'fight'; b.decideT = 99; b.efcDodge = null; b.efcSupp = 1; run(1, true); b.efcSupp = 1; run(30, true); }
  document.querySelector('#msg, #hudMsg')?.replaceChildren();
  for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(0); }
  return all.map((b) => ({ v: +hyp(b.vel.x, b.vel.z).toFixed(1), sprint: b.sprinting, pinned: !!b.efcPinned, prone: !!b.efcProne, d: +b.pos.distanceTo(me.pos).toFixed(1) }));
}, kind);
try {
  for (const k of ['run', 'pinned']) { console.log(k, JSON.stringify(await scene(k))); await page.screenshot({ path: `${prefix}_${k}.png`, timeout: 300000 }); }
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
