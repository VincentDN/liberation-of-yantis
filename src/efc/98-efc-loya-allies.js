/* LoYa: allied militia in raids (Vincent, 22 Dec 2026: "1-4 operators spawn in with you and help you in the raid", "great allied AI",
   orders on a radial menu, "scale up enemy encounters to match"). Orders and follow rules are Partisan's (island/convoy/ai-partisan.js,
   ai-follow.js), carried over onto the engine's bots: the engine keeps their eyes, aim, cover, flanks and grenades.
   - An ally is a bot (makeBot) with e.efcAlly set, squad 0 (the player's: allied() in 09i-modes.js), team 0. They are extra bots: never
     Wardens, never spares, never back once down. The ones not in this raid stay efcOff.
   - How many and who: op.allies, from the island (island/loya/allies.js) or for a Quick raid from the campaign save.
   - Volunteers (W23): in a raid on Yantov every place you freed sends one more (op.volunteers, island/loya/allies.js; also the people of a town that rises, W15, or that you defend, W79), after
     the band's own in EFC_ALLY.on. They bring no extra enemies, and their names say where they are from.
   - They hold their fire until the fight starts (a loud shot of yours, a hit, a hostile who has seen one of you) and go quiet again after
     EFC_ALLY.hotFor seconds without any, then only at hostiles they see (EFC_ALLY.stay); on the convoy map until 'convoy:sprung', your loud shot or a hit. Hostiles see them no sooner
     than they see you: the insertion grace and the quiet phase cover the whole group.
   - Downed, you are picked up by the nearest ally (the revive of 23a-efc-downed.js, its time and rules).
   - Enemies: EFC_ALLY.foes more Wardens and EFC_ALLY.esc more in each reinforcement squad, by the number of allies.
   The order menu is 98b, what they say 98c. Offline raids with an operation only: the range, tests and online play have none. */
const EFC_ALLY = {
  foes: [0, 2, 3, 5, 6], esc: [0, 0, 1, 1, 2], // by number of allies
  hotFor: 20, stay: true, leash: { follow: 22, hold: 8 }, near: 1.3, lost: 38, lostFor: 10, hurry: 1.15,
  volunteers: 5, // most of them: the places on the island that can be freed, Yantov aside
  tough: 0.42, // damage share they take: Partisan's REBEL_HEALTH is 180 against a bot's 100 (0.55), and a raid is longer than a convoy
  sector: 0.9,      // half-width of a watched sector, radians (Partisan)
  on: [], hotUntil: -99, sprung: false, trail: [], head: null, next: 0, shotT: -99, hurtT: -99, rescuer: null, spots: [],
  log: null, // test hook: an array to log { k, t, ... } into
};
const EFC_ALLY_FALLBACK = [{ id: 'mila', name: 'Mila', class: 'marksman' }, { id: 'dragan', name: 'Dragan', class: 'machinegunner' },
  { id: 'ivana', name: 'Ivana', class: 'insurgent' }, { id: 'petar', name: 'Petar', class: 'insurgent' }]; // no campaign yet: its founders
function efcAllyLog(k, o) { if (EFC_ALLY.log) EFC_ALLY.log.push(Object.assign({ k, t: +MATCH.time.toFixed(2) }, o)); }

/* ---------- Who comes ---------- */
/* A Quick raid's allies, from the campaign save: as many as the campaign has reached (c.allies, written by the island), the fit fighters
   after the lead. Before any campaign, one founder. Everyone wounded: a nameless volunteer, as the rebel you play is nameless then. */
function efcAllyRoster(leadId) {
  const c = efcLoyaRead(EFC_LOYA_KEYS.campaign), F = !EFC_SLICE && c && c.band && c.band.fighters;
  if (!F || typeof F !== 'object') return [Object.assign({ level: 1, cosmetics: null }, EFC_ALLY_FALLBACK[0])];
  const n = clamp(c.allies | 0, 1, 4);
  const list = Object.entries(F).filter(([id, f]) => f && !f.wounded && id !== leadId).slice(0, n)
    .map(([id, f]) => ({ id, name: f.name || efcLoyaFighter(id, f).name, level: efcLoyaFighter(id, f).level, class: f.class, cosmetics: f.cosmetics || null, ...(c.gear && c.gear[id]) }));
  return list.length ? list : [{ id: 'volunteer', name: 'Volunteer', level: 1, class: 'insurgent', cosmetics: null }];
}
const efcAllyQuickOp0 = efcLoyaQuickOp;
efcLoyaQuickOp = function (mapId, opt) {
  const op = efcAllyQuickOp0(mapId, opt);
  op.allies = efcAllyRoster(op.rebel && op.rebel.id);
  return op;
};
/* This raid's allies: [] outside a LoYa operation, online, and while the intro runs (it has its own scripted friend) */
function efcAllyPlan() {
  const L = EFC_LOYA_RAID;
  if (!L.op || L.result || MATCH.online || !Array.isArray(L.op.allies) || efcCall('intro:active')) return [];
  return L.op.allies.filter((a) => a && a.id).slice(0, 4);
}
/* W23: the fighters of the freed places, only beside a raid's allies, never instead of them */
function efcAllyVolunteers() {
  const plan = efcAllyPlan(), V = plan.length && EFC_LOYA_RAID.op.volunteers;
  return Array.isArray(V) ? V.filter((a) => a && a.id && a.from && !plan.some((p) => p.id === a.id)).slice(0, EFC_ALLY.volunteers) : [];
}
function efcAllyAll() { return efcAllyPlan().concat(efcAllyVolunteers()); } // in the order of EFC_ALLY.on
efcProvide('ally:foes', () => EFC_ALLY.foes[efcAllyPlan().length]);
efcProvide('ally:list', () => EFC_ALLY.on);

/* W76: the gun follows the class, as on the band's soldier cards (`gun` in island/band/troops.js; test-loya-ally-guns.mjs compares them). The
   kinds are the band's own names for its guns (GEAR there); a class not named here, and nobody's class, carries the old AK of the village.
   A rocket class carries its launcher for the shot only (98g), and the old AK besides: the AK-74 of its kit (kitFor in island/convoy/abilities.js). */
const EFC_ALLY_KINDS = {
  hunting: 'volunteer marksman',
  ak74m: 'guerrilla grenadier rifleman combatdoctor signaller radioman ewspecialist recon pathfinder ghost',
  ak15k: 'veteran squadleader shocktrooper',
  rpk: 'heavy machinegunner',
  pkm: 'heavygunner gunteamleader',
  smg: 'skirmisher medic surgeon droneop fpvpilot swarmcommander overwatchop scout saboteur infiltrator shadow',
  shotgun: 'breacher demolitionist',
  svd: 'sharpshooter countersniper',
  mk14: 'sniper',
};
/* The game's guns of each kind, as item ids (20b: 'w_ak74m' is a Railed AKMS, with all its parts); with two, half the band has the one and
   half the other (as in island/loya/standard.js) */
const EFC_ALLY_GUNS = { ak74: ['w_ak47'], ak74m: [EFC_BUILDS.railed], ak15k: [EFC_BUILDS.ak15k], rpk: [EFC_BUILDS.heavy], pkm: ['w_pkm'], smg: ['w_mp5', 'w_ppsh41'], shotgun: ['w_rem870'], hunting: ['w_mosin'], svd: [EFC_BUILDS.scoped], mk14: [EFC_BUILDS.heavyMosin] };
function efcAllyKind(cls) { return Object.keys(EFC_ALLY_KINDS).find((k) => EFC_ALLY_KINDS[k].split(' ').includes(cls)) || 'ak74'; }
/* W100: a gun you gave them (a.gun: its kind, a.model: the item, a.parts: what is on it; island/loya/gear.js) comes before the class's. Of two
   models, one that takes the parts. */
const EFC_ALLY_ATT = { reddot: 'red', scope: 'acog', suppressor: 'sil', bipod: 'bipod' };
function efcAllyKindOf(a) { return Object.hasOwn(EFC_ALLY_GUNS, a.gun || '') ? a.gun : efcAllyKind(a.class); }
function efcAllyAtt(a) { return (Array.isArray(a.parts) ? a.parts : []).map((p) => EFC_ALLY_ATT[p]).filter(Boolean); }
function efcAllyGun(a, k) {
  if (a.gun && a.model && efcGunOf(a.model)) return a.model;
  const all = EFC_ALLY_GUNS[efcAllyKindOf(a)], att = efcAllyAtt(a), fit = all.filter((w) => att.every((p) => attFits(efcGunOf(w).def.base, p))), G = fit.length ? fit : all;
  return G[(efcStrHash(a.id) + k) % G.length];
}
function efcAllyMg(b) { return !!b && !!b.efcAlly && /^(rpk|pkm)$/.test(b.efcAlly.kind); } // a machine gun, whichever model
/* W23: a volunteer's name with the place he comes from. Over his head it shows for the one you look at only, or nine long names would lie
   across each other (09m-marqueurs.js writes b.name) */
function efcAllyFull(b) { const A = b.efcAlly; return A && A.from ? `${A.name} from ${A.from}` : b.name; }
function efcAllyNameTick() {
  const S = EFC_ALLY, me = PL.ent; let one = null, best = 0.12; // radians off the crosshair
  for (const b of S.on) {
    if (!b.efcAlly.from || !b.alive) continue;
    const a = Math.abs(angDiff(PL.yaw, Math.atan2(-(b.pos.x - me.pos.x), -(b.pos.z - me.pos.z)))); if (a < best) { best = a; one = b; }
  }
  for (const b of S.on) if (b.efcAlly.from) b.name = b === one ? efcAllyFull(b) : b.efcAlly.name;
}
function efcAllyDress(b) {
  const A = b.efcAlly; if (!A || !A.id) return;
  const def = weaponDef(A.gun, A.att);
  b.name = A.name; b.skin = A.skin;
  if (b.weapon !== def) { b.weapon = def; b.mag = def.mag; }
  if (b.model.gunKey !== def.key) setSoldierGun(b.model, def.key);
  soldierLook(b.model, b.skin, 0);
}
/* That gun for the engine: { gun, att }. What you gave them comes before the build's own part in the same place */
function efcAllyArm(a, k) {
  const { def } = efcGunOf(efcAllyGun(a, k)), base = def.base, given = efcAllyAtt(a).map((p) => (base.id === 'mosin' && p === 'acog' ? 'mos_pu' : p)).filter((p) => attFits(base, p));
  return { gun: base.id, att: attNormalize(base, [...given, ...(def.att || [])]) };
}
/* Who an ally is: what of efcAlly follows from the person (the k-th of them), and nothing of the raid */
function efcAllyIs(a, k) {
  const level = clamp(a.level | 0 || 1, 1, 10);
  return { k, id: a.id, name: a.name || 'Rebel', from: a.from || '', cls: a.class, kind: efcAllyKindOf(a), ...efcAllyArm(a, k), parts: a.parts || [], wear: a.wear || [], skin: efcLoyaSkinId(efcLoyaLookFor({ id: a.id, name: a.name, cosmetics: a.cosmetics })),
    diff: Object.assign({}, DIFF[2], { head: 0.05, dmg: 0.55 + level * 0.03, nade: 1 }) };
}
/* The bots a raid with these allies needs: the allies, and enough others for the bigger enemy force and its reinforcements. Made when the
   raid is ordered, so the loading screen compiles and builds them with everybody else. */
function efcAllyPrepare() {
  const plan = efcAllyAll(), n = efcAllyPlan().length, S = EFC_ALLY; // n: the enemy grows with the band's own only
  const pool = entities.filter((e) => e.efcAlly);
  while (pool.length < plan.length) { const b = makeBot(0, pool.length % 6); b.efcAlly = {}; b.efcOff = true; b.squad = 0; pool.push(b); }
  if (n) for (let k = efcWardenBots().length; k < 11 + S.foes[n] + S.esc[n] * 2; k++) { const b = makeBot(1, k % 6); b.efcOff = true; }
  S.on = pool.slice(0, plan.length); S.said = false;
  pool.forEach((b, k) => {
    const a = plan[k];
    b.squad = 0; b.efcOff = !a; b.efcStayDead = true;
    if (!a) { b.off = true; b.alive = false; b.respawnT = Infinity; b.target = null; if (b.model) { b.model.rag = null; b.model.root.visible = false; } return; }
    b.efcAlly = { ...efcAllyIs(a, k),
      order: { type: 'follow', settled: true }, slot: null, stuck: 0, lostT: 0, rv: 0, failT: -99, saw: -99 };
    efcAllyDress(b);
  });
}
efcOn('loya:raidStart', efcAllyPrepare);
efcOn('raid:placed', () => {
  const S = EFC_ALLY;
  PL.lastDmgT = -9; // (the clock starts again at 0: a hit late in the last raid would be a fight at the start of this one)
  Object.assign(S, { hotUntil: -99, sprung: false, trail: [], head: null, next: 0, shotT: MATCH.time, hurtT: MATCH.time, rescuer: null, spots: [] });
  if (S.on.length || efcAllyPlan().length || entities.some((e) => e.efcAlly && !e.efcOff)) efcAllyPrepare();
});
const efcAllyArm0 = botArmForMap;
botArmForMap = function () { efcAllyArm0(); for (const b of EFC_ALLY.on) efcAllyDress(b); }; // the map's weapon draw is for the others

/* ---------- Never a Warden ---------- */
const efcAllyWardenBots0 = efcWardenBots;
efcWardenBots = function () { return efcAllyWardenBots0().filter((e) => !e.efcAlly); };
const efcAllySquads0 = efcSquadAssign;
efcSquadAssign = function () { efcAllySquads0(); for (const e of entities) if (e.efcAlly) e.squad = 0; };
const efcAllyBark0 = efcBarkEligible;
efcBarkEligible = function (b) { return !(b && b.efcAlly) && efcAllyBark0(b); }; // the Warden barks and their delays are not theirs
const efcAllyWc0 = efcWcOn;
efcWcOn = function (b) { return efcAllyWc0(b) || (!!b && !!b.efcAlly && efcRaidMode()); }; // they fight from cover as the Wardens do
const efcAllyDiff0 = efcAiDiff;
efcAiDiff = function (b) { return b && b.efcAlly && b.efcAlly.diff ? b.efcAlly.diff : efcAllyDiff0(b); }; // the player's AI setting is the enemy's
const efcAllyEsc0 = efcEscD;
efcEscD = function () { const D = efcAllyEsc0(), x = EFC_ALLY.esc[efcAllyPlan().length]; return x ? Object.assign({}, D, { squad: D.squad + x }) : D; };

/* ---------- Seen no sooner than you ---------- */
const efcAllyGrace0 = efcWardenGrace;
efcWardenGrace = function (e) { return efcAllyGrace0(e && e.efcAlly ? PL.ent : e); };
const efcAllyQuiet0 = efcAiQuiet;
efcAiQuiet = function (b, e) { return efcAllyQuiet0(b, e && e.efcAlly && !(e.lastShotT > e.spawnAt) ? PL.ent : e); };
efcOn('damage', (dmg, v, a) => (v && v.efcAlly && a !== v ? dmg * EFC_ALLY.tough : undefined));
/* An ally on his feet keeps the executioner away, as another player would (45c-efc-execution.js) */
const efcAllyStanding0 = efcExecStanding;
efcExecStanding = function (e) { return efcAllyStanding0(e) || !!(e && e.efcAlly && e.alive && !e.off); };

/* ---------- Insertion ---------- */
/* Beside the player's insert, on their floor and in their sight, spread out, not in front of them, and rather on the floor than on a bed or a crate */
function efcAllySpot() {
  const p = efcRaidInsert(PL.ent); if (!p) return null;
  const S = EFC_ALLY, yaw = PL.ent.efcYaw || 0, fx = -Math.sin(yaw), fz = -Math.cos(yaw), eye = new V3(p.x, p.y + 1.2, p.z), at = new V3();
  let best = null, bs = 1e9;
  const far = 6.5 + Math.max(0, S.on.length - 4); // more of them need more room
  for (const gap of [1.4, 0.9]) for (let r = 1.5; r <= far && (gap > 1 || bs > 2); r += 1) for (let i = 0; i < 10; i++) { // a narrow place: closer together
    const a = (i / 10) * TAU, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, id = navNode(x, p.y, z);
    if (id < 0 || NAV.comp[id] !== NAV.mainComp) continue;
    const nx = NAV.nx[id], ny = NAV.ny[id], nz = NAV.nz[id], d = hyp(nx - p.x, nz - p.z);
    if (d < 1.3 || d > far + 0.5 || Math.abs(ny - p.y) > 0.9 || S.spots.some((q) => hyp(q.x - nx, q.z - nz) < gap) || !botSpotFree(nx, nz, ny, false)) continue;
    const ahead = ((nx - p.x) * fx + (nz - p.z) * fz) / d, s = Math.abs(d - 2.2) + Math.max(0, ahead) * 1.5 + Math.max(0, Math.abs(ny - p.y) - 0.25) * 12 + (lineClear(eye, at.set(nx, ny + 1.2, nz)) ? 0 : 6);
    if (s < bs) { bs = s; best = new V3(nx, ny, nz); }
  }
  best = best || p.clone(); best.yaw = yaw + rand(-0.5, 0.5); S.spots.push(best);
  return best;
}
const efcAllySpawn0 = efcWardenSpawn;
efcWardenSpawn = function (e) { if (!e.efcAlly) return efcAllySpawn0(e); efcAllyDress(e); return efcAllySpot(); };
efcOn('scav:spawned', (b) => { if (b.efcAlly) { b.nades = 2; b.nadeType = 'frag'; b.nadeOn = false; b.respawnT = Infinity; } }); // (every bot's spawn emits it)

/* ---------- The fight: when they may shoot ---------- */
function efcAllyHeat(why) { const S = EFC_ALLY; if (MATCH.time >= S.hotUntil) efcAllyLog('hot', { why }); S.hotUntil = MATCH.time + S.hotFor; }
efcOn('convoy:sprung', () => { EFC_ALLY.sprung = true; efcAllyHeat('sprung'); });
function efcAllyHot() { return MATCH.time < EFC_ALLY.hotUntil; }
/* A living hostile this ally sees outside the sector it was told to watch is left alone, unless it is close */
function efcAllyInSector(b, T) {
  const O = b.efcAlly.order; if (O.type !== 'cover' || !T) return true;
  return b.pos.distanceTo(T.pos) < 12 || Math.abs(angDiff(O.yaw, Math.atan2(-(T.pos.x - b.pos.x), -(T.pos.z - b.pos.z)))) < EFC_ALLY.sector;
}
/* Once the fight has started, a hostile he sees is fired at even after the quiet seconds (EFC_ALLY.stay: false = wait for the next shot) */
function efcAllyStill(b) { return EFC_ALLY.stay && EFC_ALLY.hotUntil > -99 && !!b.visible && !!b.target && b.target.alive; }
function efcAllyFree(b) {
  if (EFC_ALLY.rescuer === b) return false;
  if (b.efcAlly.order.type === 'attack') return true;
  return (efcAllyHot() || efcAllyStill(b)) && efcAllyInSector(b, b.target);
}
const efcAllyRaise0 = efcWardenRaising;
efcWardenRaising = function (b, now) { return b.efcAlly ? !efcAllyFree(b) : efcAllyRaise0(b, now); };

/* ---------- Where they belong ---------- */
/* Partisan's slots: two abreast behind the leader's heading (2.6 m back, 2.8 m a row, 2 m to each side), on ground that is reachable, in the
   leader's sight and free (from the fifth on, W23: outside those two, so ten people are not one long file); round a corner or in a corridor, the leader's own footsteps instead */
function efcAllySlot(b, taken) {
  const me = PL.ent, S = EFC_ALLY, H = S.head, eye = new V3(me.pos.x, me.pos.y + 1.1, me.pos.z), at = new V3();
  const k = S.on.filter((o) => o.alive && o.efcAlly.order.type === 'follow').indexOf(b), row = Math.floor(Math.max(0, k) / 2) - (k > 3 ? 2 : 0), side = (k % 2 ? 2 : -2) * (k > 7 ? 0 : k > 3 ? 2.4 : 1);
  const ok = (x, z) => {
    const id = navNode(x, me.pos.y, z); if (id < 0 || NAV.comp[id] !== NAV.mainComp) return null;
    const nx = NAV.nx[id], ny = NAV.ny[id], nz = NAV.nz[id];
    if (hyp(nx - x, nz - z) > 1.2 || Math.abs(ny - me.pos.y) > 1.4 || hyp(nx - me.pos.x, nz - me.pos.z) < 1.9) return null;
    if (taken.some((p) => hyp(p.x - nx, p.z - nz) < 1.6) || !lineClear(eye, at.set(nx, ny + 1.1, nz))) return null;
    return new V3(nx, ny, nz);
  };
  const back = 2.6 + row * 2.8, x0 = me.pos.x - H.x * back - H.z * side, z0 = me.pos.z - H.z * back + H.x * side;
  let p = ok(x0, z0);
  for (let i = 0; i < 6 && !p; i++) { const a = (i / 6) * TAU; p = ok(x0 + Math.cos(a) * 1.8, z0 + Math.sin(a) * 1.8); }
  for (let i = S.trail.length - 2; i >= 0 && !p; i--) {
    const q = S.trail[i]; if (hyp(q.x - me.pos.x, q.z - me.pos.z) >= 1.9 && !taken.some((t) => hyp(t.x - q.x, t.z - q.z) < 1.4)) p = new V3(q.x, q.y, q.z);
  }
  return p;
}
/* Ground round a point for ally k of an order: the point itself, then a loose ring */
function efcAllyPlace(c, taken) {
  for (const r of [0, 2, 3.5, 5]) for (let i = 0; i < (r ? 8 : 1); i++) {
    const a = (i / 8) * TAU, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, id = navNode(x, c.y, z);
    if (id < 0 || NAV.comp[id] !== NAV.mainComp || hyp(NAV.nx[id] - x, NAV.nz[id] - z) > 1.5 || Math.abs(NAV.ny[id] - c.y) > 2) continue;
    if (!taken.some((p) => hyp(p.x - NAV.nx[id], p.z - NAV.nz[id]) < 1.6)) return new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]);
  }
  return null;
}
function efcAllyAnchor(b) { const O = b.efcAlly.order; return O.type === 'follow' || O.type === 'attack' || !O.at ? PL.ent.pos : O.at; }
/* What an ally at rest watches: a hostile it knows of, the sector it was given, else its own share of the horizon round the leader */
function efcAllyLook(b, at) {
  const A = b.efcAlly, now = MATCH.time;
  if (b.visible && b.target) return { x: b.target.pos.x, z: b.target.pos.z };
  if (A.order.type !== 'cover' && now - b.lastSeenT < 12) return { x: b.lastKnown.x, z: b.lastKnown.z };
  const yaw = A.order.type === 'cover' ? A.order.yaw : PL.ent.yaw + [0.7, -0.7, 2.5, -2.5][A.k % 4];
  return { x: at.x - Math.sin(yaw) * 20, z: at.z - Math.cos(yaw) * 20 };
}
/* pickGoal seam: the ally's place; the engine walks there and holds it */
function efcAllyGoal(b, now) {
  const A = b.efcAlly, p = now - A.failT > 1 && A.slot ? A.slot : b.pos, g = new V3(p.x, p.y, p.z);
  g.hold = true; g.holdFor = 3; g.efc = 'ally'; g.look = efcAllyLook(b, g);
  return g;
}
const efcAllyGoal0 = efcWardenGoal;
efcWardenGoal = function (b, now) { return b.efcAlly ? efcAllyGoal(b, now) : efcAllyGoal0(b, now); };

/* ---------- Tactics: the engine's, on a leash ---------- */
function efcAllyRoam(b) { if (b.tactic === 'roam') return; releaseCover(b); b.tactic = 'roam'; b.goal = null; b.path = null; b.atCover = false; b.holdT = 0; }
const efcAllyDecide0 = decideTactic;
decideTactic = function (b, now) {
  if (!b.efcAlly) { efcAllyDecide0(b, now); return; }
  const O = b.efcAlly.order, c = efcAllyAnchor(b), R = O.type === 'follow' ? EFC_ALLY.leash.follow : O.type === 'attack' ? 1e9 : EFC_ALLY.leash.hold;
  const off = (p) => (p ? hyp(p.x - c.x, p.z - c.z) : 1e9), here = off(b.pos), vis = b.visible && b.target && b.target.alive;
  // too far from where it belongs: back, but one in a firefight only turns its back when it is a long way off
  if (!efcAllyFree(b) || here > (vis ? R * 1.4 : R)) { efcAllyRoam(b); return; }
  efcAllyDecide0(b, now);
  const to = { push: vis ? b.target.pos : b.lastKnown, hunt: b.lastKnown, search: b.lastKnown, flank: b.flankPt, cover: b.cover }[b.tactic];
  if (to === undefined || off(to) <= Math.max(R, here)) return;
  if (vis) { releaseCover(b); b.tactic = 'fight'; b.path = null; b.atCover = false; } else efcAllyRoam(b); // it shoots from where it stands, or stays with you
};
/* updateBot seam, late in the step: they crouch with the leader */
const efcAllyPace0 = efcWardenPace;
efcWardenPace = function (b, now, vis, sprint) {
  if (!b.efcAlly) return efcAllyPace0(b, now, vis, sprint);
  const far = b.tactic === 'roam' && b.holdT <= 0 && efcAllyGap(b) > 2;
  if (far && !vis && !PL.ent.crouch && b.efcAlly.order.type === 'follow' && efcAllyGap(b) > (efcAllyHot() ? 8 : 4)) sprint = true; // left behind he runs, whatever pace he was in the mood for
  b.efcState = far ? 'ally' : null; b.efcSprint0 = sprint; // (asks efcWardenSpeed for the pace)
  b.efcPose = b.tactic === 'roam' && !vis && !efcAllyHot() ? EFC_POSE.idle : EFC_POSE.combat; // the weapon low while it is quiet, as the Wardens carry theirs
  if (EFC_ALLY.rescuer === b) { b.wantCrouch = b.efcAlly.rv > 0; return sprint; }
  if (b.tactic === 'roam' && PL.ent.crouch && b.pos.distanceTo(PL.ent.pos) < 10) { b.wantCrouch = true; return false; }
  return sprint;
};

/* On the way to its place an ally moves like a player, not like a Warden: the leader's walk, and his full sprint to catch up */
const efcAllySpeed0 = efcWardenSpeed;
efcWardenSpeed = function (b, gs) { return b.efcState === 'ally' ? (b.wantCrouch ? gs : MOVE_SPEED * (b.efcSprint0 ? SPRINT_MUL : 1)) : efcAllySpeed0(b, gs); };
const efcAllyAds0 = efcWardenAds;
efcWardenAds = function (b, ads) { return b.efcAlly && b.efcPose === EFC_POSE.idle ? false : efcAllyAds0(b, ads); };
function efcAllyGap(b) { const s = b.efcAlly.slot; return s ? hyp(s.x - b.pos.x, s.z - b.pos.z) : 0; }

/* ---------- Orders (Partisan's five) ---------- */
/* { type: 'follow' | 'hold' | 'move' | 'attack' | 'cover', at?: V3, target?: soldier, yaw? } to the allies in list (default: all) */
function efcAllyOrder(o, list) {
  const S = EFC_ALLY, L = (list || S.on).filter((b) => b.alive && !b.off), taken = [];
  for (const b of L) {
    const A = b.efcAlly;
    let at = null;
    if (o.type === 'hold' || o.type === 'cover') at = b.pos.clone();
    else if (o.type === 'move' && o.at) { at = efcAllyPlace(o.at, taken); if (at) taken.push(at); else at = b.pos.clone(); }
    A.order = { type: o.type, at, yaw: o.yaw, target: o.target || null, to: o.type === 'attack' && !o.target && o.at ? o.at.clone() : null, t: MATCH.time };
    A.slot = at; A.failT = -99;
    if (o.type === 'attack') { b.lastKnown.copy(o.target ? o.target.pos : o.at); b.lastSeenT = MATCH.time - 0.5; if (o.target) { b.chaseE = o.target; b.aw.set(o.target, 1); } }
    else if (o.type !== 'cover') efcAllyRoam(b);
    b.holdT = 0; b.goal = null; b.path = null; b.forceDecide = true;
  }
  S.next = 0;
  efcAllyLog('order', { type: o.type, n: L.length });
  if (L.length) efcEmit('ally:order', o.type, L);
  return L.length;
}
/* An attack is over when its target is down or its ground is reached: back to following */
function efcAllyAttackTick(b, now) {
  const A = b.efcAlly, O = A.order;
  const done = O.target ? !O.target.alive || O.target.off : !O.to || hyp(b.pos.x - O.to.x, b.pos.z - O.to.z) < 4 || now - O.t > 40;
  if (done) { A.order = { type: 'follow' }; efcAllyLog('attackDone', { who: A.name }); return; }
  if (b.visible) return;
  b.lastKnown.copy(O.target ? O.target.pos : O.to); b.lastSeenT = now - 0.5;
  if (O.target) { b.chaseE = O.target; b.contactT = now; b.contactD = Math.min(44, b.pos.distanceTo(O.target.pos)); }
}

/* ---------- Every logic step ---------- */
function efcAllyHeatTick(now) {
  const S = EFC_ALLY, me = PL.ent, convoy = efcConvoyMap() && !S.sprung;
  if (me.lastShotT > S.shotT) { S.shotT = me.lastShotT; if (now - me.lastShotT < 1 && !(me.arms && armsW(me).def.silent)) { S.sprung = true; efcAllyHeat('shot'); } }
  const hurt = Math.max(PL.lastDmgT, ...S.on.map((b) => b.lastHitT));
  if (hurt > S.hurtT) { S.hurtT = hurt; S.sprung = true; efcAllyHeat('hurt'); }
  if (!convoy && entities.some((b) => b.alive && !b.off && !b.isPlayer && !b.efcAlly && b.visible && b.target && allied(b.target, me))) efcAllyHeat('seen');
}
function efcAllyTrailTick() {
  const S = EFC_ALLY, p = PL.ent.pos, T = S.trail, q = T[T.length - 1];
  if (!S.head) S.head = { x: -Math.sin(PL.ent.yaw), z: -Math.cos(PL.ent.yaw), px: p.x, pz: p.z };
  const dx = p.x - S.head.px, dz = p.z - S.head.pz, d = hyp(dx, dz);
  if (d > 0.6) Object.assign(S.head, { x: dx / d, z: dz / d, px: p.x, pz: p.z });
  if (PL.ent.onGround !== false && (!q || hyp(p.x - q.x, p.z - q.z) > 1.2)) { T.push({ x: p.x, y: p.y, z: p.z }); if (T.length > 60) T.shift(); }
}
/* Left behind for good (a jump down, a locked route): when nobody is looking, he catches up along the leader's footsteps */
function efcAllyCatchUp(b, dt) {
  const A = b.efcAlly, me = PL.ent, d = b.pos.distanceTo(me.pos), eye = entEye(me, new V3());
  const away = A.order.type === 'follow' && (d > EFC_ALLY.lost || (d > 14 && A.stuck > 6)) && !b.visible && !lineClear(eye, entChest(b, new V3()));
  A.lostT = away ? A.lostT + dt : 0;
  if (A.lostT < EFC_ALLY.lostFor) return;
  const at = new V3(), T = EFC_ALLY.trail;
  for (let i = T.length - 1; i >= 0; i--) {
    const q = T[i]; if (hyp(q.x - me.pos.x, q.z - me.pos.z) < 8) continue;
    at.set(q.x, q.y + 1.3, q.z);
    if (lineClear(eye, at) || entities.some((e) => e.alive && !e.off && (allied(e, me) ? e !== b && hyp(e.pos.x - q.x, e.pos.z - q.z) < 1.2 : e.pos.distanceTo(at) < 60 && lineClear(entEye(e, new V3()), at)))) continue;
    b.pos.set(q.x, q.y, q.z); b.vel.set(0, 0, 0); b.vy = 0; b.path = null; b.goal = null; b.holdT = 0; A.lostT = 0; A.stuck = 0;
    poseSoldier(b, 0); layoutSoldier(b.model, true);
    efcAllyLog('catchUp', { who: A.name }); return;
  }
}
/* Downed: the nearest ally comes and picks you up. A hit on him breaks it off, as for a player (23a-efc-downed.js) */
function efcAllyRescueTick(dt) {
  const S = EFC_ALLY, me = PL.ent;
  if (!me.alive || !me.efcDowned) { if (S.rescuer) { S.rescuer.efcAlly.rv = 0; S.rescuer = null; S.next = 0; } return; }
  let r = S.rescuer;
  if (!r || !r.alive) {
    r = null; for (const b of S.on) if (b.alive && (!r || b.pos.distanceTo(me.pos) < r.pos.distanceTo(me.pos))) r = b;
    S.rescuer = r; if (!r) return;
    r.efcAlly.rv = 0; efcAllyRoam(r); r.holdT = 0; r.goal = null; r.path = null; S.next = 0; efcAllyLog('rescue', { who: r.name });
  }
  const A = r.efcAlly;
  if (hyp(r.pos.x - me.pos.x, r.pos.z - me.pos.z) > EFC.cfg.reviveR || Math.abs(r.pos.y - me.pos.y) > 1.5 || MATCH.time - r.lastHitT < 0.5) { A.rv = 0; return; }
  if ((A.rv += dt) < EFC.cfg.reviveTime) return;
  A.rv = 0;
  efcNetToAll('dnS', { id: efcMyId(), on: 0, rv: 'ally' });
  hudMsg(`Revived by ${efcAllyFull(r)}`, 'ally', 2);
  efcAllyLog('revived', { who: r.name });
}
/** The people of a town you defend (W79), as the raid announces them. */
const efcAllyTown = (from, n) => (n > 1 ? `${['Two', 'Three', 'Four', 'Five'][n - 2] || n} of ${from}'s people stand with you.` : `One of ${from}'s people stands with you.`);
function efcAllyTick(dt) {
  const S = EFC_ALLY, now = MATCH.time; if (!S.on.length || !efcRaidLive()) return;
  if (PL.ent.alive) efcAllyTrailTick();
  efcAllyRescueTick(dt);
  for (const b of S.on) {
    if (!b.alive) continue;
    b.nadeOn = efcAllyFree(b) && !PL.ent.efcDowned; b.holdCrouch = PL.ent.crouch || b.efcAlly.order.type === 'hold' || b.efcAlly.order.type === 'cover';
    const d = efcAllyGap(b), v = hyp(PL.ent.vel.x, PL.ent.vel.z);
    b.paceT = 1; b.pace = S.rescuer === b || d > (v > 5.5 ? 2.5 : 5) ? 2 : d > 2 ? 1 : 0; // the leader's pace, running only to catch up
    b.hurry = b.efcAlly.order.type === 'follow' && b.tactic === 'roam' && d > 4 ? (EFC_ALLY.hurry + 0.15 * clamp((d - 6) / 8, 0, 1)) * clamp(armsW(PL.ent).def.move / armsW(b).def.move, 1, 1.25) : 1; // LoYa PF10: behind, he runs a little faster than you, whatever he carries
    if (d > 4 && b.tactic === 'roam') b.lookAtT = 0; // a noise does not stop him on the way
  }
  if (now < S.next) return;
  const step = 0.25; S.next = now + step;
  efcAllyHeatTick(now); efcAllyNameTick();
  if (!S.said && now > 12) { S.said = true; const L = [...new Set(S.on.map((b) => b.efcAlly.from).filter(Boolean))]; if (L.length && !efcAllyHot()) hudMsg(EFC_DEF.on && L.length === 1 ? efcAllyTown(L[0], S.on.filter((b) => b.efcAlly.from).length) : `With you: fighters from ${L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0]}`, 'ally', 5); } // after the brief and the orders hint
  const taken = [];
  for (const b of S.on) {
    if (!b.alive) continue;
    const A = b.efcAlly, O = A.order;
    if (O.type === 'attack') efcAllyAttackTick(b, now);
    if (S.rescuer === b) A.slot = PL.ent.pos.clone();
    else if (A.order.type === 'follow') {
      if (A.order.settled && hyp(PL.ent.pos.x - S.trail[0].x, PL.ent.pos.z - S.trail[0].z) > 4) delete A.order.settled; // they stay put until you move off (Partisan)
      A.slot = A.order.settled ? b.pos.clone() : efcAllySlot(b, taken) || A.slot;
    }
    if (A.slot) taken.push(A.slot);
    efcAllyCatchUp(b, step);
    if (b.tactic !== 'roam' || !A.slot) { A.stuck = 0; continue; }
    const near = S.rescuer === b ? 0.9 : A.near || EFC_ALLY.near; // (A.near: he has work to do right there, 98o)
    if (efcAllyGap(b) <= near) { A.stuck = 0; b.holdT = 0.6; b.goal = null; b.path = null; b.holdLookP = efcAllyLook(b, b.pos); continue; } // in place: the engine's own hold, renewed
    if (now - A.failT < 1) { A.stuck += step; continue; }
    if (b.goal && b.path && b.goal.distanceTo(A.slot) < Math.max(1, efcAllyGap(b) * 0.2)) continue; // far off, the road is the same
    b.holdT = 0; setPath(b, efcAllyGoal(b, now));
    if (!b.path) { A.failT = now; A.stuck += step; }
  }
}
efcOn('tick', efcAllyTick);

/* ---------- The end ---------- */
/* The island learns who went down and what they shot (island/loya/bridge.js: down in a won raid comes home wounded) */
const efcAllyResult0 = efcLoyaResultOf;
efcLoyaResultOf = function (S) {
  const r = efcAllyResult0(S);
  const own = EFC_ALLY.on.filter((b) => !b.efcAlly.from); // (the volunteers go home to their own towns)
  if (own.length) r.allies = Object.fromEntries(own.map((b) => [b.efcAlly.id, { down: !b.alive, kills: b.kills | 0 }]));
  return r;
};
efcOn('ui:init', () => {
  const st = document.createElement('style'); // the engine's ally chevrons and names (09m-marqueurs.js), on the bodycam HUD too
  st.textContent = 'body #hud.efc-raid.efc-hud-bodycam > #allyMarks { visibility: visible; }'; document.head.appendChild(st);
});
