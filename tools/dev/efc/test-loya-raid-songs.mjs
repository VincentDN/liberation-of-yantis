// Songs after a raid (Vincent, 22 Dec 2026): sad after a death, happy after getting out, on the summary, then on the menu radio and the island.
// node tools/dev/efc/test-loya-raid-songs.mjs   (needs a built dist/)
import assert from 'node:assert/strict';
delete process.env.EFC_TEST_URL; // from the files: python's http.server has no range requests, so a song could not be sought
const { openGame, startSolo, simRun, launchEfcBrowser } = await import('./harness.mjs');

const browser = await launchEfcBrowser(['--mute-audio', '--autoplay-policy=no-user-gesture-required']);
const { page, errors } = await openGame({ browser, w: 480, h: 270, settings: { map: 'claudov', mode: 'raid' } });
const ev = (f, a) => page.evaluate(f, a);
try {
  // the lists: only songs that are there, a sad and a happy one never the same, back to the usual mix after two
  const mix = await ev(() => {
    const T = EFC_TUNES, has = efcSongHas, out = { missing: Object.values(T.MOODS).flatMap((m) => m.sung.concat(m.plain)).filter((id) => !has(id)), bad: [] };
    out.both = T.MOODS.sad.sung.concat(T.MOODS.sad.plain).filter((id) => T.MOODS.happy.sung.concat(T.MOODS.happy.plain).includes(id));
    for (const mood of ['sad', 'happy']) for (let k = 0; k < 200; k++) {
      const G = T.newMix(); let id = T.startMood(G, mood, has); if (!T.MOODS[mood].sung.includes(id)) out.bad.push(id);
      for (let i = 0; i < T.AFTER; i++) { const n = T.nextSong(G, id, has); if (!T.MOODS[mood].plain.includes(n) || n === id) out.bad.push(n); id = n; }
      if (G.left !== 0 || !T.nextSong(G, id, has)) out.bad.push('end');
    }
    return out;
  });
  assert.deepEqual(mix, { missing: [], bad: [], both: [] });
  console.log('ok the sad and the happy songs');

  await ev(() => { window.requestAnimationFrame = () => 0; GPUX.halt = true; initAudio(); });
  const song = () => ev(() => { const A = EFCM.anthem; return A && { id: EFCM.anthemId, playing: A.playing, vol: A.vol, at: A.els[A.cur].currentTime, url: A.url }; });
  const home = () => ev(() => { efcCall('raid:leave'); const s = { track: efcMenuTrack(), mood: EFCSG.mood, left: EFCSG.left, state: MATCH.state }; for (let i = 0; i < 30; i++) musicTick(0.1); s.playing = MUS.el.playing; efcLoyaCarryMusic(); s.carry = JSON.parse(sessionStorage.getItem('loya-music')); return s; });
  const KEEP = 'PL.ent.health = 100;';
  const raid = async () => { await startSolo(page); await simRun(page, 1, KEEP); assert.equal(await song(), null, 'no song in the raid'); };

  // out with the loot: the sting, then a take of the anthem; it goes on in the menu and on the island
  await raid();
  const ex = await ev(() => efcCall('raid:state').extracts.find((x) => x.open && x.openAt === 0));
  await simRun(page, 10, `${KEEP} PL.ent.pos.set(${ex.x}, gy0(${ex.x}, ${ex.z}), ${ex.z}); PL.ent.vel.set(0, 0, 0);`);
  let s = await song();
  assert.match(s.id, /^radio-yantis-[bc]$/); assert.ok(s.vol === 0, 'the sting first');
  await page.waitForFunction(() => EFCM.anthem.playing && EFCM.anthem.vol > 0.1, null, { polling: 100, timeout: 20000 });
  s = await song();
  // it ends while the summary is open: another happy one
  await ev(() => { const a = EFCM.anthem.els[EFCM.anthem.cur]; a.currentTime = a.duration - 0.4; });
  await page.waitForFunction((id) => EFCM.anthem && EFCM.anthemId !== id && EFCM.anthem.vol > 0.1, s.id, { polling: 100, timeout: 20000 });
  s = await song();
  assert.ok(await ev((id) => EFC_TUNES.MOODS.happy.plain.includes(id), s.id), s.id);
  let h = await home();
  assert.equal(h.state, 'menu'); assert.equal(h.track, s.id); assert.ok(h.playing); assert.equal(h.mood, 'happy'); assert.equal(h.left, 1);
  assert.equal(h.carry.id, s.id); assert.equal(h.carry.mood, 'happy'); assert.ok(Math.abs(h.carry.vol - await ev(() => Settings.music * Settings.volume)) < 1e-6);
  console.log('ok happy after getting out: summary, next song, menu, island');

  // killed: the lament with its singer, then sad songs
  await raid();
  await ev(() => { const b = entities.find((e) => !e.isPlayer && e.alive); applyDamage(PL.ent, 500, b, 'test', false); applyDamage(PL.ent, 500, b, 'test', false); });
  await simRun(page, 5, '');
  s = await song(); assert.equal(s.id, 'radio-lailo-a'); assert.match(s.url, /radio-lailo-a\./);
  h = await home();
  assert.equal(h.track, 'radio-lailo-a'); assert.equal(h.mood, 'sad'); assert.equal(h.left, 2);
  assert.ok(await ev(() => { efcBradioNext(); return EFC_TUNES.MOODS.sad.plain.includes(efcMenuTrack()); }), 'the menu radio goes on with a sad one');
  console.log('ok sad after a death');

  // the next raid starts with a clean list; what counts as a success
  await raid();
  assert.equal(await ev(() => EFCSG.left), 0);
  const moods = await ev(() => { const R = EFC_LOYA_RAID, keep = R.result, of = (result, r) => { R.result = r || null; return efcMusicMoodOf({ result }); };
    const o = [of('extracted'), of('extracted', { defence: 'held' }), of('extracted', { defence: 'fallen' }), of('mia'), of('dead')]; R.result = keep; return o; });
  assert.deepEqual(moods, ['happy', 'happy', 'sad', 'sad', 'sad']);
  await ev(() => efcCall('raid:leave'));

  // the island's song goes on into an operation; the main menu does not take it
  const back = await ev(() => { const put = () => sessionStorage.setItem('loya-music', JSON.stringify({ id: 'folk-river', at: 20, t: Date.now(), mood: 'sad', left: 1 }));
    efcBradioSetVisit('radio-yantis-a'); put(); efcLoyaTakeMusic(); const menu = efcMenuTrack(); EFC.loya.op = { id: 'x' }; put(); efcLoyaTakeMusic(); EFC.loya.op = null; return [menu, efcMenuTrack(), EFCSG.left]; });
  assert.deepEqual(back, ['radio-yantis-a', 'folk-river', 1]);
  console.log('ok what counts as a success, and the way back from the island');
  assert.deepEqual(errors, []);
  console.log('test-loya-raid-songs: all passed');
} finally { await browser.close(); }
