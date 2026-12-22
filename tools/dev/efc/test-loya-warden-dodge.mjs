// S23: an elite Warden under fire dashes sideways across the line of fire, keeps facing the foe, holds fire in the dash, ends low.
// A plain Warden at Casual does not dodge; at Skynet every Warden does. The Shield Warden never dodges.
import { openGame } from './harness.mjs';

const fails = [];
const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
const r = await page.evaluate(async () => {
  LOCK.fallback = true; startMatch({});
  for (let i = 0; i < 40; i++) matchTick(1 / 30, false);
  const out = {}, me = PL.ent;
  EFC.cfg.wDodgeChance = 1; EFC.cfg.wProne = false; EFC.cfg.wDodgeCool = 0.5;
  const b = efcWardenBots().find((x) => x.alive && x.squad === 'w' && !x.efcShwMade && !x.efcMarksman);
  for (const o of efcWardenBots()) if (o !== b) { o.alive = false; o.respawnT = Infinity; }
  const x0 = efcCall('map:data').extracts[0]; me.pos.set(x0.x, gy0(x0.x, x0.z), x0.z);
  let fx = 0, fz = 1;
  for (let a = 0; a < TAU; a += 0.2) { const dx = Math.sin(a), dz = Math.cos(a), x = x0.x + dx * 18, z = x0.z + dz * 18, y = gy0(x, z);
    if (Math.abs(y - me.pos.y) < 1 && lineClear(new V3(x0.x, me.pos.y + 1, x0.z), new V3(x, y + 1, z)) && botRoom({ pos: new V3(x, y, z) }, dz, -dx, 3.2) > 2.5 && botRoom({ pos: new V3(x, y, z) }, -dz, dx, 3.2) > 2.5) { fx = dx; fz = dz; break; } }
  const place = () => { b.pos.set(x0.x + fx * 18, gy0(x0.x + fx * 18, x0.z + fz * 18), x0.z + fz * 18); b.vel.set(0, 0, 0); b.target = me; b.visible = true; b.health = 100; b.efcDodge = null; b.efcDodgeAt = -99; b.efcStg = null; b.crouch = false; b.wantCrouch = false; b.suppr = 0; b.efcDgS = 0; };
  me.health = 1e6; EFC_DEV.health = true; me.efcGrace = { on: false }; EFC.cfg.graceTime = 0;
  const warm = () => { b.lookYaw = b.yaw = b.efcFace = Math.atan2(-(me.pos.x - b.pos.x), -(me.pos.z - b.pos.z)); b.lastKnown.copy(me.pos); b.lastSeenT = MATCH.time; for (let i = 0; i < 60 || (i < 300 && (!b.visible || b.efcSpotHold || b.tactic !== 'fight')); i++) { b.target = me; me.health = 1e6; EFC_RAID.hold = 0; matchTick(1 / 30, false); } };
  // a burst that passes 0.5 m beside his chest
  const shoot = () => { const c = entChest(b, new V3()), o = new V3(me.pos.x, me.pos.y + 1.5, me.pos.z), t = new V3(c.x - fz * 0.5, c.y, c.z + fx * 0.5), d = t.clone().sub(o), L = d.length(); d.normalize(); suppressAlongRay(me, o, d, L + 20, null); };
  const run = (n) => {
    const p0 = b.pos.clone(), d0 = Math.hypot(b.pos.x - me.pos.x, b.pos.z - me.pos.z), shot0 = b.lastShotT; let shotInDash = false, crouched = false, faceErr = 0, side = 0;
    const pre = { s: +(b.suppr || 0).toFixed(2), g: b.onGround, ok: efcWardenDodgeOk(b), t: b.tactic, v: b.visible }; shoot(); pre.s1 = +(b.suppr || 0).toFixed(2);
    for (let i = 0; i < n; i++) {
      b.target = me; me.health = 1e6; EFC_RAID.hold = 0; matchTick(1 / 30, false);
      const G = b.efcDodge;
      if (G && MATCH.time < G.dash && b.lastShotT !== shot0) shotInDash = true;
      if (G && MATCH.time >= G.dash && b.crouch) crouched = true;
      if (G) faceErr = Math.max(faceErr, Math.abs(angDiff(b.yaw, Math.atan2(-(me.pos.x - b.pos.x), -(me.pos.z - b.pos.z)))));
    }
    side = Math.abs((b.pos.x - p0.x) * fz - (b.pos.z - p0.z) * fx);
    return { pre, side: +side.toFixed(2), back: +(Math.hypot(b.pos.x - me.pos.x, b.pos.z - me.pos.z) - d0).toFixed(2), shotInDash, crouched, face: +faceErr.toFixed(2) };
  };
  // (EFC_RAID.hold = 0 above: he stands on an extract, and once extracted he is gone and the Warden goes back to roaming)
  EFC_WDODGE.log = [];
  // 1) elite at Casual
  Settings.difficulty = 1; Settings.efcAiPreset = '1'; efcAiResolve();
  b.efcElite = true; place(); warm(); place(); b.efcDgS = b.suppr || 0;
  out.elite = run(30); out.eliteLog = EFC_WDODGE.log.slice();
  // 2) plain Warden at Casual: no dodge
  EFC_WDODGE.log = []; b.efcElite = false; place(); warm(); place(); b.efcDgS = b.suppr || 0;
  out.plain = run(30); out.plainLog = EFC_WDODGE.log.length;
  // 3) plain Warden at Skynet: dodges
  Settings.difficulty = 3; Settings.efcAiPreset = '3'; efcAiResolve();
  EFC_WDODGE.log = []; place(); warm(); place(); b.efcDgS = b.suppr || 0;
  out.sky = run(30); out.skyLog = EFC_WDODGE.log.length;
  // 4) the Shield Warden never dodges
  EFC_WDODGE.log = []; const s = efcCall('shield:make', b); s.efcElite = true; s.efcDgS = 0; s.suppr = 1; s.target = me;
  out.shieldOk = efcWardenDodgeOk(s); out.k = [0, 1, 2, 3].map((i) => +((DIFF[1].react[0] + DIFF[1].react[1]) / (DIFF[i].react[0] + DIFF[i].react[1])).toFixed(2));
  Settings.difficulty = 1; Settings.efcAiPreset = '1'; efcAiResolve(); EFC_DEV.health = false;
  return out;
});
console.log(JSON.stringify(r));
const ok = (o, face) => o.side > 1.5 && o.back > -0.5 && !o.shotInDash && o.crouched && (!face || o.face < 0.6);
if (!r.eliteLog.length || !ok(r.elite, true)) fails.push('elite did not dodge well: ' + JSON.stringify(r.elite));
if (r.plainLog) fails.push('a plain Warden at Casual dodged');
if (!r.skyLog || !ok(r.sky)) fails.push('a Warden at Skynet did not dodge well: ' + JSON.stringify(r.sky));
if (r.shieldOk) fails.push('the Shield Warden may dodge');
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 5));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-warden-dodge ok');
