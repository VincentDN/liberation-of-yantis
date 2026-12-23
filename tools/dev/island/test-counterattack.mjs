// Occupier counter-attacks on the island (Partisan's territory.js on LoYa's route), headless and muted: a freed place draws a column, the
// map says so (also after a rest), the defence goes to the game as "Defend <place>", a held place stays free, a lost one falls without its
// own panel opening at once, and a save made mid-march carries on. Usage: python3 build.py; node tools/dev/island/test-counterattack.mjs [dist]
// SHOT_DIR=dir writes PNGs.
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
  pg.said = []; await pg.exposeFunction('loyaSaid', t => pg.said.push(t));
  await pg.addInitScript(([k, c, r]) => {
    addEventListener('DOMContentLoaded', () => new MutationObserver(() => { const t = ['#toast', '#raid-report'].map(q => document.querySelector(q)?.textContent || '').join(' ').trim(); if (t && t !== window.lastSaid) window.loyaSaid(window.lastSaid = t); }).observe(document, {subtree: true, childList: true, characterData: true}));
    if (!c || sessionStorage.getItem('in')) return;
    sessionStorage.setItem('in', 1); localStorage.setItem(k, JSON.stringify(c)); if (r) localStorage.setItem('loya-result', JSON.stringify(r));
  }, [KEY, save, result]);
  await pg.goto(`${U}/island.html${save ? '' : '#new'}`, {timeout: 90000});
  await ready(pg);
  return pg;
}
const saved = pg => pg.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
const log = pg => pg.locator('#campaign-journal').textContent();
const heard = async (pg, re) => { for (let i = 0; i < 120 && !pg.said.some(t => re.test(t)); i++) await pg.waitForTimeout(500); assert.ok(pg.said.some(t => re.test(t)), `${re} in ${pg.said.join(' | ')}`); };
try {
  const p0 = await open(null), c = await saved(p0); await p0.close();
  c.world.openingSeen = true;
  // Marezha was freed a day ago; the band rests in Marezha itself
  Object.assign(c.world.settlements, {'agia-marina': {owner: 'resistance', garrison: 0, militia: 0, taken: 1, counterAt: 33}});
  c.world.clock = {day: 2, hour: 8.5, speed: 0};
  c.world.party = {x: -290, z: 0, route: null};

  // a day's rest: the column has set out, and the rest's own line does not hide it
  const p1 = await open(c);
  await p1.keyboard.press('p');
  await p1.getByRole('button', {name: 'Rest 12 h'}).click();
  await heard(p1, /^Rested 12 hours\. An Occupier column is marching to retake Marezha/);
  // the hours stay in view with whether the band can be there (W55), and the place is a click away
  await p1.waitForFunction(() => document.querySelector('.objective-relief').innerText, null, {timeout: 30000}).catch(() => {}); // the panel is written again once a second
  assert.match(await p1.locator('.objective-relief').innerText(), /^An Occupier column is marching to retake Marezha and gets there in about \d+ hours\. The band is there to meet it\.$/);
  await p1.keyboard.press('Escape');
  await p1.evaluate(() => PARP_MAP.travel.look(200, 150));
  await p1.getByRole('button', {name: 'Show Marezha'}).click();
  await p1.waitForFunction(() => { const r = [...document.querySelectorAll('.tname')].find(e => e.textContent === 'Marezha').getBoundingClientRect(); return r.width && r.left > 0 && r.right < innerWidth && r.top > 0 && r.bottom < innerHeight; }, null, {timeout: 60000});
  const mid = await saved(p1);
  assert.equal(mid.world.counterattacks['agia-marina'].state, 'marching');
  await p1.close();

  // the save made mid-march carries on: the siege opens the defence on the band's doorstep, and it goes to the game as one
  const p2 = await open(mid);
  assert.match(await log(p2), /orders to retake Marezha/);
  await p2.evaluate(() => { const m = window.PARP_MAP; m.campaign.world.skip(40); });
  await p2.waitForSelector('#enc-attack', {timeout: 60000});
  assert.match(await p2.locator('.encounter').innerText(), /Marezha counterattack[\s\S]*Town defence/i);
  assert.match(await p2.locator('.encounter').innerText(), /Marezha [^\n]*will fight beside you\./); // W79: its own people, by name, or nobody
  if (shots) await p2.screenshot({path: path.join(shots, 'defence-panel.png')});
  await p2.click('#enc-attack');
  await p2.waitForURL(/index\.html#loya-op/, {timeout: 60000});
  await p2.waitForSelector('#scr-loyaop .efc-lo-op', {timeout: 120000, state: 'attached'});
  await p2.waitForFunction(() => /Defend Marezha/i.test(document.querySelector('#scr-loyaop .efc-lo-op')?.textContent || ''), null, {timeout: 60000});
  if (shots) { await p2.waitForTimeout(6000); await p2.screenshot({path: path.join(shots, 'defend-card.png')}); }
  assert.doesNotMatch(await p2.locator('#scr-loyaop').textContent(), /Agia Marina/); // the region too goes by its true name
  const away = await saved(p2), d = away.deployment;
  // the game got the column man for man, and fights it as the town defence (98d)
  const got = await p2.evaluate(() => { const o = EFC.loya.op; return {people: o.volunteers.map(v => v.from), defend: o.defend, strength: o.strength, map: o.map, brief: efcLoyaBrief(o)}; });
  assert.deepEqual([got.defend, got.strength, got.map], ['Marezha', away.world.counterattacks['agia-marina'].strength, 'claudov']);
  assert.match(got.brief, /hold the square/); assert.deepEqual(got.people, ['Marezha', 'Marezha', 'Marezha']); // W79
  assert.equal(d.source, 'retake-agia-marina');
  await p2.close();

  // back from the raid: held, fallen with you, or fallen behind you (you got out with your loot: the place is theirs all the same)
  const HELD = /Marezha held\. The Occupier's column is broken\./, FELL = /Marezha has fallen to the Occupier\./;
  for (const [outcome, defence, owner, state, line] of [['extracted', 'held', 'resistance', 'defeated', HELD], ['killed', 'fallen', 'invader', 'retaken', FELL], ['extracted', 'fallen', 'invader', 'retaken', FELL]]) {
    const p = await open(away, {opId: d.id, outcome, defence, kills: 6, xp: 120, carriedValue: 0, items: []});
    await heard(p, line);
    const after = await saved(p);
    if (outcome === 'extracted') assert.equal(after.band.fighters[d.fighters[0]].wounded, false, 'the lead who got out is fit');
    assert.equal(after.world.settlements['agia-marina'].owner, owner);
    assert.equal(after.world.counterattacks['agia-marina'].state, state);
    assert.match(await log(p), line); assert.doesNotMatch(await log(p), /retake-/);
    await p.waitForTimeout(3000);
    assert.equal(await p.locator('#enc-title').isVisible(), false, `${outcome}: no panel opens at once`);
    assert.ok((await p.locator('.tname').allTextContents()).includes(owner === 'invader' ? 'Post Sirius' : 'Marezha'));
    if (shots) await p.screenshot({path: path.join(shots, `${outcome}-${defence}.png`)});
    await p.close();
  }
  assert.deepEqual(errs, []);
  console.log('island counter-attacks: ok');
} finally { await b.close(); srv.close(); }
