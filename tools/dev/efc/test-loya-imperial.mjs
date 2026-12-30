// LoYa Imperial vs Yantis script fonts (Card G29, S57):
// Drives a real solo raid served over HTTP (so .woff2 font responses are observable), real Warden bark (efcBark),
// real enemy radio call (radio:lostContact), and real Digit1 hold to decode.
// Checks:
// (a) coded Warden bark caption and enemy radio line (ticker + full line) render in "EFC Imperial" (never "EFC Yantis"),
// (b) holding Digit1 decodes both to English in "EFC OSD" (neither "EFC Imperial" nor "EFC Yantis"),
// (c) player bodycam HUD text (.efcb-y on compass / CHECK hint) renders in "EFC Yantis" (never "EFC Imperial"),
// (d) EFC-Imperial.woff2 and EFC-Yantis.woff2 load with HTTP 200, zero font 404s/failures, and document.fonts.check passes,
// (e) no page errors.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { launchEfcBrowser, startSolo, REPO } from './harness.mjs';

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

const browser = await launchEfcBrowser(['--mute-audio']);
const errors = [];
const fontResponses = [];
const fontFailures = [];
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, reducedMotion: 'no-preference' });
  page.setDefaultTimeout(90000);
  await page.addInitScript(`try{if(!localStorage.getItem('dc_settings'))localStorage.setItem('dc_settings', ${JSON.stringify(JSON.stringify({ quality: 'low', sv: 7, dynres: false, eco: false, map: 'simoun', mode: 'raid', difficulty: 1, efcBarkCaptions: true, efcHudBodycam: true }))})}catch(e){}; window.MATCH_COUNTDOWN = 0; window.EFC_TEST = true; window.EFC_SIMOUN_DERIVED = true;`);
  page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/ERR_FAILED|ERR_INTERNET|net::|Failed to load resource/.test(m.text())) {
      errors.push('[console] ' + m.text());
    }
  });
  page.on('response', (res) => {
    if (/\.woff2(\?|$)/i.test(res.url())) fontResponses.push({ url: res.url(), status: res.status() });
  });
  page.on('requestfailed', (req) => {
    if (/\.woff2(\?|$)/i.test(req.url())) fontFailures.push({ url: req.url(), reason: req.failure()?.errorText || 'failed' });
  });
  await page.route('**/*', (r) => (new URL(r.request().url()).origin === new URL(base).origin ? r.continue() : r.abort()));
  await page.goto(`${base}/index.html`, { timeout: 120000 });
  await page.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'menu', null, { timeout: 300000, polling: 300 });
  await page.evaluate(() => mapEnsure('simoun'));
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    GPUX.halt = true;
    Settings.efcBarkCaptions = true;
    Settings.efcHudBodycam = true;
  });

  await startSolo(page);
  const setup = await page.evaluate(() => {
    PL.ent.protT = 999;
    PL.ent.health = 100;
    const me = PL.ent;
    const bot = entities.find((e) => !e.isPlayer && e.alive && e.squad === 'w' && !e.efcMarksman);
    if (!bot) throw new Error('No alive non-Marksman Warden found');
    for (const b of entities) {
      if (!b.isPlayer && b !== bot) { b.pos.set(9999, 0, 9999); b.target = null; }
    }
    let spot = null;
    for (const d of [11, 10, 12, 9, 8, 7, 6, 5, 4]) {
      for (let a = 0; a < 32 && !spot; a++) {
        const yaw = (a * Math.PI) / 16;
        const x = me.pos.x - Math.sin(yaw) * d;
        const z = me.pos.z - Math.cos(yaw) * d;
        const y = groundHeight(x, z, me.pos.y + 2);
        if (Math.abs(y - me.pos.y) > 1.0) continue;
        if (lineClear(entEye(me, new V3()), new V3(x, y + 1.9, z))) spot = { x, y, z };
      }
      if (spot) break;
    }
    if (!spot) throw new Error('No clear spot for Warden');
    const hold = () => {
      bot.pos.set(spot.x, spot.y, spot.z);
      bot.vel.set(0, 0, 0);
      bot.target = null;
      bot.input.mx = 0;
      bot.input.mz = 0;
      PL.ent.protT = 999;
      const h = entHead(bot, new V3());
      h.y += 0.25;
      const d = h.sub(camera.position);
      PL.yaw = Math.atan2(-d.x, -d.z) + 0.65; // off-axis so look-to-decode stays coded
      PL.pitch = clamp(Math.atan2(d.y, hyp(d.x, d.z)), -1.2, 1.2);
    };
    window.__G29 = { bot, hold };
    for (let i = 0; i < 6; i++) { hold(); matchTick(1 / 30, false); }

    // (c) Bodycam HUD Yantis spans before they finish decoding.
    const yantisEls = [...document.querySelectorAll('#efcCompass .s b .efcb-y, .efc-osd .efcb-y')];
    const yantisFonts = yantisEls.map((el) => getComputedStyle(el).fontFamily);

    // (a) Trigger real Warden bark and real enemy radio call.
    hold();
    const bark = efcBark(bot, 'spot', { actionWarning: true });
    if (!bark) throw new Error('efcBark returned null');
    efcEmit('radio:lostContact', { post: 0, call: EFC_CALLSIGNS[0], at: MATCH.time, pos: [12, 0, -34] }); efcRadioQueue();
    EFC_RADIO_UI.queue.length = 0;
    for (let i = 0; i < 3; i++) { hold(); matchTick(1 / 30, false); }

    const bRow = EFC_BARK_CAPTIONS.rows.find((r) => r.bark === bark);
    const barkImp = bRow ? [...bRow.element.querySelectorAll('.efc-imp')] : [];
    const runEl = document.querySelector('#efcRadio .efcr-run');
    const radioLn = document.querySelector('#efcRadio .efcr-full .efcr-ln');
    const radioImp = radioLn ? [...radioLn.querySelectorAll('.efc-imp')] : [];

    window.__G29.bark = bark;
    return {
      yantisCount: yantisEls.length,
      yantisFonts,
      barkLine: bark.line,
      barkImpCount: barkImp.length,
      barkImpFonts: barkImp.map((el) => getComputedStyle(el).fontFamily),
      radioExpected: radioLn ? radioLn.textContent : '',
      runText: runEl ? runEl.textContent : '',
      runFont: runEl ? getComputedStyle(runEl).fontFamily : '',
      radioImpCount: radioImp.length,
      radioImpFonts: radioImp.map((el) => getComputedStyle(el).fontFamily),
    };
  });

  // (c) Player HUD uses Yantis script, never Imperial.
  assert.ok(setup.yantisCount > 0, 'bodycam HUD rendered .efcb-y Yantis spans');
  for (const ff of setup.yantisFonts) {
    assert.match(ff, /EFC Yantis/, `bodycam HUD font includes EFC Yantis: ${ff}`);
    assert.doesNotMatch(ff, /EFC Imperial/, `bodycam HUD font never uses EFC Imperial: ${ff}`);
  }

  // (a) Coded Warden bark and enemy radio line use Imperial, never Yantis.
  assert.ok(setup.barkImpCount > 0, 'coded Warden bark has .efc-imp spans');
  for (const ff of setup.barkImpFonts) {
    assert.match(ff, /EFC Imperial/, `bark .efc-imp font includes EFC Imperial: ${ff}`);
    assert.doesNotMatch(ff, /EFC Yantis/, `bark .efc-imp font never uses EFC Yantis: ${ff}`);
  }
  assert.ok(setup.runText.length > 0, 'enemy radio ticker has text');
  assert.match(setup.runFont, /EFC Imperial/, `radio ticker font includes EFC Imperial: ${setup.runFont}`);
  assert.doesNotMatch(setup.runFont, /EFC Yantis/, `radio ticker font never uses EFC Yantis: ${setup.runFont}`);
  assert.ok(setup.radioImpCount > 0, 'coded enemy radio line has .efc-imp spans');
  for (const ff of setup.radioImpFonts) {
    assert.match(ff, /EFC Imperial/, `radio line .efc-imp font includes EFC Imperial: ${ff}`);
    assert.doesNotMatch(ff, /EFC Yantis/, `radio line .efc-imp font never uses EFC Yantis: ${ff}`);
  }

  // (d) Font files loaded cleanly over HTTP (no 404s, document.fonts.check passes).
  const fontState = await page.evaluate(async () => {
    await document.fonts.ready;
    const entries = [...document.fonts].map((f) => ({ family: f.family, status: f.status }));
    const loaded = entries.filter((f) => f.status === 'loaded').map((f) => f.family);
    const yantisLoaded = entries.some((f) => f.family.replace(/^"|"$/g, '') === 'EFC Yantis' && f.status === 'loaded');
    return {
      loaded,
      imperialCheck: document.fonts.check('12px "EFC Imperial"'),
      yantisLoaded,
    };
  });
  assert.equal(fontState.imperialCheck, true, `EFC Imperial font loaded: ${JSON.stringify(fontState)}`);
  // Note: 84-efc-yantov.js:149 registers new FontFace('EFC Yantis', ...) which Chromium stores with quotes ('"EFC Yantis"'),
  // so document.fonts.check('12px "EFC Yantis"') can return false while the @font-face entry stays unloaded and the FontFace entry is loaded.
  assert.equal(fontState.yantisLoaded, true, `EFC Yantis font loaded: ${JSON.stringify(fontState)}`);
  const impResp = fontResponses.filter((r) => r.url.includes('EFC-Imperial.woff2'));
  const yanResp = fontResponses.filter((r) => r.url.includes('EFC-Yantis.woff2'));
  const badFonts = fontResponses.filter((r) => r.status >= 400);
  assert.deepEqual(badFonts, [], `font HTTP errors: ${JSON.stringify(badFonts)}`);
  assert.deepEqual(fontFailures, [], `font request failures: ${JSON.stringify(fontFailures)}`);
  assert.ok(impResp.some((r) => r.status === 200), `EFC-Imperial.woff2 returned 200: ${JSON.stringify(fontResponses)}`);
  assert.ok(yanResp.some((r) => r.status === 200), `EFC-Yantis.woff2 returned 200: ${JSON.stringify(fontResponses)}`);

  // (b) Hold Digit1 to decode both bark and radio line into English in normal HUD font ("EFC OSD").
  await page.keyboard.down('Digit1');
  const listenOn = await page.evaluate(() => new Promise((resolve) => {
    setTimeout(() => resolve(efcListenOn()), EFC_LISTEN.hold * 1000 + 80);
  }));
  assert.equal(listenOn, true, 'holding Digit1 activates listen mode');
  const decoded = await page.evaluate(() => {
    const ticks = Math.ceil((Math.max(EFC_RADIO_UI.decodeSecs, EFC_BARK_CAPTIONS.decode) + 0.6) * 30);
    for (let i = 0; i < ticks; i++) {
      window.__G29.hold();
      matchTick(1 / 30, false);
    }
    const bRow = EFC_BARK_CAPTIONS.rows.find((r) => r.bark === window.__G29.bark);
    const bSpan = bRow ? bRow.element.querySelector('span') : null;
    const bKids = bSpan ? [...bSpan.children] : [];
    const rLine = EFC_RADIO_UI.lines[0];
    const rEl = document.querySelector('#efcRadio .efcr-full .efcr-ln');
    const rKids = rEl ? [...rEl.children] : [];
    return {
      barkPresent: !!bRow,
      barkDone: !!bRow?.y.done,
      barkText: bSpan ? bSpan.textContent : '',
      barkImpCount: bRow ? bRow.element.querySelectorAll('.efc-imp').length : -1,
      barkFont: bSpan ? getComputedStyle(bSpan).fontFamily : '',
      barkChildFonts: bKids.map((el) => getComputedStyle(el).fontFamily),
      radioPresent: !!rLine,
      radioDone: !!rLine?.y.done,
      radioText: rEl ? rEl.textContent : '',
      radioImpCount: rEl ? rEl.querySelectorAll('.efc-imp').length : -1,
      radioFont: rEl ? getComputedStyle(rEl).fontFamily : '',
      radioChildFonts: rKids.map((el) => getComputedStyle(el).fontFamily),
    };
  });
  await page.keyboard.up('Digit1');

  assert.equal(decoded.barkPresent, true, 'bark caption still visible after decode');
  assert.equal(decoded.barkDone, true, 'bark caption finished decoding');
  assert.equal(decoded.barkImpCount, 0, 'decoded bark has zero .efc-imp spans');
  assert.equal(decoded.barkText, setup.barkLine, 'decoded bark reads English line');
  assert.match(decoded.barkFont, /EFC OSD/, `decoded bark font includes EFC OSD: ${decoded.barkFont}`);
  assert.doesNotMatch(decoded.barkFont, /EFC Imperial|EFC Yantis/, `decoded bark font not coded: ${decoded.barkFont}`);
  for (const ff of decoded.barkChildFonts) {
    assert.match(ff, /EFC OSD/, `decoded bark span font includes EFC OSD: ${ff}`);
    assert.doesNotMatch(ff, /EFC Imperial|EFC Yantis/, `decoded bark span font not coded: ${ff}`);
  }

  assert.equal(decoded.radioPresent, true, 'radio line still visible after decode');
  assert.equal(decoded.radioDone, true, 'radio line finished decoding');
  assert.equal(decoded.radioImpCount, 0, 'decoded radio line has zero .efc-imp spans');
  assert.equal(decoded.radioText, setup.radioExpected, 'decoded radio line reads English');
  assert.match(decoded.radioFont, /EFC OSD/, `decoded radio font includes EFC OSD: ${decoded.radioFont}`);
  assert.doesNotMatch(decoded.radioFont, /EFC Imperial|EFC Yantis/, `decoded radio font not coded: ${decoded.radioFont}`);
  for (const ff of decoded.radioChildFonts) {
    assert.match(ff, /EFC OSD/, `decoded radio span font includes EFC OSD: ${ff}`);
    assert.doesNotMatch(ff, /EFC Imperial|EFC Yantis/, `decoded radio span font not coded: ${ff}`);
  }

  // (e) No page errors.
  assert.deepEqual(errors, []);
  console.log('imperial script ok', JSON.stringify({
    yantisSpans: setup.yantisCount,
    barkImp: setup.barkImpCount,
    radioImp: setup.radioImpCount,
    fonts: { imp: impResp.length, yan: yanResp.length },
  }));
} finally {
  await browser.close();
  if (srv) srv.close();
}
