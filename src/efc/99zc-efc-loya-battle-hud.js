/* LoYa: what the HUD says in a large battle (99z). Made for ten people, it would drown in thirty: the squads' names, calls and "is down" marks
   are left to the four who are with you, whoever you look at and whoever you gave an order; the goals are one count of the Occupiers and what is worth knocking out. */
const efcBattleLines0 = efcObjLines, efcBattleAmb0 = efcAmbList, efcBattleOut0 = efcObjOut, efcBattleNames0 = efcAllyNameTick, efcBattleSay0 = efcBanterSay, efcBattleLoss0 = efcLossOn, efcBattleMet0 = efcMet;
const EFC_BATTLE_HUD = { near: 9, skip: /^(Bring everyone home|Get out alive|Take the weapons and get out)/ };
function efcBattleCount() {
  const F = EFC_BATTLE_FIGHT, [n, r] = F.line.split('|'), op = efcBattleOp(); if (!op) return [];
  return !F.go && !efcConvoyMap() ? [['Your squads attack soon. Fire, and it begins', false]] : F.line ? [[+n || +r ? `Occupiers: ${n} on the field, ${r} to come` : 'The field is yours', !(+n || +r)]] : [];
}
/* eslint-disable no-func-assign */
efcObjLines = function () {
  const L = efcBattleLines0(); if (!efcBattleOp() || EFC_DEF.on || !EFC_OBJ.on || efcConvoyMap()) return L;
  return efcBattleCount().concat(L.slice(1).filter(([t]) => !EFC_BATTLE_HUD.skip.test(t)));
};
efcAmbList = function () { const L = efcBattleAmb0(); return efcBattleOp() && efcConvoyMap() && L.length ? efcBattleCount().concat(L.filter(([t]) => !EFC_BATTLE_HUD.skip.test(t))) : L; };
efcObjOut = function () { return efcBattleOp() ? 'Their reserves are on the way' : efcBattleOut0(); };
function efcBattleOther(b) { return !!(b && b.efcAlly && b.efcAlly.from && !b.efcAlly.own); }
efcAllyNameTick = function () { efcBattleNames0(); if (efcBattleOp()) for (const b of EFC_ALLY.on) if (efcBattleOther(b) && b.name === b.efcAlly.name) b.name = ''; };
efcBanterSay = function (e, ...a) { return efcBattleOp() && efcBattleOther(e) && e.pos.distanceTo(PL.ent.pos) > EFC_BATTLE_HUD.near ? undefined : efcBattleSay0(e, ...a); };
efcLossOn = function () { return !efcBattleOp() && efcBattleLoss0(); }; // nobody is lost for good here
efcMet = function (...a) { return EFC_BATTLE.on ? undefined : efcBattleMet0(...a); }; // no first-time tips
/* eslint-enable no-func-assign */
