// Saves to go back to, and losing the campaign (23 Dec 2026). First the rules on a pretend storage: what is kept, how many, a full storage, going
// back, two tabs; the camp that falls once and twice. Then the real page, headless and muted: a save of one's own, going back and forth, the
// screen of a lost war, and a new campaign that can be undone. Usage: python3 build.py; node tools/dev/island/test-saves.mjs [dist]. RULES=1: no page.
import {KEY, late, report} from './island-saves.mjs';
import {createRequire} from 'node:module'; import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const {createStore} = await import('pp/shared/campaign/store.js');
const {normalize, newCampaign} = await import('pp/shared/campaign/state.js');
const {keepSave, savesIn, saveText, dropSave, dayKept, OWN, KEEP, saveWhen, saveLine} = await import('pp/loya/saves.js');
const {overrun} = await import('pp/shared/campaign/defence.js');
const {defeatText} = await import('pp/loya/defeat.js');
const {campStakes} = await import('pp/loya/camp.js');
const {SETTLEMENTS, byId} = await import('pp/map/island.js');

function storage(room = Infinity) {
  const m = new Map(), s = {room, m, getItem: k => m.get(k) ?? null, removeItem: k => void m.delete(k), setItem(k, v) {
    if ([...m].reduce((n, [q, t]) => n + (q === k ? 0 : t.length), 0) + v.length > s.room) throw new Error('QuotaExceededError'); m.set(k, v); }};
  return s;
}
const about = {fighters: 12, freed: 2}, keep = (s, c, kind, now, name = kind) => keepSave(s, c, {kind, name, about, now});
{ // how many of each
  const s = storage(), c = late();
  for (let i = 0; i < 9; i++) (c.world.clock.day = 20 + i), keep(s, c, 'raid', i), keep(s, c, 'day', i), keep(s, c, 'own', i);
  const n = k => savesIn(s).filter(x => x.kind === k).map(x => x.day);
  assert.deepEqual([n('raid'), n('day'), n('own')], [[28, 27, 26], [28, 27, 26, 25, 24], [25, 24, 23, 22, 21, 20]]);
  assert.equal(s.m.size, 1 + KEEP.raid + KEEP.day + OWN, 'nothing is left lying about');
  assert.equal(dayKept(s, c), true); c.world.clock.day++; assert.equal(dayKept(s, c), false);
  const own = savesIn(s).find(x => x.kind === 'own'); assert.equal(dropSave(s, own.id), true); assert.equal(saveText(s, own.id), null); assert.equal(n('own').length, 5); assert.ok(keep(s, c, 'own', 99));
  assert.equal(`${saveWhen(own)} ${saveLine({...own, name: 'Before the raid on Marezha', freed: 1})}`, 'Day 25, 10:00 Before the raid on Marezha. 12 fighters, 1 place freed.');
  s.m.set(`${KEY}-saves`, 'x'); assert.deepEqual(savesIn(s), []); s.m.set(`${KEY}-saves`, '[1, {"id":"q"}]'); assert.deepEqual(savesIn(s), []); assert.ok(keep(s, c, 'own', 100));
  c.lost = {day: 1, hour: 1, camp: null}; assert.equal(keep(s, c, 'raid', 101), null, 'a lost war is no save');
}
{ // full: the campaign first, then the player's own; what the game kept by itself makes room
  const s = storage(), c = normalize(JSON.stringify(late())), st = createStore(s); st.save(c);
  for (let i = 0; i < 3; i++) keep(s, c, 'raid', i), keep(s, c, 'own', 10 + i);
  s.room = [...s.m].reduce((n, [, t]) => n + t.length, 0) + 100;
  c.log.push({kind: 'rumour', text: 'x'.repeat(4000), day: 1, hour: 1, seq: 999});
  assert.equal(st.save(c), true); assert.equal(JSON.parse(s.m.get(KEY)).log.at(-1).text.length, 4000);
  assert.equal(savesIn(s).filter(x => x.kind === 'own').length, 3); assert.ok(savesIn(s).filter(x => x.kind === 'raid').length < 3);
  const none = storage(500); assert.equal(keep(none, c, 'own', 1), null); assert.equal(none.m.size, 0);
}
{ // going back: a revision on, so no other tab and not this page writes over it
  const s = storage(), st = createStore(s), c = normalize(JSON.stringify(late())); st.save(c); const e = keep(s, c, 'raid', 1);
  c.world.clock.day = 30; st.save(c); st.save(c);
  const other = createStore(s), oc = other.load().campaign;
  assert.equal(st.goBack('broken'), false); assert.equal(st.stale, false); assert.equal(st.goBack(saveText(s, e.id)), true);
  assert.equal(st.save(c), false); assert.equal(other.save(oc), false); const n = createStore(s), b = n.load().campaign; assert.equal(b.world.clock.day, 12); assert.equal(n.save(b), true);
}
{ // the camp: once a setback and a warning, twice the end
  const c = normalize(JSON.stringify(late())); assert.equal(c.world.campsLost, 0); overrun(c, SETTLEMENTS); assert.deepEqual([c.world.campsLost, c.lost], [1, undefined]);
  assert.match(campStakes(c, byId(c.world.camp.id)), /If this one falls, the war is lost\.$/);
  const d = normalize(JSON.stringify(c)); assert.equal(d.world.campsLost, 1); const old = JSON.parse(JSON.stringify(c)); delete old.world.campsLost; assert.equal(normalize(JSON.stringify(old)).world.campsLost, 1, 'an older save: from its log');
  const at = d.world.camp.id; overrun(d, SETTLEMENTS, {away: true}); assert.equal(d.lost.camp, at); assert.deepEqual(normalize(JSON.stringify(d)).lost, d.lost);
  assert.match(defeatText(d, 2).text.join(' '), /overran the camp at \S+.*second camp.*earlier save/); assert.match(defeatText(d, 0).text.join(' '), /no earlier save/);
  assert.equal(newCampaign({}).lost, undefined);
}
console.log('saves, the rules: ok');
if (process.env.RULES) process.exit(0);

const {chromium} = createRequire(import.meta.url)('playwright');
const root = path.resolve(process.argv[2] || 'dist'), T = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm'};
const srv = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(q.url.split('?')[0])), (e, d) => (e ? r.writeHead(404) : r.writeHead(200, {'content-type': T[path.extname(q.url.split('?')[0])] || 'application/octet-stream'}), r.end(d))));
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}), errs = [];
const url = `http://127.0.0.1:${srv.address().port}/island.html`;
const ready = p => p.waitForFunction(() => window.PARP_MAP?.campaign && document.querySelector('#loading').hidden, null, {timeout: 90000});
const day = p => p.evaluate(() => PARP_MAP.travel.campaign.world.clock.day), rescue = p => p.locator('.save-rescue');
const set = (p, d) => p.evaluate(d => { PARP_MAP.travel.campaign.world.clock.day = d; PARP_MAP.travel.save(); }, d);
/** A press that loads the page again. */
const press = async (p, name) => { await Promise.all([p.waitForEvent('framenavigated'), rescue(p).getByRole('button', {name}).first().click()]); await p.waitForFunction(() => !document.querySelector('.save-rescue')); await ready(p); };
try {
  const cx = await b.newContext({viewport: {width: 1280, height: 720}}), p = await cx.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(([k, c]) => location.protocol === 'about:' || localStorage.getItem(k) || localStorage.setItem(k, c), [KEY, JSON.stringify(late())]);
  await p.goto(url); await ready(p); await p.evaluate(() => (PARP_MAP.setSpeed(0), PARP_MAP.travel.save()));
  await p.keyboard.press('p'); assert.match(await p.locator('.loya-saves').innerText(), /Day 12, 10:00\s+Start of day 12\. 12 fighters/i);
  await p.click('#save-keep'); assert.match(await p.locator('.loya-saves li').first().innerText(), /Saved by you/); assert.equal(await p.evaluate(() => document.activeElement.id), 'save-keep');
  await p.keyboard.press('Escape'); await set(p, 15); await p.keyboard.press('p');
  await p.locator('.loya-saves li', {hasText: 'Saved by you'}).locator('.save-back').click(); assert.match(await rescue(p).innerText(), /go back to day 12, 10:00\?[\s\S]*on day 15/i);
  assert.match(await p.evaluate(() => document.activeElement.textContent), /^Stay on day 15/); await p.keyboard.press('Enter'); assert.equal(await rescue(p).count(), 0); assert.equal(await day(p), 15);
  await p.evaluate(() => localStorage.setItem('loya-op', '{}')); await p.locator('.loya-saves li', {hasText: 'Saved by you'}).locator('.save-back').click(); await press(p, 'Go back');
  assert.equal(await day(p), 12); assert.equal(await p.evaluate(() => localStorage.getItem('loya-op')), null);
  await p.evaluate(() => PARP_MAP.setSpeed(0)); await p.keyboard.press('p'); assert.match(await p.locator('.loya-saves').innerText(), /Day 15, 10:00\s+Before you went back/i); await p.keyboard.press('Escape');
  // lost while the map runs: the screen, again after a reload, and back to the newest save
  await p.evaluate(async () => { const {overrun} = await import('pp/shared/campaign/defence.js'), {SETTLEMENTS} = await import('pp/map/island.js'), c = PARP_MAP.travel.campaign; overrun(c, SETTLEMENTS, {away: true}); overrun(c, SETTLEMENTS, {away: true}); PARP_MAP.travel.save(); });
  await p.waitForSelector('.save-rescue'); assert.match(await rescue(p).innerText(), /the war is lost[\s\S]*second camp/i); if (process.env.SHOT_DIR) await p.screenshot({path: path.join(process.env.SHOT_DIR, 'lost.png')});
  const kept = await p.evaluate(k => localStorage.getItem(`${k}-saves`), KEY);
  await p.reload(); await ready(p); await p.waitForSelector('.save-rescue'); assert.equal(await rescue(p).count(), 1); assert.equal(await p.evaluate(k => localStorage.getItem(`${k}-saves`), KEY), kept);
  await press(p, /^Go back to day 15/); assert.equal(await day(p), 15); assert.equal(await p.evaluate(() => PARP_MAP.travel.campaign.lost ?? null), null);
  // a new campaign keeps the old one
  await p.goto('about:blank'); await p.goto(`${url}#start-over`); await p.waitForSelector('.save-rescue'); await rescue(p).getByRole('button', {name: 'Start a new campaign'}).click(); await ready(p); assert.equal(await day(p), 1);
  assert.match(await p.evaluate(k => localStorage.getItem(`${k}-saves`), KEY), /"name":"Before the new campaign","day":15/);
  // a damaged save without its copy: the saves are offered
  await p.goto('about:blank'); const q = await cx.newPage(); q.on('pageerror', e => errs.push(e.message)); await q.addInitScript(k => { if (location.protocol !== 'about:' && !sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem(k, '{"ver'); localStorage.removeItem(`${k}-good`); } }, KEY);
  await q.goto(url); await q.waitForSelector('.save-rescue'); assert.match(await rescue(q).innerText(), /no good copy[\s\S]*earlier save/); await rescue(q).getByRole('button', {name: /^Go back to day 15/}).first().click(); await ready(q); assert.equal(await day(q), 15);
  // before a raid
  await q.evaluate(() => PARP_MAP.setSpeed(0)); await q.evaluate(async () => { const {SETTLEMENTS} = await import('pp/map/island.js'), {ownerOf} = await import('pp/shared/campaign/contacts.js'), s = SETTLEMENTS.find(s => s.id !== 'kastro' && ownerOf(PARP_MAP.travel.campaign, s) === 'invader'); Object.assign(PARP_MAP.travel.party, {x: s.x, z: s.z, route: null}); PARP_MAP.travel.place(); });
  await q.waitForSelector('.encounter:not([hidden]) #enc-attack:not([disabled])'); await Promise.all([q.waitForEvent('framenavigated'), q.click('#enc-attack')]);
  assert.match(await q.evaluate(k => localStorage.getItem(`${k}-saves`), KEY), /"kind":"raid","name":"Before the raid on [A-Z][^"]+"/);
  assert.deepEqual(errs, []); console.log('saves, the page: ok');
} catch (e) { console.log('FAIL', e.stack, errs); process.exitCode = 1; }
await b.close(); srv.close();
