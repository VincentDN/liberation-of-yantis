// LoYa S51 (Vincent 11 Dec): when the player is downed, a far executioner (beyond EFC.cfg.execFar) does not walk: he aims his own
// rifle with the scope glint showing, says the last line and fires; another hostile who sees it stops and watches him; a near one
// walks at a casual pace (execPace). Captions and radio lines decode while downed (S51) and a caption looked at decodes (S54).
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270, init: 'window.EFC_SIMOUN_DERIVED = true;' });
const calm = `for (const b of entities) if (!b.isPlayer && b.alive && !b.efcExec && !b.efcTest) { b.pos.set(9999, 0, 9999); b.target = null; }`;
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  await simRun(page, 0.5, calm);
  const placed = await page.evaluate(() => {
    const me = PL.ent, ws = entities.filter((e) => !e.isPlayer && e.alive && e.squad === 'w');
    me.health = 99; me.protT = 0;
    const spot = (bot, ds, skip) => {
      for (const d of ds) for (let a = 0; a < 32; a++) {
        if (skip !== undefined && Math.min(Math.abs(a - skip), 32 - Math.abs(a - skip)) < 4) continue;
        const yaw = a * Math.PI / 16, x = me.pos.x - Math.sin(yaw) * d, z = me.pos.z - Math.cos(yaw) * d, y = groundHeight(x, z, me.pos.y + 2);
        if (Math.abs(y - me.pos.y) > 1.5) continue;
        if (!lineClear(new V3(x, y + 1.6, z), new V3(me.pos.x, me.pos.y + 0.22, me.pos.z))) continue;
        bot.pos.set(x, y, z); bot.efcTest = true; bot.vel.set(0, 0, 0); return a;
      }
      return null;
    };
    const ex = ws[0], wa = ws[1], a = spot(ex, [28, 32, 26, 36]);
    if (a === null) return null;
    wa.efcTest = true; wa.pos.set(9999, 0, 9999); // placed once the execution has started, so he is not the one chosen
    ex.efcRole = 'ex'; wa.efcRole = 'watch';
    EFC_EXEC.log = [];
    applyDamage(me, 400, ex, 'test', false, new V3(0, 0, -1));
    return { gun: ex.weapon.key, downed: !!me.efcDowned };
  });
  assert.ok(placed, 'found an open spot at 26-36 m'); assert.ok(placed.downed);
  const r = await page.evaluate((calm) => {
    const step = new Function(calm), me = PL.ent, ex = entities.find((e) => e.efcRole === 'ex'), wa = entities.find((e) => e.efcRole === 'watch');
    let pistol = false, glint = 0, watchMoved = 0, watchFrames = 0, watchAim = null, far = null, decodeAll = null, radioHeld = null;
    let start = null;
    for (let i = 0; i < 20 * 30 && me.alive && MATCH.state === 'playing'; i++) {
      if (!start && ex.efcExec) {
        for (const d of [12, 10, 15, 8]) { for (let a = 0; a < 32 && !start; a++) {
          const yaw = a * Math.PI / 16, x = me.pos.x - Math.sin(yaw) * d, z = me.pos.z - Math.cos(yaw) * d, y = groundHeight(x, z, me.pos.y + 2);
          if (Math.abs(y - me.pos.y) > 1.5 || ex.pos.distanceTo(new V3(x, y, z)) < 6) continue;
          if (lineClear(new V3(x, y + 1.6, z), new V3(me.pos.x, me.pos.y + 0.22, me.pos.z))) { wa.pos.set(x, y, z); wa.vel.set(0, 0, 0); start = wa.pos.clone(); }
        } if (start) break; }
      }
      EFC_EXEC.next = Math.min(EFC_EXEC.next, MATCH.time); matchTick(1 / 30, false); step();
      if (ex.weapon.key === 'm9') pistol = true;
      if (ex.efcExec) far = ex.efcExec.far;
      if (ex.efcExecGlint) glint = Math.max(glint, efcMkGlintLevel(ex, entEye(me, new V3())));
      if (wa.efcWatch && ex.efcExec) { watchFrames++; const t = entChest(ex, new V3()).sub(entEye(wa, new V3())); watchAim = Math.abs(angDiff(wa.yaw, Math.atan2(-t.x, -t.z))); }
      if (me.efcDowned && decodeAll === null) { decodeAll = efcBarkCaptionDecodeAll(); radioHeld = efcRadioHeld(); }
    }
    watchMoved = start ? Math.hypot(wa.pos.x - start.x, wa.pos.z - start.z) : -1;
    return { alive: me.alive, killer: PL.efcKiller, ex: ex.name, log: EFC_EXEC.log.map((x) => x.k), pistol, glint, far, watchFrames, watchAim, watchMoved, decodeAll, radioHeld };
  }, calm);
  assert.equal(r.far, true, 'the executioner at 30 m is a far one ' + JSON.stringify(r));
  assert.deepEqual(r.log.slice(0, 3), ['taunt', 'final', 'shot'], 'no walk, no draw: ' + JSON.stringify(r.log));
  assert.equal(r.pistol, false, 'he keeps his rifle');
  assert.ok(r.glint > 0.3, 'the scope glint shows at the downed player ' + r.glint);
  assert.equal(r.alive, false, 'the rifle shot kills'); assert.equal(r.killer, r.ex);
  assert.ok(r.watchFrames > 30, 'the other Warden watches ' + JSON.stringify(r));
  assert.ok(r.watchAim < 0.35, 'facing the executioner ' + r.watchAim);
  assert.ok(r.watchMoved >= 0 && r.watchMoved < 1, 'standing still (a settle on the slope allowed) ' + r.watchMoved);
  assert.equal(r.decodeAll, true); assert.equal(r.radioHeld, true);

  // stuck on the walk (Vincent 16 Dec, a ramp): held in place, he takes the shot from there after EFC.cfg.execStuck s
  const stuck = await page.evaluate((calm) => {
    if (MATCH.state !== 'menu') { endMatch(); toMenu('main'); }
    Settings.mode = 'raid'; LOCK.fallback = true; startMatch({});
    const step = new Function(calm);
    for (let i = 0; i < 15; i++) { matchTick(1 / 30, false); step(); }
    const me = PL.ent, ex = entities.find((e) => !e.isPlayer && e.alive && e.squad === 'w');
    me.health = 99; me.protT = 0;
    let at = null;
    for (let a = 0; a < 32 && !at; a++) {
      const yaw = a * Math.PI / 16, x = me.pos.x - Math.sin(yaw) * 10, z = me.pos.z - Math.cos(yaw) * 10, y = groundHeight(x, z, me.pos.y + 2);
      if (Math.abs(y - me.pos.y) < 1.5 && lineClear(new V3(x, y + 1.6, z), new V3(me.pos.x, me.pos.y + 0.22, me.pos.z))) at = new V3(x, y, z);
    }
    if (!at) return null;
    ex.pos.copy(at); ex.efcTest = true; ex.vel.set(0, 0, 0); EFC_EXEC.log = [];
    applyDamage(me, 400, ex, 'test', false, new V3(0, 0, -1));
    for (let i = 0; i < 20 * 30 && me.alive && MATCH.state === 'playing'; i++) { matchTick(1 / 30, false); step(); ex.pos.copy(at); ex.vel.set(0, 0, 0); }
    return { alive: me.alive, log: EFC_EXEC.log.map((x) => x.k), msg: EFC_EXH.el && EFC_EXH.el.textContent };
  }, calm);
  assert.ok(stuck, 'found a spot at 10 m');
  assert.ok(stuck.log.includes('stuck'), 'stuck detected ' + JSON.stringify(stuck));
  assert.equal(stuck.alive, false, 'the execution still comes ' + JSON.stringify(stuck));
  assert.equal(stuck.msg, 'OPFOR got you. Better luck next time, rebel');

  // a caption the crosshair rests on decodes without listening (S54); one off to the side does not
  const look = await page.evaluate(() => {
    if (MATCH.state !== 'menu') { endMatch(); toMenu('main'); }
    Settings.mode = 'raid'; LOCK.fallback = true; startMatch({});
    for (let i = 0; i < 15; i++) matchTick(1 / 30, false);
    const me = PL.ent, bot = entities.find((e) => !e.isPlayer && e.alive && e.squad === 'w');
    for (const b of entities) if (!b.isPlayer && b !== bot) b.pos.set(9999, 0, 9999);
    let ok = false;
    for (let a = 0; a < 16 && !ok; a++) {
      const yaw = a * Math.PI / 8, x = me.pos.x - Math.sin(yaw) * 12, z = me.pos.z - Math.cos(yaw) * 12, y = groundHeight(x, z, me.pos.y + 2);
      if (Math.abs(y - me.pos.y) > 1) continue;
      bot.pos.set(x, y, z);
      ok = lineClear(entEye(me, new V3()), new V3(x, y + 1.9, z));
    }
    if (!ok) return null;
    me.protT = 99; for (let i = 0; i < 4; i++) matchTick(1 / 30, false); // the model takes its place (entHead reads its joints)
    const run = (off) => {
      efcBarkCaptionClear();
      const h = entHead(bot, new V3()); h.y += 0.25;
      bot.target = null; bot.input.mx = 0; bot.input.mz = 0;
      const aim = () => { camera.position.copy(entEye(me, new V3())); camera.lookAt(h); camera.rotateY(off); camera.updateMatrixWorld(); };
      aim();
      efcEmit('bark', { id: bot.id, kind: 'contact', line: 'Contact front!', pos: [bot.pos.x, bot.pos.y, bot.pos.z], at: MATCH.time });
      for (let i = 0; i < 20; i++) { aim(); efcBarkCaptionUpdate(1 / 30); }
      const row = EFC_BARK_CAPTIONS.rows[0];
      return row ? { done: row.y.done, english: row.element.querySelectorAll('span > span:not([class])').length, mode: row.element.dataset.mode } : null;
    };
    return { centre: run(0), side: run(0.35) };
  });
  assert.ok(look, 'found a spot in view');
  assert.equal(look.centre.mode, 'speaker', JSON.stringify(look)); assert.equal(look.side.mode, 'speaker', JSON.stringify(look));
  assert.equal(look.centre.done, true, 'looked-at caption decoded ' + JSON.stringify(look));
  assert.equal(look.side.done, false, 'caption off to the side stays in Yantis ' + JSON.stringify(look));
  assert.deepEqual(errors, []);
  console.log('exec far + watch + decode ok', JSON.stringify({ glint: r.glint.toFixed(2), watchAim: r.watchAim.toFixed(2), log: r.log }));
} finally {
  await browser.close();
}
