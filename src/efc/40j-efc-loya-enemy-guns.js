/* What the Occupier's men carry (Vincent, 1 Jan 2027: "Low tier enemies have basic AK,s higher tier have better gear, naturally"; the table
   is docs/loya/GUNS.md, FG2). Until now every man drew a gun at random from nearly every one in the game.
   A few fixed builds, so the loading screen makes each gun once. Which ones a raid sees follows the occupier's response (99b): routine patrols
   carry plain AKMS, an active search a red dot or a bigger magazine here and there, from containment on the barrel is railed, and at
   suppression three or four parts are on it. A Quick raid and a large battle have no response: an active search's. The elite post has its own.
   The specialists' guns (gunner, grenadier, marksman) are handed out by 96f, 99b and 82, all from EFC_ARMS. A body drops the gun he carried with
   its parts on it (24, efcLootWarden). */
const EFC_ARMS = { // name -> [gun, ...parts]
  plain: ['ak47'], dot: ['ak47', 'red'], big: ['ak47', 'xmag'], bakelite: ['ak47', 'ak_bakelite'],
  railed: ['ak47', 'ak_railhg', 'red', 'ak_rk1'], braked: ['ak47', 'ak_railhg', 'ak_dtk1', 'ak_polymer'],
  full: ['ak47', 'ak_railhg', 'holo', 'ak_rk1', 'ak_pt1'], quiet: ['ak47', 'ak_railhg', 'holo', 'sil', 'ak_polymer'],
  draco: EFC_RETIRED.draco, ak15k: EFC_RETIRED.ak15k, stg44: ['stg44'], mp5: ['mp5'], ppsh41: ['ppsh41'], vector: ['vector'], rem870: ['rem870'],
  grenadier: EFC_RETIRED.ak74m, gunner: EFC_RETIRED.rpkc, scoped: EFC_RETIRED.svd, heavyMosin: EFC_RETIRED.mk14,
};
/* [weight, name] for an ordinary man, by response; elite: a man of an elite post; the StG 44 is the odd one out of a hundred */
const EFC_ARMS_BY = [
  [[78, 'plain'], [10, 'draco'], [10, 'ppsh41'], [1, 'stg44']],
  [[30, 'plain'], [8, 'bakelite'], [17, 'dot'], [17, 'big'], [10, 'draco'], [10, 'mp5'], [7, 'rem870'], [1, 'stg44']],
  [[42, 'railed'], [30, 'braked'], [19, 'vector'], [8, 'rem870'], [1, 'stg44']],
  [[62, 'full'], [29, 'quiet'], [8, 'rem870'], [1, 'stg44']],
];
const EFC_ARMS_ELITE = [[1, 'ak15k'], [1, 'full']];

/* The engine's gun for a name above, an engine key or a gun's id */
function efcArmDef(k) { const A = Object.hasOwn(EFC_ARMS, k) ? EFC_ARMS[k] : null; return A ? weaponDef(A[0], A.slice(1)) : WEAPONS[k] || weaponDefByKey(k); }
/* A man with that gun in his hands; fresh: full, whatever he fired before. Alive or not yet there */
function efcArmGive(b, def, fresh = true) {
  if (!def || b.weapon === def) return;
  b.weapon = def; b.mag = def.mag; if (b.arms && fresh) { b.arms = makeArms([def], 60); b.lastShots = 0; b.burstLeft = 0; }
  if (b.model && b.model.gunKey !== def.key) setSoldierGun(b.model, def.key);
}
/* The rooftop Marksman's rifle: every second one has the heavy ammo */
function efcArmMarksman(b) { return efcArmDef(b && b.id % 2 ? 'heavyMosin' : 'scoped'); }

BOT_WEAPONS.splice(0, BOT_WEAPONS.length, 'ak47', 'ak47', 'mp5', 'ak47', 'rem870', 'ak47', 'ppsh41'); // what a soldier is made with, before the map's draw
/* The draw, with the map (the engine's own took any gun of a kind: 07) */
botArmForMap = function () { // eslint-disable-line no-func-assign
  const t = efcRespTier(), rows = EFC_ARMS_BY[t === null ? 1 : t];
  for (const b of entities) {
    if (b.isPlayer || b.isRemote) continue;
    const def = efcArmDef(efcPickW(Math.random, rows)[1]); b.efcEliteArm = efcPickW(Math.random, EFC_ARMS_ELITE)[1];
    efcArmGive(b, def); if (b.efcMkWas) b.efcMkWas = def; b.skin = skinOfWeapon(def); if (def.cat === 'ar' && Math.random() < 0.25) b.skin = 'smg'; // two looks among the riflemen
    soldierLook(b.model, b.skin, skinRel(b));
  }
};
const efcArmPrebuild0 = botArmPrebuild;
botArmPrebuild = function () { // eslint-disable-line no-func-assign
  efcArmPrebuild0();
  if (EFC_LOYA_RAID.op && !EFC_LOYA_RAID.op.quick) gunPrebuild(efcArmDef('railed')); // the leader's in the first raids (97e)
  if (efcRespTier() !== 0) for (const [, k] of EFC_ARMS_ELITE) gunPrebuild(efcArmDef(k)); // an elite post is only known once the garrison is dealt
};
/* Every appearance: the engine hands him the bare gun of that name, and who stands at an elite post has an elite's */
efcOn('scav:spawned', (b) => {
  if (b.efcAlly || b.isRemote) return;
  if (b.efcElite && !b.efcGunner && !b.efcLauncher && !b.efcMarksman && !b.efcShwMade && b.efcEliteArm) efcArmGive(b, efcArmDef(b.efcEliteArm));
  if (b.weapon.att && b.weapon.att.length && armsW(b).def !== b.weapon) b.arms = makeArms([b.weapon], 60);
});
