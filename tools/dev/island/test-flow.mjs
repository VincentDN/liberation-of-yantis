// LoYa campaign flow, headless and muted: island.html#new, intro skipped, the band marches to the Oros roadblock, Raid opens
// index.html#loya-op on the operator screen, a stand-in loya-result returns to island.html#result and Partisan settles it.
// Exits 1 when a step fails; SHOT_DIR=dir writes screenshots.
// Usage: python3 build.py; node tools/dev/island/test-flow.mjs dist [extracted|killed|timeout]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2], outcome = process.argv[3] || 'extracted';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); const f = p.endsWith('/') ? p + 'index.html' : p; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(f)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const port = srv.address().port, U = `http://localhost:${port}`;
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const pg = await b.newPage({viewport: {width: 1280, height: 720}});
const shot = n => process.env.SHOT_DIR ? pg.screenshot({path: path.join(process.env.SHOT_DIR, n)}) : null;
const errs = []; pg.on('pageerror', e => errs.push(pg.url().split('/').pop() + ' pageerror: ' + e.message));
await pg.goto(`${U}/island.html#new`); await pg.waitForTimeout(6000);
await pg.click('.opening-skip').catch(() => {}); await pg.waitForTimeout(2000);
await pg.mouse.move(640, 360); for (let i = 0; i < 6; i++) { await pg.mouse.wheel(0, 300); await pg.waitForTimeout(150); }
await pg.waitForTimeout(1000); await pg.mouse.click(900, 300); await pg.waitForTimeout(400); await pg.keyboard.press('3');
for (let i = 0; i < 180 && !(await pg.locator('.encounter:not([hidden])').count()); i++) await pg.waitForTimeout(500);
const raid = pg.getByRole('button', {name: /^Raid/});
console.log('encounter:', await pg.locator('.encounter h2').first().innerText().catch(() => '?'));
await raid.click();
await pg.waitForURL(/index\.html#loya-op/, {timeout: 60000}).catch(() => {});
console.log('url', pg.url().replace(U, ''));
const op = await pg.evaluate(() => localStorage.getItem('loya-op'));
console.log('loya-op', op);
let on = [];
for (let i = 0; i < 60; i++) { await pg.waitForTimeout(1000); on = await pg.evaluate(() => [...document.querySelectorAll('.scr.on')].map(e => e.id)); if (on.includes('scr-loyaop')) break; }
console.log('screens', on); assert.ok(on.includes('scr-loyaop'), 'Raid opens the operator screen'); await shot('e2e-op.png');
// the real deploy: press the operator screen's ready button, the raid must load and go live on the operation's map
const ready = pg.locator('#scr-loyaop [data-lo=ready]');
console.log('ready button', await ready.count(), await ready.first().innerText().catch(() => '?'));
await ready.first().click().catch(e => console.log('ready click failed', e.message));
let live = null;
for (let i = 0; i < 90; i++) { await pg.waitForTimeout(1000); live = await pg.evaluate(() => ({state: typeof MATCH !== 'undefined' && MATCH.state, raid: typeof EFC_RAID !== 'undefined' && EFC_RAID.state, map: typeof Settings !== 'undefined' && Settings.map, screens: [...document.querySelectorAll('.scr.on')].map(e => e.id), load: document.querySelector('#matchload:not(.hidden) #mlMsg')?.textContent})); if (live.state && live.state !== 'menu' && live.raid === 'live') break; }
console.log('raid', JSON.stringify(live)); assert.equal(live.raid, 'live', 'Ready up starts the raid'); await shot('e2e-raid.png');
const id = JSON.parse(op || '{}').id || (await pg.evaluate(() => typeof EFC !== 'undefined' && EFC.loya.op && EFC.loya.op.id));
await pg.evaluate(([id, outcome]) => localStorage.setItem('loya-result', JSON.stringify({opId: id, outcome, kills: 3, xp: 160, carriedValue: 900, items: ['ak74']})), [id, outcome]);
await pg.goto(`${U}/island.html#result`);
await pg.waitForFunction(() => { const c = JSON.parse(localStorage.getItem('loya-campaign-v1') || '{}'); return c.settled?.length && !c.deployment; }, null, {timeout: 90000, polling: 200}).catch(() => {});
await shot('e2e-back.png');
console.log(await pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('loya-campaign-v1')); return JSON.stringify({deployment: c.deployment, settled: c.settled, log: c.log.slice(-2), lead: Object.entries(c.band.fighters).slice(0, 3).map(([id, f]) => [id, f.xp, f.career, f.wounded])}); }));
console.log(await pg.locator(".toast").allInnerTexts().catch(() => []));
console.log(await pg.locator(".party-card dl").innerText().catch(() => ""));
await shot('e2e-back2.png');
const back = await pg.evaluate(() => JSON.parse(localStorage.getItem('loya-campaign-v1'))), last = back.log.at(-1);
assert.equal(back.deployment, null, 'the deployment is over'); assert.deepEqual(back.settled, [id], 'the operation is settled once');
assert.equal(last.kind, 'result'); assert.equal(last.encounter, id);
if (outcome === 'extracted') { assert.equal(last.outcome, 'won'); assert.equal(last.kills, 3); assert.equal(back.band.fighters.player.xp, 160, "the raid's XP goes to the lead rebel"); }
console.log(errs.slice(0, 8).join('\n')); assert.deepEqual(errs, []);
console.log('campaign flow ok');
await b.close(); srv.close();
