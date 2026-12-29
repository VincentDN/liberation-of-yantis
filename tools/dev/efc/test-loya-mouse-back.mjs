// The mouse after the pause menu (Vincent, 29 Dec 2026: "it releases the mouse and doesn't lock back in when you close the menu"). The browser's
// rules are played by a stand-in: no mouse without a click or a key other than Escape, and none in the first 1.25 s after Escape let go of it.
// Never a running raid with a free mouse, and never the free-cursor aim (LOCK.fallback) once the mouse was caught.
// Usage: python3 build.py && node tools/dev/efc/test-loya-mouse-back.mjs
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';
const { browser, page, errors } = await openGame({ w: 480, h: 270, settings: { map: 'claudov' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const r = await page.evaluate(async () => {
    const B = { locked: false, active: false, out: -1e9 }, wait = (ms) => new Promise((f) => setTimeout(f, ms)), out = {};
    const change = () => document.dispatchEvent(new Event('pointerlockchange'));
    Object.defineProperty(navigator, 'userActivation', { configurable: true, value: { get isActive() { return B.active; } } });
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => (B.locked ? canvas : null) });
    canvas.requestPointerLock = async () => { if (!B.active || performance.now() - B.out < 1250) throw new DOMException('refused', 'NotAllowedError'); B.locked = true; change(); };
    const key = (code) => { B.active = true; for (const t of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(t, { code, bubbles: true, cancelable: true })); };
    const escOut = () => { B.locked = false; B.active = false; B.out = performance.now(); LOCK.resumeT = -1e9; change(); }; // Escape in the raid: the browser lets go
    const escBack = () => { B.active = false; for (const t of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(t, { code: 'Escape', bubbles: true, cancelable: true })); };
    const look = () => ({ state: MATCH.state, locked: B.locked, prompt: $('lockPrompt').classList.contains('show'), held: efcPauseHold(), fallback: LOCK.fallback });
    LOCK.fallback = false; MATCH.time = 5; B.active = true; requestLock(true); await wait(20); out.start = look();
    escOut(); out.menu = look(); B.out = -1e9; escBack(); await wait(20); out.closed = look(); key('KeyW'); await wait(20); out.key = look();
    escOut(); escBack(); await wait(20); for (const c of ['KeyW', 'KeyD', 'KeyW']) { key(c); await wait(20); } out.quick = look(); await wait(1600); out.quickLater = look();
    escOut(); B.active = true; $('resumeBtn').click(); await wait(20); out.button = look(); await wait(1600); out.buttonLater = look();
    escOut(); escBack(); await wait(20); LOCK.resumeT = -1e9; escBack(); out.menuAgain = look(); B.active = true; await wait(1600); out.menuStays = look(); // the late try leaves an open menu alone
    return out;
  });
  console.log(JSON.stringify(r));
  const run = { state: 'playing', locked: true, prompt: false, held: false, fallback: false }, ask = { state: 'playing', locked: false, prompt: true, held: true, fallback: false }, menu = { state: 'paused', locked: false, prompt: false, held: true, fallback: false };
  for (const [k, want] of Object.entries({ start: run, menu, closed: ask, key: run, quick: ask, quickLater: run, button: ask, buttonLater: run, menuAgain: menu, menuStays: menu })) assert.deepEqual(r[k], want, k);
  assert.deepEqual(errors, []);
  console.log('test-loya-mouse-back: ok');
} finally { await browser.close(); }
