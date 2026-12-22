// LoYa YANTIS.md hook 15 on the island, headless and muted: a freed place flies the seahorse, hangs green cloth on its doors, gets a bell
// and a volunteer outside, its plate and its land turn green; held and neutral places have none of it, a retaken one loses it; the whole
// island costs five draw calls more. Usage: python3 build.py; node tools/dev/island/test-freedom.mjs [dist] ; SHOT_DIR=dir writes PNGs.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2] || 'dist', shots = process.env.SHOT_DIR || '';
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.wasm': 'application/wasm'};
const missing = [];
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { missing.push(q.url); r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(p)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
const U = `http://localhost:${srv.address().port}`;
const b = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const errs = [];
const pg = await b.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: shots ? 2 : 1});
pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && errs.push(m.text()));
const look = async (x, z, d, yaw = 0.2) => { // the camera there (a pan key: it stops following the band), and two frames drawn since
  const n = await pg.evaluate(a => { const m = PARP_MAP; for (const type of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(type, {key: 'd', bubbles: true})); Object.assign(m.cam, {x: a[0], z: a[1], d: a[2], yaw: a[3], tx: a[0], tz: a[1], td: a[2], tyaw: a[3] + 0.002}); return m.performance.frames; }, [x, z, d, yaw]);
  await pg.waitForFunction(n => PARP_MAP.performance.frames >= n + 2, n, {timeout: 60000});
};
const shot = async (name, ...a) => { if (!shots) return; await look(...a); await pg.screenshot({path: path.join(shots, `${name}.png`)}); };
const state = () => pg.evaluate(() => {
  const m = PARP_MAP, [cloths, poles, doors, belfries, bells] = m.freedom.group.children.filter(o => o.isInstancedMesh);
  const t = m.terrain.uniforms.tTerritory.value, {width: W, height: H, data} = t.image;
  const land = (x, z) => { const k = (Math.round((z / m.field.d + 0.5) * (H - 1)) * W + Math.round((x / m.field.w + 0.5) * (W - 1))) * 4; return data[k + 1] > data[k] ? 'green' : 'other'; };
  return {free: [...m.freedom.free].sort(), flags: cloths.count, poles: poles.count, doors: doors.count, bells: bells.count, belfries: belfries.count, meshes: m.freedom.group.children.filter(o => o.isInstancedMesh).length,
    own: Object.entries(m.props.flags).filter(([, f]) => f.visible).map(([id]) => id).sort(), plates: m.townLabels.filter(l => l.el.classList.contains('resistance')).map(l => l.s.id).sort(),
    land: Object.fromEntries(m.townLabels.map(l => [l.s.id, land(l.s.x + 6, l.s.z + 6)])), people: m.freedom.group.children.filter(o => !o.isMesh && o.visible).length};
});
const start = async save => {
  await pg.goto('about:blank');
  await pg.goto(`${U}/island.html${save ? '' : '#new'}`, {timeout: 90000});
  await pg.waitForFunction(() => window.PARP_MAP && localStorage.getItem('loya-campaign-v1'), null, {timeout: 90000});
  if (!save) await pg.click('.opening-skip', {timeout: 5000}).catch(() => {});
  await pg.waitForFunction(() => PARP_MAP.ready, null, {timeout: 60000});
  if (shots) await pg.evaluate(() => { for (const e of document.querySelectorAll('.hud, .loya-bar, #toast')) e.style.visibility = 'hidden'; });
};
const reload = async change => { // the campaign as the save says, changed, read by a fresh page
  await pg.evaluate(change => { const c = JSON.parse(localStorage.getItem('loya-campaign-v1')); c.world.openingSeen = true; window.next = c; Function('c', change)(c); addEventListener('pagehide', () => localStorage.setItem('loya-campaign-v1', JSON.stringify(c))); }, change);
  await start(true);
};
const TOWNS = [['marezha', -290, 0, 120, 0.3], ['yantov', 222, 160, 190, 0.25], ['ghoravi', 120, 40, 125, 0.3], ['velekha', -150, 200, 70, 0.3]];
try {
  await start();
  const fresh = await state();
  assert.deepEqual(fresh.free, ['lithia', 'oros-camp', 'vrisi']); assert.deepEqual(fresh.plates, fresh.free);
  assert.deepEqual(fresh.own, ['agia-marina', 'fort-orion', 'kastro', 'korfos', 'myrtia', 'pelekas'], 'the others keep their own flag');
  assert.equal(fresh.meshes, 5); assert.equal(fresh.bells, 2, 'a bell in each free village, none in the camp'); assert.equal(fresh.poles, fresh.flags);
  assert.ok(fresh.flags >= 15 && fresh.doors >= 15, JSON.stringify(fresh)); assert.equal(fresh.land.kastro, 'other'); assert.equal(fresh.land.lithia, 'green');
  for (const [n, ...a] of TOWNS.slice(0, 2)) await shot(`${n}-held`, ...a);
  await shot('island-start', 0, 0, 620, 0);

  // Marezha, Ghoravi, Velekha and Yantov freed
  await reload(`for (const id of ['agia-marina', 'fort-orion', 'pelekas', 'kastro']) c.world.settlements[id] = {...c.world.settlements[id], owner: 'resistance'};`);
  const won = await state();
  assert.equal(won.free.length, 7); assert.deepEqual(won.plates, won.free); assert.deepEqual(won.own, ['korfos', 'myrtia']);
  assert.equal(won.bells, 5); assert.ok(won.flags > fresh.flags + 60 && won.doors > fresh.doors + 60, JSON.stringify(won));
  for (const id of ['agia-marina', 'fort-orion', 'pelekas', 'kastro']) assert.equal(won.land[id], 'green', id);
  await look(-290, 0, 90); await pg.waitForFunction(() => PARP_MAP.freedom.group.children.some(o => !o.isMesh && o.visible && o.children.length), null, {timeout: 30000}); // someone outside a house
  await look(0, 0, 620, 0); assert.equal((await state()).people, 0, 'nobody drawn from afar');
  console.log('draw calls', await pg.evaluate(() => PARP_MAP.renderer.info.render), 'flags', won.flags, 'doors', won.doors);
  for (const [n, ...a] of TOWNS) await shot(`${n}-free`, ...a);
  await shot('marezha-close', -290, 6, 45, 0.3); await shot('velekha-close', -150, 203, 36, 0.3); await shot('lithia-side', -240, -190, 60, -1.3); await shot('island-free', 0, 0, 620, 0);

  // Marezha retaken: all of it down again
  await reload(`c.world.settlements['agia-marina'].owner = 'invader';`);
  const lost = await state();
  assert.ok(!lost.free.includes('agia-marina') && lost.own.includes('agia-marina')); assert.equal(lost.bells, 4); assert.ok(lost.flags < won.flags); assert.equal(lost.land['agia-marina'], 'other');
  assert.deepEqual(missing.filter(u => !/favicon|soldier-motion/.test(u)), []); assert.deepEqual(errs.filter(e => !/404/.test(e)), []);
  console.log('island freedom: ok');
} finally { await b.close(); srv.close(); }
