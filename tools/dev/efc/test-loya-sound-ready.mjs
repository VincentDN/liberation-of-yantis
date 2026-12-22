// LoYa loading plan, step 1 (89e-efc-loya-soundwarm.js): the raid's sound packs are loaded on the loading screen, not when the raid starts.
// Checked: every pack is ready when startMatch is called and the raid itself fetches none; a second raid fetches nothing, on the same
// build or after a new one; without an audio context, or without any pack in the build, the map still loads; the range asks for no raid
// pack; a pack that never arrives holds the loading screen no longer than the cap, and the raid starts with the other packs ready.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { openGame, startSolo, simRun, launchEfcBrowser } from './harness.mjs';

const RAID = ['realism_space', 'realism_fire', 'realism_body', 'pain', 'inventory_foley', 'barks_shield', 'barks'];
const open = async () => {
  const g = await openGame({ noMap: true, browser: await launchEfcBrowser(['--mute-audio']), w: 320, h: 180, settings: { quality: 'low', map: 'simoun' } });
  g.asked = []; g.page.on('request', (r) => { const m = /\/sfx\/([a-z_]+)\d*\.[0-9a-f]+\.js/.exec(r.url()); if (m && !/^amb_|_more$/.test(m[1])) g.asked.push(m[1]); }); // amb_: freed and loaded again with its map; _more: later on purpose, below
  return g;
};
const states = (page) => page.evaluate((ks) => Object.fromEntries(ks.map((k) => [k, (SFX.state.get(k) || { s: 'none' }).s])), RAID);
const all = (s) => Object.fromEntries(RAID.map((k) => [k, s]));
const clean = (errors) => assert.deepEqual(errors.filter((e) => !/favicon|AudioContext/.test(e)), []);

{ // 1. a normal load, then two more raids
  const { browser, page, errors, asked } = await open();
  try {
    const built = await page.evaluate((ks) => ks.filter((k) => SFX_PACKS[k]), RAID);
    assert.deepEqual(built, RAID, 'the build has every raid pack');
    await page.evaluate(() => { EFC_SOUNDWARM.cap = 90000; initAudio(); }); // a loaded CI machine is slow: here the order is checked, the cap is below
    await page.evaluate(() => mapEnsure('simoun'));
    assert.deepEqual(await states(page), all('ready'), 'every raid pack is ready when the loading screen ends');
    const voice = await page.evaluate(() => sfxReady('voix_' + (LANG === 'fr' ? 'fr' : 'en')));
    assert.ok(voice, 'the engine chain is finished too, its last pack included');
    const cold = await page.evaluate(() => [...SFX.bank].filter(([id, a]) => id.startsWith('bark_') && a.some((e) => e.b)).length);
    assert.equal(cold, 0, 'no enemy voice is decoded before its speaker is in the raid');
    const last = await page.evaluate(() => EFC_SOUNDWARM.last); assert.equal(last.late, false);
    const n = asked.length; assert.equal(new Set(asked).size, n, 'each pack is fetched once: ' + asked);
    await startSolo(page); await simRun(page, 2);
    await page.evaluate(() => { toMenu(); return mapEnsure('simoun'); });
    await startSolo(page); await simRun(page, 2);
    await page.evaluate(() => { toMenu(); mapRelease(); return mapEnsure('simoun'); });
    await startSolo(page); await simRun(page, 2);
    assert.deepEqual(asked.slice(n), [], 'no raid fetches a pack again');
    // W96: the takes kept for later come while the raid is played, and then every take of the sources is there
    const count = () => page.evaluate(() => Object.fromEntries(['bark_', 'radio_', 'pain_'].map((p) => [p, [...SFX.bank].filter(([id]) => id.startsWith(p) && !id.startsWith('bark_h_')).reduce((t, [, a]) => t + a.length, 0)])));
    const some = await count(), later = await page.evaluate(async () => { const L = EFC_SOUNDWARM.later; Object.assign(L, { from: 0, gap: 0, job: null }); await efcSoundLater(); return Object.keys(SFX_PACKS).filter((k) => /_more\d+$/.test(k)).map(sfxReady); }), every = await count();
    const takes = (dir, re, not) => fs.readdirSync(`assets/sfx/${dir}`).filter((f) => f.endsWith('.mp3') && re.test(f) && !not.test(f)).length;
    assert.ok(later.length > 1 && later.every(Boolean), 'every later pack arrived'); assert.ok(some.bark_ < every.bark_ && some.bark_ > 0);
    assert.deepEqual(every, { bark_: takes('barks', /^bark_/, /^bark_s_/), radio_: takes('barks', /^radio_/, /^$/), pain_: takes('pain', /^pain_/, /^pain_s_/) }, 'no take is lost');
    // a build without packs: nothing to load, nothing to wait for
    const none = await page.evaluate(async () => { for (const k of Object.keys(SFX_PACKS)) delete SFX_PACKS[k]; EFC_SOUNDWARM.job = null; await efcSoundWarmWait(); return EFC_SOUNDWARM.last; });
    assert.equal(none.late, false); assert.ok(none.ms < 2000, 'no pack, no wait: ' + none.ms + ' ms');
    clean(errors);
    console.log('normal load: waited', last.ms, 'ms after the map');
  } finally { await browser.close(); }
}
{ // 2. no sound yet, the range, then a pack that never arrives
  const { browser, page, errors, asked } = await open();
  try {
    await page.evaluate(() => mapEnsure('simoun'));
    assert.deepEqual([await states(page), asked, await page.evaluate(() => EFC_SOUNDWARM.last.audio)], [all('none'), [], false], 'no audio context: nothing asked, no failure');
    // the page lists the range as a map only when opened with #range (66-efc-range.js)
    const id = await page.evaluate(async () => { MAPS.push({ id: 'range', name: 'Range', ok: true, desc: '' }); initAudio(); await mapEnsure('range'); return MAPL.id; });
    assert.equal(id, 'range');
    assert.deepEqual(await states(page), all('none'), 'the range asks for no raid pack');
    // held for ever, past the engine's own 45 s limit too: a slow machine can take longer than that to build the map
    await page.evaluate(() => { const fetch0 = sfxFetch; sfxFetch = (k) => (k === 'realism_body' ? new Promise(() => {}) : fetch0(k)); });
    const r = await page.evaluate(async () => {
      Object.assign(EFC_SOUNDWARM, { cap: 8000, step: 500 });
      await mapEnsure('simoun'); return { ...EFC_SOUNDWARM.last, ready: MAPL.state, msg: MAPL.msg };
    });
    assert.equal(r.late, true); assert.equal(r.ready, 'ready'); assert.notEqual(r.msg, 'Loading the sounds');
    assert.ok(r.ms >= 8000 && r.ms < 12000, 'the loading screen waited for the cap, not for the pack: ' + r.ms + ' ms');
    await startSolo(page); await simRun(page, 2);
    assert.equal(await page.evaluate(() => MATCH.state), 'playing', 'the raid runs without the pack');
    assert.deepEqual(await states(page), { ...all('ready'), realism_body: 'loading' }, 'the missing pack does not hold the others back');
    clean(errors);
    console.log('missing pack: waited', r.ms, 'ms, cap 8000');
  } finally { await browser.close(); }
}
console.log('test-loya-sound-ready: ok');
