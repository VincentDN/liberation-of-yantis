// Pictures of allies with grenade launchers, charges and strike drones (98p-efc-loya-ally-blasts.js, W57).
// Usage: python3 build.py; [ONLY=name] node tools/dev/efc/loya-blasts-shots.mjs <out prefix> [w] [h]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
const prefix = process.argv[2] || '/tmp/blasts', w = +(process.argv[3] || 1280), h = +(process.argv[4] || 720), only = process.env.ONLY;
mkdirSync(path.dirname(prefix), { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w, h, noMap: true, settings: { map: 'convoy', quality: 'medium', mode: 'raid' } });
const shot = async (name, fn) => { if (only && only !== name) return; const i = await page.evaluate(fn); await page.screenshot({ path: `${prefix}_${name}.png`, timeout: 300000 }); console.log(name, JSON.stringify(i ?? null)); };
try {
  await page.evaluate(async () => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; Math.random = efcRng(11); efcOn('damage', (d, v) => (v === PL.ent || v.efcAlly ? 0 : undefined)); Settings.map = 'convoy'; await mapEnsure('convoy');
    window.begin = (c) => {
      const op = { id: 's' + c, region: 'lykos', op: 'convoy', map: 'convoy', night: false, seed: 5, rebel: { id: 'player', name: 'Ana', perks: {} }, allies: [{ id: 'mila', name: 'Mila', class: c, level: 4 }] };
      efcSumHide(); EFC_LOYA_RAID.result = null; efcCall('loya:start', { op, rebel: op.rebel }); startMatch({}); step(1); efcAmbClear(); EFC_ALLY.sprung = true; return EFC_ALLY.on[0];
    };
    window.look = (x, y, z) => { const p = PL.ent.pos; PL.yaw = PL.ent.yaw = Math.atan2(-(x - p.x), -(z - p.z)); PL.pitch = Math.atan2(y - p.y - 1.6, Math.hypot(x - p.x, z - p.z)); };
    window.put = (e, x, z) => { e.pos.set(x, gy0(x, z), z); e.vel.set(0, 0, 0); };
    window.step = (s, f) => { for (let i = 0; i < 30 * s; i++) { for (const e of entities) if (!e.off && e.alive && !allied(e, PL.ent) && e !== window.FOE) { e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; } for (const V of EFC_VEH.list) { V.tgt = null; V.seen = 0; } if (window.PIN) for (const [e, x, z] of window.PIN) put(e, x, z); if (f && f()) return; matchTick(1 / 30, false); } };
    window.SNAP = (f, n = 5) => { for (let i = 0; i < n; i++) { if (window.PIN) for (const [e, x, z] of window.PIN) put(e, x, z); f && f(); matchTick(1 / 60, true); } f && f(); for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(1 / 30); } };
  });
  await shot('launcher', () => {
    const a = begin('grenadier'); const e = window.FOE = entities.find((b) => b.squad === 'w' && !b.efcAlly); e.off = e.efcOff = false; spawnEntity(e); window.PIN = [[a, -30, 0], [PL.ent, -29.2, 2.1], [e, 0, 1]];
    step(8, () => { efcAllyHeat('x'); e.blindT = MATCH.time + 1; e.visible = false; EFC_AR.marks.set(e, MATCH.time + 1); a.visible = false; a.input.fire = false; return efcAcOf(a).lob && MATCH.time - efcAcOf(a).lob.t > 0.6; }); SNAP(() => look(-29.7, a.pos.y + 1.35, 0)); return DRONES.length;
  });
  await shot('charge', () => {
    window.FOE = null; const a = begin('demolitionist'); window.PIN = [[PL.ent, 0, 5]]; efcVehMake({ kind: 'mrap', x: 8, z: 0, dir: 1, hold: true }); put(a, 2, 3); step(30, () => efcAcOf(a).task && efcAcOf(a).task.work > 1.5);
    const p = a.pos; window.PIN = [[PL.ent, p.x - 1.6, p.z + 1.9]]; SNAP(() => look(p.x + 0.3, p.y + 0.9, p.z)); return [p.toArray(), efcVehGap(EFC_VEH.list[0], p)];
  });
  await shot('drone', () => {
    const a = begin('fpvpilot'); window.PIN = [[a, -40, 5], [PL.ent, -42.6, 6.2]]; efcVehMake({ kind: 'mrap', x: -15, z: 0, dir: 1, hold: true }); step(20, () => { efcAllyHeat('x'); return DRONES.some((d) => d.t > 0.2); }); SNAP(() => look(-39.8, a.pos.y + 1.9, 5)); return DRONES.map((d) => d.pos.toArray());
  });
  await shot('dive', () => { step(8, () => DRONES.some((d) => hyp(d.pos.x + 15, d.pos.z) < 4)); const d = DRONES[0]; window.PIN = [[PL.ent, -22.5, 3]]; SNAP(() => look(-17, gy0(-15, 0) + 2.8, 0), 2); return d && d.pos.toArray(); });
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
