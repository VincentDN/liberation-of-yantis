/* LoYa W48: allied engineers dig in, lay mines and lift them (22 Dec 2026). Partisan's engineer, sapper, master sapper and fortifier
   (island/band/troops.js, island/convoy/abilities.js) on the tables of 98e, with the sandbags of 99 and the mines of 97i; the numbers are
   Partisan's and tools/dev/efc/test-loya-ally-works.mjs checks them. In Partisan you press the button; here your order is the button:
   - Told to hold, to cover or to move somewhere, an engineer builds a wall in front of his post ('Dig in', 6 s, 3 m; a fortifier a 'Bunker', 15 s,
     4 m and a wall at each side), then one for each of the others who hold a post close by, and for you if you stay crouched beside him.
     He looks the way you told him, or towards the last hostile he knows of, or the way you looked when you gave the order.
   - A sapper also lays a row of mines ('Lay mines', three; a master sapper's 'Kill zone', five) on the way the nearest post out there (in a
     defence: the attackers) would come to him, up to 12 or 14 m out. Only while it is quiet.
   - 'Clear mines': told to follow again, he first lifts what he and his friends laid, while it is quiet. Sent to a mine with Move, he lifts every
     mine within 6 m; yours go back into your pack. Sent into one of the Occupier's minefields (97n) he kneels at its tape and lifts those too: they are
     yours as long as your pack has room, and out of the ground either way.
   A hostile in sight or a hit ends the work; a half-built wall stays and is finished later. 'Improvised charge': where an armed vehicle's road passes
   within 12 m of a sapper's post he puts one more on it, which only a vehicle sets off. Not carried over: the charge and the wreck of 'Kill zone'. Tests: EFC_ALLY.log has 'works', EFC_AW the settings. */
const EFC_AW = {
  ahead: 1.3, side: 2.2, // m from him to his wall (Partisan's fieldworks), length of a bunker's side walls
  near: 8, mate: 1.1,    // m from his post at which he builds for others; how far beside them he kneels
  still: 3,              // s you stay crouched in one place before he builds for you
  gap: 2.2, row: 5, rows: 2, close: 6, // m between two mines (Partisan), a row this near will do, rows a man keeps laid, nearest to him
  back: 18, lead: 30,    // m from him to a mine he goes back for, and from you
  short: 3,              // m short of the job at most from which he walks the rest by himself (the paths end up to 2.4 m short)
  calm: 5, late: 20, retry: 6, // s after a hit before he works, before he gives up the walk, before he tries again
  me: { x: 0, z: 0, t: 0 }, next: 0, warm: null,
};
const _awA = new V3(), _awB = new V3();
function efcAwEngineer(b) { return !!(b.efcAlly && b.efcAlly.id && b.alive && !b.off && efcAcOf(b).has.has('Dig in')); }
function efcAwJob(b) { const K = b.efcAlly && b.efcAlly.ac; return K && K.task && K.task.jobs ? K.task.jobs[0] : null; }

/* ---------- The ground ---------- */
/* Somebody at p who looks along yaw: is there a finished wall in front of him already, or one he could finish? */
function efcAwBehind(p, yaw) {
  for (const W of EFC_PREP.walls) {
    if (Math.abs(angDiff(W.yaw, yaw)) > 0.7) continue;
    const fx = -Math.sin(W.yaw), fz = -Math.cos(W.yaw), f = (W.x - p.x) * fx + (W.z - p.z) * fz, s = Math.abs((W.x - p.x) * fz - (W.z - p.z) * fx);
    if (f > 0.4 && f < 2.4 && s < W.len / 2) return W;
  }
  return null;
}
/* Room for a wall of len at c: level, free, nobody and no way out or crate in it, and a way past it at one end at least */
function efcAwRoom(c, yaw, len) {
  const rx = Math.cos(yaw), rz = -Math.sin(yaw), md = efcCall('map:data') || {}, at = (a) => { const x = c.x + rx * a, z = c.z + rz * a; return [x, groundHeight(x, z, c.y + 0.6, 0.1), z]; };
  const free = (a) => { const [x, y, z] = at(a); return Math.abs(y - c.y) < 0.5 && botSpotFree(x, z, y, false); };
  for (let i = 0, n = Math.ceil(len / 0.5); i <= n; i++) {
    const a = (i / n - 0.5) * len, [x, y, z] = at(a); if (!free(a) || efcVehAt(new V3(x, y + 0.3, z))) return false;
    if (entities.some((e) => e.alive && !e.off && Math.abs(e.pos.y - y) < 1.5 && hyp(e.pos.x - x, e.pos.z - z) < 0.6)) return false;
    if (EFC_MINE.list.some((m) => hyp(m.p.x - x, m.p.z - z) < 0.7)) return false;
  }
  if ((md.extracts || []).some((q) => hyp(q.x - c.x, q.z - c.z) < q.r + len / 2) || (md.containers || []).some((q) => hyp(q.x - c.x, q.z - c.z) < 1 + len / 2)) return false;
  const past = (a) => { const [x, y, z] = at(a); return free(a) || EFC_PREP.walls.some((W) => efcAwIn({ x, y, z }, W)); }; // (the next wall of the line has its own way past)
  return [1, -1].some((s) => past(s * (len / 2 + 0.5)) && past(s * (len / 2 + 1)));
}
/* The walls of name for p: [{ x, y, z, yaw, len }], shorter where there is no room, or null */
function efcAwWalls(name, p, yaw) {
  const S = EFC_AC.act[name], fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx;
  _awA.set(p.x, p.y + 1.3, p.z); if (!lineClear(_awA, _awB.set(p.x + fx * 5, p.y + 1.3, p.z + fz * 5))) return null; // he would look at a house
  for (const len of [S.len, EFC_PREP.len]) for (const o of [0, 0.6, -0.6, 1, -1]) { // a step to the side when somebody stands in its place: it still covers him
    if (Math.abs(o) > len / 2 - 0.4) continue;
    const c = new V3(p.x + fx * EFC_AW.ahead + rx * o, p.y, p.z + fz * EFC_AW.ahead + rz * o); c.y = groundHeight(c.x, c.z, p.y + 0.6, 0.1);
    if (Math.abs(c.y - p.y) > 0.5 || !efcAwRoom(c, yaw, len)) continue;
    const L = [{ x: c.x, y: c.y, z: c.z, yaw, len }];
    if (name === 'Bunker') for (const s of [1, -1]) { // its sides, from the ends of the front back past him
      const q = new V3(c.x + rx * s * (len / 2 + 0.1) - fx * (EFC_AW.side / 2 + 0.2), 0, c.z + rz * s * (len / 2 + 0.1) - fz * (EFC_AW.side / 2 + 0.2)); q.y = groundHeight(q.x, q.z, p.y + 0.6, 0.1);
      const y2 = yaw - s * Math.PI / 2; if (Math.abs(q.y - p.y) < 0.5 && efcAwRoom(q, y2, EFC_AW.side)) L.push({ x: q.x, y: q.y, z: q.z, yaw: y2, len: EFC_AW.side });
    }
    return L;
  }
  return null;
}
/* A row of n mines across the way the nearest post (or attackers' way in) in that direction would take to p, at most range out; straight ahead when there is none */
function efcAwRow(p, yaw, range, n) {
  const W = EFC_AW, md = efcCall('map:data') || {}, eye = new V3(p.x, p.y + 1.5, p.z), sees = (q) => lineClear(eye, _awB.set(q.x, q.y + 0.4, q.z)), turn = (q) => Math.abs(angDiff(yaw, Math.atan2(-(q.x - p.x), -(q.z - p.z))));
  let K = null, dx = -Math.sin(yaw), dz = -Math.cos(yaw);
  // (defending, there are no posts out there: they come by the ways of 98d)
  const from = (EFC_DEF.on ? EFC_DEF.sides.map((w) => efcDefFloor(w.x, w.z)) : md.guards || []).map((g) => ({ g, d: hyp(g.x - p.x, g.z - p.z) })).filter((o) => o.d > range + 4 && turn(o.g) < 1).sort((a, b) => a.d - b.d).slice(0, 2);
  for (const { g } of from) {
    const road = findPath(new V3(g.x, g.y === undefined ? gy0(g.x, g.z) : g.y, g.z), new V3(p.x, p.y, p.z)); if (!road) continue;
    for (let i = 1; i < road.length && !K; i++) {
      const a = road[i - 1], b = road[i], l = hyp(b.x - a.x, b.z - a.z);
      for (let s = 0; s < l && !K; s += 0.7) { const q = new V3(lerp(a.x, b.x, s / l), lerp(a.y, b.y, s / l), lerp(a.z, b.z, s / l)), d = hyp(q.x - p.x, q.z - p.z); if (d <= range - 1 && d >= W.close && turn(q) < 1.1 && sees(q)) { K = q; dx = (b.x - a.x) / l; dz = (b.z - a.z) / l; } }
    }
    if (K) break;
  }
  if (!K) for (let r = range - 2; r >= W.close && !K; r -= 1.5) { const q = new V3(p.x + dx * r, 0, p.z + dz * r); q.y = groundHeight(q.x, q.z, p.y + 1.5, 0.1); const id = navNode(q.x, q.y, q.z); if (id >= 0 && NAV.comp[id] === NAV.mainComp && hyp(NAV.nx[id] - q.x, NAV.nz[id] - q.z) < 1.2 && Math.abs(q.y - p.y) < 2.5 && sees(q)) K = q; }
  if (!K || EFC_MINE.list.some((m) => hyp(m.p.x - K.x, m.p.z - K.z) < W.row)) return null;
  const L = [];
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * W.gap, x = K.x - dz * o, z = K.z + dx * o, y = groundHeight(x, z, K.y + 0.6, 0.1);
    if (hyp(x - p.x, z - p.z) > range || Math.abs(y - K.y) > 0.8 || !botSpotFree(x, z, y, false) || !lineClear(_awA.set(K.x, K.y + 0.5, K.z), _awB.set(x, y + 0.5, z)) || !efcMineSpot(x, z, y)) continue;
    L.push(new V3(x, y, z));
  }
  return L.length > 1 ? L : null;
}
/* Where he kneels for something at q: on his own side of it */
function efcAwBeside(q, p, d) { const l = hyp(p.x - q.x, p.z - q.z) || 1, x = q.x + (p.x - q.x) / l * d, z = q.z + (p.z - q.z) / l * d; return new V3(x, groundHeight(x, z, q.y + 0.6, 0.1), z); }

/* ---------- What there is to do ---------- */
function efcAwYaw(b, now) {
  const O = b.efcAlly.order; if (O.type === 'cover') return O.yaw;
  if (now - b.lastSeenT < 30) return Math.atan2(-(b.lastKnown.x - b.pos.x), -(b.lastKnown.z - b.pos.z));
  return O.look === undefined ? PL.ent.yaw : O.look;
}
function efcAwPost(b) { const O = b.efcAlly.order; return (O.type === 'hold' || O.type === 'move' || O.type === 'cover') && O.at && O !== b.efcPrepOrder ? O : null; }
function efcAwBusy(p) { return EFC_ALLY.on.some((o) => { const j = efcAwJob(o); return j && j.wall && hyp(j.wall.x - p.x, j.wall.z - p.z) < 2.6; }); } // somebody is building there
/* Walls for somebody at p: { name, jobs } or null */
function efcAwDig(b, p, yaw, names, stand) {
  if (efcAwBusy(p)) return null;
  const old = efcAwBehind(p, yaw), pace = efcAcOf(b).has.has('Repair') ? EFC_AC.pass.Repair.work : 1;
  if (old && old.up >= 1) return null;
  for (const name of names) {
    if (!efcAcReady(b, name)) continue;
    const L = old ? [old] : efcAwWalls(name, p, yaw); if (!L) continue;
    const all = L.reduce((n, w) => n + w.len, 0);
    return { name, jobs: L.map((w) => ({ wall: w, at: new V3(w.x, p.y, w.z), stand: stand.clone(), dur: (EFC_AC.act[name].works * w.len) / all / pace })) };
  }
  return null;
}
function efcAwLay(b, p, yaw, name) {
  const S = EFC_AC.act[name]; if (!efcAcReady(b, name) || efcAllyHot() || EFC_MINE.list.filter((m) => m.owner === b).length > S.mines * (EFC_AW.rows - 1)) return null;
  const L = efcAwRow(p, yaw, S.range, S.mines); if (!L) return null;
  return { name, jobs: L.map((q) => ({ mine: q, at: q, stand: efcAwBeside(q, p, EFC_MINE.ahead), dur: (S.works * (S.len ? 0.7 : 1)) / S.mines })) };
}
/* One charge on the road of an armed vehicle that is still to come past, on the nearest metre of it he can see */
function efcAwRoad(b, p) {
  const S = EFC_AC.act['Improvised charge']; if (!efcAcReady(b, 'Improvised charge') || efcAllyHot()) return null;
  for (const V of efcArVehicles()) {
    const c = V.axis === 'z' ? new V3(V.x, 0, p.z) : new V3(p.x, 0, V.z), d = hyp(c.x - p.x, c.z - p.z); if (d > S.range || d < 4 || efcVehGap(V, c) < 8) continue;
    c.y = groundHeight(c.x, c.z, p.y + 1.5, 0.1);
    if (EFC_MINE.list.some((m) => m.road && hyp(m.p.x - c.x, m.p.z - c.z) < 15) || !efcMineSpot(c.x, c.z, c.y) || !lineClear(_awA.set(p.x, p.y + 1.5, p.z), _awB.set(c.x, c.y + 0.4, c.z))) continue;
    return { name: 'Improvised charge', jobs: [{ mine: c, road: true, at: c, stand: efcAwBeside(c, p, EFC_MINE.ahead), dur: S.works }] };
  }
  return null;
}
/* own: only what his side's fighters laid; else yours too */
function efcAwLift(b, c, r, own) {
  if (!efcAcReady(b, 'Clear mines') || efcAllyHot()) return null;
  const M = EFC_MINE.list.filter((m) => (m.foe ? !own : allied(m.owner, PL.ent)) && (!own || m.owner.efcAlly) && hyp(m.p.x - c.x, m.p.z - c.z) <= r && Math.abs(m.p.y - c.y) < 4 && !EFC_ALLY.on.some((o) => { const j = efcAwJob(o); return j && j.lift && j.lift.includes(m); }));
  if (!M.length) return null;
  M.sort((x, y) => x.p.distanceTo(b.pos) - y.p.distanceTo(b.pos)); const q = M[0].p, S = EFC_AC.act['Clear mines'];
  return { name: 'Clear mines', jobs: [{ lift: M.filter((m) => m.p.distanceTo(q) <= S.lift), at: q, stand: M[0].foe ? efcMfEdge(q, b.pos) : efcAwBeside(q, b.pos, EFC_MINE.ahead), dur: S.works }] };
}
function efcAwPlan(b, K, now) {
  const O = efcAwPost(b), W = EFC_AW, me = PL.ent;
  if (!O) return b.efcAlly.order.type === 'follow' && b.pos.distanceTo(me.pos) < W.lead ? efcAwLift(b, b.pos, W.back, true) : null;
  if (O.lift) return efcAwLift(b, O.lift, EFC_AC.act['Clear mines'].lift, false);
  if (now - O.t < 1 || hyp(b.pos.x - O.at.x, b.pos.z - O.at.z) > 2) return null; // on his way there
  const yaw = efcAwYaw(b, now), kill = efcAwLay(b, O.at, yaw, 'Kill zone');
  if (kill) { const w = efcAwDig(b, O.at, yaw, ['Kill zone'], O.at); if (w) kill.jobs.push(...w.jobs.map((j) => ({ ...j, dur: EFC_AC.act['Kill zone'].works * 0.3 }))); return kill; }
  const own = efcAwDig(b, O.at, yaw, ['Bunker', 'Dig in'], O.at) || efcAwLay(b, O.at, yaw, 'Lay mines') || efcAwRoad(b, O.at); if (own) return own;
  if (!O.full && !efcAwBusy(O.at) && !efcAwBehind(O.at, yaw) && ['Bunker', 'Dig in'].some((n) => efcAcReady(b, n))) { O.full = true; hudMsg(`${b.name}: no room for sandbags here`, 'ally', 3); }
  const others = EFC_ALLY.on.filter((o) => o !== b && o.alive && !o.off && efcAwPost(o) && !efcAwEngineer(o) && hyp(o.pos.x - o.efcAlly.order.at.x, o.pos.z - o.efcAlly.order.at.z) < 2).map((o) => [o.efcAlly.order.at, o.efcAlly.order.type === 'cover' ? o.efcAlly.order.yaw : yaw]);
  if (me.alive && !me.efcDowned && now - W.me.t > W.still) others.unshift([me.pos, PL.yaw]);
  for (const [p, y] of others) {
    if (hyp(p.x - O.at.x, p.z - O.at.z) > W.near || Math.abs(p.y - O.at.y) > 1.5) continue;
    const side = [1, -1].map((s) => new V3(p.x + Math.cos(y) * s * W.mate, p.y, p.z - Math.sin(y) * s * W.mate)).filter((q) => botSpotFree(q.x, q.z, q.y, false)).sort((q, r) => q.distanceTo(b.pos) - r.distanceTo(b.pos))[0];
    const w = side && efcAwDig(b, p, y, ['Dig in'], side); if (w) return w;
  }
  return null;
}

/* ---------- At work ---------- */
function efcAwGo(b, to, near) { const A = b.efcAlly; A.slot = to.clone(); A.near = near; A.failT = -99; A.stuck = 0; efcAllyRoam(b); b.holdT = 0; b.goal = null; b.path = null; EFC_ALLY.next = 0; }
function efcAwStop(b, again) {
  const A = b.efcAlly, K = efcAcOf(b), Q = K.task; if (!Q || !Q.jobs) return;
  K.task = null; K.lookW = MATCH.time + (again || 0.5);
  if (again) K.cd[Q.name] = Math.min(K.cd[Q.name] || 0, MATCH.time + again);
  const O = A.order; efcAwGo(b, O.type !== 'follow' && O.at ? O.at : b.pos, undefined); b.forceDecide = true;
}
function efcAwDone(b, j) {
  if (j.set) { j.set(b); return; } // a charge (98p)
  if (j.mine && efcCall('mines:lay', { x: j.mine.x, y: j.mine.y, z: j.mine.z, yaw: Math.random() * TAU, owner: b, road: j.road })) sfxClick(j.mine, 500, 0.35);
}
/* One mine out of the ground; yours goes into your pack, or stays where it is when that is full */
function efcAwTake(b, m, Q) {
  if (!EFC_MINE.list.includes(m)) return;
  if (m.foe) { if (efcInvAdd(EFC.inv, { id: EFC_MINE.item, n: 1 })) { Q.kept = (Q.kept || 0) + 1; efcEmit('inv:changed'); } Q.theirs = (Q.theirs || 0) + 1; } else if (m.owner === PL.ent) { if (!efcInvAdd(EFC.inv, { id: EFC_MINE.item, n: 1 })) { Q.full = true; return; } Q.yours = (Q.yours || 0) + 1; efcEmit('inv:changed'); }
  efcMineDrop(m); Q.took = (Q.took || 0) + 1; sfxClick(m.p, 600, 0.3);
}
function efcAwWork(b, K, dt, now) {
  const Q = K.task, j = Q.jobs[0], foe = b.visible && b.target && b.target.alive;
  if (foe || now - b.lastHitT < 0.5 || (!j.wall && !j.set && efcAllyHot()) || EFC_ALLY.rescuer === b || PL.ent.efcDowned) { efcAwStop(b, EFC_AW.retry); return; }
  const d = hyp(b.pos.x - j.stand.x, b.pos.z - j.stand.z);
  if (!Q.work) {
    if (now - Q.t > EFC_AW.late) { // told once per order that he cannot get there
      const O = b.efcAlly.order; if ((O.blow || O.lift) && !O.cant) { O.cant = true; hudMsg(`${b.name} cannot get to it`, 'ally', 3); }
      efcAwStop(b, EFC_AW.late); return;
    }
    if (d > 0.6 && now - Q.t > 1) efcAwShuffle(b, j.stand, d, dt);
    if (d > 0.6 && !(d < 1.3 && now - Q.t > 2 && hyp(b.vel.x, b.vel.z) < 0.3)) return;
    if (!Q.said) { Q.said = true; efcAcUse(b, Q.name); efcAllyLog('works', { who: b.name, name: Q.name, jobs: Q.jobs.length }); }
    if (j.wall && !j.wall.boxes) { // (somebody may have walked into the place since)
      if (entities.some((e) => e.alive && !e.off && efcAwIn(e.pos, { ...j.wall, y0: j.wall.y }))) { efcAwNext(b, Q, now); return; }
      const id = efcCall('works:sandbag', j.wall); j.wall = EFC_PREP.walls.find((w) => w.id === id); efcPrepWallGrow(j.wall, 0);
    }
    if (j.wall) Q.work = j.wall.up * j.dur;
  }
  if (d > 1.8) { Q.work = 0; return; }
  const was = Q.work / j.dur; Q.work += dt; const p = Math.min(1, Q.work / j.dur);
  if (now >= (Q.dig || 0)) { Q.dig = now + rand(0.7, 1); if (j.set) sfxClick(j.at, 900, 0.12); else sfxAt('i_dirt', j.at, 0.3); }
  if (j.wall && (p >= 1 || Math.floor(p * 12) > Math.floor(was * 12)) && !entities.some((e) => e.alive && !e.off && e !== b && efcAwIn(e.pos, j.wall))) efcPrepWallGrow(j.wall, Math.max(j.wall.up, p >= 1 ? 1 : Math.floor(p * 12) / 12));
  if (j.lift) j.lift.forEach((m, i) => { const k = (i + 1) / j.lift.length; if (was < k && p >= k) efcAwTake(b, m, Q); });
  if (p < 1 || (j.wall && j.wall.up < 1 && Q.work < j.dur + 4)) return;
  efcAwDone(b, j); efcAwNext(b, Q, now);
}
function efcAwIn(p, W) { const fx = -Math.sin(W.yaw), fz = -Math.cos(W.yaw), x = p.x - W.x, z = p.z - W.z; return Math.abs(x * fx + z * fz) < 0.55 && Math.abs(x * fz - z * fx) < W.len / 2 + 0.4 && Math.abs(p.y - W.y0) < 1.5; }
function efcAwNext(b, Q, now) {
  Q.jobs.shift(); Q.work = 0; Q.t = now;
  if (Q.jobs.length) { efcAwGo(b, Q.jobs[0].stand, 0.45); return; }
  if (Q.theirs) hudMsg(`${b.name} lifted ${Q.theirs === 1 ? 'a mine' : Q.theirs + ' mines'}. ${Q.kept ? `${Q.kept} in your pack` : 'No room in your pack for them'}`, 'ally', 3.5);
  if (Q.yours) hudMsg(`${b.name} lifted ${Q.yours === 1 ? 'your mine' : Q.yours + ' of your mines'}`, 'ally', 2.5);
  if (Q.full) { hudMsg('No room in your pack for the mines', 'none', 2.5); b.efcAlly.order.lift = null; }
  efcAwStop(b);
}
/* Paths end at a point of the net, up to 2.4 m short of the job, and he would stand there: he walks the rest by himself, round a corner if he must */
function efcAwShuffle(b, to, d, dt) {
  if (d > EFC_AW.short || hyp(b.vel.x, b.vel.z) > 0.3 || Math.abs(to.y - b.pos.y) > 0.6) return;
  const x = (to.x - b.pos.x) / d, z = (to.z - b.pos.z) / d, s = Math.min(d, 1.3 * dt);
  for (const a of [0, 0.7, -0.7, 1.3, -1.3]) {
    const c = Math.cos(a), n = Math.sin(a), px = b.pos.x + (x * c - z * n) * s, pz = b.pos.z + (x * n + z * c) * s;
    if (botSpotFree(px, pz, b.pos.y, false)) { b.pos.x = px; b.pos.z = pz; return; }
  }
}
/* What he looks at while he works, or on the way to it */
const efcAwLook0 = efcAllyLook;
efcAllyLook = function (b, at) { const j = efcAwJob(b); return j ? { x: j.at.x, z: j.at.z } : efcAwLook0(b, at); };
/* On the way to a job his place is the job's (98 asks this for one who follows; the others keep A.slot) */
const efcAwSlot0 = efcAllySlot;
efcAllySlot = function (b, taken) { const j = efcAwJob(b); return j ? j.stand.clone() : efcAwSlot0(b, taken); };
function efcAwTick(dt) {
  const S = EFC_ALLY, W = EFC_AW, now = MATCH.time, me = PL.ent; if (!S.on.length || !efcRaidLive()) return;
  if (!me.crouch || hyp(me.pos.x - W.me.x, me.pos.z - W.me.z) > 0.5) W.me = { x: me.pos.x, z: me.pos.z, t: now };
  for (const b of S.on) {
    if (!efcAwEngineer(b)) continue;
    const K = efcAcOf(b);
    if (K.task) { if (K.task.jobs) efcAwWork(b, K, dt, now); continue; }
    if (now < (K.lookW || 0) || K.burst || S.rescuer === b || me.efcDowned || (b.visible && b.target && b.target.alive) || now - b.lastHitT < W.calm) continue;
    K.lookW = now + 1;
    const Q = efcAwPlan(b, K, now); if (!Q) continue;
    if (b.efcAlly.order.type === 'follow') delete b.efcAlly.order.settled;
    K.task = Object.assign(Q, { e: { pos: Q.jobs[0].at }, work: 0, t: now }); efcAwGo(b, Q.jobs[0].stand, 0.45);
  }
}
efcOn('tick', efcAwTick);

/* ---------- Orders ---------- */
function efcAwMineAt(p) { return p ? efcMfAt(p) || EFC_MINE.list.find((m) => allied(m.owner, PL.ent) && hyp(m.p.x - p.x, m.p.z - p.z) < 2.5 && Math.abs(m.p.y - p.y) < 2) : null; }
const efcAwOrder0 = efcAllyOrder;
efcAllyOrder = function (o, list) {
  for (const b of list || EFC_ALLY.on) { const K = b.efcAlly && b.efcAlly.ac; if (K && K.task && K.task.jobs) { K.task = null; b.efcAlly.near = undefined; } if (K) K.lookW = 0; } // the new order comes first
  const n = efcAwOrder0(o, list), m = o.type === 'move' && efcAwMineAt(o.at);
  for (const b of list || EFC_ALLY.on) if (b.alive && !b.off) { b.efcAlly.order.look = PL.yaw; if (m && efcAwEngineer(b)) b.efcAlly.order.lift = m.p.clone(); }
  return n;
};
/* The menu says what an engineer will make of the order */
const efcAwPick0 = efcOrdPick;
efcOrdPick = function (i) {
  const O = EFC_ORD, was = O.pick; efcAwPick0(i); if (i === was || i < 0 || !O.ctx) return;
  const L = (O.ctx.one ? [O.ctx.one] : efcOrdAllies()).filter(efcAwEngineer), type = EFC_ORD_LIST[i][0]; if (!L.length) return;
  const lift = type === 'move' && efcAwMineAt(O.ctx.at), s = L.some((b) => efcAcOf(b).has.has('Lay mines')) && !efcAllyHot() ? 'Digs in, lays mines' : 'Digs in';
  if (lift) $('efcOrdersTo').innerHTML += '<br>Lifts the mines'; else if (type === 'cover' || type === 'hold' || type === 'move') $('efcOrdersTo').innerHTML += '<br>' + (O.ctx.one || efcOrdAllies().length === 1 ? s : `${esc(L[0].efcAlly.name)} ${s[0].toLowerCase()}${s.slice(1)}`);
};
/* An ally's trap has sprung: your people may shoot (97i says so for yours) */
efcOn('mine:blown', (m) => { if (m.owner && m.owner.efcAlly) efcAllyHeat('mine'); });

/* ---------- Shaders: on the loading screen (89f), when somebody brings an engineer or the fight is prepared (99) ---------- */
efcRaidWarm((W) => {
  const op = EFC_LOYA_RAID.op, mat = MAT.burlap || efcLmMaterial(true), dug = op && op.prepared && !op.quick;
  if (!dug && !efcAllyPlan().some((a) => efcAcKit(a.class).has.has('Dig in'))) return;
  if (!EFC_AW.warm || EFC_AW.warm.material !== mat) {
    EFC_AW.warm = new THREE.Mesh(efcPrepBags([[false, 0, 0, 0, 0, 0, 1, sandbagTint(SANDBAG_TINT.kaki, efcRng(1))]]), mat); EFC_AW.warm.name = 'sandbags warm'; EFC_AW.warm.castShadow = EFC_AW.warm.receiveShadow = true;
  }
  W.object(EFC_AW.warm);
});
