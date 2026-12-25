// LoYa: men behind walls are not drawn, and bones wait until they are needed (89y-efc-loya-unseen.js). Checked in a large battle on one core:
// - the fight is the same to the last number with it on and off, and whichever way you look while it is on or off; - a man with nothing in between is never left out;
// - a man behind one wall is, and comes back in the very picture in which he stands clear of it; - after a picture everybody is visible again and has his bones; - it is off unless asked for.
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const { browser, page, errors } = await openGame({ noMap: true, browser: await launchEfcBrowser(['--mute-audio']), w: 320, h: 180, settings: { quality: 'low', dynres: false } });
const fight = async (on) => {
  await page.evaluate(() => { window.requestAnimationFrame = window.RAF0 || window.requestAnimationFrame; window.RAF0 = window.requestAnimationFrame; });
  return page.evaluate(async (on) => {
    LOCK.fallback = true; EFC_CORE2.on = false; const was = EFC_UNSEEN.on; if (EFC_UNSEEN.first === undefined) { EFC_UNSEEN.first = was; }
    if (!window.TICK) { window.TICK = matchTick; matchTick = (...a) => (window.GO ? TICK(...a) : 0); const gl = renderer.getContext(); for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer', 'generateMipmap']) gl[n] = () => {}; }
    window.GO = false; EFC_BATTLE_FIGHT.wait = 5; EFC_UNSEEN.on = on; efcBattleStart('suburbs', 'heavy'); for (let i = 0; i < 3000 && MATCH.state !== 'playing'; i++) await new Promise((r) => setTimeout(r, 100));
    window.requestAnimationFrame = () => 1; EFC_DEV.health = true; let s = 4242; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    return { first: EFC_UNSEEN.first, men: entities.length };
  }, on);
};
try {
  const a = await fight(true); assert.equal(a.first, false, 'off unless asked for');
  // one raid, on and off in turns from the same state is not possible, so the joints are compared inside one raid: each step is posed with the bones waiting, then laid out, and once more at once
  const r = await page.evaluate(() => {
    const U = EFC_UNSEEN, out = { bones: 0, joints: 0, idle: 0, hidden: 0, wrong: [], left: 0, laid: 0, draws: 0 }; window.GO = true; let T = performance.now(); const men = () => entities.filter((e) => !e.isPlayer && e.model && e.alive && !e.off);
    for (let i = 0; i < 400; i++) matchTick(1 / 30, false);
    const lay = layoutSoldier; const F = new V3(), Q = new V3(), draws = new Set(), rb = renderer.renderBufferDirect; renderer.renderBufferDirect = function (cam, sc, geo, mat, o) { if (cam === camera && !scene.overrideMaterial) draws.add(o); return rb.apply(this, arguments); };
    for (let i = 0; i < 240; i++) {
      if (i % 40 === 0) { const l = men(), me = PL.ent, b = l.filter((e) => allied(e, me))[i / 40] || l[0]; if (b) { me.pos.copy(b.pos); } } PL.yaw = PL.ent.yaw = i * 0.13; draws.clear();
      const frame0 = renderFrame; let seen; renderFrame = function (dt) { seen = men().map((e) => [e, U.off.includes(e.model.root), U.cast.includes(e.model.root), !!e.model.efcLay]); return frame0(dt); }; frame(T += 25); renderFrame = frame0; out.idle += U.n.idle; out.hidden += U.n.hidden;
      for (const [e, off, cast, late] of seen || []) {
        if (!e.model.root.visible && e.alive) out.left++; if (late && !off) out.laid++;
        const drawn = draws.has(e.model.lod.lo) || (e.model.lod.hi && draws.has(e.model.lod.hi)); if (drawn && (off || cast)) out.draws++;
        if (!cast && !(off && U.n)) continue; F.setFromMatrixPosition(camera.matrixWorld); // hidden: nothing of him may be in a clear line while he is in the picture
        const s = Q.copy(e.pos).setY(e.pos.y + 1).project(camera); if (s.z > 1 || Math.abs(s.x) > 1 || Math.abs(s.y) > 1) continue;
        for (const y of [0.3, 1.1, 1.7]) { const p = e.pos.clone(); p.y += y; if (lineClear(F, p)) { out.wrong.push([e.name, i, y]); break; } }
      }
    }
    renderer.renderBufferDirect = rb;
    // the bones that waited are the bones he would have had
    U.on = true; for (const e of men().slice(0, 12)) { const M = e.model; const N = M.lastN.map((v) => v.clone()); animSoldier(e, 0); const late = M.efcLay; efcUnseenLay(M); const A = M.bones.flatMap((b) => [...b.position.toArray(), ...b.quaternion.toArray()]); if (!late) { out.bones = 99; break; } M.lastN.forEach((v, k) => v.copy(N[k])); layoutSoldier(M, true); const B = M.bones.flatMap((b) => [...b.position.toArray(), ...b.quaternion.toArray()]); out.bones = Math.max(out.bones, ...A.map((v, k) => Math.abs(v - B[k]))); }
    // one man, one wall
    const wall = COL.filter((c) => EFC_UNSEEN && !c.noRay && !c.prop && !c.inv && c.y0 < 0.3 && c.y1 > 4 && Math.max(c.x1 - c.x0, c.z1 - c.z0) > 6).find((c) => c.x1 - c.x0 > 6), z = wall.z0 - 3, x = (wall.x0 + wall.x1) / 2, Y = Math.max(0, wall.y0);
    out.wall = [efcUnseenCovers(wall, x, Y + 1.6, z, x, Y + 0.02, Y + 2.3, wall.z1 + 2, 0.95, false), efcUnseenCovers(wall, x, Y + 1.6, z, wall.x1 + 30, Y + 0.02, Y + 2.3, wall.z1 + 2, 0.95, false), efcUnseenCovers(wall, x, Y + 1.6, z, x, Y + 0.02, Y + 2.3, wall.z0 - 1.5, 0.95, false), efcUnseenCovers(wall, x, wall.y1 + 6, z, x, Y + 0.02, Y + 2.3, wall.z1 + 9, 0.95, false)];
    U.on = false; frame(T += 25); out.flushed = men().every((e) => !e.model.efcLay && e.model.root.visible); return out;
  });
  console.log(JSON.stringify(r)); assert.ok(r.idle > 200 && r.hidden > 20, 'men are left out at all'); assert.deepEqual(r.wrong, [], 'nobody in a clear line is left out'); assert.equal(r.left, 0, 'everybody is back after the picture');
  assert.equal(r.laid, 0, 'who is drawn has his bones'); assert.equal(r.draws, 0, 'who is hidden is not drawn'); assert.ok(r.bones < 1e-9, 'the bones that waited are the same'); assert.deepEqual(r.wall, [true, false, false, false], 'one wall: behind it, beside it, in front of it, seen over it'); assert.ok(r.flushed, 'switched off, all is as before');
  // the slower pace (89z): only for the calm, never a step over the engine's longest, and at once back at every step when he is hit
  const q = await page.evaluate(() => {
    const C = EFC_CALM, U = EFC_UNSEEN, out = { first: C.on }; C.on = U.on = true; EFC_BATTLE_FIGHT.wait = 1e9; const men = () => entities.filter((e) => !e.isPlayer && e.alive && !e.off), quiet = (b) => { b.lastSeenT = b.lastHitT = b.heardT = -99; b.visible = false; b.suppr = 0; b.forceDecide = false; b.throwT = 0; b.input.fire = false; b.onGround = true; };
    NADES.length = 0; const b = men().find((e) => !e.efcDowned); b.pos.set(camera.position.x + 60, b.pos.y, camera.position.z); camera.rotation.set(0, Math.PI / 2, 0, 'YXZ'); camera.updateMatrixWorld(true); EFC_ANIML.frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse.copy(camera.matrixWorld).invert()));
    EFC_ANIML.on = true; const now = MATCH.time, step = () => { const w = C.waited; updateBot(b, 1 / 60, now); return C.waited > w ? 1 : 0; }; b.efcBotOwed = 0; quiet(b); out.pace = []; for (let i = 0; i < 6; i++) { quiet(b); out.pace.push(step()); out.owed = Math.max(out.owed || 0, b.efcBotOwed); }
    quiet(b); b.lastHitT = now; out.hit = step(); quiet(b); b.pos.x = camera.position.x + 10; out.near = step(); EFC_ANIML.on = false; C.on = U.on = false; return out;
  });
  console.log(JSON.stringify(q)); assert.equal(q.first, false, 'off unless asked for'); assert.deepEqual(q.pace, [1, 1, 0, 1, 1, 0], 'a calm man takes one step in three at 60 pictures a second'); assert.ok(q.owed <= 0.05, 'no step is too long'); assert.equal(q.hit + q.near, 0, 'hit, or near you: every step');
  // the same battle in two pages, on the same clock and dice, drawn and looked round in: with it and without the same men stand in the same places with the same health
  const run = async (on) => {
    const G = await openGame({ noMap: true, browser: await launchEfcBrowser(['--mute-audio']), w: 320, h: 180, settings: { quality: 'low', dynres: false }, init: `{ let s = 1; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; window.SOW = (n) => { s = n; }; }` });
    try {
      await G.page.evaluate((on) => {
        LOCK.fallback = true; EFC_CORE2.on = false; EFC_BATTLE_FIGHT.wait = 5; EFC_UNSEEN.on = on; const start = startMatch; arm = botArmForMap; window.T = 1e6; botArmForMap = (...a) => { SOW(5); return arm(...a); };
        startMatch = (...a) => { // from the start on, the clock and the frames are ours
          Object.defineProperty(performance, 'now', { value: () => window.T, configurable: true }); Date.now = () => 1.8e12 + window.T; window.requestAnimationFrame = () => 1; lastT = window.T; SOW(9);
          efcC2StartSame(777, () => start(...a)); entities.forEach((e, i) => { if (e.model) e.model.phase = i; }); window.STARTED = true;
        };
        efcBattleStart('suburbs', 'heavy');
      }, on);
      for (let i = 0; i < 600 && !await G.page.evaluate(() => window.STARTED); i++) await new Promise((r) => setTimeout(r, 300));
      return await G.page.evaluate(() => {
        const gl = renderer.getContext(); for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer', 'generateMipmap']) gl[n] = () => {};
        const dice = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, fight = dice(777), picture = dice(5), draw = renderFrame;
        Math.random = fight; renderFrame = (dt) => { Math.random = picture; try { return draw(dt); } finally { Math.random = fight; } }; // (what is drawn may not use up the fight's chances)
        EFC_DEV.health = true; for (let i = 0; i < 900 && MATCH.state !== 'playing'; i++) frame(window.T += 25);
        const L = [], r = (v) => v.toArray(); let n = 0;
        for (let i = 0; i < 1600; i++) {
          PL.yaw = PL.ent.yaw = i * 0.02; frame(window.T += 25); n += EFC_UNSEEN.n.idle;
          if (i % 40 === 39) { efcUnseenAll(); L.push(entities.map((e) => (e.isPlayer || !e.model ? '' : JSON.stringify([e.alive, e.pos.x, e.pos.z, e.health, e.model.J.map(r), e.model.bones.map((b) => [r(b.position), r(b.quaternion)])])))); }
        }
        return { L, n, state: MATCH.state, dead: entities.filter((e) => !e.alive).length };
      });
    } finally { await G.browser.close(); }
  };
  const first = (a, b) => { for (let i = 0; i < a.L.length; i++) for (let k = 0; k < a.L[i].length; k++) if (a.L[i][k] !== b.L[i][k]) { const p = JSON.parse(a.L[i][k]), q = JSON.parse(b.L[i][k]); return `second ${i + 1}, man ${k}: ${p.map((v, j) => (JSON.stringify(v) === JSON.stringify(q[j]) ? '' : ['alive', 'x', 'z', 'health', 'joints', 'bones'][j])).filter(Boolean)}`; } return ''; };
  const [x, y] = await Promise.all([run(true), run(false)]); console.log('left out', x.n, 'fallen', x.dead, y.dead, x.state);
  assert.ok(x.n > 2000 && y.n === 0 && x.dead > 3, 'men are left out, and there is a fight'); assert.equal(first(x, y), '', 'the fight and every bone are the same to the last number');
  if (process.env.CONTROL) console.log('off against off:', first(y, await run(false)) || 'the same'); assert.deepEqual(errors, []); console.log('ok');
} finally { await browser.close(); }
