/* LoYa: easier and harder numbers for every raid (U41), behind a developer row and OFF as the game ships: Vincent chooses after he has played.
   Measured in docs/loya/RAID-ODDS-2027-01-01.md. Three numbers move together, because one alone changed nothing (RAID-ODDS-2026-12-22.md):
   what a hostile shot does to you, the extra Wardens that come for your allies, and how long your team has before you are finished off.
   The enemy's own skill stays with the player's setting (95). Key `loya-odds`: 'easier', 'harder', or nothing for the shipped numbers. */
const EFC_ODDS = {
  key: 'loya-odds',
  sets: {
    easier: { aiDmg: 0.65, execWindow: 6, foes: [0, 1, 2, 3, 4], esc: [0, 0, 0, 1, 1] },
    harder: { aiDmg: 0.95, execWindow: 3, foes: [0, 3, 4, 6, 8], esc: [0, 1, 1, 2, 2] },
  },
  ship: { aiDmg: EFC.cfg.aiDmg, execWindow: EFC.cfg.execWindow, foes: EFC_ALLY.foes, esc: EFC_ALLY.esc },
};
function efcOddsApply(name) {
  const s = EFC_ODDS.sets[name] || EFC_ODDS.ship;
  EFC.cfg.aiDmg = s.aiDmg; EFC.cfg.execWindow = s.execWindow; EFC_ALLY.foes = s.foes; EFC_ALLY.esc = s.esc;
}
Settings.efcOdds = (() => { try { return localStorage.getItem(EFC_ODDS.key) || 'ship'; } catch (e) { return 'ship'; } })();
if (EFC_ODDS.sets[Settings.efcOdds]) efcOddsApply(Settings.efcOdds);
for (const [, rows] of typeof OPT_TABS !== 'undefined' && !EFC_SLICE ? OPT_TABS : []) {
  const i = rows ? rows.findIndex((r) => r[1] === 'efcLarge') : -1; if (i < 0) continue;
  rows.splice(i + 1, 0, ['select', 'efcOdds', 'How hard raids are (developer)', [['easier', 'Easier'], ['ship', 'As the game ships'], ['harder', 'Harder']], () => {
    try { if (Settings.efcOdds === 'ship') localStorage.removeItem(EFC_ODDS.key); else localStorage.setItem(EFC_ODDS.key, Settings.efcOdds); } catch (e) { /* private mode: as the game ships */ }
    efcOddsApply(Settings.efcOdds);
  }, 'dev']); break;
}
