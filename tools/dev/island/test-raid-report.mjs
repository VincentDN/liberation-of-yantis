// LoYa W33: back from a raid the island says what it changed. The rules (place, losses, loot, wounded, the occupier's next move) run on the
// island's own modules; then the real page shows the card, keeps it over a pause, keeps it inside the window between the side columns at every
// size, closes it with Escape and leaves it in the field log after a reload. Usage: python3 build.py; node tools/dev/island/test-raid-report.mjs
// [dist]   SHOT_DIR=dir writes PNGs (SHOT_DPR=2: sharper, slow).
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2] || 'dist', shots = process.env.SHOT_DIR || '', KEY = 'loya-campaign-v1';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const U = `http://localhost:${srv.address().port}`, errs = [];
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const ready = pg => pg.waitForFunction(k => window.PARP_MAP?.campaign && localStorage.getItem(k), KEY, {timeout: 90000});
try {
  const pg = await b.newPage({viewport: {width: 1280, height: 720}}); pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(`${U}/island.html#new`, {timeout: 90000}); await ready(pg);
  const out = await pg.evaluate(async k => {
    const [B, E, C, I, W, J] = await Promise.all(['loya/bridge.js', 'shared/campaign/encounter.js', 'shared/campaign/contacts.js', 'map/island.js', 'loya/raid-report.js', 'shared/campaign/journal.js'].map(m => import('pp/' + m)));
    const base = JSON.parse(localStorage.getItem(k)), R = {};
    /** One operation settled as the map settles it: {title, their, taken, wounded, next, ...}. */
    function fight(id, result, {edit = null, intent = 'capture', source = null, at = null} = {}) {
      const c = structuredClone(base), s = I.byId(id); if (edit) edit(c);
      const e = C.encounterFor(c, id, source || (s ? C.settlementSource(s, c) : C.sourceFor(c, id))); if (e.variant.settlement) e.variant.settlement.intent = intent;
      E.deploy(c, {...e, at: at || (s ? {x: s.x, z: s.z} : {x: 60, z: 60})}); c.deployment.entered = true;
      if (result) { localStorage.setItem('loya-result', JSON.stringify({opId: c.deployment.id, kills: 0, xp: 10, items: [], ...result})); B.takeResult(c); localStorage.removeItem('loya-result'); }
      E.settleAbandoned(c);
      const was = W.lookBefore(c), lines = C.readResults(c, {}, {settlements: I.SETTLEMENTS}), r = W.raidReport(c, was, {lead: B.takeReport(), line: lines.at(-1)}), row = l => r.rows.find(([a]) => a === l)?.[1] ?? null;
      return {title: r.title, note: r.note, their: row('Their losses'), taken: row('Taken'), wounded: row('Wounded'), xp: row('Experience'), extras: row('Extras'), felt: row('On the island'), next: row('What they do next'), log: J.journalEntry(c.log.filter(x => x.kind === 'result').at(-1)).text, again: W.raidReport(c, W.lookBefore(c))};
    }
    const left = {outcome: 'extracted', objective: {done: false}}, done = {outcome: 'extracted', objective: {done: true}}, gun = (id, cat) => ({id, name: id, kind: 'weapon', cat, value: 4900}), heat = n => c => { c.world.heat = n; };
    R.raid = fight('myrtia', {...left, losses: 10, kills: 4, xp: 160, rounds: {ammo_rifle: 45, ammo_shotgun: 1, junk: 5}, spoils: [{id: 'armor_t2', name: 'x', kind: 'armor', value: 1}, gun('w_ak47', 'ar'), {id: 'loot_x', name: 'Watch', kind: 'loot', value: 9000}], allies: {mila: {down: true, kills: 1}}});
    R.free = fight('myrtia', {...done, losses: 9, extras: [{id: 'radio', done: true, xp: 40}, {id: 'armour', kind: 'apc', done: false, xp: 0}, {id: 'home', done: true, xp: 40}, {id: 'nonsense', done: true}]});
    R.felt = fight('myrtia', {...left, losses: 3, kills: 3, alarm: false, extras: [{id: 'radio', done: true, xp: 40}, {id: 'armour', kind: 'halftrack', done: true, xp: 40}]});
    R.supply = fight('myrtia', {...done, losses: 4}, {intent: 'raid'});
    // the last place falls while a column is on its way to the camp: the hunt is over with it (W99)
    const last = c => { for (const q of I.SETTLEMENTS) if (q.id !== 'myrtia') c.world.settlements[q.id] = {owner: 'resistance', garrison: 0, militia: 4}; c.world.campHunt = {state: 'marching', clues: 100, told: 3, read: 0, quiet: 0, by: 'raiders', target: 'oros-camp', x: 60, z: 60, found: 1, at: 2, drawn: true}; };
    R.last = fight('myrtia', {...done, losses: 9}, {edit: last}); R.notLast = fight('myrtia', {...left, losses: 1}, {edit: last});
    R.hot = fight('myrtia', {...left, losses: 1}, {edit: heat(60)});
    R.dead = fight('myrtia', {outcome: 'killed', objective: {done: false}, losses: 6, allies: {mila: {down: true, kills: 0}}});
    R.gone = fight('myrtia', null);
    R.post = fight('korfos-checkpoint', {...done, kills: 7}); R.postLeft = fight('korfos-checkpoint', {...left, kills: 3});
    R.convoy = fight('supply-convoy', {...done, kills: 5, cargo: [gun('w_ak47', 'ar')]}); R.convoyLeft = fight('supply-convoy', left);
    const camp = I.byId('oros-camp'), at = {x: camp.x, z: camp.z}, stash = c => { c.stash = {ak74: 7}; c.world.heat = 30; };
    R.camp = fight('raiders', {outcome: 'extracted', defence: 'held'}, {at, edit: stash}); R.campLost = fight('raiders', {outcome: 'killed', defence: 'fallen'}, {at, edit: stash});
    const taken = c => { c.world.settlements['agia-marina'] = {owner: 'resistance', garrison: 0, militia: 0, counterAt: 1}; c.world.counterattacks = {'agia-marina': {id: 'retake-agia-marina', target: 'agia-marina', from: 'fort-orion', strength: 17, x: 0, z: 0, state: 'besieging', arrived: 0}}; };
    const column = {name: 'x', kind: 'counterattack', level: 'hilltop', strength: 17, target: 'agia-marina'};
    R.held = fight('retake-agia-marina', {outcome: 'extracted', defence: 'held', kills: 9}, {edit: taken, source: column}); R.fallen = fight('retake-agia-marina', {outcome: 'extracted', defence: 'fallen'}, {edit: taken, source: column});
    R.marched = fight('myrtia', {...left}, {edit: taken});
    // a save for the page: the raid above, as the map leaves it when it opens the game
    const c = structuredClone(base), s = I.byId('myrtia'); c.world.openingSeen = true; c.world.party = {x: s.x, z: s.z};
    E.deploy(c, {...C.encounterFor(c, 'myrtia', C.settlementSource(s, c)), at: {x: s.x, z: s.z}}); c.deployment.entered = true; R.save = c;
    return R;
  }, KEY);
  await pg.close();
  const {save, ...told} = out; if (process.env.VERBOSE) console.log(JSON.stringify(told, null, 1));
  assert.equal(out.last.next, 'Nothing. Every place on the island is free.', 'nobody marches on the camp once the island is free'); assert.match(out.notLast.next, /is marching on /);
  assert.equal(out.raid.title, 'Station Myrtia still stands.'); assert.equal(out.raid.their, '10 dead, 6 left.');
  assert.equal(out.raid.taken, '1 AK-74, 1 Plate carrier, 45 rifle rounds, 1 buckshot shell, 1 thing to trade.', 'the guns first'); assert.equal(out.raid.wounded, 'Mila (fit in a day).'); assert.match(out.raid.xp, /^Lead rebel earned 160 XP and reached level 2\. 1 perk point/);
  assert.match(out.raid.next, /The fuel convoy will bring Station Myrtia new men\./); assert.doesNotMatch(out.raid.next, /raiding party/, 'heat 10: no hunters');
  assert.match(out.raid.log, /^Station Myrtia still stands\. 10 dead, 6 left\. Taken: 1 AK-74/); assert.equal(out.raid.again, null, 'said once');
  assert.equal(out.free.title, 'Station Myrtia is Myrtia again.'); assert.equal(out.free.their, '9 of 16 dead, the rest pulled out of Myrtia.'); assert.equal(out.free.wounded, 'Nobody.'); assert.equal(out.free.taken, 'Nothing.');
  assert.equal(out.free.extras, 'Their radio silenced, everyone brought home (80 XP). Not done: knock out the APC.'); assert.equal(out.raid.extras, null, 'an older result has none');
  assert.equal(out.felt.felt, 'The radio in Myrtia is silent: for a day it gets no new men and sends no column. The half-track you burnt is missing from the next fight there. They never raised the alarm: 4 heat instead of 10.');
  assert.doesNotMatch(out.felt.next, /new men/, 'the convoy brings nobody today'); assert.equal(out.free.felt, null, 'a freed place has nothing left to feel'); assert.equal(out.raid.felt, null);
  assert.match(out.free.next, /^They will march to take Myrtia back in about a day\./); assert.match(out.free.next, /They step up to active search\./);
  assert.equal(out.supply.title, 'Station Myrtia is raided. It is still theirs.'); assert.equal(out.supply.their, '4 dead, 12 left.');
  assert.match(out.hot.next, /^The raiding party and the Orion hunter column know where you fought and are coming\./);
  assert.equal(out.dead.taken, 'Nothing.'); assert.match(out.dead.wounded, /^Lead rebel \(fit in two days\), Mila \(fit in a day\)\.$/);
  assert.equal(out.gone.title, 'Station Myrtia still stands.'); assert.equal(out.gone.xp, null); assert.match(out.gone.wounded, /Lead rebel/);
  assert.equal(out.post.title, 'Checkpoint Khorava is gone. Khorava is free.'); assert.match(out.post.next, /take Khorava back in about three days/); assert.equal(out.postLeft.their, '3 down. They will be replaced.'); assert.equal(out.postLeft.next, 'No hunters are looking for you yet.');
  assert.equal(out.convoy.title, 'The supply convoy is broken.'); assert.equal(out.convoy.taken, "From the convoy's crates: 1 AK-74."); assert.match(out.convoy.next, /another convoy in two days/); assert.equal(out.convoyLeft.title, 'The supply convoy got away.');
  assert.equal(out.camp.title, 'Oros Camp held. The raiding party is broken.'); assert.equal(out.campLost.title, 'Oros Camp has fallen.'); assert.match(out.campLost.note, /3 items of the stash/);
  assert.equal(out.held.title, "Marezha held. The Occupier's column is broken."); assert.equal(out.held.their, '9 down.'); assert.equal(out.fallen.title, 'Marezha has fallen to the Occupier.');
  assert.match(out.marched.next, /A column is at the gates of Marezha\./);
  for (const r of Object.values(told)) assert.doesNotMatch(JSON.stringify(r), /undefined|NaN|\[object/);

  const p = await (await b.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: process.env.SHOT_DPR ? +process.env.SHOT_DPR : 1})).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(([k, c, r]) => { if (sessionStorage.getItem('in')) return; sessionStorage.setItem('in', 1); localStorage.setItem(k, JSON.stringify(c)); localStorage.setItem('loya-result', JSON.stringify(r)); },
    [KEY, save, {opId: save.deployment.id, outcome: 'extracted', objective: {done: false}, losses: 10, kills: 4, xp: 160, items: [], spoils: [{id: 'w_ak47', name: 'AK-47', kind: 'weapon', cat: 'ar', value: 4900}], allies: {mila: {down: true, kills: 1}}, heard: ['supply-convoy']}]);
  await p.goto(`${U}/island.html#result`, {timeout: 90000}); await ready(p); const card = p.locator('#raid-report'); await card.waitFor({timeout: 60000});
  assert.equal(await p.locator('#toast').isVisible(), false, 'not said twice');
  for (const [w, h] of [[1024, 640], [1280, 720], [1920, 1080], [2560, 1440], [3440, 1440]]) {
    await p.setViewportSize({width: w, height: h}); await p.waitForTimeout(400);
    const m = await p.evaluate(() => { const box = q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, c = document.querySelector('#raid-report'); return {card: box('#raid-report'), others: ['.command-panel', '.campaign-reports', '.timebar', '#campaign-play', '.loya-bar'].map(q => [q, box(q)]), scroll: c.scrollHeight - c.clientHeight}; });
    const [l, t, r, bt] = m.card; assert.ok(l >= 0 && t >= 0 && r <= w && bt <= h, `${w}: inside`); assert.ok(m.scroll <= 1, `${w}: all of it shows (${m.scroll})`);
    for (const [q, [ol, ot, or, ob]] of m.others) assert.ok(r <= ol || l >= or || bt <= ot || t >= ob, `${w}: clear of ${q}: ${m.card} / ${[ol, ot, or, ob]}`);
    if (shots) { await p.waitForTimeout(800); await p.screenshot({path: path.join(shots, `raid-report-${w}.png`)}); }
  }
  await p.keyboard.press('Escape'); assert.equal(await card.count(), 0, 'Escape closes it');
  await p.reload({timeout: 90000}); await ready(p); await p.waitForSelector('.journal-recent li');
  assert.equal(await card.count(), 0, 'a reload does not say it again'); assert.match(await p.locator('#campaign-journal').textContent(), /Station Myrtia still stands\. 10 dead, 6 left\. Taken: 1 AK-47 \(AK-74\)\. Wounded: Mila/);
  // a fight the map resolves itself (a fresh band, away from every contact) says the same above its recovery report
  await p.evaluate(k => localStorage.removeItem(k), KEY); await p.setViewportSize({width: 1280, height: 720});
  await p.goto(`${U}/island.html#new`); await p.reload({timeout: 90000}); await ready(p); await p.click('.opening-skip', {timeout: 15000}).catch(() => {});
  await p.evaluate(async () => { const C = await import('pp/shared/campaign/contacts.js'), c = PARP_MAP.travel.campaign;
    const armed = Object.values(c.band.fighters).map(f => f.kit).find(k => k?.primary?.mag?.rounds?.length); if (!armed) throw new Error('no fighter with a loaded gun');
    for (const f of Object.values(c.band.fighters)) { f.kit = structuredClone(armed); f.kit.primary.mag.rounds[0][1] = 60; } // enough rounds to be allowed to
    PARP_MAP.campaign.showEncounter({id: 'orion-patrol', source: C.sourceFor(c, 'orion-patrol'), at: {x: 60, z: 60}}); });
  assert.match(await p.locator('.encounter .enc-mission').textContent(), /^Patrol ambush · 24 enemies/); assert.match(await p.locator('.encounter').textContent(), /Ambush the patrol/); // W69
  await p.locator('#enc-auto').evaluate(x => x.disabled ? Promise.reject(new Error('auto-resolve refused')) : x.click()); const panel = p.locator('.encounter:not([hidden])'); await panel.locator('.enc-changed').waitFor();
  assert.match(await panel.locator('#enc-title').textContent(), /^Orion garrison patrol (is gone|still stands)\.$/); assert.match(await panel.locator('.enc-changed').textContent(), /Wounded.+What they do next.+/); assert.match(await panel.textContent(), /Combat recovery report/);
  assert.equal(await panel.evaluate(x => x.scrollTop), 0, 'the panel opens on what it changed');
  if (shots) await p.screenshot({path: path.join(shots, 'raid-report-auto.png')});
  assert.deepEqual(errs, []); console.log('island raid report: ok');
} finally { await b.close(); srv.close(); }
