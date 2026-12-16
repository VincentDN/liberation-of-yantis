// S47 range test button (Vincent 16 Dec): the range has no wreck and no random pass; a button on the range side of the back wall calls
// a gunship fly-over when pressed (F), one at a time. Headless and muted: node tools/dev/efc/test-loya-gunship-range.mjs [shot.png]
import assert from 'node:assert/strict';
import { openGame, simRun, launchEfcBrowser } from './harness.mjs';

const shot = process.argv[2];
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, hash: '#range', noMap: true, w: 1280, h: 720, settings: { map: 'claudov', mode: 'raid', quality: shot ? 'medium' : 'low' } });
page.setDefaultTimeout(180000);
try {
  await page.waitForFunction(() => MAPL.id === 'range' && MATCH.state === 'playing' && EFC_RANGE.guns.length > 0, null, { polling: 300 });
  const s0 = await page.evaluate(() => efcCall('gunship:state'));
  assert.equal(s0.wreck, null, 'no wreck on the range'); assert.equal(s0.at, -1, 'no random pass on the range');
  // stand in front of the button and look at it: the prompt names it, F calls the pass
  const r = await page.evaluate(() => {
    const B = EFC_GUNSHIP_BTN, c = new V3(B.x, B.y, B.z + 0.05);
    for (let i = 0; i < 6; i++) {
      PL.ent.pos.set(B.x, 0, B.z + 1.6); camera.updateMatrixWorld();
      PL.yaw = Math.atan2(-(c.x - camera.position.x), -(c.z - camera.position.z));
      PL.pitch = Math.atan2(c.y - camera.position.y, Math.hypot(c.x - camera.position.x, c.z - camera.position.z));
      matchTick(1 / 30, false);
    }
    const gun = efcRangePick(); return { kind: gun && gun.kind, prompt: EFC_RANGE.prompt && EFC_RANGE.prompt.textContent };
  });
  assert.equal(r.kind, 'gunship', 'the button is under the crosshair ' + JSON.stringify(r));
  assert.match(r.prompt, /Press\s*Gunship fly-over \(test\)/);
  await page.keyboard.press('f');
  const s1 = await page.evaluate(() => efcCall('gunship:state'));
  assert.ok(s1.flying, 'F calls the fly-over');
  assert.equal(await page.evaluate(() => KS.helis.length), 0, 'not a combat helicopter');
  await page.evaluate(() => efcRangeTakeItem(EFC_RANGE.guns.find((g) => g.kind === 'gunship')));
  assert.equal(await page.evaluate(() => scene.children.filter((o) => o.name === 'gunship fly-over').length), 1, 'one at a time');
  if (shot) {
    await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
    await page.evaluate(() => {
      const h = EFC_GUNSHIP.fly; while (h.t < h.len * 0.45) matchTick(1 / 30, false);
      const d = new V3().subVectors(h.pos, entEye(PL.ent, new V3())); PL.yaw = Math.atan2(-d.x, -d.z); PL.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)) - 0.15;
      matchTick(1 / 30, false); renderFrame(0); renderFrame(0);
    });
    await page.screenshot({ path: shot, timeout: 300000 });
  }
  await simRun(page, 13);
  assert.ok(!(await page.evaluate(() => efcCall('gunship:state'))).flying, 'the pass ends');
  assert.deepEqual(errors, []);
  console.log('Gunship range button passed', r);
} finally {
  await browser.close();
}
