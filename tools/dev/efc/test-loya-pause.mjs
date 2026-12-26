// The pause menu stops a solo raid, a held grenade does not stick to the hand, and quitting costs what walking out costs (00d-efc-loya-held.js,
// 99k-efc-loya-pause.js; break-testing report of 23 Dec 2026). Usage: python3 build.py && node tools/dev/efc/test-loya-pause.mjs ; SHOT=dir
import assert from 'node:assert/strict';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';
const browser = await launchEfcBrowser(['--mute-audio']), { page, errors } = await openGame({ browser, settings: { map: 'claudov' } });
const ev = (f, a) => page.evaluate(f, a), look = () => ev(() => [MATCH.time, MATCH.timeLeft, frameN]);
/* Did the raid move on while n pictures were drawn? */
async function moved(n = 6) { const a = await look(); await page.waitForFunction((k) => frameN >= k, a[2] + n); const b = await look(); return b[0] > a[0] && b[1] < a[1]; }
try {
  await ev(() => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true;
    const op = { id: 'p1', region: 'oros', op: 'checkpoint', map: 'claudov', night: false, seed: 42, rebel: { id: 'niko', name: 'Niko', perks: {} },
      allies: ['Mila', 'Petar'].map((name) => ({ id: name.toLowerCase(), name, class: 'insurgent', level: 2 })) };
    efcCall('loya:start', { op, rebel: op.rebel }); canvas.requestPointerLock = () => Promise.reject(new DOMException('refused', 'NotAllowedError')); // as a browser does when the last click is too long ago
    startMatch({}); LOCK.quiet = false; showLockPrompt(true);
    for (const e of entities) if (!e.off && e.alive && !allied(e, PL.ent)) { e.off = true; e.alive = false; e.respawnT = Infinity; }
  });
  // 0. "Click to play" is up before the first picture: the first moments run, so the raid is seen through the player's eyes, then it waits
  await page.waitForFunction(() => MATCH.time >= EFC_PAUSE.first);
  const start = await ev(() => ({ time: MATCH.time, gun: VM.lower, shown: $('lockPrompt').classList.contains('show'), off: Math.hypot(camera.position.x - PL.ent.pos.x, camera.position.z - PL.ent.pos.z), up: camera.position.y - PL.ent.pos.y }));
  console.log('start', JSON.stringify(start));
  assert.equal(start.shown, true); assert.ok(start.time < 0.7, 'the first moments and no more'); assert.ok(start.off < 1 && start.up > 1 && start.up < 2.2, 'the view is at the eyes of the player'); assert.ok(Math.abs(start.gun) < 0.02, 'the gun is up');
  assert.equal(await moved(), false, 'it waits for the click'); await ev(() => { showLockPrompt(false); LOCK.fallback = true; });
  assert.equal(await moved(), true, 'the raid runs');
  const first = await ev(() => JSON.parse(localStorage.getItem('loya-left')));
  assert.deepEqual([first.opId, first.outcome, first.left, Object.keys(first.allies), first.fallen], ['p1', 'timeout', true, ['mila', 'petar'], undefined]);

  // 1. standing still: the pause menu, Click to play, another window; undone by the switch
  await ev(() => pauseGame()); assert.equal(await moved(), false, 'paused'); await ev(() => pmView('options')); assert.equal(await moved(), false, 'with the options open');
  await ev(() => { EFC_PAUSE.on = false; }); assert.equal(await moved(), true, 'the switch gives the old way back'); await ev(() => { EFC_PAUSE.on = true; resumeGame(); }); assert.equal(await moved(), true, 'resumed');
  await ev(() => { LOCK.fallback = false; showLockPrompt(true); }); assert.equal(await moved(), false, 'Click to play'); await ev(() => { showLockPrompt(false); LOCK.fallback = true; });
  await ev(() => window.dispatchEvent(new Event('blur'))); assert.equal(await moved(), false, 'another window'); await ev(() => window.dispatchEvent(new Event('focus'))); assert.equal(await moved(), true);

  // 2. a held bottle: let go of G under the inventory or the menu, and it goes back; a live frag is thrown; held on, it stays
  await ev(() => { window.requestAnimationFrame = () => 0; });
  const nade = await ev(() => {
    const run = (s) => { for (let i = 0; i < s * 30; i++) matchTick(1 / 30, false); }, key = (t, code) => document.body.dispatchEvent(new KeyboardEvent(t, { code, bubbles: true, cancelable: true })), out = {};
    const go = (type, open, close, letGo = true) => {
      PL.nadeType = type; PL.nades = 2; PL.nadeState = null; run(0.8); const n = NADES.length; key('keydown', 'KeyG'); run(0.8); const held = PL.nadeState; open(); if (letGo) key('keyup', 'KeyG'); run(0.1); close(); run(0.6);
      const r = [held, PL.nadeState, PL.nades, NADES.length - n, VM.lowerTarget]; if (!letGo) key('keyup', 'KeyG'); run(0.6); PL.nadeState = null; NADES.splice(0).forEach((x) => scene.remove(x.mesh)); return r;
    };
    const inv = [() => efcUirOpen('inv'), () => efcUirClose(true)], menu = [() => pauseGame(), () => resumeGame()];
    out.inv = go('molotov', ...inv); out.menu = go('molotov', ...menu); out.keep = go('smoke', ...menu, false); out.frag = go('frag', ...inv); out.plain = go('molotov', () => {}, () => {}); return out;
  });
  console.log('nade', JSON.stringify(nade));
  assert.deepEqual(nade.inv, ['cook', null, 2, 0, 0], 'back in the pouch, the gun up'); assert.deepEqual(nade.menu, ['cook', null, 2, 0, 0]);
  assert.deepEqual(nade.keep.slice(0, 4), ['cook', 'cook', 2, 0], 'still held: still in the hand');
  assert.equal(nade.frag[2], 1, 'a live frag leaves the hand'); assert.equal(nade.plain[2], 1, 'let go in the open: thrown, as ever');

  // 3. quitting: the question, its price, and what the island is told
  const quit = await ev(() => {
    const run = (s) => { for (let i = 0; i < s * 30; i++) matchTick(1 / 30, false); }, out = {}, mila = EFC_ALLY.on[0];
    pauseGame(); out.word = $('quitBtn').firstElementChild.textContent; $('quitBtn').click(); out.ask = [UI.pm, MATCH.state, $('efcQuitWhy').textContent, document.activeElement.id];
    pmEscape(); out.back = [UI.pm, $('efcQuitAsk').classList.contains('on')]; resumeGame();
    killEnt(mila, PL.ent, WEAPONS.ak47, false, new V3(0, 0, 1)); out.down = JSON.parse(localStorage.getItem('loya-left')).fallen;
    // at an exit, one line says both
    const state0 = EFC.services['raid:state']; EFC.services['raid:state'] = () => ({ ...state0(), holdId: 'x' }); EFC_OBJ.warned = false; run(0.7); out.exit = $('msg').textContent; EFC.services['raid:state'] = state0; run(0.1);
    pauseGame(); $('quitBtn').click(); out.price = $('efcQuitWhy').textContent; return out;
  });
  if (process.env.SHOT) { await page.setViewportSize({ width: 1280, height: 720 }); await page.screenshot({ path: path.join(process.env.SHOT, 'quit.png') }); }
  console.log('quit', JSON.stringify(quit));
  assert.equal(quit.word, 'Leave the raid'); assert.deepEqual(quit.ask.slice(0, 2), ['quit', 'paused']); assert.equal(quit.ask[3], 'efcQuitStay'); assert.match(quit.ask[2], /Niko, Mila and Petar come home wounded\.$/); assert.deepEqual(quit.back, ['home', false]);
  assert.deepEqual(quit.down.map((f) => [f.id, f.how, f.gun]), [['mila', 'left', false]]); assert.match(quit.price, /Niko and Petar come home wounded\.Mila dies here\.$/);
  assert.equal(quit.exit, 'Mila is still down. Leave now and they die here. The target still stands');
  const left = await ev(() => { $('efcQuitGo').click(); return [MATCH.state, JSON.parse(localStorage.getItem('loya-left')).fallen.length]; }); assert.deepEqual(left, ['menu', 1]);

  // 4. a Quick raid puts nothing down; a result takes the place of what was put down
  assert.deepEqual(await ev(() => {
    localStorage.removeItem('loya-left'); const op = { ...efcLoyaQuickOp('claudov', { free: true }) }; efcCall('loya:start', { op, rebel: op.rebel }); startMatch({}); for (let i = 0; i < 30; i++) matchTick(1 / 30, false);
    const quick = localStorage.getItem('loya-left'); localStorage.setItem('loya-left', '{}'); EFC.loya.op = { id: 'x' }; EFC.loya.finish({ outcome: 'extracted' }); return [quick, localStorage.getItem('loya-left')];
  }), [null, null]);
  assert.deepEqual(errors, []); console.log('test-loya-pause: ok');
} finally { await browser.close(); }
