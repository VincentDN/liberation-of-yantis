/* LoYa S53 Escalation (absorbs S22; Vincent 11 Dec 2026): a wanted level for the raid. The Occupation's heat rises as squads go missing
   (a guard post wiped, every member down) and, more slowly, as the player keeps fighting in one area (S22); each tier unlocks a heavier
   answer from HQ ("Actual"), always telegraphed on the enemy net first (efcEmit 'radio:intercept', decoded on hold, S20):
     tier 1  HQ call-in: a reinforcement squad walks in from the guard post farthest from every human, to the lost post, on alert
     tier 2  mortars: a ranging round, then a short barrage on where a Warden last saw the player (only if seen recently)
     tier 3  elites: reinforcement squads arrive as elite Wardens (efcElite: one AI preset harder through efcAiDiff, armour cut) and
             hunt the player's last known position instead of guarding the lost post
     tier 4  drones: a Warden launches an FPV kamikaze drone at the player (the engine's bot drone, fpvLaunch in 08e-fpv.js)
   Reinforcements are the raid's spare bots (the ones beyond the Warden number, efcOff in 40-efc-wardens.js), so the engine's bot budget
   never grows; they appear through the Warden spawn seam (b.efcSpot, read by efcWardenSpawn) and stay dead once killed. Everything is
   tuned per AI preset (EFC_ESC_DIFF, by efcAiBase(): Easy, Casual, Gamer Dad, Skynet). Host only, solo raids only (LoYa is solo). */
const EFC_ESC = {
  heat: 0, tier: 0, wiped: new Set(), squads: 0, mortars: 0, drones: 0, jobs: [], next: 0, mortarAt: -1e9, droneAt: -1e9,
  loiter: null, // { x, z, t }: where the player has been fighting since t (S22)
  log: null, // test hook: an array to log { k, t, ... } into
  off: false, // dev and tests: switch escalation off
};
/* Per AI preset (efcAiBase index): heat needed for tiers 1..4, reinforcement squad size, most squads per raid, lead (s) from the radio
   call to the squad's arrival, mortar rounds after the ranging shot, round spread (m), damage at the centre, seconds a sighting stays
   good for a fire mission, gap between missions, S22 loiter seconds per heat point, drone gap */
const EFC_ESC_DIFF = [
  { tiers: [1, 3, 5, 7], squad: 2, maxSquads: 2, lead: 40, rounds: 2, spread: 11, dmg: 55, seen: 20, mortarGap: 150, loiter: 360, droneGap: 200 }, // Easy
  { tiers: [1, 2, 4, 6], squad: 2, maxSquads: 3, lead: 30, rounds: 3, spread: 9, dmg: 70, seen: 25, mortarGap: 110, loiter: 240, droneGap: 150 }, // Casual
  { tiers: [1, 2, 3, 5], squad: 3, maxSquads: 4, lead: 25, rounds: 4, spread: 7, dmg: 85, seen: 30, mortarGap: 90, loiter: 180, droneGap: 110 }, // Gamer Dad
  { tiers: [1, 2, 3, 4], squad: 4, maxSquads: 5, lead: 18, rounds: 5, spread: 5.5, dmg: 95, seen: 40, mortarGap: 70, loiter: 120, droneGap: 80 }, // Skynet
];
for (const [k, v] of Object.entries({ escLoiterR: 40, escMortarBlast: 7, escMortarRoof: 0.3, escEntryMin: 70, escDroneMin: 25 })) if (EFC.cfg[k] === undefined) EFC.cfg[k] = v;
/* Enemy-net lines (Warden side, in the S52 register: Actual is HQ). Picked at random per tier; [post] becomes the lost post's callsign. */
const EFC_ESC_LINES = {
  tier1: ['Actual: reinforcement squad dispatched to [post]. Hold until they arrive.', 'Actual: sending a squad to [post]. Nobody moves alone.'],
  squad: ['Actual: another squad is on the way to [post].', 'Actual: second squad rolling. Find whoever did this.'],
  mortar: ['Actual: fire mission on the last sighting. Heads down.', 'Actual: mortars, three rounds on that position. Ranging shot out.'],
  elite: ['Actual: special forces deployed. They know where the rebels were last seen.', 'Actual: we are done playing. Elite team moving in.'],
  drone: ['Actual: drone up. It will find them.', 'Actual: launching a drone on the rebels. Stay clear of it.'],
};

function efcEscOn() { return efcRaidLive() && efcIsHost() && !MATCH.online && !EFC_ESC.off; }
function efcEscD() { return EFC_ESC_DIFF[clamp(typeof efcAiBase === 'function' ? efcAiBase() : 1, 0, EFC_ESC_DIFF.length - 1)]; }
function efcEscLog(o) { if (EFC_ESC.log) EFC_ESC.log.push({ t: +MATCH.time.toFixed(2), ...o }); }
function efcEscSay(kind, post) {
  const L = EFC_ESC_LINES[kind], callsign = post && post.i >= 0 ? efcCall('lost:call', post.i) : null;
  const text = L[Math.floor(Math.random() * L.length)].split('[post]').join(callsign ? callsign + "'s post" : 'their post');
  efcEmit('radio:intercept', { text, secs: 0 });
  efcEscLog({ k: 'say', kind, text });
}
/* Heat up by n. Every tier passed fires its answer once (1 squad, 2 mortars, 3 elite squad, 4 drone); a wiped post at tier 1 or more
   also sends a squad (elite from tier 3) while the pool and the preset's squad cap last. */
function efcEscHeat(n, why, post) {
  const E = EFC_ESC, D = efcEscD(), was = E.tier; E.heat += n;
  const tier = D.tiers.filter((h) => E.heat >= h).length;
  efcEscLog({ k: 'heat', heat: E.heat, tier, why });
  E.tier = tier;
  let sent = false;
  for (let t = was + 1; t <= tier; t++) {
    if (t === 1 || t === 3) { efcEscSquadCall(post, t === 1 ? 'tier1' : 'elite'); sent = true; }
    else if (t === 2) efcEscMortarCall();
    else if (t === 4) efcEscDroneCall();
  }
  if (!sent && tier >= 1 && why === 'wipe') efcEscSquadCall(post, tier >= 3 ? 'elite' : 'squad');
}

/* ---------- Squads going missing, and S22 loitering ---------- */
function efcEscWatch(now) {
  const E = EFC_ESC, posts = efcCall('warden:posts') || [];
  for (const p of posts) {
    if (!p.members.length) continue;
    const dead = p.members.every((b) => !b.alive) && p.members.some((b) => b.efcStarted); // (never yet spawned is not missing)
    if (!dead) { E.wiped.delete(p.i); continue; }
    if (E.wiped.has(p.i)) continue;
    E.wiped.add(p.i); efcEscHeat(1, 'wipe', p);
  }
  const me = efcHumans()[0]; if (!me) return;
  const L = E.loiter, D = efcEscD(), R = EFC.cfg.escLoiterR, fought = now - (me.lastShotT ?? -99) < 30;
  if (!L || hyp(me.pos.x - L.x, me.pos.z - L.z) > R) { E.loiter = { x: me.pos.x, z: me.pos.z, t: now, fought: fought ? now : -1e9 }; return; }
  if (fought) L.fought = now;
  if (now - L.t >= D.loiter && now - L.fought < D.loiter) { L.t = now; efcEscHeat(0.5, 'loiter', null); }
}

/* ---------- Tier 1 and 3: reinforcement squads from the raid's spare bots ---------- */
function efcEscPool() {
  return entities.filter((b) => !b.isPlayer && !b.isRemote && b.squad === 'w' && b.efcOff && !b.alive && !b.efcMarksman && !b.efcShw);
}
/* Where a squad walks in: the guard post farthest from every living human (at least escEntryMin m), with a spot nobody sees */
function efcEscEntry() {
  const H = efcHumans(), posts = (efcCall('warden:posts') || []).slice();
  const far = (p) => (H.length ? Math.min(...H.map((h) => hyp(h.pos.x - p.x, h.pos.z - p.z))) : 999);
  posts.sort((a, b) => far(b) - far(a));
  for (const p of posts) {
    if (far(p) < EFC.cfg.escEntryMin) break;
    for (let k = 0; k < 4; k++) { const s = efcWardenSpot(p, null, 1); if (s && efcWardenPostOk(p, s)) return { p, s }; }
  }
  return null;
}
function efcEscSquadCall(post, kind) {
  const E = EFC_ESC, D = efcEscD();
  if (E.squads >= D.maxSquads || !efcEscPool().length) { efcEscLog({ k: 'nosquad', squads: E.squads }); return; }
  E.squads++;
  efcEscSay(kind, post);
  E.jobs.push({ k: 'squad', at: MATCH.time + D.lead, to: post ? post.i : -1, elite: E.tier >= 3, tries: 0 });
}
/* The player's last position a Warden saw, and when */
function efcEscSighting() {
  let best = null;
  for (const b of entities) {
    if (b.isPlayer || b.isRemote || b.squad !== 'w' || !(b.lastSeenT > -50) || !efcIsHumanEnt(b.chaseE || b.target)) continue;
    if (!best || b.lastSeenT > best.t) best = { t: b.lastSeenT, x: b.lastKnown.x, y: b.lastKnown.y, z: b.lastKnown.z, who: b.chaseE || b.target };
  }
  return best;
}
function efcEscSquadArrive(job, now) {
  const D = efcEscD(), at = efcEscEntry();
  if (!at) { if (++job.tries < 12) job.at = now + 5; else efcEscLog({ k: 'noentry' }); return; } // nobody may see them appear: retry
  const posts = efcCall('warden:posts') || [], home = posts[job.to] || at.p, seen = efcEscSighting();
  const group = efcEscPool().slice(0, D.squad), names = [];
  for (const b of group) {
    const s = efcWardenSpot(at.p, b, 1) || at.s;
    b.efcOff = false; b.off = false; b.efcEsc = true; b.efcStayDead = true; b.efcStarted = true;
    b.efcPost = home.i; b.efcElite = job.elite || home.elite; home.members.push(b);
    b.efcSpot = s; spawnEntity(b); initTactics(b);
    b.warnT = now + 60; // on alert: no casual walk
    if (job.elite && seen && now - seen.t < 90) { // elites hunt the last sighting (the engine's chase and search)
      b.lastKnown.set(seen.x, seen.y, seen.z); b.lastSeenT = now - 1; b.chaseE = seen.who; b.contactT = now; b.contactD = 40;
      b.aw.set(seen.who, 0.5); botLookAt(b, b.lastKnown, now, 1.5);
    }
    names.push(b.name);
  }
  efcEscLog({ k: 'arrive', n: group.length, from: at.p.i, to: home.i, elite: job.elite, names });
}

/* ---------- Tier 2: mortar fire missions ---------- */
function efcEscMortarCall() {
  const E = EFC_ESC, D = efcEscD(), seen = efcEscSighting(), now = MATCH.time;
  if (!seen || now - seen.t > D.seen || now - E.mortarAt < D.mortarGap) return false;
  E.mortarAt = now; E.mortars++;
  efcEscSay('mortar', null);
  const aim = new V3(seen.x, seen.y, seen.z), a0 = Math.random() * TAU;
  // a ranging round lands well wide (the telegraph), then the barrage walks in around the sighting
  const range = new V3(aim.x + Math.sin(a0) * D.spread * 2.4, 0, aim.z + Math.cos(a0) * D.spread * 2.4);
  E.jobs.push({ k: 'shell', at: now + 6, p: range });
  for (let i = 0; i < D.rounds; i++) {
    const a = Math.random() * TAU, r = D.spread * Math.sqrt(Math.random());
    E.jobs.push({ k: 'shell', at: now + 11 + i * 1.6 + Math.random() * 0.6, p: new V3(aim.x + Math.sin(a) * r, 0, aim.z + Math.cos(a) * r) });
  }
  efcEscLog({ k: 'mortar', rounds: D.rounds, aim: [+aim.x.toFixed(1), +aim.z.toFixed(1)] });
  return true;
}
/* A Warden owns the shells (explode skips his allies: Wardens and scavengers are not hurt) */
function efcEscOwner() { return entities.find((b) => !b.isPlayer && !b.isRemote && b.squad === 'w' && b.alive) || entities.find((b) => !b.isPlayer && b.squad === 'w'); }
function efcEscShell(job) {
  const owner = efcEscOwner(); if (!owner) return;
  const p = job.p; p.y = typeof airImpact === 'function' ? airImpact(p.x, p.z) : gy0(p.x, p.z);
  if (!job.whistled) { job.whistled = true; if (typeof sfxBomb === 'function') sfxBomb(p, 1.1); job.at = MATCH.time + 1.1; return; } // the whistle, then the hit
  explode(p, owner, 'Mortar', EFC.cfg.escMortarBlast, efcEscD().dmg, -1, EFC.cfg.escMortarRoof);
  efcEscLog({ k: 'shell', p: [+p.x.toFixed(1), +p.z.toFixed(1)] });
}

/* ---------- Tier 4: drones ---------- */
function efcEscDroneCall() {
  const E = EFC_ESC, D = efcEscD(), now = MATCH.time, seen = efcEscSighting();
  if (typeof fpvSpawn !== 'function' || !seen || now - seen.t > D.seen * 2 || now - E.droneAt < D.droneGap) return false;
  const me = seen.who, ws = entities.filter((b) => !b.isPlayer && !b.isRemote && b.squad === 'w' && b.alive && !b.efcExec && hyp(b.pos.x - me.pos.x, b.pos.z - me.pos.z) > EFC.cfg.escDroneMin)
    .sort((a, b) => hyp(a.pos.x - me.pos.x, a.pos.z - me.pos.z) - hyp(b.pos.x - me.pos.x, b.pos.z - me.pos.z));
  if (!ws.length || (typeof fpvOf === 'function' && fpvOf(ws[0]))) return false;
  E.droneAt = now; E.drones++;
  efcEscSay('drone', null);
  E.jobs.push({ k: 'drone', at: now + 5, who: ws[0] });
  return true;
}

/* The bot branch of the engine's fpvLaunch (08e-fpv.js), without its arena announcer: that one plays the English killstreak voice
   ("enemy kamikaze drone") and an English HUD banner. In a raid the Imperial radio call above is the only warning, plus the drone's buzz. */
function efcEscDroneLaunch(b) {
  if (typeof fpvSpawn !== 'function' || (typeof fpvOf === 'function' && fpvOf(b))) return;
  const p = b.pos.clone(); p.y += 2.1; // above his head, as the engine does
  const d = fpvSpawn(b, p, b.yaw, 0.3, true); d.ai = true; d.vel.set(0, 4, 0);
  efcEscLog({ k: 'drone', who: b.name });
}

/* ---------- Tick ---------- */
function efcEscTick() {
  if (!efcEscOn()) return;
  const E = EFC_ESC, now = MATCH.time;
  for (const job of [...E.jobs]) {
    if (now < job.at) continue;
    E.jobs.splice(E.jobs.indexOf(job), 1);
    if (job.k === 'squad') efcEscSquadArrive(job, now);
    else if (job.k === 'shell') { efcEscShell(job); if (job.whistled && job.at > now) E.jobs.push(job); }
    else if (job.k === 'drone' && job.who.alive) efcEscDroneLaunch(job.who);
  }
  if (now < E.next) return;
  E.next = now + 0.5;
  efcEscWatch(now);
  // at tier 2 and up, fire missions repeat while the player keeps getting seen; at tier 4, drones repeat too
  if (E.tier >= 2) efcEscMortarCall();
  if (E.tier >= 4) efcEscDroneCall();
}
function efcEscReset() {
  const E = EFC_ESC;
  E.heat = 0; E.tier = 0; E.wiped.clear(); E.squads = 0; E.mortars = 0; E.drones = 0; E.jobs.length = 0; E.next = 0; E.mortarAt = -1e9; E.droneAt = -1e9; E.loiter = null;
  if (typeof entities !== 'undefined') for (const b of entities) b.efcEsc = false;
}
efcOn('tick', efcEscTick);
efcOn('raid:begin', efcEscReset);
efcOn('raid:over', efcEscReset);
efcOn('match:left', efcEscReset);
/* Service for a HUD or the summary: the wanted level now */
efcProvide('esc:level', () => ({ heat: EFC_ESC.heat, tier: EFC_ESC.tier, squads: EFC_ESC.squads, mortars: EFC_ESC.mortars, drones: EFC_ESC.drones }));
