// Pictures of the camp defence (98f): the camp by the fire, their attack, held; at night too.
// Usage: python3 build.py; node tools/dev/efc/loya-camp-shots.mjs <out prefix> [day|night] [w] [h]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
const prefix = process.argv[2] || '/tmp/camp', night = process.argv[3] === 'night', w = +(process.argv[4] || 1280), h = +(process.argv[5] || 720);
mkdirSync(path.dirname(prefix), { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w, h, noMap: true, settings: { map: 'elatos', quality: 'medium', mode: 'raid' } });
const shot = async (name, fn) => { const i = await page.evaluate(fn); await page.screenshot({ path: `${prefix}_${name}.png`, timeout: 300000 }); console.log(name, JSON.stringify(i ?? null)); };
try {
  await page.evaluate(async (night) => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; efcOn('damage', (d, v) => (v === PL.ent || v.efcAlly ? 0 : undefined));
    const allies = [['mila', 'Mila', 'marksman'], ['dragan', 'Dragan', 'machinegunner'], ['ivana', 'Ivana', 'insurgent']].map(([id, name, c]) => ({ id, name, class: c, level: 2 }));
    const op = { id: 's', region: 'lithia', op: 'ambush', level: 'cave', map: 'simoun', camp: 'oros-camp', defend: 'Oros Camp', strength: 14, night, prepared: true, seed: 5, rebel: { id: 'player', name: 'Ana', perks: {} }, allies };
    efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; await mapEnsure(op.map); startMatch({});
    window.look = (x, y, z) => { const p = PL.ent.pos; PL.yaw = PL.ent.yaw = Math.atan2(-(x - p.x), -(z - p.z)); PL.pitch = Math.atan2(y - p.y - 1.6, Math.hypot(x - p.x, z - p.z)); };
    window.put = (x, z) => { PL.ent.pos.copy(efcDefFloor(x, z)); PL.ent.vel.set(0, 0, 0); };
    window.step = (s) => { for (let i = 0; i < 30 * s; i++) matchTick(1 / 30, false); };
    window.SNAP = (f) => { for (let i = 0; i < 6; i++) { f && f(); matchTick(1 / 30, true); } f && f(); for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(1 / 30); } };
    step(2);
  }, night);
  await shot('ready', () => { put(-3.5, 19.5); step(3); SNAP(() => look(10, 5.6, 22.5)); return efcAmbList(); });
  await shot('attack', () => { const S = EFC_DEF; S.t0 = MATCH.time - S.waves[0].at + 0.5; S.endAt = S.t0 + S.hold; step(17); put(4, 18.5); const b = S.waves[0].men.filter((q) => q.alive).sort((p, q) => p.pos.distanceTo(S.at0) - q.pos.distanceTo(S.at0)); SNAP(() => { const t = b[0].pos; look(t.x, t.y + 1, t.z); }); return b.map((q) => q.pos.toArray().map(Math.round)); });
  if (!night) await shot('losing', () => { const S = EFC_DEF; put(-1, 20); for (const a of EFC_ALLY.on) { a.off = true; a.alive = false; a.model.root.visible = false; } S.waves[0].men.filter((q) => q.alive).slice(0, 3).forEach((q, i) => q.pos.copy(efcDefFloor(S.at0.x + i * 1.8 - 2, S.at0.z - i))); S.sq.v = 0.45; SNAP(() => look(8, 4.6, 21)); return efcAmbList(); });
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
