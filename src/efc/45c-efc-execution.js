/* Escape From Claudov C16-11 and C16-13: a hostile executes a downed player. Host only (it simulates every bot).
   When a human is downed and a hostile sees them with no other standing human within EFC.cfg.execGuard metres of them, the nearest
   such hostile becomes the executioner (one per downed player). It barks execute_taunt, walks (never runs) to 2 m, stops and draws a
   pistol, barks execute_final, waits, and fires one shot through the normal damage path, so the kill counts for it. From the first
   bark to the shot is at least EFC.cfg.execWindow seconds: the teammates' window. It gives up and goes back to fighting when it takes
   damage, when another standing human comes within execGuard metres of the downed player, or when the player is revived or dies.
   Guests see the walk and the pistol through the engine's bot replication and the captions through the replicated barks.
   LoYa S51 (Vincent 11 Dec): the walk is casual (execPace of a walk); an executioner farther than execFar metres stays put and fires
   the finisher with his own rifle after at least execGlint seconds of aiming, telegraphed by the Marksman's scope glint
   (82b-efc-marksman-glint.js, e.efcExecGlint); every other hostile who sees the downed player stops and watches the executioner.
   Stuck on the walk (Vincent 16 Dec: a ramp kept one from ever arriving): no 0.4 m of progress in execStuck seconds and he takes the
   shot from where he stands, the rifle with the glint (or the pistol if he has no long gun); no line of sight then means a retry. */
for (const [k, v] of Object.entries({ execGuard: 15, execRange: 45, execStop: 2, execDraw: 0.8, execAim: 1.5, execWindow: 4, execRetry: 3,
  execPace: 0.55, execFar: 24, execGlint: 2.6, execWatchHurt: 4, execGetUp: 0.8, execStuck: 3 })) if (EFC.cfg[k] === undefined) EFC.cfg[k] = v;
const EFC_EXEC = { jobs: new Map(), next: 0, retry: new WeakMap(), log: null };

function efcExecStanding(e) { return efcIsHuman(e) && e.alive && !e.off && !e.out && !e.efcDowned; }
/* Another standing human near the downed one: the execution waits or stops */
function efcExecGuarded(v) {
  const r = EFC.cfg.execGuard;
  return entities.some((e) => e !== v && efcExecStanding(e) && e.pos.distanceToSquared(v.pos) <= r * r);
}
function efcExecEligibleBot(b) {
  return !!b && b.alive && !b.off && !b.out && !b.isRemote && !efcIsHuman(b) && !b.inMecha && !b.efcExec && !b.efcMarksman; // the rooftop Marksman never comes down (82-efc-marksman.js)
}
function efcExecSees(b, v) {
  const d = b.pos.distanceTo(v.pos);
  return d <= EFC.cfg.execRange && lineClear(entEye(b, new V3()), entChest(v, new V3()));
}
function efcExecLog(k, job, extra) { if (k === 'abort' && extra && extra.why === 'off' && EFC_EXEC.log) extra.state = MATCH.state + (efcIsHost() ? '' : ' guest'); if (EFC_EXEC.log) EFC_EXEC.log.push(Object.assign({ k, t: MATCH.time, bot: job.bot.name || '', victim: job.victim.name || '' }, extra || {})); }

function efcExecStart(b, v) {
  const far = b.pos.distanceTo(v.pos) > EFC.cfg.execFar && !!b.weapon && b.weapon.key !== 'm9' && !b.weapon.melee;
  const job = { bot: b, victim: v, phase: 'taunt', t0: MATCH.time, at: MATCH.time, shotAt: Infinity, saved: null, hurt: b.lastHitT, repath: 0, far };
  const bark = efcBark(b, 'execute_taunt', { actionWarning: true });
  job.at = (bark ? bark.at : MATCH.time) + EFC_BARKS.execute_taunt.lead; job.t0 = bark ? bark.at : MATCH.time;
  b.efcExec = job; b.path = null; b.goal = null; b.target = null; b.visible = false;
  EFC_EXEC.jobs.set(v, job);
  efcExecLog('taunt', job, { line: bark ? bark.line : '' });
  return job;
}
/* Back to fighting: the long gun back in hand, the job gone */
function efcExecEnd(job, why) {
  const b = job.bot;
  if (job.saved) { b.weapon = job.saved.weapon; b.arms = job.saved.arms; if (b.model && b.model.gunKey !== b.weapon.key) setSoldierGun(b.model, b.weapon.key); }
  b.efcExec = null; b.efcExecGlint = 0; b.path = null; b.goal = null;
  if (EFC_EXEC.jobs.get(job.victim) === job) EFC_EXEC.jobs.delete(job.victim);
  EFC_EXEC.retry.set(job.victim, MATCH.time + EFC.cfg.execRetry); // also after a shot: a guest's death may still be on its way
  efcExecLog(why === 'done' ? 'done' : 'abort', job, { why });
}
function efcExecDraw(job) {
  const b = job.bot;
  job.saved = { weapon: b.weapon, arms: b.arms };
  if (b.weapon.key !== 'm9') { b.weapon = WEAPONS.m9; b.arms = makeArms([WEAPONS.m9], 1); }
  if (b.model && b.model.gunKey !== b.weapon.key) setSoldierGun(b.model, b.weapon.key);
  b.arms.fireCd = EFC.cfg.execDraw;
}
/* The finishing shot: a real shot from the pistol at the body; if the cone misses at 2 m, the hit is applied all the same */
function efcExecShoot(job) {
  const b = job.bot, v = job.victim, now = MATCH.time;
  const eye = entEye(b, new V3()), aim = entChest(v, new V3()).sub(eye);
  b.yaw = b.lookYaw = Math.atan2(-aim.x, -aim.z); b.pitch = Math.atan2(aim.y, hyp(aim.x, aim.z));
  const before = v.dmgBy.get(b);
  if (armsW(b).mag <= 0) armsW(b).mag = 1;
  ctlShoot(b, now);
  if (v.alive && v.dmgBy.get(b) === before) applyDamage(v, 80, b, b.weapon.name, false, aim.clone().normalize());
  efcExecLog('shot', job, { since: now - job.t0 });
}

function efcExecTick() {
  if (!efcRaidLive() || !efcIsHost()) { if (EFC_EXEC.jobs.size) for (const j of [...EFC_EXEC.jobs.values()]) efcExecEnd(j, 'off'); return; }
  const now = MATCH.time;
  for (const job of [...EFC_EXEC.jobs.values()]) {
    const b = job.bot, v = job.victim;
    let why = '';
    if (!b.alive || b.off || b.out) why = 'bot';
    else if (!v.alive) why = job.phase === 'shot' ? 'done' : 'dead';
    else if (job.phase === 'shot' && now > job.shotAt + 6) why = 'done'; // a guest's death arrives over the network; do not wait for ever
    else if (!v.efcDowned) why = 'revived';
    else if (b.lastHitT !== job.hurt) why = 'hurt';
    else if (efcExecGuarded(v)) why = 'guard';
    else if (job.far && job.phase === 'final' && now >= job.shotAt - 0.05 && !efcExecSees(b, v)) why = 'lost'; // no shot through a wall
    if (why) efcExecEnd(job, why);
  }
  if (now < EFC_EXEC.next) return;
  EFC_EXEC.next = now + 0.25;
  for (const v of entities) {
    if (!efcIsHuman(v) || !v.alive || !v.efcDowned || EFC_EXEC.jobs.has(v) || (EFC_EXEC.retry.get(v) || 0) > now || efcExecGuarded(v)) continue;
    let best = null, bd = Infinity;
    for (const b of entities) {
      if (!efcExecEligibleBot(b) || allied(b, v)) continue;
      const d = b.pos.distanceToSquared(v.pos);
      if (d < bd && efcExecSees(b, v)) { bd = d; best = b; }
    }
    if (best) efcExecStart(best, v);
  }
}
efcOn('tick', efcExecTick);

/* The executioner's own update, in place of its tactics (src/07b-tactics.js updateBot) */
efcProvide('exec:update', (b, dt, now) => {
  const job = b.efcExec; if (!efcIsHost()) return false;
  if (!job) return efcExecWatch(b, dt, now);
  const v = job.victim, I = b.input, C = EFC.cfg;
  // S45 (16 Dec 2026): a Warden who downed you from prone (40e-efc-warden-prone.js) used to slide over flat for the execution: this
  // update replaces his prone drive, so nothing stood him up. He gets up first and walks once he is on his feet (execGetUp s). A far
  // executioner (S51) fires from where he lies.
  if (b.efcProne && !job.far && typeof efcWardenProneEnd === 'function') efcWardenProneEnd(b, now, 'exec');
  const rising = now - (b.efcProneUp ?? -99) < C.execGetUp;
  const eye = entEye(b, new V3()), aim = entChest(v, new V3()).sub(eye), dist = hyp(v.pos.x - b.pos.x, v.pos.z - b.pos.z);
  let dir = null;
  if (job.phase === 'taunt' && now >= job.at && job.far) { // S51: too far to walk: the rifle, with the scope glint as the warning
    const bark = efcBark(b, 'execute_final', { actionWarning: true });
    job.phase = 'final'; b.efcExecGlint = 1; b.path = null;
    job.shotAt = Math.max((bark ? bark.at : now) + C.execGlint, job.t0 + C.execWindow);
    efcExecLog('final', job, { line: bark ? bark.line : '', far: true });
  }
  if (job.phase === 'taunt' && now >= job.at) { job.phase = 'walk'; efcExecLog('walk', job); }
  if (job.phase === 'walk' && !rising) {
    if (job.best === undefined || dist < job.best - 0.4) { job.best = dist; job.bestAt = now; }
    if (dist > C.execStop && now - job.bestAt > C.execStuck) { // stuck: the shot from here
      job.far = true; b.path = null; efcExecLog('stuck', job, { dist });
      if (b.weapon && b.weapon.key !== 'm9' && !b.weapon.melee) {
        const bark = efcBark(b, 'execute_final', { actionWarning: true });
        job.phase = 'final'; b.efcExecGlint = 1;
        job.shotAt = Math.max((bark ? bark.at : now) + C.execGlint, job.t0 + C.execWindow);
        efcExecLog('final', job, { line: bark ? bark.line : '', far: true });
      } else { job.phase = 'draw'; job.at = now + C.execDraw; efcExecDraw(job); efcExecLog('draw', job); }
    } else if (dist <= C.execStop) { job.phase = 'draw'; job.at = now + C.execDraw; b.path = null; efcExecDraw(job); efcExecLog('draw', job); }
    else {
      if (now >= job.repath || !b.path) { job.repath = now + 1; setPath(b, v.pos.clone()); }
      const pd = b.path && b.path.length ? pathDir(b) : null;
      dir = pd || [aim.x / (hyp(aim.x, aim.z) || 1), aim.z / (hyp(aim.x, aim.z) || 1)];
    }
  }
  if (job.phase === 'draw' && now >= job.at) {
    const bark = efcBark(b, 'execute_final', { actionWarning: true });
    job.phase = 'final'; const t = bark ? bark.at : now;
    job.shotAt = Math.max(t + C.execAim, job.t0 + C.execWindow);
    efcExecLog('final', job, { line: bark ? bark.line : '' });
  }
  if (job.phase === 'final' && now >= job.shotAt) { job.phase = 'shot'; efcExecShoot(job); }
  // look: along the walk, else at the body on the ground
  if (dir && job.phase === 'walk') { b.yaw = Math.atan2(-dir[0], -dir[1]); b.pitch = 0; }
  else { b.yaw = Math.atan2(-aim.x, -aim.z); b.pitch = Math.atan2(aim.y, hyp(aim.x, aim.z)); }
  b.lookYaw = b.yaw;
  I.mx = 0; I.mz = dir ? C.execPace : 0; I.sprint = false; I.jump = false; I.fire = false; I.firePressed = false; I.reload = false; I.crouch = false;
  I.ads = job.phase === 'final' || job.phase === 'shot';
  const leg = dir && b.path && b.path[b.pathI];
  if (leg && leg.jump && b.onGround && b.pathI > 0 && botLeapNow(b, b.path[b.pathI - 1], leg)) I.jump = true;
  ctlMove(b, dt);
  ctlWeapon(b, dt, now);
  animSoldier(b, dt);
  return true;
});

/* S51: a hostile who sees a downed player being executed stops where he is and watches the executioner (checked twice a second) */
function efcExecWatch(b, dt, now) {
  if (!EFC_EXEC.jobs.size || !efcExecEligibleBot(b) || now - b.lastHitT < EFC.cfg.execWatchHurt) return false;
  if (now >= (b.efcWatchAt || 0)) {
    b.efcWatchAt = now + 0.5; b.efcWatch = null;
    for (const job of EFC_EXEC.jobs.values()) if (!allied(b, job.victim) && efcExecSees(b, job.victim)) { b.efcWatch = job; break; }
  }
  const job = b.efcWatch;
  if (!job || EFC_EXEC.jobs.get(job.victim) !== job || !job.bot.alive) return false;
  const I = b.input, to = entChest(job.bot, new V3()).sub(entEye(b, new V3()));
  b.yaw += angDiff(b.yaw, Math.atan2(-to.x, -to.z)) * (1 - Math.exp(-3 * dt)); b.pitch = Math.atan2(to.y, hyp(to.x, to.z)) * 0.5; b.lookYaw = b.yaw;
  b.path = null; b.goal = null; b.target = null;
  I.mx = 0; I.mz = 0; I.sprint = false; I.jump = false; I.fire = false; I.firePressed = false; I.reload = false; I.ads = false;
  ctlMove(b, dt); ctlWeapon(b, dt, now); animSoldier(b, dt);
  return true;
}

/* Barks reach the guests (C16-8 caption half, needed for C16-13): the host sends every bark it makes; guests show it */
efcOn('bark', (bark) => { if (MATCH.online && efcIsHost() && bark && !bark.relayed) netBroadcast({ t: 'efc', k: 'brk', d: bark }, true); });
efcNetOnClient('brk', (d) => {
  if (efcIsHost() || !d || typeof d.kind !== 'string' || !Object.hasOwn(EFC_BARKS, d.kind) || !Array.isArray(d.pos)) return;
  efcEmit('bark', Object.assign({}, d, { relayed: true }));
});

function efcExecReset() { for (const j of [...EFC_EXEC.jobs.values()]) efcExecEnd(j, 'off'); EFC_EXEC.jobs.clear(); EFC_EXEC.retry = new WeakMap(); EFC_EXEC.next = 0; }
efcOn('raid:begin', efcExecReset);
efcOn('raid:over', efcExecReset);
efcOn('match:left', efcExecReset);
