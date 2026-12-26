/* LoYa: the large battles of the campaign (docs/loya/LARGE-BATTLES.md, SC7): the last battle for Yantov, storming Fort Orion, holding a big town late in
   the war, the armoured column. Which fight is large, how many come and who they are is the island's to say (island/loya/large.js: op.large = { kind, size,
   rebels }, op.men, op.volunteers = everybody who comes, those of the first wave first). Without op.large nothing here runs. The fight is the test battles'
   own (99z, 99za, 99zc); what differs, because this one counts:
   - The volunteers are people. One who falls is gone (98h, how: 'battle'), and whoever comes in his place is the next on the list, with a name of their own.
   - An attack is won when nobody of theirs is left and none is to come, not when their post falls; then you still have to get out. The column is won as every
     column (97c), a defence as every defence (98d).
   - What the computer can carry decides how many stand there at once, never how many come (EFC_LARGE.most).
   - It is one battle: no recovery raid after it. */
const EFC_LARGE = {
  key: 'loya-large', // the island's switch for one browser (island/loya/large.js), set by a developer row in the settings
  order: ['heavy', 'large', 'huge', 'front'], // the sizes, the smallest first
  most: { weak: 'heavy', alone: 'large' }, // the most at once on a slow computer, and without the second processor core (99zx)
  core2: () => efcC2For({ large: true }) && !EFC_C2P.fail, // does the second core carry it (99zz)? Not when it has just failed on this computer
  few: 3, rout: 45, // the last few of them run when nobody has come to help for this many s
  next: [], size: null, op: null, endAt: 0,
  // where the war's battles are easier than the test battles of the same size (Vincent, 26 Dec: "Easier, then on"; docs/loya/LARGE-ODDS-2026-12-24.md): fewer
  // of them at once, more rebels on a slow computer, and what hits you does half
  sizes: { heavy: { more: 10, foes: 12 }, large: { foes: 22 } }, hurt: 0.5,
};
/* How much harder an Occupier's round hits a squad's rebel, by map, where it is not EFC_BATTLE_FIGHT.tough (the test battles have theirs in op.tough). Without a
   shot of yours the squads bring down a third to all of them, by the map (tools/dev/loya/large-time.mjs; one run differs from the next by 15 men and more) */
const EFC_LARGE_TOUGH = { lotissement: 1.3, embruns: 0.9, sable: 0.9, givre: 1.6, outpost: 1.6, convoy: 1.5, forest: 1.5 };
function efcLargeOp() { const op = EFC_LOYA_RAID.op; return op && op.large && !MATCH.online ? op : null; }
function efcLargeWeak() { return RQ.tier === 'low' || EFC_EASE.step > 1 || (navigator.hardwareConcurrency || 8) <= 4; }
function efcLargeSizes() { return Object.fromEntries(Object.entries(EFC_BATTLE_SIZES).map(([k, S]) => [k, { ...S, ...EFC_LARGE.sizes[k] }])); }
/* The size of this battle on this computer, the same from the loading screen to the end */
function efcLargeSize(op) {
  const L = EFC_LARGE; if (L.op === op) return L.size;
  const rank = (z) => L.order.indexOf(z), cap = efcLargeWeak() ? L.most.weak : L.core2() ? 'front' : L.most.alone;
  const want = EFC_BATTLE_SIZES[op.large.size] ? op.large.size : 'large', Z = rank(want) > rank(cap) ? cap : want, S = efcLargeSizes()[Z];
  L.op = op; L.size = { ...S, men: op.men, foes: Math.min(S.foes, op.men) }; return L.size;
}
function efcLargePeople(op) { return Array.isArray(op.volunteers) ? op.volunteers.filter((a) => a && a.id && a.from) : []; }
/* At the start: those who are not in it yet, in the order they come */
function efcLargeNext() { const op = efcLargeOp(); EFC_LARGE.next = op ? efcLargePeople(op).slice(efcLargeSize(op).more) : []; return EFC_LARGE.next; }
/* eslint-disable no-func-assign */
const efcLargeVol0 = efcAllyVolunteers;
efcAllyVolunteers = function () {
  const op = efcLargeOp(); if (!op) return efcLargeVol0();
  return efcAllyPlan().length ? efcLargePeople(op).slice(0, efcLargeSize(op).more) : [];
};
/* The next on the list step into the places of the dead: another person, with their own gun and look */
function efcLargeInto(L) {
  for (const b of L) { const a = EFC_LARGE.next.shift(); if (a) { const diff = b.efcAlly.diff; Object.assign(b.efcAlly, efcAllyIs(a, b.efcAlly.k), { diff, own: false }); } }
}

/* What hits you, before anything else looks at the damage: 'downed' (23a) decides on the number it is given */
efcOn('damage', (dmg, v, a) => (v === PL.ent && a && a !== v && efcLargeOp() ? dmg * EFC_LARGE.hurt : undefined));
EFC.hooks.damage.unshift(EFC.hooks.damage.pop());

/* ---------- Won, and over ---------- */
efcOn('raid:begin', () => { EFC_LARGE.endAt = 0; if (!efcLargeOp() || !EFC_OBJ.on || EFC_OBJ.rule !== 'post') return; Object.assign(EFC_OBJ, { rule: 'battle', foes: [], half: 0 }); efcObjDraw(); });
function efcLargeEnd(foes, left, now) {
  const L = EFC_LARGE; if (EFC_OBJ.rule !== 'battle' || EFC_OBJ.done) return;
  if (left || foes.length > L.few || EFC_ESC.jobs.some((j) => j.k === 'squad')) { L.endAt = 0; return; }
  if (!L.endAt) L.endAt = now;
  if (foes.length && now - L.endAt < L.rout) return;
  efcObjDone(); hudMsg(`${foes.length ? 'The last of them run' : 'The field is yours'}. ${efcObjOut()}`, 'ally', 6);
}
const efcLargeRec0 = efcRecoverable, efcLargeBrief0 = efcLoyaBrief;
efcRecoverable = function () { return !efcLargeOp() && efcLargeRec0(); };
efcLoyaBrief = function (op) { return op && op.large && !op.defend && op.op !== 'column' ? `The battle for ${op.target || 'the place'}. Your squads attack in ${EFC_BATTLE_FIGHT.wait} seconds` : efcLargeBrief0(op); };

/* ---------- A defence: never more of them at once than the size says; the rest of a wave comes as others fall ---------- */
/* The test battles' size Front keeps to it too; the smaller ones bring whole waves */
function efcLargeCaps() { return !!efcLargeOp() || (!!efcBattleOp() && !!efcBattleSize().core2); }
const efcLargeSend0 = efcDefSend, efcLargeLeft0 = efcDefLeft;
efcDefSend = function (w) {
  if (!efcLargeCaps()) { efcLargeSend0(w); return; }
  w.out = true; w.late = w.men.slice(); efcLargeWave(w);
};
function efcLargeWave(w) {
  const room = efcBattleSize().foes - efcBattleFoes().length, n = Math.min(room, w.late.length); if (n <= 0 || (n < 4 && n < w.late.length)) return;
  efcLargeSend0({ ...w, men: w.late.splice(0, n) });
}
efcDefLeft = function () { return efcLargeLeft0() + EFC_DEF.waves.reduce((n, w) => n + (w.late ? w.late.length : 0), 0); };
efcOn('tick', () => {
  if (!EFC_DEF.on || EFC_DEF.phase !== 'fight' || !efcLargeCaps() || MATCH.time < (EFC_LARGE.waveAt || 0)) return;
  EFC_LARGE.waveAt = MATCH.time + 3; const w = EFC_DEF.waves.find((v) => v.late && v.late.length); if (w) efcLargeWave(w);
});
efcOn('defence:over', () => { for (const w of EFC_DEF.waves) if (w.late) w.late = []; });

/* The soldiers it added leave the page before another operation, or they would wait there as HQ's reserves (99z) */
const efcLargeStart0 = EFC.services['loya:start'];
efcProvide('loya:start', (p) => {
  const op = (p && p.op) || EFC.loya.op; EFC_LARGE.op = null; EFC_LARGE.next = []; EFC_LARGE.waveAt = 0;
  if (!EFC_BATTLE.on) { if (op && op.large) { if (!EFC_BATTLE.base) EFC_BATTLE.base = entities.length; } else efcBattleTrim(null); }
  return efcLargeStart0(p);
});
/* eslint-enable no-func-assign */

/* ---------- The switch, with the other developer rows (93n) ---------- */
Settings.efcLarge = (() => { try { return localStorage.getItem(EFC_LARGE.key) || 'auto'; } catch (e) { return 'auto'; } })();
for (const [, rows] of typeof OPT_TABS !== 'undefined' && !EFC_SLICE ? OPT_TABS : []) {
  const i = rows ? rows.findIndex((r) => r[1] === 'efcWomen') : -1; if (i < 0) continue;
  rows.splice(i + 1, 0, ['select', 'efcLarge', 'Large battles in the campaign (developer)', [['auto', 'As the game ships'], ['on', 'On'], ['off', 'Off']], () => {
    try { if (Settings.efcLarge === 'auto') localStorage.removeItem(EFC_LARGE.key); else localStorage.setItem(EFC_LARGE.key, Settings.efcLarge); } catch (e) { /* private mode: as the game ships */ }
  }, 'dev']); break;
}
