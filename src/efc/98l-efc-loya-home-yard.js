/* LoYa: what you did shows in the camp's yard (98i, GREATEST.md W16), all read from the campaign save, nothing counted or explained:
   - the guns the band holds stand in a rack in front of the lodge, each as the model you brought home most of its kind (c.stash, c.arms);
     promotions take them away, a lost camp takes half, and then the rack shows it;
   - every place you freed hangs its green cloth with its name on the line you walk in under; retaken, the cloth is gone;
   - the bread on the table is what the villages can still spare this week (territory.js, provisions): a loaf for two meals.
   The rack, the table and the line's pole are built with the map (so they are lit and solid); what is on them is placed here. */
const EFC_YARD = {
  rack: { x: 15.3, z: 25.1, w: 3.3, step: 0.27, max: 12 },
  table: { x: 13.5, z: 16.3, yaw: 0.35, h: 0.8, max: 14 },
  line: { a: [5.2, 24.2, 3.62], b: [6.5, 14.2, 3.5], sag: 0.35, w: 1.16, h: 0.72, step: 1.36 }, // x, z, m above the yard; a: the lamp post
  // the island's settlements (island/map/island.js; test-loya-home.mjs compares them): the name their own people use, and who held them first
  places: { kastro: ['Yantov', 'invader'], 'agia-marina': ['Marezha', 'invader'], 'fort-orion': ['Ghoravi', 'invader'], myrtia: ['Myrtia', 'invader'], pelekas: ['Velekha', 'neutral'], korfos: ['Khorava', 'neutral'], lithia: ['Lithia', 'resistance'], vrisi: ['Vrisi', 'resistance'] },
  // a kind of gun (island/band/troops.js GEAR) without a noted model: the game's own (island/loya/standard.js KINDS). The launchers have no model that stands in a rack
  kinds: { ak74: 'w_ak47', ak74m: 'w_ak74m', ak15k: 'w_ak15k', smg: 'w_mp5', shotgun: 'w_rem870', rpk: 'w_rpk', hunting: 'w_mosin', svd: 'w_svd', mk14: 'w_mk14', pkm: 'w_pkm' },
  guns: [], cloths: [], loaves: 0,
};

/* ---------- Built with the map ---------- */
const efcYardBuild0 = efcElYard;
efcElYard = function () {
  efcYardBuild0(); if (!EFC_HOME.built) return;
  const K = EFC_YARD.rack; efcYardBuild(3.6);
  DECOR.place(PF.hangLamp(false, 0.2), K.x, 3.6 + 2.42, K.z + 0.75, 0); // under the gallery's edge, over the guns
};
/* The rack, the table and the line's poles on a yard at height y, and the light over the guns (every site, 98m) */
function efcYardBuild(y) {
  const M = DECOR, K = EFC_YARD.rack, T = EFC_YARD.table, L = EFC_YARD.line, w = K.w / 2 + 0.12;
  efcElAt(K.x, y, K.z, 0, (M) => {
    M.color([0.56, 0.43, 0.31]);
    for (const s of [-1, 1]) { M.boxB('wood', s * w - 0.05, s * w + 0.05, 0, 1.06, -0.05, 0.05, { bevel: 0.01 }); M.boxB('wood', s * w - 0.05, s * w + 0.05, 0, 0.09, -0.4, 0.4, { bevel: 0.01 }); }
    M.boxB('wood', -w, w, 0.8, 0.88, -0.03, 0.03, { bevel: 0.01 }); M.boxB('wood', -w, w, 0.09, 0.13, -0.32, -0.08, { bevel: 0.01 }); M.boxB('wood', -w, w, 0.13, 0.17, -0.34, -0.31);
    M.col(-w, w, 0, 1.1, -0.36, 0.1, 'wood');
  });
  M.lamp(K.x, y + 2.0, K.z - 0.3, [1, 0.72, 0.42], K.lit || 0.9, 4);
  M.place(PF.table(), T.x, y, T.z, T.yaw); efcDoBuild(y); efcDayTarp(y); // over the fire when it rains (98m3)
  for (const P of L.own ? [L.a, L.b] : [L.b]) efcElPost(P[0], P[1], y - 0.3, y + P[2] + 0.12, 0.07);
}

/* ---------- What the save says ---------- */
/* The guns to show, as game items: every kind the band holds at least once, then by number */
function efcYardGuns(c) {
  const Y = EFC_YARD, S = c && c.stash && typeof c.stash === 'object' ? c.stash : {}, models = c && c.arms && c.arms.models && typeof c.arms.models === 'object' ? c.arms.models : {};
  const L = Object.keys(Y.kinds).filter((k) => S[k] >= 1).map((k) => {
    const own = Object.entries(models).filter(([id, m]) => m && m.kind === k && m.n > 0 && (efcItemDef(id) || {}).kind === 'weapon').sort((a, b) => b[1].n - a[1].n).flatMap(([id, m]) => Array(Math.min(Y.rack.max, m.n)).fill(id));
    return { ids: own.length ? own : [Y.kinds[k]], n: Math.floor(S[k]), show: 1 };
  });
  L.sort((a, b) => b.n - a.n); L.length = Math.min(L.length, Y.rack.max);
  for (let left = Y.rack.max - L.length; left > 0; left--) { const k = L.filter((q) => q.show < q.n).sort((a, b) => a.show / a.n - b.show / b.n)[0]; if (!k) break; k.show++; }
  return L.flatMap((k) => Array.from({ length: k.show }, (_, i) => k.ids[Math.min(i, k.ids.length - 1)]));
}
function efcYardOwner(c, id) { const s = c && c.world && c.world.settlements && c.world.settlements[id]; return (s && s.owner) || EFC_YARD.places[id][1]; }
/* The places you freed, by the name their own people use */
function efcYardFreed(c) { return Object.entries(EFC_YARD.places).filter(([id, p]) => p[1] !== 'resistance' && efcYardOwner(c, id) === 'resistance').map(([, p]) => p[0]); }
/* Meals left this week in every place that feeds the band: only read here, the island counts them before you walk in (walk-camp.js; W15: how many follows the place's mood). 4 is a place that has not been counted */
function efcYardMeals(c) {
  const week = Math.floor(((c && c.world && c.world.clock && c.world.clock.day || 1) - 1) / 7); let n = 0;
  for (const id of Object.keys(EFC_YARD.places)) {
    const o = efcYardOwner(c, id), s = c && c.world && c.world.settlements && c.world.settlements[id], P = s && s.provisions; if (o === 'invader') continue;
    n += P && P.week === week ? Math.max(0, +P.food || 0) : o === 'resistance' ? 4 : 0;
  }
  return n;
}

/* ---------- Placing it ---------- */
/* A gun upright against the rail, its side half turned to the yard */
function efcYardGun(id, x, y, z, grp) {
  const W = efcOneWorldGun(efcItemDef(id).weapon.wkey), g = W.group, mz = W.muzzle, ax = Math.abs(mz.x) > Math.abs(mz.z) ? new V3(Math.sign(mz.x), 0, 0) : new V3(0, 0, Math.sign(mz.z) || -1);
  g.traverse((m) => { m.userData.efcShared = true; }); // the geometry and materials belong to every gun of its kind
  const turn = new THREE.Group(), lean = new THREE.Group(); g.quaternion.setFromUnitVectors(ax, UP);
  const top = new V3(0, 1, 0).applyQuaternion(g.quaternion); turn.rotation.y = angDiff(Math.atan2(top.x, top.z), 1.95); // the sights to the right and a little back
  turn.add(g); lean.add(turn); lean.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(lean, true); g.position.sub(turn.worldToLocal(new V3((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2)));
  lean.position.set(x, y + 0.135, z - 0.2); lean.rotation.x = 0.16; setGunLod(g, true); grp.add(lean); EFC_YARD.guns.push({ id, g, p: lean.position, hi: true });
}
/* A cloth's face: its place's name painted on by hand, the size the longest line allows */
function efcYardClothTex(name) {
  const L = EFC_YARD.line, W = 512, H = Math.round(W * L.h / L.w), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = rngOf(name.length * 31 + name.charCodeAt(0));
  g.fillStyle = '#0f4a38'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? 'rgba(8,34,22,.07)' : 'rgba(120,190,140,.05)'; g.fillRect(R.range(-60, W), 0, R.range(6, 50), H); }
  g.fillStyle = 'rgba(8,30,20,.45)'; g.fillRect(0, H - 12, W, 3); g.fillRect(0, 12, W, 3);
  const T = [...name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')], s = Math.min(11, (W - 130) / (T.length * 6 - 1)), x = (W - (T.length * 6 - 1) * s) / 2, y = (H - 7 * s) / 2; g.lineCap = g.lineJoin = 'round'; g.lineWidth = s * 1.05; g.strokeStyle = g.fillStyle = '#b9b294';
  T.forEach((ch, i) => { const rows = efcGlyphOf(ch, 'l'); if (rows) efcGlyphDraw(g, rows, x + i * 6 * s, y, s, 7 + i * 131); });
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
}
function efcYardLine(names, y, grp) {
  const L = EFC_YARD.line, a = new V3(L.a[0], y + L.a[2], L.a[1]), b = new V3(L.b[0], y + L.b[2], L.b[1]), len = a.distanceTo(b), at = (t) => { const p = a.clone().lerp(b, t); p.y -= L.sag * 4 * t * (1 - t); return p; };
  const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => at(i / 12))), 24, 0.011, 4), efcHomeMat(0x8a7a5c)); rope.castShadow = true; grp.add(rope);
  const yaw = Math.atan2(-(b.z - a.z), b.x - a.x);
  names.forEach((name, i) => {
    const o = new THREE.Group(), R = rngOf(i * 53 + 5), hem = Array.from({ length: 9 }, () => R.range(-0.05, 0.03)), tilt = R.range(-0.04, 0.04);
    // tied at its two corners: the top edge hangs between them, the hem is uneven, the folds grow downwards
    const side = (s) => {
      const geo = new THREE.PlaneGeometry(L.w, L.h, 8, 4), P = geo.attributes.position;
      for (let k = 0; k < P.count; k++) {
        const x = P.getX(k) * s, u = x / L.w + 0.5, d = 0.5 - P.getY(k) / L.h; // x along the line, u and d from 0 to 1
        P.setXYZ(k, P.getX(k) * (1 - 0.07 * d), -d * L.h - 0.1 * 4 * u * (1 - u) * (1 - 0.6 * d) + d * (hem[Math.round(u * 8)] + tilt * (u - 0.5) * 2), s * (0.012 + 0.05 * d) * Math.sin(x * 9 + i * 2));
      }
      geo.computeVertexNormals(); return geo;
    };
    const geo = side(1), back = side(-1); // the same cloth from behind, the name the right way round
    const mat = new THREE.MeshStandardMaterial({ map: efcYardClothTex(name), roughness: 0.95 }), f = new THREE.Mesh(geo, mat), r = new THREE.Mesh(back, mat); r.rotation.y = Math.PI; f.castShadow = true; f.receiveShadow = r.receiveShadow = true;
    o.position.copy(at(0.5 + (i - (names.length - 1) / 2) * L.step / len)); o.rotation.set(0, yaw, 0, 'YXZ'); o.add(f, r); o.userData.name = name; grp.add(o); EFC_YARD.cloths.push(o);
  });
}
function efcYardBread(n, y, grp) {
  const T = EFC_YARD.table, o = new THREE.Group(), R = rngOf(41), add = (geo, mat, x, h, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, T.h + h, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; o.add(m); return m; };
  o.position.set(T.x, y, T.z); o.rotation.y = T.yaw; grp.add(o);
  add(new THREE.BoxGeometry(1.66, 0.006, 0.62), efcHomeMat(0x9c968a), 0, 0.004, 0); add(new THREE.BoxGeometry(0.24, 0.004, 0.034), efcHomeMat(0xb9bcc0, { metalness: 0.7, roughness: 0.35 }), 0.62, 0.012, -0.38, 0.4); add(new THREE.BoxGeometry(0.12, 0.018, 0.028), efcHomeMat(0x3a2618), 0.455, 0.016, -0.31, 0.4); // linen and a knife
  const loaf = new THREE.SphereGeometry(0.115, 9, 6), crust = [0x7a6248, 0x6c543c, 0x86704f].map((h) => efcHomeMat(h, { roughness: 1 })), cut = efcHomeMat(0x9c8a6c, { roughness: 1 }), P = loaf.attributes.position;
  for (let i = 0; i < P.count; i++) P.setY(i, Math.max(-0.035, P.getY(i) * 0.56)); loaf.computeVertexNormals();
  for (let i = 0; i < n; i++) {
    const c = i % 7, x = (c - 3) * 0.235 + R.range(-0.015, 0.015), z = (i < 7 ? 0.13 : -0.13) + R.range(-0.02, 0.02), m = add(loaf, crust[i % 3], x, 0.042, z, R.range(0, TAU)); m.scale.set(1, R.range(0.92, 1.12), 0.94);
    for (const s of [-1, 1]) { const k = add(new THREE.BoxGeometry(0.012, 0.012, 0.07), cut, x + s * 0.026 * Math.cos(m.rotation.y), 0.042 + 0.055 * m.scale.y, z - s * 0.026 * Math.sin(m.rotation.y), m.rotation.y); k.castShadow = false; } // two cuts across the top
  }
  EFC_YARD.loaves = n;
}
function efcYardPlace(c, grp) {
  const Y = EFC_YARD, K = Y.rack; Y.guns = []; Y.cloths = []; Y.loaves = 0;
  const y = gy0(K.x, K.z - 1), G = efcYardGuns(c), freed = efcYardFreed(c);
  G.forEach((id, i) => efcYardGun(id, K.x + (i - (G.length - 1) / 2) * K.step, y, K.z, grp));
  if (freed.length) efcYardLine(freed, y, grp);
  efcYardBread(Math.min(Y.table.max, Math.ceil(efcYardMeals(c) / 2)), y, grp); efcDoPlace(c, grp); // and the map on its table (98m5)
}
function efcYardStep() {
  const Y = EFC_YARD, me = PL.ent.pos, t = efcFoxStill() ? 0 : EFC_HOME.t;
  for (const q of Y.guns) { const hi = q.p.distanceTo(me) < 9; if (hi !== q.hi) { q.hi = hi; setGunLod(q.g, hi); } }
  Y.cloths.forEach((o, i) => { o.rotation.x = 0.07 * Math.sin(t * 0.9 + i * 0.8) + 0.03 * Math.sin(t * 2.3 + i * 1.7); }); // a little evening wind
}
