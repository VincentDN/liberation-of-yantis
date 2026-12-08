/* Liberation of Yantis raid lane: starts Claudov's solo raid from the island's operation (docs/loya/BRIDGE.md) and writes the result
   back. The operator screen's Ready up calls the service 'loya:start'({ op, rebel, look, skin }) (92-efc-loya-operator.js); the raid runs
   with Claudov's own rules on op.map ('claudov', 'sable' = Khamsin, 'simoun') with op.seed fixing the insert plan; each operation type
   picks the hidden insert nearest its target guard post and names the target on the HUD. When the raid summary is left (any button,
   Escape), EFC.loya.finish({ opId, outcome, kills, xp, carriedValue, items }) writes 'loya-result' and goes back to the island. */
const EFC_LOYA_RAID = { op: null, rebel: null, result: null, finished: false, test: false };

/* Operation types per map ('column': an ambush on a truck column, island lane 8 Dec): the target guard post (index into the map's guards) and the brief shown at insertion. Maps without
   hand-made raid data (Khamsin) derive their posts (efcMapFallback, post 0 is the elite one). Unknown types: a seeded insert. */
const EFC_LOYA_OPS = {
  claudov: {
    ambush: { post: 2, brief: 'Ambush the patrol on the yard road by the loading dock' },
    checkpoint: { post: 4, brief: 'Hit the Occupier checkpoint at the east gate' },
    depot: { post: 0, brief: 'Raid the depot in Warehouse A' },
    column: { post: 2, brief: 'Ambush the Occupier truck column on the yard road' },
  },
  sable: {
    ambush: { post: 1, brief: 'Ambush the Occupier patrol in the alleys' },
    checkpoint: { post: 2, brief: 'Hit the checkpoint in the old town' },
    depot: { post: 0, brief: 'Raid the Occupier depot in the souk' },
    column: { post: 1, brief: 'Ambush the Occupier truck column in the alleys' },
  },
  simoun: {
    ambush: { post: 3, brief: 'Ambush the Occupier patrol at the airliner wreck' },
    checkpoint: { post: 1, brief: 'Hit the north camp checkpoint' },
    depot: { post: 0, brief: 'Raid the supply depot on the oasis island' },
    column: { post: 1, brief: 'Ambush the Occupier truck column by the north convoy' },
  },
};
const EFC_LOYA_RESULT = { extracted: 'extracted', out: 'extracted', dead: 'killed', mia: 'timeout' };
/* XP for the rebel: kills, getting out, and what was carried out (the island turns it into levels and perks) */
const EFC_LOYA_XP = { kill: 20, extracted: 50, perValue: 1 / 200, valueCap: 50 };

/* The operation's map when it can host a raid, else Claudov */
function efcLoyaRaidMap(op) {
  const id = op && typeof op.map === 'string' ? op.map : '';
  return id && efcCall('map:raidable', id) ? id : 'claudov';
}

/* The insert index for an operation: the hidden insert nearest the operation's target post (null: let the seed choose) */
function efcLoyaInsertFor(map, type, data) {
  const spec = EFC_LOYA_OPS[map] && EFC_LOYA_OPS[map][type];
  if (!spec || !data || !data.inserts || !data.inserts.length || !data.guards || !data.guards[spec.post]) return null;
  const g = data.guards[spec.post];
  let best = 0, bd = Infinity;
  data.inserts.forEach((p, i) => { const d = Math.hypot(p.x - g.x, p.z - g.z); if (d < bd) { bd = d; best = i; } });
  return best;
}
function efcLoyaBrief(op) {
  const m = op && EFC_LOYA_OPS[efcLoyaRaidMap(op)], spec = m && m[op.op];
  return spec ? spec.brief : 'Get in, take what the Occupier holds, get out';
}

/* ---------- Start ---------- */
function efcLoyaStart(payload) {
  const L = EFC_LOYA_RAID, op = (payload && payload.op) || EFC.loya.op;
  if (!op) { efcUiRaidLaunch(); return false; }
  L.op = op; L.rebel = (payload && payload.rebel) || op.rebel || null; L.result = null; L.finished = false;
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
efcOn('raid:begin', () => {
  const L = EFC_LOYA_RAID;
  if (!L.op || L.result) return;
  const who = L.rebel && L.rebel.name ? L.rebel.name + ': ' : '';
  if (typeof hudMsg === 'function') hudMsg(who + efcLoyaBrief(L.op), 'ally', 5);
});

/* ---------- Result ---------- */
function efcLoyaResultOf(S) {
  const outcome = EFC_LOYA_RESULT[S && S.result] || 'killed', kills = (S && S.kills) | 0, value = Math.max(0, Math.round((S && S.value) || 0));
  const X = EFC_LOYA_XP, items = [];
  for (const it of (outcome === 'extracted' && S.items) || []) if (it && it.id) items.push(it.id); // one id per stack (ammo counts stay in the stash)
  const xp = kills * X.kill + (outcome === 'extracted' ? X.extracted + Math.min(X.valueCap, Math.round(value * X.perValue)) : 0);
  return { opId: EFC_LOYA_RAID.op ? EFC_LOYA_RAID.op.id : null, outcome, kills, xp, carriedValue: outcome === 'extracted' ? value : 0, items };
}
efcOn('raid:over', (S) => {
  const L = EFC_LOYA_RAID;
  if (L.op && !L.finished) { L.result = efcLoyaResultOf(S); efcLoyaSumLabels(); }
  efcLoyaRecoveryLabel();
});
/* Body recovery (40d-efc-recovery.js): after a first solo death the primary summary button sends the player back in */
function efcLoyaRecoveryLabel() {
  if (typeof $ !== 'function' || !$('efcSumAgain')) return;
  const b = $('efcSumAgain'), on = efcHas('raid:recoverable') && efcCall('raid:recoverable');
  b.title = on ? EFC_RECOVERY_TIP : '';
  if (on) b.textContent = 'Recovery raid';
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
  L.op = null; L.result = null;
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
