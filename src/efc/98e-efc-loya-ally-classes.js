/* LoYa W4: the allied militia fight by class (Vincent, 22 Dec 2026). Partisan's class abilities (island/convoy/abilities.js, the class tree in
   island/band/troops.js) on the allies of 98-efc-loya-allies.js: names, cooldowns, ranges and amounts are Partisan's and
   tools/dev/efc/test-loya-ally-classes.mjs checks them against those files. A fighter keeps the abilities of the classes it came through.
   - Heal ('Patch up', 'Adrenaline'): a medic comes to you or to a hurt ally, kneels and patches him up. Your health does not come back by itself in a raid.
   - Revive ('Revive'): a surgeon brings a fallen ally back into the raid, and gets you up with more health than the others do.
   - Suppress ('Covering fire', 'Hose down', 'Fire mission'): real bursts at a hostile who ducked or who is firing on you; those round the
     point are pinned. 'Suppressing marksman': each shot pins its target. A gunner's rounds suppress harder, more so with the bipod down.
   - Smoke ('Smoke out'): the engine's own smoke grenades between the hostiles and a friend who is down, treated or badly hurt.
   - Steady shot ('Hold breath'): a marksman's next shot has almost no spread.
   Partisan's suppression runs 0 to 1 and the engine's (b.suppr) 0 to 1.5: SUPP converts. In Partisan the player presses the button; here the ally
   picks the moment. An ally with an order other than Follow keeps its post and helps only within reach. Rockets and scouting are in 98g, on the
   same tables; sandbags and mines are in 98o, grenade launchers, charges, strike
   drones and jamming in 98p, moves and stealth in 98u. Not carried over: the blast of 'Fire mission'. */
const EFC_AC = {
  SUPP: 1.5,
  // class: [the class it comes from, its abilities used here]
  tree: {
    volunteer: [null], fighter: ['volunteer', 'Take cover'], insurgent: ['fighter'], heavy: ['insurgent'], guerrilla: ['insurgent', 'Covering fire'], skirmisher: ['insurgent'],
    machinegunner: ['heavy', 'Deploy bipod', 'Beaten zone'], heavygunner: ['machinegunner', 'Hose down'], gunteamleader: ['heavygunner', 'Fire mission', 'Interlocking fire'],
    grenadier: ['heavy', 'Lob', 'Flush out'], breacher: ['grenadier', 'Breach'], demolitionist: ['breacher', 'Shaped charge', 'Chain reaction'], antiarmour: ['heavy', 'Rocket'], tankhunter: ['antiarmour', 'Weak spots', 'Tandem round'], atgmteam: ['tankhunter', 'Guided missile'],
    rifleman: ['guerrilla', 'Bound'], veteran: ['rifleman'], squadleader: ['veteran', 'Rally'], shocktrooper: ['veteran', 'Assault'],
    engineer: ['guerrilla', 'Dig in', 'Clear mines'], sapper: ['engineer', 'Lay mines', 'Improvised charge'], mastersapper: ['sapper', 'Kill zone', 'Remote detonation'], fortifier: ['engineer', 'Bunker', 'Repair'],
    medic: ['guerrilla', 'Patch up', 'Drag'], surgeon: ['medic', 'Revive'], combatdoctor: ['surgeon', 'Nobody left behind', 'Adrenaline'],
    droneop: ['guerrilla', 'Recon drone', 'Spotter'], fpvpilot: ['droneop', 'FPV strike', 'Fast hands'], swarmcommander: ['fpvpilot', 'Swarm', 'Hardened link'], overwatchop: ['droneop', 'Overwatch', 'Laser mark'],
    signaller: ['guerrilla', 'Radio net', 'Listen in'], radioman: ['signaller', 'Relay', 'Call for help'], ewspecialist: ['radioman', 'Jam', 'Spoof'],
    scout: ['skirmisher', 'Scout ahead'], recon: ['scout', 'Mark route'], pathfinder: ['recon', 'Forward observer', 'Lead in'], ghost: ['recon', 'Silent kill'],
    marksman: ['skirmisher', 'Hold breath'], sharpshooter: ['marksman', 'Suppressing marksman'], sniper: ['sharpshooter'], countersniper: ['sharpshooter', 'Return fire'],
    saboteur: ['skirmisher', 'Sabotage'], infiltrator: ['saboteur', 'Smoke out', 'Disguise'], shadow: ['infiltrator', 'Behind the lines', 'Cut the wires'],
  },
  // cd: seconds; range: metres to the point aimed at; r: radius; amount: health, or suppression 0 to 1; dur: seconds of fire or treatment
  act: {
    'Patch up': { cd: 12, range: 0, amount: 30, reach: 3, dur: 4 }, Adrenaline: { cd: 45, range: 0, amount: 100, reach: 4, dur: 4 },
    Revive: { cd: 40, range: 0, amount: 40, reach: 4, dur: 8 },
    'Covering fire': { cd: 14, range: 60, r: 4, amount: 0.7, dur: 3 }, 'Hose down': { cd: 25, range: 70, r: 7, amount: 1, dur: 10 },
    'Fire mission': { cd: 35, range: 90, r: 9, amount: 1, dur: 6 }, 'Suppressing marksman': { cd: 10, range: 90, r: 2, amount: 0.8, dur: 3 },
    // rockets (98g): blast, dmg and veh as Partisan's rounds stand to its plain RPG round
    Rocket: { cd: 12, range: 80, load: 'rpg' }, 'Tandem round': { cd: 20, range: 80, load: 'tandem' }, 'Guided missile': { cd: 40, range: 130, load: 'atgm' },
    // scouting (98g): spot = metres round the point, mark = seconds the hostiles stay marked
    'Scout ahead': { cd: 25, range: 50, spot: 25, mark: 15 }, 'Mark route': { cd: 30, range: 0, spot: 30, mark: 10, unseen: 6 }, 'Recon drone': { cd: 25, range: 80, spot: 40, mark: 20 },
    Overwatch: { cd: 60, range: 0, spot: 50, mark: 60 }, 'Laser mark': { cd: 15, range: 90, spot: 3, mark: 20, r: 2, amount: 0.3, dur: 2 }, 'Listen in': { cd: 30, range: 0, spot: 60, mark: 10 },
    // sandbags and mines (98o): works = seconds of work, len = metres of wall, mines = how many in the row, lift = metres round him
    'Dig in': { cd: 30, range: 4, works: 6, len: 3 }, Bunker: { cd: 50, range: 4, works: 15, len: 4 }, 'Lay mines': { cd: 30, range: 12, works: 6.6, mines: 3 },
    'Kill zone': { cd: 60, range: 14, works: 30, mines: 5, len: 4 }, 'Clear mines': { cd: 20, range: 0, works: 3, lift: 6 },
    'Improvised charge': { cd: 35, range: 12, works: 4, mines: 1 },
    // blasts and jamming (98p): works = seconds to set a charge, charge = what it does to a vehicle (Partisan's points), drones = how many, jam = seconds
    Lob: { cd: 10, range: 55, lob: 'gp' }, Breach: { cd: 16, range: 10, works: 3, r: 4, amount: 1, blast: [3, 60] }, 'Shaped charge': { cd: 30, range: 6, works: 3, charge: 420 },
    Sabotage: { cd: 30, range: 5, works: 6, charge: 300 }, 'FPV strike': { cd: 20, range: 150, drones: 1 }, Swarm: { cd: 45, range: 150, drones: 3 }, Jam: { cd: 45, range: 0, jam: 30 },
    'Smoke out': { cd: 20, range: 30 }, 'Hold breath': { cd: 8, range: 0 }, 'Deploy bipod': { cd: 1, range: 0 },
    // moves, stealth and nerve (98u): dash = seconds, mult = Partisan's pace, rally = metres in which nerves come back, hide = seconds unseen, kill and hear = metres, cut = seconds
    'Take cover': { cd: 10, range: 0, dash: 1.5, mult: 1.8 }, Bound: { cd: 8, range: 0, dash: 2, mult: 1.7 }, Assault: { cd: 25, range: 0, dash: 5, mult: 1.4, rally: 3 },
    Rally: { cd: 25, range: 0, rally: 20 }, 'Call for help': { cd: 60, range: 0, rally: 40, amount: 25 }, Drag: { cd: 10, range: 0, haul: 10, amount: 15 },
    'Lead in': { cd: 50, range: 0, hide: 12 }, Disguise: { cd: 45, range: 0, hide: 15 }, 'Behind the lines': { cd: 60, range: 0, hide: 20 },
    'Silent kill': { cd: 12, range: 0, kill: 3 }, 'Return fire': { cd: 30, range: 0, back: 20 }, Spoof: { cd: 40, range: 90, hear: 50 }, 'Cut the wires': { cd: 60, range: 0, cut: 60 },
  },
  // passives: cool = the cooldown multiplier, supp = how much harder its rounds suppress, veh = damage to vehicles, work = how fast he builds (98o)
  pass: {
    'Weak spots': { veh: 1.5 }, 'Chain reaction': { veh: 1.2 },
    'Beaten zone': { supp: 1.3 }, 'Interlocking fire': { supp: 1.2 }, 'Flush out': { supp: 1.1 }, 'Remote detonation': { cool: 0.85 }, Repair: { work: 1.2 }, 'Nobody left behind': { cool: 0.8 },
    Spotter: { cool: 0.9 }, 'Fast hands': { cool: 0.6 }, 'Hardened link': { cool: 0.9 }, 'Radio net': { cool: 0.9 }, Relay: { cool: 0.9 }, 'Forward observer': { cool: 0.85 },
  },
  steady: 0.2, bipod: 0.55, bipodSupp: 1.25, gunSupp: 0.34 / 0.22, // Partisan's spread with each, and its PKM's suppression a round against the AK's
  seek: 25,   // m a medic goes from you or from himself for a hurt friend
  hurt: 0.75, mate: 55, // a medic comes at this share of your health; at this health of an ally (their own comes back out of a fight)
  after: 2,   // s the hostiles stay pinned after the last round ('Covering fire': "pinned 2 s longer")
  brave: 9,   // m: with a hostile in sight this close, the gun comes before the bandage
  pins: new Map(), // hostile -> { v, until }
  next: 0,
};

/* ---------- What an ally can do ---------- */
/* { has: Set of names, cool, supp } for a class id; an unknown class has nothing */
function efcAcKit(cls) {
  const has = new Set(); let cool = 1, supp = 1;
  for (let c = cls; c && Object.hasOwn(EFC_AC.tree, c); c = EFC_AC.tree[c][0]) for (const n of EFC_AC.tree[c].slice(1)) {
    has.add(n); const P = EFC_AC.pass[n]; if (P) { cool *= P.cool || 1; supp *= P.supp || 1; }
  }
  return { has, cool, supp };
}
function efcAcOf(b) {
  const A = b.efcAlly;
  if (!A.ac) A.ac = Object.assign(efcAcKit(A.cls), { cd: {}, task: null, burst: null, steady: null, still: 0, smoke: null, shots: 0, down: 0 });
  return A.ac;
}
function efcAcReady(b, name) { const K = efcAcOf(b); return K.has.has(name) && MATCH.time >= (K.cd[name] || 0); }
/* Partisan's useAbility: the cooldown starts and he calls it out (not the bipod nor the held breath) */
function efcAcUse(b, name) {
  const K = efcAcOf(b); K.cd[name] = MATCH.time + EFC_AC.act[name].cd * K.cool;
  if (name !== 'Hold breath' && name !== 'Deploy bipod') efcBanterSay(b, name + '!', 'ab-' + name, 2);
  efcAllyLog('ability', { who: b.name, name });
}
/* The plan of the raid carries the class (b.efcAlly.cls, 98); each raid starts with its cooldowns clear */
const efcAcPrepare0 = efcAllyPrepare;
efcAllyPrepare = function () {
  efcAcPrepare0();
  for (const b of EFC_ALLY.on) b.efcAlly.ac = null;
  EFC_AC.pins.clear(); EFC_AC.next = 0;
};

/* ---------- Pinned hostiles ---------- */
function efcAcPin(p, r, amount, until) {
  let n = 0;
  for (const e of entities) {
    if (!e.alive || e.off || e.isPlayer || allied(e, PL.ent) || hyp(e.pos.x - p.x, e.pos.z - p.z) > r || Math.abs(e.pos.y - p.y) > 3.5) continue;
    const v = amount * EFC_AC.SUPP, P = EFC_AC.pins.get(e); n++;
    if (P) { P.v = Math.max(P.v, v); P.until = Math.max(P.until, until); } else { EFC_AC.pins.set(e, { v, until }); e.decideT = Math.min(e.decideT, 0.2); }
  }
  return n;
}
function efcAcPinTick(now) {
  for (const [e, P] of EFC_AC.pins) { if (!e.alive || e.off || now >= P.until) EFC_AC.pins.delete(e); else e.suppr = Math.max(e.suppr || 0, P.v); }
}
/* A gunner's rounds suppress harder (his gun, his passives, the bipod) */
const efcAcRay0 = suppressAlongRay;
suppressAlongRay = function (shooter, origin, dir, endT, hitEnt) {
  const K = shooter && shooter.efcAlly && shooter.efcAlly.id ? efcAcOf(shooter) : null;
  const m = K ? K.supp * (efcAllyMg(shooter) ? EFC_AC.gunSupp : 1) * (K.bipod ? EFC_AC.bipodSupp : 1) : 1;
  if (m <= 1) return efcAcRay0(shooter, origin, dir, endT, hitEnt);
  const was = entities.map((e) => e.suppr || 0);
  efcAcRay0(shooter, origin, dir, endT, hitEnt);
  entities.forEach((e, i) => { const d = (e.suppr || 0) - was[i]; if (d > 0) e.suppr = Math.min(1.5, was[i] + d * m); });
};

/* ---------- Steady shot and bipod: a smaller aim error (98 gives each ally its own difficulty) ---------- */
const efcAcDiff0 = efcAiDiff;
efcAiDiff = function (b) {
  const D = efcAcDiff0(b), K = b && b.efcAlly && b.efcAlly.ac; if (!K || (!K.steady && !K.bipod)) return D;
  const k = K.steady ? 'dSteady' : 'dBipod';
  return K[k] || (K[k] = Object.assign({}, D, { err: D.err * (K.steady ? EFC_AC.steady : EFC_AC.bipod) }));
};
function efcAcSteadyTick(b, K, now) {
  const A = b.arms, n = A.shots, fired = n !== K.shots, vis = b.visible && b.target && b.target.alive; K.shots = n;
  if (fired && vis && efcAcReady(b, 'Suppressing marksman')) {
    const S = EFC_AC.act['Suppressing marksman']; efcAcUse(b, 'Suppressing marksman'); efcAcPin(b.target.pos, S.r, S.amount, now + S.dur);
  }
  if (K.steady) { if (fired || !vis || now - K.steady > 4) K.steady = null; }
  else if (vis && !fired && !A.reload && b.reactT <= 0 && b.pos.distanceTo(b.target.pos) > 10 && efcAllyFree(b) && efcAcReady(b, 'Hold breath')) { K.steady = now; A.bloom = 0; efcAcUse(b, 'Hold breath'); }
}
function efcAcBipodTick(b, K, dt) {
  if (!K.has.has('Deploy bipod')) return;
  K.still = hyp(b.vel.x, b.vel.z) < 0.4 && b.onGround ? K.still + dt : 0;
  K.bipod = K.still > EFC_AC.act['Deploy bipod'].cd;
}

/* ---------- Suppressing fire ---------- */
const _acE = new V3(), _acP = new V3(), _acC = new V3();
/* From his eyes to the point: open, or stopped by what the hostile hides behind; and nobody of ours in the way */
function efcAcLine(b, p) {
  const o = entEye(b, _acE), L = o.distanceTo(p); if (L < 6) return false;
  const d = _acP.copy(p).sub(o).divideScalar(L), w = rayWorld(o.x, o.y, o.z, d.x, d.y, d.z, L, 1);
  if (w && w.t < L - 4) return false;
  return !efcAcFriend(b, o, d, L);
}
function efcAcFriend(b, o, d, L) {
  return entities.some((e) => {
    if (e === b || !e.alive || e.off || !allied(e, b)) return false;
    const c = entChest(e, _acC).sub(o), t = c.dot(d);
    return t > 0 && t < L + 2 && c.addScaledVector(d, -t).lengthSq() < 0.8;
  });
}
/* Worth it: the hostile he was fighting has ducked, or is firing on us, or has friends about him */
function efcAcMark(b, now, range) {
  const T = b.target; if (!T || !T.alive || T.off) return null;
  const vis = b.visible; if (!vis && now - b.lastSeenT > 6) return null;
  const at = vis ? T.pos : b.lastKnown, L = b.pos.distanceTo(at); if (L < 8 || L > range) return null;
  const mates = entities.filter((e) => e !== T && e.alive && !e.off && !allied(e, b) && e.pos.distanceTo(at) < 7).length;
  if (vis && !mates && now - T.lastShotT > 1.5) return null;
  return new V3(at.x, at.y + 1.1, at.z);
}
function efcAcBurst(b, name, p) {
  const S = EFC_AC.act[name], K = efcAcOf(b), now = MATCH.time;
  K.burst = { p: p.clone(), t: now, until: now + S.dur, S, crouch: !!b.crouch, shots: b.arms.shots };
}
function efcAcCanBurst(b) {
  const K = efcAcOf(b), A = b.arms, w = armsW(b);
  return !K.burst && !K.task && !K.tube && b.health > 40 && !A.reload && b.throwT <= 0 && w.mag >= w.def.mag * 0.4 && efcAllyFree(b);
}
function efcAcSuppressTick(b, K, now) {
  const B = K.burst;
  if (B) { // over when its time is up, the magazine is empty, he is hurt or called away
    if (now >= B.until || b.arms.reload || armsW(b).mag <= 0 || b.health < 30 || !efcAllyFree(b)) { K.burst = null; b.forceDecide = true; return; }
    if (b.arms.shots > B.shots) efcAcPin(B.p, B.S.r, B.S.amount, now + EFC_AC.after);
    return;
  }
  if (!efcAcCanBurst(b)) return;
  for (const name of ['Fire mission', 'Hose down', 'Covering fire']) { // his highest class first (Partisan's activesFor)
    if (!efcAcReady(b, name)) continue;
    const p = efcAcMark(b, now, EFC_AC.act[name].range); if (!p || !efcAcLine(b, p)) continue;
    efcAcUse(b, name); efcAcBurst(b, name, p);
    if (name === 'Fire mission') for (const o of EFC_ALLY.on) // every machine gun within 30 m on the same point
      if (o !== b && o.alive && efcAllyMg(o) && o.pos.distanceTo(b.pos) < 30 && efcAcCanBurst(o) && efcAcLine(o, p)) efcAcBurst(o, name, p);
    return;
  }
}
/* The engine turns him and pulls the trigger only on what he sees: for a burst at a point, these two seams do */
const efcAcTurn0 = efcWardenTurn;
efcWardenTurn = function (b, faceYaw, now, dt) {
  const B = b.efcAlly && b.efcAlly.ac && b.efcAlly.ac.burst;
  if (B && !b.visible) faceYaw = Math.atan2(-(B.p.x - b.pos.x), -(B.p.z - b.pos.z)) + Math.sin((now - B.t) * 2.1) * 0.02; // sweeping a little
  return efcAcTurn0(b, faceYaw, now, dt);
};
const efcAcDrive0 = efcStaggerDrive;
efcStaggerDrive = function (b, I, now) {
  const K = b.efcAlly && b.efcAlly.ac, B = K && K.burst;
  if (B) {
    I.mx = 0; I.mz = 0; I.sprint = false; I.jump = false; I.ads = true; I.crouch = B.crouch;
    if (!b.visible) {
      const o = entEye(b, _acE), L = o.distanceTo(B.p); b.pitch = Math.asin(clamp((B.p.y - o.y) / (L || 1), -1, 1));
      const on = Math.abs(angDiff(b.yaw, Math.atan2(-(B.p.x - b.pos.x), -(B.p.z - b.pos.z)))) < 0.06, d = _acP.set(-Math.sin(b.yaw) * Math.cos(b.pitch), Math.sin(b.pitch), -Math.cos(b.yaw) * Math.cos(b.pitch));
      const go = on && !b.arms.reload && now >= (b.blindT || 0) && !efcAcFriend(b, o, d, L);
      if (b.weapon.auto) I.fire = go && (now - B.t) % 0.95 < 0.6; // bursts of about six
      else if (go && b.tapCd <= 0 && b.arms.fireCd <= 0) { I.firePressed = true; b.tapCd = 0.3; }
    }
  }
  if (K && K.task && K.task.work > 0) { I.fire = false; I.firePressed = false; } // his hands are full
  efcAcDrive0(b, I, now);
};

/* ---------- Medic and surgeon ---------- */
function efcAcMax(e) { return e === PL.ent ? efcHealthMax() : 100; }
function efcAcFallen(e) { return !e.alive && !e.off && !e.efcOff; }
/* Whom to help and with what: a fallen ally first, then you, then the ally worst off */
function efcAcPatient(b, now) {
  const post = b.efcAlly.order.type !== 'follow', near = (e, act) => b.pos.distanceTo(e.pos) <= (post ? EFC_AC.act[act].reach : EFC_AC.seek);
  const taken = (e) => EFC_ALLY.on.some((o) => o !== b && o.alive && o.efcAlly.ac && o.efcAlly.ac.task && o.efcAlly.ac.task.e === e);
  if (efcAcReady(b, 'Revive')) {
    const f = EFC_ALLY.on.filter((e) => e !== b && efcAcFallen(e) && now - efcAcOf(e).down > 1.5 && near(e, 'Revive') && (post || e.pos.distanceTo(PL.ent.pos) < EFC_AC.seek * 1.5) && !taken(e))
      .sort((x, y) => x.pos.distanceTo(b.pos) - y.pos.distanceTo(b.pos))[0];
    if (f) return { e: f, name: 'Revive' };
  }
  const me = PL.ent, hurt = [];
  if (me.alive && !me.efcDowned && me.health < efcAcMax(me) * EFC_AC.hurt) hurt.push(me);
  for (const o of EFC_ALLY.on) if (o !== b && o.alive && o.health < EFC_AC.mate) hurt.push(o);
  hurt.sort((x, y) => (y === me) - (x === me) || x.health - y.health);
  for (const e of hurt) {
    if (taken(e)) continue;
    const name = e.health < 35 && efcAcReady(b, 'Adrenaline') ? 'Adrenaline' : 'Patch up';
    if (efcAcReady(b, name) && near(e, name)) return { e, name };
  }
  return null;
}
function efcAcDrop(b) { const K = efcAcOf(b); if (!K.task) return; K.task = null; b.forceDecide = true; EFC_ALLY.next = 0; }
function efcAcCareTick(b, K, dt, now) {
  const Q = K.task, close = b.visible && b.target && b.target.alive && b.pos.distanceTo(b.target.pos) < EFC_AC.brave;
  if (!Q) {
    if (now < (K.look || 0) || K.burst || close || PL.ent.efcDowned || EFC_ALLY.rescuer) return;
    K.look = now + 0.5;
    const c = efcAcPatient(b, now); if (!c) return;
    K.task = { e: c.e, name: c.name, work: 0, t: now }; delete b.efcAlly.order.settled; efcAllyRoam(b); b.holdT = 0; b.goal = null; b.path = null; EFC_ALLY.next = 0;
    return;
  }
  const e = Q.e, S = EFC_AC.act[Q.name], up = Q.name === 'Revive';
  if ((up ? !efcAcFallen(e) : !e.alive || e.health >= efcAcMax(e)) || e.efcDowned || EFC_ALLY.rescuer || (close && !Q.work) || (!Q.work && now - Q.t > 20)) { if (now - Q.t > 20) K.look = now + 10; efcAcDrop(b); return; }
  if (hyp(b.pos.x - e.pos.x, b.pos.z - e.pos.z) > (Q.work ? S.reach : Math.min(S.reach, 2)) || Math.abs(b.pos.y - e.pos.y) > 1.6 || now - b.lastHitT < 0.5) { Q.work = 0; return; }
  if (!Q.work) efcAllyLog('treat', { who: b.name, name: Q.name, whom: e === PL.ent ? 'you' : e.name });
  if ((Q.work += dt) < S.dur) return;
  efcAcUse(b, Q.name);
  if (up) efcAcRise(e, S.amount); else efcAcGive(e, S.amount);
  if (e === PL.ent) hudMsg(`Patched up by ${b.name}`, 'ally', 2);
  efcAcDrop(b);
}
/* Health for a friend. In a large battle (99zx) your own health is kept on the page, so it is told */
function efcAcGive(e, n) {
  e.health = Math.min(efcAcMax(e), e.health + n); if (e.suppr) e.suppr = 0;
  if (e === PL.ent && EFC_CORE2.worker) efcC2Call('efcAcGive', [e, n]);
}
/* A fallen ally gets up where he fell */
function efcAcRise(e, health) {
  const A = e.efcAlly, nades = e.nades;
  A.rise = new V3(e.pos.x, e.pos.y, e.pos.z); A.rise.yaw = e.yaw;
  spawnEntity(e); A.rise = null;
  e.health = health; e.nades = nades; e.respawnT = Infinity;
  A.order = { type: 'follow' }; A.slot = null; A.stuck = 0; A.lostT = 0; A.failT = -99; A.ac.task = A.ac.burst = null; EFC_ALLY.next = 0;
  hudMsg(`${e.name} is back up`, 'ally', 2);
  efcAllyLog('risen', { who: e.name });
}
const efcAcSpawn0 = efcWardenSpawn;
efcWardenSpawn = function (e) { return e.efcAlly && e.efcAlly.rise ? e.efcAlly.rise : efcAcSpawn0(e); };
efcOn('died', (v) => { if (v.efcAlly && v.efcAlly.id) { const K = efcAcOf(v); K.down = MATCH.time; K.task = K.burst = K.steady = K.smoke = null; } });
/* The way to the patient is his place in the group; meanwhile he does not go hunting, and kneels to work */
const efcAcSlot0 = efcAllySlot;
efcAllySlot = function (b, taken) { const Q = efcAcOf(b).task; return Q ? Q.e.pos.clone() : efcAcSlot0(b, taken); };
const efcAcDecide0 = decideTactic;
decideTactic = function (b, now) {
  const K = b.efcAlly && b.efcAlly.ac;
  if (K && K.task) { efcAllyRoam(b); return; }
  if (K && K.burst) return; // he stays where he shoots from
  efcAcDecide0(b, now);
};
const efcAcPace0 = efcWardenPace;
efcWardenPace = function (b, now, vis, sprint) {
  const r = efcAcPace0(b, now, vis, sprint), Q = b.efcAlly && b.efcAlly.ac && b.efcAlly.ac.task;
  if (Q && Q.work > 0) { b.wantCrouch = true; return false; }
  return r;
};
/* You are down: a surgeon within reach comes rather than whoever is nearest, and you get up in better shape */
const efcAcRescue0 = efcAllyRescueTick;
efcAllyRescueTick = function (dt) {
  const S = EFC_ALLY, me = PL.ent;
  if (me.alive && me.efcDowned && !(S.rescuer && S.rescuer.alive)) {
    const s = S.on.find((b) => b.alive && efcAcOf(b).has.has('Revive') && b.pos.distanceTo(me.pos) < EFC_AC.seek);
    if (s) { S.rescuer = s; s.efcAlly.rv = 0; efcAllyRoam(s); s.holdT = 0; s.goal = null; s.path = null; S.next = 0; efcAllyLog('rescue', { who: s.name }); }
  }
  efcAcRescue0(dt);
};
efcOn('downed', (e, on) => {
  const r = EFC_ALLY.rescuer;
  if (!on && e === PL.ent && e.alive && r && r.alive && efcAcOf(r).has.has('Revive')) efcAcGive(e, Math.max(0, EFC_AC.act.Revive.amount - e.health));
});

/* ---------- Smoke ---------- */
/* The hostile nearest to p that the group knows of and that can see him */
function efcAcThreat(p) {
  let best = null, bd = 60; const c = new V3(p.x, p.y + 0.8, p.z);
  for (const e of entities) {
    if (!e.alive || e.off || allied(e, PL.ent)) continue;
    const d = e.pos.distanceTo(p); if (d >= bd || d < 6) continue;
    if (MATCH.time - e.lastShotT > 3 && !EFC_ALLY.on.some((b) => b.alive && b.visible && b.target === e)) continue;
    const eye = entEye(e, _acE); if (!lineClear(eye, c) || smokeBlocks(eye, c)) continue;
    best = e; bd = d;
  }
  return best;
}
function efcAcSmokeTick(b, K, now) {
  if (K.smoke) { // the second grenade of the screen
    if (now >= K.smoke.at) { efcAcSmokeThrow(b, K.smoke.p); K.smoke = null; }
    return;
  }
  if (!efcAcReady(b, 'Smoke out') || now < (K.lookS || 0) || !b.onGround || b.throwT > 0 || !efcAllyHot() || (K.task && !K.task.jobs) || EFC_ALLY.rescuer === b && b.efcAlly.rv > 0) return;
  K.lookS = now + 0.4;
  const me = PL.ent, need = [];
  if (me.alive && (me.efcDowned || me.health < efcAcMax(me) * 0.4)) need.push(me);
  for (const o of EFC_ALLY.on) { const Q = o !== b && o.alive && o.efcAlly.ac && o.efcAlly.ac.task; if (Q && Q.work > 0) need.push(Q.e); if (o.alive && o.health < 40) need.push(o); }
  for (const e of need) {
    const T = efcAcThreat(e.pos); if (!T) continue;
    const L = e.pos.distanceTo(T.pos), k = Math.min(6, L * 0.4) / L, p = e.pos.clone().lerp(T.pos, k); // as far out as the engine's bots throw theirs
    if (p.distanceTo(b.pos) > EFC_AC.act['Smoke out'].range || !botNadeClear(b, p)) continue;
    const sx = -(T.pos.z - e.pos.z) / L * 4.5, sz = (T.pos.x - e.pos.x) / L * 4.5, q = [1, -1].map((s) => new V3(p.x + sx * s, p.y, p.z + sz * s)).find((o) => botNadeClear(b, o));
    if (K.task) efcAwStop(b, 4); // digging or a charge can wait, he goes back to it after
    efcAcUse(b, 'Smoke out'); efcAcSmokeThrow(b, p); if (q) K.smoke = { p: q, at: now + 0.9 };
    return;
  }
}
/* The engine's throw, with a smoke grenade that is not one of his two frags */
function efcAcSmokeThrow(b, p) { const type = b.nadeType, n = b.nades; b.nadeType = 'smoke'; b.nades = 1; botThrowNade(b, p); b.nadeType = type; b.nades = n; }

/* ---------- Every logic step ---------- */
function efcAcTick(dt) {
  const S = EFC_ALLY, now = MATCH.time; if (!S.on.length || !efcRaidLive()) return;
  efcAcPinTick(now);
  const slow = now >= EFC_AC.next; if (slow) EFC_AC.next = now + 0.2;
  for (const b of S.on) {
    if (!b.alive || b.off) continue;
    const K = efcAcOf(b); if (!K.has.size) continue;
    efcAcBipodTick(b, K, dt);
    efcAcSteadyTick(b, K, now);
    if (slow || K.burst) efcAcSuppressTick(b, K, now);
    if (K.has.has('Patch up')) efcAcCareTick(b, K, dt, now);
    if (K.has.has('Smoke out')) efcAcSmokeTick(b, K, now);
  }
}
efcOn('tick', efcAcTick);
