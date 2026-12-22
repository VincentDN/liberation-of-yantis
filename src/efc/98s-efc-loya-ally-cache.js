/* LoYa W92: an ally can carry the supply cache (91f), so that one bad fall does not lose the raid (22 Dec 2026). Partisan's 'extract' with
   `carry` (island/convoy/objectives.js): the item has to be in a living rebel's hands, whoever that is; a casualty drops what he carried.
   - On your order: Move there, given on the cache wherever it lies. The nearest of those you told fetches it and falls in behind you again.
     To hand over your own, put it down first.
   - When you go down with it: the nearest ally who is not busy picking you up takes it, else the one who has just picked you up. Then he
     goes back to what you had told him.
   - He falls and it lies beside him, marked again. Get out while he is on his feet and it is home, as he is.
   He fights as before and pays nothing for the weight. Service 'cache:state' has `by`, his name. Tests: EFC_ALLY.log has 'cache'. */
const EFC_CC = {
  by: null, job: null, want: false, out: true, next: 0, // who has it; { b, order, back, t, work }; it fell with you; does leaving now count
  near: 2.5, reach: 2.6, dur: 2, late: 45, // m from the crosshair to the cache, m from his place to it, s of work, s before he gives up
};
function efcCcHolder() { const b = EFC_CC.by; return EFC_CACHE.on && b && b.alive && !b.off ? b : null; }
function efcCcClear() { Object.assign(EFC_CC, { by: null, job: null, want: false, out: true, next: 0 }); }
/* The cache on the ground or in a crate at p, or null */
function efcCcAt(p) {
  const w = EFC_CACHE.on && !efcCcHolder() && p ? efcCacheWorld() : null;
  return w && hyp(w.x - p.x, w.z - p.z) < EFC_CC.near && Math.abs(w.y - p.y) < 2 ? w : null;
}
/* b goes for it at w; back: the order he returns to */
function efcCcGo(b, w, back) {
  const way = findPath(b.pos, w), end = way && way[way.length - 1]; if (!end || hyp(end.x - w.x, end.z - w.z) > EFC_CC.reach || Math.abs(end.y - w.y) > 1.5) return false; // (91f chose its crate by the same walk)
  const at = new V3(end.x, end.y, end.z);
  const A = b.efcAlly, order = { type: 'move', at, yaw: b.yaw, target: null, to: null, t: MATCH.time };
  if (A.ac) A.ac.task = null;
  A.order = order; A.slot = at; A.near = 0.8; A.failT = -99; A.stuck = 0; efcAllyRoam(b); b.holdT = 0; b.goal = null; b.path = null; b.forceDecide = true; EFC_ALLY.next = 0;
  EFC_CC.job = { b, order, back, t: MATCH.time, work: 0 }; return true;
}
function efcCcEnd() {
  const J = EFC_CC.job; EFC_CC.job = null; if (!J || !J.b.alive) return;
  const A = J.b.efcAlly; A.near = undefined; if (A.order !== J.order) return; // (told something else since)
  A.order = J.back; if (J.back.type !== 'follow') A.slot = J.back.at || J.b.pos.clone();
  J.b.holdT = 0; J.b.goal = null; J.b.path = null; J.b.forceDecide = true; EFC_ALLY.next = 0;
}
/* Out of the crate and onto his back */
function efcCcTake(b, w) {
  const taken = efcCall('grid:take', w.grid, w.items.findIndex((i) => i.id === EFC_CACHE.item)); if (!taken) return;
  if (w.kind === 'drop' && !taken.grid.entries.length) efcNetToAll('w:del', { id: w.id }); else efcWorldSendGrid(w, taken.grid);
  EFC_CC.by = b; EFC_CC.want = false; efcHear('cacheUp', b.pos); efcAllyLog('cache', { who: b.name });
  hudMsg(`${b.name} has the supply cache. Get out together`, 'ally', 4); efcObjDraw();
}
efcOn('died', (v) => {
  if (!v || EFC_CC.by !== v) return; EFC_CC.by = null; if (!EFC_CACHE.on || !efcRaidLive()) return;
  const it = efcItemNorm({ id: EFC_CACHE.item, n: 1 }); if (efcWorldSpawn('drop', v.pos, [it], '') === null) efcWorldSpawn('drop', PL.ent.pos, [it], '');
  efcHear('cacheDown', v.pos); hudMsg(`${v.name} is down. The supply cache is on the ground`, 'enemy', 4); efcObjDraw();
  if (PL.ent.efcDowned) EFC_CC.want = true;
});
/* You go down: 91f has put it beside you by now */
efcOn('downed', (e, on) => { if (on && e === PL.ent && efcRaidLive()) { const w = efcCcAt(e.pos); EFC_CC.want = !!w && w.kind === 'drop'; } });

efcOn('tick', (dt) => {
  const S = EFC_CC, J = S.job, now = MATCH.time; if (!EFC_CACHE.on || !efcRaidLive()) return;
  if (S.want && EFC_CACHE.had) S.want = false; // you have it again
  if (J) {
    const b = J.b, w = efcCacheWorld();
    if (!b.alive || b.off || b.efcAlly.order !== J.order || !w || EFC_ALLY.rescuer === b || now - J.t > S.late) {
      if (b.alive && w && now - J.t > S.late) { hudMsg(`${b.name} cannot get to the supply cache`, 'none', 3); S.want = false; }
      efcCcEnd(); return;
    }
    if (hyp(b.pos.x - J.order.at.x, b.pos.z - J.order.at.z) > 1 || Math.abs(b.pos.y - w.y) > 1.5 || (b.visible && b.target && b.target.alive) || now - b.lastHitT < 0.5) { J.work = 0; return; }
    if ((J.work += dt) >= S.dur) { efcCcTake(b, w); efcCcEnd(); }
    return;
  }
  if (!S.want || now < S.next) return; S.next = now + 0.5;
  const w = efcCacheWorld(), L = EFC_ALLY.on.filter((b) => b.alive && !b.off && b !== EFC_ALLY.rescuer && !(b.efcAlly.ac && b.efcAlly.ac.task && b.efcAlly.ac.task.work > 0)); if (!w || !L.length) return;
  const b = efcCcNearest(L, w), O = b.efcAlly.order; if (!efcCcGo(b, w, O.type === 'attack' ? { type: 'follow' } : O)) S.want = false;
});
function efcCcNearest(L, w) { return L.slice().sort((a, b) => hyp(a.pos.x - w.x, a.pos.z - w.z) - hyp(b.pos.x - w.x, b.pos.z - w.z))[0]; }
/* He kneels to lift it */
const efcCcPace0 = efcWardenPace;
efcWardenPace = function (b, ...a) { const r = efcCcPace0(b, ...a), J = EFC_CC.job; if (J && J.b === b && J.work > 0) { b.wantCrouch = true; return false; } return r; };

/* ---------- Your order ---------- */
const efcCcOrder0 = efcAllyOrder;
efcAllyOrder = function (o, list) {
  const n = efcCcOrder0(o, list); if (EFC_CC.job && EFC_CC.job.b.efcAlly.order !== EFC_CC.job.order) efcCcEnd();
  const w = o.type === 'move' ? efcCcAt(o.at) : null, L = w ? (list || EFC_ALLY.on).filter((b) => b.alive && !b.off) : [];
  if (L.length) { EFC_CC.job = null; const b = efcCcNearest(L, w); if (!efcCcGo(b, w, { type: 'follow' })) hudMsg(`${b.name} cannot get to the supply cache`, 'none', 3); }
  return n;
};
const efcCcPick0 = efcOrdPick;
efcOrdPick = function (i) {
  const O = EFC_ORD, was = O.pick; efcCcPick0(i);
  if (i !== was && i >= 0 && O.ctx && EFC_ORD_LIST[i][0] === 'move' && efcCcAt(O.ctx.at)) $('efcOrdersTo').innerHTML += '<br>Takes the supply cache';
};

/* ---------- What it counts for ---------- */
const efcCcSupplied0 = efcObjSupplied, efcCcLines0 = efcObjLines, efcCcResult0 = efcLoyaResultOf;
efcObjSupplied = function (items) { return efcCcSupplied0(items) || (EFC_CC.out && !!efcCcHolder()); };
efcObjLines = function () {
  const L = efcCcLines0(), b = efcCcHolder(); return b && L.length ? [['Take their supply cache', true], [`Get out with ${b.name}, who carries it`, false], ...L.slice(1)] : L; // (the first line is 91f's, the rest optional ones)
};
efcLoyaResultOf = function (S) {
  const b = efcCcHolder(); EFC_CC.out = !!S && S.result === 'extracted'; // (only getting out brings it home)
  let r; try { r = efcCcResult0(S); } finally { EFC_CC.out = true; }
  if (b && S && S.result === 'extracted' && r.items && r.spoils) { r.items.push(EFC_CACHE.item); r.spoils.push(...efcCacheSpoils()); }
  return r;
};
{ const base = EFC.services['cache:state']; efcProvide('cache:state', () => { const b = efcCcHolder(); return Object.assign(base(), { by: b ? b.name : null }); }); }
efcOn('raid:begin', efcCcClear);
efcOn('match:left', efcCcClear);
