/* Liberation of Yantis raid lane: starts Claudov's solo raid from the island's operation (docs/loya/BRIDGE.md) and writes the result
   back. The operator screen's Ready up calls the service 'loya:start'({ op, rebel, look, skin }) (92-efc-loya-operator.js); the raid runs
   with Claudov's own rules on op.map ('claudov', 'simoun', a Yantov district) with op.seed fixing the insert plan; each operation type
   picks the hidden insert nearest its target guard post and names the target on the HUD. When the raid summary is left (any button,
   Escape), EFC.loya.finish({ opId, outcome, kills, xp, carriedValue, items, ... }) writes 'loya-result' and goes back to the island. */
const EFC_LOYA_RAID = { op: null, rebel: null, result: null, finished: false, test: false, kit: null };

/* Operation types per map ('column': an ambush on a truck column, 'outpost': the attack on Fort Orion at the map's elite post; island lane 8 Dec): the target guard post (index into the map's guards) and the brief shown at insertion. Maps without
   hand-made raid data derive their posts (efcMapFallback, post 0 is the elite one). Unknown types: a seeded insert. */
const EFC_LOYA_OPS = {
  claudov: {
    ambush: { post: 2, brief: 'Ambush the patrol on the yard road by the loading dock' },
    checkpoint: { post: 4, brief: 'Hit the Occupier checkpoint at the east gate' },
    depot: { post: 0, brief: 'Raid the depot in Warehouse A' },
    column: { post: 2, brief: 'Ambush the Occupier truck column on the yard road' },
    outpost: { post: 'elite', brief: 'Storm the Occupier outpost, their strongest post' },
  },
  simoun: {
    ambush: { post: 3, brief: 'Ambush the Occupier patrol at the airliner wreck' },
    checkpoint: { post: 1, brief: 'Hit the south camp checkpoint' },
    depot: { post: 0, brief: 'Raid the supply depot by the wells' },
    column: { post: 1, brief: 'Ambush the Occupier truck column by the south convoy' },
    outpost: { post: 'elite', brief: 'Storm the Occupier outpost, their strongest post' },
  },
};
const EFC_LOYA_RESULT = { extracted: 'extracted', out: 'extracted', dead: 'killed', mia: 'timeout' };
/* XP for the rebel: kills, getting out, and what was carried out (the island turns it into levels and perks). quickMin: the least a finished
   Quick raid pays, so one that ends badly still counts (Vincent, 22 Dec 2026) */
const EFC_LOYA_XP = { quickMin: 10, kill: 20, extracted: 50, perValue: 1 / 200, valueCap: 50 };

/* The operation's map when it can host a raid, else Claudov */
function efcLoyaRaidMap(op) {
  const id = op && typeof op.map === 'string' ? op.map : '';
  return id && efcCall('map:raidable', id) ? id : 'claudov';
}

/* The index of an operation's target post in the map's guards (null: this map has none for this type).
   'elite': the hardest post. A map whose posts are derived (efcMapFallback) may field fewer than the table counts on: its last one */
function efcLoyaPostFor(map, type, data) {
  const spec = EFC_LOYA_OPS[map] && EFC_LOYA_OPS[map][type], G = data && data.guards;
  if (!spec || !G || !G.length) return null;
  return spec.post === 'elite' ? Math.max(0, G.findIndex((q) => q.elite)) : Math.min(spec.post, G.length - 1);
}
/* The insert index for an operation: the hidden insert nearest the operation's target post (null: let the seed choose) */
function efcLoyaInsertFor(map, type, data) {
  const pi = efcLoyaPostFor(map, type, data), g = pi === null ? null : data.guards[pi];
  if (!g || !data.inserts || !data.inserts.length) return null;
  let best = 0, bd = Infinity;
  data.inserts.forEach((p, i) => { const d = Math.hypot(p.x - g.x, p.z - g.z); if (d < bd) { bd = d; best = i; } });
  return best;
}
function efcLoyaBrief(op) {
  if (op && op.defend) return 'Defend ' + op.defend + ': hit the Occupier column before it takes the place'; // a counter-attack (island territory.js)
  const m = op && EFC_LOYA_OPS[efcLoyaRaidMap(op)], spec = m && m[op.op];
  return spec ? spec.brief : 'Get in, take what the Occupier holds, get out';
}

/* ---------- Start ---------- */
function efcLoyaStart(payload) {
  const L = EFC_LOYA_RAID, op = (payload && payload.op) || EFC.loya.op;
  if (!op) { efcUiRaidLaunch(); return false; }
  L.op = op; L.rebel = (payload && payload.rebel) || op.rebel || null; L.result = null; L.finished = false; L.kit = null;
  const map = efcLoyaRaidMap(op);
  EFC.cfg.insertSeed = (Number(op.seed) >>> 0) || 1;
  efcEmit('loya:raidStart', { op, map, rebel: L.rebel });
  if (!L.test) efcUiRaidLaunch(map);
  return true;
}
efcProvide('loya:start', efcLoyaStart);

/* The raid's insert plan (10-efc-raid.js) asks which insert the first squad takes: the operation's, or null for the seeded one */
efcProvide('raid:insertPick', (inserts, data) => {
  const L = EFC_LOYA_RAID;
  if (!L.op || L.result || MATCH.online) return null;
  return efcLoyaInsertFor(efcLoyaRaidMap(L.op), L.op.op, data);
});
/* Snapshot non-free item counts in the raid kit at insertion so extract counts only newly picked-up loot */
function efcLoyaKitSnap(inv) {
  const counts = Object.create(null);
  for (const it of (inv && efcCall('inv:all', inv)) || []) {
    if (it && it.id && !it.free) counts[it.id] = (counts[it.id] || 0) + (it.n > 0 ? it.n : 1);
  }
  return counts;
}
efcOn('raid:begin', () => {
  const L = EFC_LOYA_RAID;
  if (!L.op || L.result) { L.kit = null; return; }
  L.kit = efcLoyaKitSnap(EFC.inv); L.kitGuns = efcInvAll(EFC.inv).filter((it) => it && !it.free && (efcItemDef(it.id) || {}).kind === 'weapon').map(efcItemTitle);
  const who = L.rebel && L.rebel.name ? L.rebel.name + ': ' : '';
  if (typeof hudMsg === 'function') hudMsg(who + efcLoyaBrief(L.op), 'ally', 5);
});

/* ---------- Result ---------- */
/* Two AKMS can be very different guns: what you went in with is taken off the one that is still built like yours, not off the one you found */
function efcLoyaOwnFirst(items) { const G = EFC_LOYA_RAID.kitGuns || [], own = (it) => (it && G.includes(efcItemTitle(it)) ? 0 : 1); return items.slice().sort((a, b) => own(a) - own(b)); }
function efcLoyaResultOf(S) {
  const L = EFC_LOYA_RAID;
  const outcome = EFC_LOYA_RESULT[S && S.result] || 'killed', kills = (S && S.kills) | 0;
  // leave out the free kit (a Quick raid's Mosin and rounds, free: true, never banked) and the raid kit the player went in with
  const left = L.kit ? Object.assign(Object.create(null), L.kit) : null;
  const kept = [];
  let dropped = false;
  for (const it of efcLoyaOwnFirst((outcome === 'extracted' && S && S.items) || [])) {
    if (!it || !it.id) continue;
    if (it.free) { dropped = true; continue; }
    const n = it.n > 0 ? it.n : 1;
    const take = left && left[it.id] > 0 ? Math.min(left[it.id], n) : 0;
    if (take) { left[it.id] -= take; dropped = true; }
    if (n > take) kept.push(take ? { ...it, n: n - take } : it);
  }
  L.kept = kept; // the things themselves, for 91e
  const value = Math.max(0, Math.round(dropped && typeof efcRaidValue === 'function' ? efcRaidValue(kept) : (S && S.value) || 0));
  const X = EFC_LOYA_XP, items = kept.map((it) => it.id), rounds = {}; // items: one id per stack ; rounds: how many of each ammunition
  for (const it of kept) if (efcItemDef(it.id)?.kind === 'ammo') rounds[it.id] = (rounds[it.id] || 0) + (it.n || 1);
  const earned = kills * X.kill + (outcome === 'extracted' ? X.extracted + Math.min(X.valueCap, Math.round(value * X.perValue)) : 0);
  const xp = L.op && L.op.quick ? Math.max(X.quickMin, earned) : earned;
  return { opId: L.op ? L.op.id : null, outcome, kills, xp, carriedValue: outcome === 'extracted' ? value : 0, items, rounds };
}
efcOn('raid:over', (S) => {
  const L = EFC_LOYA_RAID;
  if (L.op && !L.finished) { L.result = efcLoyaResultOf(S); if (!L.op.quick) efcLoyaSumLabels(); } // quick raid: Claudov's own buttons
  efcLoyaRecoveryLabel();
});
/* Body recovery (40d-efc-recovery.js): after a first solo death the primary summary button sends the player back in */
function efcLoyaRecoveryLabel() {
  if (typeof $ !== 'function' || !$('efcSumAgain')) return;
  const b = $('efcSumAgain'), on = efcHas('raid:recoverable') && efcCall('raid:recoverable');
  b.title = on ? EFC_RECOVERY_TIP : '';
  if (on) b.textContent = 'Recovery raid';
  $('efcSumHide').classList.toggle('hidden', b.textContent === $('efcSumHide').textContent); // an island operation: both lead back to the island, one button is enough
}
function efcLoyaRecoveryClick(e) {
  if (e.target !== $('efcSumAgain') || !efcHas('raid:recoverable') || !efcCall('raid:recoverable')) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const L = EFC_LOYA_RAID, keep = L.result;
  L.result = null; // the operation goes on: no result yet
  if (!efcCall('raid:recover')) L.result = keep;
  $('efcSumAgain').title = '';
}
efcOn('ui:init', () => { const box = $('efcSumAgain') && $('efcSumAgain').parentNode; if (box) box.addEventListener('click', efcLoyaRecoveryClick, true); });
/* The summary's buttons lead back to the island in a LoYa operation */
function efcLoyaSumLabels() {
  if (typeof $ !== 'function' || !$('efcSumAgain')) return;
  $('efcSumAgain').textContent = 'Back to the island';
  $('efcSumHide').textContent = 'Back to the island';
}
function efcLoyaFinishNow() {
  const L = EFC_LOYA_RAID;
  if (!L.result || L.finished) return;
  L.finished = true;
  const r = L.result;
  L.op = null; L.result = null; L.kit = null;
  delete EFC.cfg.insertSeed;
  EFC.loya.finish(r);
}
/* Leaving the summary (either button or Escape) opens a menu screen: that is the moment to go back */
efcOn('ui:screen', () => { if (EFC_LOYA_RAID.result) efcLoyaFinishNow(); });
efcProvide('loya:raidState', () => ({ op: EFC_LOYA_RAID.op, result: EFC_LOYA_RAID.result, finished: EFC_LOYA_RAID.finished }));

/* Rank of a rebel perk for this raid (slow-mo reads it at raid:begin, 78-efc-slowmo.js): from the operation's rebel */
efcProvide('loya:perkRank', (perk) => {
  const L = EFC_LOYA_RAID, r = (L.rebel && L.rebel.perks) || (L.op && L.op.rebel && L.op.rebel.perks) || {};
  return L.op ? Number(r[perk]) || 0 : 0;
});

/* ---------- The rebel's cheaper perks in the raid (rank 0 to 3; the island sells rank 1). Effects from C30's plan
   (docs/plans/2026-12-06-operator-progression.md: Steady Breath sway, Pack Mule carry) at core's LoYa sizes; C30 left recoil and health
   perks out for player-versus-player balance, which a solo demo does not have, so Steady also cuts recoil and Tough adds health.
   Steady's recoil is a third, as its text says (Vincent, 22 Dec 2026, S80); ranks multiply, so a rank above 1 can never reach zero recoil.
   Pack mule's extra squares are EFC_CARRY.mule (25-efc-grid.js), since the hideout needs them before the raid too. */
const EFC_LOYA_PERKS = { recoil: 1 / 3, steady: 0.15, health: 20, bleed: 15 }; // per rank: share of recoil removed, share of sway removed, health over 100, seconds more before a downed rebel bleeds out
const EFC_LOYA_PERK_BASE = { recoil: null, sway: null, bleed: null, on: { steady: 0, mule: 0, tough: 0 } };
function efcLoyaPerkBase() {
  const B = EFC_LOYA_PERK_BASE;
  if (!B.recoil && typeof RECOIL !== 'undefined') B.recoil = Object.fromEntries(Object.entries(RECOIL.cat).map(([k, v]) => [k, v.mul]));
  if (!B.sway && typeof EFC_VM_SWAY !== 'undefined') B.sway = { gain: EFC_VM_SWAY.look.gain, walk: { ...EFC_VM_SWAY.walk }, amp: EFC_VM_SWAY.idle.amp };
  if (B.bleed === null) B.bleed = EFC.cfg.downedBleed;
  return B;
}
/* At every raid start: this raid's ranks (all 0 outside a LoYa operation), applied to the engine numbers from their saved bases */
function efcLoyaPerksApply() {
  const B = efcLoyaPerkBase(), P = EFC_LOYA_PERKS, rk = (p) => Math.max(0, Math.min(3, efcCall('loya:perkRank', p) || 0));
  B.on = { steady: rk('steady'), mule: rk('mule'), tough: rk('tough') };
  const recoil = (1 - P.recoil) ** B.on.steady, steady = 1 - P.steady * B.on.steady;
  if (B.recoil) for (const k in B.recoil) RECOIL.cat[k].mul = B.recoil[k] * recoil;
  if (B.sway) {
    const S = EFC_VM_SWAY; S.look.gain = B.sway.gain * steady; S.idle.amp = B.sway.amp * steady;
    for (const k of ['x', 'y', 'pitch', 'yaw', 'roll']) S.walk[k] = B.sway.walk[k] * steady;
  }
  EFC.cfg.downedBleed = B.bleed + P.bleed * B.on.tough;
  PL.ent.maxHealth = EFC_HEALTH_MAX + P.health * B.on.tough;
  if (PL.ent.alive) PL.ent.health = PL.ent.maxHealth; // the raid has just spawned him at 100
}
efcOn('raid:begin', efcLoyaPerksApply);
efcProvide('loya:perks', () => ({ ...EFC_LOYA_PERK_BASE.on }));
