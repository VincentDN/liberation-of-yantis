/* LoYa: easier and harder numbers for every raid (U41), behind a developer row and OFF as the game ships: Vincent chooses after he has played.
   Measured in docs/loya/RAID-ODDS-2027-01-01.md. Three numbers move together, because one alone changed nothing (RAID-ODDS-2026-12-22.md):
   what a hostile shot does to you, the extra Wardens that come for your allies, and how long your team has before you are finished off.
   The first raids of a campaign have easier numbers for everybody (op.early, island/loya/bridge.js: the raids won so far, until three are;
   Vincent, 1 Jan 2027), unless the developer row says otherwise.
   The enemy's own skill stays with the player's setting (95). Key `loya-odds`: 'easier', 'harder', or nothing for the shipped numbers. */
const EFC_ODDS = {
  key: 'loya-odds',
  sets: {
    easier: { aiDmg: 0.65, execWindow: 6, foes: [0, 1, 2, 3, 4], esc: [0, 0, 0, 1, 1] },
    harder: { aiDmg: 0.95, execWindow: 3, foes: [0, 3, 4, 6, 8], esc: [0, 1, 1, 2, 2] },
  },
  early: [ // by raids won
    { aiDmg: 0.5, execWindow: 8, foes: [0, 0, 1, 2, 2], esc: [0, 0, 0, 0, 0] },
    { aiDmg: 0.65, execWindow: 6, foes: [0, 1, 2, 3, 4], esc: [0, 0, 0, 0, 0] },
    { aiDmg: 0.65, execWindow: 6, foes: [0, 1, 2, 3, 4], esc: [0, 0, 0, 0, 0] },
  ],
  eased: false,
  ship: { aiDmg: EFC.cfg.aiDmg, execWindow: EFC.cfg.execWindow, foes: EFC_ALLY.foes, esc: EFC_ALLY.esc },
};
function efcOddsApply(name) { // a set's name, or the numbers themselves
  const s = (name && name.aiDmg ? name : EFC_ODDS.sets[name]) || EFC_ODDS.ship;
  EFC.cfg.aiDmg = s.aiDmg; EFC.cfg.execWindow = s.execWindow; EFC_ALLY.foes = s.foes; EFC_ALLY.esc = s.esc;
}
Settings.efcOdds = (() => { try { return localStorage.getItem(EFC_ODDS.key) || 'ship'; } catch (e) { return 'ship'; } })();
if (EFC_ODDS.sets[Settings.efcOdds]) efcOddsApply(Settings.efcOdds);
/* What this operation is fought with: the easy start's numbers, or the setting's name */
function efcOddsOf(op) { return (Settings.efcOdds === 'ship' && op && !op.quick && Number.isInteger(op.early) && EFC_ODDS.early[op.early]) || Settings.efcOdds; }
const efcOddsStart0 = EFC.services['loya:start'];
efcProvide('loya:start', (p) => { // before the raid's soldiers are made
  const s = efcOddsOf((p && p.op) || EFC.loya.op), eased = typeof s === 'object';
  if (eased || EFC_ODDS.eased) efcOddsApply(s); // (otherwise the numbers stay as they are: tests and the odds tool set their own)
  EFC_ODDS.eased = eased;
  return efcOddsStart0(p);
});
for (const [, rows] of typeof OPT_TABS !== 'undefined' && !EFC_SLICE ? OPT_TABS : []) {
  const i = rows ? rows.findIndex((r) => r[1] === 'efcLarge') : -1; if (i < 0) continue;
  rows.splice(i + 1, 0, ['select', 'efcOdds', 'How hard raids are (developer)', [['easier', 'Easier'], ['ship', 'As the game ships'], ['harder', 'Harder']], () => {
    try { if (Settings.efcOdds === 'ship') localStorage.removeItem(EFC_ODDS.key); else localStorage.setItem(EFC_ODDS.key, Settings.efcOdds); } catch (e) { /* private mode: as the game ships */ }
    efcOddsApply(Settings.efcOdds);
  }, 'dev']); break;
}
