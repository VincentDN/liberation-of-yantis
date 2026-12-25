// LoYa: easing off (switched off in the game since 25 Dec, EFC_EASE.max = 0; switched on here) before pictures come late (src/efc/89n-efc-loya-ease.js): the watch on a made-up processor and card that get busier and calmer, against the old
// way of doing nothing; what each step draws and poses less; and that a chosen High keeps its look.
// Usage: python3 build.py; node tools/dev/efc/test-loya-ease.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const { browser, page, errors } = await openGame({ noMap: true, browser: await launchEfcBrowser(['--mute-audio']), w: 320, h: 180, settings: { map: 'roadblock', mode: 'raid', quality: 'low', dynres: true } });
try {
  const r = await page.evaluate(async () => {
    LOCK.fallback = true; window.requestAnimationFrame = () => 1; await mapEnsure('roadblock'); startMatch({}); for (let i = 0; i < 20; i++) matchTick(1 / 30, false);
    const E = EFC_EASE, out = {}; out.asShipped = [E.max, E.card]; E.max = 3; E.card = true; let now = GPUF.t0 + 1e5; if (GPUT) GPUT.poll = () => DYN.gpu; const gauss = (() => { let s = 7; return () => { let v = 0; for (let i = 0; i < 6; i++) { s = (s * 16807) % 2147483647; v += s / 2147483647; } return (v - 3) / 0.7; }; })();
    const set = (q) => { Settings.quality = q; qualityReset(); DYN.gpu = 0; Object.assign(DYN, { good: 0, slow: 0, need: 4, lastUp: -1e9 }); DYN.win.length = 0; };
    // A made-up PC on a 60 pictures a second screen: our code takes load(t) ms (less with each step, a few percent up and down), the card card(t) ms at full resolution; late = the next turn of the screen
    const saves = [1, 0.9, 0.83, 0.78];
    const run = (secs, load, card = () => 5) => { let late = 0, n = 0, moves = 0, first = 0, was = E.step, low = 1; const seen = [E.step]; let gpu = 0; const t0 = now;
      while (now - t0 < secs * 1000) {
        const t = (now - t0) / 1000, spike = load.spike && n % 60 === 59 ? load.spike : 0, cpu = (load.f || load)(t) * saves[E.step] * (1 + 0.04 * gauss()) + spike, g = card(t) * RQ.scale * RQ.scale; gpu = gpu ? gpu * 0.85 + g * 0.15 : g; DYN.gpu = gpu;
        const ms = Math.ceil(Math.max(cpu, g) / 16.667) * 16.667; now += ms; n++; if (ms > 17 && !spike) { late++; if (!first) first = t; }
        updateDynRes(now, ms, cpu); low = Math.min(low, RQ.scale); if (E.step !== was) { moves++; was = E.step; seen.push(was); }
      } return { late, moves, seen, first: +first.toFixed(1), low, scale: RQ.scale }; };
    const climb = (a, b, s) => (t) => a + (b - a) * Math.min(1, t / s);
    // which maps are drawn over 12 still pictures, how many of the map's small things show, how long unseen men may rest
    const look = () => { const maps = [0, 0, 0]; let both = 0; const p = PL.ent.pos; camera.position.set(p.x, p.y + 1.65, p.z); camera.updateMatrixWorld(); updateShadows(); csm.lights.forEach((l) => { l.shadow.needsUpdate = false; });
      for (let k = 0; k < 12; k++) { updateShadows(); let n = 0; csm.lights.forEach((l, i) => { if (l.shadow.needsUpdate) { maps[i]++; n++; } l.shadow.needsUpdate = false; }); both += n > 1; }
      updateMapDetail(); return { maps, both, small: [...WORLD.fine, ...WORLD.scatter].filter((m) => m.visible).length, rest: +(1 / EFC_ANIML.minDt).toFixed(0) }; };
    const turned = () => { updateShadows(); csm.lights.forEach((l) => { l.shadow.needsUpdate = false; }); camera.rotation.set(0, camera.rotation.y + 0.5, 0, 'YXZ'); camera.updateMatrixWorld(); updateShadows(); return csm.lights.map((l) => +l.shadow.needsUpdate); };
    set('low'); out.look = []; for (let i = 0; i < 4; i++) { efcEaseSet(i); if (i === 2) out.turned = turned(); out.look.push(look()); } efcEaseSet(0); out.back = look();
    // the processor
    set('low'); out.calm = run(30, () => 9); out.spikes = run(30, { f: () => 9, spike: 30 });
    out.climb = run(20, climb(9, 16, 6)); out.hold = run(120, () => 16); out.down = run(40, () => 7);
    set('low'); E.off = true; out.climbOff = run(20, climb(9, 16, 6)); out.holdOff = run(120, () => 16); E.off = false;
    set('low'); out.edge = []; for (let l = 11; l <= 17; l += 0.5) out.edge.push(run(60, () => l).moves); // a load that sits just at a mark
    set('low'); out.waves = run(120, (t) => 12 + 3.5 * Math.sin(t / 3)); set('low'); out.jump = run(10, (t) => (t < 3 ? 8 : 17));
    // a chosen High: one step, no more; automatic High: all of them, and Medium when that isn't enough
    set('high'); out.high = run(20, () => 40); out.lookHigh = look(); out.tierHigh = RQ.tier; set('high'); out.lookHigh0 = look();
    set('auto'); RQ.rung = RQ.rungMin = 0; applyQuality(); out.autoFrom = RQ.tier; run(10, () => 22); out.auto22 = [RQ.tier, E.step]; run(30, () => 60); out.autoTo = [RQ.tier, E.step];
    E.max = 0; set('low'); out.offLow = run(10, () => 40).seen; set('high'); out.offHigh = [run(20, () => 60).seen, RQ.tier]; set('auto'); RQ.rung = RQ.rungMin = 0; applyQuality(); run(20, () => 22); out.offAuto = [RQ.tier]; run(20, () => 60); out.offAuto.push(RQ.tier, E.step); E.max = 3;
    // the card
    set('high'); out.card = run(20, () => 8, (t) => (t < 3 ? 8 : 24)); out.cardHold = run(60, () => 8, () => 24); set('high'); E.off = true; out.cardOff = run(20, () => 8, (t) => (t < 3 ? 8 : 24)); E.off = false;
    set('medium'); run(8, () => 40); out.step = E.step; set('medium'); out.reset = E.step; run(8, () => 40); EFC_UIR.panel = 'inv'; run(10, () => 2); out.panel = E.step; EFC_UIR.panel = null; E.off = true; run(1, () => 40); out.off = E.step; E.off = false;
    // men nobody sees, and men in the picture: how often they are thought about and posed in 60 pictures, and that nobody loses time
    set('low'); out.men = []; const foe = entities.find((e) => !e.isPlayer && e.alive && !e.off && e.model); efcEaseTick = () => {}; // eslint-disable-line no-func-assign
    for (const step of [0, 1, 2]) for (const seen of [0, 1]) { efcEaseSet(step); const f0 = botSense, u = efcAnimUnseen; let n = 0, time = 0; const base = updateBot; updateBot = function (b, dt, t) { if (b !== foe) return undefined; const o = b.efcBotOwed || 0, r = base(b, dt, t), o2 = b.efcBotOwed || 0; if (!o2) { n++; time += o + dt; } return r; }; // eslint-disable-line no-func-assign
      efcAnimUnseen = () => !seen; foe.efcBotOwed = 0; for (let i = 0; i < 60; i++) { if (seen) { const d = 20; camera.position.set(foe.pos.x + d, foe.pos.y + 1, foe.pos.z); foe.model.lod.far = 0; } botsTick(1 / 60, MATCH.time); } time += foe.efcBotOwed || 0; out.men.push([step, seen, n, +time.toFixed(2)]); updateBot = base; efcAnimUnseen = u; void f0; } // eslint-disable-line no-func-assign
    // a shadow map is kept until the view has turned by the step's own angle: a man that far beside the picture must be in it already
    out.room = []; for (const step of [0, 1, 2, 3]) { efcEaseSet(step); const t = EFC_EASE.now.turn || 0.05, p = foe.model.P.pelvis.position, half = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect); let gone = 0;
      for (const d of [15, 40]) for (const side of [1, -1]) { camera.position.set(p.x + d, p.y, p.z); camera.rotation.set(0, Math.PI / 2 + side * (half + t * 0.95), 0, 'YXZ'); camera.updateMatrixWorld(); efcSceneUnseenShadows(); if (foe.model.root.efcNoCast) gone++; }
      out.room.push(gone); }
    // the bending grass: every other picture, also while the second core has the soldiers and this side's count of their steps stands still
    { const was = BEND.on; let n = 0; out.bend = []; Object.defineProperty(BEND, 'on', { configurable: true, get() { n++; return false; } });
      for (const step of [0, 1, 3]) { efcEaseSet(step); n = 0; for (let i = 0; i < 60; i++) bendUpdate(1 / 60); out.bend.push(n); } Object.defineProperty(BEND, 'on', { value: was, writable: true, configurable: true, enumerable: true }); }
    return out;
  });
  console.log(JSON.stringify(r, null, 0).replace(/("\w+":\{)/g, '\n$1'));
  assert.deepEqual(r.look.map((l) => l.maps), [[12, 6, 6], [12, 3, 3], [6, 3, 3], [6, 2, 2]], 'shadow maps drawn in 12 still pictures'); assert.deepEqual(r.look.slice(2).map((l) => l.both), [0, 0], 'never two in one picture');
  assert.deepEqual(r.turned, [1, 1, 1], 'a wide turn draws them all'); assert.ok(r.look[3].small <= r.look[0].small); assert.equal(r.look[2].small, r.look[0].small); assert.deepEqual(r.look.map((l) => l.rest), [25, 25, 12, 12]); assert.deepEqual(r.back, r.look[0], 'back to where it was');
  assert.deepEqual([r.calm.seen, r.spikes.seen], [[0], [0]], 'a calm raid, or single slow pictures: nothing');
  assert.ok(r.climb.late < r.climbOff.late / 10 && r.climb.late <= 6, 'eased before pictures came late'); assert.ok(r.hold.late < r.holdOff.late / 10 && r.hold.moves <= 2, 'and held'); assert.deepEqual(r.down.seen.at(-1), 0, 'all given back');
  assert.ok(Math.max(...r.edge) <= 4, 'no swinging at a mark'); assert.ok(r.jump.late <= 40, 'a sudden load: caught within a second');
  assert.deepEqual([r.high.seen, r.tierHigh, r.lookHigh.small, r.lookHigh.maps[0]], [[0, 1], 'high', r.lookHigh0.small, 12], 'a chosen High: only what nobody sees');
  assert.deepEqual([r.asShipped, r.offLow, r.offHigh, r.offAuto], [[0, false], [0], [[0], 'high'], ['high', 'medium', 0]], 'as shipped: no steps, only automatic quality leaves High');
  assert.equal(r.autoFrom, 'high'); assert.deepEqual(r.auto22, ['high', 3]); assert.equal(r.autoTo[0] === 'high', false);
  assert.ok(r.card.late < r.cardOff.late / 2 && r.cardHold.late <= 5, 'the card: the resolution goes down sooner'); assert.deepEqual([r.step, r.reset, r.panel, r.off], [3, 0, 3, 0]);
  assert.deepEqual(r.men.map((m) => m[2]), [30, 60, 20, 60, 20, 30], 'how often a man is thought about'); assert.ok(r.men.every((m) => Math.abs(m[3] - 1) < 0.03), 'no time lost');
  assert.deepEqual(r.room, [0, 0, 0, 0], 'men just beside the picture keep their shadow at every step'); assert.deepEqual(r.bend, [60, 30, 30], 'the grass bends every other picture');
  assert.deepEqual(errors, []); console.log('test-loya-ease ok');
} finally { await browser.close(); }
