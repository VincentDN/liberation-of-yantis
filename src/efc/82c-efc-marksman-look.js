/* C4 Marksman Warden look (owner, 9 Dec 2026: distinct GPNVG with quad tubes, each lens bright red and visible to the player):
   dedicated bot-only outfit 'marksman' keeping the hooded storm cloak silhouette of Tempest (06gc-tenues-defi.js) while replacing
   its blue visor and body neons with a low-poly panoramic GPNVG-18 quad-tube night vision rig whose four objective lenses self-illuminate
   bright red (atlas 'glow' tile + high neon intensity) at both hi and lo LOD so they stay clearly visible in daylight, hostile dark tone,
   and night raids. */

/* Low-poly GPNVG-18 panoramic quad-tube NVG rig mounted to SB.HEA under the hood brow:
   forehead shroud, articulated mount arm, central bridge, splayed panoramic wing arms, and 4 optical tubes (inner pair nearly forward,
   outer pair canted outward at +-25 deg) each tipped with a bright emissive red objective lens ('glow' tile). */
function efcMkGpnvg(B, skin, hi) {
  const hm = soldierRest().mats[SB.HEA], G = skinGear(skin), H = SB.HEA;
  const BODY = G.nvg, METAL = G.nvgMetal, RED = G.glowc;
  const seg = hi ? 12 : 6;
  // Mount shroud on forehead under hood rim + articulated drop arm down to eye line
  gBox(B, 0.044, 0.036, 0.018, hi ? 0.004 : 0, hm.clone().multiply(gMat(0, 0.054, -0.107, -0.18)), H, METAL, 'poly');
  gBox(B, 0.022, 0.038, 0.024, hi ? 0.004 : 0, hm.clone().multiply(gMat(0, 0.038, -0.123, 0.32)), H, BODY, 'poly');
  // Central panoramic bridge & battery housing
  gBox(B, 0.072, 0.022, 0.032, hi ? 0.005 : 0, hm.clone().multiply(gMat(0, 0.018, -0.130)), H, BODY, 'poly');
  if (hi) gBox(B, 0.030, 0.012, 0.026, 0.003, hm.clone().multiply(gMat(0, 0.031, -0.132)), H, METAL, 'poly');
  // Splayed panoramic wing arms carrying the outer optical pods
  for (const s of [-1, 1]) {
    gBox(B, 0.046, 0.016, 0.022, hi ? 0.003 : 0, hm.clone().multiply(gMat(s * 0.046, 0.017, -0.124, 0, -s * 0.36)), H, METAL, 'poly');
  }
  // Four panoramic optical tubes: [x, y, z, yawOut, radius, length]
  // Inner pair points forward (+-4 deg), outer pair splays outward (+-25 deg) for unmistakable GPNVG-18 quad silhouette
  const tubes = [
    [-0.060, 0.013, -0.132,  0.44, 0.0135, 0.046],
    [-0.021, 0.013, -0.144,  0.07, 0.0145, 0.050],
    [ 0.021, 0.013, -0.144, -0.07, 0.0145, 0.050],
    [ 0.060, 0.013, -0.132, -0.44, 0.0135, 0.046],
  ];
  const lensK = hi ? 0.88 : 1.12; // slightly broader red lens disc at lo LOD so all four red eyes read at rooftop range
  for (const [x, y, z, yaw, r, len] of tubes) {
    // gCyl axis is local +Y; rotate +X by -PI/2 so local +Y points straight forward along -Z (out of the soldier's face)
    const m = hm.clone().multiply(gMat(x, y, z, 0, yaw, 0)).multiply(gMat(0, 0, 0, -Math.PI / 2));
    // Main optical tube barrel
    gCyl(B, r, r * 0.96, len, seg, m, H, BODY, 'rub');
    // Stepped front objective ring bezel
    if (hi) gCyl(B, r + 0.0022, r + 0.0018, 0.012, seg, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, len * 0.5 - 0.005, 0)), H, METAL, 'poly');
    // Bright self-illuminated red objective lens on the front of each tube (slightly proud for crisp off-angle visibility)
    const lr = r * lensK;
    gCyl(B, lr * 0.92, lr, 0.005, seg, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, len * 0.5 + 0.002, 0)), H, RED, 'glow');
  }
}

/* Marksman body pieces: quad GPNVG-18 + dark rolled scarf + cross-body pouch sling + matte dark leg/forearm armour (only the 4 GPNVG lenses glow) */
function efcMarksmanModel(B, skin, hi) {
  const G = skinGear(skin);
  efcMkGpnvg(B, skin, hi);
  dScarf(B, G.navy, hi, 1.04, 'fab', 0.08);
  const sl = [[0.13, 1.47, -0.02], [0.1, 1.4, -0.13], [0.0, 1.28, -0.172], [-0.09, 1.16, -0.17], [-0.16, 1.06, -0.12]].map(([x, y, z]) => new V3(x, y, z));
  let k = 0;
  dSling(B, sl, 0.04, 0.01, G.belt, hi, 0.1, (p, T, n) => {
    if (k++ > 2) return;
    const y = new V3().crossVectors(T, n).normalize(), x = new V3().crossVectors(y, n), m = new THREE.Matrix4().makeBasis(x, y, n).setPosition(p.clone().addScaledVector(n, 0.02));
    gBox(B, 0.05, 0.07, 0.03, hi ? 0.006 : 0, m, torsoW(p), G.pouch, (u, vv) => atlasUV('web', u * 0.4, vv * 0.4));
  });
  dArmor(B, G, hi, { fore: G.plate, shin: G.plate, knee: G.plate, thigh: G.plate });
}

SKINS.marksman = {
  name: 'Marksman', role: 'Rooftop sniper, GPNVG-18', seed: 733, sym: 'X', efcBot: true,
  camo: { style: 'poly', base: '#2c3038', soft: ['#353a44', '#23262d', '#3a414c'], mid: ['#4a5362', '#1c1e24', '#636c7a'], n: [46, 38, 24], branch: ['#181a1f'], hi: '#8d96a3' },
  gear: { vest: '#1b1d22', pouch: '#23262c', glove: '#181a1e', boot: '#1e2025', sole: '#101114', belt: '#22252b', poly: '#17191d', cup: '#1e2026', knee: '#24272e', knit: '#15171b',
    mask: '#131518', lens: '#0c0e10', patch: '#22252b', symc: '#cfd6de', plate: '#282c34', navy: '#222836', nvg: '#191c20', nvgMetal: '#32373f', glowc: '#d80008' },
  parts: { hood: true, mask: 'fab', glasses: false, pouches: 'sn' },
  tone: [[1.35, 1.35, 1.38], [0.5, 0.5, 0.52]], art: tempestArt, model: efcMarksmanModel, cloth: tempestCloth, neon: 1.45, bulk: EFC_BULK_HEAVY,
};
