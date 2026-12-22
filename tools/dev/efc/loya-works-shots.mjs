// Pictures of allied engineers at work (98o-efc-loya-ally-works.js, W48): the wall half built, the bunker, the mines out in front, your own view.
// Usage: python3 build.py; node tools/dev/efc/loya-works-shots.mjs <out prefix> [map] [w] [h]
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
const prefix = process.argv[2] || '/tmp/works', map = process.argv[3] || 'roadblock', w = +(process.argv[4] || 1280), h = +(process.argv[5] || 720);
mkdirSync(path.dirname(prefix), { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']);
const only = process.env.ONLY; // one picture only
const { page, errors } = await openGame({ browser, w, h, noMap: true, settings: { map, quality: 'medium', mode: 'raid' } });
const shot = async (name, fn) => { if (only && only !== name) return; const i = await page.evaluate(fn); await page.screenshot({ path: `${prefix}_${name}.png`, timeout: 300000 }); console.log(name, JSON.stringify(i ?? null)); };
try {
  await page.evaluate(async (map) => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; Math.random = efcRng(11); efcOn('damage', (d, v) => (v === PL.ent || v.efcAlly ? 0 : undefined));
    const allies = [['mila', 'Mila', 'fortifier'], ['dragan', 'Dragan', 'mastersapper'], ['ivana', 'Ivana', 'engineer']].map(([id, name, c]) => ({ id, name, class: c, level: 4 }));
    const op = { id: 's', region: 'oros', op: 'checkpoint', map, night: false, seed: 5, rebel: { id: 'player', name: 'Ana', perks: {} }, allies };
    efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = map; await mapEnsure(map); startMatch({});
    window.look = (x, y, z) => { const p = PL.ent.pos; PL.yaw = PL.ent.yaw = Math.atan2(-(x - p.x), -(z - p.z)); PL.pitch = Math.atan2(y - p.y - (PL.ent.crouch ? 1.1 : 1.6), Math.hypot(x - p.x, z - p.z)); };
    window.step = (s, f) => { for (let i = 0; i < 30 * s; i++) { for (const e of entities) if (!e.off && e.alive && !allied(e, PL.ent)) { e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; } if (f && f()) return; matchTick(1 / 30, false); } };
    window.SNAP = (f) => { for (let i = 0; i < 6; i++) { f && f(); matchTick(1 / 30, true); } f && f(); for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(1 / 30); } };
    step(1);
    // onto open ground, towards a post
    const G = efcCall('map:data').guards, eye = new V3(), at = new V3(); let best = null;
    for (let i = 0; i < NAV.nx.length; i += 5) { if (NAV.comp[i] !== NAV.mainComp) continue; const x = NAV.nx[i], y = NAV.ny[i], z = NAV.nz[i]; if (Math.abs(y - gy0(x, z)) > 0.3) continue; let room = 0;
      for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU, X = x + Math.sin(a) * 7, Z = z + Math.cos(a) * 7; if (Math.abs(gy0(X, Z) - y) < 0.5 && botSpotFree(X, Z, gy0(X, Z), false) && lineClear(eye.set(x, y + 0.8, z), at.set(X, y + 0.8, Z))) room++; }
      for (const g of G) { const d = hyp(g.x - x, g.z - z); if (room < 11 || d < 25 || d > 60) continue; const see = lineClear(eye.set(x, y + 1.4, z), at.set(g.x, gy0(g.x, g.z) + 1.4, g.z)); const s = room + (see ? 3 : 0) - d / 30; if (!best || s > best.s) best = { s, x, y, z, yaw: Math.atan2(-(g.x - x), -(g.z - z)) }; } }
    window.AT = best; const fx = -Math.sin(best.yaw), fz = -Math.cos(best.yaw); window.F = [fx, fz];
    [[0, -4], [0, 0], [-5.5, 0], [5.5, 0]].forEach(([s, f], i) => { const e = [PL.ent, ...EFC_ALLY.on][i], x = best.x - fz * s + fx * f, z = best.z + fx * s + fz * f; e.pos.set(x, gy0(x, z), z); e.vel.set(0, 0, 0); e.path = e.goal = null; });
    PL.yaw = best.yaw; efcAllyOrder({ type: 'cover', yaw: best.yaw }); step(5.5);
  }, map);
  const from = (s, f) => `(() => { const x = AT.x - F[1] * ${s} + F[0] * ${f}, z = AT.z + F[0] * ${s} + F[1] * ${f}; PL.ent.pos.set(x, gy0(x, z), z); PL.ent.vel.set(0, 0, 0); })()`;
  await page.evaluate(from(3.5, -5)); await shot('digging', () => { SNAP(() => look(AT.x + F[0], AT.y + 0.7, AT.z + F[1])); return EFC_ALLY.on.map((b) => efcAcOf(b).task && efcAcOf(b).task.name); });
  await page.evaluate(() => step(75)); await page.evaluate(from(0, -5.5)); await shot('bunker', () => { SNAP(() => look(AT.x + F[0] * 2, AT.y + 0.6, AT.z + F[1] * 2)); return EFC_PREP.walls.map((w) => [w.len, w.up]); });
  await page.evaluate(from(3, -7)); await shot('line', () => { SNAP(() => look(AT.x - F[1] * -2 + F[0] * 3, AT.y + 0.4, AT.z + F[0] * -2 + F[1] * 3)); return EFC_MINE.list.length; });
  await shot('mines', () => { const m = EFC_MINE.list[1] || EFC_MINE.list[0]; if (!m) return 0; const x = m.p.x - F[0] * 3.4, z = m.p.z - F[1] * 3.4; PL.ent.pos.set(x, gy0(x, z), z); SNAP(() => look(m.p.x, m.p.y, m.p.z)); return EFC_MINE.list.map((q) => +hyp(q.p.x - AT.x, q.p.z - AT.z).toFixed(1)); });
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
