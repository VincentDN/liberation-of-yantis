/* LoYa W100 and W101: the vest, the helmet and the parts you give a fighter on the island (island/loya/gear.js) work in a raid. The gun itself
   and the parts on its model are 98 (efcAllyGun, weaponDef): the engine's own suppressor, red dot, 4x scope and bipod, so a suppressed ally's
   shot has no flash and is heard within 9 m, as yours is. On top come Partisan's numbers (PART_EFFECTS, shared/campaign/builds.js there):
   a scope or a red dot steadies the aim, a bipod too, and its gun pins harder. A gun whose model has no place for the suppressor gets
   Partisan's share of the distance its shots are heard at. Vests are the player's own armour (20), body hits only; a helmet does for the head
   what the padded vest does for the body. test-loya-ally-gear.mjs */
const EFC_AG = {
  parts: { scope: { spread: 0.75 }, reddot: { spread: 0.88 }, suppressor: { noise: 0.45 }, bipod: { spread: 0.9, supp: 1.15 } },
  wear: { vest: 'armor_t1', plates: 'armor_t2' }, helmet: 'armor_t1',
};
/* The engine hands a bot that appears the bare gun of its name: an ally keeps the one with the parts on it */
const efcAgSpawn0 = spawnEntity;
spawnEntity = function (e) { efcAgSpawn0(e); if (e.efcAlly && e.efcAlly.id && e.weapon.base) e.arms = makeArms([e.weapon], 60); };
/* The share of a hit that comes through */
function efcAgCut(A, head) {
  const W = A.wear || [], id = head ? W.includes('helmet') && EFC_AG.helmet : EFC_AG.wear[W.find((w) => EFC_AG.wear[w])];
  return id ? 1 - efcItemDef(id).armor.cut : 1;
}
efcOn('damage', (dmg, v, a, w, head) => { const k = v && v.efcAlly && v.efcAlly.id ? efcAgCut(v.efcAlly, head) : 1; return k === 1 ? undefined : dmg * k; });

/* The parts of an ally, once into the multipliers his class gives him (98p-ally-passives, 98e) */
function efcAgInto(A, m, key) { for (const p of A.parts || []) { const v = EFC_AG.parts[p] && EFC_AG.parts[p][key]; if (v) m[key] *= v; } }
const efcAgMods0 = efcApOf;
efcApOf = function (e) {
  const m = efcAgMods0(e), A = e && e.efcAlly;
  if (A && A.id && !A.ap.gear) { A.ap.gear = true; efcAgInto(A, m, 'spread'); }
  return m;
};
const efcAgKit0 = efcAcOf;
efcAcOf = function (b) { const K = efcAgKit0(b); if (!K.gear) { K.gear = true; efcAgInto(b.efcAlly, K, 'supp'); } return K; };
const efcAgFoe0 = soundFoe;
soundFoe = function (s, b) {
  if (!efcAgFoe0(s, b)) return false;
  const A = s.who && s.who.efcAlly; if (!A || s.quiet || !(A.parts || []).includes('suppressor')) return true;
  return s.pos.distanceTo(b.pos) < (s.loud ? 60 : 34) * EFC_AG.parts.suppressor.noise;
};
