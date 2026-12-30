/* The convoy ambush on Lykos pass and on the forest road (Vincent, 22 Dec 2026: "a full convoy ambush mission, with an APC and an MRAP vehicle with a very
   dangerous 30mm turret that you can take out with an RPG"). The island's convoy level (Partisan, island/convoy) in first person:
     1 take the RPG from the crate on the slope; the column sets off once it is taken (or after EFC_AMB.wait s)
     2 the column drives in from the west: lead truck, APC, weapons truck, MRAP, rear truck
     3 at the felled trees the planted charges take the lead truck, everything behind it stops, the crews get out and both turrets open up.
       Shooting, or being seen close by, springs it early: they stop where they are
     4 destroy the APC and the MRAP, take what the weapons truck carries, get out
   A supply or fuel convoy (op.column.armour false, W39) is what the island's map shows: the MRAP and the trucks, no APC and no rear truck.
   Vehicles are in 97, the launcher in 97b. The maps themselves (road, slopes, buildings, loot, posts) stay 94b's and 94g's; this file replaces the
   parked column and its opening. Host only (LoYa is solo). */
const EFC_AMB = {
  on: false, phase: 'off', t0: 0, goAt: Infinity, sprung: false, blown: false, run: false, veh: null, held: [], crates: [], left: [], el: null, mark: null, paid: 0,
  heard: -58, // x every turret must have passed before your shots stop the column; sprung any other way before that, it drives on until they have (efcAmbRoll)
  aside: 3.1, // m from the middle of the road to where a burning vehicle rolls, so that those behind it get past
  wait: 95, after: 9, speed: 9.5, from: -165, // s before it comes anyway, s after the RPG is taken, m/s, x of the lead truck at the start
  slots: { lead: 26, apc: 14, guns: 2, mrap: -10, rear: -24 }, block: 33.6, spot: 16, daze: 6, xp: 60, // daze: s the turrets stay silent after the charges
};
const EFC_AMB_ORDER = [['lead', 'truck'], ['apc', 'apc'], ['guns', 'truck'], ['mrap', 'mrap'], ['rear', 'truck']];
/* The vehicles of this column, those with a turret, and whether they are all burning */
function efcAmbOrder() { const op = EFC_LOYA_RAID.op || EFC.loya.op, light = op && !op.quick && op.column && op.column.armour === false; return light ? EFC_AMB_ORDER.filter(([k]) => k !== 'apc' && k !== 'rear') : EFC_AMB_ORDER; }
function efcAmbTurrets() { const v = EFC_AMB.veh || {}; return [v.apc, v.mrap].filter(Boolean); }
function efcAmbBeaten() { const T = efcAmbTurrets(); return T.length > 0 && T.every((V) => !V.alive); }
/* Which carrier drives in the APC's place: from the operation's seed, so the order can name it before the column is there */
function efcAmbApc() { const op = EFC_LOYA_RAID.op || EFC.loya.op, k = ['apc', 'halftrack'][((op && op.seed) >>> 0) % 2]; return EFC_VEH_APCS.includes(k) ? k : EFC_VEH_APCS[0]; }
function efcAmbNames(keys) { return keys.map((k) => { const V = EFC_AMB.veh && EFC_AMB.veh[k], n = (V ? V.K : EFC_VEH_KINDS[k === 'apc' ? efcAmbApc() : k]).name; return 'the ' + n.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()); }).join(' and '); }
function efcAmbAim() { return `Hit ${efcAmbNames(efcAmbTurrets().map((V) => V.role))}.`; }

/* ---------- Level: no parked column; felled trees across the road, and the road running on out of the map to the west ---------- */
// eslint-disable-next-line no-global-assign
efcCvColumn = function (road = 0x2f2e2b) {
  const x = EFC_AMB.block, bark = 0x4a3828, cut = 0x9a7a50, along = Math.PI / 2;
  for (const [dx, y, z, r, l, yaw] of [[0, 0.34, 0.2, 0.34, 9.4, 0.06], [0.8, 0.3, -0.3, 0.3, 8.8, -0.09], [0.4, 0.82, 0.1, 0.28, 8.2, 0.02]]) {
    efcLmPart(efcWmCyl(r, l, 7), bark, x + dx, y, z, along, yaw, 0);
    for (const s of [-1, 1]) efcLmPart(efcWmCyl(r * 0.94, 0.05, 7), cut, x + dx + Math.sin(yaw) * s * (l / 2 + 0.01), y, z + Math.cos(yaw) * s * (l / 2 + 0.01), along, yaw, 0);
  }
  for (const [dx, z, s] of [[1.9, -3.6, 1.3], [2.3, -1.8, 1.5], [2, 0.4, 1.2], [2.4, 2.4, 1.5], [1.7, 3.9, 1.1]]) { efcVeilCrown(x + dx, 0.55 * s, z, 0.72 * s, 0.6 * s); efcLmPart(new THREE.IcosahedronGeometry(0.8 * s, 0), [0x3d4a28, 0x46522e, 0x354226][Math.abs(Math.round(z)) % 3], x + dx, 0.55 * s, z, z, dx, 0, [0.9, 0.8, 1.1]); } // the crowns hide a man, shots go through (94k)
  WORLD.col({ x0: x - 0.35, x1: x + 1.15, y0: 0, y1: 1.1, z0: -4.6, z1: 4.7 }, 'wood');
  EFC_LM.far.push([efcWmBox(150, 0.02, 7), road, efcWmM(-155, 0.0, 0)]);
};
// the old opening (static APC, charges at the start) never arms: EFC_CV.apc stays null

/* ---------- Raid start ---------- */
function efcAmbHere() { return efcRaidMode() && efcConvoyMap() && efcIsHost() && !MATCH.online; }
function efcAmbClear() {
  const A = EFC_AMB; if (A.veh || EFC_VEH.list.length) efcVehClear();
  Object.assign(A, { on: false, phase: 'off', goAt: Infinity, sprung: false, blown: false, run: false, veh: null, held: [], crates: [], left: [], paid: 0 }); efcAmbObjectives();
}
function efcAmbBegin() {
  efcAmbClear();
  if (!efcAmbHere() || efcCall('intro:active')) return;
  const A = EFC_AMB, D = efcAmbOrder(); Object.assign(A, { on: true, phase: 'arm', t0: MATCH.time, goAt: MATCH.time + A.wait, veh: {} });
  for (const [k, name] of D) { const kind = name === 'apc' ? efcAmbApc() : name, V = A.veh[k] = efcVehMake({ kind, x: A.from + A.slots[k] - A.slots.lead, z: 0, dir: 1, hold: true }); V.role = k; V.root.visible = false; }
  efcAmbHoldCrews(); efcAmbHoldLoot(); efcAmbCrates();
  for (const p of ['mecha', 'series', 'realism_body']) if (typeof sfxLoad === 'function' && AU.ctx && SFX_PACKS[p]) sfxLoad(p);
  efcAmbObjectives();
}
/* The column's own Wardens (posts 0 to 2) ride in the vehicles: out of play until it stops */
function efcAmbHoldCrews() {
  for (const p of (efcCall('warden:posts') || []).slice(0, 3)) for (const b of p.members) {
    b.efcOff = true; b.off = true; b.alive = false; b.efcStarted = false; b.efcHeld = true; b.respawnT = Infinity; b.target = null; b.model.rag = null; b.model.root.visible = false;
    EFC_AMB.held.push(b);
  }
}
const efcAmbPoolBase = efcEscPool;
// eslint-disable-next-line no-global-assign
efcEscPool = function () { return efcAmbPoolBase().filter((b) => !b.efcHeld); }; // no reinforcement is taken out of a moving truck
/* What lies on the road comes off the trucks: taken away now, put back when they have stopped */
function efcAmbHoldLoot() {
  for (const c of (efcCall('world:list') || []).slice()) {
    if (Math.abs(c.z) > 5.6 || c.x < -35 || c.x > 36) continue;
    EFC_AMB.left.push({ kind: c.kind, x: c.x, z: c.z, yaw: c.yaw, items: c.items.slice() }); efcNetToAll('w:del', { id: c.id });
  }
}
/* A crate on each slope behind the rocks above the road; the first is the one on the player's side */
function efcAmbCrates() {
  const ri = efcCall('raid:inserts'), u = (ri && ri.used && ri.used[0]) || { x: 60, z: 24 }, side = u.z < 0 ? -1 : 1;
  for (const [x, z] of [[u.x * 0.55, side * 21], [8, -side * 21]]) {
    const id = navNode(x, gy0(x, z), z), px = id >= 0 ? NAV.nx[id] : x, pz = id >= 0 ? NAV.nz[id] : z;
    EFC_AMB.crates.push(efcRpgCrate({ x: px, z: pz, yaw: 0.35, onTake: efcAmbArmed }));
  }
}
function efcAmbArmed() {
  const A = EFC_AMB; if (A.phase !== 'arm') return;
  A.goAt = Math.min(A.goAt, MATCH.time + A.after);
  hudMsg('The column is coming from the west. ' + (EFC_PREP.on ? 'Stay low behind your sandbags.' : 'Pick your spot above the road.'), 'ally', 5); efcAmbObjectives();
}

/* ---------- The column ---------- */
function efcAmbTick() {
  const A = EFC_AMB; if (!A.on) return;
  const now = MATCH.time, me = PL.ent, L = Object.values(A.veh);
  efcAmbMark();
  if (A.phase === 'arm' && now >= A.goAt) {
    A.phase = 'drive'; for (const V of L) { V.root.visible = true; V.want = A.speed; V.v = A.speed; V.stopAt = A.slots[V.role] + (V.role === 'lead' ? 6 : 0); }
    efcEmit('convoy:inbound'); efcAmbObjectives();
  }
  if (A.phase !== 'drive') { if (A.phase === 'fight') efcAmbFight(); return; }
  if (A.veh.lead.alive && A.veh.lead.x >= A.slots.lead) { efcAmbBlow(); return; }
  const seen = me.alive && L.some((V) => V.x > -66 && hyp(V.x - me.pos.x, V.z - me.pos.z) < A.spot && efcVehSees(V, entChest(me, new V3())));
  // a shot stops them only once every turret is on the map: fired at a lookout while the lead truck came in, it left the MRAP 130 m away, off the map and out of reach (W128)
  if (seen || (efcAmbTurrets().every((V) => V.x > A.heard) && now - me.lastShotT < 0.6 && me.lastShotT > A.driveT && curW().def.loud)) efcAmbSpring();
}
/* The charges under the road: the lead truck goes, and the blast is the player's */
function efcAmbBlow() {
  const A = EFC_AMB, V = A.veh.lead, me = PL.ent, p = new V3(V.x, 0.6, V.z), prot = me.protT, force = me.lastForce; A.blown = true;
  me.protT = Math.max(prot || 0, 1); EFC_VEH_BLAST.skip = true;
  try { explode(p, me, 'Charges', 12, 260); efcVehHit(V, 9999, me, 'charge'); } finally { me.protT = prot; me.lastForce = force; EFC_VEH_BLAST.skip = false; }
  for (const W of efcAmbTurrets()) W.dazed = MATCH.time + A.daze; // the first seconds are the ambushers'
  efcEmit('convoy:blown', { x: V.x, z: V.z }); efcAmbSpring();
}
/* The trap is sprung: every vehicle stops, crews out, gunners free */
function efcAmbSpring(mined) {
  const A = EFC_AMB; if (A.sprung || !A.on) return;
  A.sprung = true; A.phase = 'fight'; A.outAt = MATCH.time + 1.6;
  const on = A.blown ? 0 : Math.max(0, ...efcAmbTurrets().filter((V) => V.hp > 0).map((V) => A.heard - V.x)); A.run = A.blown || on > 0;
  for (const V of Object.values(A.veh)) { V.want = A.run ? A.speed : 0; if (!A.blown) V.stopAt = on > 0 ? V.x + Math.max(on, 8) : null; V.hold = false; }
  hudMsg(A.blown ? 'Charges blown. ' + efcAmbAim() : mined ? 'Your mine stopped the column. ' + efcAmbAim() : 'They have seen you. ' + efcAmbAim(), A.blown || mined ? 'ally' : 'enemy', 4);
  efcEmit('convoy:sprung', { blown: A.blown }); efcAmbObjectives();
}
/* Sprung early (seen, mined, a rocket at the lead truck) with a turret still off the map, the column used to stop where it was, and the turret could not be reached:
   now it drives on until every turret is on the map. A vehicle that burns out on the way rolls to the side of the road, away from you if there is
   room, else to yours; those behind it slow down, and stop, for a wreck that did not get clear */
function efcAmbRoll() {
  const A = EFC_AMB, L = Object.values(A.veh); if (!A.run) return;
  for (const V of L) {
    if (!V.alive || V.v <= 0 && V.stopAt !== null && V.stopAt - V.x < 0.1) continue;
    let most = A.speed;
    for (const W of L) if (!W.alive && W.x > V.x && Math.abs(W.z - V.z) < W.K.half[1] + V.K.half[1] + 0.05) most = Math.min(most, Math.max(0, W.v + Math.sqrt(10 * Math.max(0, W.x - V.x - W.K.half[0] - V.K.half[0] - 1)) - 0.05));
    V.want = most;
  }
}
function efcAmbAside(V) {
  const A = EFC_AMB; if (A.blown || V.v < 3) return;
  const away = PL.ent.pos.z > V.z ? -1 : 1, x1 = V.x + (V.v * V.v) / 10 + V.K.half[0], w = V.K.half[1];
  const free = (s) => { const z = V.z + s * A.aside, hit = (b) => b.x0 < x1 && b.x1 > V.x && b.z0 < z + w && b.z1 > z - w && b.y1 > V.y + 0.35 && b.y0 < V.y + 2 && b.efcVeh !== V; return !COL.some(hit) && ![...EFC_RUNTIME_BOXES.values()].some((e) => hit(e.box)); };
  const s = [away, -away].find(free); if (s) V.slide = V.z + s * A.aside;
}
function efcAmbFight() {
  efcAmbRoll();
  const A = EFC_AMB; if (A.outAt && MATCH.time >= A.outAt && Object.values(A.veh).every((V) => V.v < 0.2)) { A.outAt = 0; efcAmbDismount(); }
}
/* Soldiers kept out of play get out beside these vehicles, on the side away from the player, and know where he is */
function efcAmbOut(list, cars) {
  const me = PL.ent, now = MATCH.time, away = me.pos.z > 0 ? -1 : 1;
  list.forEach((b, k) => {
    const V = cars.length ? cars[k % cars.length] : null, x = V ? V.x - 2.6 + 1.7 * (k % 4) : k * 2, z = (V ? V.z : 0) + away * (3 + (k % 2) * 0.8), id = navNode(x, 0, z);
    const s = id >= 0 ? new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]) : new V3(x, gy0(x, z), z); s.yaw = away > 0 ? 0 : Math.PI;
    b.efcHeld = false; b.efcOff = false; b.off = false; b.efcStayDead = true; b.efcStarted = true; b.efcSpot = s; spawnEntity(b); initTactics(b); b.warnT = now + 60;
    if (me.alive) { b.lastKnown.copy(botGuess(b.pos, me.pos, 10, 0.12)); b.lastSeenT = now - 1; b.chaseE = me; b.contactT = now; b.contactD = 40; b.aw.set(me, 0.5); botLookAt(b, b.lastKnown, now, 1.5); }
  });
}
function efcAmbDismount() {
  const A = EFC_AMB; efcAmbOut(A.held, Object.values(A.veh).filter((V) => V.x > -66 && V.alive)); A.held.length = 0;
  const gx = A.veh.guns.x - A.slots.guns; // the loot lies where the trucks really stopped
  for (const c of A.left) { const x = clamp(c.x + gx, -66, 66); if (EFC_VEH.list.some((V) => Math.abs(x - V.x) < V.K.half[0] + 0.7 && Math.abs(c.z - V.z) < V.K.half[1] + 0.5)) c.z += Math.sign(c.z || 1) * 1.2; efcCall('world:spawn', c.kind, { x, y: gy0(x, c.z), z: c.z, yaw: c.yaw }, c.items, ''); }
  A.left.length = 0; efcAmbObjectives();
}
efcOn('vehicle:hit', (V, dmg, who, side) => { if (!EFC_AMB.on) return; if (who === PL.ent && dmg > 100 && V.hp > 0) hudMsg(side === 'front' ? V.K.name + ' hit in the front. Hit the side or the rear.' : V.K.name + ' hit', 'ally', 2.5); efcAmbSpring(side === 'mine'); });
efcOn('vehicle:dead', (V, who) => {
  const A = EFC_AMB; if (!A.on) return;
  efcAmbAside(V); if (V.role === 'lead') return;
  if (who === PL.ent) { A.paid++; hudMsg(V.K.name + ' destroyed', 'ally', 3); }
  efcAmbObjectives(); if (efcAmbBeaten() && !A.done) { A.done = true; efcEmit('convoy:clear'); }
});
efcOn('convoy:inbound', () => { EFC_AMB.driveT = MATCH.time; EFC_AMB.done = false; });

/* ---------- What to do: three short lines on the left, and a dot on the crate ---------- */
function efcAmbList() {
  const A = EFC_AMB, v = A.veh; if (!A.on || !v) return [];
  return [...(EFC_RPG.slot || !efcAmbBeaten() ? [['Take the RPG', !!EFC_RPG.slot]] : []), ...efcAmbTurrets().map((V) => ['Destroy ' + efcAmbNames([V.role]), !V.alive]), ...(efcAmbBeaten() ? [['Take the weapons and get out', false]] : [])];
}
function efcAmbObjectives() {
  const L = efcAmbList(); if (!EFC_AMB.el && (!L.length || !efcAmbHud())) return;
  EFC_AMB.el.innerHTML = L.map(([t, ok]) => `<div class="${ok ? 'ok' : ''}">${esc(t)}</div>`).join(''); if (!L.length) EFC_AMB.mark.style.display = 'none';
}
/* The lines and the dot, made once; false without a HUD */
function efcAmbHud() {
  if (!EFC_AMB.el) {
    if (!$('hud')) return false;
    const css = document.createElement('style'); css.textContent = `
#efcAmbObj { position: absolute; left: calc(22 * var(--hu, 1px)); top: calc(96 * var(--hu, 1px)); font: 600 calc(15 * var(--hu, 1px))/1.6 var(--hud, sans-serif); color: var(--paper, #eee); text-shadow: 0 1px 2px rgba(0,0,0,.85); pointer-events: none; }
#efcAmbObj div::before { content: ''; display: inline-block; width: .5em; height: .5em; margin-right: .6em; border-radius: 50%; border: 1px solid currentColor; box-sizing: border-box; vertical-align: .08em; }
#efcAmbObj .ok { opacity: .55; } #efcAmbObj .ok::before { background: var(--ally, #8fd06b); border-color: var(--ally, #8fd06b); }
#efcAmbMark { position: absolute; left: 0; top: 0; font: 600 calc(13 * var(--hu, 1px))/1.2 var(--hud, sans-serif); color: var(--paper, #eee); text-shadow: 0 1px 2px rgba(0,0,0,.85); text-align: center; pointer-events: none; display: none; }
#efcAmbMark::before { content: ''; display: block; width: .6em; height: .6em; margin: 0 auto .25em; border-radius: 50%; background: var(--ally, #8fd06b); }
body #hud.efc-raid.efc-hud-bodycam > :is(#efcAmbObj, #efcAmbMark) { visibility: visible; }`; document.head.appendChild(css);
    const el = EFC_AMB.el = document.createElement('div'); el.id = 'efcAmbObj'; el.setAttribute('aria-live', 'polite'); $('hud').appendChild(el);
    EFC_AMB.mark = document.createElement('div'); EFC_AMB.mark.id = 'efcAmbMark'; $('hud').appendChild(EFC_AMB.mark);
  }
  return true;
}
const _ambP = new V3();
function efcAmbMarkAt(p, text) {
  const el = EFC_AMB.mark; if (!el) return;
  _ambP.copy(p).project(camera); const on = _ambP.z < 1 && Math.abs(_ambP.x) < 0.97 && Math.abs(_ambP.y) < 0.95; el.style.display = on ? 'block' : 'none'; if (!on) return;
  el.textContent = text; el.style.transform = `translate(calc(${((_ambP.x + 1) * 50).toFixed(2)}vw - 50%), calc(${((1 - _ambP.y) * 50).toFixed(2)}vh - 50%))`;
}
function efcAmbMark() {
  const C = EFC_AMB.crates[0], me = PL.ent; if (!EFC_AMB.mark) return;
  if (!C || EFC_RPG.slot || EFC_RPG.near || !me.alive) { EFC_AMB.mark.style.display = 'none'; return; }
  efcAmbMarkAt(new V3(C.x, C.y + 1.1, C.z), `RPG ${Math.round(hyp(C.x - me.pos.x, C.z - me.pos.z))} m`);
}
efcOn('rpg:taken', efcAmbObjectives);

/* ---------- Vehicles count towards the operation's XP ---------- */
const efcAmbResultBase = efcLoyaResultOf;
// eslint-disable-next-line no-global-assign
efcLoyaResultOf = function (S) { const r = efcAmbResultBase(S); if (EFC_AMB.paid) r.xp += EFC_AMB.paid * EFC_AMB.xp; return r; };

efcOn('raid:begin', efcAmbBegin);
efcOn('tick', efcAmbTick);
efcOn('match:left', efcAmbClear);
efcOn('raid:over', () => { if (EFC_AMB.el) EFC_AMB.el.innerHTML = ''; if (EFC_AMB.mark) EFC_AMB.mark.style.display = 'none'; });
efcProvide('convoy:state', () => { const A = EFC_AMB, v = A.veh; return { armed: A.on && !A.blown && !A.sprung, blown: A.blown, sprung: A.sprung, phase: A.phase, apc: v && v.apc ? v.apc.alive : null, mrap: v ? v.mrap.alive : null }; });
{
  const brief = () => `Take the RPG, stop the column, destroy ${efcAmbNames(efcAmbOrder().map(([k]) => k).filter((k) => k === 'apc' || k === 'mrap'))}`;
  const desc = { convoy: 'An Occupier column on the valley road', forest: 'An Occupier column on the road through the pines' };
  for (const id of EFC_CONVOY_MAPS) {
    for (const k of ['column', 'ambush']) Object.defineProperty(EFC_LOYA_MISSION_OPS[id][k], 'brief', { get: brief, configurable: true, enumerable: true });
    const M = MAPS.find((m) => m.id === id); if (M) M.desc = desc[id] + ', an armoured carrier and an MRAP guarding the weapons truck. Trees across the road, charges under it.';
  }
}
