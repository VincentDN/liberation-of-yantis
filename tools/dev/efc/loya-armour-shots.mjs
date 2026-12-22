// Pictures of armour in the towns (97l): the vehicle in its street seen from beside a wall, its gun on you, the crate, burning.
// Usage: python3 build.py; MAPS=sable node tools/dev/efc/loya-armour-shots.mjs <out prefix> [w] [h]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
const prefix = process.argv[2] || '/tmp/armour', w = +(process.argv[3] || 1280), h = +(process.argv[4] || 720);
const VIEW = { lotissement: { kind: 'apc', from: [-4.5, 1.8], look: 1.4 }, sable: { kind: 'halftrack', from: [-3.4, 5.5], look: 1.4 }, roadblock: { kind: 'halftrack', from: [-9, -4.5], look: 1.4 },
  claudov: { kind: 'apc', from: [21, 9.5], look: 1.4 }, embruns: { kind: 'halftrack', from: [14, 16], look: 1.4 }, floreal: { kind: 'apc', from: [-8.5, -38], look: 1.4 }, givre: { kind: 'halftrack', from: [-2.6, -24], look: 1.4 } }; // where you stand, x and z
mkdirSync(path.dirname(prefix), { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w, h, noMap: true, settings: { map: 'sable', quality: 'medium', mode: 'raid' } });
try {
  await page.waitForFunction(() => EFC_HT.state === 'ready');
  await page.evaluate(() => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; EFC_DEV.on = true; EFC_ESC.off = true; efcOn('damage', (d, v) => (v === PL.ent ? 0 : undefined));
    window.look = (x, y, z) => { const p = PL.ent.pos; PL.yaw = PL.ent.yaw = Math.atan2(-(x - p.x), -(z - p.z)); PL.pitch = Math.atan2(y - p.y - 1.6, Math.hypot(x - p.x, z - p.z)); };
    window.put = (x, z) => { PL.ent.pos.copy(efcDefFloor(x, z)); PL.ent.vel.set(0, 0, 0); };
    window.SNAP = (f) => { for (let i = 0; i < 6; i++) { f(); matchTick(1 / 30, true); } f(); for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(1 / 30); } };
  });
  const only = (process.env.ONLY || 'street,crate,burning').split(',');
  for (const map of (process.env.MAPS || 'lotissement,sable,roadblock,claudov,embruns,floreal,givre').split(',')) {
    const shot = async (name, fn) => { if (!only.includes(name)) return; const i = await page.evaluate(fn, VIEW[map]); await page.screenshot({ path: `${prefix}_${map}_${name}.png`, timeout: 300000 }); console.log(map, name, JSON.stringify(i ?? null)); };
    await page.evaluate(async ([map, kind]) => { if (MATCH.state !== 'menu') toMenu(); Settings.map = map; Settings.efcArmour = 'stand'; EFC_ARM.kind = kind; await mapEnsure(map); startMatch({}); for (let i = 0; i < 30; i++) matchTick(1 / 30, false); }, [map, VIEW[map].kind]);
    await shot('street', (q) => { const V = EFC_ARM.V; put(q.from[0], q.from[1]); for (let i = 0; i < 75; i++) { put(q.from[0], q.from[1]); matchTick(1 / 30, false); } SNAP(() => { put(q.from[0], q.from[1]); look(V.x, q.look, V.z); }); return [V.kind, V.x, V.z, V.shots, PL.ent.pos.toArray()]; });
    await shot('crate', () => { const C = EFC_ARM.crate; const y = Math.atan2(PL.ent.pos.x - C.x, PL.ent.pos.z - C.z); put(C.x + Math.sin(y) * 3, C.z + Math.cos(y) * 3); SNAP(() => look(C.x, C.y + 0.3, C.z)); return [C.x, C.z, PL.ent.pos.toArray()]; });
    await shot('burning', (q) => { const V = EFC_ARM.V; put(q.from[0], q.from[1]); efcMolotovBurst(new V3(V.x, V.y + V.K.h + 0.1, V.z), PL.ent, PL.ent.spawnAt); for (let i = 0; i < 45; i++) matchTick(1 / 30, false); SNAP(() => { put(q.from[0], q.from[1]); look(V.x, q.look, V.z); }); return V.hp; });
  }
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
