// LoYa dark minimal scrollbars (Card G30, F19):
// Opens every scrollable screen on index.html (Changelog, Credits, all Settings tabs, Hideout/Stash,
// Operator menu + Edit rebel, Raid inventory via Tab) and on a fresh island.html#new page
// (map/command/reports/journal/help + Party .band-panel) at 1024x640 with reducedMotion: 'reduce'.
// Checks:
// (a) prints every visible overflowing scrollable element found on both pages,
// (b) at least one overflowing scrollable element is audited on index.html and at least one on island.html,
// (c) every overflowing scrollable element uses the minimal dark scrollbar style (scrollbarWidth !== 'auto'
//     and scrollbarColor !== 'auto'), never the bright browser default,
// (d) no page errors on either page.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { launchEfcBrowser, REPO } from './harness.mjs';

const DIST = path.join(REPO, 'dist');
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

const errors = [];
const watchErrors = (pg, tag) => {
  pg.on('pageerror', (e) => errors.push(`[${tag} pageerror] ${e.message}`));
  pg.on('console', (m) => {
    if (m.type() === 'error' && !/ERR_FAILED|ERR_INTERNET|net::|Failed to load resource/.test(m.text())) {
      errors.push(`[${tag} console] ${m.text()}`);
    }
  });
};

async function auditScrollables(page, screen) {
  return page.evaluate((scr) => {
    const describe = (el) => {
      const id = el.id ? '#' + el.id : '';
      const cls = typeof el.className === 'string' && el.className.trim()
        ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.')
        : '';
      return el.tagName.toLowerCase() + id + cls;
    };
    const isVisible = (el) => {
      if (!el.getClientRects().length) return false;
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const cs = getComputedStyle(cur);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0 || cur.hidden) return false;
        cur = cur.parentElement;
      }
      return true;
    };
    const out = [];
    for (const el of document.querySelectorAll('*')) {
      const cs = getComputedStyle(el);
      const oy = cs.overflowY;
      const ox = cs.overflowX;
      const canY = (oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1;
      const canX = (ox === 'auto' || ox === 'scroll') && el.scrollWidth > el.clientWidth + 1;
      if (!canY && !canX) continue;
      if (!isVisible(el)) continue;
      out.push({
        screen: scr,
        sel: describe(el),
        overflowY: oy,
        overflowX: ox,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
        scrollbarWidth: cs.scrollbarWidth,
        scrollbarColor: cs.scrollbarColor,
      });
    }
    return out;
  }, screen);
}

const foundGame = [];
const foundIsland = [];
const browser = await launchEfcBrowser(['--mute-audio']);
try {
  // ---- Game page (index.html) ----
  const page = await browser.newPage({ viewport: { width: 1024, height: 640 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(90000);
  watchErrors(page, 'game');
  await page.addInitScript(`try{if(!localStorage.getItem('dc_settings'))localStorage.setItem('dc_settings', ${JSON.stringify(JSON.stringify({ quality: 'low', sv: 7, dynres: false, eco: false, map: 'simoun', mode: 'raid', difficulty: 1 }))})}catch(e){}; window.MATCH_COUNTDOWN = 0; window.EFC_TEST = true; window.EFC_SIMOUN_DERIVED = true;`);
  await page.route('**/*', (r) => (new URL(r.request().url()).origin === new URL(base).origin ? r.continue() : r.abort()));
  await page.goto(`${base}/index.html`, { timeout: 120000 });
  await page.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'menu', null, { timeout: 300000, polling: 300 });
  if (await page.evaluate(() => document.getElementById('ui')?.classList.contains('efc-title'))) {
    await page.keyboard.press('Enter');
  }
  await page.waitForFunction(() => {
    const el = document.getElementById('efcBuild');
    return !!el && getComputedStyle(el).visibility === 'visible' && getComputedStyle(el).opacity === '1';
  }, null, { timeout: 15000 });

  const waitScreen = async (name, sel) => {
    await page.waitForFunction(([n, s]) => {
      const el = document.querySelector(s);
      return UI.screen === n && !!el && el.classList.contains('on') && parseFloat(getComputedStyle(el).opacity) > 0;
    }, [name, sel], { timeout: 15000 });
  };

  // 1. Changelog dialog
  await page.click('#efcBuild');
  await page.waitForSelector('#efcLoyaCl[open]', { timeout: 10000 });
  foundGame.push(...await auditScrollables(page, 'changelog'));
  await page.click('#efcLoyaCl .efc-cl-x');
  await page.waitForFunction(() => !document.getElementById('efcLoyaCl')?.open, null, { timeout: 5000 });

  // 2. Credits
  await page.click('#efcCreditsBtn');
  await waitScreen('credits', '#scr-credits');
  foundGame.push(...await auditScrollables(page, 'credits'));
  await page.click('#scr-credits [data-back]');
  await waitScreen('main', '#scr-main');

  // 3. Settings tabs
  await page.click('#efcMmSettings');
  await waitScreen('options', '#scr-options');
  const tabCount = await page.locator('#optMenu .tabs [role="tab"]').count();
  assert.ok(tabCount >= 3, `expected >= 3 Settings tabs, got ${tabCount}`);
  for (let i = 0; i < tabCount; i++) {
    const tab = page.locator('#optMenu .tabs [role="tab"]').nth(i);
    const label = (await tab.textContent() || `tab-${i}`).trim();
    await tab.click();
    foundGame.push(...await auditScrollables(page, `settings:${label}`));
  }
  await page.click('#scr-options [data-back]');
  await waitScreen('main', '#scr-main');

  // 4. Hideout / Stash
  await page.click('#efcMmHideout');
  await waitScreen('hideout', '#scr-hideout');
  foundGame.push(...await auditScrollables(page, 'hideout'));
  await page.click('#scr-hideout [data-back]');
  await waitScreen('main', '#scr-main');

  // 5. Operator screen (menu + Edit rebel)
  await page.click('#efcMmRaid');
  await waitScreen('raid', '#scr-raid');
  await page.click('#efcRaidGo');
  await waitScreen('loyaop', '#scr-loyaop');
  foundGame.push(...await auditScrollables(page, 'operator:menu'));
  await page.click('#efcLoActs [data-lo="rebel"]');
  await page.waitForFunction(() => document.querySelectorAll('#efcLoActs .efc-lo-row').length > 0, null, { timeout: 10000 });
  foundGame.push(...await auditScrollables(page, 'operator:edit-rebel'));
  await page.click('#efcLoActs [data-lo="done"]');
  await page.waitForFunction(() => !!document.querySelector('#efcLoActs [data-lo="ready"]'), null, { timeout: 10000 });

  // 6. Raid inventory (real Quick raid launch + Tab)
  await page.evaluate(() => { LOCK.fallback = true; });
  await page.click('#efcLoActs [data-lo="ready"]');
  await page.waitForFunction(() => MATCH.state === 'playing' || (UI.screen === 'deploy' && (() => {
    const b = document.getElementById('depGo');
    return !!b && b.getClientRects().length > 0 && getComputedStyle(b).visibility !== 'hidden';
  })()), null, { timeout: 180000, polling: 300 });
  if (await page.evaluate(() => UI.screen === 'deploy' && MATCH.state !== 'playing')) {
    await page.evaluate(() => { GPUX.halt = true; });
    await page.click('#depGo');
  }
  await page.waitForFunction(() => MATCH.state === 'playing' && EFC_UIR.on && PL.ent && PL.ent.alive && !CHAT.open, null, { timeout: 60000, polling: 200 });
  await page.evaluate(() => { GPUX.halt = true; PL.ent.protT = 999; });
  await page.keyboard.press('Tab');
  const invState = await page.evaluate(() => ({
    hidden: !!document.getElementById('efcInv')?.classList.contains('hidden'),
    panel: EFC_UIR.panel,
    state: MATCH.state,
    uirOn: EFC_UIR.on,
    alive: !!PL.ent?.alive,
    chat: !!CHAT.open,
    active: document.activeElement?.id || document.activeElement?.tagName,
  }));
  assert.equal(invState.hidden, false, 'Tab opened #efcInv: ' + JSON.stringify(invState));
  foundGame.push(...await auditScrollables(page, 'raid:inventory'));
  await page.evaluate(() => { efcCall('raid:leave'); });
  await page.close();

  // ---- Island page (island.html#new) ----
  const ipage = await browser.newPage({ viewport: { width: 1024, height: 640 }, reducedMotion: 'reduce' });
  ipage.setDefaultTimeout(90000);
  watchErrors(ipage, 'island');
  await ipage.route('**/*', (r) => (new URL(r.request().url()).origin === new URL(base).origin ? r.continue() : r.abort()));
  await ipage.goto(`${base}/island.html#new`, { timeout: 120000 });
  await ipage.locator('.opening-skip').waitFor({ state: 'visible', timeout: 20000 });
  await ipage.click('.opening-skip');
  await ipage.waitForSelector('.campaign-active', { timeout: 20000 });
  foundIsland.push(...await auditScrollables(ipage, 'island:main'));

  // Open journal/help/objective details if collapsed so overflowing lists inside are audited.
  await ipage.click('#command-journal');
  await ipage.evaluate(() => {
    const j = document.getElementById('campaign-journal');
    if (j && 'open' in j) j.open = true;
    const obj = document.querySelector('.campaign-objective details');
    if (obj && 'open' in obj) obj.open = true;
    const help = document.querySelector('.campaign-help');
    if (help && 'open' in help) help.open = true;
  });
  foundIsland.push(...await auditScrollables(ipage, 'island:details-open'));

  // Open Party / Band panel (campaign-shell.js moves [data-label="Party"] into #campaign-management).
  await ipage.click('[data-label="Party"]');
  await ipage.waitForSelector('.band-panel:not([hidden])', { timeout: 10000 });
  foundIsland.push(...await auditScrollables(ipage, 'island:party'));
  await ipage.close();

  const all = [...foundGame, ...foundIsland];
  console.log(`scrollables audited: game=${foundGame.length} island=${foundIsland.length}`);
  for (const row of all) {
    console.log(JSON.stringify(row));
  }

  assert.ok(foundGame.length >= 1, 'expected at least 1 overflowing scrollable element on index.html');
  assert.ok(foundIsland.length >= 1, 'expected at least 1 overflowing scrollable element on island.html');

  const bad = all.filter((r) => r.scrollbarWidth === 'auto' || r.scrollbarColor === 'auto');
  assert.deepEqual(bad, [], `scrollables using browser default scrollbar style: ${JSON.stringify(bad, null, 2)}`);
  assert.deepEqual(errors, [], `page errors: ${JSON.stringify(errors)}`);
  console.log('dark scrollbars ok', JSON.stringify({ game: foundGame.length, island: foundIsland.length }));
} finally {
  await browser.close();
  if (srv) srv.close();
}
