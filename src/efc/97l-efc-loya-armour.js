/* Armour in town raids (GREATEST.md W20 and W49, 22 Dec 2026): the wheeled APC or the half-track stands in a street or drives up and down it, and
   fights. It comes late in the war only, by the Occupation response on the island (op.response, W18, 99b): at containment (2) it is parked
   in every other raid on such a map, at suppression (3) it drives its beat in every one. Never before, never in a Quick raid, a town defence
   (98d has its own vehicle) or a prepared ambush (99). The operation card says so before you deploy, so you can pack for it.
   A test switch brings it at any time: Settings > Raid realism > Armour in towns, a row only developer mode shows.
   - The vehicle, its gun, the rocket and the mine are the convoy's (97, 97b, 97i). This file knows the streets, drives it and says so.
   - It keeps to its street: it stops to shoot at whoever its gunner sees, waits EFC_ARM.calm s once he has lost him, and drives on.
   - Without a rocket or a mine you are not lost. Its engine is heard first; walls stop its rounds; it never leaves the street and at least
     one way out is far from it; smoke, thick fog and Molotovs work on it as on every vehicle (97). And a rocket launcher lies in a crate out of its sight,
     named and marked on the HUD from the moment you meet the vehicle. Destroying it is never part of the operation's target.
*/
const EFC_ARM = {
  V: null, R: null, crate: null, i: 0, waitTo: 0, calmAt: 0, jam: 0, told: false, line: '', paid: 0, kind: null, log: null, // kind: tests, one kind only
  speed: 3.6, wait: [12, 22], calm: 6, // m/s in the street, s at each end, s after the last sight of you
  way: 5, jamMax: 4, // m it keeps to its own men ahead, s before it creeps on regardless
  near: 32, // m at which you are told of it, if you can see it
  range: 60, // m its gunner looks in a town: the far end of a long road, and the way out there, is yours
  rockets: 1, xp: 60, // rockets on top of the one in the tube; the convoy's XP
};
/* The streets, one per map: name; axis, line: the road runs along that axis, at `line` on the other; dir: where its nose points; stops: the two
   ends of its beat (none: too short a street to drive in, it only ever stands there), stand: where it is parked, all along the axis; from: where it drives in from, off the map;
   wreck: where the crashed gunship (91c) lies instead, when it would block the street; crate: the launcher, and in which words */
const EFC_ARM_MAPS = {
  lotissement: { name: 'Hill street', axis: 'x', line: -1.25, dir: 1, stops: [-26, -9], stand: -14, wreck: { x: 0, z: 32, yaw: Math.PI / 2 }, crate: { x: 7.5, z: -20.5, yaw: 0.35, say: 'in the north gardens' } },
  sable: { name: 'Main street', axis: 'z', line: 1.25, dir: -1, stops: [30, 12], stand: 20, crate: { x: 21.5, z: 28.5, yaw: 0.35, say: 'in the packing shed' } },
  roadblock: { name: 'the west road', axis: 'x', line: 0, dir: 1, stops: [-46, -23], stand: -23, from: -120, crate: { x: -19.5, z: 19.5, yaw: 0.35, say: 'behind the kafeneio' } },
  claudov: { name: 'the yard road', axis: 'z', line: 25, dir: 1, stops: [-11, 12], stand: 0, crate: { x: 43.5, z: -25.5, yaw: 0.35, say: 'by the customs office' } },
  embruns: { name: 'Harbour street', axis: 'z', line: 11, dir: 1, stops: [-12, 12], stand: 7, crate: { x: 23.5, z: 24.5, yaw: 0.35, say: 'in the back lane' } }, // passes under the footbridge
  floreal: { name: 'the north drive', axis: 'x', line: -41, dir: 1, stops: [-33, -17], stand: -18, crate: { x: -11.5, z: -17.5, yaw: 0.35, say: 'behind the glasshouse' } },
  givre: { name: 'Station street', axis: 'z', line: 0, dir: -1, stand: -14, crate: { x: 17.5, z: -18.5, yaw: 0.35, say: 'in the square' } },
};
Settings.efcArmour ??= 'off';
for (const [, rows] of typeof OPT_TABS !== 'undefined' ? OPT_TABS : []) { // at the end of its group, as the blood rows (56c), or the heading would show to players
  const i = rows ? rows.findIndex((r) => r[1] === 'efcGore') : -1; if (i < 0) continue;
  const n = rows.findIndex((r, k) => k > i && r[0] === 'head');
  rows.splice(n < 0 ? rows.length : n, 0, ['select', 'efcArmour', 'Armour in towns (developer)', [['off', 'Off'], ['stand', 'Parked in the street'], ['drive', 'Drives up and down']], null, 'dev']); break;
}
/* What an operation brings by the island's response: 'stand', 'drive' or null. Drawn from its seed, so the card and the raid agree */
function efcArmFor(op, id = op && op.map) {
  if (!op || !EFC_ARM_MAPS[id] || op.quick || op.loadout || op.defend || op.prepared || op.armourBurnt || !Number.isInteger(op.response)) return null;
  return op.response >= 3 ? (EFC_ARM_MAPS[id].stops ? 'drive' : 'stand') : op.response === 2 && ((op.seed >>> 0) % 2 === 0) ? 'stand' : null;
}
/* 'stand', 'drive' or null for the raid that is starting or running on this map */
function efcArmWant(id) {
  const how = Settings.efcArmour, L = EFC_LOYA_RAID; if (!EFC_ARM_MAPS[id] || MATCH.online || efcDefWant() || efcCall('intro:active')) return null;
  if (EFC_DEV.on && (how === 'stand' || how === 'drive')) return EFC_ARM_MAPS[id].stops ? how : 'stand';
  return L.op && !L.result ? efcArmFor(L.op, id) : null;
}
/* The operation card says it, under the map */
const efcArmCard0 = efcLoyaOpCardHtml;
// eslint-disable-next-line no-func-assign
efcLoyaOpCardHtml = function () {
  const h = efcArmCard0(), op = EFC_LOYA_OP.op, how = efcArmFor(op); if (!how) return h;
  return h.replace(/<dt>Map<\/dt><dd>[^<]*<\/dd>/, (q) => `${q}<dt>Armour</dt><dd>${how === 'drive' ? 'An armoured vehicle patrols' : 'An armoured vehicle is parked on'} ${EFC_ARM_MAPS[op.map].name}. Rifles do nothing to it.</dd>`);
};
/* The loading screen prepares both looks of the vehicle and the launcher (89f) */
const efcArmVehicles0 = efcRaidVehicles;
// eslint-disable-next-line no-func-assign
efcRaidVehicles = function (id) { return efcArmVehicles0(id) || !!efcArmWant(id); };

const efcArmWreck0 = efcGunshipFindSpot;
// eslint-disable-next-line no-func-assign
efcGunshipFindSpot = function () { const R = efcArmWant(MAPL.id) && EFC_ARM_MAPS[MAPL.id]; return (R && R.wreck) || efcArmWreck0(); };

function efcArmLog(k, o) { if (EFC_ARM.log) EFC_ARM.log.push(Object.assign({ k, t: +MATCH.time.toFixed(1) }, o)); }
function efcArmClear() {
  const A = EFC_ARM; if (A.V && EFC_VEH.list.includes(A.V)) efcVehRemove(A.V);
  Object.assign(A, { V: null, R: null, crate: null, i: 0, waitTo: 0, calmAt: 0, jam: 0, told: false, line: '', paid: 0 });
}
function efcArmBegin() {
  efcArmClear();
  const how = efcRaidMode() && efcIsHost() ? efcArmWant(MAPL.id) : null; if (!how) return;
  const A = EFC_ARM, R = EFC_ARM_MAPS[MAPL.id], drive = how === 'drive', at = !drive ? R.stand : R.from !== undefined ? R.from : R.stops[0], across = R.axis === 'x' ? 'z' : 'x';
  A.R = R; A.V = efcVehMake({ kind: A.kind || pick(EFC_VEH_APCS), [R.axis]: at, [across]: R.line, axis: R.axis, dir: R.dir });
  Object.assign(A.V, { town: true, range: A.range, drive });
  A.i = 0; A.waitTo = MATCH.time + (R.from !== undefined ? 0 : rand(A.wait[0], A.wait[1]));
  efcArmRoad(A.V, R, drive);
  if (!efcArmScout()) A.crate = efcRpgCrate({ x: R.crate.x, z: R.crate.z, yaw: R.crate.yaw, n: A.rockets, onTake: efcObjDraw });
  for (const p of ['mecha', 'series', 'realism_body']) if (typeof sfxLoad === 'function' && AU.ctx && SFX_PACKS[p]) sfxLoad(p); // as the ambush does
  efcAmbHud(); efcArmLog('begin', { how, kind: A.V.kind });
}
/* What lies on its road is put beside it, on the nearer side */
function efcArmRoad(V, R, drive) {
  const L = V.K.half[0] + 0.8, w = V.K.half[1] + 0.6, ends = drive ? R.stops : [R.stand], lo = Math.min(...ends) - L, hi = Math.max(...ends) + L, across = R.axis === 'x' ? 'z' : 'x';
  for (const c of (efcCall('world:list') || []).slice()) {
    const off = c[across] - R.line; if (c[R.axis] < lo || c[R.axis] > hi || Math.abs(off) > w || Math.abs(c.y - V.y) > 1.5) continue;
    for (const s of off < 0 ? [-1, 1] : [1, -1]) {
      const x = R.axis === 'x' ? c.x : R.line + s * (w + 0.3), z = R.axis === 'x' ? R.line + s * (w + 0.3) : c.z, id = navNode(x, c.y, z);
      if (id < 0 || hyp(NAV.nx[id] - x, NAV.nz[id] - z) > 0.6) continue;
      const items = c.items.slice(), kind = c.kind, yaw = c.yaw; efcNetToAll('w:del', { id: c.id }); efcCall('world:spawn', kind, { x, y: gy0(x, z), z, yaw }, items, ''); break;
    }
  }
}

/* ---------- Driving its beat ---------- */
/* One of its own on foot in the way it is about to go, or somebody walking through unarmed whom nobody has recognised (99d) */
function efcArmBlocked(V, gear) {
  const gx = V.ux * gear, gz = V.uz * gear;
  return entities.some((e) => {
    if (!e.alive || e.off || (e.squad !== 'w' && !efcVehSpares(e)) || Math.abs(e.pos.y - V.y) > 1.6) return false;
    const dx = e.pos.x - V.x, dz = e.pos.z - V.z, f = dx * gx + dz * gz; return f > 0 && f < V.K.half[0] + EFC_ARM.way && Math.abs(dx * gz - dz * gx) < V.K.half[1] + 0.4;
  });
}
function efcArmDrive(V, dt) {
  const A = EFC_ARM, now = MATCH.time, stop = A.R.stops[A.i], left = (stop - V[V.axis]) * V.dir;
  if (V.tgt && V.seen > 0) A.calmAt = now + A.calm;
  if (now < A.calmAt) { V.want = 0; return; } // it stands to shoot
  if (Math.abs(left) < 0.3 && V.v < 0.2) {
    if (!A.waitTo) { A.waitTo = now + rand(A.wait[0], A.wait[1]); efcArmLog('stop', { i: A.i }); }
    V.want = 0; if (now < A.waitTo) return;
    A.waitTo = 0; A.i = 1 - A.i; return;
  }
  A.waitTo = 0;
  const gear = left > 0 ? 1 : -1; if (gear !== V.gear) { if (V.v > 0.05) { V.want = 0; return; } V.gear = gear; } // stands before it changes gear
  V.stopAt = stop;
  A.jam = efcArmBlocked(V, gear) ? (efcVehSpares(PL.ent) ? dt : A.jam + dt) : 0; // (it never creeps on while somebody unarmed may be the one in the way)
  V.want = A.jam > 0 && A.jam < A.jamMax ? 0 : A.jam > 0 ? 0.8 : A.R.from !== undefined && left > 14 && V.gear > 0 && Math.abs(V[V.axis]) > Math.abs(A.R.stops[0]) ? EFC_AMB.speed : A.speed;
}

/* ---------- Telling the player ---------- */
const _armA = new V3(), _armB = new V3();
function efcArmMet(V) {
  const me = PL.ent; if (!me.alive) return false;
  if (V.tgt === me) return true;
  if (hyp(V.x - me.pos.x, V.z - me.pos.z) > EFC_ARM.near) return false;
  entEye(me, _armA); return efcVehThrough(V, () => lineClear(_armA, _armB.set(V.x, V.y + 1.6, V.z)));
}
/* Somebody walking through unarmed (99d) is not told to fight it, and gets no launcher */
function efcArmScout() { const op = EFC_LOYA_RAID.op; return !!(op && op.scout); }
function efcArmTell() {
  const A = EFC_ARM, V = A.V; A.told = true; efcArmLog('told');
  hudMsg(efcArmScout() ? `${V.K.name} on ${A.R.name}. It leaves the townspeople alone.` : `${V.K.name} on ${A.R.name}. Rifles do nothing to it. Stay behind walls or fetch the RPG ${A.R.crate.say}.`, 'enemy', 7);
  efcEmit('armour:met', V); efcObjDraw();
}
/* One line under the operation's own (91e), which does not count it */
function efcArmLines() {
  const A = EFC_ARM, V = A.V; if (!V || (!A.told && V.alive)) return [];
  if (efcArmScout()) return [];
  return [[!V.alive ? `${V.K.name} destroyed` : A.crate.used ? `${V.K.name} on ${A.R.name}: hit its side or rear, or keep clear` : `${V.K.name} on ${A.R.name}: keep clear, or take the RPG ${A.R.crate.say}`, !V.alive]];
}
const efcArmLines0 = efcObjLines;
// eslint-disable-next-line no-func-assign
efcObjLines = function () { return efcArmLines0().concat(efcArmLines()); };
function efcArmTick(dt) {
  const A = EFC_ARM, V = A.V; if (!V || !efcRaidLive()) return;
  if (V.alive) { if (V.drive) efcArmDrive(V, dt); if (!A.told && efcArmMet(V)) efcArmTell(); }
  const C = A.crate, me = PL.ent, el = EFC_AMB.mark; if (!el) return;
  if (A.told && V.alive && !efcArmScout() && !C.used && EFC_RPG.near !== C && me.alive) efcAmbMarkAt(_armA.set(C.x, C.y + 1.1, C.z), `RPG ${Math.round(hyp(C.x - me.pos.x, C.z - me.pos.z))} m`);
  else el.style.display = 'none';
}
efcOn('tick', efcArmTick);
efcOn('vehicle:hit', (V, dmg, who, side) => { if (V === EFC_ARM.V && who === PL.ent && dmg > 100 && V.hp > 0) hudMsg(side === 'front' ? V.K.name + ' hit in the front. Hit the side or the rear.' : V.K.name + ' hit', 'ally', 2.5); });
efcOn('vehicle:dead', (V, who) => {
  const A = EFC_ARM; if (V !== A.V) return;
  efcArmLog('dead'); if (who === PL.ent) A.paid++; hudMsg(V.K.name + ' destroyed', 'ally', 3); efcObjDraw();
});
const efcArmResult0 = efcLoyaResultOf;
// eslint-disable-next-line no-func-assign
efcLoyaResultOf = function (S) { const r = efcArmResult0(S); if (EFC_ARM.paid) r.xp += EFC_ARM.paid * EFC_ARM.xp; return r; };

efcOn('raid:begin', efcArmBegin);
efcOn('match:left', efcArmClear);
/* What is on the street, for other files: null when there is none */
/* Does this box stand on the road the armour drives here? (for whoever puts something down: 97n, 40n) */
efcProvide('armour:road', (box) => {
  const R = EFC_ARM_MAPS[MAPL.id]; if (!R) return false;
  const c = R.axis === 'x' ? 'z' : 'x', L = [...(R.stops || []), R.stand, R.from ?? R.stand];
  return box[c + 1] > R.line - 1.7 && box[c + 0] < R.line + 1.7 && box[R.axis + 1] > Math.min(...L) - 4 && box[R.axis + 0] < Math.max(...L) + 4;
});
efcProvide('armour:state', () => { const A = EFC_ARM, V = A.V; return V ? { kind: V.kind, alive: V.alive, x: V.x, z: V.z, moving: V.v > 0, told: A.told, street: A.R.name } : null; });
