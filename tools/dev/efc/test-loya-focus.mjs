// LoYa S6 (src/efc/89-efc-loya-focus.js): when the tab or window loses focus (blur / visibilitychange hidden), the audio context
// is suspended and playing <audio> elements pause; already-paused <audio> elements stay paused on return; leaving twice in a row
// preserves the remembered list; and returning resumes the audio context and previously playing elements with no page errors.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270, settings: { quality: 'low', map: 'claudov' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(() => {
    const makeAudio = (initiallyPaused) => {
      const el = document.createElement('audio');
      let pausedState = initiallyPaused;
      let pauseCalls = 0, playCalls = 0;
      Object.defineProperty(el, 'paused', { configurable: true, get: () => pausedState });
      el.pause = () => { pauseCalls++; pausedState = true; };
      el.play = () => { playCalls++; pausedState = false; return Promise.resolve(); };
      el.stats = () => ({ paused: el.paused, pauseCalls, playCalls });
      document.body.appendChild(el);
      return el;
    };

    const playingEl = makeAudio(false);
    const idleEl = makeAudio(true);
    const origCtx = AU.ctx;
    const ctxSpy = {
      state: 'running', suspends: 0, resumes: 0,
      suspend() { this.suspends++; this.state = 'suspended'; return Promise.resolve(); },
      resume() { this.resumes++; this.state = 'running'; return Promise.resolve(); },
    };
    let hidden = false;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
    AU.ctx = ctxSpy;
    EFC_LOYA_FOCUS.away = false;
    EFC_LOYA_FOCUS.paused = [];

    const snap = () => ({
      away: EFC_LOYA_FOCUS.away,
      listLen: EFC_LOYA_FOCUS.paused.length,
      listOnlyPlaying: EFC_LOYA_FOCUS.paused.length === 1 && EFC_LOYA_FOCUS.paused[0] === playingEl,
      ctx: { state: ctxSpy.state, suspends: ctxSpy.suspends, resumes: ctxSpy.resumes },
      playing: playingEl.stats(),
      idle: idleEl.stats(),
    });

    const out = {};
    try {
      // (a) first blur suspends running AU.ctx and pauses playing <audio>, leaving idle <audio> untouched
      window.dispatchEvent(new Event('blur'));
      out.afterBlur = snap();

      // (d) leaving twice (second blur + visibilitychange while hidden) keeps the captured list intact
      window.dispatchEvent(new Event('blur'));
      hidden = true;
      document.dispatchEvent(new Event('visibilitychange'));
      out.afterSecondLeave = snap();

      // focus while still hidden must not resume yet
      window.dispatchEvent(new Event('focus'));
      out.focusWhileHidden = snap();

      // (b) & (c) visibility returns: AU.ctx and playingEl resume, idleEl stays paused (never played)
      hidden = false;
      document.dispatchEvent(new Event('visibilitychange'));
      out.afterReturn = snap();

      // second leave/return cycle via blur -> focus
      window.dispatchEvent(new Event('blur'));
      out.secondCycleBlur = snap();
      window.dispatchEvent(new Event('focus'));
      out.secondCycleFocus = snap();
    } finally {
      delete document.hidden;
      AU.ctx = origCtx;
      EFC_LOYA_FOCUS.away = false;
      EFC_LOYA_FOCUS.paused = [];
      playingEl.remove();
      idleEl.remove();
    }
    return out;
  });
  console.log(JSON.stringify(r));

  assert.equal(r.afterBlur.away, true, 'blur marks away=true');
  assert.equal(r.afterBlur.listOnlyPlaying, true, 'paused list tracks only playing element');
  assert.deepEqual(r.afterBlur.ctx, { state: 'suspended', suspends: 1, resumes: 0 }, 'blur suspends running AudioContext');
  assert.deepEqual(r.afterBlur.playing, { paused: true, pauseCalls: 1, playCalls: 0 }, 'playing <audio> is paused');
  assert.deepEqual(r.afterBlur.idle, { paused: true, pauseCalls: 0, playCalls: 0 }, 'already-paused <audio> not paused again');

  assert.equal(r.afterSecondLeave.away, true);
  assert.equal(r.afterSecondLeave.listOnlyPlaying, true, 'leaving twice in a row preserves paused list');
  assert.deepEqual(r.afterSecondLeave.ctx, { state: 'suspended', suspends: 1, resumes: 0 }, 'no duplicate suspend when already away');
  assert.deepEqual(r.afterSecondLeave.playing, { paused: true, pauseCalls: 1, playCalls: 0 }, 'no duplicate pause when already away');

  assert.equal(r.focusWhileHidden.away, true, 'focus while document.hidden stays away');
  assert.equal(r.focusWhileHidden.ctx.state, 'suspended');
  assert.equal(r.focusWhileHidden.playing.playCalls, 0);

  assert.equal(r.afterReturn.away, false, 'visibility return clears away');
  assert.equal(r.afterReturn.listLen, 0, 'paused list cleared on return');
  assert.deepEqual(r.afterReturn.ctx, { state: 'running', suspends: 1, resumes: 1 }, 'return resumes suspended AudioContext');
  assert.deepEqual(r.afterReturn.playing, { paused: false, pauseCalls: 1, playCalls: 1 }, 'previously playing <audio> plays again');
  assert.deepEqual(r.afterReturn.idle, { paused: true, pauseCalls: 0, playCalls: 0 }, 'already-paused <audio> is NOT resumed');

  assert.equal(r.secondCycleBlur.away, true);
  assert.deepEqual(r.secondCycleBlur.ctx, { state: 'suspended', suspends: 2, resumes: 1 });
  assert.deepEqual(r.secondCycleBlur.playing, { paused: true, pauseCalls: 2, playCalls: 1 });

  assert.equal(r.secondCycleFocus.away, false);
  assert.equal(r.secondCycleFocus.listLen, 0);
  assert.deepEqual(r.secondCycleFocus.ctx, { state: 'running', suspends: 2, resumes: 2 });
  assert.deepEqual(r.secondCycleFocus.playing, { paused: false, pauseCalls: 2, playCalls: 2 });
  assert.deepEqual(r.secondCycleFocus.idle, { paused: true, pauseCalls: 0, playCalls: 0 });

  assert.deepEqual(errors, []);
  console.log('test-loya-focus: ok');
} finally { await browser.close(); }
