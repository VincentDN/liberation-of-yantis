// YANTIS.md hooks 8, 12, 13 (16 Dec 2026): the cosmetic origin line on the operator screen, "Yantis remembers." after the execution
// white, and the names of the fallen on the range beam. node tools/dev/efc/loya-belief-shots.mjs outdir   Real frames: slow.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';

const dir = path.resolve(process.argv[2] || 'belief-shots');
mkdirSync(dir, { recursive: true });
const OP = { id: 'op-1', region: 'north-coast', op: 'raid-depot', map: 'simoun', night: false, seed: 7,
  rebel: { id: 'mila', name: 'Mila', level: 3, perks: {}, cosmetics: { bandana: 1, shirt: 1, pants: 1, hat: 1 } } };
const FALLEN = [['MILA', 'simoun'], ['DRAGAN', 'claudov'], ['IVANA', 'khamsin'], ['PETAR', 'claudov'], ['ANA', 'simoun']].map(([name, map], i) => ({ name, map, at: i }));
const browser = await launchEfcBrowser(['--mute-audio']);
// 1 and 2: operator screen (Edit rebel), then the execution screen over it
{
  const { page } = await openGame({ browser, w: 1280, h: 720, noMap: true, init: 'localStorage.removeItem("loya-rebel-look")' });
  page.setDefaultTimeout(120000);
  await page.evaluate((op) => efcEmit('loya:op', op), OP);
  await page.waitForFunction(() => UI.screen === 'loyaop' && EFC_LOYA_OP.drawn);
  await page.click('#efcLoActs [data-lo="rebel"]');
  await page.hover('#efcLoActs [data-lo="next"][data-slot="shirt"].efc-lo-val');
  await page.waitForTimeout(300);
  console.log('origin:', await page.evaluate(() => $('efcLoOrigin').textContent));
  await page.screenshot({ path: path.join(dir, 'operator-origin.png') });
  await page.evaluate(() => { EFC_EXH.shot = true; efcExhFlash(); efcExhMessage(); });
  await page.waitForTimeout(6000);
  console.log('remember:', await page.evaluate(() => EFC_EXH.mem.getAttribute('aria-label')));
  await page.screenshot({ path: path.join(dir, 'exec-remember.png') });
  await page.close();
}
// 3: the range beam
{
  const { page } = await openGame({ browser, hash: '#range', noMap: true, w: 1280, h: 720, settings: { map: 'claudov', mode: 'raid', quality: 'high' },
    init: `localStorage.setItem('loya-fallen', ${JSON.stringify(JSON.stringify(FALLEN))})` });
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
  for (const [name, look] of [['beam-far', false], ['beam-read', true]]) {
    await page.evaluate((look) => {
      window.requestAnimationFrame = () => 0;
      const me = PL.ent, pos = [0, 0, 1.2];
      for (let k = 0; k < 20; k++) { me.pos.set(...pos); me.vel.set(0, 0, 0); me.health = 100; matchTick(1 / 30, false); }
      const eye = entEye(me, new THREE.Vector3()), d = new THREE.Vector3(0, 1.8, EFC_ROOMS.z1 + 0.6).sub(eye);
      PL.yaw = Math.atan2(-d.x, -d.z); PL.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
      for (let k = 0; k < 40; k++) { me.pos.set(...pos); me.health = 100; matchTick(1 / 30, false); }
      const T = EFC_WALL.texts[EFC_WALL.texts.length - 1]; T.p = look ? 1.06 : 0; efcWallTextDraw(T, true);
      renderer.info.reset(); renderFrame(0); renderer.info.reset(); renderFrame(0);
    }, look);
    await page.screenshot({ path: path.join(dir, name + '.png'), timeout: 300000 });
    console.log(name);
  }
  await page.close();
}
await browser.close();
