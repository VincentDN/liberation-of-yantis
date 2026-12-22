/* S88 (LoYa, 22 Dec 2026): the Runner, an Imperial soldier. He replaces Claudov's two scavengers (Vincent, 22 Dec: "deprecated and turned
   into a regular Imperial enemy, with maybe some interesting behaviour at your choosing"): their two places in the garrison are ordinary
   Wardens again, and in every raid one man of the garrison (two from EFC_RUN.two men) is a Runner.
   A post's radio only reaches the men of that post (40). When the Runner's post is in a fight he calls out, leaves it and runs to the
   nearest other post that still has men and is quiet. If he gets there, those men come to where he last knew the enemy to be: not to where
   the enemy is now, so moving on after he left pays. Kill him on the way and nobody comes. Near misses pin him like anybody else (40h).
   One run a life; a silent takedown gives him nothing to run for. No order from HQ and no radio is involved: cutting the set (96d) does not
   stop him. From the moment he leaves he no longer counts for his old post, and he stays with the men he fetched.
   Never in: the first raid of a campaign, a town or camp defence, a prepared ambush, the convoy, the intro, a body-recovery squad.
   Host (or solo). The running itself is the broken squads' (efcBrkRun, 40h). Seam: updateBot -> 'runner:update'.
   Events: 'runner:left' b, post; 'runner:told' b, post. Looks: the outfit 'runner' (93i): the Commando's body in field brown, a despatch bag and its strap. */
const EFC_RUN = { min: 5, two: 10, quiet: 15, close: 7, max: 60, stuck: 12, fresh: 4, walk: 45, off: false, log: null };
function efcRunLog(k, b, o) { if (EFC_RUN.log) EFC_RUN.log.push(Object.assign({ k, n: b.name, t: +MATCH.time.toFixed(2) }, o)); }

/* ---------- Who is the Runner (the garrison is dealt, every specialist picked) ---------- */
function efcRunRaid() { // a raid with specialists of this kind (the radio operator too: 96e)
  const op = EFC_LOYA_RAID.op;
  if (!efcRaidMode() || !efcIsHost() || efcConvoyMap() || efcCall('intro:active')) return false;
  return !(op && (op.defend || op.prepared || (!op.quick && efcFirstRaidNeed(efcLoyaRead(EFC_LOYA_KEYS.campaign)) === 'raid')));
}
function efcRunWanted() { return !EFC_RUN.off && efcRunRaid(); }
function efcRunMake(b) {
  b.efcRunner = { life: b.spawnAt, ph: 'post', home: -1 };
  b.efcNerve = 0; // (he does not break with the others: he has his own errand)
  b.name = b.name.replace(/^Warden /, 'Runner ');
  b.skin = 'runner'; if (b.model) soldierLook(b.model, b.skin, skinRel(b));
}
function efcRunPick() {
  if (!efcRunWanted()) return;
  const posts = efcCall('warden:posts') || [], target = efcCall('raid:target');
  if (posts.filter((p) => p.members.length).length < 2) return;
  const men = entities.filter((b) => b.alive && !b.off && efcBrkMan(b) && b.efcPost >= 0);
  const free = men.filter((b) => !b.efcElite && !b.efcShwMade && !b.efcGrenadier && !b.efcRecovery && b.skin !== 'sniper' && !b.weapon.ai.sniper);
  // a post with company first, the operation's own post last; one Runner a post
  const rank = (b) => (posts[b.efcPost].members.length > 1 ? 0 : 1) + (b.efcPost === target ? 2 : 0);
  free.sort((a, b) => rank(a) - rank(b) || a.id - b.id);
  let n = men.length >= EFC_RUN.two ? 2 : men.length >= EFC_RUN.min ? 1 : 0;
  const had = new Set();
  for (const b of free) { if (n <= 0) break; if (had.has(b.efcPost)) continue; had.add(b.efcPost); efcRunMake(b); n--; }
}
function efcRunClear() { if (typeof entities !== 'undefined') for (const b of entities) { b.efcRunner = null; b.efcFetched = null; } }
efcOn('raid:placed', efcRunClear);
efcOn('match:left', efcRunClear);
efcOn('raid:begin', () => { efcRunClear(); efcRunPick(); });

/* ---------- The errand ---------- */
/* The nearest other post with men on it that is not in a fight itself, away from the enemy and not past them */
function efcRunGoal(b, foe, now) {
  const R = b.efcRunner, fx = foe.x - b.pos.x, fz = foe.z - b.pos.z, fd = hyp(fx, fz) || 1;
  const L = (efcCall('warden:posts') || []).filter((p) => {
    if (p.i === R.home || !p.members.some((o) => o !== b && o.alive && !o.off) || now - p.alertT < EFC_RUN.quiet) return false;
    const dx = p.x - b.pos.x, dz = p.z - b.pos.z;
    return hyp(p.x - foe.x, p.z - foe.z) > EFC_BRK.away * 0.7 && (dx * fx + dz * fz) / ((hyp(dx, dz) || 1) * fd) < 0.6;
  }).sort((p, q) => hyp(p.x - b.pos.x, p.z - b.pos.z) - hyp(q.x - b.pos.x, q.z - b.pos.z));
  for (const p of L.slice(0, 3)) { const s = efcWardenSpot(p, b, 0.6); if (s && findPath(b.pos, s, botNearNode(b))) return p; }
  return null;
}
function efcRunJoin(b, i) {
  const posts = efcCall('warden:posts') || [];
  for (const p of posts) if (p.members.includes(b)) p.members = p.members.filter((o) => o !== b);
  b.efcPost = posts[i] ? i : -1; if (posts[i]) posts[i].members.push(b);
}
function efcRunGo(b) {
  const R = b.efcRunner, now = MATCH.time; if (!R || R.ph !== 'call') return;
  R.home = b.efcPost; const to = efcRunGoal(b, R.known, now);
  if (!to) { R.ph = 'post'; return; }
  efcRunJoin(b, -1); // on his way he belongs to no post, so what he sees is told to nobody
  releaseCover(b); if (b.efcProne) efcWardenProneEnd(b, now, 'fall');
  b.efcPatrol = null; b.path = null; b.goal = null; b.holdT = 0; b.peeking = false;
  Object.assign(R, { ph: 'run', t0: now, near: now, best: Infinity, F: { to: { post: to, x: to.x, y: to.y, z: to.z, r: to.r }, spot: null, repath: 0 } });
  efcRunLog('left', b, { from: R.home, to: to.i }); efcEmit('runner:left', b, to);
}
function efcRunEnd(b, i, why) {
  const R = b.efcRunner; R.ph = 'done'; R.F = null; efcRunJoin(b, i);
  b.path = null; b.goal = null; b.holdT = 0; b.tactic = 'roam'; b.decideT = 0.3;
  efcRunLog(why, b, { post: i });
}
/* There: he tells them, and they go to the place he knows */
function efcRunTell(b, now) {
  const R = b.efcRunner, p = R.F.to.post, foe = R.foe;
  efcRunEnd(b, p.i, 'told');
  if (!efcBrkFoeUp(foe)) return;
  efcBark(b, 'spot', { actionWarning: true });
  p.alertT = -99; efcWardenAlert(b, foe, now, true);
  for (const o of p.members) {
    if (!o.alive || o.visible) continue;
    o.lastKnown.copy(botGuess(R.known, R.known, 3, 0)); o.lastSeenT = now - 1; o.warnT = now + 30; o.chaseE = foe; o.contactT = now; o.contactD = 40;
    botLookAt(o, o.lastKnown, now, 1.5);
    if (!o.weapon.ai.sniper) o.efcFetched = { foe, life: o.spawnAt, x: R.known.x, z: R.known.z, until: now + EFC_RUN.walk };
  }
  efcEmit('runner:told', b, p);
}
/* The engine gives a chase up after 8 to 18 s, too short for the walk from another post: the fetched men keep at it until they are there,
   see somebody, or EFC_RUN.walk s have passed. Then the engine's own search takes over. A man
   with a sniper rifle keeps his post, as he does in any chase */
let efcRunNext = 0;
efcOn('tick', () => {
  const now = MATCH.time; if (now < efcRunNext && efcRunNext - now < 1) return;
  efcRunNext = now + 0.5; if (!efcBrkOn()) return;
  for (const o of entities) {
    const F = o.efcFetched; if (!F) continue;
    if (!o.alive || o.spawnAt !== F.life || o.visible || now > F.until || !efcBrkFoeUp(F.foe) || hyp(o.pos.x - F.x, o.pos.z - F.z) < 10) { o.efcFetched = null; continue; }
    o.contactT = now; if (o.tactic === 'roam') { o.holdT = 0; o.goal = null; o.path = null; }
  }
});
function efcRunFoe(b, now) {
  if (b.visible && b.target && efcBrkFoeUp(b.target)) return b.target;
  const p = efcWardenPost(b), told = p && now - p.alertT < EFC_RUN.fresh;
  return (told || now - b.lastHitT < EFC_RUN.fresh) && b.chaseE && efcBrkFoeUp(b.chaseE) ? b.chaseE : null;
}
/* updateBot seam. True while he runs: his own update then replaces the tactics */
efcProvide('runner:update', (b, dt, now) => {
  const R = b.efcRunner; if (!R || !efcBrkOn()) return false;
  if (R.life !== b.spawnAt) Object.assign(R, { life: b.spawnAt, ph: 'post', F: null, look: 0 });
  if (R.ph === 'done' || b.efcExec || b.efcTip) return false;
  const seen = b.visible && b.target && b.target.alive, near = seen && b.pos.distanceTo(b.target.pos) < EFC_RUN.close;
  if (R.ph === 'post') {
    if (now < (R.look || 0)) return false;
    const foe = near ? null : efcRunFoe(b, now); if (!foe) return false;
    R.look = now + 1; R.foe = foe; R.known = b.lastKnown.clone(); R.home = b.efcPost;
    if (b.visible) R.known.copy(foe.pos);
    if (!efcRunGoal(b, R.known, now)) return false; // everybody is fighting, or gone: he stays and fights, and looks again
    R.ph = 'call';
    efcBarkAction(b, 'help', () => efcRunGo(b), () => R.ph === 'call', 'runner'); // "I need backup!", then he goes
    return R.ph === 'run';
  }
  if (R.ph !== 'run') return false;
  if (seen) { R.foe = b.target; R.known.copy(b.target.pos); }
  if (near || b.efcPinned || b.efcStg || now < (b.blindT || 0) || NADES.some((n) => n.fuse < 2.6 && n.p.distanceTo(b.pos) < 6.5 && !allied(n.owner, b))) { b.path = null; R.F.repath = 0; R.near = now; return false; } // the engine's own reactions first
  let to = R.F.to;
  if (!to.post.members.some((o) => o.alive && !o.off)) { // nobody left there: the next one, or home
    const p = efcRunGoal(b, R.known, now); if (!p) { efcRunEnd(b, R.home, 'alone'); return false; }
    to = { post: p, x: p.x, y: p.y, z: p.z, r: p.r }; R.F = { to, spot: null, repath: 0 }; R.best = Infinity; b.path = null;
  }
  const left = hyp(to.x - b.pos.x, to.z - b.pos.z);
  if (left < Math.max(3, to.r * 0.8)) { efcRunTell(b, now); return false; }
  if (left < R.best - 1) { R.best = left; R.near = now; }
  if (now - R.t0 > EFC_RUN.max || now - R.near > EFC_RUN.stuck) { efcRunEnd(b, R.home, 'stuck'); return false; }
  return efcBrkRun(b, R.F, dt, now);
});
/* Killed on the way: he counts for the post he came from again (reinforcements, silent posts) */
efcOn('died', (v) => { const R = v && v.efcRunner; if (R && R.ph === 'run') efcRunEnd(v, R.home, 'dead'); });

/* ---------- The despatch bag (his outfit is in 93i) ---------- */
function efcRunBag(B, skin, hi) {
  const G = skinGear(skin), P = SB.PEL;
  if (EFC_LOYA_RUNNER === 'own') { // olive, with a white stripe like the one on his helmet
    const m = (x, y, z) => gMat(x, y, z, 0, 0, 0.08);
    gBox(B, 0.11, 0.21, 0.3, 0.022, m(-0.225, 0.915, 0.06), P, G.bag, 'nyl', undefined, hi ? 2 : 0);
    gBox(B, 0.12, 0.09, 0.312, 0.016, m(-0.231, 0.985, 0.06), P, G.flap, 'nyl');
    gBox(B, 0.116, 0.045, 0.306, 0.004, m(-0.226, 0.895, 0.06), P, G.badge, 'nyl');
    if (hi) for (const z of [-0.03, 0.15]) gBox(B, 0.012, 0.13, 0.022, 0.003, m(-0.29, 0.92, z), P, G.poly, 'nyl'); // buckle straps
    efcImpBelt(B, skin, false, 1);
    return;
  }
  gBox(B, 0.09, 0.2, 0.25, 0.018, gMat(-0.195, 0.93, 0.05, 0, 0, 0.08), P, G.bag, 'nyl', undefined, hi ? 2 : 0);
  gBox(B, 0.1, 0.1, 0.262, 0.014, gMat(-0.202, 0.985, 0.05, 0, 0, 0.08), P, G.flap, 'nyl'); // flap
  gBox(B, 0.008, 0.045, 0.09, 0.003, gMat(-0.255, 0.965, 0.05, 0, 0, 0.08), P, G.badge, 'nyl'); // red tab: urgent
  if (hi) for (const z of [-0.03, 0.13]) gBox(B, 0.012, 0.06, 0.018, 0.003, gMat(-0.253, 0.925, z, 0, 0, 0.08), P, G.poly, 'nyl'); // buckles
  efcImpBelt(B, skin, false, 1); // its strap over the other shoulder (81d)
}
