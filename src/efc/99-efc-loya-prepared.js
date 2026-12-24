/* LoYa: a prepared ambush (GREATEST.md W10). On the island "Prepare an ambush (2 h)" is Partisan's (island/shared/campaign/stances.js): the
   band digs in, and the fight starts with sandbags in front of every fighter (sandbagsFor, island/convoy/levels/util.js: a low wall 1.4 m
   ahead, 2.2 m long). op.prepared brings it into the raid:
   - you and your allies start in a firing line on ground that overlooks the road, a wall of sandbags in front of each. The allies watch the
     road and hold their fire until the ambush is sprung (the 'cover' order and the fire rule of 98); any order of yours moves them;
   - mines (97i) are already laid, a row of three as Partisan lays them, and they do not go off under your own side;
   - a convoy (97c) comes as it always does; the mines lie along the far verge, where its crews get out;
   - a hunting party comes to you, as in Partisan's cave and hilltop levels: its men start together at the operation's post and, after
     EFC_PREP.wait s, walk down the way that crosses the mines. Once they know of you they fight as any Wardens do.
   - the Orion patrol (99g) walks its beat as always, and the mines lie across its road (EFC_PAT.dug).
   The line and the place are found on the map itself (efcPrepFind), so every map can host one; a map with no such place starts as usual.
   A defence (op.defend) has its own opening, a recovery raid starts far from the line, and Quick raids have none of this.
   Services: 'works:sandbag'({ x, z, yaw, len? }) puts a solid wall down, facing yaw (efcPrepWallGrow builds one up row by row, 98o); 'prepared:state' for tests and other files. */
const EFC_PREP = {
  wait: 30, party: 8, // s before the hunters set out; most men in the party
  ahead: 1.4, len: 2.2, h: 0.9, step: 3.4, // Partisan's wall; m between two fighters
  near: 16, far: 27, // m from the line to the mines
  tough: 0.6, toughRoad: 0.25, // share of the damage an ally takes behind his bags; a column brings a cannon and a dozen men
  start: 28, mines: 3, gap: 2.2,
  hide: 0.1, close: 9, // share of the usual spotting speed behind the bags, m within which that is over
  plan: undefined, walls: [], next: 1, on: false, phase: 'off', goAt: 0, post: null, men: [], foundMs: 0,
};
/* The convoys' two roads: where the column stops (97c: the APC, the weapons truck, the MRAP), and the verge the crews get out on. The line keeps off: within
   16 m of a vehicle you are seen (97c), and its guns are at their worst up close */
const EFC_PREP_ROAD = { at: [6, 0], dir: [1, 0], see: [[14, 0], [-9, 0]], verge: 5.4, rows: [13, -9], near: 23, far: 37, best: 30 };

function efcPrepWant() {
  const L = EFC_LOYA_RAID, op = L.op;
  return !!(op && op.prepared && !op.defend && !op.quick && !L.result && !MATCH.online && !EFC_RECOVERY.used && !efcCall('intro:active'));
}

/* ---------- Sandbags at run time ---------- */
/* The engine's own bags (PF.sandbagFat and sandbagHalf, src/02f-props.js, laid as its sandbagWall lays them), as one mesh in the map's burlap:
   its physical bags can only be placed while a map is built. L: [half?, x, y, z, yaw, roll, scale, tint] */
function efcPrepBags(L) {
  const at = { position: [], normal: [], uv: [], color: [], aoc: [] }, idx = [], m = new THREE.Matrix4(), v = new V3(); let base = 0;
  for (const [half, x, y, z, yaw, roll, k, tint] of L) for (const { g } of (half ? PF.sandbagHalf() : PF.sandbagFat()).parts.values()) {
    m.makeRotationFromEuler(new THREE.Euler(0, yaw, roll, 'YXZ')); const t = tint.map(sl);
    for (let i = 0; i < g.nv; i++) {
      v.fromArray(g.P, i * 3).multiplyScalar(k).applyMatrix4(m); at.position.push(v.x + x, v.y + y, v.z + z);
      v.fromArray(g.N, i * 3).applyMatrix4(m); at.normal.push(v.x, v.y, v.z);
      at.uv.push(g.U[i * 2], g.U[i * 2 + 1]); at.aoc.push(g.A[i]); for (let c = 0; c < 3; c++) at.color.push(g.C[i * 3 + c] * t[c]);
    }
    for (let i = 0; i < g.ni; i++) idx.push(g.I[i] + base);
    base += g.nv;
  }
  const G = new THREE.BufferGeometry(); for (const k in at) G.setAttribute(k, new THREE.Float32BufferAttribute(at[k], k === 'uv' ? 2 : k === 'aoc' ? 1 : 3));
  G.setIndex(idx); G.computeBoundingSphere(); return G;
}
/* o.yaw is the way the man behind it looks. Four rows of bags; the engine's boxes are square to the map, so the wall is a row of small ones */
function efcPrepWall(o) {
  const S = EFC_PREP, len = o.len || S.len, fx = -Math.sin(o.yaw), fz = -Math.cos(o.yaw), rx = -fz, rz = fx, rng = efcRng((Math.round(o.x * 131 + o.z * 17) >>> 0) + 7), P = [], n = Math.max(2, Math.round(len / 0.6)), k = len / n / 0.6, turn = Math.atan2(-rz, rx);
  const under = (a) => { const x = o.x + rx * a, z = o.z + rz * a; return groundHeight(x, z, (o.y === undefined ? gy0(x, z) : o.y) + 0.6, 0.1); };
  const e0 = under(-len / 2), e1 = under(len / 2), lift = under(0) - (e0 + e1) / 2, roll = Math.atan2(e1 - e0, len), floor = (a) => lerp(e0, e1, a / len + 0.5) + Math.min(0, lift); // the wall leans with the slope, no bag hangs in the air
  const W = { id: S.next++, x: o.x, z: o.z, yaw: o.yaw, len, up: 1, y0: under(0), cells: [], boxes: [], covers: [], mesh: null };
  const put = (half, a, r, yaw, back) => { P.push([half, o.x + rx * a, floor(a) + (r * S.h) / 4 - 0.03, o.z + rz * a, yaw, back ? -roll : roll, k, sandbagTint(SANDBAG_TINT.kaki, rng)]); };
  for (let r = 0; r < 4; r++) {
    for (let i = 0; i < n - (r % 2); i++) put(false, ((i + 0.5 + (r % 2) / 2) / n - 0.5) * len, r, turn + (rng() - 0.5) * 0.06);
    if (r % 2) for (const e of [-1, 1]) put(true, e * (len / 2 - 0.15 * k), r, turn + (e < 0 ? Math.PI : 0), e < 0);
  }
  W.mesh = new THREE.Mesh(efcPrepBags(P), MAT.burlap || efcLmMaterial(true)); W.mesh.name = 'sandbags'; W.mesh.castShadow = W.mesh.receiveShadow = true; scene.add(W.mesh);
  const m = Math.max(3, Math.round(len / 0.4));
  for (let i = 0; i < m; i++) {
    const a = ((i + 0.5) / m - 0.5) * len, x = o.x + rx * a, z = o.z + rz * a, y = floor(a), id = `bags:${W.id}:${i}`;
    efcRuntimeBoxAdd(id, { x0: x - 0.2, x1: x + 0.2, y0: y - 0.2, y1: y + S.h, z0: z - 0.2, z1: z + 0.2, m: 'dirt' }); W.boxes.push(id); W.cells.push([x, y, z]);
  }
  // the engine's own fighters know it as low cover (07b-tactics.js), from behind
  const bx = o.x - fx * 0.8, bz = o.z - fz * 0.8, cv = { x: bx, y: groundHeight(bx, bz, under(0) + 0.6, 0.1), z: bz, nx: fx, nz: fz, low: true, owner: null, badT: -99 }, key = Math.floor(bx / CG) * 1000 + Math.floor(bz / CG);
  COVERS.push(cv); if (!COVER_GRID.has(key)) COVER_GRID.set(key, []); COVER_GRID.get(key).push(cv); W.covers.push([key, cv]);
  S.walls.push(W); return W.id;
}
/* The share of the wall that stands, 0 to 1: the bags are laid from the ground up, and what is not there yet stops nobody */
function efcPrepWallGrow(W, k) {
  const g = W.mesh.geometry, n = g.index.count; W.up = k; g.setDrawRange(0, Math.round((n * k) / 3) * 3);
  W.boxes.forEach((id, i) => { const [x, y, z] = W.cells[i]; if (k > 0.05) efcRuntimeBoxAdd(id, { x0: x - 0.2, x1: x + 0.2, y0: y - 0.2, y1: y + EFC_PREP.h * k, z0: z - 0.2, z1: z + 0.2, m: 'dirt' }); else efcRuntimeBoxRemove(id); });
  for (const [, cv] of W.covers) cv.badT = k < 1 ? 1e9 : -99; // no cover before it is finished
}
function efcPrepWallsClear() {
  for (const W of EFC_PREP.walls) {
    for (const id of W.boxes) efcRuntimeBoxRemove(id);
    for (const [key, cv] of W.covers) for (const L of [COVERS, COVER_GRID.get(key)]) { const i = L ? L.indexOf(cv) : -1; if (i >= 0) L.splice(i, 1); }
    scene.remove(W.mesh); W.mesh.geometry.dispose();
  }
  EFC_PREP.walls.length = 0;
}
efcProvide('works:sandbag', (o) => efcPrepWall(o)); // by name: the second core puts its own round it (99zy)

/* ---------- The place: a firing line that overlooks a stretch of road ---------- */
/* n places abreast, looking at K, each on open ground that sees K over its sandbags; null when fewer than `few` of them fit (0: any) */
function efcPrepLine(cx, cz, K, see, n, taken, few = n) {
  const yaw = Math.atan2(-(K.x - cx), -(K.z - cz)), rx = Math.cos(yaw), rz = -Math.sin(yaw), out = [], eye = new V3(), at = new V3();
  for (let i = 0; i < n + 4 && out.length < n; i++) {
    const a = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * EFC_PREP.step, x = cx + rx * a, z = cz + rz * a, id = navNode(x, gy0(x, z), z);
    if (id < 0 || NAV.comp[id] !== NAV.mainComp) continue;
    const p = new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]);
    if (hyp(p.x - x, p.z - z) > 1 || Math.abs(p.y - gy0(p.x, p.z)) > 0.4 || !botSpotFree(p.x, p.z, p.y, false) || out.some((q) => hyp(q.x - p.x, q.z - p.z) < 2.6) || taken.some((q) => hyp(q.x - p.x, q.z - p.z) < q.r)) continue;
    p.yaw = Math.atan2(-(K.x - p.x), -(K.z - p.z));
    const wx = p.x - Math.sin(p.yaw) * EFC_PREP.ahead, wz = p.z - Math.cos(p.yaw) * EFC_PREP.ahead, wy = gy0(wx, wz);
    if (Math.abs(wy - p.y) > 0.5 || !botSpotFree(wx, wz, wy, false)) continue;
    eye.set(p.x, p.y + 1.12, p.z);
    const over = lerp(p.y + 1.12, K.y + 1.1, EFC_PREP.ahead / hyp(K.x - p.x, K.z - p.z)) >= wy + EFC_PREP.h - 0.08; // the road is seen over the wall, not through it
    if (!over || !lineClear(eye, at.set(K.x, K.y + 1.1, K.z)) || smokeBlocks(eye, at.set(K.x, K.y + 1.1, K.z)) || see.some((q) => !lineClear(eye, at.set(q.x, q.y + 1.4, q.z)) || smokeBlocks(eye, at))) { // (smokeBlocks: the crowns of a forest, 94e3)
      if (!i) return null; continue; }
    out.push(p);
  }
  return out.length >= Math.max(1, few) ? out : null;
}
function efcPrepSpots(K, see, n, taken, posts, away, few = n, D = EFC_PREP) {
  let best = null, bs = -1e9; const at = new V3();
  for (let r = D.near - (few ? 0 : 4); r <= D.far; r += 3.5) for (let k = 0; k < 20; k++) {
    const a = (k / 20) * TAU, x = K.x + Math.sin(a) * r, z = K.z + Math.cos(a) * r;
    if (x < MAP.x0 + 6 || x > MAP.x1 - 6 || z < MAP.z0 + 6 || z > MAP.z1 - 6 || (away && away(x, z))) continue;
    const L = efcPrepLine(x, z, K, see, n, taken, few); if (!L) continue;
    const seen = posts.filter((p) => lineClear(at.set(p.x, p.y + 1.6, p.z), new V3(L[0].x, L[0].y + 1.2, L[0].z))).length;
    const s = clamp(L[0].y - K.y, -2, 4) * 1.5 - seen * 6 - Math.abs(r - (D.best || 20)) * 0.25 + (L.length - n) * 4; // from above, out of sight of their posts, not too close
    if (s > bs) { bs = s; best = L; }
  }
  return best && { spots: best, score: bs };
}
/* { K, dir, spots: [you, ally...], mines, end, post } or null */
function efcPrepFind() {
  const md = efcCall('map:data'), G = (md && md.guards) || [], n = 1 + efcAllyPlan().length, R = efcConvoyMap() ? EFC_PREP_ROAD : efcPatHere() ? EFC_PAT.dug : null; // (the Orion patrol walks its road, 99g)
  if (!md || !G.length) return null;
  const V = (x, z) => new V3(x, gy0(x, z), z), post = (g) => ({ x: g.x, z: g.z, y: g.y === undefined ? gy0(g.x, g.z) : g.y, r: g.r || 10 });
  const taken = (md.extracts || []).map((x) => ({ x: x.x, z: x.z, r: x.r + 5 })).concat((md.containers || []).map((c) => ({ x: c.x, z: c.z, r: 1.6 })));
  if (R) {
    for (const g of G.slice(3)) taken.push({ x: g.x, z: g.z, r: (g.r || 10) + 9 }); // not beside the lookout's men
    const away = R.past === undefined ? null : (x) => x < R.past, K = V(...R.at), F = efcPrepSpots(K, R.see.map((q) => V(...q)), n, taken, G.slice(3).map(post), away, n, R) || efcPrepSpots(K, R.see.map((q) => V(...q)), n, taken, G.slice(3).map(post), away); if (!F) return null; // (posts 0 to 2 ride in the column)
    const side = F.spots[0].z > K.z ? -1 : 1, mines = (R.mines || []).map((q) => V(...q));
    for (const x of R.rows || []) for (let i = 0; i < EFC_PREP.mines; i++) mines.push(V(x + (i - 1) * EFC_PREP.gap, side * R.verge));
    return { K, dir: R.dir, spots: F.spots, mines, end: null, post: null };
  }
  const ti = efcObjPost(), T = ti === null ? null : post(G[ti]); if (!T) return null;
  const others = G.filter((_, i) => i !== ti).map(post);
  // the ways the party could take: from its post towards each hidden start and each way out
  return efcPrepRoad(md, T, others, ti, n, taken, V, false) || efcPrepRoad(md, T, others, ti, n, taken, V, true);
}
/* tight: for the small city maps, where the ways are short and the posts close: less room to them, and fewer walls will do (the other
   allies start beside them) */
function efcPrepRoad(md, T, others, ti, n, taken, V, tight) {
  const S = EFC_PREP, [dMin, offT, offO, lineT, lineO, run, side, off] = tight ? [20, 6, 2, S.start - 4, 4, 8, 5, 12] : [34, 18, 12, S.start + 12, 14, 13, 9, 17], few = tight ? 0 : n;
  let best = null;
  for (const to of (md.inserts || []).concat(md.extracts || [])) {
    const road = findPath(new V3(T.x, T.y, T.z), V(to.x, to.z)); if (!road || road.length < 2) continue;
    const pts = []; let gone = 0;
    for (let i = 1; i < road.length; i++) { const a = road[i - 1], b = road[i], l = hyp(b.x - a.x, b.z - a.z), m = Math.max(1, Math.ceil(l / 1.5)); for (let j = 1; j <= m; j++) pts.push({ x: lerp(a.x, b.x, j / m), y: lerp(a.y, b.y, j / m), z: lerp(a.z, b.z, j / m), d: gone + (l * j) / m }); gone += l; }
    for (let i = 6; i < pts.length - 7; i += 4) {
      const p = pts[i]; if (p.d < dMin || p.d > 110) continue;
      const A = pts[i - 5], E = pts[i + 6], l = hyp(E.x - A.x, E.z - A.z), dx = (E.x - A.x) / l, dz = (E.z - A.z) / l;
      if (l < run || Math.abs(p.y - gy0(p.x, p.z)) > 0.4 || hyp(p.x - T.x, p.z - T.z) < T.r + offT || others.some((o) => hyp(p.x - o.x, p.z - o.z) < o.r + offO) || !lineClear(new V3(A.x, A.y + 0.8, A.z), new V3(E.x, E.y + 0.8, E.z))) continue; // a straight, open stretch
      const before = pts.filter((q, j) => q.d < p.d - 14 && j % 2), K = new V3(p.x, p.y, p.z), F = efcPrepSpots(K, [A], n, taken, others.concat(T), (x, z) => { const u = (x - K.x) * dx + (z - K.z) * dz, w = Math.abs((x - K.x) * dz - (z - K.z) * dx); return w < side || u < -14 || before.some((q) => hyp(x - q.x, z - q.z) < off) || hyp(x - T.x, z - T.z) < lineT || others.some((o) => hyp(x - o.x, z - o.z) < o.r + lineO); }, few); // beside the road, not on it, and off the way there
      if (!F) continue;
      const s = F.score - Math.abs(p.d - 50) * 0.08; if (best && s <= best.s) continue;
      const mines = []; for (let j = 0; j < EFC_PREP.mines; j++) { const o = (j - (EFC_PREP.mines - 1) / 2) * EFC_PREP.gap; const x = K.x - dz * o, z = K.z + dx * o; mines.push(new V3(x, groundHeight(x, z, K.y + 1, 0.1), z)); } // (on a slope each lies at its own height)
      if (mines.some((q) => Math.abs(q.y - K.y) > 1.1 || !efcMineSpot(q.x, q.z, q.y))) continue;
      best = { s, K, way: pts.filter((q) => q.d < p.d - (tight ? 18 : 28)), dir: [dx, dz], spots: F.spots, mines, from: new V3(A.x, A.y, A.z), end: new V3(E.x, E.y, E.z), post: ti };
    }
  }
  return best;
}
function efcPrepPlan() {
  const S = EFC_PREP; if (!efcPrepWant()) return null;
  if (S.plan === undefined) { const t = performance.now(); S.plan = efcPrepFind(); S.foundMs = performance.now() - t; }
  return S.plan;
}
const efcPrepStart0 = efcRaidModeStart;
efcRaidModeStart = function () { efcPrepClear(); EFC_RECOVERY.used = false; efcPrepStart0(); }; // the place is found once a raid, when first asked for

/* ---------- You and yours start there ---------- */
const efcPrepInserts0 = EFC.services['raid:inserts'];
efcProvide('raid:inserts', () => {
  const r = efcPrepInserts0(), P = r.used.length ? efcPrepPlan() : null; if (!P) return r;
  const q = P.spots[0]; return { ...r, used: [{ ...r.used[0], x: q.x, y: q.y, z: q.z, yaw: q.yaw + Math.PI }, ...r.used.slice(1)] }; // the Wardens keep clear of it as of any start
});
const efcPrepInsert0 = efcRaidInsert;
efcRaidInsert = function (e) {
  const P = e.isPlayer ? efcPrepPlan() : null; if (!P) return efcPrepInsert0(e);
  e.efcYaw = P.spots[0].yaw; e.efcYawDoor = true; return P.spots[0].clone();
};
const efcPrepSpawn0 = efcWardenSpawn;
efcWardenSpawn = function (e) {
  const P = e.efcAlly && !e.efcStarted ? efcPrepPlan() : null, k = P ? EFC_ALLY.on.indexOf(e) : -1; if (k < 0 || !P.spots[k + 1]) return efcPrepSpawn0(e);
  efcAllyDress(e); const q = P.spots[k + 1], v = q.clone(); v.yaw = q.yaw; EFC_ALLY.spots.push(v); return v;
};

/* You are dug in and they do not know it: out of your sight and EFC_PREP.start m away will do, where a raid's usual start keeps farther off */
function efcPrepStartOk(x, y, z) {
  const eye = new V3(x, y + 1.6, z);
  return EFC_PREP.plan.spots.every((q) => hyp(x - q.x, z - q.z) > EFC_PREP.start && !lineClear(eye, new V3(q.x, q.y + 1.6, q.z)));
}
/* The Marksman (82) takes no perch from which he sees one of your dug-in places: they do not know you are there (W128) */
const efcPrepRoofs0 = efcMkRoofs;
// eslint-disable-next-line no-global-assign
efcMkRoofs = function () {
  const L = efcPrepRoofs0(), S = EFC_PREP, P = L.length ? efcPrepPlan() : null; if (!P) return L;
  if (S.roofsOf === L && S.roofsP === P) return S.roofs;
  const eye = new V3(), at = P.spots.map((q) => new V3(q.x, q.y + 1.3, q.z));
  const blind = (p) => { eye.set(p.x, p.y + 1.6, p.z); return at.every((q) => !lineClear(eye, q) || smokeBlocks(eye, q)); };
  Object.assign(S, { roofsOf: L, roofsP: P, roofs: L.map((r) => ({ ...r, perches: r.perches.filter(blind) })).filter((r) => r.perches.length) }); return S.roofs;
};
/* The hunting party is one group: the men of the other posts join the operation's, up to EFC_PREP.party */
efcOn('raid:placed', () => {
  const S = EFC_PREP, P = efcPrepPlan(), W = EFC.wd, T = P && P.post !== null ? W.posts[P.post] : null; if (!T) return;
  for (const p of W.posts.slice().sort((a, b) => b.members.length - a.members.length || a.elite - b.elite)) for (const b of p.members.slice()) {
    if (p === T || T.members.length >= S.party || b.efcMarksman) continue;
    p.members.splice(p.members.indexOf(b), 1); p.n--; T.members.push(b); T.n++; b.efcPost = T.i; b.efcElite = T.elite;
  }
  S.men = T.members.slice(); S.post = T;
  // all of them set out from there, or from the first steps of the way: never from another post, whose road could pass behind your line
  const L = []; for (const b of S.men) {
    let v = efcWardenSpot(T, b, 1, efcPrepStartOk);
    if (!v || L.some((q) => hyp(q.x - v.x, q.z - v.z) < 1)) { const q = P.way.find((w) => efcPrepStartOk(w.x, w.y, w.z) && !L.some((o) => hyp(o.x - w.x, o.z - w.z) < 1.4)); if (q) { v = new V3(q.x, q.y, q.z); v.yaw = Math.random() * TAU; } }
    if (v) { L.push(v); b.efcSpot = v; b.efcStarted = true; }
  }
});

/* ---------- The raid ---------- */
efcOn('raid:begin', () => {
  const S = EFC_PREP, P = efcPrepPlan(); if (!P) return;
  Object.assign(S, { on: true, phase: P.end ? 'wait' : 'road', goAt: MATCH.time + S.wait });
  P.spots.forEach((q, i) => { if (i && !EFC_ALLY.on[i - 1]) return; efcPrepWall({ x: q.x - Math.sin(q.yaw) * S.ahead, z: q.z - Math.cos(q.yaw) * S.ahead, y: q.y, yaw: q.yaw }); });
  P.laid = P.mines.map((p) => efcCall('mines:lay', { x: p.x, z: p.z, y: p.y, yaw: Math.random() * TAU })).filter((id) => id !== null);
  EFC_ALLY.on.forEach((b, i) => { // in place already: no order is called out
    const q = P.spots[i + 1] || Object.assign(b.pos.clone(), { yaw: P.spots[0].yaw });
    b.efcAlly.order = { type: 'cover', at: q.clone(), yaw: q.yaw, target: null, to: null, t: MATCH.time }; b.efcPrepOrder = b.efcAlly.order; b.efcAlly.slot = q.clone(); efcAllyRoam(b); b.goal = null; b.path = null;
  });
});
/* Two hours of digging in: until it is sprung, whoever keeps low behind his bags is hard to make out, unless they come close */
function efcPrepHidden(e) {
  const S = EFC_PREP; if (!S.on || S.phase === 'sprung' || efcAllyHot() || !(e.isPlayer ? e.crouch : e.efcAlly) || e.lastShotT > e.spawnAt) return false;
  return S.plan.spots.some((q) => hyp(q.x - e.pos.x, q.z - e.pos.z) < 1.6);
}
const efcPrepSee0 = efcAiSee;
efcAiSee = function (b, e) { const k = efcPrepSee0(b, e); return b.squad === 'w' && efcPrepHidden(e) && hyp(b.pos.x - e.pos.x, b.pos.z - e.pos.z) > EFC_PREP.close ? k * EFC_PREP.hide : k; };
const efcPrepMk0 = efcMkThreat;
efcMkThreat = function (b, M) { const e = efcPrepMk0(b, M); return e && efcPrepHidden(e) ? null : e; }; // the rooftop Marksman too
/* The party on its way: to the mouth of the stretch, then across it. Anything that puts a Warden on his guard ends the walk */
/* They fight from behind their bags: no other cover, no flanking, no chase, until you give another order or he has to pick you up */
const efcPrepDecide0 = decideTactic;
decideTactic = function (b, now) {
  if (EFC_PREP.on && b.efcAlly && b.efcAlly.order === b.efcPrepOrder && EFC_ALLY.rescuer !== b) { efcAllyRoam(b); return; }
  efcPrepDecide0(b, now);
};
/* An ally still behind his bags takes less, as in the town defence (98d); one who has left them does not */
efcOn('damage', (dmg, v, a) => {
  const S = EFC_PREP; if (!S.on || !v || !v.efcAlly || !a || a === v || !a.pos || hyp(a.pos.x - v.pos.x, a.pos.z - v.pos.z) < 5) return undefined;
  return S.plan.spots.some((q) => hyp(q.x - v.pos.x, q.z - v.pos.z) < 1.6) ? dmg * (S.plan.end || EFC_PAT.on ? S.tough : S.toughRoad) : undefined;
});
const _prepV = new V3();
function efcPrepCalm(b, now) { return now >= (b.warnT || 0) && now - (b.lastSeenT ?? -99) > 20 && now - (b.lastHitT ?? -99) > 20 && !b.visible; }
const efcPrepGoal0 = efcWardenGoal;
efcWardenGoal = function (b, now) {
  const S = EFC_PREP, P = S.plan; if (!S.on || S.phase !== 'march' || !b.efcMarch) return efcPrepGoal0(b, now);
  if (!efcPrepCalm(b, now)) { b.efcMarch = 0; return efcPrepGoal0(b, now); }
  let to = b.efcMarch === 1 ? P.from : P.end;
  if (hyp(b.pos.x - to.x, b.pos.z - to.z) < 3.2) { if (b.efcMarch === 2) { b.efcMarch = 0; return efcPrepGoal0(b, now); } b.efcMarch = 2; to = P.end; }
  const i = S.men.indexOf(b), o = ((i % 3) - 1) * 1.5, id = navNode(to.x - P.dir[1] * o, to.y, to.z + P.dir[0] * o), g = id >= 0 ? new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]) : to.clone();
  g.hold = true; g.holdFor = b.efcMarch === 2 ? 4 : 0.1; g.walk = true; g.efc = 'patrol'; g.look = { x: g.x + P.dir[0] * 20, z: g.z + P.dir[1] * 20 };
  return g;
};
efcOn('tick', () => {
  const S = EFC_PREP; if (!S.on || !efcRaidLive()) return;
  const now = MATCH.time;
  if (S.phase === 'wait' && now >= S.goAt && (efcAllyHot() || !S.men.some((b) => b.alive && !b.off && efcPrepCalm(b, now)))) S.phase = 'sprung'; // you went to them, or they found you: nobody comes walking
  else if (S.phase === 'wait' && now >= S.goAt) {
    S.phase = 'march'; hudMsg('They are on their way. Let them walk onto the mines.', 'ally', 5);
    S.men.forEach((b) => { if (b.alive && !b.off && efcPrepCalm(b, now)) { b.efcMarch = 1; b.efcPatrol = null; b.holdT = 0; b.goal = null; b.path = null; } });
  } else if (S.phase === 'march' && (efcAllyHot() || S.men.every((b) => !b.alive || !b.efcMarch))) S.phase = 'sprung';
});
efcOn('mine:blown', (m) => {
  const S = EFC_PREP; if (!S.on || S.phase !== 'march') return;
  S.phase = 'sprung';
  for (const b of S.men) if (b.alive && b.pos.distanceTo(m.p) < 45) { b.efcMarch = 0; b.warnT = MATCH.time + 60; b.holdT = 0; b.goal = null; b.path = null; botLookAt(b, m.p, MATCH.time, 1.2); }
});
function efcPrepClear() {
  const S = EFC_PREP; efcPrepWallsClear();
  for (const b of S.men) b.efcMarch = 0;
  for (const b of EFC_ALLY.on) b.efcPrepOrder = undefined;
  Object.assign(S, { plan: undefined, on: false, phase: 'off', post: null, men: [] });
}
efcOn('match:left', efcPrepClear);

/* ---------- What you are told ---------- */
const efcPrepBrief0 = efcLoyaBrief;
efcLoyaBrief = function (op) {
  if (!op || !op.prepared || op.defend || op !== EFC_LOYA_RAID.op || !EFC_PREP.plan) return efcPrepBrief0(op);
  return EFC_PREP.plan.end ? 'Ambush the hunting party' : 'You are dug in above the road. Take the RPG and stop the column';
};
/* Until it is sprung the mark on the HUD is the mines, not the post the party has left */
const efcPrepMark0 = efcObjMark;
efcObjMark = function () {
  efcPrepMark0();
  const S = EFC_PREP, el = EFC_OBJ.mark, me = PL.ent; if (!el || !S.on || (S.phase !== 'wait' && S.phase !== 'march') || !me.alive) return;
  const K = S.plan.K; _prepV.set(K.x, K.y + 0.9, K.z).project(camera);
  const on = _prepV.z < 1 && Math.abs(_prepV.x) < 0.97 && Math.abs(_prepV.y) < 0.95; el.style.display = on ? 'block' : 'none'; if (!on) return;
  el.textContent = `Your mines ${Math.round(hyp(K.x - me.pos.x, K.z - me.pos.z))} m`; el.style.transform = `translate(calc(${((_prepV.x + 1) * 50).toFixed(2)}vw - 50%), calc(${((1 - _prepV.y) * 50).toFixed(2)}vh - 50%))`;
};
efcProvide('prepared:state', () => { const S = EFC_PREP; return S.on ? { phase: S.phase, walls: S.walls.length, mines: S.plan.laid.length, men: S.men.length, K: S.plan.K, ms: S.foundMs } : null; });
