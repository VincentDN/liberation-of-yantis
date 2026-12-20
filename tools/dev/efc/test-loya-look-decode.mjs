// LoYa S54 (Card G09): look-to-decode enemy bark captions.
// Drives real Warden barks (efcBark) and the real camera/tick loop (matchTick -> applyCamera -> efcBarkCaptionUpdate).
// Checks:
// (a) off-axis speaker caption stays coded in Imperial script,
// (b) aiming crosshair onto anchor decodes to English within EFC_BARK_CAPTIONS.decode s (extending past original expiry),
// (c) turning away mid-decode pauses decoding; once decoded, turning away keeps it up >= EFC_BARK_CAPTIONS.read s,
// (d) listening (hold Digit1) and downed (S51, including off-screen feed caption) still decode,
// (e) no page errors.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 960, h: 540, init: 'window.EFC_SIMOUN_DERIVED = true;' });
try {
  await startSolo(page);
  const setup = await page.evaluate(() => {
    GPUX.halt = true;
    Settings.efcBarkCaptions = true;
    PL.ent.protT = 999;
    PL.ent.health = 100;
    const me = PL.ent;
    const ws = entities.filter((e) => !e.isPlayer && e.alive && e.squad === 'w' && !e.efcMarksman);
    const bot = ws[0];
    const bot2 = ws[1];
    if (!bot || !bot2) throw new Error('Need two non-Marksman Wardens');
    for (const b of entities) {
      if (!b.isPlayer && b !== bot && b !== bot2) {
        b.pos.set(9999, 0, 9999);
        b.target = null;
      }
    }
    let spot = null;
    for (const d of [11, 10, 12, 9]) {
      for (let a = 0; a < 32 && !spot; a++) {
        const yaw = (a * Math.PI) / 16;
        const x = me.pos.x - Math.sin(yaw) * d;
        const z = me.pos.z - Math.cos(yaw) * d;
        const y = groundHeight(x, z, me.pos.y + 2);
        if (Math.abs(y - me.pos.y) > 1.0) continue;
        if (lineClear(entEye(me, new V3()), new V3(x, y + 1.9, z))) spot = { x, y, z };
      }
      if (spot) break;
    }
    if (!spot) return null;

    window.__T9 = { bot, bot2, spot, keepBots: true };
    const hold = () => {
      const T = window.__T9;
      for (const b of entities) {
        if (!b.isPlayer && b !== T.bot && b !== T.bot2) {
          b.pos.set(9999, 0, 9999);
          b.target = null;
        }
      }
      if (T.keepBots) {
        T.bot.pos.set(T.spot.x, T.spot.y, T.spot.z);
        T.bot.vel.set(0, 0, 0);
        T.bot.target = null;
        T.bot.input.mx = 0;
        T.bot.input.mz = 0;
        T.bot2.pos.set(9999, 0, 9999);
        T.bot2.target = null;
      }
    };
    window.__T9.hold = hold;
    window.__T9.aim = (yawOff) => {
      const h = entHead(window.__T9.bot, new V3());
      h.y += 0.25;
      const d = h.sub(camera.position);
      PL.yaw = Math.atan2(-d.x, -d.z) + yawOff;
      PL.pitch = clamp(Math.atan2(d.y, hyp(d.x, d.z)), -1.2, 1.2);
    };
    window.__T9.step = (yawOff, n = 1) => {
      for (let i = 0; i < n; i++) {
        window.__T9.hold();
        window.__T9.aim(yawOff);
        matchTick(1 / 30, false);
      }
    };
    window.__T9.rowInfo = (bark) => {
      const row = bark ? EFC_BARK_CAPTIONS.rows.find((r) => r.bark === bark) : EFC_BARK_CAPTIONS.rows[0];
      if (!row) return null;
      const spans = [...row.element.querySelectorAll('span > span')];
      const impCount = spans.filter((s) => s.className === 'efc-imp').length;
      const glitchCount = spans.filter((s) => s.className === 'efc-g').length;
      const decodedLetters = spans.filter((s) => s.className === '' && /\p{L}/u.test(s.textContent)).length;
      return {
        mode: row.element.dataset.mode,
        text: row.element.querySelector('span')?.textContent || '',
        done: !!row.y.done,
        prog: +row.y.prog.toFixed(3),
        impCount,
        glitchCount,
        decodedLetters,
        expires: row.expires,
        now: MATCH.time,
      };
    };

    window.__T9.hold();
    for (let i = 0; i < 6; i++) { window.__T9.hold(); matchTick(1 / 30, false); }
    window.__T9.step(0.45, 3);
    return {
      decode: EFC_BARK_CAPTIONS.decode,
      read: EFC_BARK_CAPTIONS.read,
      duration: EFC_BARK_CAPTIONS.duration,
      look: EFC_BARK_CAPTIONS.look,
    };
  });
  assert.ok(setup, 'found clear spot for Warden 9-12 m away');

  // (a) Off-axis caption stays coded, (b) looking at it decodes within decode s,
  // (c1) turning away once decoded keeps it visible >= read s (even past original duration),
  // (c2) turning away mid-decode pauses decoding until looked at again.
  const lookRes = await page.evaluate(() => {
    const T = window.__T9;
    T.step(0.45, 2);
    const bark1 = efcBark(T.bot, 'spot', { actionWarning: true });
    if (!bark1) throw new Error('Failed to fire real spot bark');
    const offTicks = Math.ceil((EFC_BARK_CAPTIONS.decode + 0.35) * 30);
    T.step(0.45, offTicks);
    const offAxis = T.rowInfo(bark1);

    // Advance off-axis close to original expiry to prove decoding extends lifetime.
    while (MATCH.time < bark1.at + EFC_BARK_CAPTIONS.duration - 0.15) T.step(0.45, 1);
    const nearExpiry = T.rowInfo(bark1);

    const lookT0 = MATCH.time;
    let decodedAt = null;
    for (let i = 0; i < 60; i++) {
      T.step(0, 1);
      const r = EFC_BARK_CAPTIONS.rows.find((row) => row.bark === bark1);
      if (r && r.y.done) { decodedAt = MATCH.time; break; }
    }
    const decoded = T.rowInfo(bark1);

    // Turn away immediately after decode and verify it stays up for at least read s.
    const holdTicks = Math.floor((EFC_BARK_CAPTIONS.read - 0.15) * 30);
    T.step(0.55, holdTicks);
    const heldAfterTurnAway = T.rowInfo(bark1);
    T.step(0.55, 12);
    const expiredAfterRead = T.rowInfo(bark1);

    // Mid-decode pause check.
    const bark2 = efcBark(T.bot, 'reload', { actionWarning: true });
    if (!bark2) throw new Error('Failed to fire real reload bark');
    T.step(0, 6); // ~0.2 s (< decode = 0.45 s)
    const mid1 = T.rowInfo(bark2);
    // modeUpdate (tick) runs before updatePlayer (applyCamera) inside matchTick, so let 1 tick complete the turn before sampling pause.
    T.step(0.55, 1);
    const midTurned = T.rowInfo(bark2);
    T.step(0.55, 12); // ~0.4 s turned away
    const midPaused = T.rowInfo(bark2);
    for (let i = 0; i < 40; i++) {
      T.step(0, 1);
      const r = EFC_BARK_CAPTIONS.rows.find((row) => row.bark === bark2);
      if (r && r.y.done) break;
    }
    const midDecoded = T.rowInfo(bark2);
    T.step(0.55, Math.floor((EFC_BARK_CAPTIONS.read - 0.15) * 30));
    const midHeld = T.rowInfo(bark2);
    while (MATCH.time <= midDecoded.expires + 0.1) T.step(0.55, 1);
    const midExpired = T.rowInfo(bark2);

    return {
      bark1Line: bark1.line,
      bark1At: bark1.at,
      offAxis,
      nearExpiry,
      lookSecs: decodedAt === null ? null : +(decodedAt - lookT0).toFixed(3),
      decoded,
      heldAfterTurnAway,
      expiredAfterRead,
      bark2Line: bark2.line,
      bark2At: bark2.at,
      mid1,
      midTurned,
      midPaused,
      midDecoded,
      midHeld,
      midExpired,
    };
  });

  // (a)
  assert.ok(lookRes.offAxis, 'off-axis caption exists');
  assert.equal(lookRes.offAxis.mode, 'speaker', 'off-axis caption is on-screen speaker mode');
  assert.equal(lookRes.offAxis.done, false, 'off-axis caption stays undecoded');
  assert.ok(lookRes.offAxis.impCount > 0, 'off-axis caption renders Imperial glyph spans');
  assert.equal(lookRes.offAxis.decodedLetters, 0, 'off-axis caption has zero decoded letters');

  // (b)
  assert.ok(lookRes.nearExpiry && !lookRes.nearExpiry.done, 'caption still coded near original expiry');
  assert.ok(lookRes.lookSecs !== null && lookRes.lookSecs <= setup.decode + 0.08, `decoded within decode s: ${lookRes.lookSecs} vs ${setup.decode}`);
  assert.equal(lookRes.decoded.done, true, 'looked-at caption reached done');
  assert.equal(lookRes.decoded.impCount, 0, 'no Imperial spans left after decode');
  assert.equal(lookRes.decoded.glitchCount, 0, 'no glitch spans left after decode');
  assert.equal(lookRes.decoded.text, lookRes.bark1Line, 'decoded caption text matches real bark line');

  // (c)
  assert.ok(lookRes.heldAfterTurnAway && lookRes.heldAfterTurnAway.done, 'decoded caption stays visible >= read s after turning away');
  assert.ok(lookRes.heldAfterTurnAway.now > lookRes.bark1At + setup.duration, 'caption stayed past original duration because decode extended it');
  assert.equal(lookRes.expiredAfterRead, null, 'caption expires cleanly after read s');

  assert.ok(lookRes.mid1 && !lookRes.mid1.done && lookRes.mid1.prog > 0 && lookRes.mid1.prog < 1, `mid-decode in progress: ${JSON.stringify(lookRes.mid1)}`);
  assert.ok(lookRes.midTurned && !lookRes.midTurned.done && lookRes.midTurned.prog < 1, `turn-away baseline still coded: ${JSON.stringify(lookRes.midTurned)}`);
  assert.ok(lookRes.midPaused && !lookRes.midPaused.done && lookRes.midPaused.prog === lookRes.midTurned.prog, `turning away paused decode: ${JSON.stringify({ midTurned: lookRes.midTurned, midPaused: lookRes.midPaused })}`);
  assert.ok(lookRes.midDecoded && lookRes.midDecoded.done && lookRes.midDecoded.text === lookRes.bark2Line, 'looking back completes decode');
  assert.ok(lookRes.midDecoded.expires >= Math.max(lookRes.bark2At + setup.duration, lookRes.midDecoded.now + setup.read) - 0.05, 'second caption expiry honors both original duration and read hold');
  assert.ok(lookRes.midHeld && lookRes.midHeld.done, 'second caption also holds >= read s after decode');
  assert.equal(lookRes.midExpired, null, 'second caption expires cleanly');

  // (d1) Listening (hold Digit1) decodes an off-axis caption.
  const listenStart = await page.evaluate(() => {
    const T = window.__T9;
    T.step(0.55, 2);
    const bark3 = efcBark(T.bot, 'move_up', { actionWarning: true });
    if (!bark3) throw new Error('Failed to fire real move_up bark');
    T.bark3 = bark3;
    T.step(0.55, 4);
    return { before: T.rowInfo(bark3), line: bark3.line };
  });
  assert.ok(listenStart.before && !listenStart.before.done, 'caption starts coded before listening');

  await page.keyboard.down('Digit1');
  await page.waitForFunction(() => efcListenOn(), { timeout: 3000 });
  const listenEnd = await page.evaluate(() => {
    const T = window.__T9;
    T.step(0.55, Math.ceil((EFC_BARK_CAPTIONS.decode + 0.15) * 30));
    return { on: efcListenOn(), after: T.rowInfo(T.bark3) };
  });
  await page.keyboard.up('Digit1');
  const listenReleased = await page.evaluate(() => {
    window.__T9.step(0.55, 1);
    return efcListenOn();
  });

  assert.equal(listenEnd.on, true, 'holding Digit1 activates listening mode');
  assert.ok(listenEnd.after && listenEnd.after.done, 'listening decodes off-axis caption');
  assert.equal(listenEnd.after.impCount, 0, 'listening leaves no Imperial spans');
  assert.equal(listenEnd.after.text, listenStart.line, 'listening caption matches real bark line');
  assert.equal(listenReleased, false, 'releasing Digit1 exits listening mode');

  // (d2) Downed (S51) decodes both an off-screen feed bark and the real execute_taunt bark.
  const downedRes = await page.evaluate(() => {
    const T = window.__T9;
    const me = PL.ent;
    efcBarkCaptionClear();
    T.aim(0);
    T.step(0, 2);
    // Place bot2 behind the player's facing so its bark goes to the off-screen feed (looked === false).
    const behindYaw = PL.yaw + Math.PI;
    const bx = me.pos.x - Math.sin(behindYaw) * 10;
    const bz = me.pos.z - Math.cos(behindYaw) * 10;
    const by = groundHeight(bx, bz, me.pos.y + 2);
    T.bot2.pos.set(bx, by, bz);
    T.bot2.vel.set(0, 0, 0);
    T.bot2.target = null;

    me.protT = 0;
    me.health = 99;
    EFC_EXEC.log = [];
    T.keepBots = false;
    applyDamage(me, 400, T.bot, 'test', false, new V3(0, 0, -1));
    const downed = !!me.efcDowned;
    const decodeAll = efcBarkCaptionDecodeAll();

    // Fire a real bark from bot2 behind the player right away while downed.
    const behindBark = efcBark(T.bot2, 'spot', { actionWarning: true });
    if (!behindBark) throw new Error('Failed to fire behind-player bark while downed');

    let behindInfo = null, tauntInfo = null;
    for (let i = 0; i < 4 * 30 && me.alive; i++) {
      EFC_EXEC.next = Math.min(EFC_EXEC.next, MATCH.time);
      T.bot2.pos.set(bx, by, bz);
      T.bot2.vel.set(0, 0, 0);
      T.bot2.target = null;
      matchTick(1 / 30, false);
      const bi = T.rowInfo(behindBark);
      if (bi && bi.done && !behindInfo) behindInfo = bi;
      const tr = EFC_BARK_CAPTIONS.rows.find((r) => r.bark.kind === 'execute_taunt');
      if (tr) {
        const ti = T.rowInfo(tr.bark);
        if (ti && ti.done && !tauntInfo) tauntInfo = ti;
      }
      if (behindInfo && tauntInfo) break;
    }
    return { downed, decodeAll, behindLine: behindBark.line, behindInfo, tauntInfo };
  });

  assert.equal(downedRes.downed, true, 'player downed for S51 check');
  assert.equal(downedRes.decodeAll, true, 'efcBarkCaptionDecodeAll true while downed');
  assert.ok(downedRes.behindInfo && downedRes.behindInfo.done, 'off-screen bark decodes while downed');
  assert.equal(downedRes.behindInfo.mode, 'feed', 'behind-player bark is in feed mode (not looked at)');
  assert.equal(downedRes.behindInfo.impCount, 0, 'downed feed bark has no Imperial spans');
  assert.equal(downedRes.behindInfo.text, downedRes.behindLine, 'downed feed bark matches real line');
  assert.ok(downedRes.tauntInfo && downedRes.tauntInfo.done, 'real execute_taunt bark decodes while downed');
  assert.equal(downedRes.tauntInfo.impCount, 0, 'execute_taunt bark has no Imperial spans');

  // (e) No page errors.
  assert.deepEqual(errors, []);
  console.log('look decode ok', JSON.stringify({
    lookSecs: lookRes.lookSecs,
    decodeCfg: setup.decode,
    midProg: lookRes.mid1.prog,
    downedFeedMode: downedRes.behindInfo.mode,
    tauntDecoded: downedRes.tauntInfo.text,
  }));
} finally {
  await browser.close();
}
