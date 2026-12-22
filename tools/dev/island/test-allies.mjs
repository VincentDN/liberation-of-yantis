// LoYa allies on the island (island/loya/allies.js, bridge.js): one at the start, one more with each Occupation response tier; an operation
// names the deployed fighters after the lead; the save carries the count for Quick raids; an ally who went down in a won raid comes home
// wounded. Headless and muted: python3 build.py; node tools/dev/island/test-allies.mjs [dist]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2] || 'dist';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm'};
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
try {
  const pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(`http://localhost:${srv.address().port}/island.html#new`, {timeout: 90000});
  await pg.waitForFunction(() => localStorage.getItem('loya-campaign-v1'), null, {timeout: 60000});
  const r = await pg.evaluate(async () => {
    const {allyCount, alliesOf} = await import('pp/loya/allies.js'), {toPartisan} = await import('pp/loya/bridge.js'), {SETTLEMENTS} = await import('pp/map/island.js');
    const c = JSON.parse(localStorage.getItem('loya-campaign-v1')), out = {saved: c.allies, counts: [allyCount(c)]};
    const seats = SETTLEMENTS.filter(s => s.faction === 'invader').map(s => s.id);
    for (const id of seats) { c.world.settlements[id] = {...c.world.settlements[id], owner: 'resistance'}; out.counts.push(allyCount(c)); }
    const ids = Object.keys(c.band.fighters).slice(0, 7);
    out.names = alliesOf(c, ids).map(a => a.name); out.want = ids.slice(1, 5).length; out.lead = ids[0]; out.roadblock = alliesOf(c, ids.slice(0, 2)).length; out.shape = Object.keys(alliesOf(c, ids)[0]).sort();
    const res = o => toPartisan({fighters: ['player', 'mila', 'dragan']}, {outcome: o, kills: 2, xp: 90, allies: {mila: {down: true, kills: 3}, dragan: {down: false, kills: 1}}}).fighters;
    out.won = res('extracted'); out.lost = res('killed'); return out;
  });
  console.log(JSON.stringify(r));
  assert.equal(r.saved, 1); assert.equal(r.counts[0], 1, 'one ally at the start');
  assert.ok(r.counts.every((n, i) => n >= 1 && n <= 4 && (!i || n >= r.counts[i - 1])) && r.counts.at(-1) > 1, 'more as you free the island');
  assert.equal(r.names.length, Math.min(r.want, r.counts.at(-1))); assert.equal(r.roadblock, 1);
  assert.deepEqual(r.shape, ['class', 'cosmetics', 'id', 'level', 'name']);
  assert.deepEqual([r.won.player.state, r.won.mila.state, r.won.dragan.state, r.won.mila.kills], ['fit', 'wounded', 'fit', 3]);
  assert.deepEqual([r.lost.player.state, r.lost.mila.state], ['down', 'wounded']);
  assert.deepEqual(errs, []);
  console.log('island allies: ok');
} finally { await b.close(); srv.close(); }
