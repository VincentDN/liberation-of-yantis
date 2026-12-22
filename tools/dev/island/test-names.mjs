// LoYa belief hooks 3, 5 and 9 on the island (docs/loya/YANTIS.md), headless and muted: held places carry the occupier's name and get
// their own back on liberation (label, banner, journal), and lose it again if retaken; every fighter has a name and a home, old saves
// included; loya-op carries both; no real-world names are left. Usage: python3 build.py; node tools/dev/island/test-names.mjs [dist] ;
// SHOT_DIR=dir writes PNGs.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2] || 'dist', shots = process.env.SHOT_DIR || '';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const U = `http://localhost:${srv.address().port}`;
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const errs = [];
const open = async (save, banner = true) => {
  const pg = await b.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: shots ? 2 : 1}); pg.on('pageerror', e => errs.push(e.message));
  if (save) await pg.addInitScript(c => { if (!sessionStorage.getItem('in')) { sessionStorage.setItem('in', 1); localStorage.setItem('loya-campaign-v1', JSON.stringify(c)); } }, save);
  if (shots) await pg.addInitScript(() => { const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, ms >= 6000 ? ms * 20 : ms, ...a); }); // the banner stays for a slow headless frame
  await pg.goto(`${U}/island.html${save ? '' : '#new'}`, {timeout: 90000});
  await pg.waitForFunction(() => document.querySelectorAll('.tname').length >= 9 && localStorage.getItem('loya-campaign-v1'), null, {timeout: 90000});
  if (save) { if (banner) await pg.waitForSelector('.loya-victory', {timeout: 30000}); await pg.waitForTimeout(1500); return pg; }
  await pg.waitForTimeout(3000); await pg.click('.opening-skip', {timeout: 3000}).catch(() => {}); await pg.waitForTimeout(1000);
  return pg;
};
const far = async pg => { await pg.mouse.move(700, 450); for (let i = 0; i < 6; i++) await pg.mouse.wheel(0, 300); await pg.waitForTimeout(4000); }; // the whole island in view
const labels = pg => pg.locator('.tname').allTextContents();
const saved = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('loya-campaign-v1')));
try {
  // no real-world anchors in what the island ships
  for (const f of ['map/island.js', 'convoy/banter-lines.js', 'shared/campaign/contacts.js', 'map/parties.js'])
    assert.doesNotMatch(fs.readFileSync(path.join(root, 'island', f), 'utf8').replace(/id: '[^']*'|\['[a-z-]+', '[a-z-]+'\]/g, ''),
      /Agia Marina|Pelekas|Korfos|Venetian|Turks|Germans|Athens|Panathinaikos|drachma/, f);

  // a fresh campaign: held places under the occupier's names, everyone in the band from somewhere
  const p1 = await open();
  const fresh = await labels(p1);
  for (const n of ['Kastro', 'Post Sirius', 'Fort Orion', 'Station Myrtia', 'Velekha', 'Khorava', 'Lithia', 'Vrisi']) assert.ok(fresh.includes(n), `${n} in ${fresh}`);
  const c = await saved(p1);
  c.world.openingSeen = true;
  assert.deepEqual([c.band.fighters.niko.homeName, c.band.fighters.niko.joined], ['Lithia', -89], 'three seasons of 30 days before the first');
  for (const [id, f] of Object.entries(c.band.fighters)) if (id !== 'player') assert.ok(f.homeName, `${id} has a home`);

  // recruits, an older save's numbered volunteer, and the operation handed to the game
  const people = await p1.evaluate(async raw => {
    const {normalize} = await import('pp/shared/campaign/state.js'), {recruit, ROSTER_LIMIT} = await import('pp/shared/campaign/village.js'),
      {byId} = await import('pp/map/island.js'), {opFor} = await import('pp/loya/bridge.js'), {NAMES} = await import('pp/convoy/roster.js'),
      {provisions} = await import('pp/shared/campaign/territory.js');
    raw.band.fighters['Vrisi volunteer 3'] = {class: 'volunteer', xp: 5};
    const c = normalize(raw), s = byId('vrisi'), old = {...c.band.fighters['Vrisi volunteer 3']};
    c.world.party = {x: s.x, z: s.z}; c.world.clock.day = 12;
    const got = [];
    while (Object.keys(c.band.fighters).length < ROSTER_LIMIT) { Object.assign(provisions(c, s), {recruits: 1, food: 1}); got.push(recruit(c, s)); }
    c.world.clock.day = 21;
    c.deployment = {id: 'x', fighters: [got[0]], level: 'roadblock', at: {x: 0, z: 0}, seed: 1};
    const again = normalize(JSON.parse(JSON.stringify(c)));
    return {old, oldName: NAMES['Vrisi volunteer 3'], got, rebel: opFor(c).rebel, kept: again.band.fighters[got[0]], oldKept: again.band.fighters['Vrisi volunteer 3'].name};
  }, c);
  assert.equal(people.old.homeName, 'Vrisi'); assert.ok(/^[A-Z][a-z]+$/.test(people.oldName)); assert.equal(people.oldKept, people.oldName);
  assert.equal(new Set([...people.got, people.oldName]).size, people.got.length + 1, 'no name twice');
  assert.ok(people.got.every(n => /^[A-Z][a-z]+$/.test(n)), people.got.join());
  assert.deepEqual([people.rebel.name, people.rebel.home, people.rebel.days], [people.got[0], 'Vrisi', 9]);
  assert.deepEqual([people.kept.home, people.kept.joined], ['vrisi', 12]);
  if (shots) {
    await p1.waitForTimeout(1500);
    await p1.keyboard.press('p'); await p1.waitForTimeout(800);
    await p1.locator('.loya-perks-who').nth(1).scrollIntoViewIfNeeded().catch(() => {});
    await p1.screenshot({path: path.join(shots, 'band-homes.png')}); await p1.keyboard.press('Escape');
  }
  await p1.close();

  // Fort Orion and Myrtia won: the banner says each true name once, the map and the field log follow
  let seq = Math.max(0, ...c.log.map(e => e.seq || 0));
  for (const [id, x, z] of [['fort-orion', 120, 40], ['myrtia', 320, -30]])
    c.log.push({day: 1, hour: 10, kind: 'result', encounter: id + '-1', source: id, intent: 'capture', outcome: 'won', level: 'compound', at: {x, z}, kills: 5, wounded: [], loot: 0, seq: ++seq});
  const p2 = await open(c);
  assert.equal((await p2.locator('.loya-victory h2').textContent()), 'Fort Orion is Ghoravi again.\nStation Myrtia is Myrtia again.');
  const freed = await labels(p2);
  assert.ok(freed.includes('Ghoravi') && freed.includes('Myrtia') && freed.includes('Kastro') && !freed.includes('Fort Orion'), freed.join());
  assert.match(await p2.locator('#campaign-journal').textContent(), /Victory at Ghoravi\./);
  if (shots) { await far(p2); await p2.screenshot({path: path.join(shots, 'banner-two.png')}); }
  const c2 = await saved(p2); await p2.close();

  // the last district of the capital, every other place free (W22): the approved line
  c2.world.settlements['agia-marina'] = {owner: 'resistance', garrison: 0, militia: 0};
  c2.world.settlements.kastro = {...c2.world.settlements.kastro, districts: ['harbour', 'oldtown', 'station', 'suburbs', 'quarry', 'outskirts']};
  c2.log.push({day: 2, hour: 9, kind: 'result', encounter: 'kastro-1', source: 'kastro', intent: 'capture', outcome: 'won', level: 'compound', at: {x: 220, z: 160}, kills: 5, wounded: [], loot: 0, seq: Math.max(...c2.log.map(e => e.seq)) + 1});
  const p3 = await open(c2);
  assert.equal(await p3.locator('.loya-victory h2').textContent(), 'Kastro is Yantov again.');
  const last = await labels(p3);
  assert.ok(last.includes('Yantov') && last.includes('Ghoravi') && !last.includes('Kastro'), last.join());
  if (shots) { await far(p3); await p3.screenshot({path: path.join(shots, 'banner-yantov.png')}); }
  // retaken: the occupier's name is back
  const c3 = await saved(p3); await p3.close(); c3.world.settlements['fort-orion'].owner = 'invader';
  const back = await labels(await open(c3, false));
  assert.ok(back.includes('Fort Orion') && !back.includes('Ghoravi'), back.join());
  assert.deepEqual(errs, []);
  console.log('island names: ok', people.got.join(' '));
} finally { await b.close(); srv.close(); }
