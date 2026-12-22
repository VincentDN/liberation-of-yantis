// Pictures of the town defence (98d): getting ready in the square, the attack coming, the MRAP on the road, the square being taken, held.
// Usage: python3 build.py; node tools/dev/efc/loya-defence-shots.mjs <out prefix> [w] [h]
// DUG=1: the defence was prepared (99i), with a picture of a wall and of a row of mines as <prefix>_<map>_wall.png and _mines.png
// MAPS=claudov,embruns ...: only the start and the first attack, on each of those maps (W46), as <prefix>_<map>.png <prefix>_<map>_attack.png and, where one comes, _vehicle.png
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
const prefix = process.argv[2] || '/tmp/defence', w = +(process.argv[3] || 1280), h = +(process.argv[4] || 720);
mkdirSync(path.dirname(prefix), { recursive: true });
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w, h, noMap: true, settings: { map: 'roadblock', quality: 'medium', mode: 'raid' } });
const shot = async (name, fn, arg) => { const i = await page.evaluate(fn, arg); await page.screenshot({ path: `${prefix}_${name}.png`, timeout: 300000 }); console.log(name, JSON.stringify(i ?? null)); };
try {
  await page.evaluate((d) => { window.DUG = d; }, !!process.env.DUG);
  await page.evaluate(async () => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; efcOn('damage', (d, v) => (v === PL.ent || v.efcAlly ? 0 : undefined));
    window.begin = async (map, region) => { if (MATCH.state !== 'menu') toMenu(); const allies = [['mila', 'Mila', 'marksman'], ['dragan', 'Dragan', 'machinegunner'], ['ivana', 'Ivana', 'insurgent']].map(([id, name, c]) => ({ id, name, class: c, level: 2 }));
    const op = { id: 's', region, op: 'ambush', level: 'hilltop', map, defend: 'Marezha', strength: 14, night: false, seed: 5, prepared: !!window.DUG, rebel: { id: 'player', name: 'Ana', perks: {} }, allies, volunteers: ['Borko', 'Zhana', 'Stefan'].map((name, k) => ({ id: 'from-t-' + k, name, from: 'Marezha', class: 'volunteer', level: 1 })) }; // W79
    efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; await mapEnsure(op.map); startMatch({}); };
    window.look = (x, y, z) => { const p = PL.ent.pos; PL.yaw = PL.ent.yaw = Math.atan2(-(x - p.x), -(z - p.z)); PL.pitch = Math.atan2(y - p.y - 1.6, Math.hypot(x - p.x, z - p.z)); };
    window.put = (x, z) => { PL.ent.pos.copy(efcDefFloor(x, z)); PL.ent.vel.set(0, 0, 0); };
    window.step = (s) => { for (let i = 0; i < 30 * s; i++) matchTick(1 / 30, false); };
    window.SNAP = (f) => { for (let i = 0; i < 6; i++) { f && f(); matchTick(1 / 30, true); } f && f(); for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(1 / 30); } };
    window.jump = (i, d) => { const S = EFC_DEF; S.t0 = MATCH.time - S.waves[i].at - d; S.endAt = S.t0 + S.hold; };
  });
  if (process.env.MAPS) {
    for (const map of process.env.MAPS.split(',')) {
      await page.evaluate(async (m) => { await begin(m, m === 'outpost' ? 'fort-orion' : 'kastro'); step(2); }, map);
      await shot(map, () => { const S = EFC_DEF, a = S.layout.square.yaw; put(S.at0.x + Math.sin(a) * 7, S.at0.z + Math.cos(a) * 7); step(3); SNAP(() => look(S.at0.x, S.at0.y + 2, S.at0.z)); return [PL.ent.pos.toArray().map(Math.round), efcAmbList()]; });
      if (process.env.DUG) {
        await shot(map + '_wall', () => { const S = EFC_DEF, W = EFC_PREP.walls[0], fx = -Math.sin(W.yaw), fz = -Math.cos(W.yaw); put(W.x - fx * 3.6 - fz * 1.2, W.z - fz * 3.6 + fx * 1.2); SNAP(() => look(W.x + fx * 2, W.y0 + 0.7, W.z + fz * 2)); return EFC_PREP.walls.length; });
        await shot(map + '_mines', () => { const S = EFC_DEF, r = EFC_DUG.done.rows[0], m = r[Math.floor(r.length / 2)], l = hyp(S.at0.x - m.x, S.at0.z - m.z); put(m.x + (S.at0.x - m.x) / l * 4, m.z + (S.at0.z - m.z) / l * 4); SNAP(() => look(m.x, m.y, m.z)); return r.map((q) => q.toArray().map(Math.round)); });
      }
      await shot(map + '_attack', () => { const S = EFC_DEF; jump(0, -0.5); step(11); put(S.at0.x, S.at0.z); const b = S.waves[0].men.filter((q) => q.alive); SNAP(() => { const t = b[0].pos; look(t.x, t.y + 1, t.z); }); return b.map((q) => q.pos.toArray().map(Math.round)); });
      if (await page.evaluate(() => !!EFC_DEF.car)) await shot(map + '_vehicle', () => { // from the place in the square that sees it best
        const S = EFC_DEF, V = S.car; for (const w of S.waves.slice(0, 2)) { for (const q of w.men) if (q.alive) applyDamage(q, 999, EFC_ALLY.on[0], WEAPONS.ak74m); w.men = []; w.out = w.warned = true; }
        jump(2, -9); step(12); let best = null; for (let k = 0; k < 40; k++) { const a = k * 2.4, q = Math.sqrt(k / 40) * S.post.r, p = efcDefFloor(S.at0.x + Math.sin(a) * q, S.at0.z + Math.cos(a) * q), e = new V3(p.x, p.y + 1.6, p.z);
          const n = [0.6, 1.4, 2.4].filter((y) => efcVehThrough(V, () => lineClear(e, new V3(V.x, V.y + y, V.z)))).length + (k % 7) * 0.01; if (!best || n > best.n) best = { n, p }; }
        put(best.p.x, best.p.z); SNAP(() => look(V.x, V.y + 1.2, V.z)); return [V.kind, V.x, V.z, best.n]; });
    }
  } else {
  await page.evaluate(async () => { await begin('roadblock', 'agia-marina'); step(2); });
  await shot('ready', () => { put(-13, 14); step(3); SNAP(() => look(-3, 1.6, 6)); return efcAmbList(); });
  await shot('attack', () => { jump(0, -0.5); step(9); const b = EFC_DEF.waves[0].men.filter((q) => q.alive); put(-4, 11); SNAP(() => { const t = b[0].pos; look(t.x, t.y + 1, t.z); }); return b.map((q) => q.pos.toArray().map(Math.round)); });
  await shot('mrap', () => { for (const q of EFC_DEF.waves[0].men) if (q.alive) applyDamage(q, 999, EFC_ALLY.on[0], WEAPONS.ak74m); EFC_DEF.waves[1].out = EFC_DEF.waves[1].warned = true; EFC_DEF.waves[1].men = []; jump(2, -9); step(11); const V = EFC_DEF.car; put(6, 5); SNAP(() => look(V.x, 1.6, V.z)); return [V.x, V.kind]; });
  await shot('losing', () => { const S = EFC_DEF; put(-13, 14); for (const a of EFC_ALLY.on) { a.off = true; a.alive = false; a.model.root.visible = false; } S.waves[2].men.filter((q) => q.alive).slice(0, 3).forEach((q, i) => q.pos.copy(efcDefFloor(S.at0.x + i * 1.6 - 1.5, S.at0.z - i))); S.sq.v = 0.45; SNAP(() => look(-3, 1.6, 6)); return efcAmbList(); });
  await shot('held', () => { const S = EFC_DEF; efcVehKill(S.car, PL.ent); for (const b of S.waves[2].men) if (b.alive) applyDamage(b, 999, PL.ent, WEAPONS.ak74m); S.sq.v = 1; step(2); put(-13, 14); SNAP(() => look(-3, 1.6, 6)); return [S.phase, efcAmbList()]; });
  await shot('summary', () => { efcRaidExtract({ name: 'The square' }); step(3); return $('efcSumTitle').textContent; });
  }
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
