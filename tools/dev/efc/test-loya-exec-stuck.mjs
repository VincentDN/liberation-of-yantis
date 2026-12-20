// LoYa S59 (Card G08): executioner stuck on the way to a downed player.
// Part 1: block a rifle Warden with real engine collision boxes (efcRuntimeBoxAdd) with clear LOS over the wall;
//   verify he logs 'stuck' within execStuck + margin, takes the far rifle finisher with glint, and kills before bleedout.
// Part 2: clear path with no obstacle; verify normal close walk, pistol draw, and execution with no 'stuck'.
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270, init: 'window.EFC_SIMOUN_DERIVED = true;' });
const calm = `for (const b of entities) if (!b.isPlayer && b.alive && !b.efcTest) { b.pos.set(9999, 0, 9999); b.target = null; }`;
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  await simRun(page, 0.5, calm);

  const part1 = await page.evaluate((calm) => {
    const step = new Function(calm);
    const me = PL.ent;
    const ex = entities.find((e) => !e.isPlayer && e.alive && e.squad === 'w' && !e.efcMarksman && !e.efcShw && e.weapon && e.weapon.key !== 'm9' && !e.weapon.melee);
    if (!ex) throw new Error('No regular rifle Warden found');
    ex.efcTest = true;
    step();

    let spot = null;
    for (let a = 0; a < 32 && !spot; a++) {
      const yaw = (a * Math.PI) / 16;
      const x = me.pos.x - Math.sin(yaw) * 10;
      const z = me.pos.z - Math.cos(yaw) * 10;
      const y = groundHeight(x, z, me.pos.y + 2);
      if (Math.abs(y - me.pos.y) > 0.8) continue;
      if (!lineClear(new V3(x, y + 1.6, z), new V3(me.pos.x, me.pos.y + 0.22, me.pos.z))) continue;
      if (!navWalkable(new V3(x, y, z), me.pos)) continue;
      spot = { x, y, z };
    }
    if (!spot) return null;

    ex.pos.set(spot.x, spot.y, spot.z);
    ex.vel.set(0, 0, 0);
    ex.vy = 0;
    ex.onGround = true;
    ex.efcProne = false;
    ex.efcProneUp = -99;
    ex.target = null;
    poseSoldier(ex, 0);
    layoutSoldier(ex.model, true);

    const cx = ex.pos.x, cy = ex.pos.y, cz = ex.pos.z;
    const inner = 0.48, outer = 0.88, span = 0.95;
    let wallTop = null;
    const addPen = (top) => {
      const boxes = [
        { x0: cx + inner, x1: cx + outer, y0: cy - 0.5, y1: cy + top, z0: cz - span, z1: cz + span, m: 'concrete' },
        { x0: cx - outer, x1: cx - inner, y0: cy - 0.5, y1: cy + top, z0: cz - span, z1: cz + span, m: 'concrete' },
        { x0: cx - span, x1: cx + span, y0: cy - 0.5, y1: cy + top, z0: cz + inner, z1: cz + outer, m: 'concrete' },
        { x0: cx - span, x1: cx + span, y0: cy - 0.5, y1: cy + top, z0: cz - outer, z1: cz - inner, m: 'concrete' },
      ];
      boxes.forEach((b, i) => efcRuntimeBoxAdd('test-stuck-wall-' + i, b));
    };
    for (const top of [0.95, 0.85]) {
      addPen(top);
      if (lineClear(entEye(ex, new V3()), new V3(me.pos.x, me.pos.y + 0.22, me.pos.z))) {
        wallTop = top;
        break;
      }
      for (let i = 0; i < 4; i++) efcRuntimeBoxRemove('test-stuck-wall-' + i);
    }
    if (wallTop === null) return { noClearLosOverWall: true };

    me.health = 99;
    me.protT = 0;
    EFC_EXEC.log = [];
    EFC_DN.log = [];
    applyDamage(me, 400, ex, 'test', false, new V3(0, 0, -1));
    const downed = !!me.efcDowned;
    const downT = me.efcDowned ? me.efcDowned.since : null;
    const startX = ex.pos.x, startZ = ex.pos.z;
    let maxMove = 0, maxGlint = 0, sawGlintFlag = false, sawPistol = false;
    for (let i = 0; i < EFC.cfg.downedBleed * 30 && me.alive && MATCH.state === 'playing'; i++) {
      matchTick(1 / 30, false);
      step();
      maxMove = Math.max(maxMove, Math.hypot(ex.pos.x - startX, ex.pos.z - startZ));
      if (ex.weapon && ex.weapon.key === 'm9') sawPistol = true;
      if (ex.efcExecGlint) {
        sawGlintFlag = true;
        maxGlint = Math.max(maxGlint, efcMkGlintLevel(ex, entEye(me, new V3())));
      }
    }
    for (let i = 0; i < 4; i++) efcRuntimeBoxRemove('test-stuck-wall-' + i);
    return {
      wallTop,
      downed,
      downT,
      alive: me.alive,
      killer: PL.efcKiller,
      exName: ex.name,
      maxMove: +maxMove.toFixed(3),
      maxGlint: +maxGlint.toFixed(3),
      sawGlintFlag,
      sawPistol,
      execStuck: EFC.cfg.execStuck,
      downedBleed: EFC.cfg.downedBleed,
      execLog: EFC_EXEC.log.slice(),
      dnLog: EFC_DN.log.slice(),
    };
  }, calm);

  assert.ok(part1 && !part1.noClearLosOverWall, `found blocked spot with clear LOS over wall: ${JSON.stringify(part1)}`);
  assert.equal(part1.downed, true, 'Part 1: player downed');
  const walk1 = part1.execLog.find((e) => e.k === 'walk');
  const stuck1 = part1.execLog.find((e) => e.k === 'stuck');
  const final1 = part1.execLog.find((e) => e.k === 'final');
  const shot1 = part1.execLog.find((e) => e.k === 'shot');
  assert.ok(walk1, `Part 1: walk event logged: ${JSON.stringify(part1.execLog)}`);
  assert.ok(stuck1, `Part 1: stuck event logged: ${JSON.stringify(part1.execLog)}`);
  assert.ok(final1, `Part 1: final event logged: ${JSON.stringify(part1.execLog)}`);
  assert.ok(shot1, `Part 1: shot event logged: ${JSON.stringify(part1.execLog)}`);
  const stuckDelay = stuck1.t - walk1.t;
  assert.ok(stuckDelay >= part1.execStuck - 0.05 && stuckDelay <= part1.execStuck + 1.0, `Part 1: stuck logged within execStuck + margin (${stuckDelay.toFixed(2)} s)`);
  assert.ok(part1.maxMove < 0.45, `Part 1: executioner genuinely blocked by collision boxes (${part1.maxMove} m)`);
  assert.equal(final1.far, true, 'Part 1: stuck executioner switches to far finisher');
  assert.equal(part1.sawPistol, false, 'Part 1: stuck rifle Warden keeps his rifle');
  assert.ok(part1.sawGlintFlag && part1.maxGlint > 0, `Part 1: scope glint shown (${part1.maxGlint})`);
  assert.equal(part1.alive, false, 'Part 1: far finisher kills player');
  assert.equal(part1.killer, part1.exName, 'Part 1: kill credited to executioner');
  assert.equal(part1.dnLog.some((e) => e.k === 'bled'), false, 'Part 1: player did not bleed out');
  assert.ok(shot1.t - part1.downT < part1.downedBleed, `Part 1: finished before downed timer (${(shot1.t - part1.downT).toFixed(2)} < ${part1.downedBleed})`);

  // Part 2: clear path -> normal close execution, no 'stuck'.
  const part2 = await page.evaluate((calm) => {
    endMatch();
    toMenu('main');
    const leftoverWalls = [...EFC_RUNTIME_BOXES.keys()].filter((k) => k.startsWith('test-stuck-wall-'));
    Settings.mode = 'raid';
    LOCK.fallback = true;
    startMatch({});
    const step = new Function(calm);
    for (let i = 0; i < 15; i++) { matchTick(1 / 30, false); step(); }
    const me = PL.ent;
    const ex = entities.find((e) => !e.isPlayer && e.alive && e.squad === 'w' && !e.efcMarksman && !e.efcShw && e.weapon && e.weapon.key !== 'm9' && !e.weapon.melee);
    if (!ex) throw new Error('No regular rifle Warden found in Part 2');
    ex.efcTest = true;
    step();

    let spot = null;
    for (const d of [9, 8, 10]) {
      for (let a = 0; a < 32 && !spot; a++) {
        const yaw = (a * Math.PI) / 16;
        const x = me.pos.x - Math.sin(yaw) * d;
        const z = me.pos.z - Math.cos(yaw) * d;
        const y = groundHeight(x, z, me.pos.y + 2);
        if (Math.abs(y - me.pos.y) > 0.8) continue;
        if (!lineClear(new V3(x, y + 1.6, z), new V3(me.pos.x, me.pos.y + 0.22, me.pos.z))) continue;
        if (!navWalkable(new V3(x, y, z), me.pos)) continue;
        spot = { x, y, z };
      }
      if (spot) break;
    }
    if (!spot) return null;

    ex.pos.set(spot.x, spot.y, spot.z);
    ex.vel.set(0, 0, 0);
    ex.vy = 0;
    ex.onGround = true;
    ex.efcProne = false;
    ex.efcProneUp = -99;
    ex.target = null;
    me.health = 99;
    me.protT = 0;
    EFC_EXEC.log = [];
    EFC_DN.log = [];
    applyDamage(me, 400, ex, 'test', false, new V3(0, 0, -1));
    const downed = !!me.efcDowned;
    const downT = me.efcDowned ? me.efcDowned.since : null;
    let sawPistol = false, minDist = Infinity;
    for (let i = 0; i < EFC.cfg.downedBleed * 30 && me.alive && MATCH.state === 'playing'; i++) {
      matchTick(1 / 30, false);
      step();
      if (ex.weapon && ex.weapon.key === 'm9') sawPistol = true;
      minDist = Math.min(minDist, Math.hypot(ex.pos.x - me.pos.x, ex.pos.z - me.pos.z));
    }
    return {
      leftoverWalls,
      downed,
      downT,
      alive: me.alive,
      killer: PL.efcKiller,
      exName: ex.name,
      sawPistol,
      minDist: +minDist.toFixed(3),
      execStop: EFC.cfg.execStop,
      downedBleed: EFC.cfg.downedBleed,
      execLog: EFC_EXEC.log.slice(),
      dnLog: EFC_DN.log.slice(),
    };
  }, calm);

  assert.ok(part2, 'Part 2: found clear-path spot');
  assert.deepEqual(part2.leftoverWalls, [], 'Part 2: runtime test boxes removed before Part 2');
  assert.equal(part2.downed, true, 'Part 2: player downed');
  const keys2 = part2.execLog.map((e) => e.k);
  for (const k of ['taunt', 'walk', 'draw', 'final', 'shot']) {
    assert.ok(keys2.includes(k), `Part 2: exec log has ${k}: ${JSON.stringify(keys2)}`);
  }
  assert.equal(keys2.includes('stuck'), false, `Part 2: clear path must not log stuck: ${JSON.stringify(keys2)}`);
  const final2 = part2.execLog.find((e) => e.k === 'final');
  const shot2 = part2.execLog.find((e) => e.k === 'shot');
  assert.ok(!final2.far, 'Part 2: clear path uses normal close execution');
  assert.equal(part2.sawPistol, true, 'Part 2: close executioner draws pistol');
  assert.ok(part2.minDist <= part2.execStop + 0.5, `Part 2: walked within execStop (${part2.minDist} m)`);
  assert.equal(part2.alive, false, 'Part 2: close execution kills player');
  assert.equal(part2.killer, part2.exName, 'Part 2: kill credited to executioner');
  assert.equal(part2.dnLog.some((e) => e.k === 'bled'), false, 'Part 2: player did not bleed out');
  assert.ok(shot2.t - part2.downT < part2.downedBleed, `Part 2: finished before downed timer (${(shot2.t - part2.downT).toFixed(2)} < ${part2.downedBleed})`);

  assert.deepEqual(errors, []);
  console.log('exec stuck ok', JSON.stringify({
    wallTop: part1.wallTop,
    stuckDelay: +(stuckDelay).toFixed(2),
    maxMove: part1.maxMove,
    maxGlint: part1.maxGlint,
    clearMinDist: part2.minDist,
    clearLog: keys2,
  }));
} finally {
  await browser.close();
}
