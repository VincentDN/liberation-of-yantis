/* S83: the sounds the bought libraries were meant to bring, made in-house (Vincent, 22 Dec 2026: "resolve using selfmade synths and some
   elevenlabs work"). Pack loya_field (tools/sfx/loya_field.py: ElevenLabs takes, and our own built from the free recordings we have), loaded
   with the game's other packs (SFX_GAME in src/05a-sfx.js). Everything here only picks or adds a sound: with the pack missing, every
   sound falls back to what the engine played before.
   - suppressed AK: its own low shot (efcSupBank, asked by sfxGun)
   - bullets into cars and sandbags (efcImpactBank, asked by sfxImpact)
   - blasts under a roof and at middle distance (efcBlastBank, asked by sfxExplosion)
   - smoke grenade; the Molotov's burst and fire loop are in 45h-efc-loya-molotov.js
   - gear: the plates of Wardens walking close by, the player's own plates, cloth on a change of stance
   - fighting far away: quiet, from no real shooter, never a sound event, so no soldier reacts to it (Settings.efcFarWar)
   - outdoor echoes of the quarry and the harbours (efcSpacePlace, asked by 57-efc-spaces.js) */
Settings.efcFarWar ??= true;
const EFC_FIELD = {
  gain: { sup: 0.55, sand: 1.5, smoke: 0.65, plate: 0.6, ownPlate: 0.3, cloth: 0.16, burst: 0.09, boom: 0.13 },
  plateD: 18, // m: Wardens' plates are heard this far
  sandY: 0.25, // m above the ground: a hit on soft material this high is a sandbag, a sack or canvas, not the soil
  mid: [35, 110], // m: distances of the middle blast
  far: { first: [12, 30], every: [28, 75], dist: 80, boom: 0.3 }, // s, s, m (direction only: the takes already sound far), share of artillery
  place: { tephra: 'quarry', embruns: 'harbour', claudov: 'harbour' }, // open ground on these maps answers with its own echo
  farT: 20, crouch: false, prone: false, clothT: 0, log: [],
};
function efcFieldLog(id) { EFC_FIELD.log.push(id); if (EFC_FIELD.log.length > 40) EFC_FIELD.log.shift(); return id; }

/* ---------- picked by the engine's own players ---------- */
/* The player's suppressed shot: { id, gain } for the AK family, null for the engine's take */
function efcSupBank(S) { return S && S.sup && S.bank === 'ak' && sfxHas('lx_sup_ak') ? { id: efcFieldLog('lx_sup_ak'), gain: EFC_FIELD.gain.sup } : null; }

/* Collision boxes laid by a vehicle are marked, so that a bullet into its metal sounds like bodywork */
const efcFieldVehicleBase = vehicle;
vehicle = function (pf, x, y, z, rot, o) { // eslint-disable-line no-func-assign
  const n = COL.length; efcFieldVehicleBase(pf, x, y, z, rot, o);
  for (let i = n; i < COL.length; i++) COL[i].efcCar = true;
};
function efcFieldInCar(p, m = 0.12) {
  for (const c of COL) if (c.efcCar && p.x > c.x0 - m && p.x < c.x1 + m && p.z > c.z0 - m && p.z < c.z1 + m && p.y > c.y0 - m && p.y < c.y1 + m) return true;
  return false;
}
/* Bank and gain of a bullet hit on material m at pos, or null for the engine's bank */
function efcImpactBank(pos, m) {
  if (m === 'metal' && sfxHas('lx_car') && efcFieldInCar(pos)) return { id: efcFieldLog('lx_car'), gain: 1 };
  if (m === 'dirt' && sfxHas('lx_sand') && pos.y - groundHeight(pos.x, pos.z, pos.y) > EFC_FIELD.sandY) return { id: efcFieldLog('lx_sand'), gain: EFC_FIELD.gain.sand };
  return null;
}
/* Bank of a blast at pos, d metres away, or null for the engine's close and far takes */
function efcBlastBank(pos, d) {
  if (d < EFC_FIELD.mid[0]) return (AU.inside || 0) > 0.6 && sfxHas('lx_blast_in') && ceilingAbove(pos.x, pos.z, pos.y, 0.3) < 98 ? efcFieldLog('lx_blast_in') : null;
  return d < EFC_FIELD.mid[1] && sfxHas('lx_blast_mid') ? efcFieldLog('lx_blast_mid') : null;
}
/* Outdoor reverb of this map: the space the probe found, or the map's own echo in the open */
function efcSpacePlace(id) { const p = id === 'open' && EFC_FIELD.place[MAPL.id]; return p && sfxHas('ir_' + p) ? p : id; }

/* ---------- smoke grenade ---------- */
const efcFieldSmokeBase = sfxSmokePop;
sfxSmokePop = function (pos) { // eslint-disable-line no-func-assign
  if (AU.ready && sfxPlay('lx_smoke', auOut(pos, 0.3, 1), AU.ctx.currentTime, { gain: EFC_FIELD.gain.smoke, rate: rand(0.96, 1.04) })) { efcFieldLog('lx_smoke'); return; }
  efcFieldSmokeBase(pos);
};

/* ---------- gear ---------- */
/* The player wears an armour with plates (the first tier is soft) */
function efcFieldOwnPlates() {
  const a = EFC.inv && EFC.inv.slots && EFC.inv.slots.armor, d = a && efcItemDef(a.id);
  return !!(d && d.armor && d.armor.tier > 1);
}
const efcFieldStepBase = sfxStep;
sfxStep = function (pos, gain = 0.3, surface = 'concrete') { // eslint-disable-line no-func-assign
  efcFieldStepBase(pos, gain, surface);
  if (!AU.ready || !efcRaidMode() || !sfxHas('lx_plate')) return;
  let k = 0;
  if (!pos) k = efcFieldOwnPlates() ? EFC_FIELD.gain.ownPlate : 0;
  else if (pos.distanceTo(camera.position) < EFC_FIELD.plateD) {
    const b = entities.find((e) => e.pos === pos);
    if (b && !b.isPlayer && !b.efcScav && !b.crouch && b.team !== PL.ent.team) k = EFC_FIELD.gain.plate * (EFC_LISTEN.on ? EFC_LISTEN.steps : 1);
  }
  if (k > 0 && sfxPlay('lx_plate', auOut(pos, 0.03, pos ? 1.3 : 1), AU.ctx.currentTime + 0.02, { gain: gain * k, rate: rand(0.92, 1.08) })) efcFieldLog('lx_plate');
};
/* Cloth and straps when the player crouches, lies down or gets up */
function efcFieldStance(dt) {
  const e = PL.ent, c = !!e.crouch, p = !!e.efcProne;
  EFC_FIELD.clothT -= dt;
  if (c === EFC_FIELD.crouch && p === EFC_FIELD.prone) return;
  const k = p !== EFC_FIELD.prone ? 1.5 : 1;
  EFC_FIELD.crouch = c; EFC_FIELD.prone = p;
  if (EFC_FIELD.clothT > 0 || e.slideT > 0) return;
  EFC_FIELD.clothT = 0.35;
  if (sfxPlay('lx_cloth', auOut(null, 0.02, 1), AU.ctx.currentTime, { gain: EFC_FIELD.gain.cloth * k, rate: rand(0.93, 1.07) })) efcFieldLog('lx_cloth');
}

/* ---------- fighting far away ---------- */
function efcFieldFarWar() {
  const F = EFC_FIELD.far, boom = Math.random() < F.boom, id = boom ? 'lx_war_boom' : 'lx_war_burst';
  if (!sfxHas(id)) return false;
  const a = rand(0, TAU), c = camera.position, pos = new V3(c.x + Math.cos(a) * F.dist, c.y + 6, c.z + Math.sin(a) * F.dist);
  const under = 1 - 0.6 * (AU.inside || 0); // walls take most of it
  return !!sfxPlay(id, auOut(pos, 0.1, EFC_FIELD.gain[boom ? 'boom' : 'burst'] * under * rand(0.6, 1), 1, F.dist, AU.bus, 0.4), AU.ctx.currentTime, { rate: rand(0.9, 1.05) }) && !!efcFieldLog(id);
}
efcOn('raid:begin', () => {
  EFC_FIELD.farT = rand(...EFC_FIELD.far.first); EFC_FIELD.crouch = !!PL.ent.crouch; EFC_FIELD.prone = false; EFC_FIELD.log.length = 0;
});
efcOn('tick', (dt) => {
  if (!AU.ready || !efcRaidMode() || MATCH.state !== 'playing' || !PL.ent.alive) return;
  efcFieldStance(dt);
  if (Settings.efcFarWar === false || (EFC_FIELD.farT -= dt) > 0) return;
  EFC_FIELD.farT = rand(...EFC_FIELD.far.every);
  efcFieldFarWar();
});
