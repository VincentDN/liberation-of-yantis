// The song with a voice missing (YANTIS.md hook 14, 46b-efc-loya-missing-voice.js): a death in a raid puts the takes without the singer on
// the menu radio, the range radio and the song carried to the island, for the next 3 raids; the range and a recovery do not count.
// node tools/dev/efc/test-loya-missing-voice.mjs   (needs a built dist/)
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun, launchEfcBrowser } from './harness.mjs';

const browser = await launchEfcBrowser(['--mute-audio', '--autoplay-policy=no-user-gesture-required']);
const { page, errors } = await openGame({ browser, w: 480, h: 270, settings: { map: 'claudov', mode: 'raid' } });
try {
  // the takes are there and as long as the full ones (a song is handed over at the point it had reached)
  const len = await page.evaluate(async () => {
    // decoded, not <audio>.duration: that is only a guess from the bit rate when the server has no range requests
    const ctx = new OfflineAudioContext(1, 1, 8000);
    const secs = async (id) => (await ctx.decodeAudioData(await (await fetch(efcMusicUrl(id))).arrayBuffer())).duration;
    const out = {};
    for (const id of EFC_SONGS.sung.flat().concat(Object.values(EFC_MISSING.takes))) out[id] = await secs(id);
    return out;
  });
  for (const [id, s] of Object.entries(len)) assert.ok(Math.abs(s - 180) < 0.1, `${id}: ${s} s`);

  const state = () => page.evaluate(() => ({ left: efcMissingLeft(), menu: MUS.url, track: efcMenuTrack(), a: efcSongUrl('radio-yantis-c'), l: efcSongUrl('radio-lailo-b'), folk: efcSongUrl('folk-river') }));
  const over = (result) => page.evaluate((r) => efcEmit('raid:over', { result: r, kills: 0, time: 0, extract: '', items: [], value: 0 }), result);

  // whole before anybody falls, on a guitar piece
  await page.evaluate(() => { efcBradioVisit = 'folk-river'; efcMenuTrackChange(); });
  let s = await state();
  assert.equal(s.left, 0); assert.match(s.a, /radio-yantis-c\./); assert.match(s.l, /radio-lailo-b\./); assert.match(s.menu, /folk-river\./);

  // a real death in a raid
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; GPUX.halt = true; });
  await startSolo(page);
  await simRun(page, 1, 'PL.ent.health = 100;');
  await page.evaluate(() => { const b = entities.find((e) => !e.isPlayer && e.alive); applyDamage(PL.ent, 500, b, 'test', false); applyDamage(PL.ent, 500, b, 'test', false); });
  await simRun(page, 5, '');
  s = await state();
  assert.equal(s.left, 3, JSON.stringify(s));
  assert.equal(s.track, 'radio-yantis-a'); assert.match(s.menu, /radio-yantis-missing\./);
  assert.match(s.a, /radio-yantis-missing\./); assert.match(s.l, /radio-lailo-missing\./); assert.match(s.folk, /folk-river\./);
  assert.equal(await page.evaluate(() => EFC_MUSIC.deathAnthem), 'radio-lailo-a', 'the death screen keeps its singer');
  console.log('ok a death takes the voice out of both songs');

  // home to the island: it is handed the song, once per fall
  const carry = await page.evaluate(() => {
    const get = () => { efcLoyaCarryMusic(); const v = JSON.parse(sessionStorage.getItem('loya-music')); sessionStorage.removeItem('loya-music'); return v; };
    return [get(), get()];
  });
  assert.match(carry[0].url, /radio-yantis-missing\./); assert.equal(carry[0].at, 0); assert.equal(carry[1], null);
  console.log('ok the island is handed the song');

  // the range radio plays the same take
  const range = await page.evaluate(() => { EFCR.on = false; efcRadioTune('radio-lailo-a'); return EFCR.el.src; });
  assert.match(range, /radio-lailo-missing\./);
  console.log('ok the range radio too');

  // the end of a recovery and of a visit to the range are not raids; three raids later the voice is back
  await page.evaluate(() => efcMissingSet(3));
  await page.evaluate(() => { EFCMV.recovering = true; }); await over('extracted');
  assert.equal((await state()).left, 3, 'recovery');
  await page.evaluate(() => { EFCMV.recovering = false; EFC_RANGE.active = true; }); await over('dead'); await over('extracted');
  await page.evaluate(() => { EFC_RANGE.active = false; });
  assert.equal((await state()).left, 3, 'range');
  for (const [r, left] of [['extracted', 2], ['mia', 1]]) { await over(r); s = await state(); assert.equal(s.left, left); assert.match(s.menu, /radio-yantis-missing\./); }
  await over('extracted'); s = await state();
  assert.equal(s.left, 0); assert.match(s.menu, /radio-yantis-a\./); assert.match(s.l, /radio-lailo-b\./);
  console.log('ok three raids later the voice is back');
  assert.deepEqual(errors, []);
  console.log('test-loya-missing-voice: all passed');
} finally { await browser.close(); }
