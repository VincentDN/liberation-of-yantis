// LoYa W15: the towns choose sides (island/loya/moods.js). The rules on the island's own modules: what warms and cools a place, what a mood
// does (volunteers, meals, trade, hiding, warning), a village that rises by itself, an occupied one that rises beside the band, saves from
// before; then the real page: map names, province card data, encounter panel, band panel, raid report and field log.
// Usage: python3 build.py; node tools/dev/island/test-moods.mjs [dist]   RULES=1: without the page; SHOT_DIR=dir writes PNGs.
import './pp.mjs';
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
globalThis.location ??= {hash: ''};
const {newCampaign, normalize} = await import('pp/shared/campaign/state.js');
const {deploy, writeResult, settle} = await import('pp/shared/campaign/encounter.js');
const {encounterFor, settlementSource, readResults, sourceFor, ownerOf} = await import('pp/shared/campaign/contacts.js');
const {barter, volunteersAvailable, villageAvailable, villageStock, barterQuote} = await import('pp/shared/campaign/village.js');
const {persuasion} = await import('pp/shared/campaign/dialogue.js');
const {provisions, sendsVolunteers, stepTerritory, mealBonus} = await import('pp/shared/campaign/territory.js');
const {safeHaven, rest} = await import('pp/shared/campaign/operations.js');
const {createWorld} = await import('pp/shared/campaign/world.js');
const {opFor, toPartisan} = await import('pp/loya/bridge.js');
const {raidReport, lookBefore} = await import('pp/loya/raid-report.js');
const {journalEntry} = await import('pp/shared/campaign/journal.js');
const {isKnown} = await import('pp/loya/homecoming.js');
const {MOOD, moodOf, moodValue, peopleLines, stepMoods, willRise} = await import('pp/loya/moods.js');
const {defenders, defendersLine} = await import('pp/loya/allies.js');
const {counterSource} = await import('pp/shared/campaign/territory.js');
const {VOICES, voiceLine} = await import('pp/loya/voices.js');
const {SETTLEMENTS, byId} = await import('pp/map/island.js');
globalThis.localStorage ??= {getItem: () => null, setItem() {}, removeItem() {}};

const reload = c => normalize(JSON.parse(JSON.stringify(c))), S = byId;
const set = (c, id, v) => ((c.world.settlements[id] ||= {}).mood = {v, at: c.world.clock.day * 24 + c.world.clock.hour});
const at = (c, id) => ((c.world.party = {x: S(id).x, z: S(id).z}), S(id));
const six = ['player', 'mila', 'dragan', 'ivana', 'petar', 'lena'];
function fight(c, id, result, {where = null, fighters = six, intent = 'capture'} = {}) {
  for (const x of Object.values(c.band.fighters)) Object.assign(x, {wounded: false, healIn: 0});
  const s = S(id), e = encounterFor(c, id, s ? settlementSource(s, c) : counterSource(c, id) || sourceFor(c, id));
  if (e.variant.settlement) e.variant.settlement.intent = intent;
  deploy(c, {...e, fighters, at: where || {x: s.x, z: s.z}});
  const op = opFor(c), was = lookBefore(c);
  writeResult(c, c.deployment.id, toPartisan(c.deployment, {opId: c.deployment.id, kills: 3, xp: 40, items: [], allies: {mila: {down: false, kills: 0}}, ...result}));
  settle(c, c.deployment.id);
  const line = readResults(c, {}, {settlements: SETTLEMENTS}).at(-1), r = raidReport(c, was, {line});
  return {op, people: r.rows.find(([a]) => a === 'The people')?.[1] || '', log: c.log.filter(x => x.kind === 'result').at(-1)};
}
const done = {outcome: 'extracted', objective: {done: true}}, left = {outcome: 'extracted', objective: {done: false}};

// the first morning, and a save from before the moods
let c = newCampaign({id: 'w15', seed: 5});
assert.ok(SETTLEMENTS.every(s => s.kind === 'camp' || moodOf(c, s) === 'watching'));
c.world.settlements.myrtia = {owner: 'resistance', garrison: 0, militia: 0};
assert.equal(moodOf(c, S('myrtia')), 'with', 'an older save: a place freed then is with you');

// a raid that leaves the place to be punished, again and again: afraid, then shut; the report and the log say what the occupier did
c = newCampaign({id: 'w15', seed: 5});
let f = fight(c, 'myrtia', left);
assert.equal(f.op.mood, 'watching'); assert.deepEqual(f.op.volunteers, []);
assert.match(f.people, /^For this fight the Occupier (took|sealed|shut|closed) .+ (in|to) Myrtia\. Myrtia is afraid\.$/);
assert.ok(journalEntry(f.log).text.includes(f.people), 'the field log says it too');
fight(c, 'myrtia', {...left, outcome: 'killed'}); f = fight(c, 'myrtia', done, {intent: 'raid'});
assert.equal(moodOf(c, S('myrtia')), 'shut'); assert.match(f.people, /Myrtia has shut its doors to you\.$/);
c = reload(c); assert.equal(moodOf(c, S('myrtia')), 'shut', 'the save keeps it');
c.world.clock.day += 30; assert.equal(moodValue(c, S('myrtia')), MOOD.calm, 'fear fades, no further than that');

// Yantov falls district by district (W22): each one freed warms it, and nobody pays for that fight
c = newCampaign({id: 'w15', seed: 5});
for (const s of SETTLEMENTS) if (s.id !== 'kastro' && s.kind !== 'camp') c.world.settlements[s.id] = {...c.world.settlements[s.id], owner: 'resistance'};
const city = moodValue(c, S('kastro')); f = fight(c, 'kastro', done);
assert.ok(f.log.district && f.log.moods.every(m => m.kind !== 'reprisal')); assert.equal(moodValue(c, S('kastro')), city + MOOD.district + MOOD.home); // (one of the six is from Yantov)

// a fight at a village's gates against one far from everybody's
c = newCampaign({id: 'w15', seed: 5});
const V = S('pelekas');
assert.match(peopleLines(c, 'supply-convoy', {x: V.x + 30, z: V.z}).join(), /at the gates of Velekha/); assert.deepEqual(peopleLines(c, 'supply-convoy', {x: V.x - 90, z: V.z}), []);
fight(c, 'supply-convoy', done, {where: {x: V.x + 30, z: V.z}});
const paid = moodValue(c, V); assert.ok(paid < MOOD.start.neutral, 'won or not, they pay'); c.world.parties = [];
fight(c, 'supply-convoy', done, {where: {x: V.x - 90, z: V.z}});
assert.equal(moodValue(c, V), paid + MOOD.away);

// shut: no trade, nobody joins, no meals, and always a place to rest
set(c, 'pelekas', 5); at(c, 'pelekas');
assert.equal(villageAvailable(c, V), false); assert.ok(safeHaven(c, SETTLEMENTS)); assert.equal(mealBonus(c, V, 24), 0); rest(c, SETTLEMENTS, 12);
set(c, 'vrisi', 5); assert.equal(sendsVolunteers(c, S('vrisi')), false); at(c, 'vrisi'); assert.equal(volunteersAvailable(c, S('vrisi')), false);

// what each mood sends, and the price
for (const [v, n, meals] of [[25, 1, 2], [50, 2, 4], [65, 3, 5], [95, 3, 5]]) {
  const k = newCampaign({id: 'm', seed: 2}); set(k, 'lithia', v); const p = provisions(k, S('lithia'));
  assert.deepEqual([p.recruits, p.food], [n, meals], `mood ${v}`);
}
c = newCampaign({id: 'w15', seed: 5}); at(c, 'vrisi'); c.stash = {ak74: 9};
const quote = v => (set(c, 'vrisi', v), barterQuote(c, S('vrisi'), {offer: {ak74: 9}, take: {medkit: 2}}).cost);
assert.ok(quote(70) < quote(50), 'a better price'); barter(c, S('vrisi'), {offer: {ak74: 1}, take: {medkit: 1}});
const once = moodValue(c, S('vrisi')); assert.equal(once, 50 + MOOD.trade); barter(c, S('vrisi'), {offer: {ak74: 1}, take: {smoke: 1}}); assert.equal(moodValue(c, S('vrisi')), once, 'once a week');

// a freed town and the fort trade as a free village does (W66); held, shut or the camp: no trade
for (const id of ['agia-marina', 'fort-orion', 'kastro', 'myrtia']) {
  const k = newCampaign({id: 'm', seed: 2}); k.stash = {ak74: 9}; at(k, id); assert.equal(villageAvailable(k, S(id)), false, `${id}, held`);
  k.world.settlements[id] = {owner: 'resistance'}; set(k, id, 50); assert.equal(villageAvailable(k, S(id)), true, id);
  const n = villageStock(k, S(id)).medkit; assert.equal(n, 2, 'the stock of a free place'); barter(k, S(id), {offer: {ak74: 1}, take: {medkit: 1}});
  assert.equal(k.stash.medkit, 1); assert.equal(villageStock(reload(k), S(id)).medkit, n - 1); assert.equal(moodValue(k, S(id)), 50 + MOOD.trade); assert.ok(persuasion(k, S(id), 'recruit').die > 0);
  set(k, id, 5); assert.equal(villageAvailable(k, S(id)), false, `${id}, shut`);
}
at(c, 'oros-camp'); assert.equal(villageAvailable(c, S('oros-camp')), false); at(c, 'vrisi');

// everybody speaks for their own place, and of what happened there (W74): all different, one person each, a face in the folder
const said = Object.entries(VOICES).flatMap(([, V]) => [V.who, V.open, V.freed, V.again, V.afraid, V.with, V.dead('Ana')]);
assert.equal(new Set(said).size, said.length); assert.ok(said.every(t => t.length <= 100), said.filter(t => t.length > 100).join());
for (const s of SETTLEMENTS) if (s.kind !== 'camp') assert.ok(VOICES[s.id] && fs.existsSync(new URL(`../../../island/assets/textures/people/${s.id}.webp`, import.meta.url)), s.id);
{
  const k = newCampaign({id: 'm', seed: 2}), M = S('myrtia'), V = VOICES.myrtia, line = () => voiceLine(k, M);
  fight(k, 'myrtia', done); assert.equal(line(), V.freed); k.world.clock.day += 7; set(k, 'myrtia', 50); assert.equal(line(), V.open);
  set(k, 'myrtia', 65); assert.equal(line(), V.with); set(k, 'myrtia', 25); assert.equal(line(), V.afraid); k.world.settlements.myrtia.mood.freed = true;
  Object.assign(k.world.settlements.myrtia, {owner: 'invader', garrison: 10, militia: 0}); k.world.parties = []; set(k, 'myrtia', 50); k.world.settlements.myrtia.mood.freed = true;
  fight(k, 'myrtia', done); assert.equal(line(), V.again); (k.band.fallen ||= []).push({id: 'x', name: 'Toma', home: 'myrtia', day: k.world.clock.day}); assert.equal(line(), V.dead('Toma'));
}

// among people who are with it the band is hard to find, and they say who passes
const w = createWorld(c), seen = w.spotted(); set(c, 'vrisi', 65); assert.equal(w.spotted(), seen * MOOD.hides);
const near = {x: S('vrisi').x + 100, z: S('vrisi').z}; assert.ok(isKnown(c, 'raiders', near)); set(c, 'vrisi', 50); assert.ok(!isKnown(c, 'raiders', near));

// freed, and everybody hears of it, once; held; lost; fallen with nobody there
c = newCampaign({id: 'w15', seed: 5}); f = fight(c, 'myrtia', done);
assert.match(f.people, /Myrtia is with you\./); assert.equal(moodValue(c, V), MOOD.start.neutral + MOOD.news);
const m0 = moodValue(c, S('myrtia'));
Object.assign(c.world.settlements.myrtia, {counterAt: 0}); c.world.party = {x: -240, z: -190};
stepTerritory(c, {dt: 0.1}); c.world.counterattacks.myrtia.state = 'besieging'; c.world.counterattacks.myrtia.arrived = 0; stepTerritory(c, {dt: 0.1});
assert.equal(ownerOf(c, S('myrtia')), 'invader'); assert.equal(moodValue(c, S('myrtia')), m0 + MOOD.abandoned);

// one of theirs dies: they cool, until the band comes to say so
c = newCampaign({id: 'w15', seed: 5}); const v0 = moodValue(c, S('vrisi'));
f = fight(c, 'myrtia', {...done, fallen: [{id: 'mila', name: 'Mila', how: 'left'}]});
assert.match(f.people, /Vrisi does not know about Mila yet\. Go there and tell them\./);
{ // several dead from several places: one line
  const two = newCampaign({id: 'w15b', seed: 5}), g = fight(two, 'myrtia', {...done, fallen: ['mila', 'ivana'].map(id => ({id, name: id[0].toUpperCase() + id.slice(1), how: 'left'}))});
  assert.match(g.people, /Their homes do not know yet: Vrisi about Mila, Lithia about Ivana\. Go there and tell them\./); assert.equal(g.people.match(/tell them/g).length, 1);
}
const cold = moodValue(c, S('vrisi')); assert.ok(cold < v0); c = reload(c);
assert.deepEqual(stepMoods(c, {x: 0, z: 0}), []); const told = stepMoods(c, at(c, 'vrisi'));
assert.match(told[0].text, /^You tell Vrisi how Mila died\./); assert.equal(moodValue(c, S('vrisi')), cold + MOOD.told); assert.deepEqual(stepMoods(c, S('vrisi')), [], 'once');

// a village nobody holds rises by itself, and only once
set(c, 'pelekas', 90); const rose = stepTerritory(c, {dt: 0.1, party: {x: 0, z: 0}});
assert.deepEqual(rose.map(e => [e.kind, e.target]), [['rose', 'pelekas']]); assert.equal(ownerOf(c, V), 'resistance'); assert.ok(c.world.settlements.pelekas.counterAt > 48);
assert.equal(provisions(c, V).recruits, 3); assert.deepEqual(stepTerritory(c, {dt: 0.1}), []);

// an occupied place that is ready: its militia stands aside, two of its people come along, and left without them it is worse than before
c = newCampaign({id: 'w15', seed: 5}); set(c, 'myrtia', 80); assert.ok(willRise(c, S('myrtia')));
assert.match(peopleLines(c, 'myrtia', S('myrtia'))[0], /ready to rise.*two of its people will fight beside you/);
assert.equal(settlementSource(S('myrtia'), c).militia, 0);
const militia = S('myrtia').militia, k = reload(c);
f = fight(c, 'myrtia', {...left, losses: 2, fallen: [{id: 'from-myrtia-2', name: 'Goran', how: 'left'}]});
assert.equal(f.op.mood, 'ready'); assert.deepEqual(f.op.volunteers.map(a => [a.id, a.from]), [['from-myrtia', 'Myrtia'], ['from-myrtia-2', 'Myrtia']]); assert.notEqual(f.op.volunteers[0].name, f.op.volunteers[1].name);
assert.equal(c.band.fallen.at(-1)?.home, 'myrtia', 'one of them who dies has a name on the beam'); assert.match(f.people, /^Myrtia rose with you, and you left without freeing it\./);
assert.equal(settlementSource(S('myrtia'), c).militia, militia, 'the militia is back');
f = fight(k, 'myrtia', done); assert.equal(ownerOf(k, S('myrtia')), 'resistance'); assert.match(f.people, /Myrtia is with you\./);
// Yantov never rises by itself (when it can be freed is not decided here)
set(k, 'kastro', 100); assert.equal(moodOf(k, S('kastro')), 'with'); assert.ok(!willRise(k, S('kastro')));

// W79: a free place that a column marches on is defended by its own people too, more of them the better its mood, and never by an occupied one's
c = newCampaign({id: 'w79', seed: 5}); c.world.settlements['agia-marina'] = {owner: 'resistance', garrison: 0, militia: 0, taken: 1};
for (const [v, n] of [[5, 0], [30, 0], [50, 1], [65, 3], [90, 4]]) {
  set(c, 'agia-marina', v); const L = defenders(c, 'agia-marina');
  assert.equal(L.length, n, `mood ${v}`); assert.equal(new Set(L.map(a => a.name)).size, n); assert.ok(L.every(a => a.from === 'Marezha' && !Object.values(c.band.fighters).some(f => f.name === a.name)));
  assert.match(defendersLine(c, 'agia-marina'), n ? /^Marezha .*\. .+ will fight beside you\.$/ : /Nobody there will fight beside you\.$/);
}
assert.deepEqual(defenders(c, 'agia-marina'), defenders(reload(c), 'agia-marina'), 'the panel and the raid name the same people');
c.world.counterattacks['agia-marina'] = {id: 'retake-agia-marina', target: 'agia-marina', state: 'besieging', strength: 14, day: 2};
assert.ok(counterSource(c, 'retake-agia-marina'));
f = fight(c, 'retake-agia-marina', {outcome: 'extracted', defence: 'held', fallen: [{id: 'from-agia-marina-2', name: 'x', how: 'left'}]}, {where: {x: S('agia-marina').x, z: S('agia-marina').z}});
assert.deepEqual([f.op.defend, f.op.volunteers.length], ['Marezha', 4]); assert.equal(c.band.fallen.at(-1)?.home, 'agia-marina', 'and who dies defending home is remembered');
set(c, 'myrtia', 90); assert.equal(defenders(c, 'myrtia').length, 0);
console.log('island moods, rules: ok');
if (process.env.RULES) process.exit(0);

const root = process.argv[2] || 'dist', shots = process.env.SHOT_DIR || '', KEY = 'loya-campaign-v1', errs = [];
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
try {
  // the save: Velekha shut, Myrtia ready to rise, Marezha afraid, Vrisi with the band; a raid on Marezha just left it standing
  c = newCampaign({id: 'w15', seed: 5}); c.world.openingSeen = true;
  set(c, 'pelekas', 8); set(c, 'myrtia', 80); set(c, 'vrisi', 70); set(c, 'agia-marina', 30);
  const s = at(c, 'agia-marina'); deploy(c, {...encounterFor(c, 'agia-marina', settlementSource(s, c)), at: {x: s.x, z: s.z}}); c.deployment.entered = true;
  const pg = await b.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: shots ? 2 : 1}); pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(([k, v, r]) => { if (!sessionStorage.getItem('in')) { sessionStorage.setItem('in', 1); localStorage.setItem(k, v); localStorage.setItem('loya-result', r); } }, [KEY, JSON.stringify(c), JSON.stringify({opId: c.deployment.id, kills: 3, xp: 40, items: [], ...left})]);
  await pg.goto(`http://localhost:${srv.address().port}/island.html`, {timeout: 90000});
  await pg.waitForFunction(() => window.PARP_MAP?.campaign && document.querySelector('#raid-report'), null, {timeout: 90000});
  assert.match(await pg.locator('#raid-report').textContent(), /The people.*Marezha/);
  if (shots) await pg.screenshot({path: path.join(shots, 'moods-report.png')});
  const names = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('.plate-town')].map(e => [e.querySelector('.tname').textContent, e.querySelector('.tmood')?.textContent])));
  assert.equal(names.Velekha, 'Doors shut'); assert.equal(names['Station Myrtia'], 'Ready to rise'); assert.equal(names.Vrisi, 'With you'); assert.equal(names.Lithia, ''); assert.equal(names['Oros Camp'], '');
  await pg.click('#raid-report-close'); await pg.keyboard.press('p');
  assert.equal(await pg.locator('#town-moods li').count(), 8); assert.match(await pg.locator('#town-moods').textContent(), /Velekha Doors shut.*/);
  if (shots) { await pg.locator('#town-moods').scrollIntoViewIfNeeded(); await pg.waitForTimeout(800); await pg.screenshot({path: path.join(shots, 'moods-panel.png')}); }
  await pg.keyboard.press('Escape');
  // before the attack on Myrtia
  await pg.evaluate(async () => { const {byId} = await import('pp/map/island.js'), {settlementSource} = await import('pp/shared/campaign/contacts.js'), M = window.PARP_MAP, s = byId('myrtia'), t = M.travel; Object.assign(t.party, {x: s.x, z: s.z, route: null}); (M.campaign.showEncounter)({id: 'myrtia', source: settlementSource(s, t.campaign), at: {x: s.x, z: s.z}}); });
  assert.match(await pg.locator('.encounter .enc-people').first().textContent(), /Myrtia is ready to rise/);
  if (shots) { await pg.waitForTimeout(800); await pg.screenshot({path: path.join(shots, 'moods-encounter.png')}); }
  assert.deepEqual(errs, []);
  console.log('island moods, page: ok');
} finally { await b.close(); srv.close(); }
