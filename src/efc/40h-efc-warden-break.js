/* W6 (LoYa, 22 Dec 2026): Warden squads break, and Wardens get pinned. Ported from Partisan (convoy/ai-squad.js squadThink, convoy/ai.js
   'pinned' and 'retreat', convoy/sim-combat.js suppression). Host (or solo), raids only.
   Pinned: every bullet that passes close, hit and blast fills b.efcSupp (Partisan's amounts per weapon, EFC_BRK.supp), which drains by
   EFC_BRK.calm a second. Above EFC_BRK.pinAt he is pinned: head down, no step and no shot, until it is under EFC_BRK.pinEnd. In cover he
   stays behind it, in the open he drops flat (40e) or crouches. A man running to cover keeps running.
   Breaking: the squad is everybody in the same fight, living and dead (EFC_BRK.men: a man joins when he sees the enemy, is hit, is told by
   his post's radio or dies; the list empties EFC_BRK.over s after the last contact). When the share still standing is at or under a man's
   nerve (0.4 in Partisan), he falls back to the nearest other guard post away from the enemy, stopping now and then to fire. From that
   moment he belongs to that post, so the post he left counts as lost (96, 40b). There he rallies and fights to the end: one break a life.
   AI presets: nerve by efcAiBase() (EFC_BRK.nerve, elite posts one step harder), Skynet never breaks; the fill of efcSupp is divided by
   the square root of efcWardenAiK. Never: a Shield Warden with his shield, the rooftop Marksman, anyone while no enemy is on his feet.
   For other files: b.efcNerve (a number) replaces a man's nerve, 0 = he never breaks. b.efcFall is set while he runs ('break:out' asks).
   A mission may provide 'break:place' (b, foe) -> { x, z } (y, r, post) to choose where a broken squad runs; without a post he keeps his own.
   A mission whose men come in waves provides 'break:wave' (b) -> its number: each wave counts its own dead (98d).
   Events: 'warden:broke' { men, from, to, x, z }, 'warden:rallied' b. Seams: updateBot -> 'break:update', efcStaggerDrive (79). */
const EFC_BRK = {
  nerve: [0.5, 0.4, 0.34, 0], // Easy, Casual (Partisan's own figure), Gamer Dad, Skynet
  reach: 60, over: 20,       // m from the enemy that still counts as the same fight, s without contact that end it
  pinAt: 0.65, pinEnd: 0.3, calm: 0.18, hit: 0.4, blast: 0.6, blastR: 2.5,
  supp: { pistol: 0.15, smg: 0.15, ar: 0.22, shotgun: 0.3, sniper: 0.3, lmg: 0.34 },
  speed: 4.6, run: [3, 4.5], turn: 2.2, close: 6, away: 30, max: 45, // m/s; s of running between two stops, s of a stop; m: too close to run
  men: [], x: 0, z: 0, contact: -99, next: 0, off: false, log: null,
};
function efcBrkOn() { return !EFC_BRK.off && efcRaidLive() && efcIsHost() && !efcCall('intro:active'); }
function efcBrkMan(b) { return !!b && !b.isPlayer && !b.isRemote && b.squad === 'w' && !b.efcAlly && !b.efcMarksman; }
function efcBrkShield(b) { return !!(b.efcShw && b.efcShw.hp > 0); }
function efcBrkFoeUp(e) { return e.alive && !e.off && !e.out && !e.efcDowned && (efcIsHumanEnt(e) || !!e.efcAlly); }
function efcBrkLog(k, o) { if (EFC_BRK.log) EFC_BRK.log.push(Object.assign({ k, t: +MATCH.time.toFixed(2) }, o)); }

/* ---------- Suppression ---------- */
function efcBrkPress(b, n) { b.efcSupp = Math.min(1, (b.efcSupp || 0) + n / Math.sqrt(efcWardenAiK(b))); }
function efcBrkWeight(def) { const S = EFC_BRK.supp; return !def ? S.ar : /^(rpk|pkm)/.test(def.key) ? S.lmg : S[def.cat] || S.ar; }
const efcBrkRay0 = suppressAlongRay;
// the engine finds who a bullet passes close to; this adds the weapon's own weight
suppressAlongRay = function (shooter, origin, dir, endT, hitEnt) {
  if (!efcBrkOn()) return efcBrkRay0(shooter, origin, dir, endT, hitEnt);
  for (const b of entities) b.efcSuppr0 = b.suppr || 0;
  efcBrkRay0(shooter, origin, dir, endT, hitEnt);
  const def = shooter && shooter.weapon, n = efcBrkWeight(def);
  for (const b of entities) if (b.suppr > b.efcSuppr0 && efcBrkMan(b)) efcBrkPress(b, def && def.pellets ? n / 4 : n); // (each pellet is a ray)
};
const efcBrkBoom0 = explode;
explode = function (p, owner, weaponName, radius, ...rest) {
  if (efcBrkOn() && owner) for (const b of entities) if (b.alive && efcBrkMan(b) && !allied(b, owner) && b.pos.distanceTo(p) < radius * EFC_BRK.blastR) efcBrkPress(b, EFC_BRK.blast);
  return efcBrkBoom0(p, owner, weaponName, radius, ...rest);
};
function efcBrkPinTick(b, dt, now) {
  if (b.efcSuppHit !== undefined && b.lastHitT !== b.efcSuppHit && b.lastHitT > 0) efcBrkPress(b, EFC_BRK.hit);
  b.efcSuppHit = b.lastHitT;
  b.efcSupp = Math.max(0, (b.efcSupp || 0) - EFC_BRK.calm * dt, (b.suppr || 0) / 1.5); // (an ally's covering fire holds b.suppr up: 98e; 1.5 is the engine's full)
  const running = b.tactic === 'cover' && !b.atCover;
  if (!b.efcPinned) {
    if (b.efcSupp <= EFC_BRK.pinAt || running || b.efcFall || b.efcDodge || b.efcTip || efcBrkShield(b)) return;
    b.efcPinned = true; efcBark(b, 'help'); efcBrkLog('pin', { n: b.name });
    if (!b.atCover && efcWardenProneOk(b) && b.onGround) b.efcProne = { t0: now, until: now + 8, lost: 0, efcPin: true };
  } else if (b.efcSupp < EFC_BRK.pinEnd || b.efcFall || running) {
    b.efcPinned = false; efcBrkLog('unpin', { n: b.name });
    if (b.efcProne && b.efcProne.efcPin) b.efcProne.until = Math.min(b.efcProne.until, now + rand(0.3, 1.2));
    return;
  }
  b.peeking = false; b.peekT = Math.max(b.peekT || 0, 0.25); // behind his cover, the engine keeps him down
  if (b.efcProne) b.efcProne.lost = 0;
}
const efcBrkDrive0 = efcStaggerDrive;
efcStaggerDrive = function (b, I, now) {
  efcBrkDrive0(b, I, now);
  if (!b.efcPinned || b.efcDodge) return;
  I.fire = false; I.firePressed = false; I.ads = false; I.sprint = false; I.jump = false;
  if (b.tactic === 'cover' && b.atCover) { if (b.cover && b.cover.low) I.crouch = true; return; } // the step back behind the wall stays
  I.mx = 0; I.mz = 0; I.crouch = true;
};
const efcBrkProneOk0 = efcWardenProneOk;
efcWardenProneOk = function (b) { return !(b && b.efcFall) && efcBrkProneOk0(b); }; // he does not lie down while he runs

/* ---------- The fight and who is in it ---------- */
function efcBrkJoin(b) { const M = EFC_BRK.men; if (!M.some((m) => m.b === b && m.life === b.spawnAt)) M.push({ b, life: b.spawnAt, wave: efcCall('break:wave', b) ?? 0 }); }
function efcBrkNear(b) { return hyp(b.pos.x - EFC_BRK.x, b.pos.z - EFC_BRK.z) <= EFC_BRK.reach; }
function efcBrkContact(foe, now) { EFC_BRK.contact = now; EFC_BRK.x = foe.pos.x; EFC_BRK.z = foe.pos.z; }
efcOn('died', (v, a) => {
  if (!efcBrkOn() || !efcBrkMan(v)) return;
  v.efcPinned = false; v.efcFall = null;
  if (!a || a === v || allied(a, v) || efcCall('takedown:silent', v)) return; // a silent kill: nobody knows
  efcBrkContact(a, MATCH.time);
  if (efcBrkNear(v)) efcBrkJoin(v);
});
function efcBrkNerve(b) {
  if (Number.isFinite(b.efcNerve)) return b.efcNerve;
  if (efcBrkShield(b)) return 0;
  return EFC_BRK.nerve[clamp(efcAiBase() + (b.efcElite ? 1 : 0), 0, EFC_BRK.nerve.length - 1)];
}
function efcBrkTick() {
  const B = EFC_BRK, now = MATCH.time; if (now < B.next || !efcBrkOn()) return;
  B.next = now + 0.25;
  const posts = efcCall('warden:posts') || [], alive = entities.filter((b) => b.alive && !b.off && efcBrkMan(b));
  for (const b of alive) if (b.visible && b.target && efcBrkFoeUp(b.target)) efcBrkContact(b.target, now);
  if (now - B.contact > B.over) { B.men.length = 0; return; }
  for (const b of alive) {
    const p = posts[b.efcPost], told = p && now - p.alertT < 8 && now - b.lastSeenT < 8;
    if ((b.visible || now - b.lastHitT < 8 || told) && efcBrkNear(b)) efcBrkJoin(b);
  }
  if (B.men.length < 2 || !B.men.some((m) => efcBrkStands(m) && m.b.efcRallied !== m.life)) return;
  const foe = entities.filter(efcBrkFoeUp).sort((a, b) => hyp(a.pos.x - B.x, a.pos.z - B.z) - hyp(b.pos.x - B.x, b.pos.z - B.z))[0]; if (!foe) return;
  for (const wave of new Set(B.men.map((m) => m.wave))) {
    const M = B.men.filter((m) => m.wave === wave), up = M.filter(efcBrkStands), stand = up.length, n = M.length; if (n < 2) continue;
    const run = up.filter((m) => m.b.efcRallied !== m.life).map((m) => m.b).filter((b) => stand / n <= efcBrkNerve(b) && !b.efcExec && !b.efcTip);
    if (run.length) efcBrkGo(run, foe, now, { stand, n });
  }
}
function efcBrkStands(m) { return m.b.alive && m.b.spawnAt === m.life && !m.b.efcFall; }

/* ---------- Falling back ---------- */
/* The nearest other post that is clear of the enemy and not past them; without one, reachable ground well away and out of sight */
function efcBrkPlace(b, foe) {
  const own = efcCall('break:place', b, foe); if (own) return Object.assign({ post: null, r: 3 }, own); // a mission's own way out
  const fx = foe.pos.x - b.pos.x, fz = foe.pos.z - b.pos.z, fd = hyp(fx, fz) || 1, eye = entEye(foe, new V3()), at = new V3();
  const past = (x, z) => { const dx = x - b.pos.x, dz = z - b.pos.z; return (dx * fx + dz * fz) / ((hyp(dx, dz) || 1) * fd) > 0.5; };
  const ok = (x, z) => hyp(x - foe.pos.x, z - foe.pos.z) >= EFC_BRK.away && !past(x, z);
  const posts = (efcCall('warden:posts') || []).filter((p) => p.i !== b.efcPost && ok(p.x, p.z) && efcPostNodes(p).length)
    .sort((p, q) => hyp(p.x - b.pos.x, p.z - b.pos.z) - hyp(q.x - b.pos.x, q.z - b.pos.z));
  for (const p of posts.slice(0, 3)) { const s = efcWardenSpot(p, b, 0.8); if (s && findPath(b.pos, s, botNearNode(b))) return { post: p, x: p.x, z: p.z, r: p.r }; }
  let best = null, bs = -1e9;
  for (let k = 0; k < 60; k++) {
    const id = Math.floor(Math.random() * NAV.count), x = NAV.nx[id], y = NAV.ny[id], z = NAV.nz[id], d = hyp(x - b.pos.x, z - b.pos.z);
    if (NAV.comp[id] !== NAV.mainComp || !ok(x, z) || d < 15 || Math.abs(y - gy0(x, z)) > 0.6) continue;
    const s = (lineClear(eye, at.set(x, y + 1.4, z)) ? 0 : 40) - Math.abs(d - 45);
    if (s > bs) { bs = s; best = { post: null, x, y, z, r: 3 }; }
  }
  return best && findPath(b.pos, new V3(best.x, best.y, best.z), botNearNode(b)) ? best : null;
}
function efcBrkGo(men, foe, now, why) {
  const lead = men[0], to = efcBrkPlace(lead, foe);
  if (!to) { for (const b of men) b.efcRallied = b.spawnAt; efcBrkLog('nowhere', { n: men.length }); return; } // no way out: they fight
  const from = [...new Set(men.map((b) => b.efcPost))], posts = efcCall('warden:posts') || [];
  efcBark(lead, 'fall_back', { actionWarning: true }); // "Falling back!"
  for (const b of men) {
    const home = posts[b.efcPost];
    if (to.post && home !== to.post) {
      if (home) home.members = home.members.filter((o) => o !== b);
      to.post.members.push(b); b.efcPost = to.post.i;
    }
    releaseCover(b); b.efcPinned = false; if (b.efcProne) efcWardenProneEnd(b, now, 'fall');
    b.efcPatrol = null; b.path = null; b.goal = null; b.holdT = 0; b.peeking = false; b.wantCrouch = false; b.tactic = 'roam';
    b.efcFall = { t0: now + rand(0, 0.6), life: b.spawnAt, to, foe, spot: null, stopAt: now + rand(EFC_BRK.run[0], EFC_BRK.run[1]), stopEnd: 0, near: now, best: Infinity, repath: 0 };
  }
  efcBrkLog('break', { ...why, who: men.map((b) => b.name), from, to: to.post ? to.post.i : -1 });
  efcEmit('warden:broke', { men: men.slice(), from, to: to.post ? to.post.i : -1, x: to.x, z: to.z });
}
/* There, or the enemy is down: he turns round and fights to the end of this life. The place he reached holds its breath with him */
function efcBrkRally(b, now, why) {
  const F = b.efcFall; b.efcFall = null; b.efcRallied = b.spawnAt; b.efcRallyT = now;
  b.path = null; b.goal = null; b.holdT = 0; b.tactic = 'roam'; b.decideT = 0.4; b.warnT = now + 60;
  if (why === 'there') {
    b.target = null; b.visible = false; b.chaseE = null; b.contactT = -99; b.lastSeenT = -99; // he waits for them here
    botLookAt(b, F.foe.pos, now, 6);
    if (!F.to.post) { b.holdT = rand(20, 30); b.holdCrouch = Math.random() < 0.5; b.holdLookP = { x: F.foe.pos.x, z: F.foe.pos.z }; } // no other post: he gathers himself here, then goes back to his own
    if (F.to.post) for (const o of F.to.post.members) if (o !== b && o.alive && !o.visible) { o.warnT = Math.max(o.warnT || 0, now + 30); botLookAt(o, F.foe.pos, now, 3); }
  }
  efcBrkLog('rally', { n: b.name, why }); efcEmit('warden:rallied', b);
}
/* updateBot seam, before the tactics. Returns true while he runs: his own update then replaces them */
efcProvide('break:update', (b, dt, now) => {
  if (!efcBrkMan(b) || !efcBrkOn()) { b.efcPinned = false; b.efcFall = null; return false; }
  if (b.efcRallied === b.spawnAt && now - b.efcRallyT < 90) b.efcPatrol = null; // not sent back to the post he left (40b)
  if (b.efcFall && b.efcFall.life !== b.spawnAt) b.efcFall = null;
  efcBrkPinTick(b, dt, now);
  const F = b.efcFall, C = EFC_BRK; if (!F) return false;
  if (now < F.t0 || b.efcTip || b.efcStg || now < (b.blindT || 0) || NADES.some((n) => n.fuse < 2.6 && n.p.distanceTo(b.pos) < 6.5 && !allied(n.owner, b))) return false; // the engine's own reactions first
  if (!entities.some(efcBrkFoeUp)) { efcBrkRally(b, now, 'won'); return false; }
  const left = hyp(F.to.x - b.pos.x, F.to.z - b.pos.z);
  if (left < Math.max(2, F.to.r * 0.7)) { efcBrkRally(b, now, 'there'); return false; }
  if (left < F.best - 1) { F.best = left; F.near = now; }
  if (now - F.t0 > C.max || now - F.near > 12) { efcBrkRally(b, now, 'stuck'); return false; }
  const seen = b.visible && b.target && b.target.alive;
  if (seen && b.pos.distanceTo(b.target.pos) < C.close) return false; // too close to turn his back
  if (now < F.stopEnd) return false; // a stop: he fights as usual
  if (now >= F.stopAt) {
    F.stopAt = now + C.turn + rand(C.run[0], C.run[1]); F.near += C.turn;
    if (now - EFC_BRK.contact < 4 && lineClear(entEye(b, new V3()), entChest(F.foe, new V3()))) {
      F.stopEnd = now + C.turn; b.path = null; F.repath = 0; b.lastKnown.copy(F.foe.pos); b.lastSeenT = now - 0.5; b.tactic = 'fight'; b.move = 'crouch'; b.moveT = C.turn;
      botLookAt(b, F.foe.pos, now, C.turn); return false;
    }
  }
  return efcBrkRun(b, F, dt, now);
});
function efcBrkRun(b, F, dt, now) {
  const I = b.input, C = EFC_BRK;
  b.senseT -= dt; if (b.senseT <= 0) { b.senseT = rand(0.12, 0.22); botSense(b, now); }
  b.suppr = Math.max(0, b.suppr - dt * 0.45); b.fear = Math.max(0, b.fear - dt * 0.3);
  releaseCover(b); b.tactic = 'roam'; b.wantCrouch = false; b.peeking = false; b.efcState = 'combat'; b.efcPose = EFC_POSE.combat; b.efcHead = 0; b.efcSawT = now;
  efcWcLeanTick(b, dt);
  if (!F.spot) { const s = F.to.post ? efcWardenSpot(F.to.post, b, 0.6) : null; F.spot = s || new V3(F.to.x, F.to.y ?? gy0(F.to.x, F.to.z), F.to.z); }
  if (!b.path || now >= F.repath) { F.repath = now + 2.5; setPath(b, F.spot); if (!b.path) F.spot = null; }
  const pd = pathDir(b);
  if (pd) { b.yaw += angDiff(b.yaw, Math.atan2(-pd[0], -pd[1])) * (1 - Math.exp(-9 * dt)); b.pitch *= Math.exp(-6 * dt); }
  b.lookYaw = b.yaw; b.yawV = 0; b.pitchV = 0;
  const fx = -Math.sin(b.yaw), fz = -Math.cos(b.yaw), amt = Math.min(1, C.speed / (MOVE_SPEED * SPRINT_MUL * b.weapon.move));
  const leg = pd && b.path[b.pathI];
  I.mz = pd ? (pd[0] * fx + pd[1] * fz) * amt : 0; I.mx = pd ? (pd[0] * Math.cos(b.yaw) - pd[1] * Math.sin(b.yaw)) * amt : 0;
  I.sprint = !!pd && !(leg.drop && leg.y < b.pos.y - 0.9); I.crouch = false; I.fire = false; I.firePressed = false; I.ads = false; I.reload = false;
  I.jump = !!(leg && leg.jump && b.onGround && b.pathI > 0 && botLeapNow(b, b.path[b.pathI - 1], leg));
  efcStaggerDrive(b, I, now);
  const px = b.pos.x, pz = b.pos.z, mv = ctlMove(b, dt);
  botBump(b, dt, px, pz, now);
  const near = b.pos.distanceTo(camera.position) < 25;
  if (mv.landed && near) sfxStep(b.pos, 0.42, surfaceAt(b.pos));
  if (voidCheck(b)) return true;
  ctlWeapon(b, dt, now);
  b.stepAcc += hyp(b.vel.x, b.vel.z) * dt; if (b.stepAcc > 2.8) { b.stepAcc = 0; sfxStep(b.pos, 0.34, surfaceAt(b.pos)); }
  animSoldier(b, dt);
  return true;
}
function efcBrkReset() {
  Object.assign(EFC_BRK, { contact: -99, next: 0 }); EFC_BRK.men.length = 0;
  if (typeof entities !== 'undefined') for (const b of entities) { b.efcFall = null; b.efcPinned = false; b.efcSupp = 0; b.efcSuppHit = undefined; b.efcRallied = undefined; b.efcRallyT = -99; b.efcNerve = undefined; }
}
efcOn('tick', efcBrkTick);
efcOn('raid:placed', efcBrkReset); // (before the other files set efcNerve)
efcOn('match:left', efcBrkReset);
/* Is this man out of the fight, on the run? */
efcProvide('break:out', (b) => !!(b && b.alive && b.efcFall));
