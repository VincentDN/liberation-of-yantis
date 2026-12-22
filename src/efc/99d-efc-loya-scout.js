/* LoYa: scouting an occupied town unarmed (GREATEST.md W21, Vincent's yes 22 Dec 2026). The operation says scout: true (island/loya/scout.js).
   You walk in alone, by day, in plain clothes (93k), without a rifle; a hidden pistol is a choice on the operator screen. Look at a guard
   post or the radio set from the street and you have seen it; walk to the closed way out and you know it. Leave by any edge of town.
   - Under cover the Wardens treat you as one of the townspeople: efcWardenGrace (40) stays true, so their own eyes and ears skip you.
   - What gives you away is what you do in front of one of them: running, creeping, staring at him from close by, standing where nobody may
     stand, a weapon in your hand. Each Warden has his own suspicion (b.efcSus, 0 to 1): he turns his head, he asks and comes nearer, he
     calls halt, he knows you. A question mark over his head fills from white to red. Stop doing it and he loses interest.
   - Townspeople near you help, unless the town has shut its doors to you (99e); how the town feels about you (op.cover) and how well your face is known (op.known) speed it up or down.
   - Recognised, or a shot, a stab, a dead Warden: cover is gone and it is an ordinary raid. Run for an exit or fight with what you have.
   The result gains scout: { seen: [post], radio, ways: [extract id], mines: [field], burnt, pistol }. Nothing is searched and nothing is taken.
   All numbers are here and not confirmed by Vincent. */
const EFC_SCT = {
  on: false, count: false, burnt: false, drawn: false, seen: new Set(), radio: false, ways: new Set(), mines: new Set(), look: {}, stare: 0, why: '', whyT: -9, asked: 0, el: null, log: null, pistol: 'w_m9',
  walk: 0.5,       // share of the engine's pace: an ordinary walk; Shift runs
  sight: { far: 32, near: 6, full: 0.6, none: 1.35 }, // m and radians: how a Warden sees somebody in the street
  rate: { run: 0.4, creep: 0.3, stare: 0.38, place: 0.42, armed: 2.6, close: 0.05 }, // suspicion a second, at arm's length
  calm: 0.09,      // lost a second when nothing is wrong
  stareD: 15, stareAng: 0.13, stareFor: 2.5, // m, radians, s before a look is a stare
  steps: { turn: 0.25, ask: 0.5, halt: 0.8 },
  bulge: 1.2,      // a hidden pistol under the coat, within 6 m
  hard: [0.7, 0.85, 1, 1.25], // Easy, Casual, Gamer Dad, Skynet
  spyD: 60, spyAng: 0.2, spyFor: 1.2, radioD: 22, mineD: 35, wayD: 9, // seeing a post, the radio set, a way out
  start: 2,        // s: how long they hold their fire once they know you (Gamer Dad); your first shot ends it
  hear: 45,        // m: who joins in when you are recognised
};
/* A town, by the map it is played on, or by its own id where two towns share a map: where you come in (towards: what you look at), the
   buildings they took (shut: x0, x1, z0, z1), and how close to any other post is too close (m). How fast you are recognised is EFC_SCT, the same everywhere. */
const EFC_SCT_TOWNS = {
  claudov: { start: { x: 69, z: 66, towards: [50, 67] }, shut: [[-4, 26, -46, -16], [-2, 20, 24, 42]], post: 4.5 }, // Marezha: the housing yard's north end; the two warehouses
  outpost: { start: { x: 47, z: 24, towards: [47, 6] }, shut: [[4, 20, 4, 16], [-22, -6, 6, 18]], post: 4 }, // Ghoravi (Fort Orion): the hamlet beside it, in with the people who work there; the HQ hall, the barracks
  village: { start: { x: -54, z: 2, towards: [-20, 2] }, shut: [[-14, 1, -24, -15], [27, 37, -13, -5]], post: 4.5 }, // Myrtia and Vrisi: the west road; the school, the billet
  simoun: { start: { x: 0, z: 45.5, towards: [0, 20] }, shut: [[-11, -5, 32, 38], [5, 11, 32, 38], [-22, -15, 10, 17]], post: 4.5 }, // the north road; the camp's sheds, the ruined house
  embruns: { start: { x: 10, z: 43, towards: [10, 20] }, shut: [[-12, 5, -14, 14], [16, 24, -8, 8]], post: 3.5 }, // Harbour: the south car park; the fish market, the ice works
  meltem: { start: { x: 6, z: 42, towards: [-3, 30] }, shut: [[-21.5, -16.5, 14.5, 23.5], [-21.5, -16.5, -23.5, -14.5]], post: 4 }, // Old Town: the south yard; the two taverns
  floreal: { start: { x: -20, z: 41, towards: [-20, 10] }, shut: [[9.5, 19.5, -13.5, 13.5]], post: 4 }, // Classical Centre: by the south orangery; the rock terrace
  givre: { start: { x: 10, z: 38, towards: [4, 20] }, shut: [[-12, 4.5, -7, 7], [12.5, 20.5, -2, 12]], post: 3.5 }, // Central Station: the south yard; the station hall, the timber yard
  lotissement: { start: { x: -14, z: 34, towards: [0, 28] }, shut: [[-3.5, 8.5, 10, 18.5], [-32, -23, 10, 18]], post: 4 }, // Suburbs: the south common; the show house, the building site
  tephra: { start: { x: 6, z: 49, towards: [5.5, 20] }, shut: [[14.5, 32, -11.5, 11.5], [-20.5, -7.5, 12, 26]], post: 4 }, // Quarry: the south yard; the mill hall, the stone lab
  sable: { start: { x: 0, z: 44, towards: [0, 20] }, shut: [[6.5, 19.5, -7, 10], [-25.5, -14.5, -29.5, -17]], post: 4 }, // Outskirts: the south road; the covered market, the balcony house
};
function efcSctTown() { const op = EFC_LOYA_RAID.op || {}; return EFC_SCT_TOWNS[op.region] || EFC_SCT_TOWNS[MAPL.id] || null; }
Object.assign(EFC_BARKS, {
  scout_look: { lead: 0, cooldown: 9, priority: 1, range: 30, captions: ['Who is that?', 'Never seen that one.', 'What is that one looking at?'] },
  scout_ask: { lead: 0, cooldown: 6, priority: 3, range: 40, captions: ['You there. Where are you going?', 'Hey. Do I know you?', 'You. Slow down.', 'Papers. Now.'] },
  scout_halt: { lead: 0, cooldown: 4, priority: 4, range: 60, captions: ['Halt! Hands where I can see them!', 'Stop right there!'] },
  scout_know: { lead: 0, cooldown: 0, priority: 4, range: 80, captions: ['Militia! That one is militia!', 'I know that face! Stop them!'] },
});
function efcSctOp() { const L = EFC_LOYA_RAID, o = L.op; return o && o.scout && !L.result && !MATCH.online ? o : null; }
function efcSctUnder() { return EFC_SCT.on && !EFC_SCT.burnt && efcRaidLive(); }
function efcSctLog(k, o) { if (EFC_SCT.log) EFC_SCT.log.push(Object.assign({ k, t: +MATCH.time.toFixed(2) }, o)); }

/* ---------- Its own kind of operation ---------- */
const efcSctObj0 = efcObjOp, efcSctBrief0 = efcLoyaBrief, efcSctRecover0 = efcRecoverable, efcSctEsc0 = efcEscOn, efcSctRoll0 = efcWorldRollList, efcSctReach0 = efcCutReach, efcSctInsert0 = efcRaidInsert;
efcObjOp = function () { const o = efcSctObj0(); return o && o.scout && !EFC_SCT.count ? null : o; };
/* The garrison is as big as a raid would meet: without it a district of Yantov showed three men and two empty posts to whoever came to count them */
function efcSctAsRaid(f, ...a) { EFC_SCT.count = true; try { return f(...a); } finally { EFC_SCT.count = false; } }
const efcSctGarrison0 = EFC.services['raid:garrison'];
efcProvide('raid:garrison', (n) => efcSctAsRaid(efcSctGarrison0, n));
efcOn('loya:raidStart', () => { if (efcSctOp()) efcSctAsRaid(efcObjMakeBots); });
efcLoyaBrief = function (op) { return op && op.scout ? 'Walk in, see what they have, walk out' : efcSctBrief0(op); };
efcRecoverable = function () { return !EFC_SCT.on && efcSctRecover0(); }; // nothing of yours is left behind
efcEscOn = function () { return !efcSctUnder() && efcSctEsc0(); }; // HQ has nothing to answer
efcWorldRollList = function (seed) { return efcSctOp() ? { list: [], next: 1 } : efcSctRoll0(seed); };
efcCutReach = function () { return !EFC_SCT.on && efcSctReach0(); };
efcRaidInsert = function (e) {
  const T = efcSctOp() && e.isPlayer && efcSctTown(); if (!T) return efcSctInsert0(e);
  const [lx, lz] = T.start.towards; e.efcYaw = Math.atan2(-(lx - T.start.x), -(lz - T.start.z)); e.efcYawDoor = false;
  return efcDefFloor(T.start.x, T.start.z);
};
/* Any edge of town lets somebody in plain clothes out */
const efcSctExtracts0 = efcRaidExtracts;
efcRaidExtracts = function () { const L = efcSctExtracts0(); if (EFC_SCT.on) for (const x of L) x.open = true; return L; };

/* ---------- What you carry: nothing, or a pistol under the coat ---------- */
const efcSctFree0 = efcFreeKit;
efcFreeKit = function () {
  const op = efcSctOp() || (EFC_LOYA_OP.op && EFC_LOYA_OP.op.scout && UI.screen === 'loyaop' ? EFC_LOYA_OP.op : null); if (!op) return efcSctFree0();
  const kit = efcInvNew(), w = op.pistol && efcItemNorm({ id: EFC_SCT.pistol, n: 1 }); if (!w) return kit;
  w.res = 15; w.free = true; kit.slots.sidearm = w; return kit;
};
efcProvide('raid:freeKit', () => efcFreeKit());
const efcSctWords0 = efcFreeKitWords;
efcFreeKitWords = function () { return efcInvAll(efcFreeKit()).length ? efcSctWords0() : 'Empty hands'; };
const efcSctArms0 = efcRaidArms, efcSctApplied0 = efcRaidArmsApplied;
efcRaidArms = function () { return efcSctArms0() || (efcSctOp() ? ['m9'] : null); }; // the engine always holds something: empty, and never shown
efcRaidArmsApplied = function () {
  efcSctApplied0();
  if (efcSctOp() && !EFC_KIT.items.some(Boolean)) for (const s of PL.ent.arms.slots) s.mag = s.reserve = 0;
};
function efcSctGun() { return EFC_KIT.items.find(Boolean) || null; }
/* Something in the hand that is not a hand: the pistol once drawn, a gun taken from the dead, the knife */
function efcSctArmed() { return PL.knifeOut || PL.knifeT > 0 || (!!efcSctGun() && EFC_SCT.drawn); }
function efcSctDraw(on) {
  const S = EFC_SCT; if (!efcSctGun()) { S.drawn = false; if (on) hudMsg('You have no gun', 'none', 1.5); return; }
  if (S.drawn === on) return;
  S.drawn = on; VM.lowerTarget = on ? 0 : 1; VM.lowerRate = 14; if (on) sfxMech('draw'); efcSctLog(on ? 'draw' : 'hide');
}
const efcSctSwitch0 = switchWeapon, efcSctSwap0 = quickSwap;
switchWeapon = function (i) { if (EFC_SCT.on && !PL.knifeOut && (EFC_KIT.items.filter(Boolean).length < 2 || !EFC_SCT.drawn)) { if (!busy()) efcSctDraw(!EFC_SCT.drawn); return; } efcSctSwitch0(i); };
quickSwap = function () { if (EFC_SCT.on && !PL.knifeOut) { switchWeapon(0); return; } efcSctSwap0(); };
efcOn('inv:changed', () => { if (EFC_SCT.on && !EFC_SCT.drawn && EFC.inv && EFC.inv.slots.primary) EFC_SCT.drawn = true; }); // a rifle does not go under a coat
const efcSctInput0 = efcDownedInput;
efcDownedInput = function (e, I) {
  if (efcSctInput0(e, I)) return true;
  const S = EFC_SCT; if (!S.on || e !== PL.ent) return false;
  if (!S.burnt && !I.sprint && !I.crouch) { I.mz *= S.walk; I.mx *= S.walk; }
  if (efcSctGun() && S.drawn) return false;
  if (!PL.knifeOut) { I.fire = I.firePressed = I.ads = false; PL.queued = PL.held = PL.runShot = PL.adsWant = false; PL.reload = null; if (!(PL.knifeT > 0)) VM.lowerTarget = 1; }
  return false;
};

/* ---------- Being seen ---------- */
const efcSctGrace0 = efcWardenGrace;
efcWardenGrace = function (e) { return (e === PL.ent && efcSctUnder()) || efcSctGrace0(e); };
const efcSctVehFoe0 = efcVehFoe;
efcVehFoe = function (e) { return !(e === PL.ent && efcSctUnder()) && efcSctVehFoe0(e); }; // nor does the gunner of an armoured vehicle (97l) fire on the townspeople
/* Where nobody may stand: a building they took, the middle of a post, beside their radio */
function efcSctShut(p) {
  const T = efcSctTown(); if (!T) return false;
  if (T.shut.some(([x0, x1, z0, z1]) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1)) return true;
  return (efcCall('warden:posts') || []).some((q) => hyp(p.x - q.x, p.z - q.z) < T.post);
}
/* How well Warden b sees you, 0 to 1 */
const _sctA = new V3(), _sctB = new V3(), _sctF = new V3();
function efcSctSees(b, me) {
  const V = EFC_SCT.sight, dx = me.pos.x - b.pos.x, dz = me.pos.z - b.pos.z, d = hyp(dx, dz); if (d > V.far || Math.abs(me.pos.y - b.pos.y) > 6) return 0;
  const a = Math.abs(angDiff(b.lookYaw + (b.efcHead || 0), Math.atan2(-dx, -dz))); if (a > V.none && d > 2) return 0;
  if (!lineClear(entEye(b, _sctA), entChest(me, _sctB)) || smokeBlocks(_sctA, _sctB)) return 0;
  const kd = d < V.near ? 1 : 1 - (d - V.near) / (V.far - V.near), ka = d < 2 ? 1 : clamp((V.none - a) / (V.none - V.full), 0, 1);
  return kd * ka * EFC_WX.sight[efcWxNow()];
}
/* What is wrong with you right now: [words, suspicion a second] or null */
function efcSctWrong(me) {
  const S = EFC_SCT, R = S.rate, v = hyp(me.vel.x, me.vel.z);
  if (efcSctArmed()) return ['Put it away', R.armed];
  if (efcSctShut(me.pos)) return ['You should not be here', R.place];
  if (me.sprinting || v > 4.2) return ['Walk, do not run', R.run];
  if (me.crouch || me.efcProne) return ['Stand up, you look like a thief', R.creep];
  return null;
}
function efcSctFactor(b, me) {
  const op = EFC_LOYA_RAID.op || {}, S = EFC_SCT, d = hyp(b.pos.x - me.pos.x, b.pos.z - me.pos.z);
  return clamp(op.cover > 0 ? op.cover : 1, 0.4, 2) * (1 + 0.5 * clamp(op.known || 0, 0, 1)) * S.hard[clamp(efcAiBase(), 0, 3)] * (efcSctGun() && d < 6 ? S.bulge : 1) * (op.mood !== 'shut' && efcCall('town:beside') ? 0.55 : 1);
}
function efcSctWatch(dt) {
  const S = EFC_SCT, me = PL.ent, now = MATCH.time, wrong = efcSctWrong(me), f = camFwd(_sctF); let top = 0, topB = null, stared = false;
  for (const b of efcWardenBots()) {
    if (!b.alive || b.off || b.efcOff) { b.efcSus = 0; continue; }
    const k = efcSctSees(b, me), d = b.pos.distanceTo(me.pos); let up = 0, why = '';
    if (k > 0) {
      if (wrong) { up = wrong[1]; why = wrong[0]; }
      if (d < S.stareD) {
        entChest(b, _sctB).sub(camera.position).normalize();
        if (Math.acos(clamp(_sctB.dot(f), -1, 1)) < S.stareAng) { stared = true; if (S.stare > S.stareFor && S.rate.stare > up) { up = S.rate.stare; why = 'Do not stare at them'; } }
      }
      if (!up && d < 3.5) { up = S.rate.close; why = 'Too close'; }
    }
    const was = b.efcSus || 0;
    b.efcSus = clamp(up ? was + up * k * efcSctFactor(b, me) * dt : was - S.calm * dt, 0, 1);
    if (up && b.efcSus > 0.12) { S.why = why; S.whyT = now; }
    efcSctStep(b, was, me, now, d);
    if (b.efcSus > top) { top = b.efcSus; topB = b; }
    if (b.efcSus >= 1) { efcSctBurn(b, why); return; }
  }
  S.stare = stared ? S.stare + dt : Math.max(0, S.stare - dt * 2);
  S.top = top; S.topB = topB;
}
/* He shows it himself: the head, a question and a few steps after you, the call to halt */
function efcSctStep(b, was, me, now, d) {
  const T = EFC_SCT.steps, s = b.efcSus, up = (x) => was < x && s >= x;
  if (s >= T.turn) { botLookAt(b, me.pos, now, 0.8); b.efcPatrol = null; if (s < T.ask) { b.goal = null; b.path = null; b.holdT = Math.max(b.holdT || 0, 0.6); } }
  if (up(T.turn)) { efcSctLog('turn', { who: b.name }); efcBark(b, 'scout_look'); }
  if (up(T.ask)) { efcSctLog('ask', { who: b.name }); EFC_SCT.asked++; b.efcSctFollow = true; b.goal = null; b.path = null; b.holdT = 0; b.forceDecide = true; efcBark(b, 'scout_ask'); }
  if (up(T.halt)) { efcSctLog('halt', { who: b.name }); efcBark(b, 'scout_halt'); }
  if (b.efcSctFollow && s < T.turn) { b.efcSctFollow = false; b.goal = null; b.path = null; b.forceDecide = true; efcSctLog('calm', { who: b.name }); }
  if (b.efcSctFollow && d < 4) { b.goal = null; b.path = null; b.holdT = Math.max(b.holdT || 0, 0.5); }
}
const efcSctGoal0 = efcWardenGoal;
efcWardenGoal = function (b, now) {
  if (!b.efcSctFollow || !efcSctUnder()) return efcSctGoal0(b, now);
  const me = PL.ent.pos, dx = b.pos.x - me.x, dz = b.pos.z - me.z, d = hyp(dx, dz) || 1, g = efcDefFloor(me.x + (dx / d) * 3.5, me.z + (dz / d) * 3.5);
  g.efc = 'scout'; g.walk = true; g.look = me.clone(); return g;
};
/* Cover is gone. b: who knew you (none: a shot, a body) */
function efcSctBurn(b, why) {
  const S = EFC_SCT, me = PL.ent, now = MATCH.time; if (!efcSctUnder()) return;
  S.burnt = true; S.burntT = b ? now : -99; S.why = ''; S.top = 0; efcSctLog('burnt', { who: b ? b.name : null, why });
  if (me.efcGrace) me.efcGrace.on = false;
  const near = efcWardenBots().filter((o) => o.alive && !o.off && o.pos.distanceTo(me.pos) < S.hear);
  for (const o of efcWardenBots()) { o.efcSus = 0; o.efcSctFollow = false; if (o.efcSctMark) o.efcSctMark.visible = false; o.holdT = 0; o.forceDecide = true; }
  if (b && b.alive) { efcBark(b, 'scout_know'); b.aw.set(me, 1); }
  for (const o of b && b.alive ? [b, ...near.filter((q) => q !== b)] : near) efcWardenAlert(o, me, now, true);
  hudMsg(b ? 'They know who you are. Get out' : 'Your cover is gone. Get out', 'enemy', 5);
  efcEmit('scout:burnt', b || null); efcObjDraw();
}
/* Run or fight: they do not fire in the instant they know you. The game's own spotting hold (40f) with its "!", here at any distance */
const efcSctReact0 = efcWardenReact;
efcWardenReact = function (b, foe, now) {
  const S = EFC_SCT, t = efcSctReact0(b, foe, now), left = S.on && S.burnt && foe === PL.ent && !(foe.lastShotT > S.burntT) ? S.burntT + S.start / S.hard[clamp(efcAiBase(), 0, 3)] - now : 0;
  if (!(left > t)) return t;
  b.efcSpotHold = { foe, t0: now, until: now + left, hurt: b.lastHitT }; return left;
};
efcOn('died', (v, a) => { if (efcSctUnder() && v && v.squad === 'w' && (!a || a === PL.ent)) efcSctBurn(null, 'body'); });

/* ---------- Seeing it all ---------- */
function efcSctSpyAt(id, p, far, dt) {
  const S = EFC_SCT, d = p.distanceTo(camera.position), dir = _sctA.copy(p).sub(camera.position).normalize();
  const ok = d < far && dir.dot(camFwd(_sctF)) > Math.cos(d < 12 ? 0.4 : S.spyAng) && lineClear(camera.position, p);
  S.look[id] = ok ? (S.look[id] || 0) + dt : 0; return S.look[id] >= S.spyFor;
}
function efcSctFound(text) { hudMsg(text, 'ally', 3); efcSctLog('seen', { text }); efcObjDraw(); }
function efcSctSpy(dt) {
  const S = EFC_SCT, P = efcCall('warden:posts') || [];
  for (const p of P) {
    if (S.seen.has(p.i)) continue;
    // the middle of it, or any of the men on it
    const at = [[p.x, p.y + 1.3, p.z], ...p.members.filter((b) => b.alive && !b.off && hyp(b.pos.x - p.x, b.pos.z - p.z) < p.r + 2).map((b) => [b.pos.x, b.pos.y + 1.4, b.pos.z])];
    if (at.some((q, i) => efcSctSpyAt(p.i + ':' + i, _sctB.set(q[0], q[1], q[2]), S.spyD, dt))) {
      S.seen.add(p.i); const n = p.members.filter((b) => b.alive && !b.off).length; efcSctFound(n ? `A guard post, ${n} ${n === 1 ? 'man' : 'men'}` : 'A guard post, nobody on it');
    }
  }
  const R = EFC_CUT.set; if (R && !S.radio && efcSctSpyAt('radio', _sctB.set(R.x + Math.sin(R.yaw) * 0.4, R.y + 1.1, R.z + Math.cos(R.yaw) * 0.4), S.radioD, dt)) { S.radio = true; efcSctFound('Their radio set'); }
  for (const x of efcSctWays()) if (!S.ways.has(x.id) && hyp(x.x - PL.ent.pos.x, x.z - PL.ent.pos.z) < S.wayD) { S.ways.add(x.id); efcSctFound(`${x.name}: it can be opened`); }
  for (const F of EFC_MF.fields) if (!S.mines.has(F.i) && efcSctSpyAt('mines' + F.i, _sctB.set(F.x, F.y + 1, F.z), S.mineD, dt)) { S.mines.add(F.i); efcSctFound('A minefield. It will be marked on your next raid'); } // (97n, W110)
}
/* The ways out that are shut when a raid begins */
function efcSctWays() { const md = efcCall('map:data'); return ((md && md.extracts) || []).filter((x) => x.openAt > 0); }
function efcSctCount() { const S = EFC_SCT, P = efcCall('warden:posts') || []; return { posts: S.seen.size, of: P.length, radio: S.radio, hasRadio: !!EFC_CUT.set, ways: S.ways.size, ofWays: efcSctWays().length }; }

/* ---------- The raid ---------- */
efcOn('raid:begin', () => {
  const S = EFC_SCT; Object.assign(S, { on: !!efcSctOp(), burnt: false, drawn: false, seen: new Set(), radio: false, ways: new Set(), mines: new Set(), look: {}, stare: 0, why: '', whyT: -9, asked: 0, top: 0, topB: null, next: 0, t0: MATCH.time, line: '' });
  for (const b of entities) { b.efcSus = 0; b.efcSctFollow = false; }
  $('hud').classList.toggle('efc-scout', S.on); if (!S.on) return;
  PL.nades = 0; VM.lower = 1; VM.lowerTarget = 1; efcObjDraw();
});
efcOn('tick', (dt) => {
  const S = EFC_SCT, me = PL.ent; if (!S.on || !efcRaidLive()) return;
  $('hud').classList.toggle('efc-scout-hands', !(efcSctGun() && S.drawn) && !PL.knifeOut);
  if (!me.alive || me.efcDowned) return;
  if (!S.burnt) {
    if (me.lastShotT > S.t0) efcSctBurn(null, 'shot'); else efcSctWatch(dt);
    for (const b of entities) if (b.squad === 'w') efcSctMark(b);
  }
  if ((S.next -= dt) > 0) return;
  S.next = 0.2; efcSctSpy(0.2);
  const line = efcSctWhy(); if (line !== S.line) { S.line = line; efcObjDraw(); }
});
function efcSctClear() {
  for (const b of entities) { b.efcSus = 0; b.efcSctFollow = false; if (b.efcSctMark) { scene.remove(b.efcSctMark); b.efcSctMark.material.dispose(); b.efcSctMark = null; } }
  const h = $('hud'); if (h) h.classList.remove('efc-scout', 'efc-scout-hands');
}
efcOn('raid:over', () => { for (const b of entities) if (b.efcSctMark) b.efcSctMark.visible = false; });
efcOn('match:left', () => { EFC_SCT.on = false; efcSctClear(); });

/* ---------- Showing it ---------- */
function efcSctWhy() { const S = EFC_SCT; return S.on && !S.burnt && S.top > S.steps.turn * 0.6 && MATCH.time - S.whyT < 1.5 ? S.why : ''; }
const efcSctLines0 = efcObjLines;
efcObjLines = function () {
  if (!EFC_SCT.on) return efcSctLines0();
  const S = EFC_SCT, C = efcSctCount(); if (S.burnt) return [['They know you. Reach any way out', false]];
  const L = [[`Look at their guard posts (${C.posts} of ${C.of})`, C.posts >= C.of]];
  if (C.hasRadio) L.push(['Find their radio set', C.radio]);
  if (C.ofWays) L.push(['Find another way in', C.ways >= C.ofWays]);
  L.push(['Walk out by any way when you have seen enough', false]);
  if (S.line) L.push([S.line, false]);
  return L;
};
const efcSctDraw0 = efcObjDraw;
efcObjDraw = function () { efcSctDraw0(); const el = EFC_OBJ.el; if (el && EFC_SCT.on && EFC_SCT.line && !EFC_SCT.burnt && el.lastChild) el.lastChild.className = 'warn'; };
/* The question mark over his head, white to red */
function efcSctMark(b) {
  const s = b.efcSus || 0, on = b.alive && !b.off && s >= EFC_SCT.steps.turn * 0.8 && b.model && b.model.root.visible; let m = b.efcSctMark;
  if (!on) { if (m) m.visible = false; return; }
  if (!EFC_SCT.tex) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
    g.font = 'bold 104px "Barlow Condensed", Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 10; g.strokeStyle = 'rgba(20,20,20,0.85)'; g.strokeText('?', 32, 68); g.fillStyle = '#ffffff'; g.fillText('?', 32, 68);
    EFC_SCT.tex = new THREE.CanvasTexture(c);
  }
  if (!m) { m = b.efcSctMark = new THREE.Sprite(new THREE.SpriteMaterial({ map: EFC_SCT.tex, depthTest: false, transparent: true, fog: false })); m.renderOrder = 999; scene.add(m); }
  const h = entHead(b, _sctB), k = clamp((s - EFC_SCT.steps.turn) / (1 - EFC_SCT.steps.turn), 0, 1), z = clamp(h.distanceTo(camera.position) / 12, 1, 2.2);
  m.material.color.setRGB(1, 1 - k * 0.75, 1 - k * 0.85); m.position.set(h.x, h.y + 0.35 + 0.2 * z, h.z); m.scale.set(0.22 * z, 0.44 * z, 1); m.visible = true;
}
efcOn('ui:init', () => {
  const st = document.createElement('style'); st.textContent = `
#efcObj .warn { color: #f0a08c; } #efcObj .warn::before { background: #e0584a; border-color: #e0584a; }
#hud.efc-scout-hands #efcOsdBR, #hud.efc-scout-hands #efcOsdTL, #hud.efc-scout-hands .ammo { visibility: hidden !important; }`; document.head.appendChild(st);
});

/* ---------- The operator screen: plain clothes, no rig, one choice ---------- */
const efcSctWear0 = efcLoyaOpWear, efcSctActs0 = efcLoyaOpActsHtml, efcSctCard0 = efcLoyaOpCardHtml, efcSctClick0 = efcLoyaOpClick, efcSctGunKey0 = efcLoyaOpGun, efcSctSkin0 = efcLoyaSkinId;
const efcSctScreen = () => !!(EFC_LOYA_OP.op && EFC_LOYA_OP.op.scout);
efcLoyaOpWear = function () {
  if (!efcSctScreen()) { efcSctWear0(); return; }
  const S = EFC_LOYA_OP, id = efcPlainSkin(S.look, S.rebel.id); efcLoyaSkinId = () => id; try { efcSctWear0(); } finally { efcLoyaSkinId = efcSctSkin0; }
};
efcLoyaOpActsHtml = function () {
  if (!efcSctScreen()) return efcSctActs0();
  const b = (act, label, extra = '') => `<button type="button" class="efc-lo-btn" data-lo="${act}"${extra}><b>${label}</b></button>`;
  return b('ready', 'Walk in') + b('pistol', `Hidden pistol: ${EFC_LOYA_OP.op.pistol ? 'yes' : 'no'}`, ` aria-pressed="${!!EFC_LOYA_OP.op.pistol}"`) + b('island', 'Back to the island');
};
efcLoyaOpCardHtml = function () {
  const h = efcSctCard0(); if (!efcSctScreen()) return h;
  const op = EFC_LOYA_OP.op, place = op.place || efcLoyaWords(op.region);
  return h.replace(/(<h2[^>]*>)[^<]*/, (m, a) => a + esc('Scout ' + place)).replace(/(<dt>Loadout<\/dt><dd>)[^<]*/, '$1' + (op.pistol ? 'A pistol under the coat. They notice sooner' : 'Empty hands'));
};
efcLoyaOpClick = function (e) {
  const b = efcSctScreen() && e.target.closest && e.target.closest('button'); if (!b || b.dataset.lo !== 'pistol') { efcSctClick0(e); return; }
  const S = EFC_LOYA_OP; S.op.pistol = !S.op.pistol; S.freeInv = null; S.drawn = ''; efcLoyaOpRender(); $('efcLoActs').querySelector('[data-lo="pistol"]')?.focus();
};
efcLoyaOpGun = function () { return efcSctScreen() ? 'm9' : efcSctGunKey0(); };

/* ---------- The end ---------- */
const efcSctResult0 = efcLoyaResultOf;
efcLoyaResultOf = function (S) {
  const r = efcSctResult0(S), C = EFC_SCT, op = EFC_LOYA_RAID.op; if (!op || !op.scout) return r;
  r.scout = { seen: [...C.seen].sort((a, b) => a - b), radio: C.radio, ways: [...C.ways], mines: [...C.mines].sort((a, b) => a - b), burnt: C.burnt, pistol: !!op.pistol };
  if (r.outcome === 'extracted' && !C.seen.size && !C.radio && !C.ways.size) r.xp = Math.max(0, r.xp - EFC_LOYA_XP.extracted); // walked in and out and saw nothing: nothing learned
  return r;
};
efcOn('raid:over', () => {
  const r = EFC_LOYA_RAID.result, box = typeof $ === 'function' && $('efcSumStats'); if (!r || !r.scout || !box) return;
  const C = efcSctCount(), row = (a, b) => `<div class="st"><span>${a}</span><b>${b}</b></div>`;
  box.insertAdjacentHTML('beforeend', row('Guard posts seen', `${C.posts} of ${C.of}`) + (C.hasRadio ? row('Radio set', C.radio ? 'Found' : 'Not found') : '') + (r.scout.mines.length ? row('Minefields seen', r.scout.mines.length) : '') + row('Recognised', r.scout.burnt ? 'Yes' : 'No'));
});
efcProvide('scout:state', () => { const S = EFC_SCT; return S.on ? Object.assign(efcSctCount(), { burnt: S.burnt, drawn: S.drawn, top: S.top, why: efcSctWhy() }) : null; });
