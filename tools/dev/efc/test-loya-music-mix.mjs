// S48 music variety: the menu radio and the range radio share one list, 2 sung songs in 5, never two sung in a row, every instrumental
// heard before one comes back; the menu radio moves on when a song ends (default track) and loops a track chosen in Options.
// node tools/dev/efc/test-loya-music-mix.mjs   (needs a built dist/)
import assert from 'node:assert/strict';

delete process.env.EFC_TEST_URL; // always from the files: python's http.server has no range requests, so a song could not be sought
const { openGame, launchEfcBrowser } = await import('./harness.mjs');

const browser = await launchEfcBrowser(['--autoplay-policy=no-user-gesture-required']);
try {
  const { page, errors } = await openGame({ browser });
  const mix = await page.evaluate(() => {
    const seq = []; let prev = 'radio-yantis-a';
    for (let k = 0; k < 500; k++) seq.push(prev = efcSongNext(prev));
    const all = EFC_SONGS.sung.flat().concat(EFC_SONGS.plain), plain = seq.filter((id) => !efcSongIsSung(id)), n = EFC_SONGS.plain.length;
    return {
      missing: all.filter((id) => !efcMusicUrl(id)), unheard: all.filter((id) => !seq.includes(id)), sung: seq.filter(efcSongIsSung).length / seq.length,
      twoSung: seq.some((id, i) => i && efcSongIsSung(id) && efcSongIsSung(seq[i - 1])), repeat: seq.some((id, i) => i && id === seq[i - 1]),
      firstRound: new Set(plain.slice(0, n)).size === n, first: efcSongIsSung(seq[0]),
      opens: efcMenuTrack(), whole: (() => { efcMissingSet(3); const u = efcSongUrl(efcMenuTrack()); efcMissingSet(0); return u; })(),
    };
  });
  console.log(JSON.stringify(mix));
  assert.deepEqual(mix.missing, [], 'every song is in the music table'); assert.deepEqual(mix.unheard, [], 'every song gets played');
  assert.ok(Math.abs(mix.sung - 0.4) < 0.01, 'about 40 % sung: ' + mix.sung);
  assert.ok(!mix.twoSung && !mix.repeat && !mix.first && mix.firstRound);
  assert.equal(mix.opens, 'radio-yantis-a', 'the main menu opens on the anthem, take A');
  assert.match(mix.whole, /radio-yantis-a\./, 'with its singer, also after somebody fell');
  console.log('ok the mix: 40 % sung, never two sung in a row, no repeats');

  // the menu radio, with the real files: let the song run out, the next one is tuned in
  await page.mouse.click(5, 5);
  await page.waitForFunction(() => { initAudio(); return MUS.el && MUS.el.playing && MUS.el.els[MUS.el.cur].duration > 0 && MUS.el.els[MUS.el.cur].currentTime > 0; }, null, { timeout: 30000 });
  const toEnd = () => page.evaluate(() => { const a = MUS.el.els[MUS.el.cur], from = efcMenuTrack(); a.currentTime = a.duration - 2.5; return from; });
  const from = await toEnd();
  await page.waitForFunction((f) => efcMenuTrack() !== f && MUS.el && MUS.el.els[0].currentTime > 0.2, from, { timeout: 30000 });
  const next = await page.evaluate(() => ({ id: efcMenuTrack(), url: MUS.url, sung: efcSongIsSung(efcMenuTrack()) }));
  assert.ok(next.url.includes(next.id) && !next.sung, JSON.stringify(next));
  console.log(`ok the menu radio went from ${from} to ${next.id}`);

  // the page opened again: the anthem once more, not where the list was
  await page.reload(); await page.waitForFunction(() => typeof MUS !== 'undefined' && MUS.url, null, { timeout: 90000 });
  assert.match(await page.evaluate(() => MUS.url), /radio-yantis-a\./);
  console.log('ok every visit opens on the anthem');
  await page.waitForFunction(() => MATCH.state === 'menu' && document.getElementById('loading').classList.contains('hidden'), null, { timeout: 90000 });
  await page.mouse.click(5, 5);
  await page.waitForFunction(() => { initAudio(); return MUS.el && MUS.el.playing; }, null, { timeout: 30000 });

  // a track chosen in Options still loops
  await page.evaluate(() => { Settings.menuTrack = 'folk-mandolin'; efcMenuTrackChange(); });
  await page.waitForFunction(() => MUS.el && MUS.el.els[MUS.el.cur].currentTime > 0.2 && MUS.el.once === false, null, { timeout: 30000 });
  await toEnd();
  await page.waitForFunction(() => MUS.el.cur === 1 && MUS.el.els[1].currentTime > 0.5, null, { timeout: 30000 });
  assert.match(await page.evaluate(() => MUS.url), /folk-mandolin/);
  console.log('ok a chosen track loops');
  assert.deepEqual(errors.filter((e) => !/AudioContext|play\(\)/.test(e)), []);
  console.log('test-loya-music-mix: all passed');
} finally { await browser.close(); }
