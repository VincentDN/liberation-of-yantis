/* LoYa: a patrol met on the move (GREATEST.md W69). The island's Orion garrison patrol (SOURCES 'orion-patrol', island/shared/campaign/contacts.js)
   used to be fought at the river checkpoint, standing there like a garrison. Now op.patrol brings it to the forest road (94g), without a convoy:
   - the Wardens who would crew the column, up to EFC_PAT.most, are one patrol. They walk the road in two files, one along each side, from the
     end farthest from you to the other, wait there until everybody is in, turn round and walk back, until something puts them on guard;
   - then they fight as any post does, on the ground where it started: their post goes with them. Left alone long enough, they walk on;
   - the lookout and the woodcutters' yard keep their men. No trucks, so nothing lies by the road: what the patrol carries is the loot;
   - the operation is won as any other (91e): the patrol fallen, or half of it down, the rest gone and the ground held.
   Prepared for (W87, op.prepared), you wait in a firing line (99) and the patrol walks onto the mines across its road.
   Until the first contact the HUD mark is the road, never where the patrol is: finding it is yours to do.
   The march is the prepared ambush's (99, efcPrepGoal0), on a beat instead of one way. Host only (LoYa is solo). Service 'patrol:state'. */
const EFC_PAT = {
  map: 'forest', post: 1, most: 10, // the post the patrol is (the road's: 91e's target), the most men in it
  ends: [-56, 24], side: 1.7, file: 4.2, leg: 9, // x where the front man turns (short of the felled trees), m from the middle of the road, between two men, between two goals
  unseen: 34, // m round your hut that no roof with a Marksman on it overlooks
  wait: 7, slow: 25, again: 30, // s at an end, s the others wait for a straggler, s of calm before they walk on
  dug: { at: [6, 0], dir: [1, 0], see: [[-6, 0]], mines: [[6, -2.2], [6, 0], [6, 2.2]], near: 18, far: 34, best: 24, past: 4 }, // a prepared ambush (99): the mines, across both files, the stretch the line sees, and the x it keeps beyond, so that they reach the mines before they pass it
  on: false, phase: 'off', dir: 1, men: [], P: null, turnAt: 0, endT: 0, calmT: 0, next: 0, t0: 0,
};
function efcPatrolOp() { const op = EFC_LOYA_RAID.op || (EFC.loya && EFC.loya.op); return op && op.patrol && !op.quick && !op.defend ? op : null; }
function efcPatHere() { return !!efcPatrolOp() && efcRaidMode() && MAPL.id === EFC_PAT.map && efcIsHost() && !MATCH.online && !EFC_RECOVERY.used; }

/* A man's place: his file, and how far behind the front man he walks. Turning round, the last pair becomes the first */
function efcPatBack(i) { const S = EFC_PAT, row = Math.floor(i / 2), rows = Math.ceil(S.men.length / 2); return (S.dir === S.first ? row : rows - 1 - row) * S.file; }
function efcPatAt(x, i) { const S = EFC_PAT, id = navNode(x, 0, (i % 2 ? 1 : -1) * S.side); return id >= 0 ? new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]) : new V3(x, gy0(x, 0), 0); }

/* The road's own garrison is small, since a convoy brings turrets; a patrol comes with every man this raid can put out at once (91e) */
const efcPatGarrison0 = EFC.services['raid:garrison'];
efcProvide('raid:garrison', (n) => { const m = efcPatGarrison0(n), op = efcPatHere() && efcPatrolOp(); return op ? Math.max(m, Math.min(efcObjBots() - efcObjKept(), op.men > 0 ? op.men : 99)) : m; });

/* The garrison is dealt: the men of the road's three posts are the patrol, in file at the end of the road that is farther from you */
efcOn('raid:placed', () => {
  const S = EFC_PAT; efcPatClear(); if (!efcPatHere()) return;
  const W = EFC.wd, T = W.posts[S.post], u = W.used[0] || { x: 60, z: 24 }; if (!T) return;
  for (const p of W.posts.slice(0, 3)) for (const b of p.members.slice()) {
    if (p === T || b.efcMarksman) continue;
    p.members.splice(p.members.indexOf(b), 1); p.n--;
    const to = T.members.length < S.most ? T : W.posts[3 + (b.id % 2)] || T; to.members.push(b); to.n++; b.efcPost = to.i; b.efcElite = to.elite;
  }
  S.men = T.members.slice(); S.P = T; T.patrolT = Infinity; // (nobody leaves it for another post)
  S.dir = S.first = u.x > (S.ends[0] + S.ends[1]) / 2 ? 1 : -1;
  const len = efcPatBack(S.men.length - 1), x0 = S.dir > 0 ? S.ends[0] + len : S.ends[1] - len;
  S.men.forEach((b, i) => {
    const v = efcPatAt(x0 - S.dir * efcPatBack(i), i); v.yaw = Math.atan2(-S.dir, 0);
    b.efcSpot = v; b.efcStarted = true; b.efcBeat = 1;
  });
  efcPatPost(true);
});
/* The Marksman (82) takes no perch from which he sees the way from your hut down to the road (W125): his 70 damage used to be the first thing you knew of the
   raid. On your side of the road, within EFC_PAT.unseen m of the hut, nobody on a roof sees you; farther on he may */
const efcPatRoofs0 = efcMkRoofs;
// eslint-disable-next-line no-global-assign
efcMkRoofs = function () {
  const L = efcPatRoofs0(), u = efcPatHere() && EFC.wd.used && EFC.wd.used[0]; if (!u || !L.length) return L;
  const S = EFC_PAT; if (S.roofsOf === L && S.roofsU === u) return S.roofs;
  const at = [], eye = new V3(), R = S.unseen; for (let x = -R; x <= R; x += 4) for (let z = -R; z <= R; z += 4) { const px = u.x + x, pz = u.z + z; if (hyp(x, z) <= R && pz * u.z > 0 && navNode(px, gy0(px, pz), pz) >= 0) at.push(new V3(px, gy0(px, pz) + 1.3, pz)); }
  const blind = (p) => { eye.set(p.x, p.y + 1.6, p.z); return at.filter((q) => lineClear(eye, q) && !smokeBlocks(eye, q)).length <= at.length * 0.02; };
  const out = L.map((r) => ({ ...r, perches: r.perches.filter(blind) })).filter((r) => r.perches.length);
  Object.assign(S, { roofsOf: L, roofsU: u, roofs: out.length ? out : L }); return S.roofs;
};
/* The post is where they are */
function efcPatPost(all) {
  const S = EFC_PAT, L = S.men.filter((b) => (all ? b.efcSpot : b.alive && !b.off && !efcCall('break:out', b))).map((b) => (all ? b.efcSpot : b.pos)); if (!L.length) return;
  const x = L.reduce((n, p) => n + p.x, 0) / L.length, z = L.reduce((n, p) => n + p.z, 0) / L.length, id = navNode(x, gy0(x, z), z);
  if (id < 0) return;
  Object.assign(S.P, { x: NAV.nx[id], y: NAV.ny[id], z: NAV.nz[id], r: 14, nodes: null });
}
efcOn('raid:begin', () => {
  const S = EFC_PAT; if (!S.P || !efcPatHere()) return;
  Object.assign(S, { on: true, phase: 'beat', endT: 0, turnAt: 0, calmT: 0, next: 0, t0: MATCH.time });
  for (const c of (efcCall('world:list') || []).slice()) if (Math.abs(c.z) <= 5.6 && c.x > -35 && c.x < 36) efcNetToAll('w:del', { id: c.id }); // the column's crates (97c, efcAmbHoldLoot)
});

/* ---------- The beat ---------- */
/* As in 99; what a man remembers from before the raid began (a spawn sets it) does not count */
function efcPatCalm(b, now) { return efcPrepCalm(b, now) || (!b.visible && now >= (b.warnT || 0) && Math.max(b.lastSeenT ?? -99, b.lastHitT ?? -99) <= EFC_PAT.t0); }
const efcPatGoal0 = efcWardenGoal;
efcWardenGoal = function (b, now) {
  const S = EFC_PAT; if (!S.on || S.phase !== 'beat' || !b.efcBeat) return efcPatGoal0(b, now);
  if (!efcPatCalm(b, now)) { efcPatContact(now); return efcPatGoal0(b, now); }
  const i = S.men.indexOf(b), end = (S.dir > 0 ? S.ends[1] : S.ends[0]) - S.dir * efcPatBack(i), left = (end - b.pos.x) * S.dir;
  if (left < 1.6) b.efcBeat = 2;
  const g = efcPatAt(b.efcBeat === 2 ? end : b.pos.x + S.dir * Math.min(S.leg, left), i), out = (i % 2 ? 1 : -1) * 9; // each file watches its own side
  g.hold = true; g.holdFor = b.efcBeat === 2 ? 3 : 0.05; g.walk = true; g.efc = 'patrol'; g.look = { x: g.x + S.dir * 16, z: g.z + out };
  return g;
};
function efcPatFree(b) { b.goal = null; b.path = null; b.holdT = 0; }
/* Seen, hit or warned: the whole patrol fights here */
function efcPatContact(now) {
  const S = EFC_PAT; if (S.phase !== 'beat') return;
  S.phase = 'fight'; S.calmT = now; S.met = true; efcPatPost();
  for (const b of S.men) if (b.efcBeat) { b.efcBeat = 0; if (b.alive && !b.visible) efcPatFree(b); }
  efcEmit('patrol:contact'); efcObjDraw();
}
efcOn('mine:blown', (m) => { // whoever hears it go off under his own column is on guard
  const S = EFC_PAT; if (!S.on || S.phase !== 'beat') return;
  for (const b of S.men) if (b.alive && b.pos.distanceTo(m.p) < 45) { b.warnT = MATCH.time + 60; efcPatFree(b); botLookAt(b, m.p, MATCH.time, 1.2); }
  efcPatContact(MATCH.time);
});
efcOn('died', (v) => { if (EFC_PAT.on && EFC_PAT.men.includes(v)) efcPatContact(MATCH.time); });
efcOn('tick', () => {
  const S = EFC_PAT; if (!S.on || !efcRaidLive()) return;
  const now = MATCH.time; if (now < S.next) return; S.next = now + 0.5;
  const L = S.men.filter((b) => b.alive && !b.off && !efcCall('break:out', b) && b.efcPost === S.P.i); if (!L.length) return;
  const calm = L.every((b) => efcPatCalm(b, now));
  if (S.phase === 'fight') {
    if (!calm) S.calmT = now;
    else if (now - S.calmT > S.again && !EFC_OBJ.done) { S.phase = 'beat'; S.endT = S.turnAt = 0; for (const b of L) { b.efcBeat = 1; efcPatFree(b); } }
    return;
  }
  if (!calm) { efcPatContact(now); return; }
  efcPatPost();
  const inn = L.filter((b) => b.efcBeat === 2).length;
  if (inn && !S.endT) S.endT = now;
  if (!S.turnAt && inn && (inn === L.length || now - S.endT > S.slow)) S.turnAt = now + S.wait;
  if (S.turnAt && now >= S.turnAt) { S.dir = -S.dir; S.turnAt = S.endT = 0; for (const b of L) { b.efcBeat = 1; efcPatFree(b); } }
});
function efcPatClear() {
  const S = EFC_PAT; for (const b of S.men) b.efcBeat = 0;
  Object.assign(S, { on: false, phase: 'off', men: [], P: null, met: false });
}
efcOn('match:left', efcPatClear);
efcProvide('patrol:state', () => { const S = EFC_PAT; return S.on ? { phase: S.phase, dir: S.dir, men: S.men.length, up: S.men.filter((b) => b.alive).length, met: !!S.met, x: S.P.x, z: S.P.z } : null; });

/* ---------- What you are told ---------- */
const efcPatBrief0 = efcLoyaBrief;
efcLoyaBrief = function (op) { return op && op.patrol && !op.defend && !op.quick ? (efcPatDug(op) ? 'You are dug in above their road. Let the patrol walk onto the mines' : 'Ambush the patrol on the forest road') : efcPatBrief0(op); };
function efcPatDug(op) { return op.prepared && op === EFC_LOYA_RAID.op && !!EFC_PREP.plan; }
{
  const M = MAPS.find((m) => m.id === EFC_PAT.map), tag = M.tag, desc = M.desc;
  Object.defineProperty(M, 'tag', { get: () => (efcPatrolOp() ? 'Patrol ambush' : tag), configurable: true, enumerable: true });
  Object.defineProperty(M, 'desc', { get: () => (efcPatrolOp() ? 'An Occupier patrol walks this road, up and down. Find it, pick your spot and strike first.' : desc), configurable: true, enumerable: true });
}
const _patV = new V3(), efcPatMark0 = efcObjMark;
efcObjMark = function () {
  efcPatMark0();
  const S = EFC_PAT, el = EFC_OBJ.mark, me = PL.ent; if (!el || !S.on || S.met || EFC_OBJ.done) return;
  const dug = EFC_PREP.on, x = dug ? EFC_PREP.plan.K.x : (S.ends[0] + S.ends[1]) / 2, d = hyp(x - me.pos.x, me.pos.z); _patV.set(x, dug ? 0.9 : 2.2, 0).project(camera);
  const on = me.alive && d > 14 && _patV.z < 1 && Math.abs(_patV.x) < 0.97 && Math.abs(_patV.y) < 0.95; el.style.display = on ? 'block' : 'none'; if (!on) return;
  el.textContent = `${dug ? 'Your mines' : 'Their road'} ${Math.round(d)} m`; el.style.transform = `translate(calc(${((_patV.x + 1) * 50).toFixed(2)}vw - 50%), calc(${((1 - _patV.y) * 50).toFixed(2)}vh - 50%))`;
};
