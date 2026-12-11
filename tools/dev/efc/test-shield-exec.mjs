// Shield Warden as executioner (Vincent 11 Dec 2026: "if shield guy kills you, he should stow his shield and go into a normal walking
// stance for the execution"): once he takes the job the shield goes on his back (phase 'stow'), no charge or bash runs, bullets no
// longer stop on it, the one-handed shield hold is off; when the job ends (here: he is hurt) the shield comes back up.
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270, init: 'window.EFC_SIMOUN_DERIVED = true;' });
const calm = `for (const b of entities) if (!b.isPlayer && b.alive && !b.efcExec && !b.efcTest) { b.pos.set(9999, 0, 9999); b.target = null; }`;
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  await page.evaluate(() => { if (MATCH.state !== 'menu') { endMatch(); toMenu('main'); } Settings.mode = 'raid'; LOCK.fallback = true; startMatch({}); });
  await simRun(page, 0.5, calm);
  const placed = await page.evaluate(() => {
    const me = PL.ent, bot = entities.find((e) => !e.isPlayer && e.alive && e.squad === 'w' && !e.efcMarksman);
    me.health = 99; me.protT = 0;
    for (let a = 0; a < 16; a++) {
      const yaw = a * Math.PI / 8, x = me.pos.x - Math.sin(yaw) * 7, z = me.pos.z - Math.cos(yaw) * 7, y = groundHeight(x, z, me.pos.y + 2);
      if (Math.abs(y - me.pos.y) > 0.6) continue;
      bot.pos.set(x, y, z); bot.efcTest = true; bot.vel.set(0, 0, 0);
      if (lineClear(new V3(x, y + 1.6, z), new V3(me.pos.x, me.pos.y + 0.22, me.pos.z))) { bot.efcSpot = a; break; }
    }
    if (bot.efcSpot === undefined) return null;
    efcCall('shield:make', bot);
    bot.efcShw.ph = 'charge'; bot.efcShw.t = MATCH.time; // mid-rush when the player goes down: the old bug kept this running
    EFC_SHW.log = [];
    applyDamage(me, 150, bot, 'test', false, new V3(0, 0, -1));
    return { downed: !!me.efcDowned, gun: bot.weapon.key };
  });
  assert.ok(placed, 'found an open spot for the Warden'); assert.ok(placed.downed); assert.equal(placed.gun, 'revolver');
  const run = await page.evaluate((calm) => {
    const step = new Function(calm), me = PL.ent, b = entities.find((e) => e.efcTest), out = { phases: [], walkStow: 0, walkFrames: 0, rayHit: null, poseOff: null, held: null };
    for (let i = 0; i < 10 * 30 && me.alive; i++) {
      matchTick(1 / 30, false); step();
      const ph = b.efcShw.ph; if (out.phases[out.phases.length - 1] !== ph) out.phases.push(ph);
      if (b.efcExec && b.efcExec.phase === 'walk') {
        out.walkFrames++; if (ph === 'stow') out.walkStow++;
        if (out.rayHit === null) {
          const o = new V3(b.pos.x - Math.sin(b.yaw) * 3, b.pos.y + 1.1, b.pos.z - Math.cos(b.yaw) * 3);
          out.rayHit = !!efcShieldRay(me, o, new V3(Math.sin(b.yaw), 0, Math.cos(b.yaw)), 10);
          const m = b.model.efcShield; out.held = { vis: m.visible, behind: (m.position.x - b.pos.x) * -Math.sin(b.yaw) + (m.position.z - b.pos.z) * -Math.cos(b.yaw) };
          // the shield hold would put the left hand on the handle in front of him; stowed it stays the soldier's own pose
          const hl = b.model.J[J_HAL]; out.poseOff = (hl.x - b.pos.x) * -Math.sin(b.yaw) + (hl.z - b.pos.z) * -Math.cos(b.yaw);
        }
      }
      if (b.efcExec && b.efcExec.phase === 'final') break;
    }
    out.bash = EFC_SHW.log.filter((r) => r.ev === 'bash' || r.ev === 'hit' || r.ev === 'miss').length;
    // he is hurt: the job ends, the shield comes back up
    applyDamage(b, 5, me, 'test', false, new V3(0, 0, -1));
    for (let i = 0; i < 5; i++) { matchTick(1 / 30, false); step(); }
    out.after = { exec: !!b.efcExec, ph: b.efcShw.ph, up: efcShwUp(b), gun: b.weapon.key };
    return out;
  }, calm);
  console.log(JSON.stringify(run));
  assert.ok(run.walkFrames > 10, 'he walks up');
  assert.equal(run.walkStow, run.walkFrames, 'the shield stays stowed for the whole walk');
  assert.equal(run.rayHit, false, 'a stowed shield stops no bullet');
  assert.ok(run.held.vis && run.held.behind < -0.1, 'the shield hangs on his back ' + JSON.stringify(run.held));
  assert.ok(run.poseOff < 0.3, 'no one-handed shield hold during the walk ' + run.poseOff);
  assert.equal(run.bash, 0, 'no charge, wind-up or bash during the execution');
  assert.deepEqual(run.after, { exec: false, ph: 'idle', up: true, gun: 'revolver' }, 'job over: shield back up, revolver back');
  assert.deepEqual(errors, []);
  console.log('shield exec ok');
} finally { await browser.close(); }
