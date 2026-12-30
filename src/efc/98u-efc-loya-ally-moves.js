/* LoYa U20: the last of the class abilities, the ones about moving, hiding and nerve (30 Dec 2026). On the tables of 98e; cooldowns, seconds, paces
   and metres are those of Partisan's battle (island/convoy/abilities.js), and tools/dev/efc/test-loya-ally-moves.mjs checks them. As in 98e the ally picks the
   moment himself.
   - 'Take cover': pinned or just hit, he forgets the fire and dashes to the nearest cover; there suppression builds a fifth slower.
   - 'Bound': on his way to cover or round a flank while somebody else is firing, he sprints faster.
   - 'Assault': when he goes for a hostile, by himself or on an Attack order, five seconds in which no fire slows him.
   - 'Rally', 'Call for help': pinned friends recover at once; the call also gives the worst hurt some health back.
   - 'Drag': you are down where a hostile can see you: the medic first pulls you out of his sight, 10 m at most, then gets you up.
   - 'Disguise', 'Behind the lines', 'Lead in': before the fight, the moment a hostile starts to notice him (for 'Lead in' anybody of the group)
     nobody sees or hears him (the group) for a while. A shot ends it, and so does a hostile within 4 m, as in Partisan.
   - 'Silent kill': an Attack order on somebody who suspects nothing sends him there without a shot; it is the raid's own silent takedown (10-efc-raid-takedown),
     so a mate who sees it calls it in, and he waits a little for that mate to look away. By himself only at one who comes within his reach.
   - 'Return fire': the enemy marksman fires: all of theirs are marked, and he fires back.
   - 'Spoof': hostiles who are looking for you go and look behind their own lines.
   - 'Cut the wires': as the jammer of 98p, but for the radio alone: their drones fly on.
   Partisan's paces are for its own walk; here they are shares of the engine's (EFC_AM.run), which already sprints. A second core (99zx) keeps your body on
   the page: no dragging there. */
const EFC_AM = {
  run: 5.8 / 4.75,          // the engine's run in a fight over its walk (07b): Partisan's mult is over the walk
  pinned: 0.7, hit: 0.5,    // Partisan's suppression at which its men duck (0 to 1); s after a hit
  reach: 12, slow: 0.8,     // m he goes for cover; how fast suppression builds there
  bound: 5, charge: [7, 30], gain: 4, // m left to go that are worth a bound; m to the hostile for an assault, m it has to bring him nearer
  low: 40,                  // health at which somebody is worth a call for help
  see: 0.12, close: 4,      // awareness at which a hostile is about to notice; m within which hiding does not help (Partisan)
  wait: 6, late: 30,        // s he waits for a witness to look away, s for the whole walk
  spoof: 28, trust: 8,      // m behind their middle; s after losing you in which they are still looking
  pull: 1.6, rope: 0.9,     // m/s, m between the medic and you
  hid: new Map(),           // soldier -> { until, t }
  lead: -99,                // the group is hidden until then
  duel: 4,                  // s he stands for a marksman who has just fired
  drag: null, given: 0, next: 0,
};
const _amA = new V3(), _amB = new V3();
function efcAmLive() { return EFC_ALLY.on.length > 0 && efcRaidLive(); }
function efcAmHas(b, n) { return !!(b.efcAlly && b.efcAlly.id) && efcAcOf(b).has.has(n); }
/* Nothing else in his hands */
function efcAmIdle(b, K) { return !K.task && !K.burst && !K.tube && !K.lob && !K.pilot && EFC_ALLY.rescuer !== b; }
function efcAmMates(b, r) { return EFC_ALLY.on.filter((o) => o.alive && !o.off && hyp(o.pos.x - b.pos.x, o.pos.z - b.pos.z) <= r); }
function efcAmPinned(b) { return (b.suppr || 0) > EFC_AM.pinned * EFC_AC.SUPP; }

/* ---------- Dashes: cover, bounds, assaults ---------- */
function efcAmDash(b, name) { const S = EFC_AC.act[name], K = efcAcOf(b); efcAcUse(b, name); K.dash = { until: MATCH.time + S.dash, k: S.mult / EFC_AM.run, charge: name === 'Assault' }; b.suppr = 0; }
function efcAmDashing(b) { const K = b.efcAlly && b.efcAlly.ac; return K && K.dash && MATCH.time < K.dash.until ? K.dash : null; }
const efcAmMove0 = ctlMove;
ctlMove = function (ent, dt) {
  const D = efcAmDashing(ent); if (!D || !ent.input.sprint) return efcAmMove0(ent, dt);
  const def = armsW(ent).def, move = def.move; def.move = move * D.k; // (as in 98p: never a stand-in gun)
  try { return efcAmMove0(ent, dt); } finally { def.move = move; }
};
function efcAmCover(b, K, now) {
  if (!efcAcReady(b, 'Take cover') || now < (K.lookC || 0) || !b.onGround || !(efcAmPinned(b) || now - b.lastHitT < EFC_AM.hit) || !efcAllyFree(b) || !efcAmIdle(b, K) || (b.tactic === 'cover' && b.atCover)) return;
  K.lookC = now + 0.5;
  const T = b.target, vis = b.visible && T && T.alive; if (!vis && now - b.lastSeenT > 8) return;
  const eye = vis ? entEye(T, _amA) : _amA.set(b.lastKnown.x, b.lastKnown.y + 1.6, b.lastKnown.z), O = b.efcAlly.order, c = efcAllyAnchor(b);
  const C = findCover(b, eye, EFC_AM.reach), leash = O.type === 'attack' ? 1e9 : O.type === 'follow' ? EFC_ALLY.leash.follow : EFC_ALLY.leash.hold;
  if (!C || hyp(C.x - c.x, C.z - c.z) > leash || !setCover(b, C)) return;
  efcAmDash(b, 'Take cover'); b.holdT = 0; b.decideT = Math.max(b.decideT, EFC_AC.act['Take cover'].dash); K.duck = b.suppr; // (he thinks again when he is there)
}
/* Under cover he took this way, fire wears on him a fifth less */
function efcAmDuck(b, K) {
  if (K.duck === undefined) return; if (b.tactic !== 'cover') { K.duck = undefined; return; }
  if (b.suppr > K.duck) b.suppr = K.duck + (b.suppr - K.duck) * EFC_AM.slow; K.duck = b.suppr;
}
function efcAmBound(b, K, now) {
  if (!b.sprinting || !efcAcReady(b, 'Bound') || !efcAllyHot() || efcAmDashing(b) || !efcAmIdle(b, K)) return;
  const to = b.tactic === 'cover' && !b.atCover ? b.cover : b.tactic === 'flank' ? b.flankPt : null; if (!to || hyp(to.x - b.pos.x, to.z - b.pos.z) < EFC_AM.bound) return;
  if (now - PL.ent.lastShotT < 2 || EFC_ALLY.on.some((o) => o !== b && o.alive && now - o.lastShotT < 2)) efcAmDash(b, 'Bound');
}
/* Going for somebody: the engine has decided to push, or you sent him */
const efcAmDecide0 = decideTactic;
decideTactic = function (b, now) {
  const K = b.efcAlly && b.efcAlly.ac, D = K && efcAmDashing(b), T = b.target;
  const far = K && T ? hyp(b.lastKnown.x - b.pos.x, b.lastKnown.z - b.pos.z) : 0;
  if (K && K.back && now < K.back.until && K.back.e === T && T.alive && efcAllyFree(b) && !b.arms.reload && lineClear(entEye(b, _amA), entChest(T, _amB))) { releaseCover(b); b.atCover = false; b.tactic = 'fight'; return; } // eye to eye with the marksman
  if (D && D.charge) { if (T && T.alive && far > EFC_AM.charge[0] && efcAllyFree(b) && efcAmIdle(b, K)) { efcAmCharge(b); return; } K.dash = null; }
  efcAmDecide0(b, now);
  if (!K || !T || !T.alive || b.health < 50 || far < EFC_AM.charge[0] || far > EFC_AM.charge[1] || !efcAmHas(b, 'Assault') || !efcAcReady(b, 'Assault') || !efcAllyFree(b) || !efcAmIdle(b, K)) return;
  if (b.visible && far < b.weapon.ai.ideal + EFC_AM.gain) return; // (with this gun he is close enough: the engine stops there)
  if (b.arms.reload || (b.tactic !== 'push' && b.efcAlly.order.type !== 'attack')) return;
  efcAmDash(b, 'Assault'); efcAmNerve(b, EFC_AC.act.Assault.rally); efcAmCharge(b);
};
function efcAmCharge(b) { releaseCover(b); b.atCover = false; b.tactic = 'push'; b.rush = true; b.holdT = 0; /* (a man who holds aims, and walks) */ setPath(b, b.visible ? b.target.pos : b.lastKnown); }

/* ---------- Nerve ---------- */
function efcAmNerve(b, r) { for (const o of efcAmMates(b, r)) { o.suppr = 0; const K = o.efcAlly.ac; if (K && K.duck !== undefined) K.duck = 0; } if (hyp(PL.ent.pos.x - b.pos.x, PL.ent.pos.z - b.pos.z) <= r) PL.suppress = 0; }
function efcAmRally(b, K) {
  if (efcAcReady(b, 'Rally') && efcAmMates(b, EFC_AC.act.Rally.rally).some((o) => o !== b && efcAmPinned(o))) { efcAcUse(b, 'Rally'); efcAmNerve(b, EFC_AC.act.Rally.rally); }
  if (!efcAcReady(b, 'Call for help') || !efcAllyHot() || K.task || EFC_ALLY.rescuer === b) return;
  const S = EFC_AC.act['Call for help'], me = PL.ent, near = efcAmMates(b, S.rally), hurt = near.slice();
  if (me.alive && !me.efcDowned && hyp(me.pos.x - b.pos.x, me.pos.z - b.pos.z) <= S.rally) hurt.push(me);
  const e = hurt.sort((x, y) => x.health - y.health)[0]; if (e.health >= EFC_AM.low && near.filter(efcAmPinned).length < 2) return;
  efcAcUse(b, 'Call for help'); efcAmNerve(b, S.rally); if (e.health < efcAcMax(e)) efcAcGive(e, S.amount);
}

/* ---------- Unseen ---------- */
function efcAmHidden(e) { const H = EFC_AM.hid.get(e); return !!H && MATCH.time < H.until; }
const efcAmGrace0 = efcWardenGrace;
efcWardenGrace = function (e) { return efcAmHidden(e) || efcAmGrace0(e); };
function efcAmFoeNear(e) { return entities.some((o) => efcArFoe(o) && hyp(o.pos.x - e.pos.x, o.pos.z - e.pos.z) <= EFC_AM.close && Math.abs(o.pos.y - e.pos.y) < 3 && lineClear(entEye(o, _amA), entChest(e, _amB))); }
/* Is a hostile who does not see him yet starting to? */
function efcAmNoticed(e) { return entities.some((o) => efcArFoe(o) && !o.visible && o.aw && (o.aw.get(e) || 0) > EFC_AM.see); }
function efcAmHideTick(now) {
  const A = EFC_AM; if (now < A.lead && efcAllyHot()) { A.lead = -99; for (const [e, H] of A.hid) if (H.lead) A.hid.delete(e); }
  for (const [e, H] of A.hid) if (!e.alive || e.off || now >= H.until || e.lastShotT > H.t || efcAmFoeNear(e)) A.hid.delete(e);
  if (efcAllyHot()) return;
  const group = [PL.ent, ...EFC_ALLY.on].filter((e) => e.alive && !e.off), seen = group.filter((e) => !efcAmHidden(e) && efcAmNoticed(e) && !efcAmFoeNear(e)); if (!seen.length) return;
  for (const b of EFC_ALLY.on) {
    if (!b.alive || b.off) continue;
    const own = seen.includes(b) && ['Disguise', 'Behind the lines'].find((n) => efcAcReady(b, n));
    if (own) { efcAcUse(b, own); A.hid.set(b, { until: now + EFC_AC.act[own].hide, t: b.lastShotT }); seen.splice(seen.indexOf(b), 1); }
    if (!seen.length) return; if (!efcAcReady(b, 'Lead in')) continue;
    efcAcUse(b, 'Lead in'); A.lead = now + EFC_AC.act['Lead in'].hide;
    for (const e of group) if (!efcAmFoeNear(e)) A.hid.set(e, { until: Math.max(A.lead, A.hid.get(e)?.until || 0), t: e.lastShotT, lead: true });
    hudMsg('They do not notice you for 12 seconds', 'ally', 3); return;
  }
}

/* ---------- The silent kill ---------- */
function efcAmUnaware(v) {
  if (!v || !efcArFoe(v) || v.efcMarksman || v.inMecha || v.visible || MATCH.time - (v.lastSeenT ?? -99) < 10 || MATCH.time < (v.warnT || 0)) return false;
  return ![PL.ent, ...EFC_ALLY.on].some((e) => e.alive && (v.aw.get(e) || 0) >= 0.9);
}
function efcAmStalk(b) { const Q = b.efcAlly && b.efcAlly.ac && b.efcAlly.ac.task; return Q && Q.name === 'Silent kill' ? Q : null; }
function efcAmBehind(v, d) { return new V3(v.pos.x + Math.sin(v.yaw) * d, v.pos.y, v.pos.z + Math.cos(v.yaw) * d); }
function efcAmStab(b, v) {
  const now = MATCH.time, w = efcTakedownWitness(v), mates = w ? [] : efcTakedownSnap(v), d = new V3(v.pos.x - b.pos.x, 0, v.pos.z - b.pos.z).normalize();
  efcAcUse(b, 'Silent kill'); b.yaw = b.lookYaw = Math.atan2(-d.x, -d.z); v.efcSilentT = w ? undefined : now;
  sfxFlesh(entChest(v, new V3()), false, false); killEnt(v, b, 'Knife', false, d);
  for (const m of mates) { const o = m.o; for (const k in m) if (k !== 'o') o[k] = m[k]; } // nobody turned his head (as in 10-efc-raid-takedown)
  if (!w) v.grudge = null;
  efcAllyLog('stab', { who: b.name, whom: v.name, silent: !w });
}
function efcAmStalkEnd(b, K, now) { K.task = null; K.lookK = now + 3; const A = b.efcAlly, O = A.order; A.near = undefined; A.slot = O.type !== 'follow' && O.at ? O.at.clone() : null; b.holdT = 0; b.goal = null; b.path = null; b.forceDecide = true; EFC_ALLY.next = 0; }
function efcAmKillTick(b, K, now) {
  const Q = efcAmStalk(b), O = b.efcAlly.order, S = EFC_AC.act['Silent kill'];
  if (!Q) {
    if (K.task || now < (K.lookK || 0) || !efcAcReady(b, 'Silent kill') || !efcAmIdle(b, K)) return; K.lookK = now + 0.2;
    const v = O.type === 'attack' && O.target ? O.target : efcAllyHot() ? null : entities.find((e) => efcArFoe(e) && hyp(e.pos.x - b.pos.x, e.pos.z - b.pos.z) <= S.kill && Math.abs(e.pos.y - b.pos.y) < 1.2 && efcAmUnaware(e) && !efcTakedownWitness(e));
    if (!v || !efcAmUnaware(v)) return;
    delete O.settled; K.task = { e: v, name: 'Silent kill', work: 0, t: now, at: 0 }; efcAwGo(b, efcAmBehind(v, 0.9), 0.6); return;
  }
  const v = Q.e; if (!efcAmUnaware(v) || now - b.lastHitT < 0.5 || now - Q.t > EFC_AM.late || PL.ent.efcDowned) { efcAmStalkEnd(b, K, now); return; }
  const d = hyp(v.pos.x - b.pos.x, v.pos.z - b.pos.z); if (now >= (Q.look || 0)) { Q.look = now + 0.25; b.efcAlly.slot = efcAmBehind(v, 0.9); }
  if (d > S.kill || Math.abs(v.pos.y - b.pos.y) > 1.2 || !lineClear(entEye(b, _amA), entChest(v, _amB))) { Q.at = 0; return; }
  Q.at = Q.at || now; if (d > 1.5 && now - Q.at < 2) return; // the last steps
  if (now - Q.at < EFC_AM.wait && efcTakedownWitness(v)) return;
  efcAmStab(b, v); if (O.type === 'attack') { b.efcAlly.order = { type: 'follow' }; efcAllyLog('attackDone', { who: b.efcAlly.name }); } efcAmStalkEnd(b, K, now);
}
/* No shot on the way, no running, and low for the last of it */
const efcAmFree0 = efcAllyFree;
efcAllyFree = function (b) { return !efcAmStalk(b) && efcAmFree0(b); };
const efcAmPace0 = efcWardenPace;
efcWardenPace = function (b, now, vis, sprint) {
  const r = efcAmPace0(b, now, vis, sprint), Q = efcAmStalk(b); if (!Q) return r;
  if (Q.e.pos.distanceTo(b.pos) < 12) b.wantCrouch = true; b.efcSprint0 = false; return false;
};
const efcAmOrder0 = efcAllyOrder;
efcAllyOrder = function (o, list) { for (const b of list || EFC_ALLY.on) if (efcAmStalk(b)) { b.efcAlly.ac.task = null; b.efcAlly.ac.lookK = 0; b.efcAlly.near = undefined; } return efcAmOrder0(o, list); }; // the new order comes first
const efcAmPick0 = efcOrdPick;
efcOrdPick = function (i) {
  const O = EFC_ORD, was = O.pick; efcAmPick0(i); if (i === was || i < 0 || !O.ctx || EFC_ORD_LIST[i][0] !== 'attack' || !O.ctx.foe || !efcAmUnaware(O.ctx.foe)) return;
  const L = (O.ctx.one ? [O.ctx.one] : efcOrdAllies()).filter((b) => efcAmHas(b, 'Silent kill')); if (L.length) $('efcOrdersTo').innerHTML += '<br>' + (O.ctx.one || efcOrdAllies().length === 1 ? 'Kills without a sound' : `${esc(L[0].efcAlly.name)} kills without a sound`);
};

/* ---------- Return fire and the false callout ---------- */
function efcAmBackTick(now) {
  const W = entities.filter((e) => e.efcMarksman && efcArFoe(e)), e = W.find((m) => now - m.lastShotT < 1 && m.lastShotT >= 0); if (!e) return;
  const b = EFC_ALLY.on.find((o) => o.alive && !o.off && efcAcReady(o, 'Return fire') && efcAmIdle(o, efcAcOf(o))); if (!b) return;
  efcAcUse(b, 'Return fire'); efcAllyHeat('marksman'); for (const m of W) EFC_AR.marks.set(m, now + EFC_AC.act['Return fire'].back);
  for (const o of EFC_ALLY.on) { if (!o.alive || o.off || o.visible) continue; o.target = e; o.lastKnown.copy(e.pos); o.lastSeenT = now; o.chaseE = e; o.contactT = now; o.contactD = o.pos.distanceTo(e.pos); }
  if (!b.visible || b.target !== e) { b.aw.set(e, 1); b.visible = false; b.target = e; b.lastKnown.copy(e.pos); b.lastSeenT = now; botLookAt(b, e.pos, now, 2); }
  efcAcOf(b).back = { e, until: now + EFC_AM.duel }; b.forceDecide = true;
}
function efcAmSpoof(b, now) {
  if (!efcAcReady(b, 'Spoof') || !efcAllyHot() || now < (efcAcOf(b).lookF || 0)) return; efcAcOf(b).lookF = now + 0.7;
  const S = EFC_AC.act.Spoof, hear = entities.filter((e) => e.squad === 'w' && efcArFoe(e) && !e.visible && !e.efcMarksman && !e.efcRout && !e.efcExec && hyp(e.pos.x - b.pos.x, e.pos.z - b.pos.z) <= S.hear);
  const L = hear.filter((e) => now - e.lastSeenT < EFC_AM.trust); if (L.length < 2) return;
  const c = L.reduce((s, e) => s.add(e.pos), new V3()).divideScalar(L.length), me = PL.ent.pos, l = hyp(c.x - me.x, c.z - me.z); if (l < 6) return;
  let p = null;
  for (const a of [0, 0.5, -0.5, 1, -1]) for (const r of [EFC_AM.spoof, EFC_AM.spoof * 0.6]) {
    if (p) break; const yaw = Math.atan2(c.x - me.x, c.z - me.z) + a, x = c.x + Math.sin(yaw) * r, z = c.z + Math.cos(yaw) * r, id = navNode(x, c.y, z);
    if (id >= 0 && NAV.comp[id] === NAV.mainComp && hyp(NAV.nx[id] - x, NAV.nz[id] - z) < 4 && hyp(NAV.nx[id] - b.pos.x, NAV.nz[id] - b.pos.z) <= S.range) p = new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]);
  }
  if (!p) return;
  efcAcUse(b, 'Spoof'); efcAllyLog('spoof', { who: b.name, n: hear.length, p: p.toArray() });
  for (const e of hear) { // what a noise does to them (botSense), at a place that is wrong
    e.target = null; e.chaseE = null; e.contactT = -99; for (const o of [PL.ent, ...EFC_ALLY.on]) e.aw.delete(o);
    e.lastKnown.set(p.x + rand(-2, 2), p.y, p.z + rand(-2, 2)); e.lastSeenT = now - 1; e.lostVX = e.lostVZ = 0; if (e.tactic === 'search') e.tactic = 'hunt'; botLookAt(e, e.lastKnown, now, 1.2); e.decideT = Math.min(e.decideT, rand(0.2, 0.6));
  }
}

/* ---------- The wires ---------- */
const efcAmJamFor0 = efcAbJamFor;
efcAbJamFor = function (post) {
  if (efcAmJamFor0(post)) return true; if (EFC_CUT.down) return false;
  const b = EFC_ALLY.on.find((o) => o.alive && !o.off && !PL.ent.efcDowned && efcAcReady(o, 'Cut the wires')); if (!b) return false;
  const S = EFC_AC.act['Cut the wires']; efcAcUse(b, 'Cut the wires'); EFC_AB.jamUntil = MATCH.time + S.cut; EFC_AB.jamAt = new V3(1e6, 0, 1e6); // (no drone is near that)
  hudMsg('Their radio wires are cut for 60 seconds', 'ally', 3); efcAllyLog('jam', { who: b.name }); return true;
};
efcProvide('radio:jam', efcAbJamFor);

/* ---------- Pulled into cover ---------- */
function efcAmThreats() { const c = new V3(PL.ent.pos.x, PL.ent.pos.y + 0.35, PL.ent.pos.z); return entities.filter((e) => efcArFoe(e) && e.pos.distanceTo(c) < 60 && lineClear(entEye(e, _amA), c)); }
function efcAmShelter(r) {
  const me = PL.ent, F = efcAmThreats(); if (!F.length) return null;
  const left = EFC.cfg.downedBleed - (MATCH.time - me.efcDowned.since) - EFC.cfg.reviveTime - 1.5, max = Math.min(EFC_AC.act.Drag.haul, left * EFC_AM.pull), eyes = F.map((e) => entEye(e, new V3()));
  for (let d = 1.5; d <= max; d += 1) for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, id = navNode(me.pos.x + Math.sin(a) * d, me.pos.y, me.pos.z + Math.cos(a) * d); if (id < 0 || NAV.comp[id] !== NAV.mainComp) continue;
    const p = new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]); if (Math.abs(p.y - me.pos.y) > 1 || !botSpotFree(p.x, p.z, p.y, false)) continue;
    _amB.set(p.x, p.y + 0.5, p.z); if (eyes.some((e) => lineClear(e, _amB))) continue;
    const path = findPath(me.pos, p); if (!path) continue; let l = 0; for (let k = 1; k < path.length; k++) l += path[k].distanceTo(path[k - 1]);
    if (l <= max) return { r, path, i: 1, t: MATCH.time, done: 0 };
  }
  return null;
}
function efcAmDragTick(dt) {
  const A = EFC_AM, D = A.drag, me = PL.ent, now = MATCH.time, r = D.r, max = EFC_AC.act.Drag.haul;
  if (!me.alive || !me.efcDowned || !r.alive || EFC_ALLY.rescuer !== r || now - r.lastHitT < 0.5 || now - D.t > max / A.pull + 2 || D.done >= max || D.i >= D.path.length) { A.drag = null; return; }
  r.efcAlly.rv = 0; // hands full
  const q = D.path[D.i]; if (hyp(q.x - r.pos.x, q.z - r.pos.z) < 0.45) D.i++;
  const x = r.pos.x - me.pos.x, z = r.pos.z - me.pos.z, d = hyp(x, z), s = Math.min(d - A.rope, A.pull * 1.5 * dt); if (s <= 0) return;
  const nx = me.pos.x + (x / d) * s, nz = me.pos.z + (z / d) * s, y = groundHeight(nx, nz, me.pos.y + 0.6, 0.1); if (!botSpotFree(nx, nz, y, true)) { D.i = D.path.length; return; }
  me.pos.set(nx, y, nz); D.done += s;
}
const efcAmRescue0 = efcAllyRescueTick;
efcAllyRescueTick = function (dt) {
  efcAmRescue0(dt);
  const A = EFC_AM, me = PL.ent, r = EFC_ALLY.rescuer; if (A.drag) { efcAmDragTick(dt); return; }
  if (!me.efcDowned || !r || !r.alive || EFC_CORE2.live || r.efcAlly.rv <= 0 || r.efcAlly.rv > 1 || MATCH.time < A.next || !efcAcReady(r, 'Drag')) return; // (he has just knelt beside you)
  A.next = MATCH.time + 1; const D = efcAmShelter(r); if (!D) return;
  A.drag = D; A.given = EFC_AC.act.Drag.amount; r.efcAlly.rv = 0; efcAcUse(r, 'Drag');
};
efcOn('downed', (e, on) => { if (e !== PL.ent) return; const n = EFC_AM.given; EFC_AM.given = 0; EFC_AM.drag = null; if (!on && n && e.alive) efcAcGive(e, n); });
/* He walks backwards, facing you */
const efcAmTurn0 = efcWardenTurn;
efcWardenTurn = function (b, faceYaw, now, dt) {
  const D = EFC_AM.drag; if (D && D.r === b) faceYaw = Math.atan2(-(PL.ent.pos.x - b.pos.x), -(PL.ent.pos.z - b.pos.z));
  return efcAmTurn0(b, faceYaw, now, dt);
};
const efcAmDrive0 = efcStaggerDrive;
efcStaggerDrive = function (b, I, now) {
  const D = EFC_AM.drag, q = D && D.r === b && D.path[D.i];
  if (q) {
    const x = q.x - b.pos.x, z = q.z - b.pos.z, d = hyp(x, z) || 1, s = Math.sin(b.yaw), c = Math.cos(b.yaw), v = hyp(b.pos.x - PL.ent.pos.x, b.pos.z - PL.ent.pos.z) > EFC_AM.rope + 0.35 ? 0 : EFC_AM.pull / (MOVE_SPEED * armsW(b).def.move);
    I.mx = ((x * c - z * s) / d) * v; I.mz = ((-x * s - z * c) / d) * v; I.sprint = I.jump = I.crouch = I.ads = I.fire = I.firePressed = false; b.wantCrouch = false;
  }
  efcAmDrive0(b, I, now);
};

/* ---------- Every logic step ---------- */
function efcAmTick() {
  if (!efcAmLive()) return; const now = MATCH.time; efcAmHideTick(now); efcAmBackTick(now);
  for (const b of EFC_ALLY.on) {
    if (!b.alive || b.off) continue; const K = efcAcOf(b), h = K.has; if (!h.size) continue;
    const D = efcAmDashing(b); if (D && D.charge) { b.suppr = 0; b.fear = 0; }
    efcAmDuck(b, K); efcAmCover(b, K, now); efcAmBound(b, K, now);
    if (h.has('Rally') || h.has('Call for help')) efcAmRally(b, K);
    if (h.has('Silent kill')) efcAmKillTick(b, K, now);
    if (K.back) { if (now >= K.back.until || !K.back.e.alive) K.back = null; else if (!b.visible) b.aw.set(K.back.e, 1); } // he knows where to look: the first glimpse will do
    if (h.has('Spoof')) efcAmSpoof(b, now);
  }
}
efcOn('tick', efcAmTick);
efcOn('died', (v) => { const K = v.efcAlly && v.efcAlly.ac; if (K) { K.dash = K.back = null; K.duck = undefined; } });
function efcAmClear() { const A = EFC_AM; A.hid.clear(); A.lead = -99; A.drag = null; A.given = A.next = 0; }
for (const ev of ['raid:placed', 'match:left', 'raid:over']) efcOn(ev, efcAmClear);
