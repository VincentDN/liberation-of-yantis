// Enemy tuning board of the Tutorial & Firing Range (ROADMAP S41, range-only): F on the board opens the A4 AI sliders plus spot distance
// and a live Warden list; the tuned row drives the arena's Wardens only and leaves the player's Settings alone until "Copy to my
// Settings"; a short spot distance keeps them from spotting a player farther away. Run after python3 build.py:
// node tools/dev/efc/test-range-tune.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: 1280, h: 720, settings: { map: 'claudov', mode: 'raid', quality: 'low' } });
const ok = (name) => console.log('ok   ' + name);
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && EFC_RANGE.guns.length > 0 && MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
  const r = await page.evaluate(() => {
    for (let k = 0; k < 60; k++) matchTick(1 / 30, false);
    const out = {}, B = EFC_TUNE.board, key = (code) => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true }));
    PL.ent.pos.set((B.x0 + B.x1) / 2, 0, -1.4); PL.ent.vel.set(0, 0, 0);
    for (let k = 0; k < 5; k++) matchTick(1 / 30, false);
    camera.position.set((B.x0 + B.x1) / 2, 1.62, -1.4); camera.lookAt((B.x0 + B.x1) / 2, 1.4, -3); camera.updateMatrixWorld();
    const it = efcRangePick(); out.pick = it && it.kind; out.prompt = EFC_RANGE.prompt.textContent;
    const before = JSON.stringify(EFC_AI_KNOBS.map((k) => Settings['efcAi_' + k[0]])) + Settings.efcAiPreset;
    key('KeyF');
    out.open = EFC_TUNE.open; out.sliders = EFC_TUNE.el.querySelectorAll('input[type=range]').length; out.overlay = efcUiOverlayOpen();
    for (let k = 0; k < 10; k++) matchTick(1 / 30, false);
    out.live = EFC_TUNE.el.querySelectorAll('.efc-tune-live li').length;
    const w = EFC_ROOMS.wardens[0], mine = botDiff(null).react[0];
    const inp = EFC_TUNE.el.querySelector('[data-k="react"]'); inp.value = '0.9'; inp.dispatchEvent(new Event('input', { bubbles: true }));
    out.arena = botDiff(w).react[0]; out.player = botDiff(null).react[0]; out.mine = mine;
    out.out = EFC_TUNE.el.querySelector('[data-k="react"]').previousElementSibling.textContent;
    out.settingsSame = before === JSON.stringify(EFC_AI_KNOBS.map((k) => Settings['efcAi_' + k[0]])) + Settings.efcAiPreset;
    // spot distance 5 m: a player 15 m away in plain view stays unseen
    const sp = EFC_TUNE.el.querySelector('#efcTuneSpot'); sp.value = '5'; sp.dispatchEvent(new Event('input', { bubbles: true }));
    out.spotTxt = sp.previousElementSibling.textContent;
    key('Escape'); out.closed = !EFC_TUNE.open && MATCH.state === 'playing';
    efcRoomsReset(); for (let k = 0; k < 10; k++) matchTick(1 / 30, false);
    const aw = () => Math.max(...EFC_ROOMS.wardens.filter((b) => b.alive).map((b) => (b.aw && b.aw.get(PL.ent)) || 0));
    efcGraceCheck(PL.ent); PL.ent.efcGrace.on = false; // the insertion grace may still run on a fast page load, and hides him at any distance
    const run = () => { for (let k = 0; k < 90; k++) { PL.ent.pos.set(0, 0, -6.5); PL.ent.vel.set(0, 0, 0); PL.ent.health = 100; matchTick(1 / 30, false); } return +aw().toFixed(2); };
    out.awNear = run();
    EFC_TUNE.spotM = 100; out.awOff = run(); for (let k = 0; k < 6 && !out.awOff; k++) out.awOff = run(); // they may all be looking away for a few seconds
    // copy to Settings
    key('KeyF'); out.reopen = EFC_TUNE.open;
    EFC_TUNE.el.querySelector('[data-act="copy"]').click();
    out.copied = Settings.efcAiPreset === 'custom' && Math.abs(Settings.efcAi_react - 0.9) < 1e-9 && Math.abs(botDiff(null).react[0] - 0.9) < 1e-9;
    EFC_TUNE.el.querySelector('[data-act="close"]').click(); out.closed2 = !EFC_TUNE.open;
    return out;
  });
  console.log(JSON.stringify(r));
  assert.equal(r.pick, 'tune'); assert.match(r.prompt, /Use\s*Enemy tuning board/);
  assert.ok(r.open && r.overlay && r.sliders === 12, 'F opens the panel with 11 AI sliders and spot distance');
  assert.equal(r.live, 6, 'six Wardens listed');
  assert.ok(Math.abs(r.arena - 0.9) < 1e-9 && r.player === r.mine && r.settingsSame, 'arena Wardens take the tuned row, the player\'s own row and Settings do not change');
  assert.equal(r.out, '0.90 s'); assert.equal(r.spotTxt, '5 m'); assert.ok(r.closed, 'Escape closes, play goes on');
  assert.ok(r.awNear === 0 && r.awOff > 0, `spot distance 5 m: unseen (${r.awNear}); off: spotted (${r.awOff})`);
  assert.ok(r.reopen && r.copied && r.closed2, 'Copy to my Settings writes a custom AI row');
  ok('tuning board: range-only sliders and spot distance drive the arena Wardens, live list, Copy to my Settings, Escape and Close');
  assert.deepEqual(errors, []); ok('no page errors');
} finally { await browser.close(); }
