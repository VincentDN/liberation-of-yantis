// LoYa radio layering (Vincent 16 Dec 2026; 50c-efc-loya-radio-mix.js): overlapping enemy radio calls play in layers. One call in
// front (most urgent stage, then the earliest), the others low-passed and quieter behind it; the next call comes up when the front one
// ends; only the front call's key beeps are heard, and those of one kind keep beepGap s apart. Checked on the Web Audio graph values
// and logs (headless, muted), never by listening.
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 960, h: 540 });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; Settings.mode = 'raid'; });
  await startSolo(page);
  await simRun(page, 0.5);
  await page.evaluate(async () => { initAudio(); if (typeof sfxGate === 'function') sfxGate(true); await sfxLoad('barks'); await AU.ctx.resume(); });
  const wait = (s) => page.evaluate((s) => new Promise((r) => { const t0 = AU.ctx.currentTime; const f = () => (AU.ctx.currentTime - t0 >= s ? r() : setTimeout(f, 50)); f(); }), s);
  const snap = () => page.evaluate(() => EFC_RADIO_MIX.calls.map((c) => ({ stage: c.stage, depth: c.depth, lp: Math.round(c.lp.frequency.value), g: +c.g.gain.value.toFixed(2), beep: +c.beep.gain.value.toFixed(2), left: +(c.end - AU.ctx.currentTime).toFixed(2), beeps: c.beeps.length })));
  // two posts wiped back to back: stage 1 and stage 2 calls overlap; then a third, quieter holding exchange on top
  await page.evaluate(() => {
    EFC_RADIO_MIX.log = [];
    efcEmit('radio:lostContact', { post: 0, call: EFC_CALLSIGNS[0], at: MATCH.time, pos: [12, 0, -34] });
    efcEmit('radio:lostContact', { post: 1, call: EFC_CALLSIGNS[1], at: MATCH.time, pos: [12, 0, -34] });
    efcRadioPlayExchange({ ...efcRadioExchange('hold'), stage: 1 });
  });
  await wait(0.8);
  const a = await snap();
  assert.equal(a.length, 3, 'three calls on the net ' + JSON.stringify(a));
  assert.deepEqual(a.map((c) => c.depth), [0, 1, 2], JSON.stringify(a));
  assert.equal(a[0].stage, 2, 'the more urgent call is in front ' + JSON.stringify(a));
  assert.ok(a[0].lp > 10000 && a[0].g > 0.9 && a[0].beep > 0.9, 'front call open and at full level ' + JSON.stringify(a[0]));
  assert.ok(a[1].lp < 800 && a[1].g < 0.45 && a[1].beep < 0.05, 'second call underwater, quieter, beeps silent ' + JSON.stringify(a[1]));
  assert.ok(a[2].lp < a[1].lp && a[2].g < a[1].g, 'third call further back ' + JSON.stringify(a[2]));
  const gaps = await page.evaluate(() => {
    const out = []; for (const c of EFC_RADIO_MIX.calls) for (const k of ['in', 'out']) {
      const ts = c.beeps.filter((b) => b.kind === k).map((b) => b.t).sort((x, y) => x - y);
      for (let i = 1; i < ts.length; i++) out.push(ts[i] - ts[i - 1]);
    } return Math.min(...out);
  });
  assert.ok(gaps >= 1.1 - 1e-6, 'beeps of one kind on a call stay beepGap apart ' + gaps);
  assert.equal(await page.evaluate(() => EFC_RADIO_UI.out && EFC_RADIO_UI.out.node === EFC_RADIO_MIX.calls[0].out), true, 'listening lifts the front call');
  // the front call ends: the next one comes up
  await page.evaluate(() => { EFC_RADIO_MIX.calls[0].end = AU.ctx.currentTime - 0.31; matchTick(1 / 30, false); }); // as if its last line just ended
  await wait(0.6);
  const b = await snap();
  assert.equal(b.length, 2, JSON.stringify(b));
  assert.ok(b[0].depth === 0 && b[0].lp > 10000 && b[0].g > 0.9 && b[0].beep > 0.9, 'next call promoted to the front ' + JSON.stringify(b));
  assert.ok(b[1].depth === 1 && b[1].lp < 800, JSON.stringify(b));
  const moves = await page.evaluate(() => EFC_RADIO_MIX.log.length);
  await page.evaluate(() => efcEmit('raid:over', {}));
  assert.equal(await page.evaluate(() => EFC_RADIO_MIX.calls.length), 0, 'the mix resets with the raid');
  assert.deepEqual(errors, []);
  console.log('radio mix ok', JSON.stringify({ before: a, after: b, moves, minBeepGap: +gaps.toFixed(2) }));
} finally { await browser.close(); }
