/* LoYa W65: a promotion makes an ally better in the small things too (22 Dec 2026). Partisan's class passives (PASSIVES in
   island/convoy/abilities.js, classes in island/band/troops.js), those that 98e and 98g do not use yet; a fighter keeps those of the classes
   he came through, all multiplied together as in Partisan (modsFor). test-loya-ally-passives.mjs checks names, numbers and classes.
     speed   how fast he moves             reload   time a reload takes            damage   what his hits do
     hp      health: as damage taken / hp  taken    damage he takes                spread   his aim error
     noise   how soon a hostile notices him, by eye, by his steps and by his shots
     recover how fast suppression wears off        range   how fast he makes a hostile out (Partisan has the number, its battle does not use it)
   Allies only: the rebel you play has the perks you bought. 'Repair' is in 98e. Left out: 'Scavenger' and 'Light touch' (allies do not loot; their cards say so). */
const EFC_AP = {
  mods: {
    'Local knowledge': { speed: 1.05 }, Hardy: { hp: 1.1 }, 'Rifle drill': { reload: 0.85 }, Ambusher: { damage: 1.1 }, 'Pack mule': { reload: 0.95 }, Armoured: { taken: 0.85, speed: 0.9 },
    'Fire and move': { spread: 0.95 }, 'Light foot': { speed: 1.15, noise: 0.8 }, 'Keen eyes': { range: 1.05 }, 'Belt-fed': { reload: 0.6 }, 'Close quarters': { damage: 1.1 },
    'Steady launch': { reload: 0.85 }, 'Ambush position': { noise: 0.7 }, Marksmanship: { spread: 0.85 }, Unshakable: { recover: 2 }, 'Double tap': { damage: 1.1 }, Leadership: { reload: 0.9 },
    'Night fighter': { spread: 0.95 }, Triage: { taken: 0.95 }, Unseen: { noise: 0.7 }, 'Night eyes': { range: 1.05 }, Vanish: { noise: 0.5 }, 'Long shot': { range: 1.3 },
    'Priority targets': { damage: 1.15 }, 'One shot': { damage: 1.3 }, 'Hidden shooter': { noise: 0.3 }, Glint: { spread: 0.9 },
  },
  own: {
    volunteer: ['Local knowledge', 'Hardy'], fighter: ['Rifle drill'], insurgent: ['Ambusher'], heavy: ['Pack mule', 'Armoured'], guerrilla: ['Fire and move'], skirmisher: ['Light foot', 'Keen eyes'],
    heavygunner: ['Belt-fed'], breacher: ['Close quarters'], antiarmour: ['Steady launch'], atgmteam: ['Ambush position'], rifleman: ['Marksmanship'], veteran: ['Unshakable', 'Double tap'],
    squadleader: ['Leadership'], shocktrooper: ['Night fighter'], surgeon: ['Triage'], scout: ['Unseen'], recon: ['Night eyes'], ghost: ['Vanish'], marksman: ['Long shot'],
    sharpshooter: ['Priority targets'], sniper: ['One shot', 'Hidden shooter'], countersniper: ['Glint'],
  },
  none: { speed: 1, reload: 1, damage: 1, hp: 1, taken: 1, spread: 1, noise: 1, recover: 1, range: 1 },
};
/* A class's multipliers; an unknown class has none */
function efcApMods(cls) {
  const m = Object.assign({}, EFC_AP.none);
  for (let c = cls; c && Object.hasOwn(EFC_AC.tree, c); c = EFC_AC.tree[c][0]) for (const n of EFC_AP.own[c] || []) for (const [k, v] of Object.entries(EFC_AP.mods[n])) m[k] *= v;
  return m;
}
/* The multipliers of an ally in this raid, of anybody else none */
function efcApOf(e) {
  const A = e && e.efcAlly; if (!A || !A.id) return EFC_AP.none;
  if (!A.ap || A.ap.cls !== A.cls) A.ap = { cls: A.cls, m: efcApMods(A.cls), diff: new WeakMap() };
  return A.ap.m;
}

/* Aim and eyes */
const efcApDiff0 = efcAiDiff;
efcAiDiff = function (b) {
  const D = efcApDiff0(b), m = efcApOf(b); if (m.spread === 1 && m.range === 1) return D;
  const C = b.efcAlly.ap.diff; let d = C.get(D); if (!d) C.set(D, d = Object.assign({}, D, { err: D.err * m.spread, see: D.see * m.range }));
  return d;
};
/* Damage done and taken. A stray shot at you gets no bonus: it would come on top of the cap that puts you down instead of killing you (23a) */
efcOn('damage', (dmg, v, a) => { const k = a === v ? 1 : (v.isPlayer ? 1 : efcApOf(a).damage) * efcApOf(v).taken / efcApOf(v).hp; return k === 1 ? undefined : dmg * k; });
/* Noticed by eye, by his steps, by his shots: a shot reaches as far as botSense lets it, times his noise */
const efcApSee0 = efcAiSee, efcApHear0 = efcAiHear, efcApFoe0 = soundFoe;
efcAiSee = function (b, e) { return efcApSee0(b, e) * efcApOf(e).noise; };
efcAiHear = function (b, e) { return efcApHear0(b, e) * efcApOf(e).noise; };
soundFoe = function (s, b) {
  if (!efcApFoe0(s, b)) return false;
  const n = efcApOf(s.who).noise; return n === 1 || s.pos.distanceTo(b.pos) < (s.quiet ? 9 : s.loud ? 60 : 34) * n;
};
/* Pace: the same step with a gun that weighs less, or more. The gun's own number, put back right after: a stand-in made with Object.create(def) at every step
   turned the gun into a prototype, and each time the browser threw away the quick code of everything that reads soldiers (U03) */
const efcApMove0 = ctlMove;
ctlMove = function (ent, dt) {
  const k = efcApOf(ent).speed; if (k === 1) return efcApMove0(ent, dt);
  const def = armsW(ent).def, move = def.move; def.move = move * k;
  try { return efcApMove0(ent, dt); } finally { def.move = move; }
};
/* Reloads run faster, suppression wears off faster (the engine takes 0.45 a second, 07b-tactics.js) */
efcOn('tick', (dt) => {
  for (const b of EFC_ALLY.on) {
    if (!b.alive || b.off) continue;
    const m = efcApOf(b), R = b.arms.reload; if (R && m.reload !== 1) R.t += dt * (1 / m.reload - 1);
    if (m.recover > 1 && b.suppr > 0) b.suppr = Math.max(0, b.suppr - dt * 0.45 * (m.recover - 1));
  }
});
