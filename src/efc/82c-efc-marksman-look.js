/* C4 Marksman Warden look (owner, 9 Dec 2026: distinct GPNVG with quad tubes, each lens bright red and visible to the player):
   dedicated bot-only outfit 'marksman' keeping the hooded cloak silhouette of Tempest (06gc-tenues-defi.js) while replacing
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

/* His cloak (22 Dec 2026, after Vincent's Western Front infantry art): a canvas shelter half worn over the back and the left shoulder, field grey
   with dark pea dots, a point behind and one in front, a darker sewn edge with eyelets. The rifle arm stays free. It is the engine's
   simulated cloth (clothRing), on the same rings as the storm cloak it replaces, which had a blue shard pattern with a white arrow.
   To get the older one back, put 'storm' here. */
const EFC_MK_CLOAK = 'shelter';
const EFC_MK_HEM = [[0, 0.7], [0.3, 1], [0.64, 0.72], [1, 0.92]]; // [place along the edge, from behind the right arm to the front; length]
function efcMkHem(s) {
  for (let i = 1; i < EFC_MK_HEM.length; i++) {
    const [a, la] = EFC_MK_HEM[i - 1], [b, lb] = EFC_MK_HEM[i];
    if (s <= b) return lerp(la, lb, (s - a) / (b - a));
  }
  return EFC_MK_HEM[EFC_MK_HEM.length - 1][1];
}
function efcMkShelterArt(g, W, H) {
  const R = mulberry32(417), at = (s, up) => [(1 - s) * W, efcMkHem(s) * H - up];
  g.fillStyle = '#585a4c'; g.fillRect(0, 0, W, H);
  // flat six-sided dots, large and pale first, small and dark last
  for (const [n, r0, r1, col] of [[34, 13, 24, '#686853'], [70, 7, 14, '#454a3a'], [130, 3.5, 7, '#3a3128'], [70, 3, 5, '#7a7459']]) {
    g.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const x = R() * W, y = R() * H, r = (r0 + R() * (r1 - r0)) * W / 256, q = 0.7 + R() * 0.3, t = R() * 3;
      g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(x + Math.cos(t + k * TAU / 6) * r, y + Math.sin(t + k * TAU / 6) * r * q); g.closePath(); g.fill();
    }
  }
  // seam down the back, sewn edges, eyelets
  g.strokeStyle = '#33352b'; g.lineWidth = W * 0.008; g.beginPath(); g.moveTo(...at(0.3, H)); g.lineTo(...at(0.3, 0)); g.stroke();
  g.lineWidth = W * 0.035; g.beginPath(); g.moveTo(W, 0); for (let i = 0; i <= 40; i++) g.lineTo(...at(i / 40, 0)); g.lineTo(0, 0); g.stroke();
  g.fillStyle = '#8b8a7c'; for (let i = 1; i < 14; i++) { const [x, y] = at(i / 14, H * 0.035); g.beginPath(); g.arc(x, y, W * 0.007, 0, TAU); g.fill(); }
}
function efcMkShelterCloth() {
  const T = clothBuild([clothRing({
    rings: [[1.47, 0.2, 0.125, 0.1], [1.38, 0.315, 0.195, 0.175], [1.15, 0.33, 0.225, 0.215], [0.82, 0.32, 0.245, 0.245], [0.5, 0.31, 0.255, 0.265]],
    a0: TEMPEST_A[0], a1: TEMPEST_A[1], cu: 17, rv: 14, hem: efcMkHem,
    w: (p, a) => ponchoWeights(p, a), maxD: (p) => 0.02 + Math.max(0, 1.47 - p.y) * 0.75,
    uv: (s, t) => atlasUV('art', 1 - s, t), shade: 0.6,
  })]);
  T.noIn = 0.06; // it never swings through his back on a quick turn (the storm cloak could, and stay there)
  return T;
}

SKINS.marksman = {
  name: 'Marksman', role: 'Rooftop sniper, GPNVG-18', seed: 733, sym: 'X', efcBot: true,
  camo: { style: 'poly', base: '#2c3038', soft: ['#353a44', '#23262d', '#3a414c'], mid: ['#4a5362', '#1c1e24', '#636c7a'], n: [46, 38, 24], branch: ['#181a1f'], hi: '#8d96a3' },
  gear: { vest: '#1b1d22', pouch: '#23262c', glove: '#181a1e', boot: '#1e2025', sole: '#101114', belt: '#22252b', poly: '#17191d', cup: '#1e2026', knee: '#24272e', knit: '#15171b',
    mask: '#131518', lens: '#0c0e10', patch: '#22252b', symc: '#cfd6de', plate: '#282c34', navy: '#222836', nvg: '#191c20', nvgMetal: '#32373f', glowc: '#d80008' },
  parts: { hood: true, mask: 'fab', glasses: false, pouches: 'sn' },
  tone: [[1.35, 1.35, 1.38], [0.5, 0.5, 0.52]], model: efcMarksmanModel, ...(EFC_MK_CLOAK === 'storm' ? { art: tempestArt, cloth: tempestCloth } : { art: efcMkShelterArt, cloth: efcMkShelterCloth }), neon: 1.45, bulk: EFC_BULK_HEAVY,
};
