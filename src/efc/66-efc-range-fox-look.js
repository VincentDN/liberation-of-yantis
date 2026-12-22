/* Kaiser Cat's look on the Tutorial & Firing Range (ROADMAP S31; Vincent's 11 Dec design was a green kitsune fox mask, knitted neck
   wrap and militia fatigues; on 22 Dec Neuralfox became Kaiser Cat, so the mask is now a cat's: short muzzle, wide low ears, whiskers,
   tabby stripes on the brow), and the small props of the two range characters: the mask (low-poly, flat-shaded vertex colours, no texture),
   the speech bubble with its "!" over his head, Grey's cigarette with its ember, and the smoke. Everything is built in code; the
   bodies are militia looks of the operator lane (93-efc-loya-cosmetics.js), worn as they are. */
const EFC_FOX_LOOK = {
  // militia looks: 'loya~' + bandana, shirt, trousers, hat, then neck, face, backpack (indices in EFC_LOYA_COSMETICS)
  fox: { bandana: 'none', shirt: 'work-olive', pants: 'surplus-green', hat: 'none', neck: 'scarf-charcoal', face: 'parametric', backpack: 'rucksack-olive' },
  grey: { bandana: 'none', shirt: 'denim', pants: 'khaki', hat: 'beanie', neck: 'gaiter-black', face: 'tripo-remodel', backpack: 'rucksack-charcoal' },
  mask: { green: '#64924a', greenDark: '#4d7539', gold: '#e6b94a', eye: '#121410', nose: '#181814', mouth: '#5e1c16' },
};

/* ---------- The cat mask, in the head bone's frame (x right, y up, the face towards -z; the head's front is at z -0.09) ---------- */
function efcFoxMaskGeo() {
  const C = EFC_FOX_LOOK.mask, col = (h) => new THREE.Color(h).convertSRGBToLinear(), N = 32, P = [], K = [];
  const snout = (u, v) => Math.max(0, 1 - (u / 0.3) ** 2 - ((v + 0.36) / 0.34) ** 2); // a cat's short muzzle (the fox's was 0.4 x 0.5)
  const pt = (u, v) => {
    const b = snout(u, v), w = 1 - 0.16 * Math.max(0, -v) ** 1.6; // a rounder chin than the fox's (0.32)
    const z = -0.112 + 0.072 * u * u + 0.022 * v * v - 0.02 * b ** 0.85 - 0.012 * Math.exp(-(((v - 0.26) / 0.12) ** 2)) * (1 - u * u);
    return [0.09 * u * w, 0.004 + 0.118 * v - 0.004 * b * Math.max(0, -v - 0.2), z];
  };
  // colour of a facet by where it sits on the mask (u, v at its centre)
  const paint = (u, v) => {
    const a = Math.abs(u), slant = v - 0.12 - 0.28 * (a - 0.42);
    if (((a - 0.4) / 0.22) ** 2 + (slant / 0.085) ** 2 < 1) return C.eye;
    if (((a - 0.4) / 0.28) ** 2 + ((slant - 0.02) / 0.13) ** 2 < 1) return C.gold; // gold rims round the eyes
    if (v < -0.2 && v > -0.34 && a < 0.12 * (v + 0.34) / 0.14) return C.nose; // small nose, point down
    if (a < 0.03 && v <= -0.34 && v > -0.46) return C.nose; // the line down to the mouth
    if (v < -0.46 && v > -0.54 && a < 0.2 && Math.abs(v + 0.5 - 0.12 * a) < 0.03) return C.mouth;
    if (v > 0.4 && v < 0.7 - 0.6 * a && (a < 0.035 || Math.abs(a - 0.16) < 0.035)) return C.gold; // tabby stripes on the brow
    if (v > 0.22 && v < 0.32 && a > 0.22 && a < 0.72) return C.gold; // brows sweeping up to the ears
    if (a > 0.26 && a < 0.97) for (const k of [-0.24, -0.34, -0.44]) if (Math.abs(v - k - 0.3 * (k + 0.34) * (a - 0.26) / 0.6) < 0.026) return C.gold; // three whiskers a side
    return a > 0.8 || v < -0.85 ? C.greenDark : C.green;
  };
  const tri = (a, b, c, h) => { P.push(...a, ...b, ...c); const k = col(h); for (let i = 0; i < 3; i++) K.push(k.r, k.g, k.b); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u0 = -1 + (2 * i) / N, u1 = u0 + 2 / N, v0 = -1 + (2 * j) / N, v1 = v0 + 2 / N, h = paint((u0 + u1) / 2, (v0 + v1) / 2);
    tri(pt(u0, v0), pt(u1, v1), pt(u1, v0), h); tri(pt(u0, v0), pt(u0, v1), pt(u1, v1), h);
  }
  // the ears: a green pyramid each, a gold inner face towards the front; a cat's are wider and lower than the fox's were
  for (const s of [-1, 1]) {
    const f = (x, y, z) => [s * x, y, z], A = f(0.022, 0.105, -0.085), B = f(0.094, 0.07, -0.06), Cb = f(0.062, 0.108, -0.02), T = f(0.088, 0.172, -0.068);
    const o = s < 0 ? (a, b, c, h) => tri(a, c, b, h) : tri; // keep the facets facing out on both sides
    o(A, T, B, C.green); o(B, T, Cb, C.greenDark); o(Cb, T, A, C.greenDark); o(A, B, Cb, C.greenDark);
    const m = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k), F = (p) => [p[0], p[1], p[2] - 0.004];
    o(F(m(A, T, 0.18)), F(m(T, A, 0.12)), F(m(B, T, 0.18)), C.gold);
  }
  // gold tassels on cords at the sides
  for (const s of [-1, 1]) {
    const x = s * 0.093, z = -0.045;
    tri([x, 0.0, z - 0.005], [x, -0.05, z], [x, 0.0, z + 0.005], C.gold);
    tri([x - 0.008, -0.05, z], [x + 0.008, -0.05, z], [x, -0.09, z - 0.006], C.gold);
    tri([x + 0.008, -0.05, z], [x - 0.008, -0.05, z], [x, -0.09, z + 0.006], C.gold);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  g.computeVertexNormals();
  return g;
}
function efcFoxMask() {
  const m = new THREE.Mesh(efcFoxMaskGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide }));
  m.castShadow = true; m.name = 'Kaiser Cat mask';
  return m;
}

/* ---------- Speech bubble: a white bubble with a tail and a dark "!" (or "..." once he has talked), a sprite that faces the camera ---------- */
function efcFoxBubbleTex(text) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f2eee3';
  g.beginPath(); g.roundRect(14, 10, 100, 82, 22); g.fill();
  g.beginPath(); g.moveTo(52, 88); g.lineTo(64, 116); g.lineTo(78, 88); g.closePath(); g.fill();
  g.fillStyle = '#181b14'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = text === '!' ? '700 64px Inter, system-ui, sans-serif' : '700 44px Inter, system-ui, sans-serif';
  g.fillText(text, 64, text === '!' ? 54 : 46);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  return t;
}
function efcFoxBubble() {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: efcFoxBubbleTex('!'), transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.set(0.3, 0.3, 1); s.name = 'Kaiser Cat bubble'; s.userData.text = '!';
  return s;
}
function efcFoxBubbleText(s, text) {
  if (!s || s.userData.text === text) return;
  s.material.map.dispose(); s.material.map = efcFoxBubbleTex(text); s.material.needsUpdate = true; s.userData.text = text;
}

/* ---------- Grey's cigarette: a white paper tube, a tan filter and an ember that glows on each draw ---------- */
function efcFoxCigarette() {
  const g = new THREE.Group(); g.name = 'Grey cigarette';
  const paper = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.07, 6), new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.8 }));
  paper.position.y = 0.017;
  const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.0057, 0.0057, 0.022, 6), new THREE.MeshStandardMaterial({ color: 0xb8864a, roughness: 0.8 }));
  filter.position.y = -0.029;
  const ember = new THREE.Mesh(new THREE.CylinderGeometry(0.0056, 0.0056, 0.007, 6), new THREE.MeshStandardMaterial({ color: 0x3a1a10, emissive: 0xff5a1a, emissiveIntensity: 1.2 }));
  ember.position.y = 0.055;
  g.add(paper, filter, ember); g.userData.ember = ember;
  return g;
}

/* ---------- Smoke: a small pool of soft grey sprites that rise, spread and fade ---------- */
let EFC_FOX_SMOKE_TEX = null;
function efcFoxSmokeTex() {
  if (EFC_FOX_SMOKE_TEX) return EFC_FOX_SMOKE_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  r.addColorStop(0, 'rgba(225,225,220,0.9)'); r.addColorStop(0.5, 'rgba(210,210,205,0.35)'); r.addColorStop(1, 'rgba(200,200,195,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return (EFC_FOX_SMOKE_TEX = new THREE.CanvasTexture(c));
}
function efcFoxSmoke(n = 14) {
  const grp = new THREE.Group(); grp.name = 'Grey smoke'; grp.userData.puffs = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: efcFoxSmokeTex(), transparent: true, depthWrite: false, opacity: 0 }));
    s.visible = false; grp.add(s); grp.userData.puffs.push({ s, t: 0, life: 0, v: new V3(), a: 0, r0: 0, r1: 0 });
  }
  return grp;
}
/* One puff from p, drifting at v (m/s), alpha a, radius r0 to r1 over life seconds */
function efcFoxPuff(grp, p, v, a, r0, r1, life) {
  const P = grp.userData.puffs.find((q) => q.t >= q.life) || grp.userData.puffs[0];
  P.s.position.copy(p); P.v.copy(v); P.a = a; P.r0 = r0; P.r1 = r1; P.t = 0; P.life = life; P.s.visible = true;
}
function efcFoxSmokeStep(grp, dt) {
  for (const P of grp.userData.puffs) {
    if (P.t >= P.life) { P.s.visible = false; continue; }
    P.t += dt; const k = Math.min(1, P.t / P.life);
    P.s.position.addScaledVector(P.v, dt); P.v.multiplyScalar(1 - 0.9 * dt); P.v.y += 0.05 * dt;
    const r = P.r0 + (P.r1 - P.r0) * Math.sqrt(k); P.s.scale.set(r, r, 1);
    P.s.material.opacity = P.a * Math.min(1, P.t / 0.15) * (1 - k);
  }
}
