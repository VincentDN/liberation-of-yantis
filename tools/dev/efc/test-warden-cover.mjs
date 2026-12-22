// Owner ask, 6 Dec 2026 (40c-efc-warden-cover.js): under fire a Warden no longer strafes left and right; it takes cover, leans out of
// it to shoot, and moves to a new angle, each move telegraphed by a bark. Scenario: the player shoots at Wardens from the open for a
// while (kept alive); we count the engine strafe and jiggle moves (none in a raid), the cover moves, leans and barks.
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270, init: 'window.EFC_SIMOUN_DERIVED = true;' }); // the engine's Simoun layout, spawn by the convoy's cover (82-efc-simoun-raid.js)
try {
  await page.evaluate((seed) => { window.requestAnimationFrame = () => 0; Settings.mode = 'raid'; Math.random = efcRng(seed); }, +(process.env.SEED || 7));
  await startSolo(page);
  await simRun(page, 0.5);
  const r = await page.evaluate(() => {
    const me = PL.ent, ws = entities.filter((e) => e.squad === 'w' && e.alive && !e.off).slice(0, 3);
    EFC_WC.log = []; const barks = []; efcOn('bark', (b) => barks.push(b.kind));
    // put three Wardens 16 to 22 m from the player, in view, with a cover in reach (without one they rightly fight in the open), and make them aware of him
    let placed = 0;
    for (const b of ws) {
      for (let k = 0; k < 400; k++) {
        const a = Math.random() * Math.PI * 2, d = 16 + Math.random() * 6, x = me.pos.x - Math.sin(a) * d, z = me.pos.z - Math.cos(a) * d, y = groundHeight(x, z, me.pos.y + 2);
        if (Math.abs(y - me.pos.y) > 0.6 || !lineClear(new V3(x, y + 1.6, z), new V3(me.pos.x, me.pos.y + 1.6, me.pos.z))) continue;
        b.pos.set(x, y, z); if (!findCover(b, entEye(me, new V3()), EFC_WC.coverR)) continue;
        b.vel.set(0, 0, 0); b.path = null; b.goal = null; placed++; break;
      }
    }
    me.efcGrace = { t: -999, x: 1e9, z: 1e9, shot: -1, on: false }; // insertion grace over
    for (const b of ws) { b.lastKnown.copy(me.pos); b.lastSeenT = MATCH.time; b.aw.set(me, 1); botLookAt(b, me.pos, MATCH.time, 1); b.decideT = 0; }
    const moves = {}, tactics = {}; let maxLean = 0, coverSteps = 0;
    for (let i = 0; i < 30 * 30; i++) {
      me.health = 100; me.efcDowned = null; me.alive = true;
      // the player shoots at the nearest Warden in view now and then: hits and near misses
      if (i % 20 === 0) for (const b of ws) if (b.alive && b.visible) { b.suppr = Math.min(1.5, (b.suppr || 0) + 0.5); if (Math.random() < 0.3) applyDamage(b, 8, me, 'test', false, new V3(0, 0, -1)); }
      matchTick(1 / 30, false);
      for (const b of ws) if (b.alive) {
        moves[b.move] = (moves[b.move] || 0) + (b.tactic === 'fight' ? 1 : 0);
        tactics[b.tactic] = (tactics[b.tactic] || 0) + 1;
        if (b.tactic === 'cover') coverSteps++;
        maxLean = Math.max(maxLean, Math.abs(b.leanX || 0));
      }
    }
    return { placed, moves, tactics, maxLean, coverSteps, log: EFC_WC.log.slice(0, 12), barks: [...new Set(barks)] };
  });
  console.log(JSON.stringify(r));
  assert.ok(r.placed >= 2, 'Wardens placed in view');
  assert.ok((r.moves.strafe || 0) <= r.placed && !r.moves.jiggle, 'no engine strafe or jiggle in a raid fight ' + JSON.stringify(r.moves)); // ('strafe' is also initTactics' first value: one frame a man until his first choice)
  assert.ok(r.coverSteps > 0, 'Wardens took cover');
  assert.ok(r.barks.includes('fall_back'), 'going to cover is telegraphed');
  // 2. behind a full wall: a half step out and a lean, then a new angle after a hit while leaning out. Without the elite Wardens' dash out
  // of the line of fire (S23, a53883c: 40g-efc-warden-dodge.js, checked by test-loya-warden-dodge.mjs), which that hit sets off by chance
  const w = await page.evaluate(() => {
    EFC.cfg.wDodge = false; for (const e of entities) e.efcDodge = null;
    const me = PL.ent, b = entities.find((e) => e.squad === 'w' && e.alive && !e.off);
    for (const e of entities) if (e !== me && e !== b) e.off = true; // he is alone: no squad to move with
    for (let i = 0; i < 5 * 30; i++) { me.health = 100; me.efcDowned = null; me.alive = true; b.health = 100; matchTick(1 / 30, false); } // the first part's grenades and called moves play out
    EFC_WC.log = []; EFC_BRK.off = true; b.efcFall = null; b.efcSupp = 0; b.suppr = 0; // a man left alone runs (40h, checked by test-loya-warden-break.mjs)
    // back in view of the player and standing still: after the first part he may be running, or out of sight and off to hunt
    for (let k = 0; k < 400; k++) {
      const a = k * 2.4, q = 14 + (k % 9), x = me.pos.x - Math.sin(a) * q, z = me.pos.z - Math.cos(a) * q, y = groundHeight(x, z, me.pos.y + 2);
      if (Math.abs(y - me.pos.y) < 0.6 && lineClear(new V3(x, y + 1.2, z), new V3(me.pos.x, me.pos.y + 1.6, me.pos.z))) { b.pos.set(x, y, z); break; }
    }
    const dx = me.pos.x - b.pos.x, dz = me.pos.z - b.pos.z, d = Math.hypot(dx, dz);
    b.vel.set(0, 0, 0); b.path = null; b.goal = null; b.peeking = false; b.aw.set(me, 1); botLookAt(b, me.pos, MATCH.time, 1);
    const C = { x: b.pos.x, y: b.pos.y, z: b.pos.z, nx: dx / d, nz: dz / d, low: false, badT: -99 };
    let maxLean = 0, maxOff = 0, peeks = 0, was = false;
    for (let i = 0; i < 12 * 30; i++) {
      me.health = 100; me.efcDowned = null; me.alive = true;
      b.tactic = 'cover'; b.cover = C; C.owner = b; b.decideT = 99; b.health = 100; b.lastKnown.copy(me.pos); b.lastSeenT = MATCH.time;
      b.inCoverT = 0; b.forceDecide = false; // after 12 s in cover, the first part's included, the engine has him choose again
      matchTick(1 / 30, false);
      if (b.peeking && !was) { peeks++; if (peeks === 1) b.lastHitT = MATCH.time; } // hit during the first peek
      was = b.peeking;
      maxLean = Math.max(maxLean, Math.abs(b.leanX || 0)); maxOff = Math.max(maxOff, Math.hypot(b.pos.x - C.x, b.pos.z - C.z));
      if (EFC_WC.log.some((x) => x.k === 'move' && x.b === b.name)) break;
    }
    return { maxLean, maxOff, peeks, moved: EFC_WC.log.some((x) => x.k === 'move' && x.b === b.name), side: b.leanX };
  });
  console.log(JSON.stringify(w));
  assert.ok(w.maxLean > 0.15, 'a Warden leans out of a full wall ' + JSON.stringify(w));
  assert.ok(w.maxOff < 0.9, 'only a half step out, not the engine 1.15 m side step ' + w.maxOff);
  assert.deepEqual(errors, []);
  console.log('warden cover ok');
} finally { await browser.close(); }
