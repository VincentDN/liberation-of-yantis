/* The Mosin as the band's sniper rifle (Vincent, 1 Jan 2027: "reduce sniper rifle to Mosin Nagant (once you get the scope and heavy ammo
   upgrade)"). Two parts of its own, which take the place of the SVD, the L96 and the Mk 14:
   - the PU scope: 3.5x, on a mount at the left of the receiver, drawn in code. It sits over the bolt, so no clip goes in: rounds are
     loaded one at a time. High enough to see the iron sights under it.
   - Heavy ammo: the same Marksman rounds, loaded hotter (damage 84 to 110). */
const EFC_MOS_PU = { x: -0.008, y: 0.104, z: [-0.172, -0.001], r: 0.0132, bell: 0.0162, fov: 0.285 }; // m in the gun's frame; fov: of the unzoomed view, 3.5x
efcGunsParts([
  ['mos_pu', 'optic', 'PU scope', ['mosin'], { ads: 1.1, zoom: WEAPONS.mosin.adsFov / EFC_MOS_PU.fov, adsAcc: 0.5, mob: 0.98 }, 0.6, 3800, [2, 1]],
  ['mos_heavy', 'ammo', 'Heavy ammo (Mosin)', ['mosin'], { dmg: 110 / 84, vrec: 1.15, kick: 1.1 }, 0.15, 2600, [1, 1]],
]);
for (const k of ['mos_pu', 'mos_heavy']) ATT[k].fam = ['sniper'];
EFC_EXT_SLOT_LABELS.ammo = 'Ammunition';
WEAPONS.mosin.slots = [...WEAPONS.mosin.slots, 'ammo'];

const efcMosDeriveBase = deriveDef;
deriveDef = function (base, att, camo, key) { // eslint-disable-line no-func-assign
  const d = efcMosDeriveBase(base, att, camo, key);
  if (base.id === 'mosin' && att.includes('mos_pu')) { d.scope = true; d.clip = 0; }
  if (base.id === 'mosin') d.name = att.includes('mos_pu') ? (att.includes('mos_heavy') ? 'Heavy Mosin' : 'Scoped Mosin') : base.name;
  return d;
};
WEAPON_ID_BY_NAME['Scoped Mosin'] = WEAPON_ID_BY_NAME['Heavy Mosin'] = 'mosin';

ATT_BUILD.mos_pu = (c) => {
  const { M, info } = c, S = EFC_MOS_PU, g = new THREE.Group(), [z0, z1] = S.z, mid = (z0 + z1) / 2, K = M.sight || M.dark; c.g.add(g); g.position.x = S.x;
  cz(g, K, 0, S.y, mid, S.r, z1 - z0); // the tube, its two ends a little wider
  cz(g, K, 0, S.y, z0 - 0.006, S.bell, 0.034); cz(g, K, 0, S.y, z1 + 0.004, S.bell * 0.97, 0.026);
  for (const [z, front] of [[z0 - 0.0235, true], [z1 + 0.0175, false]]) part(g, new THREE.CircleGeometry(S.bell * 0.8, 28), M.glass || M.lens, 0, S.y, z, 1, 1, 1, 0, front ? Math.PI : 0, 0);
  // the two drums: height on top, drift at the left
  cy(g, K, 0, S.y + S.r + 0.006, mid - 0.006, 0.0098, 0.014, 0); cy(g, M.metal, 0, S.y + S.r + 0.014, mid - 0.006, 0.0088, 0.003, 0);
  cy(g, K, -S.r - 0.006, S.y, mid - 0.006, 0.0098, 0.014, 0, 0, Math.PI / 2); cy(g, M.metal, -S.r - 0.014, S.y, mid - 0.006, 0.0088, 0.003, 0, 0, Math.PI / 2);
  // the mount: a ring at each end of the tube, an arm down the left and a plate on the receiver
  for (const z of [z0 + 0.03, z1 - 0.03]) { cz(g, M.metal, 0, S.y, z, S.r + 0.0032, 0.013); rb(g, M.metal, -S.r - 0.001, S.y - 0.012, z, 0.006, 0.026, 0.013, 0.001); }
  rb(g, M.metal, -0.0125, S.y - 0.027, mid, 0.006, 0.02, z1 - z0 - 0.045, 0.0015);
  rb(g, M.metal, -0.0125, (S.y - 0.02 + 0.042) / 2, mid + 0.01, 0.006, S.y - 0.02 - 0.042, 0.062, 0.0015);
  for (const dz of [-0.018, 0.026]) cy(g, M.dark, -0.0145, 0.058, mid + 0.01 + dz, 0.0042, 0.004, 0, 0, Math.PI / 2);
  info.sightX = S.x; info.sightY = S.y; info.adsZ = z1 + 0.12; info.efcIron = null;
};
