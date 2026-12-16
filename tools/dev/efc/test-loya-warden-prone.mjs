// S1: a shot Warden may drop prone and fire back from the ground; his chest and head are low, he does not walk, he gets up later.
// S45: picked as executioner while prone, he stands up before he walks over.
import { openGame } from './harness.mjs';

const fails = [];
const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
const r = await page.evaluate(async () => {
  LOCK.fallback = true; startMatch({});
  for (let i = 0; i < 40; i++) matchTick(1 / 30, false);
  const out = {}, me = PL.ent;
  EFC.cfg.wProneChance = 1; EFC.cfg.wProneDur = [5, 5]; EFC.cfg.wDodge = false; // S23 dodges stay out of this test
  const b = efcWardenBots().find((x) => x.alive && x.squad === 'w' && !x.efcShwMade && !x.efcMarksman);
  for (const o of efcWardenBots()) if (o !== b) { o.alive = false; o.respawnT = Infinity; }
  // the Warden 20 m in front of the player, facing him, in a fight
  // an open spot: from the first extract, the direction with a clear 20 m line of sight at prone height
  const x0 = efcCall('map:data').extracts[0]; me.pos.set(x0.x, gy0(x0.x, x0.z), x0.z);
  let fx = 0, fz = 1;
  for (let a = 0; a < TAU; a += 0.2) { const dx = Math.sin(a), dz = Math.cos(a), x = x0.x + dx * 20, z = x0.z + dz * 20, y = gy0(x, z);
    if (Math.abs(y - me.pos.y) < 1 && lineClear(new V3(x0.x, me.pos.y + 0.4, x0.z), new V3(x, y + 0.4, z))) { fx = dx; fz = dz; break; } }
  b.pos.set(x0.x + fx * 20, gy0(x0.x + fx * 20, x0.z + fz * 20), x0.z + fz * 20); b.target = me; b.visible = true; b.health = 100;
  me.health = 1e6; EFC_DEV.health = true; me.efcGrace = { on: false }; EFC.cfg.graceTime = 0; // the player outlives the test; no insertion grace
  b.lookYaw = b.yaw = b.efcFace = Math.atan2(-(me.pos.x - b.pos.x), -(me.pos.z - b.pos.z)); b.lastKnown.copy(me.pos); b.lastSeenT = MATCH.time; // facing the player, aware of him
  for (let i = 0; i < 60 || (i < 240 && (!b.visible || b.efcSpotHold)); i++) { b.target = me; matchTick(1 / 30, false); } // he sees the player first (S40: and his spot hold is over)
  b.efcProneUp = -99; out.saw = b.visible; b.health = 100; b.efcStg = null;
  b.pos.set(x0.x + fx * 20, gy0(x0.x + fx * 20, x0.z + fz * 20), x0.z + fz * 20); b.vel.set(0, 0, 0); // back on the clear spot for the hit
  const chest0 = entChest(b, new V3()).y - b.pos.y;
  efcStaggerHit(b, 20, new V3(-fx, 0, -fz));
  out.prone = !!b.efcProne;
  const p0 = b.pos.clone(); let shots = 0, shot0 = b.lastShotT, chestMin = 9, headMax = 0;
  for (let i = 0; i < 120; i++) {
    b.target = me; me.health = 1e6; // the player stays up (a downed player ends the fight)
    matchTick(1 / 30, false);
    if (b.efcProne) { const c = entChest(b, new V3()).y - b.pos.y, h = entHead(b, new V3()).y - b.pos.y; chestMin = Math.min(chestMin, c); if (i > 30) headMax = Math.max(headMax, h); }
    if (b.efcProne && b.lastShotT !== shot0) { shots++; shot0 = b.lastShotT; }
  }
  out.chest0 = +chest0.toFixed(2); out.chest = +chestMin.toFixed(2); out.head = +headMax.toFixed(2);
  out.moved = +Math.hypot(b.pos.x - p0.x, b.pos.z - p0.z).toFixed(2); out.fireFrames = shots; out.stillProne = !!b.efcProne;
  for (let i = 0; i < 120; i++) { b.target = me; matchTick(1 / 30, false); }
  out.upAfter = !b.efcProne;
  // S45: a prone Warden picked as executioner gets up before he walks to the downed player (no sliding over flat)
  b.efcProneUp = -99; b.efcProne = { t0: MATCH.time - 2, until: MATCH.time + 30, lost: 0 };
  for (let i = 0; i < 10; i++) { b.target = me; matchTick(1 / 30, false); }
  EFC_DEV.health = false; const ex0 = b.pos.clone(); out.exec0 = { meAlive: me.alive, out: me.out, st: MATCH.state }; me.alive = true; me.out = false; me.off = false; me.health = 100; me.pos.set(b.pos.x - fx * 9, gy0(b.pos.x - fx * 9, b.pos.z - fz * 9), b.pos.z - fz * 9); efcDownedStart(me, b);
  EFC_EXEC.log = []; const job = efcExecStart(b, me); out.exec = { prone1: null, prAtMove: null, moved: 0 };
  for (let i = 0; i < 90 && EFC_EXEC.jobs.get(me) === job; i++) {
    matchTick(1 / 30, false);
    if (i === 0) out.exec.prone1 = !!b.efcProne;
    const m = Math.hypot(b.pos.x - ex0.x, b.pos.z - ex0.z); out.exec.moved = +m.toFixed(2);
    if (m > 0.25 && out.exec.prAtMove === null) out.exec.prAtMove = +(b.model.efcPr || 0).toFixed(2);
  }
  out.exec.log = EFC_EXEC.log.map((q) => q.k + (q.why ? ':' + q.why : '')); if (EFC_EXEC.jobs.get(me) === job) efcExecEnd(job, 'test');
  me.efcDowned = false;
  // the Shield Warden never drops prone
  const s = efcCall('shield:make', b); efcWardenProneEnd(b, MATCH.time, 'test'); b.efcProneUp = -99;
  efcStaggerHit(s, 20, new V3(fx, 0, fz)); out.shieldProne = !!s.efcProne;
  return out;
});
console.log(JSON.stringify(r));
if (!r.prone) fails.push('the hit did not drop him prone');
if (!(r.chest < 0.5 && r.chest0 > 0.8)) fails.push('chest not low: ' + r.chest); // 0.8: he may be crouched before the hit (was 0.9, flaky)
if (!(r.head > 0.25 && r.head < 0.8)) fails.push('head not up on the elbows: ' + r.head);
if (r.moved > 0.6) fails.push('walked while prone: ' + r.moved);
if (!(r.fireFrames > 0)) fails.push('did not fire from the ground');
if (!r.stillProne || !r.upAfter) fails.push('prone time wrong: ' + JSON.stringify([r.stillProne, r.upAfter]));
if (r.exec.prone1 !== false || r.exec.prAtMove === null || r.exec.prAtMove > 0.2) fails.push('S45: executioner slid prone or never walked: ' + JSON.stringify(r.exec));
if (r.shieldProne) fails.push('the Shield Warden went prone');
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 5));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-warden-prone ok');
