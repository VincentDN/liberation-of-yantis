// W21 on the island: every place they hold offers "Scout it unarmed" by day; one fighter goes, three hours pass, nothing leaves
// the stash; what they saw is on the next raid's operation for three days; recognised, the town is on its guard and the hunters hear of it.
// Usage: python3 build.py; node tools/dev/island/test-scout.mjs [dist] [picture]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2] || 'dist', pic = process.argv[3], KEY = 'loya-campaign-v1';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(q.url.split('?')[0])), (e, d) => { r.writeHead(e ? 404 : 200, {'content-type': types[path.extname(q.url.split('?')[0])] || 'application/octet-stream'}); r.end(d); })); await new Promise(r => srv.listen(0, r));
const U = `http://localhost:${srv.address().port}`, b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}), errs = [];
const ready = pg => pg.waitForFunction(k => window.PARP_MAP?.campaign && localStorage.getItem(k), KEY, {timeout: 90000});
try {
  const pg = await b.newPage({viewport: {width: 1280, height: 720}}); pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(`${U}/island.html#new`, {timeout: 90000}); await ready(pg);
  const out = await pg.evaluate(async () => {
    const [B, E, C, S, J, I, R] = await Promise.all(['loya/bridge.js', 'shared/campaign/encounter.js', 'shared/campaign/contacts.js', 'loya/scout.js', 'shared/campaign/journal.js', 'map/island.js', 'loya/raid-report.js'].map(m => import('pp/' + m)));
    const base = JSON.parse(localStorage.getItem('loya-campaign-v1')), id = 'agia-marina', town = I.byId(id), O = {};
    base.world.clock.hour = 10; const enc = c => C.encounterFor(c, id, C.settlementSource(town, c));
    const walk = (c, result) => {
      const stash = JSON.stringify(c.stash), h = c.world.clock.hour, was = R.lookBefore(c); E.deploy(c, {...S.asScout(c, enc(c)), at: {x: town.x, z: town.z}}); const op = B.opFor(c), hours = c.world.clock.hour - h;
      if (result) { localStorage.setItem('loya-result', JSON.stringify({opId: c.deployment.id, kills: 0, xp: 50, items: [], spoils: [], ...result})); B.takeResult(c); } else { c.deployment.entered = true; E.withdraw(c, c.deployment.id); }
      const rec = JSON.stringify(c.record); E.settle(c); const said = B.takeReport(), card = S.scoutReport(c, was, said), lines = C.readResults(c, {}, {settlements: I.SETTLEMENTS}); localStorage.removeItem('loya-result'); B.takeResult(c);
      return {op, hours, sameStash: stash === JSON.stringify(c.stash), sameRecord: rec === JSON.stringify(c.record), card, lines, log: J.journalEntry(c.log.at(-1)), kinds: c.log.map(e => e.kind), heat: c.world.heat, st: c.world.settlements[id], hunters: c.world.hunters, wounded: Object.keys(c.band.fighters).filter(f => c.band.fighters[f].wounded)};
    };
    const raidOp = c => { const d = structuredClone(c); E.deploy(d, enc(d)); return B.opFor(d); };
    const c = structuredClone(base); O.before = raidOp(c).scouted ?? null;
    O.clean = walk(c, {outcome: 'extracted', scout: {seen: [0, 2, 2, 'x', 99], radio: true, ways: ['x2', 'constructor'], burnt: false}}); O.after = raidOp(c); O.owner = C.ownerOf(c, town);
    O.more = walk(c, {outcome: 'extracted', scout: {seen: [4], radio: false, ways: [], burnt: true}, kills: 2}); O.next = raidOp(c); O.bar = S.scoutBar(c, id); O.known = S.knownIn(c, id, O.more.op.rebel.id);
    C.passTime(c, 71); O.late = raidOp(c).scouted; C.passTime(c, 2); O.old = raidOp(c).scouted ?? null;
    const m = structuredClone(base); O.mines = walk(m, {outcome: 'extracted', scout: {seen: [1], radio: false, ways: [], mines: [2, 0, 0, 'x', 9], burnt: false}}); O.mines.next = raidOp(m).scouted; // W110: the minefields too
    walk(m, {outcome: 'extracted', scout: {seen: [], radio: false, ways: [], mines: [1], burnt: false}}); O.mines.both = raidOp(m).scouted.mines; O.mines.saved = (await import('pp/shared/campaign/save-check.js')).cleanSettlements(m.world.settlements, m)[id]?.scouted?.mines;
    O.caught = walk(structuredClone(base), {outcome: 'killed', scout: {seen: [1], radio: true, ways: ['x2'], burnt: true}});
    O.left = walk(structuredClone(base), null);
    // W44: every place they hold, and each district of Yantov on its own
    const D = await import('pp/loya/districts.js'); O.maps = {};
    for (const [sid, district] of [['agia-marina'], ['fort-orion'], ['myrtia'], ['korfos'], ...D.DISTRICTS.map(q => ['kastro', q.id])]) {
      const m = structuredClone(base), t = I.byId(sid); (m.world.settlements[sid] ||= {}).owner = 'invader'; if (sid === 'korfos') m.world.settlements[sid].garrison = 10;
      const make = q => { const e = C.encounterFor(m, sid, C.settlementSource(t, m)); if (q) e.variant.settlement.district = q; return {...e, at: {x: t.x, z: t.z}}; };
      E.deploy(m, S.asScout(m, make(district))); const op = B.opFor(m); localStorage.setItem('loya-result', JSON.stringify({opId: m.deployment.id, kills: 0, xp: 50, items: [], spoils: [], outcome: 'extracted', scout: {seen: [1], radio: false, ways: ['x2']}})); B.takeResult(m); E.settle(m);
      const next = q => { const k = structuredClone(m); E.deploy(k, make(q)); return B.opFor(k); }, own = next(district), other = district ? next(D.DISTRICTS.find(q => q.id !== district).id) : null;
      O.maps[district || sid] = {map: op.map, scout: op.scout, said: m.log.at(-1).text, own: [own.map, own.scouted], other: other && (other.scouted ?? null), can: S.canScout(sid), ways: !!S.SCOUT_WAYS[op.map]};
    }
    const n = structuredClone(base); n.world.clock.hour = 23; O.night = S.scoutBar(n, id); O.day = S.scoutBar(base, id); n.world.clock.hour = 12; O.noon = S.scoutBar(n, id);
    O.cover = [5, 25, 45, 65, 80].map(v => { const m = structuredClone(base); (m.world.settlements[id] ||= {}).mood = {v, at: m.world.clock.day * 24 + m.world.clock.hour}; const op = walk(m, {outcome: 'extracted', scout: {}}).op; return op.volunteers.length ? 'volunteers' : op.cover; });
    return O;
  });
  if (process.env.VERBOSE) console.log(JSON.stringify(out, null, 1));
  const op = out.clean.op;
  assert.equal(out.before, null); assert.ok(op.scout && op.free && op.map === 'claudov' && !op.night && op.squad === 1 && op.intent === null); assert.deepEqual([op.allies, op.volunteers, op.known, op.cover], [[], [], 0, 1]);
  assert.equal(out.clean.hours, 3); assert.ok(out.clean.sameStash && out.clean.sameRecord); assert.ok(!out.clean.kinds.includes('result')); assert.deepEqual(out.clean.lines, []); assert.equal(out.owner, 'invader', 'the town is still theirs');
  assert.deepEqual(out.after.scouted, {seen: [0, 2], radio: true, ways: ['x2']}); assert.ok(!out.after.scout); assert.match(out.clean.log.text, /walked through Marezha unarmed and saw 2 guard posts, their radio set and the rail tunnel\./); assert.match(out.clean.card.title, /walked through Marezha/); assert.deepEqual(out.clean.wounded, []);
  assert.deepEqual(out.next.scouted, {seen: [0, 2, 4], radio: true, ways: ['x2']}, 'two walks add up'); assert.equal(out.next.response, out.after.response + 1); assert.match(out.bar, /looking for one of you/); assert.equal(out.more.heat, out.clean.heat + 5); assert.ok(out.more.hunters.raiders.seen); assert.equal(out.known, 0.5); assert.equal(out.more.st.garrison, 18);
  assert.ok(out.late && !out.old, 'three days, no longer');
  assert.deepEqual(out.mines.next, {seen: [1], radio: false, ways: [], mines: [0, 2]}); assert.match(out.mines.log.text, /saw 1 guard post and 2 minefields\./); assert.deepEqual([out.mines.both, out.mines.saved], [[0, 1, 2], [0, 1, 2]]);
  assert.equal(out.caught.st.scouted, undefined); assert.match(out.caught.card.title, /was caught in Marezha/); assert.equal(out.caught.wounded.length, 1); assert.match(out.left.log.text, /turned back/); assert.ok(out.left.st === undefined || !out.left.st.scouted);
  assert.deepEqual(out.cover, [1.35, 1.1, 1, 0.75, 0.6], 'shut, afraid, watching, with you, ready');
  assert.match(out.night, /By day only/);
  assert.equal(Object.keys(out.maps).length, 11);
  for (const [k, m] of Object.entries(out.maps)) { assert.ok(m.scout && m.can && m.ways, k); assert.deepEqual(m.own, [m.map, {seen: [1], radio: false, ways: ['x2']}], k); assert.equal(m.other, null, 'one district says nothing of another'); assert.match(m.said, /saw 1 guard post and the /); }
  assert.match(out.maps.oldtown.said, /walked through Yantov Old Town unarmed and saw 1 guard post and the pier\./); assert.equal(out.maps.quarry.map, 'tephra'); assert.equal(out.maps['fort-orion'].map, 'claudov'); assert.match(out.maps['fort-orion'].said, /the north road\./, 'fought on the outpost map (94c)'); assert.equal(out.day, null); assert.equal(out.noon, null);

  // the real panel: the band stands before the town by day
  const save = await pg.evaluate(async k => { const {byId, SETTLEMENTS} = await import('pp/map/island.js'), t = byId('agia-marina'), c = JSON.parse(localStorage.getItem(k)); c.world.openingSeen = true; c.record.roadblock.won = 3; /* past the easy start, which has no mines */ for (const s of SETTLEMENTS.filter(s => s.faction === 'invader' && !['agia-marina', 'kastro'].includes(s.id)).slice(0, 4)) (c.world.settlements[s.id] ||= {}).owner = 'resistance'; c.world.clock = {...c.world.clock, day: 2, hour: 10}; c.world.party = {x: t.x, z: t.z}; return c; }, KEY);
  const p2 = await (await b.newContext()).newPage(); await p2.setViewportSize({width: 1280, height: 720}); p2.on('pageerror', e => errs.push(e.message));
  await p2.addInitScript(([k, c]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(c)); }, [KEY, save]);
  await p2.goto(`${U}/island.html`, {timeout: 90000}); await ready(p2);
  await p2.waitForSelector('#enc-scout', {timeout: 180000}).catch(async e => { console.error('no scout button:', await p2.evaluate(k => JSON.stringify({clock: JSON.parse(localStorage.getItem(k)).world.clock, page: document.body.innerText.slice(0, 1500)}), KEY)); throw e; });
  const t = await p2.$eval('.enc-scout', e => e.innerText); assert.match(t, /Scout it unarmed \(3 h\)/i); assert.ok(await p2.$eval('#enc-scout', e => !e.disabled));
  // W110: the panel says that mines are reported, when the raid would have them
  const mines = await p2.$eval('#enc-mines', e => e.textContent), ahead = await p2.evaluate(async k => { const [B, E, C, I, M] = await Promise.all(['loya/bridge.js', 'shared/campaign/encounter.js', 'shared/campaign/contacts.js', 'map/island.js', 'loya/minefields.js'].map(m => import('pp/' + m))), c = JSON.parse(localStorage.getItem(k)), t = I.byId('agia-marina'); E.deploy(c, C.encounterFor(c, t.id, C.settlementSource(t, c))); return M.minesAhead(B.opFor(c)) ? M.MINES_LINE : ''; }, KEY);
  console.log('mines line:', mines); assert.equal(mines, ahead); assert.match(mines, /^Mines are reported there\./);
  await p2.$eval('#enc-scout', e => e.scrollIntoView({block: 'center'})); if (pic) await p2.screenshot({path: pic, timeout: 120000});
  await p2.route('**/index.html*', r => r.fulfill({contentType: 'text/html', body: '<p>game'})); await p2.click('#enc-scout'); await p2.waitForURL(/index\.html#loya-op/, {timeout: 30000});
  const real = await p2.evaluate(() => JSON.parse(localStorage.getItem('loya-op'))); assert.ok(real.scout && real.free && real.region === 'agia-marina' && real.squad === 1 && !real.allies.length);
  assert.deepEqual(errs, []); console.log('test-scout ok');
} finally { await b.close(); srv.close(); }
