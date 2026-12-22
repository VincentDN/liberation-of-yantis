// Pictures of a moved camp under attack (98r): from the edge of the yard to the fire, and from the fire to a way in.
// Usage: python3 build.py; node tools/dev/efc/loya-camp-sites-shots.mjs <out prefix> <settlement> [day|night] [w] [h]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
const [prefix = '/tmp/site', at = 'myrtia', time = 'day', w = 1280, h = 720] = process.argv.slice(2);
mkdirSync(path.dirname(prefix), { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: +w, h: +h, noMap: true, settings: { map: 'elatos', quality: 'medium', mode: 'raid' } });
try {
  await page.evaluate(async ([at, night]) => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; efcOn('damage', (d, v) => (v === PL.ent || v.efcAlly ? 0 : undefined));
    const allies = [['mila', 'Mila', 'marksman'], ['dragan', 'Dragan', 'machinegunner'], ['ivana', 'Ivana', 'insurgent']].map(([id, name, c]) => ({ id, name, class: c, level: 2 }));
    const op = { id: 's', region: at, op: 'ambush', level: 'hilltop', map: 'claudov', camp: at, defend: `the camp at ${EFC_YARD.places[at][0]}`, strength: 14, night, prepared: true, seed: 5, rebel: { id: 'player', name: 'Ana', perks: {} }, allies };
    efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; await mapEnsure(op.map); startMatch({});
    window.look = (x, y, z) => { const p = PL.ent.pos; PL.yaw = PL.ent.yaw = Math.atan2(-(x - p.x), -(z - p.z)); PL.pitch = Math.atan2(y - p.y - 1.6, Math.hypot(x - p.x, z - p.z)); };
    window.SNAP = (f) => { for (let i = 0; i < 6; i++) { f(); matchTick(1 / 30, true); } f(); for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(1 / 30); } };
    for (let i = 0; i < 150; i++) matchTick(1 / 30, false);
  }, [at, time === 'night']);
  const shot = async (name, fn) => { await page.evaluate(fn); await page.screenshot({ path: `${prefix}_${at}_${name}.png`, timeout: 300000 }); console.log(name); };
  await shot('yard', () => { const S = EFC_DEF, F = EFC_FOLK.fire, K = EFC_YARD.rack, d = Math.hypot(F.x - K.x, F.z - K.z) || 1; PL.ent.pos.copy(efcDefFloor(F.x + ((F.x - K.x) / d) * 3.6 + 2, F.z + ((F.z - K.z) / d) * 3.6)); PL.ent.vel.set(0, 0, 0); SNAP(() => look(F.x, S.at0.y + 0.9, F.z)); });
  await shot('way', () => { const S = EFC_DEF, w = S.sides[S.waves[0].sides[0]]; PL.ent.pos.copy(S.at0); PL.ent.vel.set(0, 0, 0); SNAP(() => look(w.x, gy0(w.x, w.z) + 1, w.z)); });
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
