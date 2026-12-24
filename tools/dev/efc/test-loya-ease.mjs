// LoYa: easing off when the processor is the limit (src/efc/89n-efc-loya-ease.js): when it steps, when it gives back, what is drawn less, and that a chosen High never changes.
// Usage: python3 build.py; node tools/dev/efc/test-loya-ease.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const { browser, page, errors } = await openGame({ noMap: true, browser: await launchEfcBrowser(['--mute-audio']), w: 320, h: 180, settings: { map: 'roadblock', mode: 'raid', quality: 'low', dynres: true } });
try {
  const r = await page.evaluate(async () => {
    LOCK.fallback = true; window.requestAnimationFrame = () => 1; await mapEnsure('roadblock'); startMatch({}); for (let i = 0; i < 20; i++) matchTick(1 / 30, false);
    const E = EFC_EASE, out = {}; let now = GPUF.t0 + 1e5; GPUT && (GPUT.poll = () => 0);
    const run = (secs, ms, cpu) => { const seen = [E.step]; for (let t = 0; t < secs * 1000; t += ms) { now += ms; efcEaseTick(now, ms, cpu); if (seen[seen.length - 1] !== E.step) seen.push(E.step); } return seen; };
    const set = (q) => { Settings.quality = q; qualityReset(); };
    // which maps are drawn over 12 still pictures, how many of the map's small things show, how long unseen men may rest
    const look = () => { const maps = [0, 0, 0]; let both = 0; const p = PL.ent.pos; camera.position.set(p.x, p.y + 1.65, p.z); camera.updateMatrixWorld(); updateShadows(); csm.lights.forEach((l) => { l.shadow.needsUpdate = false; });
      for (let k = 0; k < 12; k++) { updateShadows(); let n = 0; csm.lights.forEach((l, i) => { if (l.shadow.needsUpdate) { maps[i]++; n++; } l.shadow.needsUpdate = false; }); both += n > 1; }
      updateMapDetail(); return { maps, both, small: [...WORLD.fine, ...WORLD.scatter].filter((m) => m.visible).length, rest: +(1 / EFC_ANIML.minDt).toFixed(0) }; };
    const turned = () => { updateShadows(); csm.lights.forEach((l) => { l.shadow.needsUpdate = false; }); camera.rotation.set(0, camera.rotation.y + 0.5, 0, 'YXZ'); camera.updateMatrixWorld(); updateShadows(); return csm.lights.map((l) => +l.shadow.needsUpdate); };
    set('low'); out.fast = run(10, 16.7, 9); out.graphics = run(10, 50, 8); out.look0 = look(); // a slow graphics card is not our business
    out.slow = run(10, 26, 19); out.look1 = look(); out.turned = turned(); out.slower = run(10, 60, 45); out.look2 = look();
    out.better = run(30, 16.7, 8); out.look3 = look();
    set('high'); out.high = run(20, 80, 60); out.lookHigh = look(); out.tierHigh = RQ.tier;
    set('auto'); RQ.rung = RQ.rungMin = 0; applyQuality(); out.autoFrom = RQ.tier; run(10, 27, 20); out.auto27 = [RQ.tier, E.step]; run(12, 60, 45); out.autoTo = [RQ.tier, E.step];
    set('medium'); out.reset = E.step; run(8, 60, 45); E.off = true; run(1, 60, 45); out.off = E.step; E.off = false; Settings.eco = false;
    return out;
  });
  console.log(JSON.stringify(r));
  assert.deepEqual(r.fast, [0]); assert.deepEqual(r.graphics, [0], 'a slow graphics card is left to the engine');
  assert.deepEqual(r.slow, [0, 1], 'under 45 pictures a second: one step'); assert.deepEqual(r.slower, [1, 2], 'under 30: two'); assert.deepEqual(r.better, [2, 1, 0], 'given back one by one');
  assert.deepEqual([r.look0.maps, r.look1.maps, r.look2.maps], [[12, 6, 6], [6, 3, 3], [6, 2, 2]], 'shadow maps drawn in 12 still pictures'); assert.equal(r.look1.both + r.look2.both, 0, 'never two in one picture');
  assert.deepEqual(r.turned, [1, 1, 1], 'a wide turn draws them all'); assert.ok(r.look2.small <= r.look0.small); assert.equal(r.look1.small, r.look0.small); assert.deepEqual([r.look1.rest, r.look0.rest], [12, 25]);
  assert.deepEqual(r.look3, r.look0, 'back to where it was'); assert.deepEqual([r.high, r.lookHigh.maps, r.tierHigh], [[0], [12, 6, 6], 'high'], 'a chosen High never changes');
  assert.equal(r.autoFrom, 'high'); assert.deepEqual(r.auto27, ['high', 0], 'a strong card at 37 pictures a second keeps High'); assert.deepEqual(r.autoTo, ['medium', 2]); assert.equal(r.reset, 0); assert.equal(r.off, 0);
  assert.deepEqual(errors, []); console.log('test-loya-ease ok');
} finally { await browser.close(); }
