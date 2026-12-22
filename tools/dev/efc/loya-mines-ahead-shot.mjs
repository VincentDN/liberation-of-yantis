// Picture of a minefield seen on a walk unarmed, marked in the next raid (99f, W110). Usage: python3 build.py; node tools/dev/efc/loya-mines-ahead-shot.mjs <out.png> [map]
import { openGame, launchEfcBrowser } from './harness.mjs';
const out = process.argv[2] || '/tmp/mines-ahead.png', map = process.argv[3] || 'claudov';
const browser = await launchEfcBrowser(['--mute-audio']), { page, errors } = await openGame({ browser, w: 1280, h: 720, settings: { map, quality: 'medium' } });
try {
  await page.evaluate(async (map) => {
    window.requestAnimationFrame = () => 0; efcCall('stash:setFreeKit', true); EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true;
    const op = { id: 's', region: 'agia-marina', op: 'depot', level: 'settlement', map, night: false, seed: 42, response: 2, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies: [], scouted: { seen: [], radio: false, ways: [], mines: [0, 1] } };
    efcCall('loya:start', { op, rebel: op.rebel }); await mapEnsure(map); startMatch({});
    for (const e of entities) if (!e.isPlayer) { e.efcOff = e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
    const F = EFC_MF.fields[0], me = PL.ent, d = F.hd + 14, [x, z] = [1, -1].map((s) => efcMfXZ(F, 2, s * d)).find(([a, b]) => navNode(a, groundHeight(a, b, F.y + 1, 0.1), b) >= 0) || efcMfXZ(F, 2, d);
    me.pos.set(x, groundHeight(x, z, F.y + 1, 0.1), z); PL.yaw = me.yaw = Math.atan2(-(F.x - x), -(F.z - z)); PL.pitch = me.pitch = -0.04;
    for (let i = 0; i < 30; i++) matchTick(1 / 30, i > 26); camera.updateMatrixWorld(); efcScdDraw(); for (const m of F.mines) m.lamp.visible = true;
    for (let i = 0; i < 2; i++) { updateShadows(); renderer.shadowMap.needsUpdate = true; for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); composer.render(); }
  }, map);
  await page.screenshot({ path: out, timeout: 300000 }); if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
