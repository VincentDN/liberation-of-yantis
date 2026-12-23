// LoYa old-saves compatibility test (Card G33):
// Loads real localStorage fixtures captured from earlier builds (tools/dev/loya/fixtures/saves-*.json:
// 11 Dec 79f8be2, the live build until beta is promoted, on its first day, mid-campaign and with everything freed; 16 Dec ab4cebe; 21 Dec
// 8e0407a; 22 Dec 2e6bfcb, the morning before the campaign's big day) before boot on today's build over HTTP.
// For each fixture:
// (a) opens index.html -> title menu, Hideout/Stash, Operator screen, and Settings cleanly,
// (b) closes index.html and opens island.html (no #new) in the same browser context, verifying the existing campaign opens,
// (c) prints a key-by-key localStorage diff (added, removed, changed, including changed JSON fields),
// (d) asserts stash items/loadout, rebel look entries, difficulty/settings, and campaign id/fighters all survive without silent reset,
// (e) asserts zero page errors on both pages.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { launchEfcBrowser, REPO } from '../efc/harness.mjs';

const DIST = path.join(REPO, 'dist');
const FIX_DIR = path.join(REPO, 'tools/dev/loya/fixtures');
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.ogg': 'audio/mpeg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.wasm': 'application/wasm',
  '.enc': 'application/octet-stream',
};

let srv = null;
let base = process.env.EFC_TEST_URL ? process.env.EFC_TEST_URL.replace(/\/$/, '') : '';
if (!base) {
  srv = http.createServer((req, res) => {
    const clean = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = path.join(DIST, clean === '/' ? 'index.html' : clean);
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  }).listen(0, '127.0.0.1');
  await new Promise((r) => srv.once('listening', r));
  base = `http://127.0.0.1:${srv.address().port}`;
}

function diffKeys(before, after) {
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
  const added = [];
  const removed = [];
  const changed = [];
  for (const k of keys) {
    if (!(k in before)) added.push(k);
    else if (!(k in after)) removed.push(k);
    else if (before[k] !== after[k]) {
      let detail = 'string changed';
      try {
        const b = JSON.parse(before[k]);
        const a = JSON.parse(after[k]);
        if (b && a && typeof b === 'object' && typeof a === 'object' && !Array.isArray(b) && !Array.isArray(a)) {
          const fields = [...new Set([...Object.keys(b), ...Object.keys(a)])].sort();
          const bAdded = fields.filter((f) => !(f in b));
          const bRemoved = fields.filter((f) => !(f in a));
          const bChanged = fields.filter((f) => (f in b) && (f in a) && JSON.stringify(b[f]) !== JSON.stringify(a[f]));
          detail = JSON.stringify({ addedFields: bAdded, removedFields: bRemoved, changedFields: bChanged });
        }
      } catch { /* non-JSON value */ }
      changed.push({ key: k, detail });
    }
  }
  return { added, removed, changed };
}

const files = fs.readdirSync(FIX_DIR).filter((f) => /^saves-.*\.json$/.test(f)).sort();
assert.ok(files.length >= 3, `expected >= 3 save fixtures in ${FIX_DIR}, found ${JSON.stringify(files)}`);

const browser = await launchEfcBrowser(['--mute-audio']);
try {
  for (const file of files) {
    const fixture = JSON.parse(fs.readFileSync(path.join(FIX_DIR, file), 'utf8'));
    const errors = [];
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
    await ctx.addInitScript((seed) => {
      if (sessionStorage.getItem('__g33Seeded')) return;
      localStorage.clear();
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
      sessionStorage.setItem('__g33Seeded', '1');
    }, fixture.storage);

    const watch = (pg, tag) => {
      pg.on('pageerror', (e) => errors.push(`[${file} ${tag} pageerror] ${e.message}`));
      pg.on('console', (m) => {
        if (m.type() === 'error' && !/ERR_FAILED|ERR_INTERNET|net::|Failed to load resource/.test(m.text())) {
          errors.push(`[${file} ${tag} console] ${m.text()}`);
        }
      });
    };

    try {
      // (a) Game page: main menu, Hideout/Stash, Operator, Settings.
      const page = await ctx.newPage();
      page.setDefaultTimeout(90000);
      watch(page, 'game');
      await page.route('**/*', (r) => (new URL(r.request().url()).origin === new URL(base).origin ? r.continue() : r.abort()));
      await page.goto(`${base}/index.html`, { timeout: 120000 });
      await page.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'menu', null, { timeout: 300000, polling: 300 });
      if (await page.evaluate(() => document.getElementById('ui')?.classList.contains('efc-title'))) {
        await page.keyboard.press('Enter');
      }
      await page.waitForFunction(() => UI.screen === 'main' && !!document.getElementById('efcMmHideout'), null, { timeout: 20000 });

      await page.click('#efcMmHideout');
      await page.waitForFunction(() => UI.screen === 'hideout', null, { timeout: 15000 });
      await page.click('#scr-hideout [data-back]');
      await page.waitForFunction(() => UI.screen === 'main', null, { timeout: 15000 });

      await page.click('#efcMmOperator');
      await page.waitForFunction(() => UI.screen === 'loyaop', null, { timeout: 15000 });
      const liveLook = await page.evaluate(() => JSON.parse(localStorage.getItem('loya-rebel-look') || '{}'));
      await page.click('#efcLoActs [data-lo="island"]');
      await page.waitForFunction(() => UI.screen === 'main', null, { timeout: 15000 });

      await page.click('#efcMmSettings');
      await page.waitForFunction(() => UI.screen === 'options', null, { timeout: 15000 });
      await page.click('#scr-options [data-back]');
      await page.waitForFunction(() => UI.screen === 'main', null, { timeout: 15000 });
      await page.close();

      // (b) Island page (no #new): existing campaign loads cleanly without resetting.
      const ipage = await ctx.newPage();
      ipage.setDefaultTimeout(90000);
      watch(ipage, 'island');
      await ipage.route('**/*', (r) => (new URL(r.request().url()).origin === new URL(base).origin ? r.continue() : r.abort()));
      await ipage.goto(`${base}/island.html`, { timeout: 120000 });
      await ipage.waitForSelector('.campaign-active', { timeout: 30000 });
      const after = await ipage.evaluate(() => {
        const out = {};
        for (const k of Object.keys(localStorage).sort()) out[k] = localStorage.getItem(k);
        return out;
      });
      await ipage.close();

      // (c) Key-by-key diff.
      const diff = diffKeys(fixture.storage, after);
      console.log(`fixture ${file} (${fixture.commit}) diff:`, JSON.stringify(diff));

      // (d) Survival assertions: no silent resets.
      const unexpectedRemoved = diff.removed.filter((k) => k !== 'loya-result');
      assert.deepEqual(unexpectedRemoved, [], `${file}: unexpected removed keys: ${JSON.stringify(unexpectedRemoved)}`);

      const bStash = JSON.parse(fixture.storage.efc_stash_v1 || '{}');
      const aStash = JSON.parse(after.efc_stash_v1 || '{}');
      assert.equal(aStash.items?.length, bStash.items?.length, `${file}: stash item count survived`);
      assert.deepEqual(
        (aStash.items || []).map((it) => [it.id, it.n || 1]).sort(),
        (bStash.items || []).map((it) => [it.id, it.n || 1]).sort(),
        `${file}: stash items survived`
      );
      for (const slot of ['primary', 'sidearm', 'armor', 'pack']) {
        assert.equal(aStash.loadout?.slots?.[slot]?.id || null, bStash.loadout?.slots?.[slot]?.id || null,
          `${file}: stash loadout slot ${slot} survived`);
      }

      const bLook = JSON.parse(fixture.storage['loya-rebel-look'] || '{}');
      const aLook = JSON.parse(after['loya-rebel-look'] || '{}');
      for (const rebelId of Object.keys(bLook)) {
        assert.ok(aLook[rebelId], `${file}: loya-rebel-look kept rebel '${rebelId}' (live=${JSON.stringify(liveLook)})`);
        for (const [slot, val] of Object.entries(bLook[rebelId])) {
          assert.equal(aLook[rebelId][slot], val, `${file}: loya-rebel-look.${rebelId}.${slot} survived`);
        }
      }

      const bSet = JSON.parse(fixture.storage.dc_settings || '{}');
      const aSet = JSON.parse(after.dc_settings || '{}');
      for (const k of ['difficulty', 'efcAiPreset', 'volume', 'music', 'efcSteadyZoom', 'fov']) {
        if (k in bSet) {
          assert.equal(aSet[k], bSet[k], `${file}: dc_settings.${k} survived`);
        }
      }

      const bCamp = JSON.parse(fixture.storage['loya-campaign-v1'] || '{}');
      const aCamp = JSON.parse(after['loya-campaign-v1'] || '{}');
      assert.equal(aCamp.id, bCamp.id, `${file}: campaign id survived`);
      for (const fid of Object.keys(bCamp.band?.fighters || {})) {
        assert.ok(aCamp.band?.fighters?.[fid], `${file}: campaign fighter '${fid}' survived`);
        assert.ok(aCamp.band.fighters[fid].xp >= bCamp.band.fighters[fid].xp, `${file}: ${fid} kept the experience`);
      }
      const free = (c) => Object.keys(c.world?.settlements || {}).filter((id) => c.world.settlements[id].owner === 'resistance').sort();
      assert.deepEqual(free(aCamp), free(bCamp), `${file}: the freed places are still free`);
      assert.equal(!!aCamp.ending, /all-freed/.test(file), `${file}: a war won before there was an ending gets it, no other does`);

      // (e) Zero page errors.
      assert.deepEqual(errors, [], `${file}: page errors`);
      console.log(`old-save ok ${file} (${fixture.commit})`);
    } finally {
      await ctx.close();
    }
  }
  console.log('old saves ok', JSON.stringify({ fixtures: files }));
} finally {
  await browser.close();
  if (srv) srv.close();
}
