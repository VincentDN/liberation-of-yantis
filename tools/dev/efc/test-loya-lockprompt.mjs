// LoYa S17 (src/efc/90c-efc-loya-lockprompt.js, #lockPrompt in shell.html): before the mouse has ever been captured in a match, the
// lock prompt reads "Click to play"; after taking pointer lock once in that match it switches to "Click to resume"; and a new match
// (with a fresh MATCH.events array) resets the prompt back to "Click to play", with no page errors.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270, settings: { quality: 'low', map: 'claudov' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(async () => {
    const flush = () => new Promise((resolve) => queueMicrotask(resolve));
    const el = document.getElementById('lockPrompt');
    const read = () => ({ show: el.classList.contains('show'), text: el.querySelector('b')?.textContent || null });
    const svg = el.querySelector('svg'), hint = el.querySelector('span');
    const out = {
      style: {
        svgHidden: !!svg && getComputedStyle(svg).display === 'none',
        spanHidden: !!hint && getComputedStyle(hint).display === 'none',
      },
    };

    // Playwright page.evaluate runs with CDP userGesture: true; shadow navigator.userActivation (with LOCK.inputT stale)
    // and document.pointerLockElement so requestLock() enters the prompt flow just as in a real non-gesture session.
    let locked = false;
    Object.defineProperty(navigator, 'userActivation', { configurable: true, value: { isActive: false, hasBeenActive: false } });
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => (locked ? canvas : null) });
    LOCK.inputT = -1e9;
    try {
      // (a) first solo match, before the mouse was ever captured
      LOCK.fallback = false; LOCK.quiet = false; LOCK.scriptExit = false;
      requestLock();
      await flush();
      const ev1 = MATCH.events;
      out.firstBefore = read();
      out.ev1Unset = EFC_LOCKP.ev !== ev1;

      // (b) take pointer lock once via pointerlockchange, lose it to pause, resume without gesture -> "Click to resume"
      locked = true;
      document.dispatchEvent(new Event('pointerlockchange'));
      await flush();
      out.whileLocked = Object.assign(read(), { tracked: EFC_LOCKP.ev === ev1 });

      LOCK.resumeT = -1e9;
      locked = false;
      document.dispatchEvent(new Event('pointerlockchange'));
      out.pausedState = MATCH.state;

      resumeGame();
      LOCK.quiet = false;
      requestLock();
      await flush();
      out.afterLock = read();

      // (c) return to menu and start a second match (new MATCH.events) -> "Click to play" again
      toMenu();
      await flush();
      out.inMenu = { state: MATCH.state, show: el.classList.contains('show') };

      LOCK.fallback = false; LOCK.quiet = false; LOCK.scriptExit = false;
      startMatch({});
      await flush();
      out.secondMatch = Object.assign(read(), { newEvents: MATCH.events !== ev1, prevTracked: EFC_LOCKP.ev === ev1 });
    } finally {
      delete document.pointerLockElement;
      delete navigator.userActivation;
      LOCK.fallback = true;
    }
    return out;
  });
  console.log(JSON.stringify(r));
  assert.equal(r.style.svgHidden, true, 'S17 look hides the mouse icon');
  assert.equal(r.style.spanHidden, true, 'S17 look hides the hint span');
  assert.deepEqual(r.firstBefore, { show: true, text: 'Click to play' }, 'before first mouse capture in a match: Click to play');
  assert.equal(r.ev1Unset, true, 'MATCH.events not yet marked captured');
  assert.equal(r.whileLocked.show, false, 'prompt hides while pointer is locked');
  assert.equal(r.whileLocked.tracked, true, 'pointerlockchange records MATCH.events');
  assert.equal(r.pausedState, 'paused', 'losing pointer lock pauses the match');
  assert.deepEqual(r.afterLock, { show: true, text: 'Click to resume' }, 'later prompt in the same match: Click to resume');
  assert.deepEqual(r.inMenu, { state: 'menu', show: false }, 'menu hides the prompt');
  assert.deepEqual(r.secondMatch, { show: true, text: 'Click to play', newEvents: true, prevTracked: true }, 'second match resets to Click to play');
  assert.deepEqual(errors, []);
  console.log('test-loya-lockprompt: ok');
} finally { await browser.close(); }
