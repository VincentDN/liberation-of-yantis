/* LoYa: the town defence (Vincent, 22 Dec 2026: "Counter-attacks become a hold-the-town fight with your allies, instead of a normal extraction
   raid"). An operation with op.defend (an Occupier column marching on a freed place, island/shared/campaign/territory.js) starts you and
   your allies in the place's square, with nobody else about; the column comes in waves and wants the square. Put together from what exists:
   - the shape is Partisan's cave defence (island/convoy/levels/cave.js): time to get ready, three waves of 6, 7 and 4 parts, the second
     from two sides, a vehicle with the third; hold until the time is up or the attack is broken. Partisan's column is spread over the
     waves man for man (levels/response.js), so op.strength men come and no more;
   - who holds the square is the engine's Domination point (domBuild, domUpdate: 09i-modes.js): attackers alone in it take it, faster with
     more of them, one defender in it stops that, an empty square goes back to its owner. Its flag comes down as they take it;
   - the attackers are Wardens of one guard post, the square (40-efc-wardens.js), so walking there, holding it and the radio are theirs;
   - vehicles, the rocket crate and the objective lines are the convoy ambush's (97, 97b, 97c).
   Held: the square itself is the way home, with what you picked up. Lost: the map's ways out open and you may still get away, but the place
   is the Occupier's. The result says defence: 'held' | 'fallen' (docs/loya/BRIDGE.md). Solo only, as every LoYa raid. */
const EFC_DEF = {
  on: false, phase: 'off', // 'ready' (before the first wave), 'fight', 'held', 'fallen'
  t0: 0, waves: [], post: null, sq: null, sides: [], car: null, men: 0, crate: null, endAt: 0, homeAt: 0, paid: 0, overAt: 0, line: '',
  prep: 60, at: [60, 155, 260], hold: 380, // s: Partisan's 40, 40/105/175 and 240 at half as long again, a man on foot being slower to get about than a sprite
  parts: [6, 7, 4], strength: 12, // men when the operation does not say
  rate: 1 / 15, // the point's pace: one man alone needs 15 s to bring the flag down and 15 more to raise his own (Domination: 6 and 6)
  mrapFrom: 12, // columns of this many men bring the MRAP, smaller ones an APC
  push: [4, 9], pushFor: 7, // s an attacker shoots it out before he moves up, and moves before he may stop to shoot again
  away: 150, // m: where the vehicle waits, unseen, for its call
  gunWait: 6, // s after the last wave before the vehicle's gun starts looking for somebody
  allyTough: 0.7, // on top of EFC_ALLY.tough
  warn: 9, // s from the warning to the wave
  home: 15, // s after the fight before the square is a way out
  log: null, built: false, jobFor: false, prev: null,
};
/* Per map: the square { x, z, r, yaw (sin, cos out of the start) }, what it is called there (`spot`, else "square"), the ways in and how a call
   names them (compass words as the compass of the HUD shows them: north is -z, efcBhudHeading in 64), the roads vehicles use ({ way, axis 'x' or 'z', line: where the
   road lies on the other one, from: out of the square's sight or off the map, dir as in 97, stop, say: how its call names it }) and the rocket crate; `flag` darkens the point's flag where the map's light washes it
   out. `start` { x, z, yaw } when you begin outside the square, `free` when nobody holds it yet, `all` when the last wave comes from every
   side, `pace` for times of its own (98q). No roads, no vehicle: the last wave is on foot. A map not listed gets its hardest guard post as the square and its ways out as the ways in. */
const EFC_DEF_MAPS = {
  roadblock: {
    square: { x: -4, z: 7.6, r: 8.5, yaw: -Math.PI / 2 },
    ways: [{ x: -63, z: 3, say: 'on the west road' }, { x: 64, z: 2, say: 'on the east road' }, { x: 13, z: 62, say: 'down the goat track, south' }, { x: -10, z: -60, say: 'over the fields, north' }],
    roads: [{ way: 0, axis: 'x', line: 0, from: -120, dir: 1, stop: -23 }, { way: 1, axis: 'x', line: 0, from: 120, dir: -1, stop: 33 }],
    crate: { x: -12.5, z: 5.2 },
  },
  // Marezha
  claudov: {
    square: { x: -4, z: 9, r: 8.5, yaw: -Math.PI / 2 },
    ways: [{ x: -57, z: 50, say: 'from the pilot boat, south-west' }, { x: 71, z: -52, say: 'from the checkpoint gate, north-east' }, { x: 37, z: 68, say: 'out of the rail tunnel, south-east' }, { x: -50, z: -67, say: 'along the quay, north-west' }],
    roads: [{ way: 2, axis: 'z', line: 25, from: 72, dir: -1, stop: 9, say: 'on the yard road, south-east' }],
    crate: { x: -8.8, z: 10.9 },
  },
  // Myrtia and Vrisi (94h): beside the well; the Occupier's concrete blocks are off the street
  village: {
    square: { x: 6, z: 6.5, r: 8.5, yaw: -Math.PI / 2 },
    ways: [{ x: -63, z: 2, say: 'up the street, west' }, { x: 64, z: 2, say: 'up the street, east' }, { x: 8, z: 62, say: 'down the lane, south' }, { x: -62, z: -36, say: 'through the vineyards, north-west' }],
    roads: [{ way: 0, axis: 'x', line: 2, from: -118, dir: 1, stop: -19 }, { way: 1, axis: 'x', line: 2, from: 118, dir: -1, stop: 28 }],
    crate: { x: 0.9, z: 9.8 },
  },
  // the salt works on the coast, for a place in no seat of its own
  simoun: {
    square: { x: 0.5, z: 30.5, r: 8, yaw: Math.PI },
    ways: [{ x: 2, z: -55, say: 'across the valley, north' }, { x: -61, z: 10, say: 'from the salt flat, west' }, { x: 53, z: 32, say: 'from the east' }, { x: -36, z: 45, say: 'from the south-west' }],
    roads: [{ way: 0, axis: 'x', line: 0, from: 42, dir: -1, stop: -1, say: 'across the valley, north' }],
    crate: { x: -4.5, z: 33.5 },
  },
  // Fort Orion
  outpost: {
    square: { x: -1, z: 0.5, r: 8.5, yaw: Math.PI }, spot: 'yard',
    ways: [{ x: -14, z: -63, say: 'up the fort road, north' }, { x: 64, z: -12, say: 'up the riverbed, east' }, { x: -60, z: 2, say: 'along the west track' }, { x: 0, z: 63, say: 'down the goat track, south' }],
    roads: [{ way: 0, axis: 'z', line: -1.5, from: -110, dir: 1, stop: -36, say: 'up the fort road, north' }],
    crate: { x: -6.5, z: 3.5 },
  },
  // Yantov
  embruns: {
    square: { x: -8, z: 4, r: 8, yaw: -Math.PI / 2 }, spot: 'fish market',
    ways: [{ x: -36, z: 43, say: 'along the quay, south' }, { x: -36, z: -43, say: 'along the quay, north' }, { x: 23, z: 39, say: 'down the back streets, south-east' }, { x: 23, z: -41, say: 'down the back streets, north-east' }],
    roads: [{ way: 2, axis: 'x', line: 18, from: 9, dir: -1, stop: -8, say: 'off Harbour street, south' }, { way: 3, axis: 'x', line: -17, from: 9, dir: -1, stop: -8, say: 'off Harbour street, north' }],
    crate: { x: -14.7, z: 6.4 },
  },
  meltem: { // no road: the lanes are too narrow
    square: { x: -9, z: 6, r: 8, yaw: -Math.PI / 2 },
    ways: [{ x: -26, z: 38, say: 'from the boatyard, south' }, { x: -26, z: -38, say: 'from the boatyard, north' }, { x: 27, z: 33, say: 'through the lanes, south-east' }, { x: 27, z: -33, say: 'through the lanes, north-east' }],
  },
  floreal: {
    square: { x: 1, z: 1, r: 7, yaw: -Math.PI / 2 }, spot: 'glasshouse',
    ways: [{ x: -34, z: 21, say: 'by the west gate, south side' }, { x: -34, z: -21, say: 'by the west gate, north side' }, { x: 12, z: 43, say: 'through the south gardens' }, { x: 12, z: -43, say: 'through the north gardens' }],
    roads: [{ way: 2, axis: 'x', line: 41.5, from: -32, dir: 1, stop: -11, say: 'on the garden drive, south' }],
    crate: { x: -3.5, z: 3.5 },
  },
  givre: { // no road: benches, kiosks and carts all along Station street
    square: { x: -6, z: 0, r: 8, yaw: Math.PI / 2 }, spot: 'station hall',
    ways: [{ x: -21, z: 45, say: 'along the tracks, south' }, { x: -22, z: -41, say: 'along the tracks, north' }, { x: 14, z: 37, say: 'through the yards, south-east' }, { x: 17, z: -43, say: 'through the yards, north-east' }],
  },
  lotissement: {
    square: { x: -12, z: 0, r: 8.5, yaw: -Math.PI / 2 }, spot: 'street',
    ways: [{ x: -34, z: 32, say: 'round the villas, south-west' }, { x: 34, z: 38, say: 'round the villas, south-east' }, { x: 33, z: -38, say: 'over the common, north-east' }, { x: -33, z: -38, say: 'over the common, north-west' }],
    roads: [{ way: 0, axis: 'x', line: -1.25, from: -110, dir: 1, stop: -26, say: 'on Hill street, west' }],
    crate: { x: -18.7, z: 2.4 },
  },
  tephra: {
    square: { x: -14, z: 1, r: 8.5, yaw: 0 }, spot: 'works yard',
    ways: [{ x: 0, z: 50, say: 'down the works road, south' }, { x: 0, z: -50, say: 'up the works road, north' }, { x: 26, z: 27, say: 'from the mill yard, south-east' }, { x: 26, z: -27, say: 'from the mill yard, north-east' }],
    roads: [{ way: 0, axis: 'z', line: 0, from: 42, dir: -1, stop: 31, say: 'on the works road, south' }, { way: 1, axis: 'z', line: 1, from: -42, dir: 1, stop: -31, say: 'on the works road, north' }],
    crate: { x: -18.5, z: 4.5 },
  },
  sable: {
    square: { x: 13, z: 3, r: 8, yaw: -Math.PI / 2 }, spot: 'covered market',
    ways: [{ x: 0, z: 42, say: 'down Main street, south' }, { x: 0, z: -42, say: 'up Main street, north' }, { x: -33, z: -20, say: 'from the olive terraces, west' }, { x: 31, z: 38, say: 'from the greenhouses, south-east' }],
    roads: [{ way: 0, axis: 'z', line: 1.25, from: 39, dir: -1, stop: 8, say: 'on Main street, south' }, { way: 1, axis: 'z', line: 1.25, from: -39, dir: 1, stop: -8, say: 'on Main street, north' }],
    crate: { x: 18, z: 3.5 },
  },
};
/* What the place held is called, in the lines the player reads: a town's square; 98f has the camp's own */
const EFC_DEF_WORDS = {
  town: { spot: 'square', load: 'They want it back. Hold the square until they give up.', held: 'Take what they left, then go home from the square.', home: 'Go home from the square' },
};
const EFC_DEF_PACE = { prep: EFC_DEF.prep, at: EFC_DEF.at, hold: EFC_DEF.hold, parts: EFC_DEF.parts }; // a layout's own: `pace` (98q)
function efcDefWords(op = EFC_LOYA_RAID.op) {
  const T = op && EFC_DEF_MAPS[efcDefMap(op) || op.map], s = T && T.spot, W = EFC_DEF_WORDS;
  return !s ? W.town : (W[s] ??= { spot: s, load: `They want it back. Hold the ${s} until they give up.`, held: `Take what they left, then go home from the ${s}.`, home: `Go home from the ${s}` });
}
function efcDefSpot() { const w = efcDefWords().spot; return w[0].toUpperCase() + w.slice(1); }
/* Which map a defence is fought on (GREATEST.md W46): the ground where the place was freed. That is the operation's own map, the one the island
   gives every raid on the place (MAP_OF in island/loya/bridge.js; in Yantov the district), and Kastri for Fort Orion. A camp the band fell back
   to (98f) is fought where that camp is walked through (98m): the farm at the crossroads, or the fort. null: the operation keeps its map */
function efcDefMap(op) { return op.region === 'fort-orion' ? 'outpost' : op.camp || !EFC_DEF_MAPS[op.map] && !(typeof EFC_LOYA_DISTRICT_OPS !== 'undefined' && EFC_LOYA_DISTRICT_OPS[op.map]) ? 'roadblock' : null; }
const efcDefMissionMap0 = efcLoyaMissionMap;
efcLoyaMissionMap = function (op) { return op && op.defend ? efcDefMap(op) : efcDefMissionMap0(op); };

function efcDefLog(k, o) { if (EFC_DEF.log) EFC_DEF.log.push(Object.assign({ k, t: +(MATCH.time - EFC_DEF.t0).toFixed(1) }, o)); }
const efcDefBrief0 = efcLoyaBrief;
efcLoyaBrief = function (op) { return op && op.defend ? `Defend ${op.defend}: hold the ${efcDefWords(op).spot} with your allies until their attack breaks` : efcDefBrief0(op); };
/* Is the raid that is starting or running a defence? */
function efcDefWant() { const L = EFC_LOYA_RAID; return !!(L.op && L.op.defend && !L.result && !MATCH.online); }
function efcDefMen() { const n = EFC_LOYA_RAID.op && EFC_LOYA_RAID.op.strength; return clamp(Math.round(n > 0 ? n : EFC_DEF.strength), 3, 24); }
function efcDefPlace() { const op = EFC_LOYA_RAID.op; const n = (op && op.defend) || 'The town'; return n[0].toUpperCase() + n.slice(1); }

/* ---------- The place is ours: green flags with the seahorse (98n) instead of the Occupier's red. The same map with the other flags is another map, as in 96b ---------- */
function efcDefFor(id) { return efcDefWant() && EFC_DEF.map === mapById(id).id; }
const efcDefReady0 = mapReady, efcDefEnsure0 = mapEnsure, efcDefBuild0 = mapBuild, efcDefUnload0 = mapUnload;
mapReady = function (id) { return efcDefReady0(id) && EFC_DEF.built === efcDefFor(id); };
mapEnsure = function (id) {
  const m = mapById(id).id, want = efcDefFor(m);
  if (MAPL.jobId === m && EFC_DEF.jobFor !== want) MAPL.jobId = null; // a new job, after the running one
  EFC_DEF.jobFor = want;
  return efcDefEnsure0(id);
};
mapBuild = function (id) { EFC_DEF.built = efcDefFor(id); EFC_LC_FLAG.color = EFC_DEF.built ? EFC_LC_FLAG.ours : EFC_LC_FLAG.theirs; return efcDefBuild0(id); };
mapUnload = function () { efcDefUnload0(); EFC_DEF.built = false; EFC_LC_FLAG.color = EFC_LC_FLAG.theirs; };

/* The loading screen names the place, not the map */
const efcDefLoad0 = EFC.services['load:screen'];
efcProvide('load:screen', (m) => {
  const r = efcDefLoad0(m);
  if (m && efcDefFor(m.id)) for (const [id, t] of [['mlName', efcDefPlace()], ['mlDesc', efcDefWords().load]]) { const el = document.getElementById(id); if (el) el.textContent = t; }
  return r;
});

/* ---------- Nobody on the map but the attackers ---------- */
const efcDefNumber0 = efcWardenNumber;
efcWardenNumber = function (squads, id) { return !id && efcDefWant() ? 0 : efcDefNumber0(squads, id); };
const efcDefFoes0 = EFC.services['ally:foes'];
efcProvide('ally:foes', () => (efcDefWant() ? 0 : efcDefFoes0()));
const efcDefEsc0 = efcEscOn;
efcEscOn = function () { return !EFC_DEF.on && efcDefEsc0(); }; // the column is all they send
const efcDefRecover0 = efcRecoverable;
efcRecoverable = function () { return !EFC_DEF.on && efcDefRecover0(); }; // the place fell with you: nothing to go back into
const efcDefPool0 = efcEscPool;
efcEscPool = function () { return EFC_DEF.on ? [] : efcDefPool0(); };

/* The attackers are made when the raid is ordered, so the loading screen builds them with everybody else, and dressed when they are placed */
function efcDefBots() { return efcWardenBots().filter((b) => !b.efcMarksman && !b.efcShield).slice(0, efcDefMen()); }
efcOn('loya:raidStart', (e) => {
  EFC_DEF.map = e && e.map ? mapById(e.map).id : null;
  if (efcDefWant()) for (let k = efcWardenBots().length; k < efcDefMen(); k++) { const b = makeBot(1, k % 6); b.efcOff = true; }
});
efcOn('raid:placed', () => {
  efcDefClear();
  if (!efcDefWant()) return;
  const S = EFC_DEF, L = efcDefLayout(), W = EFC.wd; S.on = true; S.phase = 'ready'; S.t0 = MATCH.time;
  S.sides = L.ways; Object.assign(S, EFC_DEF_PACE, L.pace); S.taken = !L.free; S.roads = L.roads || []; S.layout = L;
  const y = efcDefFloor(L.square.x, L.square.z); S.at0 = new V3(y.x, y.y, y.z);
  // the square is their only post
  S.post = { i: 0, x: S.at0.x, z: S.at0.z, r: L.square.r, n: 0, elite: false, y: S.at0.y, nodes: null, members: [], patrolT: Infinity, alertT: -99 };
  W.posts = [S.post]; W.used = [];
  const bots = efcDefBots(); S.men = bots.length;
  for (const b of bots) { b.efcOff = false; b.efcTeam0 = b.team; b.team = 1; } // in a raid only squads count, but the point goes by team: they are all the other side
  efcWardenDress();
  for (const b of bots) { b.efcOff = true; b.off = true; b.alive = false; b.respawnT = Infinity; }
  efcDefPlan(bots);
});
/* Out of this map's data, or its line in the table */
function efcDefLayout() {
  const T = EFC_DEF_MAPS[MAPL.id]; if (T) return T;
  const md = efcCall('map:data') || {}, G = md.guards || [], g = G.find((q) => q.elite) || G[0] || { x: 0, z: 0 };
  const far = (p) => hyp(p.x - g.x, p.z - g.z), ways = (md.extracts || []).slice().sort((a, b) => far(b) - far(a)).map((x) => ({ x: x.x, z: x.z, say: 'by the ' + x.name.toLowerCase() }));
  return { square: { x: g.x, z: g.z, r: 8, yaw: 0 }, ways: ways.length ? ways : [{ x: g.x, z: g.z - 60, say: 'from outside' }] };
}
function efcDefFloor(x, z) { const id = navNode(x, gy0(x, z), z); return id >= 0 ? new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]) : new V3(x, gy0(x, z), z); }

/* The gunship wreck lies in the Suburbs' street: out of the way while you hold it, where 97l lays it for its own vehicle */
const efcDefWreck0 = efcGunshipFindSpot;
// eslint-disable-next-line no-func-assign
efcGunshipFindSpot = function () { const R = efcDefWant() && EFC_ARM_MAPS[MAPL.id]; return (R && R.wreck) || efcDefWreck0(); };

/* You start in the square; the allies find their places round you (98) */
const efcDefInsert0 = efcRaidInsert;
efcRaidInsert = function (e) {
  if (!efcDefWant() || !e.isPlayer) return efcDefInsert0(e);
  const L = efcDefLayout(), q = L.start || L.square; e.efcYaw = q.yaw + Math.PI; e.efcYawDoor = false;
  return efcDefFloor(q.x, q.z);
};

/* ---------- The waves ---------- */
/* Every man of the column has a wave and a side: the first wave from one, the second from two others, the last from a road with the vehicle.
   Which sides is drawn from the operation's seed */
function efcDefPlan(bots) {
  const S = EFC_DEF, rng = efcRng((EFC_LOYA_RAID.op.seed >>> 0) || 1), N = S.sides.length, first = Math.floor(rng() * N), road = S.roads.length ? S.roads[Math.floor(rng() * S.roads.length)] : null;
  const all = S.parts.reduce((a, b) => a + b, 0), last = road ? road.way : (first + 1) % N, others = S.sides.map((_, i) => i).filter((i) => i !== first);
  const second = others.length > 1 ? [others[Math.floor(rng() * others.length)]] : others.slice();
  if (others.length > 1) second.push(others.filter((i) => i !== second[0])[0]);
  const sides = [[first], second.length ? second : [first], S.layout.all ? S.sides.map((_, i) => i) : [last]];
  let from = 0;
  S.waves = S.parts.map((p, i) => {
    const to = i === 2 ? bots.length : Math.min(bots.length, from + Math.max(1, Math.round((bots.length * p) / all))), men = bots.slice(from, to); from = to;
    return { i, at: S.at[i], sides: sides[i], men, road: i === 2 ? road : null, warned: false, out: false };
  });
}
function efcDefA(n) { const caps = /^[A-Z]{2}/.test(n); return /^([AEIOU]|MRAP)/.test(n) ? 'An ' + (caps ? n : n.toLowerCase()) : 'A ' + (caps ? n : n.toLowerCase()); }
const EFC_DEF_SAY = ['Contact! A squad {0}.', 'They are coming {0}. Others {1}.', 'Headlights {0}! {v}.']; // Partisan's calls (cave.js) with the side
function efcDefWarn(w) {
  w.warned = true;
  const S = EFC_DEF, say = w.sides.map((i) => S.sides[i].say), car = S.car;
  let t = EFC_DEF_SAY[w.i].replace('{0}', (w.road && w.road.say) || say[0]).replace('{1}', say[1]).replace('{v}', car ? efcDefA(car.K.name) : '');
  if (w.i === 1 && !say[1]) t = `More of them ${say[0]}.`;
  if (w.i === 2 && S.layout.all) t = 'They are coming from everywhere!'; // Partisan's (hilltop.js)
  else if (w.i === 2 && !w.road) t = `The last of them are coming ${say[0]}.`;
  hudMsg(t, 'enemy', 5); efcDefLog('warn', { i: w.i, t });
  if (w.road && car) { car[car.axis] = w.road.from; efcVehPlace(car, false); car.root.visible = true; car.want = EFC_AMB.speed; car.v = EFC_AMB.speed; car.stopAt = w.road.stop; car.hold = false; }
  efcEmit('defence:wave', w.i);
}
/* Where they walk in: ground near the way in that nobody on your side sees, else the farthest of it */
function efcDefEntry(way) {
  const S = EFC_DEF, N = [], H = entities.filter((e) => e.alive && !e.off && e.squad !== 'w'), eye = new V3(), at = new V3();
  for (let r = 0; r <= 10; r += 2) for (let k = 0; k < (r ? 10 : 1); k++) {
    const a = (k / 10) * TAU, x = way.x + Math.sin(a) * r, z = way.z + Math.cos(a) * r, id = navNode(x, gy0(x, z), z);
    if (id < 0 || NAV.comp[id] !== NAV.mainComp || hyp(NAV.nx[id] - x, NAV.nz[id] - z) > 2 || N.some((p) => hyp(p.x - NAV.nx[id], p.z - NAV.nz[id]) < 1.3)) continue;
    const p = new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]); at.set(p.x, p.y + 1.4, p.z);
    p.seen = H.some((h) => lineClear(entEye(h, eye), at)); p.far = hyp(p.x - S.at0.x, p.z - S.at0.z); N.push(p);
  }
  return N.sort((a, b) => a.seen - b.seen || b.far - a.far);
}
function efcDefSend(w) {
  const S = EFC_DEF, now = MATCH.time, spots = w.sides.map((i) => efcDefEntry(S.sides[i])); w.out = true;
  w.men.forEach((b, k) => {
    const L = spots[k % spots.length], n = Math.floor(k / spots.length), s = L.length ? L[n % L.length].clone() : efcDefFloor(S.sides[w.sides[0]].x, S.sides[w.sides[0]].z);
    s.yaw = Math.atan2(-(S.at0.x - s.x), -(S.at0.z - s.z));
    b.efcOff = false; b.off = false; b.efcStayDead = true; b.efcStarted = true; b.efcPost = 0; b.efcSpot = s; S.post.members.push(b);
    spawnEntity(b); initTactics(b); b.warnT = now + 900; b.efcDefWay = w.sides[k % w.sides.length]; // on alert: no casual walk
  });
  efcDefLog('send', { i: w.i, n: w.men.length, sides: w.sides });
}
function efcDefLeft() { return EFC_DEF.waves.reduce((n, w) => n + w.men.filter((b) => (w.out ? b.alive && !b.efcRout && !efcCall('break:out', b) : true)).length, 0); }

/* A squad pinned in a long exchange of fire far from the square moves up, a few at a time; Partisan's attackers always have the square as
   their goal (sim-units.js), the engine's would shoot it out from the first wall */
const efcDefDecide0 = decideTactic;
decideTactic = function (b, now) {
  const S = EFC_DEF;
  if (!S.on || b.squad !== 'w') { efcDefDecide0(b, now); return; }
  if (b.efcRout) { if (b.tactic !== 'roam') { releaseCover(b); b.tactic = 'roam'; b.goal = null; b.path = null; b.atCover = false; b.holdT = 0; } return; }
  efcDefDecide0(b, now);
  if (b.tactic === 'roam' || hyp(b.pos.x - S.at0.x, b.pos.z - S.at0.z) < S.post.r * 0.8 || b.weapon.ai.sniper) { b.efcDefT = now; return; }
  if (now - (b.efcDefT ?? now) < (b.efcDefWait ??= rand(S.push[0], S.push[1])) || b.health < 40 || b.arms.reload) { b.efcDefT ??= now; return; }
  if (now - b.efcDefT > b.efcDefWait + S.pushFor) { b.efcDefT = now; b.efcDefWait = rand(S.push[0], S.push[1]); return; } // moved long enough: time to fight again
  releaseCover(b); b.tactic = 'roam'; b.goal = null; b.path = null; b.atCover = false; b.holdT = 0;
};
/* The attack is over and some are left: they go back the way they came */
const efcDefGoal0 = efcWardenGoal;
efcWardenGoal = function (b, now) {
  if (!EFC_DEF.on || !b.efcRout) return efcDefGoal0(b, now);
  const w = EFC_DEF.sides[b.efcDefWay || 0]; return efcDefFloor(w.x, w.z);
};
/* Each wave is a squad of its own: with the dead of the first wave counted in, the second turned round before it had fired a shot */
efcProvide('break:wave', (b) => (EFC_DEF.on ? EFC_DEF.waves.findIndex((w) => w.men.includes(b)) : 0));
/* A squad that breaks (40h) runs for its own way in, and whoever gets there is out of the fight */
efcProvide('break:place', (b) => { const w = EFC_DEF.on && EFC_DEF.sides[b.efcDefWay]; if (!w) return undefined; const p = efcDefFloor(w.x, w.z); return { x: p.x, y: p.y, z: p.z }; });
efcOn('warden:rallied', (b) => { if (EFC_DEF.on && b && b.efcDefWay !== undefined) { b.efcRout = true; b.goal = null; b.path = null; b.forceDecide = true; } });
function efcDefRout() {
  const S = EFC_DEF;
  for (const w of S.waves) for (const b of w.men) if (b.alive) { b.efcRout = true; b.goal = null; b.path = null; b.forceDecide = true; }
}
function efcDefGone(b) { b.off = true; b.efcOff = true; b.alive = false; b.respawnT = Infinity; b.target = null; if (b.model) { b.model.rag = null; b.model.root.visible = false; } }

/* Nowhere to fall back to: your allies last longer here than on a raid */
efcOn('damage', (dmg, v, a) => (EFC_DEF.on && v && v.efcAlly && a !== v ? dmg * EFC_DEF.allyTough : undefined));

/* ---------- The raid ---------- */
efcOn('raid:begin', () => {
  const S = EFC_DEF, op = EFC_LOYA_RAID.op; if (!S.on) return;
  S.t0 = MATCH.time; S.endAt = S.t0 + S.hold;
  // the point is Alpha's (team 0, yours) from the start; its score never counts here
  S.prev = { rad: DOM.rad, rate: DOM.rate }; DOM.rad = S.post.r; DOM.rate = S.rate; DOM.acc[0] = DOM.acc[1] = -1e9; DOM.side = [0, 1];
  S.sq = { i: 0, name: '', x: S.at0.x, z: S.at0.z, y: S.at0.y, owner: S.taken ? 0 : -1, v: S.taken ? 1 : 0, n: [0, 0], contest: false }; domBuild(S.sq); efcDefFlagMaps(S.sq);
  const road = S.waves[2].road;
  if (road) {
    const kind = S.men >= S.mrapFrom ? 'mrap' : EFC_VEH_APCS[(op.seed >>> 0) % EFC_VEH_APCS.length];
    S.car = efcVehMake({ kind, axis: road.axis, [road.axis]: -road.dir * S.away, [road.axis === 'x' ? 'z' : 'x']: road.line, dir: road.dir, hold: true }); S.car.root.visible = false; // off the map until it is called
    efcArmRoad({ K: S.car.K, y: S.at0.y }, { axis: road.axis, line: road.line, stops: [Math.abs(road.from) > 60 ? road.stop : road.from, road.stop] }, true); // loot in its way goes to the kerb (97l)
    const c = efcDefFloor(S.layout.crate.x, S.layout.crate.z); S.crate = efcRpgCrate({ x: c.x, z: c.z, yaw: 0.35, onTake: efcAmbObjectives });
    for (const p of ['mecha', 'series', 'realism_body']) if (typeof sfxLoad === 'function' && AU.ctx && SFX_PACKS[p]) sfxLoad(p); // as the ambush does
  }
  efcAmbObjectives(); if (EFC_AMB.el) EFC_AMB.el.setAttribute('aria-live', 'off'); // a countdown: a screen reader hears the calls (hudMsg) instead
});
function efcDefTick(dt) {
  const S = EFC_DEF; if (!S.on || !efcRaidLive() || !S.sq) return;
  const t = MATCH.time - S.t0;
  if (S.phase === 'ready' || S.phase === 'fight') {
    for (const w of S.waves) {
      if (!w.warned && t >= w.at - S.warn) efcDefWarn(w);
      if (!w.out && t >= w.at) { S.phase = 'fight'; efcDefSend(w); efcAllyHeat('defence'); }
    }
    const me = PL.ent, down = me.alive && me.efcDowned; if (down) me.alive = false; // on the ground you hold nothing
    DOM.pts = [S.sq]; try { domUpdate(dt); } finally { DOM.pts = []; if (down) me.alive = true; } // only for this call: its HUD and spawns are Domination's
    if (S.sq.owner === 1) efcDefEnd('fallen');
    else if (S.waves.every((w) => w.out) && !efcDefLeft() && (!S.car || !S.car.alive)) efcDefEnd('held');
    else if (MATCH.time >= S.endAt) { efcDefRout(); efcDefEnd('held'); }
  }
  if (S.car && S.car.alive && MATCH.time - S.t0 < S.at[2] + S.gunWait) { S.car.lookT = 0; S.car.seen = 0; } // its gun is silent until it has pulled up: time to get behind something, or to use the rocket
  for (const w of S.waves) for (const b of w.men) if (b.alive && b.efcRout && (hyp(b.pos.x - S.sides[b.efcDefWay].x, b.pos.z - S.sides[b.efcDefWay].z) < 6 || (MATCH.time - S.overAt > 12 && !lineClear(entEye(PL.ent, new V3()), entChest(b, new V3()))))) efcDefGone(b);
  // what is left of the attack leaves by the road it came on, backwards
  if (S.phase === 'held' && S.car && S.car.alive) { const V = S.car; V.hold = true; V.tgt = null; V.stopAt = V[V.axis]; V[V.axis] -= V.dir * 5 * dt; efcVehPlace(V, false); if ((V[V.axis] - S.waves[2].road.from) * V.dir <= 0) { efcVehRemove(V); S.car = null; } }
  efcDefDraw(dt);
}
efcOn('tick', efcDefTick);
/* Domination's own news of a change of hands ("Point A lost", its announcer) is not for this fight */
const efcDefChanged0 = domChanged;
domChanged = function (p, was) {
  if (p !== EFC_DEF.sq) { efcDefChanged0(p, was); return; }
  if (p.owner === -1) hudMsg(`Their hands are on the ${efcDefWords().spot}. Get them out.`, 'enemy', 4); else if (p.owner === 0) { hudMsg(`The ${efcDefWords().spot} is ours${EFC_DEF.taken ? ' again' : ''}`, 'ally', 3); EFC_DEF.taken = true; }
  efcDefLog('square', { owner: p.owner });
};
function efcDefEnd(how) {
  const S = EFC_DEF; S.phase = how; S.overAt = MATCH.time; S.homeAt = efcRaidTime() + S.home; efcDefLog(how, { left: efcDefLeft() });
  hudMsg(how === 'held' ? `${efcDefPlace()} held. ${efcDefWords().held}` : `${efcDefPlace()} has fallen. Get out.`, how === 'held' ? 'ally' : 'enemy', 6);
  efcEmit('defence:over', how); efcAmbObjectives();
}
/* Ways out: none while they fight for it, the square once it is held, the map's own when it is lost */
const efcDefExtracts0 = efcRaidExtracts;
efcRaidExtracts = function () {
  const S = EFC_DEF; if (!S.on || !efcRaidMode()) return efcDefExtracts0();
  if (S.phase === 'fallen') return efcDefExtracts0().map((x) => Object.assign(x, { open: true }));
  if (S.phase !== 'held') return [];
  const p = PL.ent.pos;
  return [{ id: 'square', name: efcDefSpot(), x: S.at0.x, z: S.at0.z, r: 4, openAt: S.homeAt, open: efcRaidTime() >= S.homeAt, d: hyp(p.x - S.at0.x, p.z - S.at0.z) }];
};

/* The square's flag is a flat plate of the engine's: the seahorse while it is yours, plain cloth when they pull it down. Both have a picture, so
   the change in the middle of a fight compiles nothing */
function efcDefFlagMaps(p) {
  if (!EFC_DEF.flagMaps) { // made once: a new pair for every defence stayed on the graphics card (W121)
    const [w, h] = EFC_SHF.flag, white = document.createElement('canvas'); white.width = white.height = 4; const g = white.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 4);
    EFC_DEF.flagMaps = { ours: efcShfDraw(w, h, (c, im) => c.drawImage(im, 0, 0, w, h)), theirs: new THREE.CanvasTexture(white) }; EFC_DEF.flagMaps.ours.flipY = true;
  }
  p.maps = EFC_DEF.flagMaps; p.flagMat.map = p.maps.ours; p.flagMat.needsUpdate = true;
}

efcRaidWarm((W) => { // the flag with a picture, on the loading screen: the engine's own warm-up has the plain one
  if (!efcDefWant()) return;
  if (!EFC_DEF.warm) { const p = { flagMat: new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }) }; efcDefFlagMaps(p); EFC_DEF.warm = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.62), p.flagMat); EFC_DEF.warm.userData.noAO = true; }
  W.object(EFC_DEF.warm);
});

/* ---------- What you see: the point's ring and flag, the objective lines, one mark ---------- */
function efcDefDraw(dt) {
  const S = EFC_DEF, p = S.sq, me = PL.ent, now = MATCH.time, c = p.owner === 1 ? DOM_COL.enemy : p.contest || (p.n[1] && !p.n[0]) ? DOM_COL.hot : DOM_COL.ally;
  const here = hyp(me.pos.x - p.x, me.pos.z - p.z) <= DOM.rad;
  p.ringMat.color.setRGB(c[0] * 0.8, c[1] * 0.8, c[2] * 0.8); p.veilMat.color.copy(p.ringMat.color); p.veilMat.opacity = damp(p.veilMat.opacity, here ? 0.1 : 0.4, 4, dt);
  const mine = p.v > 0, m = mine ? [1, 1, 1] : EFC_LC_FLAG.theirs, k = mine ? Math.sqrt(S.layout.flag || 1) : S.layout.flag || 1; p.flagMat.map = mine ? p.maps.ours : p.maps.theirs; p.flagMat.color.setRGB(m[0] * k, m[1] * k, m[2] * k); // the map's own flag colours: the point's are for a HUD, and come out white in the sun
  p.flag.position.y = 0.4 + 2.0 * Math.abs(p.v); p.flag.rotation.y = Math.sin(now * 2.2) * 0.25;
  const line = efcDefList().map((l) => l.join('|')).join('\n'); if (line !== S.line) { S.line = line; efcAmbObjectives(); }
  if (!EFC_AMB.mark || !me.alive) { if (EFC_AMB.mark) EFC_AMB.mark.style.display = 'none'; return; }
  const C = S.crate, wantRpg = C && !C.used && S.car && S.car.alive && S.car.root.visible && S.phase === 'fight', d = hyp(p.x - me.pos.x, p.z - me.pos.z);
  if (wantRpg && !EFC_RPG.near) efcAmbMarkAt(new V3(C.x, C.y + 1.1, C.z), `RPG ${Math.round(hyp(C.x - me.pos.x, C.z - me.pos.z))} m`);
  else if (S.phase !== 'fallen' && !here) efcAmbMarkAt(new V3(p.x, p.y + 3.3, p.z), `${efcDefSpot()} ${Math.round(d)} m`);
  else EFC_AMB.mark.style.display = 'none';
}
function efcDefList() {
  const S = EFC_DEF, p = S.sq; if (!S.on || !p) return [];
  if (S.phase === 'held') return [[`${efcDefPlace()} is held`, true], [efcDefWords().home, false]];
  if (S.phase === 'fallen') return [['Get out', false]];
  const t = MATCH.time - S.t0, car = S.car, next = S.waves.find((w) => !w.warned);
  const state = p.owner === -1 || p.v < 0.98 ? (p.contest ? 'fighting for it' : p.n[1] ? 'they are taking it' : S.taken ? 'taking it back' : p.n[0] ? 'taking it' : 'nobody holds it') : p.contest ? 'fighting for it' : '';
  const L = [[S.phase === 'ready' && next && next.i === 0 ? `${S.taken ? 'Get ready' : `Take the ${efcDefWords().spot}`}, they come in ${fmtTime(Math.ceil(S.at[0] - t))}` : `Hold the ${efcDefWords().spot} ${fmtTime(Math.max(0, Math.ceil(S.endAt - MATCH.time)))}`, false]];
  if (state) L.push([`The ${efcDefWords().spot}: ${state}`, false]);
  if (S.phase === 'fight') L.push([`${efcDefLeft()} of ${S.men} men left`, false]);
  if (S.crate && !S.crate.used) L.push(['Take the RPG from the crate', false]);
  if (car && (car.root.visible || !car.alive)) L.push([`Destroy the ${car.K.name}`, !car.alive]);
  return L;
}
const efcDefAmbList0 = efcAmbList;
efcAmbList = function () { return EFC_DEF.on ? efcDefList() : efcDefAmbList0(); };
efcOn('vehicle:dead', (V, who) => { if (EFC_DEF.on && V === EFC_DEF.car) { if (who === PL.ent) EFC_DEF.paid++; hudMsg(V.K.name + ' destroyed', 'ally', 3); } });

/* ---------- The end ---------- */
const efcDefResult0 = efcLoyaResultOf;
efcLoyaResultOf = function (R) {
  const r = efcDefResult0(R), S = EFC_DEF; if (!S.on || !efcDefHad()) return r;
  r.defence = S.phase === 'held' ? 'held' : 'fallen'; r.xp += S.paid * EFC_AMB.xp;
  return r;
};
function efcDefHad() { const op = EFC_LOYA_RAID.op; return !!(op && op.defend); }
/* Time up (the raid's own clock) after the place was held: you are home, not missing */
const efcDefTimeUp0 = efcRaidTimeUp;
efcRaidTimeUp = function () {
  if (EFC_DEF.on && EFC_DEF.phase === 'held' && EFC_RAID.state === 'live' && PL.ent.alive) { efcRaidExtract({ name: efcDefSpot() }); return; }
  efcDefTimeUp0();
};
/* The summary's title says how the place fared (the summary itself: 50-efc-ui-summary.js, earlier in the event) */
efcOn('raid:over', () => {
  const S = EFC_DEF; if (!S.on || !efcDefHad()) return;
  const el = $('efcSumTitle'); if (el) el.textContent = `${efcDefPlace()} ${S.phase === 'held' ? 'held' : 'has fallen'}`;
  if (S.phase !== 'held' && $('efcSum').dataset.res === 'extracted') $('efcSum').dataset.res = 'lost'; // you came home, the place did not: no green title
});
function efcDefClear() {
  const S = EFC_DEF;
  if (S.sq && S.sq.obj) { const o = S.sq.obj; if (o.parent) o.parent.remove(o); o.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); }
  if (S.prev) { DOM.rad = S.prev.rad; DOM.rate = S.prev.rate; DOM.acc[0] = DOM.acc[1] = 0; }
  if (S.car && EFC_VEH.list.includes(S.car)) efcVehRemove(S.car);
  for (const w of S.waves) for (const b of w.men) { b.team = b.efcTeam0 ?? b.team; b.efcRout = false; b.efcDefT = undefined; b.efcDefWait = undefined; b.efcDefWay = undefined; }
  const was = S.on; Object.assign(S, { on: false, phase: 'off', waves: [], post: null, sq: null, car: null, crate: null, prev: null, paid: 0, line: '', men: 0 });
  if (was) { efcAmbObjectives(); if (EFC_AMB.el) EFC_AMB.el.setAttribute('aria-live', 'polite'); }
}
efcOn('match:left', efcDefClear);
efcProvide('defence:state', () => { const S = EFC_DEF; return S.on ? { phase: S.phase, t: MATCH.time - S.t0, left: efcDefLeft(), men: S.men, square: S.sq ? { v: S.sq.v, owner: S.sq.owner, n: S.sq.n } : null, car: S.car ? S.car.alive : null } : null; });
