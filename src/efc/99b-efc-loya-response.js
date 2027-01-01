/* LoYa: the occupier's response sets how hard a raid starts (GREATEST.md W18). The island's Occupation response (Partisan, island/shared/
   campaign/response.js: tier 0 routine patrols, 1 active search, 2 containment, 3 suppression; it grows with the band and the places it
   holds) comes in as op.response:
   - Partisan's own measures: how fast they react and how wide they shoot (his figures, taken against tier 1, which is the game as tuned;
     the player's AI preset stays the base), and specialists among the riflemen (convoy/levels/response.js: of every eight men the first is
     a grenadier, from tier 2 a machine gunner, the fifth a grenadier, from tier 3 a marksman; what the first two do and
     how you know them: 96f);
   - the raid's own heavies: no elite post, Shield Warden or rooftop Marksman on routine patrols; the operation's post is elite from
     containment on, and at suppression the post next to it too (while that leaves half the men regulars), with one more shield;
   - HQ (96): on routine patrols the first post that goes silent is put down to a bad radio; from containment on it already watches the
     sector, so the first loss brings the heavier answer. On routine patrols it also never goes past mortars, sends two squads at most and
     waits a minute between its first squad and anything heavier. In the campaign's first raid it sends nobody, and until three are won (op.early,
     island/loya/bridge.js) one squad is all it sends (Vincent, 1 Jan 2027). In an
     active search it takes a minute from each level to the next. A post goes silent once a raid: the end of the squad sent there is no news (W42).
   No op.response (Quick raids, older saves): nothing changes. Service 'raid:response': the tier, or null. */
const EFC_RESP = {
  react: [1.6, 1.4, 1.2, 1], spread: [1.9, 1.65, 1.4, 1.2], // RESPONSE_TIERS
  heat: [-1, 0, 1, 2], shields: [-9, 0, 0, 1], rows: new WeakMap(), mk: null,
  // HQ's highest wanted level, squads in a whole raid, s between one level and the next, counted from its first call: routine patrols (W38) and,
  // with no other limit, an active search (W42; late: what the wait held back comes when it is over, if there is still reason for it). A post at the Oros
  // roadblock is one or two men, so the heat alone went from the first squad to mortars in 3 s and to drones in 20
  calm: { level: 2, squads: 2, pace: 60 }, none: { level: 0, squads: 0, pace: 60 }, first: { level: 1, squads: 1, pace: 60 }, search: { level: 4, squads: 9, pace: 60, late: true }, calledAt: Infinity, silent: new Set(),
  say: ['Actual: routine patrol today. Nothing to report.', 'Actual: keep looking. They were seen in this sector.', 'Actual: containment order stands. Special forces are with you.', 'Actual: suppression order. Anything that moves is a rebel.'],
};
function efcRespTier() {
  const L = EFC_LOYA_RAID, t = L.op && !L.op.quick && !MATCH.online ? L.op.response : null;
  return Number.isInteger(t) && !efcCall('intro:active') ? clamp(t, 0, 3) : null;
}
efcProvide('raid:response', () => (efcRaidMode() ? efcRespTier() : null));
/* Routine: the first tier, and a small convoy (no armour) at the second as well (W128): no elites, Shield Warden or Marksman, and an easier gunner in the turret (97).
   The fuel convoy comes days before the armoured column and was as hard to beat */
function efcRespRoutine() { const t = efcRespTier(), op = EFC_LOYA_RAID.op; return t === 0 || (t === 1 && !!op && op.op === 'column' && !!op.column && op.column.armour === false); }
efcProvide('raid:routine', () => efcRaidMode() && efcRespRoutine());

/* ---------- Reactions and aim ---------- */
const efcRespDiff0 = efcAiDiff;
efcAiDiff = function (b) {
  const D = efcRespDiff0(b), t = b && !b.efcAlly && efcRaidMode() ? efcRespTier() : null; if (t === null || t === 1) return D;
  let R = EFC_RESP.rows.get(D); if (!R) EFC_RESP.rows.set(D, (R = []));
  const k = EFC_RESP.react[t] / EFC_RESP.react[1];
  return R[t] || (R[t] = Object.assign({}, D, { react: D.react.map((v) => v * k), err: D.err * (EFC_RESP.spread[t] / EFC_RESP.spread[1]) }));
};

/* ---------- Specialists ---------- */
function efcRespRole(i, t) { const s = i % 8; return !t || (s && s !== 4) ? null : s ? (t >= 3 ? 'sks' : 'grenadier') : t >= 2 ? 'rpk' : 'grenadier'; }
const efcRespArm0 = botArmForMap;
botArmForMap = function () { // with the map's draw, so the loading screen builds the guns
  efcRespArm0(); const t = efcRespTier();
  efcWardenBots().forEach((b, i) => {
    const role = t === null ? null : efcRespRole(i, t), def = role && role !== 'grenadier' ? WEAPONS[role === 'rpk' && !EFC_HVY.off && efcRunRaid() ? EFC_HVY.gun : role] : null; b.efcGrenadier = role === 'grenadier';
    if (def && b.weapon !== def) { b.weapon = def; b.mag = def.mag; setSoldierGun(b.model, def.key); }
  });
};
efcOn('scav:spawned', (b) => { if (b.efcGrenadier && b.squad === 'w' && efcRespTier()) { b.nades = Math.max(b.nades, 4); b.nadeType = 'frag'; b.nadeOn = true; } });

/* ---------- Elite posts, shields, the Marksman ---------- */
const efcRespStart0 = efcRaidModeStart;
efcRaidModeStart = function () {
  const R = EFC_RESP; if (R.mk === null) R.mk = EFC.cfg.mkMinWardens;
  EFC.cfg.mkMinWardens = efcRespRoutine() ? Infinity : R.mk;
  efcRespStart0(); EFC.cfg.mkMinWardens = R.mk;
};
const efcRespShields0 = efcShwCount;
efcShwCount = function (n) { const t = efcRespTier(), c = efcRespShields0(n); return t === null || !c ? c : clamp(c + EFC_RESP.shields[efcRespRoutine() ? 0 : t], 0, EFC_SHW.max); };
efcOn('scav:assign', () => {
  const t = efcRespTier(), P = EFC.wd.posts, op = EFC_LOYA_RAID.op; if (t === null || (t === 1 && !efcRespRoutine()) || op.defend || !P.length || !efcRaidMode()) return;
  const set = (p, on) => { p.elite = on; for (const b of p.members) b.efcElite = on; };
  if (efcRespRoutine()) { P.forEach((p) => set(p, false)); return; }
  const i = efcCall('raid:target'), T = P[Number.isInteger(i) ? i : 0]; if (!T) return;
  set(T, true);
  if (t === 3) { const men = P.reduce((k, p) => k + p.members.length, 0), had = P.reduce((k, p) => k + (p.elite ? p.members.length : 0), 0), N = P.filter((p) => p !== T && !p.elite && p.members.length).sort((a, b) => hyp(a.x - T.x, a.z - T.z) - hyp(b.x - T.x, b.z - T.z))[0]; if (N && (had + N.members.length) * 2 <= men) set(N, true); } // never more than half of them
});

/* ---------- HQ ---------- */
efcOn('raid:begin', () => {
  const t = efcRespTier(); if (t === null || EFC_LOYA_RAID.op.defend) return;
  EFC_ESC.heat = EFC_RESP.heat[t]; // no answer yet: 96 only looks at it when something happens
  EFC_RESP.sayAt = MATCH.time + 14;
  EFC_RESP.calledAt = Infinity; EFC_RESP.silent.clear();
});
function efcRespPace() { const t = efcRespTier(), R = EFC_RESP, e = t === null ? null : EFC_LOYA_RAID.op.early; return Number.isInteger(e) ? (e ? R.first : R.none) : t === 0 ? R.calm : t === 1 ? R.search : null; }
function efcRespLevel(C) { return Math.min(C.level, 1 + Math.floor(Math.max(0, MATCH.time - EFC_RESP.calledAt) / C.pace)); }
const efcRespEsc0 = efcEscD;
efcEscD = function () {
  const D = efcRespEsc0(), C = efcRespPace(); if (!C) return D;
  return Object.assign({}, D, { tiers: D.tiers.slice(0, efcRespLevel(C)), maxSquads: Math.min(D.maxSquads, C.squads) });
};
const efcRespHeat0 = efcEscHeat;
efcEscHeat = function (n, why, post) {
  if (why === 'wipe' && post && efcRespTier() !== null) { if (EFC_RESP.silent.has(post.i)) return; EFC_RESP.silent.add(post.i); } // the squad sent to a silent post is no second post (W42)
  efcRespHeat0(n, why, post);
  if (EFC_ESC.tier && EFC_RESP.calledAt === Infinity) EFC_RESP.calledAt = MATCH.time;
};
efcOn('tick', () => {
  const C = EFC_ESC.tier && efcEscOn() ? efcRespPace() : null;
  if (C && C.late && EFC_ESC.tier < efcRespLevel(C) && EFC_ESC.heat >= efcEscD().tiers[EFC_ESC.tier]) efcEscHeat(0, 'wait', null);
  if (!EFC_RESP.sayAt || !efcRaidLive() || MATCH.time < EFC_RESP.sayAt) return;
  EFC_RESP.sayAt = 0; const t = efcRespTier(), set = efcCall('radio:set');
  if (t !== null && (!set || !set.down)) efcEmit('radio:intercept', { text: EFC_RESP.say[t], secs: 0 });
});
efcOn('match:left', () => { EFC_RESP.sayAt = 0; });
