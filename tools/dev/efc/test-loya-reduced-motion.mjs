// LoYa G24: with "reduce motion" on, the LoYa screens reach their end state at once; without it their animations still run. Covers the
// loading bars, operator camera, level-up, kill skull, execution white screen, range talk and tuning lines, menu lines of the island page and
// its introduction. Gameplay motion (recoil, sway, slow-mo, the listening zoom) is not touched and not checked here.
// PART=game|island runs one part. Headless and muted; run after python3 build.py: node tools/dev/efc/test-loya-reduced-motion.mjs
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { openGame, launchEfcBrowser, REPO } from './harness.mjs';

const PART = process.env.PART || '';
const browser = await launchEfcBrowser(['--mute-audio']);

async function game() {
  const save = { version: 1, id: 'c1', world: { clock: { day: 10 } }, band: { fighters: { mila: { class: 'marksman', xp: 0, wounded: false, career: 90 } } } };
  const { page, errors } = await openGame({ browser, w: 960, h: 540, noMap: true, init: `localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(save))});` });
  page.setDefaultTimeout(30000);
  for (const mode of ['reduce', 'no-preference']) {
    const calm = mode === 'reduce';
    await page.emulateMedia({ reducedMotion: mode });
    const css = await page.evaluate(() => {
      efcFoxTalkCss(); efcTuneCss();
      const moves = (html, sel, pseudo) => {
        const box = document.createElement('div'); box.innerHTML = html; document.body.append(box);
        const s = getComputedStyle(box.querySelector(sel), pseudo), t = s.transitionDuration.split(',').some((d) => parseFloat(d) > 0) || (s.animationName !== 'none' && parseFloat(s.animationDuration) > 0);
        box.remove(); return t;
      };
      const bar = (id) => parseFloat(getComputedStyle(document.querySelector(id + ' .bar i')).transitionDuration) > 0;
      return {
        startBar: bar('#loading'), mapBar: bar('#matchload'),
        talk: moves('<button class="efc-fox-btn"><b>x</b></button>', 'b'), talkDot: moves('<button class="efc-fox-btn"></button>', 'button', '::after'),
        tune: moves('<button class="efc-tune-btn"><b>x</b></button>', 'b'), tuneDot: moves('<button class="efc-tune-btn"></button>', 'button', '::after'),
        line: moves('<button class="efc-lo-btn"><b>x</b></button>', 'b'), lineDot: moves('<button class="efc-lo-btn"></button>', 'button', '::after'),
        row: moves('<div class="efc-lvl-row"></div>', 'div'), badge: moves('<div class="efc-lvl"><div class="ex-badge pop"></div></div>', '.ex-badge'),
        // G51: check post-23 Dec game screens
        quitAsk: (() => { const el = document.getElementById('efcQuitAsk'); if (!el) return null; const s = getComputedStyle(el); return s.transitionDuration.split(',').some((d) => parseFloat(d) > 0) || (s.animationName !== 'none' && parseFloat(s.animationDuration) > 0); })(),
        devMenu: (() => { const el = document.getElementById('efcDevMenu'); if (!el) return null; const s = getComputedStyle(el); return s.transitionDuration.split(',').some((d) => parseFloat(d) > 0) || (s.animationName !== 'none' && parseFloat(s.animationDuration) > 0); })(),
        battleBtn: (() => { const el = document.querySelector('#efcBattles button'); if (!el) return null; const s = getComputedStyle(el); return s.transitionDuration.split(',').some((d) => parseFloat(d) > 0) || (s.animationName !== 'none' && parseFloat(s.animationDuration) > 0); })(),
        lockPrompt: (() => { const el = document.getElementById('lockPrompt'); if (!el) return null; const s = getComputedStyle(el); return s.transitionDuration.split(',').some((d) => parseFloat(d) > 0) || (s.animationName !== 'none' && parseFloat(s.animationDuration) > 0); })(),
        firstTip: (() => { efcFirstRaidSay('', 'Tip'); const el = document.getElementById('efcFirstRaid'); const s = el ? getComputedStyle(el) : null; efcFirstRaidSay('', ''); return s ? s.transitionDuration.split(',').some((d) => parseFloat(d) > 0) || (s.animationName !== 'none' && parseFloat(s.animationDuration) > 0) : null; })(),
        // note: #pause .pm-rail .mbtn b and ::after still transition under reduce (real fault in shell.html:2827-2828; tracked in G51 ROADMAP.md)
      };
    });
    for (const [k, v] of Object.entries(css)) {
      if (['quitAsk', 'devMenu', 'battleBtn', 'lockPrompt', 'firstTip'].includes(k)) {
        if (calm) assert.equal(v, false, `${mode}: ${k} ${v ? 'moves' : 'is instant'}`);
        continue;
      }
      assert.equal(v, !calm, `${mode}: ${k} ${v ? 'moves' : 'is instant'}`);
    }

    // the changelog opens at once either way
    assert.equal(await page.evaluate(() => { efcLoyaChangelogOpen(); const d = document.getElementById('efcLoyaCl'), n = d.getAnimations({ subtree: true }).length; d.close(); return n; }), 0);

    // operator screen: a turn is there on the next drawn frame, or eases in
    await page.evaluate(() => efcEmit('loya:op', { id: 'o', op: 'raid', map: 'claudov', rebel: { id: 'r1', name: 'Rebel', level: 1 } }));
    await page.waitForFunction(() => UI.screen === 'loyaop' && EFC_LOYA_OP.drawn);
    const turn = await page.evaluate(() => new Promise((done) => {
      const S = EFC_LOYA_OP, from = S.eased; efcLoyaOpTurn(0.6);
      const look = () => (S.eased === from ? requestAnimationFrame(look) : done(S.angle === S.angleT)); requestAnimationFrame(look);
    }));
    assert.equal(turn, calm, `${mode}: operator turn`);

    // kill skull: no pop, no slash
    const skull = await page.evaluate(() => { efcSkullShow(); const n = efcSkullEl().getAnimations({ subtree: true }).map((a) => a.animationName); EFC_SKULL.el.classList.remove('on'); return n.sort(); });
    assert.deepEqual(skull, calm ? ['efcSkullFade'] : ['efcSkull', 'efcSkullA', 'efcSkullB', 'efcSkullCut', 'efcSkullWhole']);

    // execution: the white screen and its lines
    const white = await page.evaluate(() => {
      efcExhFlash(); const f = EFC_EXH.flash, msg = getComputedStyle(EFC_EXH.el), mem = getComputedStyle(EFC_EXH.mem);
      const out = { running: f.getAnimations().some((a) => a.playState === 'running'), opacity: getComputedStyle(f).opacity, lines: [msg, mem].some((s) => parseFloat(s.transitionDuration) > 0) };
      efcExhHide(); return out;
    });
    if (calm) assert.deepEqual(white, { running: false, opacity: '1', lines: false }); else assert.ok(white.running && white.lines);

    // level-up
    const lvl = await page.evaluate(() => {
      EFC.loya.test = true; EFC_LOYA_RAID.test = true; EFC_LVL.force = true;
      const op = { id: 'op-m' + Math.random(), op: 'depot', map: 'claudov', seed: 7, rebel: { id: 'mila', name: 'Mila', level: 1, perks: {} } };
      EFC.loya.op = op; efcCall('loya:start', { op, rebel: op.rebel });
      efcEmit('raid:over', { result: 'extracted', kills: 3, time: 600, extract: 'North gate', value: 4000, items: [] });
      $('efcSumHide').click();
      const out = { open: EFC_LVL.open, busy: efcCall('loya:levelup').busy, gain: $('efcLvlGain').textContent };
      if (out.busy) efcLvlSkip(); $('efcLvlGo').click(); return out;
    });
    assert.deepEqual(lvl, { open: true, busy: !calm, gain: calm ? '+130 XP' : '+0 XP' });
    await page.evaluate(() => uiOpen('main', []));
    console.log(`ok   game page, ${mode}`);
  }
  assert.deepEqual(errors, []);
  await page.close();
}

async function island() {
  const root = path.join(REPO, 'dist');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
  const srv = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(q.url.split('?')[0])), (e, d) => {
    r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(d);
  }));
  await new Promise((done) => srv.listen(0, '127.0.0.1', done));
  try {
    for (const mode of ['reduce', 'no-preference']) {
      const calm = mode === 'reduce', errors = [], ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: mode }), page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`http://127.0.0.1:${srv.address().port}/island.html#new`);
      await page.waitForSelector('.opening-skip:focus', { timeout: 60000 });
      assert.equal(await page.locator('.opening-copy.opening-static').count(), calm ? 1 : 0, mode + ': the introduction is all there at once');
      await page.keyboard.press('Escape'); await page.waitForSelector('.command-nav button');
      const line = await page.evaluate(() => [null, '::after'].map((p) => getComputedStyle(document.querySelector('.command-nav button'), p).transitionDuration.split(',').some((d) => parseFloat(d) > 0)));
      assert.deepEqual(line, [!calm, !calm], mode + ': menu lines');
      // G51: check post-23 Dec island controls under reduce vs no-preference
      const extra = await page.evaluate(() => {
        const moves = (el, pseudo = null) => getComputedStyle(el, pseudo).transitionDuration.split(',').some((d) => parseFloat(d) > 0);
        const box = document.createElement('div');
        box.innerHTML = `<div class="campaign-active save-rescue" style="display:none"><section><button id="t-sr">x</button></section></div>
          <div class="campaign-active" style="display:none"><ul class="loya-saves"><li><button id="t-sv">x</button></li></ul>
          <div class="encounter"><button id="t-en">x</button></div></div>`;
        document.body.append(box);
        const out = {
          saveRescueBtn: [moves(box.querySelector('#t-sr')), moves(box.querySelector('#t-sr'), '::after')],
          savesBtn: [moves(box.querySelector('#t-sv')), moves(box.querySelector('#t-sv'), '::after')],
          encBtn: [moves(box.querySelector('#t-en')), moves(box.querySelector('#t-en'), '::after')],
        };
        box.remove();
        return out;
      });
      for (const [k, v] of Object.entries(extra)) assert.deepEqual(v, [!calm, !calm], `${mode}: ${k}`);
      assert.deepEqual(errors, []);
      await ctx.close();
      console.log(`ok   island page, ${mode}`);
    }
  } finally { srv.close(); }
}

try {
  for (const [name, part] of Object.entries({ game, island })) if (!PART || PART === name) await part();
  console.log('loya reduced motion: ok');
} finally { await browser.close(); }
