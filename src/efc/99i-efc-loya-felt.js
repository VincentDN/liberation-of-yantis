/* LoYa: what a raid leaves behind on the island (GREATEST.md W107; the island's half, with every number, is island/loya/felt.js).
   - The result says whether the alarm was raised: `alarm: true` once headquarters has heard of the raid (the wanted level of 96 has left zero, by
     a post gone silent, an operator's call or a long fight in one place), `false` when it never did. Left out where there is nothing to keep
     quiet: a defence, a walk unarmed, a convoy, a Quick raid. Radio and armour are in `extras` (99h).
   - `op.radioSilent`: this place's radio was silenced in a raid less than a day ago. The set (96d) stands there dead, nobody answers any call, and
     silencing it is no goal of this raid.
   - `op.armourBurnt`: the vehicle that stood here was burnt last time: none on the street now (97l asks).
   The operation card says both before you deploy. */
const EFC_FELT = { on: false, alarm: false };

efcOn('raid:begin', () => { const op = efcObjOp(); EFC_FELT.on = !!op && !op.scout && !efcConvoyMap(); EFC_FELT.alarm = false; });
efcOn('match:left', () => { EFC_FELT.on = false; });
const efcFeltHeat0 = efcEscHeat;
// eslint-disable-next-line no-global-assign
efcEscHeat = function (n, why, post) { efcFeltHeat0(n, why, post); if (EFC_ESC.tier > 0) EFC_FELT.alarm = true; };

const efcFeltResult0 = efcLoyaResultOf;
// eslint-disable-next-line no-func-assign
efcLoyaResultOf = function (S) { const r = efcFeltResult0(S); if (EFC_FELT.on) r.alarm = EFC_FELT.alarm; return r; };

const efcFeltCard0 = efcLoyaOpCardHtml;
// eslint-disable-next-line no-func-assign
efcLoyaOpCardHtml = function () {
  const h = efcFeltCard0(), op = EFC_LOYA_OP.op, add = [];
  if (op && op.armourBurnt && efcArmFor({ ...op, armourBurnt: null })) add.push(['Armour', `None. They have not replaced the ${op.armourBurnt} you burnt.`]);
  if (op && op.radioSilent && EFC_CUT_AT[op.map] && !op.defend) add.push(['Their radio', 'Still silent since your last raid. Headquarters sends nobody.']);
  return add.length ? h.replace(/<dt>Map<\/dt><dd>[^<]*<\/dd>/, (q) => q + add.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')) : h;
};
