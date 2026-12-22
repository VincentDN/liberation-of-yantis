/* W63 (LoYa, 22 Dec 2026): Warden squads advance in two halves. Ported from Partisan (convoy/ai-squad.js directAssaults, convoy/ai-cover.js
   nextBound, convoy/ai.js 'bound' and 'overwatch'). Host (or solo), raids only.
   One half runs to its next spot, 3 to 16 m nearer the goal and preferably hidden from it, while the other half stays put and fires: on what it
   sees, else in short bursts at the place the squad last saw the enemy. When the runners are there, or after EFC_BND.hop s, the halves swap.
   Who: at least two men of one post (or of one side of a town attack) who know about the same enemy and are already coming for him: called
   reinforcements (96), men fetched by the Runner (43), attack waves (98d), and guards who chase. A guard who holds his post never leaves it for
   this. The goal is where the squad last saw the enemy; in a town attack it is the square.
   It ends, and every man fights on as usual, when one of them is within EFC_BND.near m of the goal, sees an enemy within EFC_BND.close m, when
   one man is left, or when the trail is EFC_BND.keep s old. Out of it alone: a man who is badly hurt or runs with a broken squad (40h).
   Pinned men (40h) are not waited for. Never: Shield Wardens with their shield, sniper rifles, the Marksman, a machine gunner (96f: he fires from where he is), a Runner, a radio operator while
   he calls (96e).
   AI presets (efcAiBase): the pause between two bounds and between two blind bursts (EFC_BND.pause, burstGap), longer on Easy.
   A spot is a cover of the engine (setCover), or a plain place on the way in the same shape, so the engine's own 'cover' runs, kneels, leans and
   shoots. State: b.efcBound { g, side, c }. Event 'warden:bound' { men, side } when a half sets off. */
const EFC_BND = {
  hop: 12, near: 10, close: 12, stale: 15, keep: 40, max: 90, rest: 8, // s, m, m; s: trail to start on, to keep on, longest advance, before the same man joins the next
  reach: [16, 55], cold: 32, group: 25, // m from the goal to start, m at most while nobody sees him or is shot at; m between men of one squad
  step: [3, 16], gain: 3, open: 10, // m of a hop to a cover, m it must bring him nearer, m of a hop without cover
  pause: [2.4, 1.4, 0.8, 0.3], burstGap: [2.6, 1.8, 1.2, 0.8], burst: 0.6, spread: 0.03, // s, s, s, rad
  far: 70,    // m of way to the goal beyond which they just run
  round: 1.8, // times the straight distance that is still no detour
  groups: [], next: 0, off: false, log: null,
};
function efcBndLog(k, o) { if (EFC_BND.log) EFC_BND.log.push(Object.assign({ k, t: +MATCH.time.toFixed(2) }, o)); }
function efcBndBy(list) { return list[clamp(efcAiBase(), 0, list.length - 1)]; }
function efcBndDefends(b) { return EFC_DEF.on && b.efcDefWay !== undefined; }
/* May he take part at all? */
function efcBndFit(b) {
  return b.alive && !b.off && efcBrkMan(b) && !b.efcFall && !b.efcExec && !b.efcTip && !b.efcRout && !b.weapon.ai.sniper && !b.efcGunner && !efcBrkShield(b) && b.health >= 40
    && !(b.efcRunner && b.efcRunner.ph !== 'done') && !(EFC_RTO.job && EFC_RTO.job.b === b); // (96e: he is on the handset)
}
/* Is he coming for the enemy? */
function efcBndComing(b, now) {
  if (now < (b.efcBndT || 0) || (!b.visible && now - b.lastSeenT > EFC_BND.stale)) return false;
  return !!b.efcEsc || !!b.efcFetched || efcBndDefends(b) || b.tactic === 'push' || b.tactic === 'hunt' || b.tactic === 'flank';
}
/* What the squad knows: the freshest sighting of any of them, told to all */
function efcBndKnow(g, men, now) {
  for (const b of men) {
    const see = b.visible && b.target && b.target.alive, t = see ? now : b.lastSeenT;
    if (t > g.seenT) { g.seenT = t; g.known.copy(see ? b.target.pos : b.lastKnown); }
  }
  for (const b of men) if (!b.visible && b.lastSeenT < g.seenT) { b.lastSeenT = g.seenT; b.lastKnown.copy(g.known); }
  if (!g.def) g.goal.copy(g.known);
}
function efcBndJoin(g, b, side) { b.efcBound = { g, side, life: b.spawnAt, c: null }; g.men.push(b); }
function efcBndForm(now) {
  const by = new Map();
  for (const b of entities) {
    if (b.efcBound || !efcBndFit(b) || !efcBndComing(b, now)) continue;
    const def = efcBndDefends(b), k = def ? 'way' + b.efcDefWay : Number.isInteger(b.efcPost) ? 'post' + b.efcPost : null;
    if (k) { if (!by.has(k)) by.set(k, []); by.get(k).push(b); }
  }
  for (const [k, all] of by) {
    const on = EFC_BND.groups.find((g) => g.key === k);
    if (on) { for (const b of all) if (b.pos.distanceTo(on.men[0].pos) < EFC_BND.group) { efcBndJoin(on, b, efcBndHalf(on, 0).length > efcBndHalf(on, 1).length ? 1 : 0); efcBndHold(b); } continue; } // he catches up with them
    const men = all.filter((b) => b.pos.distanceTo(all[0].pos) < EFC_BND.group); if (men.length < 2) continue;
    const g = { key: k, men: [], moving: 0, since: now, go: 0, t0: now, seenT: -99, known: new V3(), goal: new V3(), def: efcBndDefends(men[0]) };
    efcBndKnow(g, men, now); if (g.def) g.goal.copy(EFC_DEF.at0);
    const d = men.map((b) => hyp(b.pos.x - g.goal.x, b.pos.z - g.goal.z));
    const hot = g.def || men.some((b) => b.visible || now - b.lastHitT < 8 || (b.efcSupp || 0) > 0.1); // on a mere report they walk most of the way
    if (Math.min(...d) < EFC_BND.reach[0] || Math.min(...d) > (hot ? EFC_BND.reach[1] : EFC_BND.cold) || efcBndClose(men)) continue;
    const way = findPath(men[0].pos, g.goal, botNearNode(men[0]));
    if (!way || efcBndLen(men[0], way) > EFC_BND.far) { for (const b of men) b.efcBndT = now + 5; continue; } // a long way round: they hurry
    men.forEach((b, i) => efcBndJoin(g, b, i % 2));
    EFC_BND.groups.push(g);
    efcBndLog('form', { who: men.map((b) => b.name), def: g.def, d: d.map(Math.round) });
    for (const b of men) if (b.efcBound.side) efcBndHold(b);
    efcBndCall(g, now);
  }
}
function efcBndClose(men) { return men.some((b) => b.visible && b.target && b.target.alive && b.pos.distanceTo(b.target.pos) < EFC_BND.close); }

/* ---------- Spots ---------- */
const _bnA = new V3(), _bnB = new V3();
/* A plain place in the shape of a low cover: the engine kneels there and rises to shoot */
function efcBndOpen(g, x, y, z) { const dx = g.goal.x - x, dz = g.goal.z - z, l = hyp(dx, dz) || 1; return { x, y, z, nx: dx / l, nz: dz / l, low: true, badT: -99, owner: null, open: true }; }
function efcBndLen(b, way) { let l = 0, x = b.pos.x, z = b.pos.z; for (const p of way) { l += hyp(p.x - x, p.z - z); x = p.x; z = p.z; } return l; }
/* He goes there, unless there is no way or it is a long way round */
function efcBndTake(b, c) {
  if (!setCover(b, c)) return false;
  if (efcBndLen(b, b.path) > Math.max(8, hyp(c.x - b.pos.x, c.z - b.pos.z) * EFC_BND.round)) { releaseCover(b); b.path = null; return false; }
  b.efcBound.c = c; return true;
}
/* Stay here and cover the others: the nearest cover within a few steps, else on the spot */
function efcBndHold(b) {
  const g = b.efcBound.g, c = findCover(b, _bnA.set(g.known.x, g.known.y + 1.5, g.known.z), 5);
  if (c && efcBndTake(b, c)) return;
  b.efcBound.c = efcBndOpen(g, b.pos.x, b.pos.y, b.pos.z); efcBndStay(b);
}
function efcBndStay(b) { // (no path to walk: he is there)
  releaseCover(b); b.cover = b.efcBound.c; b.cover.owner = b; b.coverGoal = new V3(b.cover.x, b.cover.y, b.cover.z);
  b.tactic = 'cover'; b.inCoverT = 0; b.atCover = true; b.peeking = false; b.peekT = 0.3; b.path = null;
}
/* Partisan's nextBound: a cover that brings him EFC_BND.gain m nearer, else some 10 m on along his way */
function efcBndNext(b) {
  const g = b.efcBound.g, G = g.goal, C = EFC_BND, d0 = hyp(G.x - b.pos.x, G.z - b.pos.z), eye = _bnA.set(g.known.x, g.known.y + 1.5, g.known.z), list = [];
  const way = findPath(b.pos, G, botNearNode(b)); if (!way) return false;
  let left = Math.min(C.open, d0 - 4), at = b.pos, far = efcBndLen(b, way);
  for (const p of way) {
    const l = hyp(p.x - at.x, p.z - at.z);
    if (l > left && !p.jump && !p.drop) { const k = left / l, id = navNode(lerp(at.x, p.x, k), lerp(at.y, p.y, k), lerp(at.z, p.z, k)); if (id >= 0) at = { x: NAV.nx[id], y: NAV.ny[id], z: NAV.nz[id] }; break; }
    at = p; left -= l; if (left <= 0) break;
  }
  const winds = far > d0 * 1.5; // the way winds: only a cover beside it, a nearer one may be a dead end
  for (const c of coverNear(b.pos.x, b.pos.z, C.step[1], [])) {
    const hop = hyp(c.x - b.pos.x, c.z - b.pos.z), d1 = hyp(G.x - c.x, G.z - c.z), tx = eye.x - c.x, tz = eye.z - c.z, td = hyp(tx, tz);
    if (hop < C.step[0] || hop > C.step[1] || d1 > d0 - C.gain || td < 6 || (c.owner && c.owner !== b && c.owner.alive)) continue;
    if (winds && hyp(c.x - at.x, c.z - at.z) > 6) continue;
    if (MATCH.time - c.badT < 30 || Math.abs(c.y - b.pos.y) > 1.3 || (c.nx * tx + c.nz * tz) / td < 0.4) continue;
    if (g.men.some((o) => o !== b && o.efcBound && o.efcBound.c && hyp(o.efcBound.c.x - c.x, o.efcBound.c.z - c.z) < 2.5)) continue;
    list.push([Math.abs(hop - C.open) * 0.5 - (d0 - d1), c]);
  }
  list.sort((p, q) => p[0] - q[0]);
  for (const [, c] of list.slice(0, 6)) if (!lineClear(eye, _bnB.set(c.x, c.y + 0.75, c.z)) && efcBndTake(b, c)) return true;
  return hyp(at.x - b.pos.x, at.z - b.pos.z) > 1 && efcBndTake(b, efcBndOpen(g, at.x, at.y, at.z));
}

/* ---------- The advance ---------- */
function efcBndHalf(g, side) { return g.men.filter((b) => b.efcBound.side === side); }
/* "Moving up!", then they go */
function efcBndCall(g, now) {
  const men = efcBndHalf(g, g.moving), bark = men.length && efcBark(men[0], 'move_up', { actionWarning: true });
  g.go = now + Math.max(efcBndBy(EFC_BND.pause), bark ? EFC_BARKS.move_up.lead : 0); g.since = g.go; g.gone = false;
}
function efcBndLeave(b, now) {
  if (!b.efcBound) return;
  b.efcBound = null; b.efcBndT = now + EFC_BND.rest; b.forceDecide = true; if (b.efcDefT !== undefined) b.efcDefT = now;
}
function efcBndEnd(g, now, why) {
  for (const b of g.men) if (b.efcBound && b.efcBound.g === g) efcBndLeave(b, now);
  EFC_BND.groups = EFC_BND.groups.filter((o) => o !== g); efcBndLog('end', { why, secs: Math.round(now - g.t0) });
}
function efcBndRun(g, now) {
  g.men = g.men.filter((b) => {
    if (b.efcBound && b.efcBound.g === g && b.efcBound.life === b.spawnAt && efcBndFit(b)) return true;
    if (b.efcBound && b.efcBound.g === g) efcBndLeave(b, now);
    return false;
  });
  if (g.men.length < 2) { efcBndEnd(g, now, 'alone'); return; }
  efcBndKnow(g, g.men, now);
  if (efcBndClose(g.men) || g.men.some((b) => hyp(b.pos.x - g.goal.x, b.pos.z - g.goal.z) < EFC_BND.near)) { efcBndEnd(g, now, 'there'); return; }
  if (now - Math.max(g.seenT, g.t0) > EFC_BND.keep || now - g.t0 > EFC_BND.max || !entities.some(efcBrkFoeUp)) { efcBndEnd(g, now, 'lost'); return; }
  for (const s of [0, 1]) if (!efcBndHalf(g, s).length) { g.men[g.men.length - 1].efcBound.side = s; if (g.moving === s) g.moving = 1 - s; } // a whole half fell: split again
  const movers = efcBndHalf(g, g.moving);
  if (!g.gone) {
    if (now < g.go) return;
    g.gone = true; const off = movers.filter((b) => !b.efcPinned && efcBndNext(b));
    efcBndLog('bound', { side: g.moving, n: off.length, open: off.filter((b) => b.efcBound.c.open).length, d: Math.round(Math.min(...g.men.map((b) => hyp(b.pos.x - g.goal.x, b.pos.z - g.goal.z)))) });
    if (off.length) efcEmit('warden:bound', { men: off, side: g.moving });
    g.none = off.length || movers.some((b) => b.efcPinned) ? 0 : (g.none || 0) + 1;
    if (g.none > 2) efcBndEnd(g, now, 'noway'); // nobody finds a way on
    return;
  }
  if (!movers.every((b) => b.efcPinned || b.atCover) && now - g.since < EFC_BND.hop) return;
  for (const b of movers) if (!b.atCover) efcBndHold(b);
  g.moving = 1 - g.moving; efcBndCall(g, now);
}
efcOn('tick', () => {
  const now = MATCH.time, C = EFC_BND; if (now < C.next && C.next - now < 1) return;
  C.next = now + 0.25;
  if (C.off || !efcBrkOn()) { for (const g of C.groups.slice()) efcBndEnd(g, now, 'off'); return; }
  for (const g of C.groups.slice()) efcBndRun(g, now);
  efcBndForm(now);
});

/* ---------- Seams ---------- */
/* While he takes part, the advance decides where he is */
const efcBndDecide0 = decideTactic;
decideTactic = function (b, now) {
  const B = b.efcBound; if (!B) { efcBndDecide0(b, now); return; }
  if (b.efcDefT !== undefined) b.efcDefT = now; // (98d would send him to the square by himself)
  if (!B.c || (b.tactic === 'cover' && b.cover === B.c && (b.atCover || b.path))) { if (!B.c) efcBndHold(b); return; }
  if (!setCover(b, B.c)) efcBndHold(b);
};
const efcBndMove0 = efcWcRelocate;
efcWcRelocate = function (b, C) { return b.efcBound ? false : efcBndMove0(b, C); }; // no move of his own to another angle
/* The half that stays fires where the enemy was last seen when it does not see him */
function efcBndCovers(b) { const B = b.efcBound; return !!B && b.atCover && b.tactic === 'cover' && (B.side !== B.g.moving || !B.g.gone); }
const efcBndDrive0 = efcStaggerDrive;
efcStaggerDrive = function (b, I, now) {
  if (efcBndCovers(b)) {
    if (!b.peeking && b.health >= 45 && b.suppr < 0.75 && !b.arms.reload) b.peekT = Math.min(b.peekT, 0.35); // he does not sit it out
    if (b.peeking && !b.visible && !b.arms.reload && now - b.efcBound.g.seenT < EFC_BND.keep && armsW(b).mag > b.weapon.mag * 0.35) efcBndBlind(b, I, now);
  }
  efcBndDrive0(b, I, now);
};
function efcBndBlind(b, I, now) {
  const g = b.efcBound.g, o = entEye(b, _bnA), dx = g.known.x - o.x, dy = g.known.y + 1.1 - o.y, dz = g.known.z - o.z, L = Math.hypot(dx, dy, dz) || 1, S = EFC_BND.spread;
  b.pitch = clamp(Math.asin(clamp(dy / L, -1, 1)) + Math.sin(now * 2.7 + b.id) * S * 0.6, -1.2, 1.2);
  I.ads = true;
  if (now < (b.blindT || 0) || Math.abs(angDiff(b.yaw, Math.atan2(-dx, -dz))) > 0.08) return;
  const t = (now + b.id * 0.37) % (EFC_BND.burst + efcBndBy(EFC_BND.burstGap)); if (t > EFC_BND.burst) return;
  if (!(b.efcBndLine > now)) { b.efcBndLine = now + 0.2; b.efcBndOk = efcAcLine(b, _bnB.set(g.known.x, g.known.y + 1.1, g.known.z)); } // open as far as his hiding place, and no friend in the way (98e)
  if (!b.efcBndOk) return;
  if (b.weapon.auto) I.fire = true; else if (b.tapCd <= 0 && b.arms.fireCd <= 0) { I.firePressed = true; b.tapCd = 0.35; }
}
const efcBndTurn0 = efcWardenTurn;
efcWardenTurn = function (b, faceYaw, now, dt) {
  if (!b.visible && efcBndCovers(b)) faceYaw = Math.atan2(-(b.efcBound.g.known.x - b.pos.x), -(b.efcBound.g.known.z - b.pos.z)) + Math.sin(now * 1.9 + b.id) * EFC_BND.spread; // sweeping a little
  return efcBndTurn0(b, faceYaw, now, dt);
};
function efcBndReset() {
  EFC_BND.groups = []; EFC_BND.next = 0;
  if (typeof entities !== 'undefined') for (const b of entities) { b.efcBound = null; b.efcBndT = 0; }
}
efcOn('raid:placed', efcBndReset);
efcOn('match:left', efcBndReset);
