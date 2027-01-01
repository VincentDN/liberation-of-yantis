// A campaign operation never ends up on the main menu (22 Dec 2026, src/efc/90e-efc-loya-return.js): every way out of the operator screen, the
// loading screen and the raid leads back to the operation or to the island. As a player's page (no EFC_TEST, which hides the wait for the guns).
// Usage: python3 build.py && node tools/dev/loya/test-op-return.mjs [dist] [case,case]   (about two minutes; run it on an EFC_BETA_PAGES=1 build too)
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../dist')), only = process.argv[3] && process.argv[3].split(',');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
}).listen(0);
const U = `http://localhost:${srv.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.EFC_CHROMIUM || undefined, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

const OP = { id: 'return-op-1', region: 'oros', op: 'checkpoint', map: 'claudov', night: false, seed: 7, rebel: { id: 'mila', name: 'Mila', level: 1, perks: {}, cosmetics: {} } };
const SAVE = { band: { fighters: { mila: { career: 0, perks: [], cosmetics: {} } } }, deployment: { id: OP.id, entered: true, fighters: ['mila'] } };
const MENUS = ['scr-main', 'scr-raid', 'scr-solo'];
/* A page on the operation. The island is a stand-in page: what counts is that the game goes there. seen: every menu screen the player could see */
async function open(op = OP) {
  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } }), page = await ctx.newPage(), errs = [], seen = [];
  page.setDefaultTimeout(240000); page.on('pageerror', (e) => errs.push(e.message)); page.on('dialog', (d) => d.accept());
  await ctx.route('**/island.html*', (r) => r.fulfill({ contentType: 'text/html', body: '<title>island</title>' }));
  await page.exposeFunction('sawMenu', (id) => seen.push(id));
  await page.addInitScript((ids) => {
    window.MATCH_COUNTDOWN = 0;
    const look = () => { // on every painted frame
      const ui = document.getElementById('ui'), ld = document.getElementById('loading');
      if (ui && ld && !ui.classList.contains('hidden') && ld.classList.contains('hidden')) for (const id of ids) if (document.getElementById(id)?.classList.contains('on')) window.sawMenu(id);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, MENUS);
  await page.goto(U + '/version.json');
  await page.evaluate(([op, save]) => { localStorage.setItem('loya-op', JSON.stringify(op)); localStorage.setItem('loya-campaign-v1', JSON.stringify(save)); }, [op, SAVE]);
  await page.goto(U + '/index.html#loya-op');
  return { ctx, page, errs, seen };
}
const operator = (page) => page.waitForFunction((id) => !window.beforeReload && typeof UI !== 'undefined' && document.getElementById('scr-loyaop')?.classList.contains('on') && !document.getElementById('ui').classList.contains('hidden') && EFC.loya.op?.id === id, OP.id, { polling: 100 });
const ready = (page) => page.click('#efcLoActs [data-lo="ready"]');
const raid = (page) => page.waitForFunction(() => !window.beforeReload && typeof MATCH !== 'undefined' && MATCH.state === 'playing' && EFC_RAID.state === 'live', null, { polling: 300 });
const island = (page) => page.waitForURL(/island\.html/);
const dropGpu = (page) => page.evaluate(() => { window.beforeReload = true; const x = renderer.getContext().getExtension('WEBGL_lose_context'); x.loseContext(); setTimeout(() => x.restoreContext(), 500); });

const CASES = {
  async escape({ page }) {
    await operator(page); await page.waitForTimeout(300); await page.keyboard.press('Escape'); await page.waitForFunction(() => document.activeElement.dataset.lo === 'island', null, { timeout: 8000 }).catch(() => {});
    assert.deepEqual(await page.evaluate(() => [UI.screen, document.activeElement.dataset.lo]), ['loyaop', 'island'], 'Escape stays, on the way out');
    await page.click('#efcLoActs [data-lo="loadout"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => UI.screen), 'loyaop', 'back from the stash: the operator screen');
    await page.click('#efcLoActs [data-lo="island"]'); await island(page);
    assert.equal(await page.evaluate(() => localStorage.getItem('loya-op-began')), null, 'no raid began: the island undoes the operation');
  },
  async loadout({ page }) { // U61 (Vincent, 30 Dec 2026): Start raid at the bottom of Edit loadout goes on with the operation, never to the Quick raid screen
    await operator(page); await page.click('#efcLoActs [data-lo="loadout"]'); await page.waitForFunction(() => UI.screen === 'hideout');
    await page.reload(); await operator(page); await page.click('#efcLoActs [data-lo="loadout"]');
    await page.evaluate(() => efcCall('weaponmods:open', 'primary')); await page.waitForSelector('dialog[open]'); await page.evaluate(() => document.querySelector('dialog[open]').close());
    await page.click('#scr-hideout [data-back]'); await page.waitForFunction(() => UI.screen === 'loyaop');
    await page.click('#efcLoActs [data-lo="loadout"]'); assert.equal(await page.textContent('#efcHoGo'), 'Start raid');
    await page.click('#efcHoGo'); await raid(page);
    assert.deepEqual(await page.evaluate(() => [EFC_LOYA_RAID.op?.id, !!EFC_LOYA_RAID.op?.quick, EFC_LOYA_RAID.op?.rebel.id]), [OP.id, false, 'mila']);
  },
  async reload({ page }) {
    await operator(page); await page.reload(); await operator(page);
    await dropGpu(page); await operator(page); // the graphics card drops the page on the operator screen: it reloads by itself
  },
  async 'load-fails'({ page }) {
    await operator(page);
    assert.ok(await page.evaluate(async () => { // the map being built behind the kit screen (99zzb) is let go first: it fails there too, and once more at Ready up
      const real = mapBuild, K = EFC_KITLOAD; clearTimeout(K.timer); efcKitDrop(); while (K.on) await new Promise((r) => setTimeout(r, 20));
      let behind = 0; mapBuild = async () => { if (UI.busy) mapBuild = real; else behind++; throw new Error('test'); };
      await efcKitBegin(); clearTimeout(K.timer); return behind === 1 && !K.on;
    }), 'the loading behind the kit screen failed quietly');
    await ready(page); await page.waitForSelector('#mlBack:not(.hidden)'); await page.click('#mlBack'); await operator(page);
  },
  async 'gpu-in-loading'({ page }) {
    await operator(page);
    await page.evaluate(() => { EFC_KITLOAD.off = true; efcKitDrop(); mapBuild = async () => { throw gpuError(); }; window.beforeReload = true; });
    await ready(page); await raid(page);
    assert.equal(await page.evaluate(() => EFC_LOYA_RAID.op?.id), OP.id, 'the raid that goes on is the operation, not a plain one');
    await page.evaluate(() => { pauseGame(); $('quitBtn').click(); $('efcQuitGo').click(); }); await island(page);
    assert.equal(await page.evaluate(() => localStorage.getItem('loya-result')), null, 'left: no result, the island counts it as withdrawn');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('loya-left')).opId), OP.id, 'what leaving costs is put down');
    await page.goBack(); await page.waitForTimeout(500); await island(page); // Back never opens the menu
  },
  async 'reload-in-raid'({ page }) { await operator(page); await ready(page); await raid(page); await page.reload(); await island(page); assert.equal(await page.evaluate(() => localStorage.getItem('loya-op-began')), JSON.stringify(OP.id), 'it had begun'); },
};
let bad = 0; const queue = Object.keys(CASES).filter((k) => !only || only.includes(k));
await Promise.all([0, 1].map(async () => {
  for (let k; (k = queue.shift());) {
    const t = Date.now(), P = await open();
    try {
      await CASES[k](P); assert.deepEqual(P.seen, [], 'a menu was on screen'); assert.deepEqual(P.errs, []);
      console.log(`ok ${k} (${Math.round((Date.now() - t) / 1000)} s)`);
    } catch (e) {
      bad++; console.log(`FAIL ${k}: ${e.message}\n  at ${P.page.url()}, ${JSON.stringify(await P.page.evaluate(() => [window.UI?.screen, typeof UI !== 'undefined' && UI.screen, typeof MATCH !== 'undefined' && MATCH.state]).catch(() => null))}, menus seen: ${P.seen.slice(0, 3)}, errors: ${P.errs}`);
    }
    await P.ctx.close();
  }
}));
await browser.close(); srv.close();
process.exit(bad ? 1 : 0);
