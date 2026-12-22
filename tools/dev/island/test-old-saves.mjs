// LoYa W41: campaigns saved by older versions of the game open in this one. old-saves.json.gz holds nine, written by the versions of 8, 16 and
// 21 December 2026 themselves (their own rules played by campaign-sim.mjs): in a siege, camp overrun, a raid never finished, a result waiting,
// garrisons larger than any place holds now, Yantov freed first, late in the war, nobody fit, everything free. For each: every field added since is there,
// nothing the band had is lost, the days go on, and the campaign can still be won. Then the real page, headless and muted: each opens without an error,
// the band panel has no hole in it, and a save with nothing left to free gets the ending it never had, once.
// Usage: python3 build.py; node tools/dev/island/test-old-saves.mjs [dist]. RULES=1: without the page; ONLY='all free': one save; SHOT_DIR=dir writes PNGs.
import './pp.mjs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
const {simulate} = await import('./campaign-sim.mjs');
const {normalize} = await import('pp/shared/campaign/state.js');
const {createWorld} = await import('pp/shared/campaign/world.js');
const {buildNav} = await import('pp/shared/campaign/nav.js');
const {ownerOf, readResults} = await import('pp/shared/campaign/contacts.js');
const {settleAbandoned} = await import('pp/shared/campaign/encounter.js');
const {SETTLEMENTS, PARTY_SPOTS} = await import('pp/map/island.js');
const {moodValue} = await import('pp/loya/moods.js');
const {cityState, goalLine} = await import('pp/loya/yantov.js');

const only = process.env.ONLY; // part of a save's name
const saves = Object.fromEntries(Object.entries(JSON.parse(gunzipSync(fs.readFileSync(new URL('old-saves.json.gz', import.meta.url))))).filter(([name]) => !only || name.includes(only)));
const nav = buildNav(), copy = o => JSON.parse(JSON.stringify(o));
const open = c => (settleAbandoned(c), readResults(c, {}, {settlements: SETTLEMENTS})); // as map/campaign-ui.js does
const occupied = c => SETTLEMENTS.filter(s => ownerOf(c, s) === 'invader');
for (const [name, old] of Object.entries(saves)) {
  for (const k of ['arms', 'ending']) assert.equal(old[k], undefined, `${name}: really an old save`);
  const c = normalize(copy(old));
  assert.deepEqual(normalize(copy(c)), c, `${name}: saves and loads as it is`);
  assert.equal(c.world.openingSeen, true, `${name}: the opening does not play again`);
  assert.deepEqual([c.band.fallen, typeof c.arms.taken, c.ending], [[], 'object', undefined], name);
  assert.deepEqual(Object.keys(c.band.fighters), Object.keys(old.band.fighters), `${name}: everybody is still there`);
  for (const [id, f] of Object.entries(c.band.fighters)) {
    const was = old.band.fighters[id];
    assert.deepEqual([f.class, f.xp, f.wounded, f.kit], [was.class, was.xp, was.wounded, was.kit], `${name}: ${id}`);
    assert.ok(Number.isFinite(f.joined) && (id === 'player' || f.homeName), `${name}: ${id} has a home and a day they joined`);
  }
  assert.deepEqual([c.stash, c.scrip, c.log.length], [old.stash, old.scrip, old.log.length], name);
  for (const s of SETTLEMENTS) assert.ok(Number.isFinite(moodValue(c, s)), `${name}: the mood of ${s.id}`);
  for (const s of occupied(c)) assert.ok((c.world.settlements[s.id]?.garrison ?? 0) <= Math.max(24, s.garrison), `${name}: the garrison of ${s.id}`);
  // the goal panel names every place that is still held, and Yantov while it is
  for (const s of cityState(c).waitingFor) assert.ok(goalLine(c).includes(s.name), `${name}: ${goalLine(c)}`);
  assert.equal(!goalLine(c), cityState(c).fallen && !occupied(c).length, `${name}: ${goalLine(c)}`);
  // the map opens (what was waiting is read) and two days pass
  open(c);
  assert.ok(c.deployment === null, `${name}: no raid left open`);
  const world = createWorld(c, {nav, party: c.world.party, hunters: {raiders: PARTY_SPOTS.raiders, 'orion-hunters': PARTY_SPOTS.column}, vehicles: {}});
  for (let h = 0; h < 48; h++) world.skip(1);
  assert.ok(c.world.campHunt, `${name}: he looks for the camp`);
  assert.doesNotMatch(JSON.stringify(c), /NaN|undefined/, name);
  // and the war can still be won from there
  const from = normalize(copy(old));
  open(from);
  const r = simulate({seed: 1, skill: 0.7, days: old.world.clock.day + 90, from});
  assert.ok(r.yantov !== null && !occupied(r.state).length && cityState(r.state).fallen, `${name}: ${r.raids} raids and still not free`);
  console.log(`${name}: ${r.raids} more raids, free on day ${Math.floor(r.yantov / 24) + 1}`);
}
console.log('rules ok');

if (!process.env.RULES) {
  const {chromium} = createRequire(import.meta.url)('playwright');
  const root = process.argv[2] || 'dist', shots = process.env.SHOT_DIR || '', KEY = 'loya-campaign-v1';
  const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2'};
  const srv = http.createServer((q, r) => {
    const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    fs.readFile(p, (e, b) => (e ? r.writeHead(404).end() : r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}).end(b)));
  }).listen(0);
  const U = `http://localhost:${srv.address().port}`;
  const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  try {
    for (const [name, old] of Object.entries(saves)) {
      const page = await b.newPage({viewport: {width: 1280, height: 720}}), errs = [];
      page.on('pageerror', e => errs.push(e.message));
      await page.route('**/blank', r => r.fulfill({body: '<html></html>', contentType: 'text/html'}));
      await page.goto(`${U}/blank`);
      await page.evaluate(([k, c]) => (localStorage.clear(), localStorage.setItem(k, JSON.stringify(c))), [KEY, old]);
      const ready = () => page.waitForFunction(() => document.getElementById('loading')?.hidden !== false && window.PARP_MAP, null, {timeout: 90000});
      await page.goto(`${U}/island.html`);
      await ready();
      if (name.endsWith('all free')) {
        await page.waitForSelector('.loya-end', {timeout: 60000});
        await page.waitForSelector('.loya-end[data-at="shot"][data-ready]', {timeout: 90000});
        if (shots) await page.screenshot({path: path.join(shots, 'ending.png'), timeout: 90000});
        await page.keyboard.press('Escape');
        await page.waitForSelector('.loya-end', {state: 'detached'});
        assert.equal(await page.evaluate(k => JSON.parse(localStorage.getItem(k)).ending?.seen, KEY), true);
        await page.reload();
        await ready();
      }
      await page.waitForTimeout(12000);
      assert.equal(await page.$('.loya-end'), null, `${name}: no ending before its time, or a second one`);
      if (shots) await page.screenshot({path: path.join(shots, `${name.replace(/\W+/g, '-')}.png`), timeout: 90000});
      const text = await page.evaluate(() => document.body.innerText);
      if (name.endsWith('all free')) assert.match(text, /yantis is free\s+no place on the island is theirs/i, 'the goal says so');
      assert.doesNotMatch(text, /\bNaN\b|\bundefined\b|\[object/, name);
      assert.deepEqual(errs, [], name);
      console.log('page:', name);
      await page.close();
    }
    console.log('page ok');
  } finally {
    await b.close();
    srv.close();
  }
}
