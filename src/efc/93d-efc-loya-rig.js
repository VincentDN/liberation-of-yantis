/* LoYa militia chest rig and civilian lower kit (Vincent, 11 Dec: rebels keep the heavy build and wear a rig; no load-dependent armour).
   Replaces the engine's soldierVest for militia looks only ('loya~...'):
   - Rig: a soft canvas armour vest (thinner and rounder than the Wardens' plate carrier) with a row of four flapped magazine pouches,
     a map pocket, padded shoulder straps, a canteen on the right flank and a utility pouch on the left. Colour follows the kit colour
     (the rucksack entry's rig and rigDark), so the rucksack and rig read as one set.
   - Lower kit: a brown leather trouser belt and one canvas hip pouch. No drop-leg holster, no knee pads (those are Warden kit).
   Built with the engine's own gear helpers (gBox, gBand, gCyl, skinLoft), same frame as soldierVest: -z is the front. */
function efcLoyaRig(B, skin, hi) {
  const G = skinGear(skin), CH = SB.CHE, RIG = G.rig, DARK = G.rigDark, FLAP = G.rig.clone().multiplyScalar(0.86), BUCKLE = G.poly;
  const fab = (u, v) => atlasUV('web', u * 0.35, v * 0.35); // soft canvas (low-contrast corner of the webbing tile)
  // soft armour panels front and back: rounded, a touch thinner than a Warden plate, curved to the chest
  gBox(B, 0.29, 0.31, 0.03, 0.014, gMat(0, 1.24, -0.142, 0.12), CH, RIG, fab, 1.1, hi ? 2 : 0);
  gBox(B, 0.3, 0.33, 0.028, 0.014, gMat(0, 1.25, 0.118, -0.07), CH, RIG, fab, -1.0, hi ? 2 : 0);
  // side panels (wraps the ribs, closes the vest's silhouette like a soft vest rather than a plate bag)
  const sides = [[1.075, 0.152, 0.106, 0.112, 0], [1.09, 0.157, 0.112, 0.116, 0], [1.21, 0.17, 0.128, 0.118, -0.005], [1.224, 0.165, 0.122, 0.112, -0.005]];
  skinLoft(B, sides.map(([y, w, f, bk, zc]) => ({ c: new V3(0, y, zc), X: new V3(1, 0, 0), Y: new V3(0, 0, -1), r: [w, w, f, bk], n: 2.6, v: y })), hi ? 36 : 14,
    { wp: (p) => torsoW(p), col: () => RIG, uv: (u, v) => fab(u, (v - 1.05) / 0.25) });
  // padded shoulder straps over the trapezius
  for (const sx of [-1, 1]) {
    const pts = [[0.1, 1.385, -0.13], [0.108, 1.44, -0.09], [0.114, 1.484, -0.025], [0.112, 1.474, 0.064], [0.104, 1.41, 0.104]].map(([x, y, z]) => new V3(x * sx, y, z));
    gBand(B, pts, 0.062, 0.016, (p) => new V3(p.x * 0.3, p.y - 1.3, p.z).normalize(), (p) => torsoW(p), RIG, (u, v) => fab(u * 0.3, v), hi ? 8 : 4);
  }
  // four flapped magazine pouches across the lower chest, a fastex buckle on each flap
  for (const x of [-0.105, -0.036, 0.036, 0.105]) {
    gBox(B, 0.064, 0.1, 0.046, 0.01, gMat(x, 1.135, -0.196, 0.12), CH, RIG, fab, 0, hi ? 1 : 0);
    gBox(B, 0.068, 0.036, 0.05, 0.008, gMat(x, 1.19, -0.2, 0.16), CH, FLAP, fab);
    if (hi) gBox(B, 0.016, 0.024, 0.008, 0.003, gMat(x, 1.172, -0.228, 0.12), CH, BUCKLE, 'poly');
  }
  // flat map pocket high on the chest (no patch, no tag: the armbands carry the recognition colour)
  gBox(B, 0.15, 0.075, 0.02, 0.008, gMat(0, 1.33, -0.168, 0.12), CH, FLAP, fab);
  if (hi) gBox(B, 0.15, 0.006, 0.022, 0.002, gMat(0, 1.365, -0.17, 0.12), CH, DARK, 'nyl'); // stitched top seam
  // canteen on the right flank, utility pouch on the left, drag handle at the back
  gCyl(B, 0.04, 0.038, 0.11, hi ? 12 : 6, gMat(0.19, 1.1, 0.0), CH, DARK, 'nyl');
  gCyl(B, 0.022, 0.022, 0.018, hi ? 10 : 5, gMat(0.19, 1.163, 0.0), CH, BUCKLE, 'poly');
  gBox(B, 0.05, 0.11, 0.075, 0.012, gMat(-0.195, 1.13, 0.02), CH, RIG, fab);
  gBox(B, 0.054, 0.03, 0.078, 0.008, gMat(-0.195, 1.19, 0.02), CH, FLAP, fab);
  if (hi) gBox(B, 0.08, 0.025, 0.02, 0.008, gMat(0, 1.4, 0.14, -0.3), CH, DARK, 'nyl');
}
/* Civilian belt: leather strap and plain buckle, one canvas pouch on the right hip */
function efcLoyaBelt(B, skin, hi) {
  const G = skinGear(skin);
  const bl = [[1.018, 0.157, 0.105, 0.112, 0], [1.021, 0.159, 0.107, 0.114, 0], [1.05, 0.155, 0.105, 0.11, 0], [1.053, 0.152, 0.102, 0.107, 0]];
  skinLoft(B, bl.map(([y, w, f, bk, zc]) => ({ c: new V3(0, y, zc), X: new V3(1, 0, 0), Y: new V3(0, 0, -1), r: [w, w, f, bk], n: 2.5, v: y })), hi ? 34 : 12,
    { wp: (p) => torsoW(p), col: () => G.belt, uv: () => GEAR_TILE.leat });
  gBox(B, 0.04, 0.03, 0.01, 0.004, gMat(0, 1.036, -0.111), SB.PEL, new THREE.Color(0x4a4640), 'metD');
  gBox(B, 0.075, 0.09, 0.045, 0.012, gMat(0.15, 0.985, -0.06, 0, -0.5), SB.PEL, G.rig, 'fab');
  gBox(B, 0.079, 0.028, 0.048, 0.008, gMat(0.15, 1.03, -0.06, 0, -0.5), SB.PEL, G.rigDark, 'fab');
}
const efcLoyaRigVestBase = soldierVest;
// eslint-disable-next-line no-global-assign
soldierVest = function (B, skin, hi) {
  if (!efcLoyaIsMil(skin)) return efcLoyaRigVestBase(B, skin, hi);
  efcLoyaRig(B, skin, hi);
  efcLoyaBelt(B, skin, hi);
};
