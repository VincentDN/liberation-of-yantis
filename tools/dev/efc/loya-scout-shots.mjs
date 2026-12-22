// Pictures of scouting a town unarmed (99d to 99f): the operator screen, the street, a Warden who asks, recognised, the next raid's marks.
// Usage: python3 build.py; node tools/dev/efc/loya-scout-shots.mjs <out prefix> [w] [h]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
const prefix = process.argv[2] || '/tmp/scout', w = +(process.argv[3] || 1280), h = +(process.argv[4] || 720);
mkdirSync(path.dirname(prefix), { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w, h, settings: { map: 'claudov', quality: 'medium', mode: 'raid' } });
const shot = async (name, fn) => { const i = await page.evaluate(fn); await page.screenshot({ path: `${prefix}_${name}.png`, timeout: 300000 }); console.log(name, JSON.stringify(i ?? null)); };
try {
  await page.evaluate(() => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true;
    window.op = (o) => { const p = Object.assign({ id: 's', region: 'agia-marina', place: 'Marezha', op: 'ambush', map: 'claudov', seed: 5, rebel: { id: 'player', name: 'Ana', level: 1, perks: {} }, allies: [] }, o); EFC.loya.op = p; efcEmit('loya:op', p); };
    window.look = (x, y, z) => { const p = PL.ent.pos; PL.yaw = PL.ent.yaw = Math.atan2(-(x - p.x), -(z - p.z)); PL.pitch = Math.atan2(y - p.y - 1.6, Math.hypot(x - p.x, z - p.z)); };
    window.put = (x, z) => { PL.ent.pos.copy(efcDefFloor(x, z)); PL.ent.vel.set(0, 0, 0); };
    window.step = (s) => { for (let i = 0; i < 30 * s; i++) matchTick(1 / 30, false); };
    window.SNAP = (f) => { for (let i = 0; i < 6; i++) { f && f(); matchTick(1 / 30, true); } f && f(); for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(1 / 60); } };
    op({ scout: true, free: true, cover: 1, known: 0 });
  });
  await page.waitForTimeout(4000); await shot('operator', () => null);
  await page.evaluate(() => { efcCall('loya:start', { op: EFC.loya.op, rebel: EFC.loya.op.rebel }); startMatch({}); step(1); });
  await shot('street', () => { put(61, 50.6); step(1.5); SNAP(() => look(60.8, 1.35, 54.2)); });
  await shot('walkers', () => { const F = EFC_TOWN.on[7]; for (let i = 0; i < 40 && !(F.k > 0.95 && hyp(F.x - 70, F.z - 12) > 5); i++) step(0.5); put(F.x - 3.4 * Math.sin(F.yaw + 0.5), F.z - 3.4 * Math.cos(F.yaw + 0.5)); SNAP(() => look(F.x, 1.1, F.z)); return [F.x, F.z, F.k]; });
  await shot('post', () => { const p = efcCall('warden:posts')[2]; put(36, 10); step(1.6); SNAP(() => look(p.x, 1.4, p.z)); return efcCall('scout:state'); });
  await shot('asked', () => { const b = efcWardenBots().find((q) => q.alive && !q.off && q.efcPost === 4) || efcWardenBots().find((q) => q.alive && !q.off); b.pos.copy(efcDefFloor(60, 14)); b.path = b.goal = null; b.yaw = b.lookYaw = Math.PI; put(61, 21); for (let i = 0; i < 40; i++) { b.efcSus = Math.max(b.efcSus, Math.min(0.62, i / 50)); b.lookYaw = Math.PI; look(b.pos.x + 1.5, 1.5, b.pos.z); step(1 / 30); } PL.ent.sprinting = true; SNAP(() => { b.efcSus = 0.62; EFC_SCT.why = 'Walk, do not run'; EFC_SCT.whyT = MATCH.time; look(b.pos.x + 0.6, 1.5, b.pos.z); }); return efcCall('scout:state'); });
  await page.evaluate(() => { efcCall('raid:leave'); op({ scouted: { seen: [0, 1, 2, 4], radio: true, ways: ['x2'] } }); efcCall('loya:start', { op: EFC.loya.op, rebel: EFC.loya.op.rebel }); startMatch({}); step(5); });
  await shot('marked', () => { put(48, 10); step(1); SNAP(() => look(20, 3, -20)); return efcCall('scouted:state'); });
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
