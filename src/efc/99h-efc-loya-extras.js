/* LoYa: what else is worth doing in a raid (GREATEST.md W86). Partisan's optional objectives (island/convoy/objectives.js `optional`, its levels'
   'mast', 'mrap' and 'alive'): they never decide the fight, they are named beside the main goal, and each one done pays experience only.
   - radio: silence the radio set (96d), by whatever hand;
   - armour: knock out the vehicle on the street (97l); the player's own hit still pays what it always did;
   - home: everybody who went in comes out. Down and picked up again counts as home; dead or left behind (98h) does not.
   A raid lists only what it has. None in a Quick raid, a defence, a walk unarmed or the first raid, which teaches (97e). On the convoy maps the
   vehicles are the goal itself, so only 'home' is left there.
   The result gains extras: [{ id, kind?, done, xp }], for the island's raid report (island/loya/raid-report.js); r.xp includes them. */
const EFC_XTR = { on: false, xp: 40 }; // Partisan pays about two kills for an objective; a kill is 20 here (EFC_LOYA_XP)
const EFC_XTR_VEHICLE = { apc: 'APC', halftrack: 'half-track' };

function efcXtrMates() { return EFC_ALLY.on.filter((b) => b.efcAlly && b.efcAlly.id); }
/* As the raid stands: [{ id, done, kind? }]. `S`: the raid's end, for who came home */
function efcXtrList(S) {
  if (!EFC_XTR.on) return [];
  const L = [], radio = efcCall('radio:set'), V = efcCall('armour:state');
  if (radio && !radio.was) L.push({ id: 'radio', done: !!radio.down });
  if (V) L.push({ id: 'armour', kind: V.kind, done: !V.alive });
  // carried home from a lost raid is not brought home: then it is neither done nor missed
  if (efcXtrMates().length && (!S || S.result === 'extracted' || S.result === 'out')) L.push({ id: 'home', done: !!S && !efcLossOwn(S).length });
  return L;
}
function efcXtrLines() {
  const V = efcCall('armour:state'), out = [];
  for (const x of efcXtrList()) {
    if (x.id === 'radio') out.push(['Silence their radio (optional)', x.done]);
    else if (x.id === 'armour' && !V.told && !x.done) out.push([`Knock out the ${EFC_XTR_VEHICLE[x.kind] || 'vehicle'} (optional)`, false]); // once met, 97l has a line for it
    else if (x.id === 'home' && !efcXtrMates().some((b) => efcLossOf(b).gone && !efcLossVol(b))) out.push(['Bring everyone home (optional)', false]);
  }
  return out;
}
const efcXtrLines0 = efcObjLines;
// eslint-disable-next-line no-func-assign
efcObjLines = function () { const L = efcXtrLines0(); return efcConvoyMap() ? L : L.concat(efcXtrLines()); };
const efcXtrAmb0 = efcAmbList;
// eslint-disable-next-line no-func-assign
efcAmbList = function () { const L = efcXtrAmb0(); return L.length ? L.concat(efcXtrLines()) : L; };
function efcXtrDraw() { if (!EFC_XTR.on) return; if (efcConvoyMap()) efcAmbObjectives(); else efcObjDraw(); }

efcOn('raid:begin', () => {
  const op = efcObjOp(); EFC_XTR.on = !!op && !op.scout && !(EFC_FR.on && EFC_FR.first); efcXtrDraw();
});
efcOn('radio:cut', efcXtrDraw);
efcOn('died', (v) => { if (v && v.efcAlly) efcXtrDraw(); });
efcOn('match:left', () => { EFC_XTR.on = false; });

const efcXtrResult0 = efcLoyaResultOf;
// eslint-disable-next-line no-func-assign
efcLoyaResultOf = function (S) {
  const r = efcXtrResult0(S), L = efcXtrList(S); if (!L.length) return r;
  r.extras = L.map((x) => ({ ...x, xp: x.done ? EFC_XTR.xp : 0 }));
  r.xp += efcXtrXp(r); return r;
};
/* The part of a result's experience that the extras paid (the level-up screen gives it a row, 91b) */
function efcXtrXp(r) { return ((r && r.extras) || []).reduce((n, x) => n + x.xp, 0); }
efcOn('raid:over', () => {
  const r = EFC_LOYA_RAID.result, box = typeof $ === 'function' && $('efcSumStats'); if (!r || !r.extras || !box) return;
  box.insertAdjacentHTML('beforeend', `<div class="st"><span>Extras</span><b>${r.extras.filter((x) => x.done).length} of ${r.extras.length}</b></div>`);
});
efcProvide('raid:extras', () => efcXtrList());
