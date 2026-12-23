// The townspeople of 93l side by side: standing, then walking, from the front and from behind.
// Usage: python3 build.py; node tools/dev/efc/loya-people-shots.mjs <out prefix>
import { openGame, launchEfcBrowser } from './harness.mjs';
const prefix = process.argv[2] || '/tmp/people', browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1600, h: 800, settings: { map: 'claudov', quality: 'medium', mode: 'raid' } });
try {
  await page.waitForFunction(() => EFC_LOYA_PART.ready && EFC_LOYA_WARD.ready && EFC_TWOMEN.ready && EFC_TMEN.ready, null, { timeout: 60000 });
  await page.evaluate(() => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true;
    const p = { id: 's', region: 'agia-marina', place: 'Marezha', op: 'ambush', map: 'claudov', seed: 5, rebel: { id: 'player', name: 'Ana', level: 1, perks: {} }, allies: [], scout: true, free: true, cover: 1, known: 0 }; EFC.loya.op = p; efcEmit('loya:op', p);
    efcCall('loya:start', { op: p, rebel: p.rebel }); startMatch({}); for (let i = 0; i < 30; i++) matchTick(1 / 30, false);
    for (const b of efcWardenBots()) { b.off = true; b.alive = false; b.model.root.visible = false; } $('hud').style.display = 'none';
    efcTownMove = () => {}; EFC_TOWN.looks = [0, 2, 5, 1, 4, 7, 6, 8].map((i) => EFC_TOWN.looks[i]); efcTownClear(); for (let i = 0; i < 8; i++) EFC_TOWN.on.push(efcTownFigure(i));
    window.shoot = (walk, turn, close) => {
      const q = efcDefFloor(60, 14); PL.ent.pos.copy(efcDefFloor(60, close ? 16.7 : 18.6)); PL.ent.vel.set(0, 0, 0); PL.yaw = PL.ent.yaw = 0; PL.pitch = close ? 0 : -0.1;
      EFC_TOWN.on.forEach((F, i) => { F.x = q.x + (i - 3.5) * (close ? 0.56 : 0.95); F.z = q.z; F.y = groundHeight(F.x, F.z, q.y + 1); F.yaw = Math.PI + turn; F.k = walk; F.ph = 0.1 + i * 0.13; F.pose = i % 2 ? 'wait' : 'talk'; });
      for (let i = 0; i < 4; i++) matchTick(1 / 30, true); for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); renderFrame(1 / 60); }
    };
  });
  for (const [n, ...a] of [['stand', 0, 0.35, 0], ['walk', 1, 1.2, 0], ['back', 0, 2.8, 0], ['faces', 0, 0.3, 1], ['side', 0, 1.3, 1]]) { await page.evaluate((v) => shoot(...v), a); await page.screenshot({ path: `${prefix}_${n}.png`, timeout: 120000 }); console.log(n); }
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} finally { await browser.close(); }
