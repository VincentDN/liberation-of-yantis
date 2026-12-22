// LoYa (GREATEST.md W110): are the Occupier's minefields (src/efc/97n-efc-loya-minefields.js) waiting where this raid goes? The same rule as
// efcMfFor there, from the operation the game is about to get (bridge.js opFor); tools/dev/efc/test-loya-mines-ahead.mjs compares the two. Pure.

/** Districts of Yantov whose streets leave no room for a field that can be walked round (EFC_MF.dry). */
const DRY = ['embruns', 'meltem', 'givre', 'lotissement', 'sable'];

/** From an active search on (tier 1). Never against a convoy or the patrol, in a defence, or from a prepared ambush. */
export function minesAhead(op) {
  if (!op || !(op.response > 0) || op.defend || op.camp || op.hill || op.prepared || op.patrol || op.op === 'column') return false;
  return !(op.op !== 'outpost' && DRY.includes(op.map));
}
export const MINES_LINE = 'Mines are reported there. Look for tape and red signs, and go round.';
