// Pictures of a prepared ambush (99-efc-loya-prepared.js, W10): the line behind its sandbags, what you see over yours, the hunters on the mines.
// Usage: python3 build.py; node tools/dev/efc/loya-prepared-shots.mjs <out prefix> [map, or patrol: the Orion patrol] [w] [h]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
const prefix = process.argv[2] || '/tmp/prepared', patrol = process.argv[3] === 'patrol', map = patrol ? 'forest' : process.argv[3] || 'elatos', w = +(process.argv[4] || 1280), h = +(process.argv[5] || 720);
mkdirSync(path.dirname(prefix), { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']);
const only = process.env.ONLY; // one picture only
const { page, errors } = await openGame({ browser, w, h, noMap: true, settings: { map, quality: 'medium', mode: 'raid' } });
const shot = async (name, fn) => { if (only && only !== name) return; const i = await page.evaluate(fn); await page.screenshot({ path: `${prefix}_${name}.png`, timeout: 300000 }); console.log(name, JSON.stringify(i ?? null)); };
try {
  await page.evaluate(async ([map, patrol]) => {
    EFC.loya.test = true; EFC_PREP.wait = 22; EFC_LOYA_RAID.test = true; LOCK.fallback = true; Math.random = efcRng(11); efcOn('damage', (d, v) => (v === PL.ent || v.efcAlly ? 0 : undefined));
    const allies = [['mila', 'Mila', 'marksman'], ['dragan', 'Dragan', 'machinegunner'], ['ivana', 'Ivana', 'insurgent']].map(([id, name, c]) => ({ id, name, class: c, level: 2 }));
    const op = { id: 's', region: 'vrisi', patrol, op: /convoy|forest/.test(map) && !patrol ? 'column' : 'ambush', map, night: false, seed: 5, prepared: true, rebel: { id: 'player', name: 'Ana', perks: {} }, allies };
    efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = map; await mapEnsure(map); startMatch({});
    window.look = (x, y, z) => { const p = PL.ent.pos; PL.yaw = PL.ent.yaw = Math.atan2(-(x - p.x), -(z - p.z)); PL.pitch = Math.atan2(y - p.y - (PL.ent.crouch ? 1.1 : 1.6), Math.hypot(x - p.x, z - p.z)); };
    window.step = (s, f) => { for (let i = 0; i < 30 * s; i++) { if (f && f()) return; matchTick(1 / 30, false); } };
    window.SNAP = (f) => { for (let i = 0; i < 6; i++) { f && f(); matchTick(1 / 30, true); } f && f(); for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(1 / 30); } };
    PL.crouchToggle = true; step(2);
  }, [map, patrol]);
  await shot('over', () => { const K = EFC_PREP.plan.K; SNAP(() => look(K.x, K.y + 0.6, K.z)); return efcCall('prepared:state'); });
  await shot('line', () => { const P = EFC_PREP.plan, q = P.spots[0], fx = -Math.sin(q.yaw), fz = -Math.cos(q.yaw), home = PL.ent.pos.clone(); // from behind and to the side
    const x = q.x - fx * 6 + fz * 5, z = q.z - fz * 6 - fx * 5; PL.crouchToggle = false; PL.ent.pos.set(x, gy0(x, z), z); step(0.7); SNAP(() => { const a = EFC_ALLY.on[0].pos; look(a.x + fx * 2, a.y + 0.6, a.z + fz * 2); }); PL.ent.pos.copy(home); PL.crouchToggle = true; return null; });
  await shot('sprung', () => { step(0.7); let hit = null; efcOn('mine:blown', (m) => { hit = hit || m.p.clone(); }); step(90, () => hit); const K = hit || EFC_PREP.plan.K; SNAP(() => look(K.x, K.y + 0.8, K.z)); return [MATCH.time, EFC_PREP.phase]; });
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
