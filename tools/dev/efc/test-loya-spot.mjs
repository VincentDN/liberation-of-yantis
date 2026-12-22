// S40 spot, then aggro: an unaware Warden who sees the player 20 m away holds fire for the spot delay (radio line on the enemy net, "!"
// over his head), then fights; the delay follows the AI preset (Easy longer than Skynet); a hit ends the hold; point-blank has none.
// Run: node tools/dev/efc/test-loya-spot.mjs
import { openGame } from './harness.mjs';

const fails = [];
const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
const r = await page.evaluate(() => {
  LOCK.fallback = true; startMatch({});
  for (let i = 0; i < 40; i++) matchTick(1 / 30, false);
  const me = PL.ent, out = { runs: {} }, radio = [];
  efcOn('radio:intercept', (d) => radio.push(d.text));
  me.health = 1e6; me.efcGrace = { on: false, shot: -1e9 }; // past the quiet phase (he has fired): normal eyes EFC.cfg.graceTime = 0; EFC.cfg.wProne = false;
  const b = efcWardenBots().find((x) => x.alive && x.squad === 'w' && !x.efcShwMade && !x.efcMarksman);
  for (const o of efcWardenBots()) if (o !== b) { o.alive = false; o.off = true; o.respawnT = Infinity; }
  EFC_BRK.off = true; // alone and hit he may fall back instead of firing (40h, tested in its own file)
  // an open 20 m lane on flat ground (no extract nearby)
  const x0 = efcCall('map:data').extracts[0];
  let lane = null;
  for (let i = 0; i < NAV.count && !lane; i += 13) {
    if (NAV.comp[i] !== NAV.mainComp || NAV.ny[i] - gy0(NAV.nx[i], NAV.nz[i]) > 0.3 || hyp(NAV.nx[i] - x0.x, NAV.nz[i] - x0.z) < 30) continue;
    for (let a = 0; a < TAU && !lane; a += 0.5) {
      const x = NAV.nx[i] + Math.sin(a) * 20, z = NAV.nz[i] + Math.cos(a) * 20, y = gy0(x, z);
      if (Math.abs(y - NAV.ny[i]) < 0.3 && navNode(x, y, z) >= 0 && lineClear(new V3(NAV.nx[i], NAV.ny[i] + 1.5, NAV.nz[i]), new V3(x, y + 1.2, z)) && lineClear(new V3(NAV.nx[i], NAV.ny[i] + 0.8, NAV.nz[i]), new V3(x, y + 0.8, z))) lane = { mx: NAV.nx[i], my: NAV.ny[i], mz: NAV.nz[i], x, y, z };
    }
  }
  out.lane = !!lane; if (!lane) return out;
  const run = (preset, hit, near) => {
    Settings.efcAiPreset = String(preset); efcAiPresetPick();
    const px = near ? lane.x + (lane.mx - lane.x) * 0.25 : lane.mx, pz = near ? lane.z + (lane.mz - lane.z) * 0.25 : lane.mz;
    initTactics(b); b.alive = true; b.off = false; b.health = 100; b.pos.set(lane.x, lane.y, lane.z); b.vel.set(0, 0, 0);
    b.target = null; b.visible = false; b.lastSeenT = -99; b.warnT = 0; b.aw.clear(); b.efcSpotHold = null; b.reactT = 0; b.tactic = 'roam'; b.lastHitT = -9; armsW(b).mag = b.weapon.mag; b.arms.reload = null;
    b.yaw = b.lookYaw = b.efcFace = Math.atan2(-(px - b.pos.x), -(pz - b.pos.z));
    EFC_SPOT.log = []; EFC_SPOT.lastMsg = -99; radio.length = 0;
    let seenAt = null, shotAt = null, mark = false, shots0 = b.arms.shots;
    for (let i = 0; i < 30 * 15 && shotAt === null; i++) {
      me.pos.set(px, lane.my, pz); me.vel.set(0, 0, 0); me.health = 1e6; me.lastShotT = -50;
      b.pos.set(lane.x, b.pos.y, lane.z); // he may step, not wander off
      if (b.tactic === 'cover') { b.tactic = 'fight'; b.cover = null; } // held in the lane he never reaches a cover, and would run for it without firing
      if (seenAt === null) { b.yaw = b.lookYaw = b.efcFace = Math.atan2(-(px - b.pos.x), -(pz - b.pos.z)); b.yawV = 0; b.pitch = 0; b.holdT = 9; } // he looks our way until he has seen us
      matchTick(1 / 30, false);
      if (seenAt === null && b.target === me && b.visible) { seenAt = MATCH.time; if (hit) applyDamage(b, 5, me, 'test', false, new V3(0, 0, 1)); }
      if (b.efcSpotMark && b.efcSpotMark.visible) mark = true;
      if (b.arms.shots !== shots0) shotAt = MATCH.time;
    }
    const dbg = { aw: +(b.aw.get(me) || 0).toFixed(2), vis: b.visible, tac: b.tactic, dist: +b.pos.distanceTo(me.pos).toFixed(1) };
    return { dbg, gap: seenAt !== null && shotAt !== null ? +(shotAt - seenAt).toFixed(2) : null, mark, radio: radio.slice(), log: EFC_SPOT.log.slice() };
  };
  out.runs.easy = run(0); out.runs.skynet = run(3); out.runs.casual = run(1); out.runs.hit = run(1, true); out.runs.near = run(1, false, true);
  Settings.efcAiPreset = '1'; efcAiPresetPick();
  return out;
});
console.log(JSON.stringify(r));
if (!r.lane) fails.push('no open lane found');
else {
  const R = r.runs;
  for (const k of ['easy', 'skynet', 'casual', 'hit', 'near']) if (R[k].gap === null) fails.push(k + ': never saw and fired');
  if (!(R.casual.gap >= 1.5)) fails.push('casual: fired ' + R.casual.gap + ' s after spotting (hold 1.6 s + reaction)');
  if (!(R.easy.gap > R.skynet.gap + 0.6)) fails.push('easy should hold clearly longer than skynet: ' + R.easy.gap + ' vs ' + R.skynet.gap);
  if (!R.casual.mark || !R.casual.radio.length) fails.push('casual: no "!" or no radio line ' + JSON.stringify(R.casual));
  if (!R.hit.log.some((l) => l.k === 'break')) fails.push('a hit should end the hold ' + JSON.stringify(R.hit.log));
  if (R.near.log.some((l) => l.k === 'spot')) fails.push('point-blank (5 m) should have no hold');
}
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 5));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-spot ok');
