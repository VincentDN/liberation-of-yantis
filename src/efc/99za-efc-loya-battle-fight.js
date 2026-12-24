/* LoYa: the fight of a large battle (99z-efc-loya-battles.js): how many stand on each side, and what the rebel squads do.
   - Occupiers: as many as the battle's size says, past the limits of a campaign raid (91e: 24 bots; 98d: 24 men in three waves). In an assault they
     hold the map's posts, HQ sends mortars, elites and drones from the start of the attack (96), and the fallen come back as whole squads that go for the rebels,
     until op.men are spent. The numbers on the field never pass the size's own.
   - Rebels: your four follow you and take your orders. The others fight in squads of five on their own: in an assault each takes the nearest post that
     still has men in it, then the next, then hunts who is left; in a defence each holds one side; at the column they wait above the road until it is sprung.
     Rebels who fall are replaced five at a time from the nearest hidden start, out of your sight, as long as op.rebels last.
     "Everyone" on the order ring (98b) means your four. A rebel of a squad you point at takes your order and is yours from then on.
   - It is won when no Occupier is left and none is to come: the summary follows by itself. */
const EFC_BATTLE_FIGHT = { wait: 20, squads: [], go: false, next: 0, heat: [], fallen: 0, lost: 0, doneAt: 0, line: '', drive: false, ring: [6.5, 12],
  // a squad's rebel against the four who come with you: more damage taken (about an Occupier's share; in a defence as if there were no walls), and rounds that do less.
  // With the four's numbers they cleared a fort in a minute
  tough: 2, toughDef: 12, dmg: 0.45,
  body: 15, refill: 0.6, gap: 14, back: 18, hunt: 6, // s a fallen man lies there; HQ sends the next squad below this share of its men, s between two; s between two groups of fresh rebels; s between two reports of where the rebels are
  pace: { prep: 20, at: [20, 70, 120], hold: 240, parts: [5, 6, 7] } }; // a battle's waves come closer together than a campaign's (98d)

function efcBattleMen() { const op = efcBattleOp(); return op && !op.defend ? efcBattleSize(op).foes : 0; }
/* eslint-disable no-func-assign */
const efcBattleGarrison0 = EFC.services['raid:garrison'];
efcProvide('raid:garrison', (n) => efcBattleMen() || efcBattleGarrison0(n));
const efcBattleDef0 = efcDefMen;
efcDefMen = function () { const op = efcBattleOp(); return op && op.defend ? op.strength : efcBattleDef0(); };
/* Made when it is ordered, so the loading screen builds and dresses them with everybody else */
efcOn('loya:raidStart', () => {
  const op = efcBattleOp(); if (!op) return; const S = efcBattleSize(op), need = op.defend ? op.strength : S.foes + S.squad * 2;
  const have = () => efcWardenBots().filter((b) => !op.defend || (!b.efcMarksman && !b.efcShield)).length;
  for (let k = have(); k < need; k++) { const b = makeBot(1, k % 6); b.efcOff = true; }
});
const efcBattleEsc0 = efcEscD;
efcEscD = function () {
  const D = efcBattleEsc0(), op = efcBattleOp(); if (!op) return D; const S = efcBattleSize(op);
  return Object.assign({}, D, { squad: S.squad, maxSquads: Infinity, lead: 10, mortarGap: Math.min(D.mortarGap, 60), droneGap: Math.min(D.droneGap, 75), drones: Math.max(D.drones, 3) });
};

/* ---------- The rebel squads ---------- */
const efcBattleOrder0 = efcAllyOrder;
efcAllyOrder = function (o, list) {
  if (!efcBattleOp() || EFC_BATTLE_FIGHT.drive) return efcBattleOrder0(o, list);
  if (list) for (const b of list) b.efcAlly.own = true; // he is yours now
  return efcBattleOrder0(o, list || EFC_ALLY.on.filter((b) => !b.efcAlly.from || b.efcAlly.own));
};
/* An order of their own: nobody answers it aloud (98c), or twenty captions would come at once */
function efcBattleTell(o, list) {
  const F = EFC_BATTLE_FIGHT, talk = Settings.efcBarkCaptions; F.drive = true; Settings.efcBarkCaptions = false;
  try { efcAllyOrder(o, list); } finally { F.drive = false; Settings.efcBarkCaptions = talk; }
}
/* eslint-enable no-func-assign */
function efcBattleUp(q) { return q.men.filter((b) => b.alive && !b.off && !b.efcAlly.own); }
function efcBattleRebels() { return [PL.ent, ...EFC_ALLY.on].filter((e) => e.alive && !e.off && !e.efcDowned); }
function efcBattleFoes() { return entities.filter((b) => b.squad === 'w' && b.alive && !b.off); }
efcOn('damage', (dmg, v, a) => (v && v.efcAlly && v.efcAlly.from && a !== v && efcBattleOp() ? dmg * (EFC_DEF.on ? EFC_BATTLE_FIGHT.toughDef : efcBattleOp().tough || EFC_LARGE_TOUGH[MAPL.id] || EFC_BATTLE_FIGHT.tough) : undefined));
efcOn('raid:begin', () => {
  const F = EFC_BATTLE_FIGHT, op = efcBattleOp(); Object.assign(F, { called: 0, told: 0, bodies: new Map(), down: new Map(), freshAt: 0, door: null, fresh: op ? (op.large ? efcLargeNext().length : op.rebels) : 0, squads: [], go: false, next: 0, heat: [], fallen: 0, lost: 0, doneAt: 0, line: '' }); if (!op) return;
  const L = EFC_ALLY.on.filter((b) => b.efcAlly.from), n = Math.ceil(L.length / EFC_BATTLE_SQUAD);
  for (const b of L) b.efcAlly.diff = Object.assign({}, DIFF[1], { head: 0.03, dmg: F.dmg, nade: 1 });
  for (let i = 0; i < n; i++) F.squads.push({ men: L.slice(i * EFC_BATTLE_SQUAD, (i + 1) * EFC_BATTLE_SQUAD), post: null, foe: null });
  if (EFC_DEF.on) F.squads.forEach((q, i) => efcBattleSide(q, i)); else for (const q of F.squads) efcBattleTell({ type: 'hold' }, q.men);
});
/* A squad's side of the place they defend: round the square, towards one of the ways in */
function efcBattleSide(q, i) {
  const S = EFC_DEF, w = S.sides[i % S.sides.length], c = S.at0, r = EFC_BATTLE_FIGHT.ring[Math.floor(i / S.sides.length) % 2], d = hyp(w.x - c.x, w.z - c.z) || 1, dx = (w.x - c.x) / d, dz = (w.z - c.z) / d;
  q.men.forEach((b, k) => { const o = (k - (q.men.length - 1) / 2) * 2.4; efcBattleTell({ type: 'move', at: efcDefFloor(c.x + dx * r - dz * o, c.z + dz * r + dx * o) }, [b]); });
}
/* Where a squad goes next: the nearest post with men in it, not all of them to the same one; then the nearest man */
function efcBattleAim(q, men, foes) {
  const F = EFC_BATTLE_FIGHT, at = men[0].pos, P = (efcCall('warden:posts') || []).filter((p) => foes.some((b) => b.efcPost === p.i && hyp(b.pos.x - p.x, b.pos.z - p.z) < p.r + 6));
  const cost = (p) => hyp(p.x - at.x, p.z - at.z) + F.squads.filter((o) => o !== q && o.post === p.i && efcBattleUp(o).length).length * 30;
  q.post = P.length ? P.sort((a, b) => cost(a) - cost(b))[0].i : null;
  q.foe = q.post === null && foes.length ? foes.slice().sort((a, b) => a.pos.distanceTo(at) - b.pos.distanceTo(at))[0] : null;
}
function efcBattleSquadTick(foes) {
  const F = EFC_BATTLE_FIGHT, posts = efcCall('warden:posts') || [];
  for (const q of F.squads) {
    const men = efcBattleUp(q); if (!men.length || !foes.length) continue;
    const p0 = q.post, f0 = q.foe, held = p0 !== null && foes.some((b) => b.efcPost === p0 && hyp(b.pos.x - posts[p0].x, b.pos.z - posts[p0].z) < posts[p0].r + 6);
    if (!held && !(f0 && f0.alive && !f0.off)) efcBattleAim(q, men, foes);
    const turn = q.post !== p0 || q.foe !== f0, L = men.filter((b) => turn || b.efcAlly.order.type !== 'attack'); if (!L.length) continue;
    if (q.foe) { efcBattleTell({ type: 'attack', target: q.foe, at: q.foe.pos.clone() }, L); continue; }
    if (q.post === null) continue;
    const p = posts[q.post], c = new V3(p.x, p.y, p.z), taken = [];
    for (const b of L) { const at = efcAllyPlace(c, taken) || c; taken.push(at); efcBattleTell({ type: 'attack', at }, [b]); }
  }
}

/* ---------- Those who come after ---------- */
/* Nobody returns to a post one by one (40): the fallen wait for HQ's next squad, once their bodies have lain a while */
const efcBattleRespawn0 = efcWardenCanRespawn, efcBattleLayout0 = efcDefLayout;
/* eslint-disable no-func-assign */
efcWardenCanRespawn = function (b, now) { return !efcBattleMen() && efcBattleRespawn0(b, now); };
efcDefLayout = function () { const L = efcBattleLayout0(); return efcBattleOp() ? { ...L, pace: EFC_BATTLE_FIGHT.pace } : L; };
/* eslint-enable no-func-assign */
function efcBattleRefill(now, foes, left) {
  const F = EFC_BATTLE_FIGHT, S = efcBattleSize();
  for (const [b, t] of F.bodies) {
    if (b.alive) F.bodies.delete(b);
    if (b.alive || now - t < F.body || b.efcMarksman || b.efcShw) continue;
    F.bodies.delete(b); b.off = true; b.efcOff = true; b.respawnT = Infinity; b.model.rag = null; b.model.root.visible = false;
    for (const p of efcCall('warden:posts') || []) p.members = p.members.filter((o) => o !== b);
  }
  if (left > 0 && now >= F.called && foes.length < S.foes * F.refill && efcEscOn() && efcEscPool().length >= Math.min(S.squad, left) && !EFC_ESC.jobs.some((j) => j.k === 'squad')) {
    F.called = now + F.gap; efcEscSquadCall((efcCall('warden:posts') || []).find((p) => !p.members.some((b) => b.alive)) || null, EFC_ESC.tier >= 3 ? 'elite' : 'squad');
  }
  if (now < F.told) return;
  F.told = now + F.hunt; // HQ's squads are told where the rebels are: they come for them, they do not stand at a post
  const R = efcBattleRebels(); if (!R.length) return;
  for (const b of foes) {
    if (!b.efcEsc || b.visible || now - b.lastSeenT < 8) continue;
    const e = R.reduce((a, c) => (c.pos.distanceTo(b.pos) < a.pos.distanceTo(b.pos) ? c : a));
    b.lastKnown.copy(botGuess(b.pos, e.pos, 4, 0.08)); b.lastSeenT = now - 1; b.chaseE = e; b.contactT = now; b.contactD = 40;
  }
}
/* Where men can walk in: one of the map's hidden starts, at least `min` m from you, out of your sight, no enemy of theirs within 25 m; the nearest to you, or the farthest */
function efcBattleDoor(min, enemies, near) {
  const me = PL.ent, eye = entEye(me, new V3()), D = [];
  for (const n of (efcCall('map:data') || {}).inserts || []) {
    const y = gy0(n.x, n.z), d = hyp(n.x - me.pos.x, n.z - me.pos.z);
    if (d < min || enemies.some((e) => hyp(e.pos.x - n.x, e.pos.z - n.z) < 25) || lineClear(eye, new V3(n.x, y + 1.5, n.z)) || lineClear(eye, new V3(n.x, y + 0.9, n.z))) continue;
    D.push({ x: n.x, y, z: n.z, d, yaw: n.yaw || 0 });
  }
  return D.sort((a, b) => (near ? a.d - b.d : b.d - a.d))[0] || null;
}
/* HQ's squads: 96 knows only guard posts 70 m away, which these maps run out of once the rebels are among them; and a squad that found no way in tries again */
const efcBattleEntry0 = efcEscEntry, efcBattleArrive0 = efcEscSquadArrive, efcBattleInsert0 = efcRaidInsert;
/* eslint-disable no-func-assign */
efcEscEntry = function () {
  const at = efcBattleEntry0(); if (at || !efcBattleMen()) return at;
  const d = efcBattleDoor(35, efcBattleRebels(), false); if (!d) return null;
  const p = { x: d.x, y: d.y, z: d.z, r: 6, i: (efcCall('warden:posts') || [{ i: 0 }])[0].i, members: [], elite: false }, s = efcWardenSpot(p, null, 1); return s && { p, s };
};
efcEscSquadArrive = function (job, now) {
  if (efcBattleMen() && efcBattleFoes().length + efcBattleSize().squad > efcBattleMen()) { job.at = now + 3; EFC_ESC.jobs.push(job); return; } // the field is full: they wait
  const n = job.tries; efcBattleArrive0(job, now);
  if (efcBattleMen() && job.tries > n && job.tries < 12) job.at = now + 3; // 96 put it back on the list
};
efcRaidInsert = function (e) { return (e === PL.ent && EFC_BATTLE_FIGHT.door) || efcBattleInsert0(e); };
/* eslint-enable no-func-assign */
/* No radio operators here (96e): the rebels shoot them within a minute, and HQ's squads would never come. Only the radio set stops them */
const efcBattleRto0 = efcRtoPick;
efcRtoPick = function () { const off = EFC_RTO.off; if (efcBattleMen()) EFC_RTO.off = true; try { efcBattleRto0(); } finally { EFC_RTO.off = off; } }; // eslint-disable-line no-func-assign
/* Fresh rebels, five at a time, in the place of those who have lain there longest: from the hidden start nearest to you */
function efcBattleFresh(now) {
  const F = EFC_BATTLE_FIGHT, big = efcBattleOp().large; if (F.fresh <= 0 || now < F.freshAt) return;
  const L = F.squads.flatMap((q) => q.men).filter((b) => !b.alive && (big || !b.efcAlly.own) && now - (F.down.get(b) ?? now) > F.body).slice(0, Math.min(EFC_BATTLE_SQUAD, F.fresh)); if (L.length < Math.min(EFC_BATTLE_SQUAD, F.fresh)) return;
  F.door = efcBattleDoor(15, efcBattleFoes(), true); if (!F.door) return;
  if (big) efcLargeInto(L);
  EFC_ALLY.spots = [];
  try { for (const b of L) { b.efcAlly.order = { type: 'hold', at: null }; b.efcAlly.slot = null; b.efcAlly.loss = null; b.off = false; spawnEntity(b); initTactics(b); F.down.delete(b); } } finally { F.door = null; }
  if (EFC_DEF.on) F.squads.forEach((q, i) => { if (q.men.some((b) => L.includes(b))) efcBattleSide({ men: q.men.filter((b) => L.includes(b)) }, i); });
  F.fresh -= L.length; F.freshAt = now + F.back; hudMsg(`Fresh fighters from ${L[0].efcAlly.from}`, 'ally', 3);
}

/* ---------- The battle ---------- */
function efcBattleGo() {
  const F = EFC_BATTLE_FIGHT; F.go = true; F.heat = [MATCH.time + 25, MATCH.time + 80]; // HQ knows from the start; the drones come a minute later
  efcAllyHeat('battle'); if (!efcConvoyMap()) hudMsg('The attack begins. Go!', 'ally', 4);
}
efcOn('convoy:sprung', () => { if (efcBattleOp() && !EFC_BATTLE_FIGHT.go) efcBattleGo(); });
efcOn('died', (v) => { if (efcBattleOp() && v && v.efcAlly && v.efcAlly.from) EFC_BATTLE_FIGHT.down.set(v, MATCH.time); if (efcBattleOp() && v && v.efcAlly) EFC_BATTLE_FIGHT.lost++; if (efcBattleOp() && v && v.squad === 'w') { EFC_BATTLE_FIGHT.fallen++; if (efcBattleMen()) EFC_BATTLE_FIGHT.bodies.set(v, MATCH.time); } });
/* Those still to come (nobody, once their radio set is destroyed: 96d): replacements, and the men in trucks that have not stopped */
function efcBattleToCome() { if (EFC_CUT.down && !efcConvoyMap()) return 0; const r = efcObjReserve(); return Number.isFinite(r) ? r : 0; }
efcOn('tick', () => {
  const F = EFC_BATTLE_FIGHT, B = EFC_BATTLE, now = MATCH.time; if (!efcBattleOp() || !efcRaidLive() || EFC_LOYA_RAID.result || now < F.next) return;
  F.next = now + 1;
  if (EFC_DEF.on) { if (efcBattleOp().large && EFC_DEF.phase === 'fight') efcBattleFresh(now); return; } // its own waves and its own end (98d)
  if (!F.go && !efcConvoyMap() && (now > F.wait || efcAllyHot())) efcBattleGo();
  const foes = efcBattleFoes(), left = efcBattleToCome(), line = `${foes.length}|${left}`;
  if (line !== F.line) { F.line = line; if (efcConvoyMap()) efcAmbObjectives(); else efcObjDraw(); }
  if (!F.go) return;
  if (F.heat.length && now >= F.heat[0]) { F.heat.shift(); if (efcEscOn() && !EFC_CUT.down) efcEscHeat(1, 'battle', null); }
  efcBattleRefill(now, foes, left); efcBattleFresh(now); efcBattleSquadTick(foes);
  if (efcBattleOp().large) { efcLargeEnd(foes, left, now); return; }
  if (foes.length || left || EFC_AMB.held.length || !PL.ent.alive) { F.doneAt = 0; return; }
  if (!F.doneAt) { F.doneAt = now + 6; B.won = true; hudMsg('The field is yours', 'ally', 5); } else if (now >= F.doneAt && !PL.ent.efcDowned) efcRaidExtract({ name: 'The field is yours' });
});

/* ---------- The size Front ---------- */
/* A defence's column comes in groups there: never more of them at once than the size says. The first men of a wave come at its time, the others a
   group at a time as soon as there is room; the end waits for all of them (98d: every wave out, nobody left) */
const EFC_BATTLE_FRONT = { first: 30, group: 12, gap: 4, next: 0, told: false };
const efcBattlePlan0 = efcDefPlan;
/* eslint-disable no-func-assign */
efcDefPlan = function (bots) {
  efcBattlePlan0(bots); const op = efcBattleOp(), R = EFC_BATTLE_FRONT; R.next = 0; if (!op || !efcBattleSize(op).core2) return;
  for (const w of EFC_DEF.waves.slice()) for (const late = w.men.splice(R.first); late.length;) EFC_DEF.waves.push({ i: w.i, at: Infinity, after: w.at, sides: w.sides, men: late.splice(0, R.group), road: null, warned: true, out: false });
};
/* The second core did not come up: that many men are too much for one. Fewer at once, before anybody is placed */
const efcBattleMatch0 = startMatch;
startMatch = function (...a) {
  const op = efcBattleOp(), S = op && efcBattleSize(op); EFC_BATTLE_FRONT.told = false;
  if (S && S.core2 && !EFC_CORE2.worker && !EFC_C2P.w) {
    const L = EFC_BATTLE_SIZES.large; op.size = 'large'; op.men = op.strength = L.men; op.rebels = op.defend ? 0 : L.more; op.volunteers = op.volunteers.slice(0, L.more); EFC_ALLY.volunteers = L.more; EFC_BATTLE_FRONT.told = true;
  }
  return efcBattleMatch0(...a);
};
/* eslint-enable no-func-assign */
efcOn('raid:begin', () => { if (EFC_BATTLE_FRONT.told) hudMsg('Your computer could not start the largest size: this is a Large battle', 'ally', 7); });
efcOn('tick', () => {
  const S = EFC_DEF, R = EFC_BATTLE_FRONT, op = efcBattleOp(); if (!op || !S.on || S.phase !== 'fight' || !efcBattleSize(op).core2 || MATCH.time < R.next) return;
  const t = MATCH.time - S.t0, w = S.waves.find((q) => !q.out && q.after !== undefined && t >= q.after); if (!w || efcBattleFoes().length + w.men.length > efcBattleSize(op).foes) return;
  w.at = t; R.next = MATCH.time + R.gap; // (98d sends it at its next step)
});
