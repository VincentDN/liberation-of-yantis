// LoYa title menu and page rules (Card G27):
// On a fresh profile (no injected dc_settings or MATCH_COUNTDOWN override):
// (a) no Riposte round-start sound (st_start, countdown tick, 3-2-1 beep) on Quick raid, Range, or explicit cdStart/cdShow/cdGo,
// (b) solo only: no visible Multiplayer, Squad raid, lobby, server browser, or account/login entry in title menu, pause menu, or Settings,
// (c) page titles are "Liberation of Yantis | Insurgency Warfare Simulator" on both index.html and island.html,
// (d) build number renders in bottom-link style (no box) and a single tap opens the changelog dialog,
// (e) "A fork of Riposte" is absent from the visible title screen and present in Credits,
// (f) no page errors.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { launchEfcBrowser, REPO } from './harness.mjs';

const TITLE_WANT = 'Liberation of Yantis | Insurgency Warfare Simulator';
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
const watchErrors = (pg) => {
  pg.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
  pg.on('console', (m) => {
    if (m.type() === 'error' && !/ERR_FAILED|ERR_INTERNET|net::|Failed to load resource/.test(m.text())) {
      errors.push('[console] ' + m.text());
    }
  });
};

const browser = await launchEfcBrowser(['--mute-audio']);
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(90000);
  watchErrors(page);
  await page.route('**/*', (r) => (new URL(r.request().url()).origin === new URL(base).origin ? r.continue() : r.abort()));
  await page.goto(`${base}/index.html`, { timeout: 120000 });
  await page.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'menu', null, { timeout: 300000, polling: 300 });

  // Dismiss "Press any button" title overlay if shown.
  if (await page.evaluate(() => document.getElementById('ui')?.classList.contains('efc-title'))) {
    await page.keyboard.press('Enter');
  }
  await page.waitForFunction(() => {
    const el = document.getElementById('efcBuild');
    return !!el && getComputedStyle(el).visibility === 'visible' && getComputedStyle(el).opacity === '1';
  }, null, { timeout: 15000 });

  // (c) Game page title.
  assert.equal(await page.title(), TITLE_WANT, 'game page title matches LoYa spec');

  // Helper injected into the page to scan visible text for forbidden solo-only entries.
  await page.evaluate(() => {
    window.__visText = (rootSel) => {
      const roots = [...document.querySelectorAll(rootSel)];
      const vis = (el) => {
        if (!el || el.nodeType !== 1) return false;
        let cur = el;
        while (cur && cur.nodeType === 1) {
          const cs = getComputedStyle(cur);
          if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0 || cur.hidden) return false;
          cur = cur.parentElement;
        }
        return el.getClientRects().length > 0;
      };
      const out = [];
      for (const root of roots) {
        if (!vis(root)) continue;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = walker.nextNode())) {
          const txt = n.nodeValue.trim();
          if (txt && vis(n.parentElement)) out.push(txt);
        }
      }
      return out;
    };
    window.__FORBIDDEN = /\b(multiplayer|multijoueur|squad raid|lobby|salon|server browser|serveurs|log\s?in|sign\s?in|se connecter|account|compte|friends|amis|ranking|classement)\b/i;
    window.__forbiddenIn = (rootSel) => window.__visText(rootSel).filter((t) => window.__FORBIDDEN.test(t));
  });

  // (e) "A fork of Riposte" not on visible title screen, lives in Credits.
  const mainText = await page.evaluate(() => window.__visText('#scr-main').join(' | '));
  assert.equal(/fork of riposte/i.test(mainText), false, 'title screen does not say "fork of Riposte"');
  await page.click('#efcCreditsBtn');
  await page.waitForFunction(() => UI.screen === 'credits', null, { timeout: 10000 });
  await page.waitForFunction(() => window.__visText('#scr-credits').length > 0, null, { timeout: 30000, polling: 100 }); // the screen fades in
  const creditsText = await page.evaluate(() => window.__visText('#scr-credits').join(' | '));
  assert.match(creditsText, /fork of riposte/i, 'Credits carries "fork of Riposte"');
  await page.click('#scr-credits .back');
  await page.waitForFunction(() => UI.screen === 'main', null, { timeout: 10000 });
  await page.waitForFunction(() => window.__visText('#scr-main').length > 0, null, { timeout: 30000, polling: 100 }); // faded in, or the text checks see nothing

  // (d) Build number bottom-link style (no box) and one tap opens changelog.
  const buildInfo = await page.evaluate(() => {
    const el = document.getElementById('efcBuild');
    const cs = getComputedStyle(el);
    return {
      text: el.textContent.trim(),
      bg: cs.backgroundColor,
      bw: [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth],
      br: cs.borderRadius,
      tt: cs.textTransform,
      ff: cs.fontFamily,
    };
  });
  assert.match(buildInfo.text, /^build\s+[0-9a-f]+/i, `build text format: ${buildInfo.text}`);
  assert.equal(buildInfo.bg, 'rgba(0, 0, 0, 0)', 'build link has no background box');
  assert.deepEqual(buildInfo.bw, ['0px', '0px', '0px', '0px'], 'build link has no border');
  assert.equal(buildInfo.br, '0px', 'build link has no rounded box');
  assert.equal(buildInfo.tt, 'uppercase', 'build link is uppercase');
  assert.match(buildInfo.ff, /Barlow Condensed/i, `build link font: ${buildInfo.ff}`);

  await page.click('#efcBuild');
  await page.waitForFunction(() => !!document.getElementById('efcLoyaCl')?.open, null, { timeout: 30000 });
  const cl = await page.evaluate(() => ({
    h2: document.querySelector('#efcLoyaCl h2')?.textContent || '',
    days: document.querySelectorAll('#efcLoyaCl .efc-cl-day').length,
  }));
  assert.match(cl.h2, /^Changelog/i, 'single tap opens Changelog dialog');
  assert.ok(cl.days >= 1, 'changelog has at least one day entry');
  await page.click('#efcLoyaCl .efc-cl-x');
  assert.equal(await page.evaluate(() => !!document.getElementById('efcLoyaCl')?.open), false, 'changelog closes cleanly');

  // (b) Solo only on main menu.
  const mainBad = await page.evaluate(() => ({
    text: window.__forbiddenIn('#scr-main'),
    shownIds: ['efcMmSquad', 'acctChip', 'rankBtn', 'friendsBtn', 'commBtn', 'notifBtn'].filter((id) => {
      const el = document.getElementById(id);
      if (!el) return false;
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const cs = getComputedStyle(cur);
        if (cs.display === 'none' || cs.visibility === 'hidden' || cur.hidden) return false;
        cur = cur.parentElement;
      }
      return el.getClientRects().length > 0;
    }),
  }));
  assert.deepEqual(mainBad.text, [], `main menu forbidden text: ${JSON.stringify(mainBad.text)}`);
  assert.deepEqual(mainBad.shownIds, [], `main menu hidden social/multi elements visible: ${JSON.stringify(mainBad.shownIds)}`);

  // (b) Solo only in every Settings tab.
  await page.click('#efcMmSettings');
  await page.waitForFunction(() => UI.screen === 'options', null, { timeout: 10000 });
  await page.waitForFunction(() => window.__visText('#scr-options').length > 0, null, { timeout: 30000, polling: 100 }); // faded in, or the text checks see nothing
  const tabCount = await page.locator('#optMenu .tabs button').count();
  assert.ok(tabCount >= 1, 'Settings tabs exist');
  const optBad = [];
  for (let i = 0; i < tabCount; i++) {
    const tabBtn = page.locator('#optMenu .tabs button').nth(i);
    if (!(await tabBtn.isVisible())) continue;
    const label = (await tabBtn.textContent())?.trim() || `tab-${i}`;
    await tabBtn.click();
    const bad = await page.evaluate(() => window.__forbiddenIn('#scr-options'));
    if (bad.length) optBad.push({ tab: label, bad });
  }
  assert.deepEqual(optBad, [], `Settings forbidden entries: ${JSON.stringify(optBad)}`);
  await page.click('#scr-options .back');
  await page.waitForFunction(() => UI.screen === 'main', null, { timeout: 10000 });
  await page.waitForFunction(() => window.__visText('#scr-main').length > 0, null, { timeout: 30000, polling: 100 }); // faded in, or the text checks see nothing

  // (a) Fresh profile disables Riposte countdown and never plays st_start / countdown ticks / beeps.
  const cdDefault = await page.evaluate(() => {
    initAudio();
    window.__sndLog = [];
    const origPlay = sfxPlay;
    const origAnn = sfxAnnounce;
    const origUi = sfxUi;
    sfxPlay = (id, ...a) => { window.__sndLog.push({ fn: 'sfxPlay', id: String(id || '') }); return origPlay(id, ...a); }; // eslint-disable-line no-global-assign
    sfxAnnounce = (line, sting, ...a) => { window.__sndLog.push({ fn: 'sfxAnnounce', id: String(line || ''), sting: String(sting || '') }); return origAnn(line, sting, ...a); }; // eslint-disable-line no-global-assign
    sfxUi = (k, ...a) => { window.__sndLog.push({ fn: 'sfxUi', id: String(k || '') }); return origUi(k, ...a); }; // eslint-disable-line no-global-assign
    LOCK.fallback = true;
    return window.MATCH_COUNTDOWN;
  });
  assert.equal(cdDefault, 0, 'fresh profile sets window.MATCH_COUNTDOWN = 0');

  // Launch Quick raid via the real UI (90-efc-loya-bridge.js intercepts #efcRaidGo to open loyaop).
  await page.click('#efcMmRaid');
  await page.waitForFunction(() => UI.screen === 'raid', null, { timeout: 30000 });
  await page.click('#efcRaidGo');
  await page.waitForFunction(() => UI.screen === 'loyaop', null, { timeout: 30000 });
  await page.click('#efcLoActs [data-lo="ready"]');
  await page.waitForFunction(() => UI.screen === 'deploy' || MATCH.state === 'playing', null, { timeout: 300000, polling: 300 });
  if (await page.evaluate(() => UI.screen === 'deploy' && MATCH.state !== 'playing')) {
    await page.click('#depGo');
  }
  await page.waitForFunction(() => MATCH.state === 'playing', null, { timeout: 300000, polling: 300 });

  const quickCheck = await page.evaluate(() => {
    GPUX.halt = true;
    for (let i = 0; i < 10; i++) matchTick(1 / 30, false);
    pauseGame();
    const pauseBad = window.__forbiddenIn('#pause');
    // Explicitly exercise 09y-decompte.js countdown path with spies active.
    const prevCd = window.MATCH_COUNTDOWN;
    window.MATCH_COUNTDOWN = 3;
    cdStart();
    cdShow(3, true);
    cdShow(2, false);
    cdShow(1, false);
    cdGo(false);
    window.MATCH_COUNTDOWN = prevCd;
    const sounds = window.__sndLog.slice();
    window.__sndLog.length = 0;
    endMatch();
    toMenu('main');
    GPUX.halt = false;
    return { pauseBad, sounds };
  });
  assert.deepEqual(quickCheck.pauseBad, [], `pause menu forbidden entries: ${JSON.stringify(quickCheck.pauseBad)}`);
  await page.waitForFunction(() => MATCH.state === 'menu' && UI.screen === 'main', null, { timeout: 30000 });

  // Launch Tutorial & Firing Range via real UI.
  await page.click('#efcMmRange');
  await page.waitForFunction(() => MATCH.state === 'playing' && typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active, null, { timeout: 300000, polling: 300 });
  const rangeSounds = await page.evaluate(() => {
    GPUX.halt = true;
    for (let i = 0; i < 10; i++) matchTick(1 / 30, false);
    return window.__sndLog.slice();
  });

  const badSoundRe = /st_start|cd_|countdown|beep/i;
  const badQuick = quickCheck.sounds.filter((s) => badSoundRe.test(s.id) || badSoundRe.test(s.sting || ''));
  const badRange = rangeSounds.filter((s) => badSoundRe.test(s.id) || badSoundRe.test(s.sting || ''));
  assert.deepEqual(badQuick, [], `forbidden round-start sound in Quick raid/countdown: ${JSON.stringify(badQuick)}`);
  assert.deepEqual(badRange, [], `forbidden round-start sound in Range: ${JSON.stringify(badRange)}`);

  // (c) Island page title (fresh page after closing game page to avoid SwiftShader stall).
  await page.close();
  const islandPage = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  islandPage.setDefaultTimeout(90000);
  watchErrors(islandPage);
  await islandPage.goto(`${base}/island.html`, { timeout: 90000 });
  assert.equal(await islandPage.title(), TITLE_WANT, 'island page title matches LoYa spec');
  await islandPage.close();

  // (f) No page errors.
  assert.deepEqual(errors, []);
  console.log('title rules ok', JSON.stringify({
    build: buildInfo.text,
    changelogDays: cl.days,
    settingsTabs: tabCount,
    quickSoundCalls: quickCheck.sounds.length,
    rangeSoundCalls: rangeSounds.length,
  }));
} finally {
  await browser.close();
  if (srv) srv.close();
}
