// LoYa W24: the ending (island/loya/ending.js). On the island's own modules: who has a place in the last picture (a loss leaves a hole and moves
// nobody), the one "Yantis is free" moment that plays once, and its record in the save; then the real page, headless and muted: a won raid frees
// the last place, the names of the dead come up to the anthem without its singer, the picture follows with the names of the dead under empty
// places, the save knows it was seen, and a reload does not play it again; one closed on before its picture does play again.
// Usage: python3 build.py; node tools/dev/island/test-ending.mjs [dist]. RULES=1: without the page; SHOT_DIR=dir writes PNGs.
import './pp.mjs';
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
globalThis.location ??= {hash: ''};
const {newCampaign, normalize} = await import('pp/shared/campaign/state.js');
const {peopleOf, yantisIsFree} = await import('pp/loya/ending.js');
const {lookBase} = await import('pp/loya/rebel-looks.js');
const {SHOT_PLACES} = await import('pp/loya/endscreen.js');

const dead = (c, id, more = {}) => {
  const f = c.band.fighters[id];
  c.band.fallen.push({id, name: f?.name || id[0].toUpperCase() + id.slice(1), home: f?.home || null, joined: f?.joined ?? 1, day: 4, hour: 5, how: 'left', gun: false, ...more});
  delete c.band.fighters[id];
};
const joins = (c, id, joined) => (c.band.fighters[id] = {class: 'volunteer', xp: 0, wounded: false, healIn: 0, kit: null, name: id, home: 'vrisi', joined});
const names = L => L.map(p => (p.dead ? `(${p.name})` : p.name));

let c = newCampaign({id: 'w24', seed: 5});
const full = peopleOf(c); assert.deepEqual(names(full), ['', 'Mila', 'Dragan', 'Ivana', 'Petar', 'Lena', 'Niko', 'Sara']); assert.ok(full.every(p => !p.dead && p.base));
joins(c, 'Ana', 3); joins(c, 'Marko', 5); joins(c, 'Vesna', 7);
const before = names(peopleOf(c));
dead(c, 'niko', {gun: true}); dead(c, 'Marko');
const after = peopleOf(c); assert.deepEqual(names(after).map(n => n.replace(/[()]/g, '')), before, 'nobody is moved into an empty place');
assert.deepEqual(after.filter(p => p.dead).map(p => [p.name, p.gun]), [['Niko', true], ['Marko', false]]);
assert.equal(peopleOf(normalize(JSON.parse(JSON.stringify(c)))).length, after.length, 'the same after a reload');
for (let i = 0; i < 40; i++) c.band.fallen.push({id: `x${i}`, name: `X${i}`, day: 9, joined: 9 + i, home: null});
const many = peopleOf(c); assert.equal(many.length, SHOT_PLACES); assert.equal(many.filter(p => !p.dead).length, Object.keys(c.band.fighters).length, 'the living always have a place');
c = newCampaign({id: 'free', seed: 5}); c.world.settlements.myrtia = {owner: 'resistance', garrison: 0, militia: 0};
assert.equal(peopleOf(c).at(-1).base, 'from-myrtia', 'who came from a freed place is in it'); assert.equal(lookBase('player'), 'r1'); assert.match(lookBase('Ana'), /^(mila|dragan|ivana|petar|lena|niko|sara)$/);
const timers = globalThis.setTimeout; let planned = 0; globalThis.setTimeout = () => planned++;
assert.equal(yantisIsFree(c), true); assert.equal(yantisIsFree(c), false); assert.equal(planned, 1, 'one ending'); globalThis.setTimeout = timers;
assert.deepEqual(normalize(JSON.parse(JSON.stringify(c))).ending, {day: c.world.clock.day, hour: c.world.clock.hour, seen: false}); assert.equal(newCampaign({id: 'x'}).ending, undefined);
console.log('rules ok');

if (!process.env.RULES) {
  const root = process.argv[2] || 'dist', shots = process.env.SHOT_DIR || '', KEY = 'loya-campaign-v1', errs = [];
  const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2'};
  const got = new Set();
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), p = path.join(root, u); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } got.add(u); r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(b); }); }).listen(0);
  const U = `http://localhost:${srv.address().port}`;
  const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
  try {
    // a campaign with every other town free and two dead, its last raid on the capital just won
    const s = newCampaign({id: 'page', seed: 5}); s.world.openingSeen = true;
    for (const id of ['korfos', 'pelekas', 'agia-marina', 'myrtia', 'fort-orion']) s.world.settlements[id] = {owner: 'resistance', garrison: 0, militia: 0};
    dead(s, 'mila', {gun: true}); dead(s, 'niko');
    const seq = Math.max(0, ...s.log.map(e => e.seq || 0)) + 1;
    // W22: Yantov falls with its last district, once no other place is occupied (loya/yantov.js)
    for (const id of ['agia-marina', 'fort-orion', 'myrtia']) s.world.settlements[id] = {owner: 'resistance', garrison: 0, militia: 0};
    s.world.settlements.kastro = {districts: ['harbour', 'oldtown', 'station', 'suburbs', 'quarry', 'outskirts']};
    s.log.push({day: 1, hour: 10, kind: 'result', encounter: 'kastro-1', source: 'kastro', intent: 'capture', outcome: 'won', level: 'compound', at: {x: 0, z: 0}, kills: 5, wounded: [], loot: 0, seq});
    const page = await b.newPage({viewport: {width: 1280, height: 720}}); page.on('pageerror', e => errs.push(e.message));
    await page.route('**/blank', r => r.fulfill({body: '<html></html>', contentType: 'text/html'}));
    await page.goto(`${U}/blank`); await page.evaluate(([k, c]) => localStorage.setItem(k, JSON.stringify(c)), [KEY, s]);
    const at = v => page.waitForSelector(`.loya-end[data-at="${v}"]`, {timeout: 60000});
    const saved = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)).ending, KEY);
    await page.goto(`${U}/island.html`); await at('names');
    assert.equal(await page.getAttribute('.loya-end', 'data-song'), 'radio-yantis-missing'); assert.equal((await saved()).seen, false);
    assert.deepEqual(await page.$$eval('.loya-end-names li', L => L.map(l => l.innerText.replace(/\s*\n\s*/, ' / '))), ['MILA / Vrisi · day 4', 'NIKO / Lithia · day 4']);
    const skip = await page.$eval('.loya-end-skip', e => e.getBoundingClientRect().toJSON()); assert.ok(skip.x > 640 && skip.right < 1280 && skip.y > 360 && skip.bottom < 720, 'Skip is on the screen, bottom right');
    assert.equal(await page.evaluate(async () => { const f = window.PARP_MAP?.performanceStats?.frames, t = document.getElementById('date').textContent; await new Promise(r => setTimeout(r, 1500)); return t === document.getElementById('date').textContent && f === window.PARP_MAP?.performanceStats?.frames; }), true, 'the war stands still behind it');
    // closed here: it plays again at the next visit, and is still the only one
    await page.reload(); await at('names'); await page.keyboard.press('Enter'); await at('shot');
    assert.equal(await page.getAttribute('.loya-end', 'data-song'), 'intro-anthem-swell');
    await page.waitForSelector('.loya-end[data-ready]', {timeout: 60000});
    assert.deepEqual(await page.$$eval('.loya-end-labels .gone', L => L.map(l => l.textContent).sort()), ['Mila', 'Niko']);
    assert.ok((await page.$$('.loya-end-labels span:not(.gone)')).length >= 5); assert.equal(await page.$('.loya-end-names'), null);
    assert.doesNotMatch(await page.innerText('.loya-end-copy'), /Everybody came home/);
    assert.equal(await page.evaluate(() => document.activeElement.className), 'loya-end-map'); assert.equal((await saved()).seen, true);
    assert.ok([...got].some(u => /music\/radio-yantis-missing\.\w+\.ogg$/.test(u)) && [...got].some(u => /music\/intro-anthem-swell\.\w+\.ogg$/.test(u)), 'both songs come from dist/music');
    if (shots) await page.screenshot({path: path.join(shots, 'ending.png'), timeout: 90000});
    await page.keyboard.press('Escape'); await page.waitForSelector('.loya-end', {state: 'detached'});
    // seen: not again by itself, only from the band panel
    await page.reload(); await page.waitForFunction(() => document.getElementById('loading')?.hidden !== false, null, {timeout: 60000}); await page.waitForTimeout(3500);
    assert.equal(await page.$('.loya-end'), null, 'once'); await page.evaluate(() => document.activeElement?.blur()); await page.keyboard.press('p');
    await page.waitForSelector('#see-ending', {timeout: 20000}); await page.$eval('#see-ending', e => e.click()); await at('names'); await page.keyboard.press('Escape'); await at('shot'); await page.keyboard.press('Escape');
    await page.waitForSelector('.loya-end', {state: 'detached'}); 
    // a campaign from before W22 that freed the city first: its ending comes with the last town
    const old = newCampaign({id: 'old', seed: 5}); old.world.openingSeen = true;
    for (const id of ['kastro', 'agia-marina', 'fort-orion']) old.world.settlements[id] = {owner: 'resistance', garrison: 0, militia: 0};
    const won = (seq) => ({day: 1, hour: 10, kind: 'result', encounter: 'myrtia-1', source: 'myrtia', intent: 'capture', outcome: 'won', level: 'village', at: {x: 0, z: 0}, kills: 5, wounded: [], loot: 0, seq});
    const visit = async () => { await page.goto(`${U}/blank`); await page.evaluate(([k, c]) => localStorage.setItem(k, JSON.stringify(c)), [KEY, old]); await page.goto(`${U}/island.html`); await page.waitForFunction(() => window.PARP_MAP?.campaign, null, {timeout: 60000}); };
    await visit(); assert.equal(await saved(), undefined, 'a town is still held');
    old.log.push(won(Math.max(0, ...old.log.map(e => e.seq || 0)) + 1)); await visit(); await page.waitForSelector('.loya-end', {timeout: 60000}); assert.equal((await saved()).seen, false);
    assert.deepEqual(errs, []);
    console.log('page ok');
  } finally { await b.close(); srv.close(); }
}
