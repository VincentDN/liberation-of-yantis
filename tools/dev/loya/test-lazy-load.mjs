// Menu download diet (src/efc/00b-efc-lazy.js), headless and muted: no gun, head or rifle-mesh file is fetched to reach the main menu;
// the Operator entry waits for them, then shows the rebel with the GLB head and a full AKMS; the bots built at boot get full guns back.
// Usage: node tools/dev/loya/test-lazy-load.mjs [shot.png]   (serves dist/ itself; run python3 build.py first)
import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const REPO = resolve(fileURLToPath(import.meta.url), '../../../..'), root = join(REPO, 'dist'), shot = process.argv[2] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const p = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  let body; try { if (!p.startsWith(root + sep) || !statSync(p).isFile()) throw 0; body = readFileSync(p); } catch { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(body);
}).listen(0);
process.env.EFC_TEST_URL = `http://127.0.0.1:${server.address().port}/index.html`;
const { openGame, simRun } = await import('../efc/harness.mjs');
const lazy = /\/(guns|characters)\/|partisan-geo\./;

test('guns, heads and rifle meshes wait for the player to leave the menu', { timeout: 600000 }, async () => {
  const { browser, page, errors } = await openGame({ noMap: true, w: 1280, h: 720, keepCsp: true, init: 'window.EFC_LAZY_TEST = true;' });
  try {
    const fetched = []; page.on('request', (r) => fetched.push(new URL(r.url()).pathname));
    const early = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => new URL(e.name).pathname));
    await page.waitForTimeout(3000);
    assert.deepEqual(early.concat(fetched).filter((u) => lazy.test(u)), [], 'nothing heavy before leaving the menu');
    assert.equal(await page.evaluate(() => EFC_LAZY.started), false);
    // a bot made at boot holds an AKMS built from empty meshes until the pack lands
    const tris = `(g) => { let n = 0; g.traverse((o) => { if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; }`;
    await page.evaluate(() => { const e = entities.find((x) => x.model && x.model.gun); if (e) setSoldierGun(e.model, 'ak47'); });
    const before = await page.evaluate(`(${tris})(entities.find((x) => x.model && x.model.gunKey === 'ak47').model.gun)`);
    // the Quick raid screen asks for the free kit's gun at once: its picture waits too, or it would stay blank
    const asked = await page.evaluate(() => { efcCall('thumb:get', 'w_ak47', 'slot'); return [EFC_TH.held.size, EFC_TH.queue.length]; });
    assert.deepEqual(asked, [1, 0], 'the gun picture waits for its meshes');
    await page.click('#efcMmOperator');
    const right = await page.evaluate(() => [UI.screen, EFC_LAZY.ready]);
    assert.deepEqual(right, ['main', false], 'the operator screen waits for the pack');
    await page.waitForFunction(() => UI.screen === 'loyaop', null, { timeout: 60000 });
    const st = await page.evaluate(() => ({ ready: EFC_LAZY.ready, ms: EFC_LAZY.ms, partisan: EFC_LAZY.partisan, ak: EFC_LOYA_AK.state, rpkc: EFC_RPKC_GLB.state,
      heads: Object.values(EFC_LOYA_HEAD.variants).map((v) => v.state), wait: getComputedStyle(document.getElementById('efcLazyWait')).display }));
    console.log('# pack', JSON.stringify(st));
    assert.equal(st.ready, true); assert.equal(st.partisan, 'ready'); assert.equal(st.ak, 'ready'); assert.equal(st.rpkc, 'ready');
    assert.ok(st.heads.every((s) => s === 'ready'), 'both heads baked'); assert.equal(st.wait, 'none');
    const after = await page.evaluate(`(${tris})(entities.find((x) => x.model && x.model.gunKey === 'ak47').model.gun)`);
    const fresh = await page.evaluate(`(${tris})(buildWorldGun('ak47').group)`);
    console.log('# boot bot AKMS triangles', before, '->', after, '(fresh', fresh + ')');
    assert.ok(after > before && after === fresh, 'the boot bot holds the full AKMS');
    const parts = await page.evaluate(() => Object.values(EFC_PARTISAN_PARTS).every((p) => p.positions.length > 100) && EFC_PARTISAN_MODELS.ak74m.meshes.length > 0 && EFC_LOYA_AK.model.meshes === EFC_PARTISAN_MODELS.ak74m.meshes);
    assert.ok(parts, 'parts and rifle meshes filled in place');
    await page.waitForFunction(() => EFC_TH.url['w_ak47|slot'], null, { timeout: 30000 });
    const inked = await page.evaluate(async () => { const i = new Image(); i.src = EFC_TH.url['w_ak47|slot']; await i.decode();
      const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }).getContext('2d'); c.drawImage(i, 0, 0);
      const d = c.getImageData(0, 0, i.width, i.height).data; let n = 0; for (let k = 3; k < d.length; k += 4) if (d[k] > 128) n++; return n / (i.width * i.height); });
    assert.ok(inked > 0.08, 'the gun is in its picture: ' + inked);
    await page.waitForTimeout(1500);
    if (shot) await page.screenshot({ path: shot });
    await page.evaluate(() => mapEnsure(Settings.map));
    await page.evaluate(() => { LOCK.fallback = true; startMatch({}); });
    await simRun(page, 3);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
});
