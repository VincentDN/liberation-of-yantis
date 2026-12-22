// The camp when nobody is fit to play the guitar (98k): the old radio stands on the stump by the fire and plays the guitar songs softly.
// Headless, muted. python3 build.py; node tools/dev/efc/test-loya-home-radio.mjs   SHOT=file writes a picture.
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
import { homeSave } from './loya-home-save.mjs';
const save = homeSave(), browser = await launchEfcBrowser(['--mute-audio', '--autoplay-policy=no-user-gesture-required']);
for (const [id, f] of Object.entries(save.band.fighters)) if (id !== 'player') { f.wounded = true; f.healIn = 48; }
const { page, errors } = await openGame({ browser, hash: '#camp=Oros%20Camp', noMap: true, settings: { map: 'simoun' }, init: `localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(save))}); window.EFC_TEST = true;` });
try {
  await page.waitForFunction(() => MATCH.state === 'playing' && EFC_HOME.on && efcRaidLive(), null, { timeout: 300000, polling: 200 });
  await page.evaluate(() => { EFC.loya.test = true; window.requestAnimationFrame = () => 0; initAudio(); for (let i = 0; i < 30; i++) matchTick(1 / 30, false); });
  await page.waitForFunction(() => EFC_FIRE.song && !EFC_FIRE.song.el.paused && EFC_FIRE.song.el.currentTime > 0, null, { timeout: 30000, polling: 200 });
  const a = await page.evaluate(() => { const r = EFC_FOLK.group.getObjectByName('camp radio'), s = EFC_FOLK.seats[0], S = EFC_FIRE.song;
    return { guitar: EFC_FOLK.list.some((e) => e.pose === 'guitar'), at: r && [r.position.x - s.x, r.position.z - s.z], up: r && r.position.y - gy0(s.x, s.z), song: S.id, band: !!S.nodes.hp, vol: S.nodes.out.gain.value, level: efcMusicLevel(), range: EFCR.obj === null || EFCR.obj !== r }; });
  assert.equal(a.guitar, false); assert.deepEqual(a.at, [0, 0]); assert.ok(a.up > 0.4 && a.up < 0.5); assert.match(a.song, /^folk-/); assert.ok(a.band && a.range); assert.ok(a.vol > 0 && a.vol < a.level * 1.6, 'softer than the guitar');
  // a song that ends is followed by another
  await page.evaluate(() => { EFC_FIRE.song.el.dispatchEvent(new Event('ended')); for (let i = 0; i < 6 * 30; i++) matchTick(1 / 30, false); });
  assert.notEqual(await page.evaluate(() => EFC_FIRE.song.id), a.song);
  if (process.env.SHOT) {
    await page.evaluate(() => { const f = () => { const p = PL.ent.pos; p.copy(efcDefFloor(8.6, 16.0)); PL.ent.vel.set(0, 0, 0); const dx = 9.7 - p.x, dz = 19.75 - p.z; PL.yaw = PL.ent.yaw = Math.atan2(-dx, -dz); PL.pitch = Math.atan2(gy0(9.7, 19.75) + 0.6 - p.y - 1.62, Math.hypot(dx, dz)); };
      for (let i = 0; i < 40; i++) { f(); matchTick(1 / 30, i > 34); } f(); for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderFrame(1 / 30); } });
    await page.screenshot({ path: process.env.SHOT });
  }
  const left = await page.evaluate(() => { efcCall('raid:leave'); return [EFC_FIRE.song, EFC_FOLK.group]; });
  assert.deepEqual(left, [null, null]); assert.deepEqual(errors, []);
  console.log('test-loya-home-radio ok');
} finally { await browser.close(); }
