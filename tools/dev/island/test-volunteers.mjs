// Volunteers from freed places (W17), headless and muted: every place the player frees sends people, the map and the banner say which
// places, and each new fighter carries the place they come from; an older save and the villages keep working.
// Usage: python3 build.py; node tools/dev/island/test-volunteers.mjs [dist] ; SHOT_DIR=dir writes PNGs.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2] || 'dist', shots = process.env.SHOT_DIR || '';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const U = `http://localhost:${srv.address().port}`;
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const errs = [], KEY = 'loya-campaign-v1';
const ready = pg => pg.waitForFunction(k => window.PARP_MAP?.campaign && document.querySelectorAll('.tname').length >= 9 && localStorage.getItem(k), KEY, {timeout: 90000});
/** The island on a save (null: a fresh campaign), optionally with a raid result waiting. */
async function open(save, result = null) {
  const pg = await b.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: shots ? 2 : 1});
  pg.on('pageerror', e => errs.push(e.message));
  if (shots) await pg.addInitScript(() => { const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, ms >= 6000 ? ms * 20 : ms, ...a); }); // the banner stays for a slow headless frame
  pg.said = []; await pg.exposeFunction('loyaSaid', t => pg.said.push(t));
  await pg.addInitScript(([k, c, r]) => {
    addEventListener('DOMContentLoaded', () => new MutationObserver(() => { const t = document.querySelector('#toast')?.textContent; if (t && t !== window.lastSaid) window.loyaSaid(window.lastSaid = t); }).observe(document, {subtree: true, childList: true, characterData: true}));
    if (!c || sessionStorage.getItem('in')) return;
    sessionStorage.setItem('in', 1); localStorage.setItem(k, JSON.stringify(c)); if (r) localStorage.setItem('loya-result', JSON.stringify(r));
  }, [KEY, save, result]);
  await pg.goto(`${U}/island.html${save ? '' : '#new'}`, {timeout: 90000});
  await ready(pg);
  return pg;
}
const saved = pg => pg.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
const heard = async (pg, re) => { for (let i = 0; i < 120 && !pg.said.some(t => re.test(t)); i++) await pg.waitForTimeout(500); assert.ok(pg.said.some(t => re.test(t)), `${re} in ${pg.said.join(' | ')}`); };
const text = (pg, sel) => pg.locator(sel).textContent();
try {
  const p0 = await open(null), c = await saved(p0); await p0.close();
  c.world.openingSeen = true;
  const won = (id, x, z, seq) => ({day: 1, hour: 9, kind: 'result', encounter: id + '-1', source: id, intent: 'capture', outcome: 'won', level: 'compound', at: {x, z}, kills: 5, wounded: [], loot: 0, seq});
  const next = Math.max(0, ...c.log.map(e => e.seq || 0)) + 1;

  // Marezha is won while the band stands in it: the banner names the place, the band panel lists every free place with people waiting
  const c1 = structuredClone(c);
  c1.log.push(won('agia-marina', -290, 0, next));
  c1.world.party = {x: -290, z: 0, route: null};
  const p1 = await open(c1);
  await p1.waitForSelector('.loya-victory', {timeout: 30000});
  assert.equal(await text(p1, '.loya-victory-volunteers'), 'Volunteers are waiting in Marezha.');
  if (shots) await p1.screenshot({path: path.join(shots, 'volunteers-banner.png')});
  await p1.keyboard.press('p'); await p1.waitForSelector('#village-recruit');
  assert.equal(await text(p1, '#volunteers-waiting'), 'Volunteers waiting this week: Marezha 3 · Lithia 2 · Vrisi 2. Go there to welcome them.');
  assert.match(await text(p1, '#village-services'), /Marezha: the town.*3 volunteers from Marezha and 5 meals remain/);
  assert.equal(await text(p1, '#village-talk'), 'Talk to the town representative'); assert.equal(await p1.locator('#village-barter').count(), 1, 'a freed town trades (W66)');

  if (shots) { await p1.locator('#village-recruit').scrollIntoViewIfNeeded(); await p1.evaluate(() => document.querySelector('.loya-victory').remove()); await p1.waitForTimeout(1000); await p1.screenshot({path: path.join(shots, 'volunteers-panel.png')}); }

  // all three join (a place just freed is with you, W15); the place is empty for the week, and each fighter carries it
  await p1.click('#village-recruit'); await heard(p1, /^[A-Z][a-z]+, of Marezha, joined the band\.$/);
  await p1.click('#village-recruit'); await p1.click('#village-recruit');
  await p1.waitForFunction(() => document.querySelector('#village-recruit').disabled);
  assert.doesNotMatch(await text(p1, '#volunteers-waiting'), /Marezha/);
  const s1 = await saved(p1), joined = Object.entries(s1.band.fighters).filter(([, f]) => f.home === 'agia-marina' && f.joined > 0); // Lena, a founder, is from there too
  assert.equal(joined.length, 3); assert.equal(s1.world.settlements['agia-marina'].provisions.food, 2);
  for (const [id, f] of joined) {
    assert.equal(f.homeName, 'Marezha');
    assert.match(await text(p1, `[data-squad="${id}"] .fighter-home`), /^From Marezha · joined on day 1$/);
  }
  assert.equal(await text(p1, '[data-squad="mila"] .fighter-home'), 'From Vrisi');
  assert.equal(await p1.locator('[data-squad="player"] .fighter-home').count(), 0);
  if (shots) {
    await p1.locator(`[data-squad="${joined[1][0]}"]`).scrollIntoViewIfNeeded(); await p1.waitForTimeout(1000); await p1.screenshot({path: path.join(shots, 'volunteers-cards.png')});
  }
  await p1.close();

  // the field log tells it, and a reload neither refills the place nor forgets anyone
  const p2 = await open(s1);
  assert.match(await text(p2, '#campaign-journal'), new RegExp(`${joined[0][0]}, of Marezha, joined the band\\.`));
  assert.deepEqual((await saved(p2)).world.settlements['agia-marina'].provisions, s1.world.settlements['agia-marina'].provisions);

  // the rules, on plain saves
  const rules = await p2.evaluate(async raw => {
    const {normalize} = await import('pp/shared/campaign/state.js'), V = await import('pp/shared/campaign/village.js'), {byId} = await import('pp/map/island.js'),
      T = await import('pp/shared/campaign/territory.js');
    const at = (c, id) => { const s = byId(id); c.world.party = {x: s.x, z: s.z}; return s; }, fails = f => { try { f(); return ''; } catch (e) { return e.message; } }, out = {};
    // an older save: Ghoravi freed this week, counted when a fort sent nobody
    let c = normalize(structuredClone(raw)); c.world.settlements['fort-orion'] = {owner: 'resistance', provisions: {week: 0, food: 3, recruits: 0}};
    out.old = {...T.provisions(c, at(c, 'fort-orion'))};
    out.oldHome = c.band.fighters[V.recruit(c, byId('fort-orion'))].homeName;
    // held and neutral places and the camp send nobody
    for (const id of ['kastro', 'korfos', 'oros-camp']) out[id] = [T.provisions(c, at(c, id)).recruits, fails(() => V.recruit(c, byId(id)))];
    // retaken: nobody waits there, the ones who joined stay; a village keeps two a week and no refill
    c.world.settlements['fort-orion'].owner = 'invader';
    out.retaken = [T.waitingVolunteers(c).map(p => p.id), Object.values(c.band.fighters).some(f => f.home === 'fort-orion')];
    const vrisi = at(c, 'vrisi'); V.recruit(c, vrisi); V.recruit(c, vrisi);
    out.vrisi = fails(() => V.recruit(c, vrisi)); c.world.clock.day = 8; out.vrisiNext = T.provisions(c, vrisi).recruits;
    // the band's limit holds everywhere
    c.world.settlements['fort-orion'].owner = 'resistance'; const fort = at(c, 'fort-orion');
    while (Object.keys(c.band.fighters).length < V.ROSTER_LIMIT) { Object.assign(T.provisions(c, fort), {recruits: 1, food: 1}); V.recruit(c, fort); }
    T.provisions(c, fort).recruits = 1; out.full = fails(() => V.recruit(c, fort));
    return out;
  }, c);
  assert.deepEqual(rules.old, {week: 0, food: 3, recruits: 3}); /* a place you freed is with you: three (W15) */ assert.equal(rules.oldHome, 'Ghoravi');
  for (const id of ['kastro', 'korfos', 'oros-camp']) assert.deepEqual(rules[id], [0, 'Go to a free place to welcome its volunteers.'], id);
  assert.deepEqual(rules.retaken, [['lithia', 'vrisi'], true]);
  assert.match(rules.vrisi, /No volunteers remain/); assert.equal(rules.vrisiNext, 2); assert.match(rules.full, /18 fighters/);
  assert.deepEqual(errs, []);
  console.log('island volunteers: ok', joined.map(([id]) => id).join(' '));
} finally { await b.close(); srv.close(); }
