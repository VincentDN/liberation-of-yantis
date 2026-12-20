// LoYa S55 / S60 / YANTIS hook 12 (Card G07): execution white screen horror moment.
// Drives a real Warden execution on a downed player and checks:
// (a) white overlay appears and holds fully opaque,
// (b) exact EFC_EXH.msg text with bold OPFOR in dark ink,
// (c) brush-script remember line with the campaign rebel's name follows,
// (d) ear-ringing gain matches EFC_EXH.ringGain (0.5, half of the pre-S55 level),
// (e) overlay and ringing clear on menu and stay clear in the next raid,
// (f) no page errors.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 960, h: 540, init: 'window.EFC_SIMOUN_DERIVED = true;' });
try {
  await startSolo(page);
  const postShot = await page.evaluate(() => {
    GPUX.halt = true;
    initAudio();
    Settings.efcEarRing = true;
    if (!(typeof AU !== 'undefined' && AU.ready && AU.ctx && AU.hud && AU.noise)) {
      throw new Error('Audio context not ready for ringing check');
    }
    const origCreateGain = AU.ctx.createGain.bind(AU.ctx);
    AU.ctx.createGain = () => {
      const node = origCreateGain();
      const origSetTarget = node.gain.setTargetAtTime.bind(node.gain);
      node.__targets = [];
      node.gain.setTargetAtTime = (target, startTime, tc) => {
        node.__targets.push({ target, startTime, tc });
        return origSetTarget(target, startTime, tc);
      };
      return node;
    };
    if (typeof EFC_LOYA_OP === 'undefined') throw new Error('EFC_LOYA_OP missing');
    EFC_LOYA_OP.rebel = { id: 'r1', name: 'Mila' };

    const away = (keep) => {
      for (const b of entities) {
        if (!b.isPlayer && b !== keep && b.alive) {
          b.pos.set(9999, 0, 9999);
          b.target = null;
        }
      }
    };
    for (let i = 0; i < 15; i++) matchTick(1 / 30, false);

    const me = PL.ent;
    const ex = entities.find((e) => !e.isPlayer && e.alive && e.squad === 'w' && !e.efcMarksman && !e.efcShw);
    if (!ex) throw new Error('No regular Warden found');
    away(ex);

    let spot = null;
    for (let a = 0; a < 48 && !spot; a++) {
      const yaw = (a * Math.PI) / 8;
      const r = 7 + (a % 3);
      const x = me.pos.x - Math.sin(yaw) * r;
      const z = me.pos.z - Math.cos(yaw) * r;
      const y = groundHeight(x, z, me.pos.y + 2);
      if (Math.abs(y - me.pos.y) < 0.8 && lineClear(new V3(x, y + 1.6, z), new V3(me.pos.x, me.pos.y + 0.22, me.pos.z))) {
        spot = { x, y, z };
      }
    }
    if (!spot) throw new Error('No open spot 7-9 m from player');
    ex.pos.set(spot.x, spot.y, spot.z);
    ex.vel.set(0, 0, 0);
    me.health = 99;
    me.protT = 0;
    EFC_EXEC.log = [];
    EFC_EXH.log = [];

    applyDamage(me, 400, ex, 'test', false, new V3(0, 0, -1));
    const downed = !!me.efcDowned;
    for (let i = 0; i < 20 * 30 && me.alive && MATCH.state === 'playing'; i++) {
      EFC_EXEC.next = Math.min(EFC_EXEC.next, MATCH.time);
      matchTick(1 / 30, false);
      away(ex);
    }

    return {
      downed,
      alive: me.alive,
      shot: EFC_EXH.shot,
      deadHold: efcCall('raid:deadHold'),
      holdCfg: EFC_EXH.hold,
      ringGainCfg: EFC_EXH.ringGain,
      msgCfg: EFC_EXH.msg,
      ringCreated: !!EFC_EXH.ring,
      ringTargets: EFC_EXH.ring?.rg?.__targets || [],
      execLog: EFC_EXEC.log.map((x) => x.k),
      exhLog: EFC_EXH.log.map((x) => x.k),
      flashHasAnim: (EFC_EXH.flash?.getAnimations().length || 0) > 0,
      msgHasWhite: !!EFC_EXH.el?.classList.contains('white'),
      msgShownEarly: !!EFC_EXH.el?.classList.contains('show'),
      memShownEarly: !!EFC_EXH.mem?.classList.contains('show'),
    };
  });

  assert.equal(postShot.downed, true, 'player downed through applyDamage');
  assert.equal(postShot.alive, false, 'executioner killed player');
  assert.equal(postShot.shot, true, 'EFC_EXH.shot is true after execution');
  assert.equal(postShot.deadHold, postShot.holdCfg, 'raid:deadHold returns EFC_EXH.hold');
  for (const k of ['taunt', 'final', 'shot']) assert.ok(postShot.execLog.includes(k), `exec log has ${k}: ${JSON.stringify(postShot.execLog)}`);
  for (const k of ['start', 'final', 'shot']) assert.ok(postShot.exhLog.includes(k), `exh log has ${k}: ${JSON.stringify(postShot.exhLog)}`);
  // (d) Ear-ringing gain at half of pre-S55 level (read from EFC_EXH.ringGain).
  assert.equal(postShot.ringGainCfg, 0.5, 'EFC_EXH.ringGain is half of pre-S55 level (1)');
  assert.equal(postShot.ringCreated, true, 'ringing audio node created');
  assert.ok(postShot.ringTargets.length >= 1, 'ringing gain setTargetAtTime recorded');
  assert.equal(postShot.ringTargets[0].target, postShot.ringGainCfg, 'ringing gain targets EFC_EXH.ringGain');
  assert.equal(postShot.flashHasAnim, true, 'white flash animation started');
  assert.equal(postShot.msgHasWhite, true, 'message switched to white-screen ink style');
  assert.equal(postShot.msgShownEarly, false, 'message waits before showing');
  assert.equal(postShot.memShownEarly, false, 'remember line waits before showing');

  await page.waitForFunction(() => {
    const msg = document.querySelector('#efcExhMsg');
    const flash = document.querySelector('#efcExhFlash');
    const anims = flash ? flash.getAnimations() : [];
    return !!msg?.classList.contains('show') && anims.length > 0 && anims.every((a) => a.playState === 'finished');
  }, { timeout: 6000 });

  const holdState = await page.evaluate(() => {
    const flash = document.querySelector('#efcExhFlash');
    const msg = document.querySelector('#efcExhMsg');
    const fs = getComputedStyle(flash);
    const ms = getComputedStyle(msg);
    return {
      flashBg: fs.backgroundColor,
      flashOpacity: parseFloat(fs.opacity),
      msgText: msg.textContent,
      msgCfg: EFC_EXH.msg,
      boldText: msg.querySelector('b')?.textContent || null,
      msgHasWhite: msg.classList.contains('white'),
      msgColor: ms.color,
    };
  });
  // (a) Fully opaque white overlay at hold.
  assert.equal(holdState.flashBg, 'rgb(255, 255, 255)', 'flash overlay is white');
  assert.equal(holdState.flashOpacity, 1, 'flash overlay holds fully opaque');
  // (b) Exact EFC_EXH.msg text with bold OPFOR in dark ink.
  assert.equal(holdState.msgText, holdState.msgCfg, 'message text matches EFC_EXH.msg');
  assert.equal(holdState.boldText, 'OPFOR', 'OPFOR is wrapped in <b>');
  assert.equal(holdState.msgHasWhite, true, 'message has .white class');
  assert.equal(holdState.msgColor, 'rgb(27, 28, 25)', 'message ink is dark on white');

  await page.waitForFunction(() => !!document.querySelector('#efcExhMem')?.classList.contains('show'), { timeout: 8000 });

  const memState = await page.evaluate(() => {
    const flash = document.querySelector('#efcExhFlash');
    const mem = document.querySelector('#efcExhMem');
    const ctx = mem.getContext('2d');
    const data = mem.width > 0 && mem.height > 0 ? ctx.getImageData(0, 0, mem.width, mem.height).data : new Uint8ClampedArray();
    let inkPixels = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] > 100 && data[i] < 60 && data[i + 1] < 60 && data[i + 2] < 60) inkPixels++;
    }
    return {
      flashOpacity: parseFloat(getComputedStyle(flash).opacity),
      ariaLabel: mem.getAttribute('aria-label'),
      width: mem.width,
      height: mem.height,
      inkPixels,
      log: EFC_EXH.log.find((e) => e.k === 'remember') || null,
    };
  });
  // (c) Remember line with rebel's name painted in dark ink.
  assert.equal(memState.ariaLabel, 'MILA. YANTIS REMEMBERS.', 'remember canvas aria-label includes rebel name');
  assert.deepEqual(memState.log?.lines, ['MILA.', 'YANTIS REMEMBERS.'], 'remember log matches expected lines');
  assert.ok(memState.width > 0 && memState.height > 0 && memState.inkPixels > 200, `remember canvas has dark ink pixels: ${JSON.stringify(memState)}`);
  assert.equal(memState.flashOpacity, 1, 'white overlay stays opaque while remember line shows');

  // (e) Cleared on return to menu and stays cleared in the next raid.
  const resetState = await page.evaluate(() => {
    endMatch();
    toMenu('main');
    const read = () => {
      const flash = document.querySelector('#efcExhFlash');
      const msg = document.querySelector('#efcExhMsg');
      const mem = document.querySelector('#efcExhMem');
      return {
        flashOpacity: parseFloat(getComputedStyle(flash).opacity),
        msgShow: msg.classList.contains('show'),
        msgWhite: msg.classList.contains('white'),
        memShow: mem.classList.contains('show'),
        ring: EFC_EXH.ring,
        shot: EFC_EXH.shot,
      };
    };
    const menu = read();
    Settings.mode = 'raid';
    LOCK.fallback = true;
    startMatch({});
    for (let i = 0; i < 5; i++) matchTick(1 / 30, false);
    const nextRaid = read();
    return { menu, nextRaid };
  });
  for (const [label, st] of [['menu', resetState.menu], ['nextRaid', resetState.nextRaid]]) {
    assert.equal(st.flashOpacity, 0, `${label}: flash overlay hidden`);
    assert.equal(st.msgShow, false, `${label}: message .show removed`);
    assert.equal(st.msgWhite, false, `${label}: message .white removed`);
    assert.equal(st.memShow, false, `${label}: remember .show removed`);
    assert.equal(st.ring, null, `${label}: ringing cleared`);
    assert.equal(st.shot, false, `${label}: EFC_EXH.shot reset`);
  }

  // (f) No page errors.
  assert.deepEqual(errors, []);
  console.log('exec horror ok', JSON.stringify({
    ringTarget: postShot.ringTargets[0].target,
    msg: holdState.msgText,
    remember: memState.ariaLabel,
    inkPixels: memState.inkPixels,
  }));
} finally {
  await browser.close();
}
