/* S42 (Vincent, 11 Dec 2026): a player headshot kills any OPFOR soldier at once, whatever the weapon, and lands with a CoD-style crunch.
   Only the player's shots: a hostile's headshot on the player keeps the engine's head multiplier (06i-armes.js) and the raid rules
   (40-efc-wardens.js, 23a-efc-downed.js). The filter sits early in the 'damage' chain (45a, after the elite and armour cuts of 40 that
   skip headshots anyway), so the wounds (56), gore (56c) and pain (45g) listeners see the lethal hit.
   Crunch: Vincent's pick of the ElevenLabs Sound Effects v3 takes (pack realism_body, key loya_hs-1, imported with
   tools/sfx/loya_headshot.py), with our own bone snap (c21_c3) layered under it at 40 % (EFC_HS_SNAP); the snap alone if the take is missing. Played on the 'hit:confirm' the raid hit marker (75-efc-hitmarker.js) also hears. */

EFC.cfg.headshotKill ??= true;
const EFC_HS = { log: null }; // log: array of { name, dmg, out } (tests)

/* OPFOR: any soldier that is not a human player (Wardens 'w', scavengers 's', range targets) */
function efcHeadshotKill(dmg, victim, attacker, weapon, head) {
  if (!head || !EFC.cfg.headshotKill || !efcRaidMode() || !victim || !attacker || attacker === victim || !(dmg > 0)) return undefined;
  if (!attacker.isPlayer || efcIsHumanEnt(victim) || !(victim.health > 0)) return undefined;
  const out = Math.max(dmg, victim.health);
  if (EFC_HS.log) EFC_HS.log.push({ name: victim.name, dmg, out });
  return out;
}
efcOn('damage', efcHeadshotKill);

const EFC_HS_SNAP = 0.4;
function efcHeadshotCrunch(head, kill) {
  if (!head || !kill || Settings.efcHitMarker === false) return;
  if (typeof AU === 'undefined' || !AU.ready || !AU.ctx || !sfxReady('realism_body')) return;
  const t = AU.ctx.currentTime + 0.012;
  const hs = sfxHas('loya_hs');
  if (hs) sfxPlay('loya_hs', uiOut(0.8), t, { rate: rand(0.97, 1.03) });
  // Vincent 11 Dec: the old bone snap stays layered under the crunch at 40 % of its level
  if (sfxHas('c21_c3')) sfxPlay('c21_c3', uiOut(hs ? 0.8 * EFC_HS_SNAP : 0.6), t, { rate: rand(1.05, 1.15) });
}
efcOn('hit:confirm', efcHeadshotCrunch);
