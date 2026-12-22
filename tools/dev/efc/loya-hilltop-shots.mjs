// Pictures of the hilltop defence (98q): the start below it, the view from the top, the last wave; at night too.
// Usage: python3 build.py; node tools/dev/efc/loya-hilltop-shots.mjs <out prefix> [day|night] [w] [h] [ridge|coast|country] [start|top|attack]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
const prefix = process.argv[2] || '/tmp/hill', night = process.argv[3] === 'night', w = +(process.argv[4] || 1280), h = +(process.argv[5] || 720), hill = process.argv[6] || 'ridge';
mkdirSync(path.dirname(prefix), { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w, h, noMap: true, settings: { map: 'elatos', quality: 'medium', mode: 'raid' } });
const only = process.argv[7]; // one picture
const shot = async (name, fn) => { if (only && name !== only) return; const i = await page.evaluate(fn); await page.screenshot({ path: `${prefix}_${name}.png`, timeout: 300000 }); console.log(name, JSON.stringify(i ?? null)); };
try {
  await page.evaluate(async ([night, hill]) => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; efcOn('damage', (d, v) => (v === PL.ent || v.efcAlly ? 0 : undefined));
    const allies = [['mila', 'Mila', 'marksman'], ['dragan', 'Dragan', 'machinegunner'], ['ivana', 'Ivana', 'insurgent']].map(([id, name, c]) => ({ id, name, class: c, level: 2 }));
    const op = { id: 's', region: 'lithia', op: 'ambush', level: 'hilltop', map: 'simoun', hill, defend: 'the high ground', strength: 18, night, seed: 5, rebel: { id: 'player', name: 'Ana', perks: {} }, allies };
    efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; await mapEnsure(op.map); startMatch({});
    window.look = (x, y, z) => { const p = PL.ent.pos; PL.yaw = PL.ent.yaw = Math.atan2(-(x - p.x), -(z - p.z)); PL.pitch = Math.atan2(y - p.y - 1.6, Math.hypot(x - p.x, z - p.z)); };
    window.put = (x, z) => { PL.ent.pos.copy(efcDefFloor(x, z)); PL.ent.vel.set(0, 0, 0); };
    window.step = (s) => { for (let i = 0; i < 30 * s; i++) matchTick(1 / 30, false); };
    window.SNAP = (f) => { for (let i = 0; i < 6; i++) { f && f(); matchTick(1 / 30, true); } f && f(); for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(1 / 30); } };
    step(2);
    window.S0 = EFC_DEF.at0;
  }, [night, hill]);
  await shot('start', () => { SNAP(() => look(S0.x, S0.y + 1, S0.z)); return efcAmbList(); });
  await shot('top', () => { if (MAPL.id === 'roadblock') put(S0.x + 3.6, S0.z - 3.5); else put(S0.x - 1, S0.z + 2.5); step(16); const a = efcDefLayout().start; SNAP(() => look(a.x, S0.y - 2, a.z)); return efcAmbList(); });
  await shot('attack', () => { const S = EFC_DEF; S.t0 = MATCH.time - S.waves[2].at + 0.5; S.endAt = S.t0 + S.hold; for (const w of S.waves.slice(0, 2)) w.warned = w.out = true; step(9); const b = S.waves[2].men.filter((q) => q.alive).sort((p, q) => p.pos.distanceTo(S.at0) - q.pos.distanceTo(S.at0)); put(S0.x, S0.z - (MAPL.id === 'roadblock' ? 4 : 0.7)); SNAP(() => { const t = b[0].pos; look(t.x, t.y + 1, t.z); }); return b.map((q) => q.pos.toArray().map(Math.round)); });
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
