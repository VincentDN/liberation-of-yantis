// The occupier looks for the camp (GREATEST.md W31). First the rule itself, no browser: warnings long before he knows, never less than a day
// and a half from being told to the attack (also when he finds it during a rest), each way out (defend, beat them on the way, move, lead them
// off, a raid far away), the fall while the band is away, the column raised again, and a save in the middle of it. Then the map, headless and
// muted: the warning in view, the camp section of the band panel, moving the camp by its button, and the news.
// Usage: python3 build.py; node tools/dev/island/test-camp-hunt.mjs [dist | rules]   SHOT_DIR=dir writes PNGs.
import './pp.mjs';
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const {newCampaign, normalize, logEvent} = await import('pp/shared/campaign/state.js');
const {createWorld} = await import('pp/shared/campaign/world.js');
const {HUNT, moveCamp, campSite, campHuntNews, campHuntStatus} = await import('pp/loya/camp-hunt.js');
const {PARTY_SPOTS: SPOTS, byId} = await import('pp/map/island.js');
const {isGone} = await import('pp/shared/campaign/contacts.js');
const {journalEntry} = await import('pp/shared/campaign/journal.js');
const HOMES = {raiders: SPOTS.raiders, 'orion-hunters': SPOTS.column}, FAR = {x: 160, z: -200}, AT = {x: -175, z: -25};
const hour = c => c.world.clock.day * 24 + c.world.clock.hour;

/** A campaign with the band at `at` and `clues`, on day 6. run(hours, stop) returns the news with its hour. */
function start(at, clues, more = {}) {
  let c = newCampaign(), w; c.stash = {ak74: 7, medkit: 1}; c.world.clock = {day: 6, hour: 8, speed: 0}; c.world.party = {...at, route: null};
  c.world.campHunt = {state: 'looking', clues, told: clues > 99 ? 2 : 0, read: 0, quiet: 0}; Object.assign(c.world, more);
  const open = () => { w = createWorld(c, {hunters: HOMES}); }; open();
  const all = [], note = l => { for (const e of l) all.push({...e, at: hour(c)}); return l.map(e => e.kind); };
  return {all, get c() { return c; }, rest: h => note(w.skip(h).camp), reload() { c = normalize(JSON.parse(JSON.stringify(c))); open(); },
    until(kind, max = 1000) { for (const t = hour(c); hour(c) - t < max;) if (note(w.step(0.1).camp).includes(kind)) return all.at(-1); throw new Error(`no ${kind} in ${max} h: ${all.map(e => e.kind)}`); },
    kinds: () => all.map(e => e.kind)};
}
{ // a new campaign has its grace; he does look by himself, with no heat at all
  const g = start(FAR, 0, {clock: {day: 1, hour: 8, speed: 0}}); delete g.c.world.campHunt;
  assert.ok(g.until('asking').at > 32 + HUNT.graceHours + 24, 'not in the first days');
  g.until('searching'); const text = campHuntStatus(g.c); assert.equal(text.level, 2); assert.match(text.text, /in about \d+ days/);
}
{ // the band stays away: told in time, then the camp falls and the band stays where it is
  const g = start(FAR, 99.9), found = g.until('found').at; g.reload();
  g.until('marching'); g.reload(); const siege = g.until('siege').at;
  assert.ok(siege - found >= 36, `${siege - found} h of warning`); assert.match(campHuntStatus(g.c).text, /under attack/);
  g.reload(); assert.ok(g.until('fallen').at - siege >= HUNT.guardHours - 0.1);
  assert.deepEqual(g.c.stash, {ak74: 4, medkit: 1}); assert.equal(g.c.world.camp.id, 'lithia'); assert.deepEqual([g.c.world.party.x, g.c.world.party.z], [FAR.x, FAR.z]);
  assert.equal(g.c.world.campHunt.state, 'looking'); assert.equal(Object.keys(g.c.band.fighters).length, 8, 'nobody dies of it');
  const said = g.c.log.map(e => journalEntry(e)).filter(e => e && /camp/i.test(e.text)); assert.ok(said.length >= 4 && said.every(e => !/undefined|null/.test(e.text)), JSON.stringify(said));
}
{ // found while the band sleeps: the day of warning starts when it gets up
  const g = start(FAR, 99.9); g.rest(48); assert.deepEqual(g.kinds(), ['found']);
  assert.ok(g.until('marching').at - (6 * 24 + 8 + 48) >= HUNT.gatherHours - 0.5);
}
{ // the band is there: they find it, it is a fight, and the guard's clock does not run
  const g = start(AT, 99.9); g.until('marching'); for (let i = 0; i < 8; i++) g.rest(12);
  assert.ok(g.c.world.hunters.raiders.hunting); assert.ok(!g.kinds().includes('siege') && !g.kinds().includes('fallen'));
  g.c.world.parties.push({id: 'raiders', state: 'destroyed', day: 9, hour: 0}); g.until('broken', 2); assert.equal(campHuntStatus(g.c).level, 0);
}
{ // moved in time: cold ashes, nothing lost
  const g = start({x: -236, z: -186}, 99.9); g.until('found'); assert.equal(campSite(g.c).id, 'lithia'); moveCamp(g.c); assert.equal(g.c.world.camp.id, 'lithia');
  assert.match(campHuntStatus(g.c).text, /still thinks the camp is at Oros Camp/); Object.assign(g.c.world.party, FAR); g.until('empty');
  assert.deepEqual(g.c.stash, {ak74: 7, medkit: 1}); assert.deepEqual(g.c.world.burnt, ['oros-camp']);
  Object.assign(g.c.world.party, AT); g.c.world.camp.ready = null; assert.equal(campSite(g.c), null, 'not back into the ashes');
}
{ // moved before he knows: he starts again
  const g = start({x: -236, z: -186}, 80); g.until('searching'); moveCamp(g.c); assert.equal(campHuntStatus(g.c).level, 0);
}
{ // seen, chased and lost far away: they give up on the camp; lost close to it, they go on
  for (const [x, led] of [[260, true], [-120, false]]) {
    const g = start(FAR, 99.9); g.until('marching');
    const h = g.c.world.hunters.raiders; Object.assign(h, {x, z: -20, hunting: true, seen: {x, z: -20}}); g.c.world.party = Object.assign(g.c.world.party, {x: 160, z: 300});
    if (led) { g.until('led', 30); assert.equal(g.c.world.campHunt.clues, HUNT.ledClues); } else g.until('siege');
  }
}
{ // a raid won far away while they get ready costs them a day, once; a fight elsewhere does not call off a march
  const g = start(FAR, 99.9), found = g.until('found').at, won = () => logEvent(g.c, {kind: 'result', source: 'myrtia', outcome: 'won', at: {x: 320, z: -30}});
  won(); g.until('drawn', 2); won(); assert.ok(g.until('marching').at - found >= HUNT.gatherHours + HUNT.drawHours - 1); assert.equal(g.kinds().filter(k => k === 'drawn').length, 1);
}
{ // clues: a fight near the camp counts, one far away does not
  const g = start(FAR, 10), add = at => logEvent(g.c, {kind: 'result', source: 'x', outcome: 'raid', at}), clues = () => { g.rest(1); return g.c.world.campHunt.clues; };
  const a = clues(); add({x: 320, z: -30}); const b = clues(); add({x: -138, z: 60}); const d = clues();
  assert.ok(b - a < 1 && d - b > HUNT.nearFight - 0.1);
}
{ // he waits for his other column, not for ever, and while nobody is fit
  const g = start(FAR, 99.9, {counterattacks: {korfos: {id: 'retake-korfos', target: 'nowhere', state: 'marching', x: 0, z: 0, strength: 9}}}), found = g.until('found').at;
  assert.ok(g.until('marching').at - found >= HUNT.gatherHours + HUNT.counterWait - 1);
  const w = start(FAR, 99.9); w.until('found'); for (const f of Object.values(w.c.band.fighters)) Object.assign(f, {wounded: true, healIn: 60});
  assert.ok(w.until('marching').at - w.all[0].at >= 59);
}
{ // both columns beaten: he raises the raiding party again
  const g = start(FAR, 99.9, {parties: ['raiders', 'orion-hunters'].map(id => ({id, state: 'destroyed', day: 3, hour: 0}))});
  assert.equal(g.until('found').by, 'raiders'); assert.equal(isGone(g.c, 'raiders'), false); g.until('siege');
}
{ // the people (W15): a place that shut its doors talks, one near the camp that is with the band keeps them busy
  const rate = moods => { const g = start(FAR, 10); for (const [id, v] of Object.entries(moods)) g.c.world.settlements[id] = {mood: {v, at: hour(g.c)}}; const a = g.c.world.campHunt.clues; g.rest(1); return [g.c.world.campHunt.clues - a, campHuntStatus(g.c).advice]; };
  const [plain] = rate({}), [shut, talk] = rate({pelekas: 5}), [warm, hush] = rate({lithia: 65}), [far] = rate({vrisi: 65});
  assert.ok(shut > plain * 1.2 && warm < plain * 0.8 && Math.abs(far - plain) < 0.01, `${plain} ${shut} ${warm} ${far}`);
  const first = v => { const g = start(FAR, 20); g.c.world.settlements.vrisi = {mood: {v, at: hour(g.c)}}; const e = g.until('asking'); return [g.c.world.campHunt.clues, campHuntNews(e), g]; };
  const [late, own] = first(50), [early, word, told] = first(65);
  assert.ok(late >= HUNT.asking && early < HUNT.asking - HUNT.warnEarly + 1, `warned at ${early}, not ${late}`);
  assert.match(own, /^Patrols are asking/); assert.match(word, /^Vrisi sends word: patrols are asking/); assert.match(journalEntry(told.c.log.at(-1)).text, /^Vrisi sends word/);
  assert.match(talk, /People in Velekha talk to them/); assert.match(hush, /Lithia sends them the wrong way/);
}
{ // the island is free: nobody marches on the camp any more
  const g = start(FAR, 99.9); g.until('marching'); for (const id of ['kastro', 'agia-marina', 'fort-orion', 'myrtia']) g.c.world.settlements[id] = {owner: 'resistance'};
  const n = g.all.length; g.rest(48); assert.equal(g.all.length, n); assert.equal(campHuntStatus(g.c).level, 0);
}
for (const kind of ['asking', 'searching', 'found', 'drawn', 'marching', 'siege', 'led', 'empty', 'broken', 'fallen']) assert.doesNotMatch(campHuntNews({kind, camp: 'lithia', by: 'raiders'}), /undefined|null/);
assert.match(campHuntNews({kind: 'fallen', camp: 'lithia', last: true}), /the war is lost\.$/); assert.doesNotMatch(campHuntNews({kind: 'fallen', camp: 'lithia', last: true}), /falls again/); // the second camp: nothing is left to warn about
console.log('camp hunt rules: ok');
if (process.argv[2] === 'rules') process.exit(0);

// ---------- on the map ----------
const { chromium } = createRequire(import.meta.url)('playwright');
const root = process.argv[2] || 'dist', shots = process.env.SHOT_DIR || '', KEY = 'loya-campaign-v1';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}), errs = [];
async function open(save) {
  const pg = await b.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: shots ? 2 : 1}); pg.setDefaultTimeout(90000); pg.setDefaultNavigationTimeout(90000);
  pg.on('pageerror', e => (errs.push(e.message), console.error('page:', e.message)));
  await pg.addInitScript(([k, c]) => { if (!sessionStorage.getItem('in')) { sessionStorage.setItem('in', 1); localStorage.setItem(k, JSON.stringify(c)); } }, [KEY, save]);
  await pg.goto(`http://localhost:${srv.address().port}/island.html`, {timeout: 90000});
  await pg.waitForFunction(() => window.PARP_MAP?.campaign, null, {timeout: 90000});
  return pg;
}
const saved = pg => pg.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY), shot = async (pg, name) => { if (shots) { await pg.waitForTimeout(1500); await pg.screenshot({path: path.join(shots, name)}); } };
try {
  const at = s => { const g = start({x: byId(s).x + 6, z: byId(s).z + 6}, 99.9); g.c.world.openingSeen = true; return g; };
  const known = at('lithia'); known.until('found');
  const march = at('vrisi'); march.until('marching'); march.rest(12); march.c.world.parties.push({id: 'orion-hunters', state: 'destroyed', day: 6, hour: 0});
  const [p1, p2] = await Promise.all([open(known.c), open(march.c)]);
  await p1.waitForSelector('.objective-camp:not([hidden])', {timeout: 60000});
  assert.match(await p1.locator('.objective-camp').innerText(), /has found Oros Camp\. The raiding party marches in \d+ hours\. Move the camp/);
  await p1.keyboard.press('p'); await p1.waitForSelector('#camp-title', {timeout: 15000}); assert.equal(await p1.locator('#camp-move').count(), 1, await p1.locator('.band-panel').innerText());
  assert.match(await p1.locator('#camp-title').innerText(), /Oros Camp/i);
  await p1.locator('#camp-title').scrollIntoViewIfNeeded(); await shot(p1, 'camp-hunt-panel.png');
  await p1.click('#camp-move'); await p1.waitForFunction(() => /Lithia/i.test(document.querySelector('#camp-title').textContent));
  assert.match(await p1.locator('#camp-hunt').innerText(), /still thinks the camp is at Oros Camp/);
  assert.equal(await p1.locator('#camp-move').count(), 0); assert.equal((await saved(p1)).world.camp.id, 'lithia');
  assert.equal(await p1.evaluate(() => document.activeElement.id), 'camp-title', 'the keyboard stays in the section');
  await p1.reload(); await p1.waitForFunction(() => window.PARP_MAP?.campaign, null, {timeout: 90000}); assert.equal((await saved(p1)).world.camp.id, 'lithia');

  await p2.waitForSelector('.objective-camp:not([hidden])', {timeout: 60000});
  assert.match(await p2.locator('.objective-camp').innerText(), /is marching on Oros Camp, there in about \d+ hours/);
  await p2.evaluate(() => window.PARP_MAP.travel.look?.(-140, 0)); await shot(p2, 'camp-hunt-march.png');
  await p2.keyboard.press('p'); assert.equal(await p2.locator('#camp-move').count(), 1, 'at Vrisi the camp can move too');
  await p2.click('text=Rest 12 h'); // they arrive; then the guard's twelve hours run out
  await p2.waitForFunction(() => /under attack/.test(document.querySelector('#camp-hunt').textContent), null, {timeout: 10000}); await p2.click('text=Rest 12 h');
  await p2.waitForFunction(() => /has fallen while the band was away/.test(document.querySelector('#toast').textContent), null, {timeout: 10000});
  const s = await saved(p2); assert.notEqual(s.world.camp.id, 'oros-camp'); assert.deepEqual(s.stash, {ak74: 4, medkit: 1});
  assert.deepEqual(errs, []);
  console.log('camp hunt on the map: ok');
} finally { await b.close(); srv.close(); }
