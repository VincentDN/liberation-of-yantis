/* Elatos ridge, the building kit: the summer fir atlas, the materials, log and stone houses with real rooms, stairs, rocks with
   collision, log piles and the furniture. Everything is drawn with the engine's own maker, wall, roof and winter prefabs (02a, 02d, 02i);
   what is new here only stands at any height (the winter kit draws from y = 0) and carries no snow. Coordinates are the map's. */
const EFC_EL_SURFACES = ['ripple', 'barkw', 'logend', 'slate', 'rust', 'boards'];
const EFC_EL_TINT = {
  log: [0.62, 0.47, 0.34], logOld: [0.5, 0.42, 0.35], board: [0.7, 0.55, 0.4], floor: [0.92, 0.75, 0.58], beam: [0.56, 0.43, 0.32],
  shingle: [0.42, 0.38, 0.34], stone: [0.7, 0.67, 0.61], shutter: [0.24, 0.34, 0.25], occ: [0.3, 0.33, 0.28], red: [0.55, 0.1, 0.08], drab: [0.38, 0.4, 0.3],
};

/* ---------- Atlas and materials ---------- */
/* Firs without snow, in the regions of the winter atlas (CONIF, 02i-hiver.js) so PF.spruce and farTree draw with them: two branches, a
   whole tree for the far slopes and a juniper bush. Alpha cut-out, 1024 px, drawn at loading */
function efcElConiferAtlas() {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), R = rngOf(5113);
  const needle = (k = 0) => `hsl(${78 + R() * 34},${20 + R() * 14}%,${19 + k * 11 + R() * 13}%)`;
  g.lineCap = 'round';
  const branch = (x0, W, H, thin) => {
    const cx = x0 + W / 2, base = H - 8, tip = 10, twigs = [];
    g.strokeStyle = 'hsl(26,28%,20%)'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(cx, base); g.quadraticCurveTo(cx + 10, (base + tip) / 2, cx, tip); g.stroke();
    for (let i = 0; i < 26; i++) {
      const t = (i + 0.5) / 26, y = lerp(base, tip, t), len = W * 0.46 * Math.sin(Math.min(1, t * 1.15 + 0.08) * Math.PI) * (0.72 + R() * 0.32) * thin;
      for (const s of [-1, 1]) {
        const a = -Math.PI / 2 + s * (0.85 + R() * 0.25), ex = cx + Math.cos(a) * len, ey = y + Math.sin(a) * len * 0.55;
        twigs.push([cx, y, ex, ey, t]); g.strokeStyle = 'hsl(26,25%,20%)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx, y); g.lineTo(ex, ey); g.stroke();
      }
    }
    for (const [ax, ay, bx, by, tt] of twigs) for (let k = 0; k < 28; k++) {
      const t = k / 28, px = lerp(ax, bx, t), py = lerp(ay, by, t), dx = bx - ax, dy = by - ay, l = hyp(dx, dy) || 1;
      for (const s of [-1, 1]) {
        const nx = (-dy / l) * s, ny = (dx / l) * s, L = 10 + R() * 8 - t * 3;
        g.strokeStyle = needle(t * 0.7 + tt * 0.35); g.lineWidth = 2 + R() * 1.3; // young shoots at the tips are paler
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + (nx * 0.8 + (dx / l) * 0.6) * L, py + (ny * 0.8 + (dy / l) * 0.6) * L); g.stroke();
      }
    }
  };
  branch(0, 512, 512, 1); branch(512, 512, 512, 0.86);
  { // the whole tree: drooping tiers, ragged edges, paler towards the light
    const cx = 256, top = 522, bot = 1012;
    g.fillStyle = 'hsl(26,28%,17%)'; g.fillRect(cx - 8, bot - 80, 16, 80);
    for (let i = 0; i < 15; i++) {
      const t = i / 14, y = lerp(bot - 46, top + 26, t), w = lerp(200, 16, Math.pow(t, 0.85)) * (0.88 + R() * 0.2), hh = lerp(66, 30, t);
      g.fillStyle = `hsl(${88 + R() * 22},${22 + R() * 9}%,${15 + t * 6 + R() * 5}%)`;
      g.beginPath(); g.moveTo(cx, y - hh * 1.7); g.quadraticCurveTo(cx + w * 0.55, y - hh * 0.35, cx + w, y + hh * 0.2);
      for (let k = 1; k <= 14; k++) g.lineTo(cx + w - (k / 14) * w * 2, y + hh * (k % 2 ? -0.12 : 0.24) + R() * 7);
      g.quadraticCurveTo(cx - w * 0.55, y - hh * 0.35, cx, y - hh * 1.7); g.fill();
      for (let k = 0; k < 46; k++) { const u = R() * 2 - 1; g.strokeStyle = needle(0.5); g.lineWidth = 2; const px = cx + u * w * 0.86, py = y - hh * (1 - Math.abs(u)) * R() * 1.1 + 4; g.beginPath(); g.moveTo(px, py); g.lineTo(px + u * 12, py + 8 + R() * 8); g.stroke(); }
    }
  }
  for (let i = 0; i < 2600; i++) { // juniper
    const a = R() * TAU, d = Math.sqrt(R()), x = 768 + Math.cos(a) * d * 215, y = 820 + Math.sin(a) * d * 165, up = -Math.PI / 2 + (x - 768) / 260 + (R() - 0.5) * 0.9, L = 14 + R() * 20;
    g.strokeStyle = needle(clamp((880 - y) / 260, 0, 1)); g.lineWidth = 2.5 + R() * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(up) * L, y + Math.sin(up) * L); g.stroke();
  }
  g.fillStyle = 'hsl(110,28%,12%)'; g.beginPath(); g.ellipse(768, 900, 150, 105, 0, 0, TAU); g.fill();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; t.flipY = false;
  return { map: t, normal: null };
}
function efcElKit() { floraKit(); TEX.conifer = efcElConiferAtlas(); if (!TEX.humus) TEX.humus = TEX.dirt; if (!TEX.lawn) TEX.lawn = TEX.dirt; if (!TEX.drystone) TEX.drystone = TEX.stone; }
function efcElMaterials(M) {
  M('rock', { tex: 'rock', grime: 0.5, macro: 0.55, dust: 0.05, pom: 0.03 });
  M('boards', { tex: 'boards', grime: 0.9, streak: 0.5, macro: 0.25 });
  M('bark', { tex: 'barkw', macro: 0.25, grime: 0.4, color: [1.9, 1.62, 1.36] });
  M('slate', { tex: 'slate', env: 0.5, macro: 0.35, grime: 0.4 });
  M('rust', { tex: 'rust', metal: 0.75, ma: true, env: 0.55, macro: 0.25, grime: 0.6, streak: 0.4 });
  M('logend', { tex: 'logend', macro: 0.15 });
  M('drystone', { tex: 'drystone', grime: 0.5, dust: 0.05, macro: 0.35, pom: 0.04 });
  efcElForestMaterials(M);
}
/* What the firs, ferns and moss are made of (the forest road, 94g, plants them too) */
function efcElForestMaterials(M) {
  M('mulch', { tex: 'humus', rough: 0.98, macro: 0.3, env: 0.3 });
  M('conifer', { tex: 'conifer', cut: 0.42, rough: 0.88, env: 0.45, macro: 0.3, scale: 1, noNormal: true }); makeWind(MAT.conifer, WIND_AMP.conifer, { cards: true });
  M('leafA', { tex: 'leafA', cut: 0.4, rough: 0.82, env: 0.2, macro: 0.18, scale: 1, noNormal: true, color: [0.62, 0.72, 0.5] });
  M('leafB', { tex: 'leafB', cut: 0.4, rough: 0.85, env: 0.2, macro: 0.18, scale: 1, noNormal: true, color: [0.7, 0.76, 0.56] });
  for (const k of ['leafA', 'leafB']) { makeLiving(MAT[k], true); MAT[k].alphaToCoverage = true; }
}

/* ---------- Rocks ---------- */
/* Boulder with collision (small ones in the lighter shape), sunk to the lowest ground under it: r = [rx, ry, rz], three stepped boxes that follow its shape */
function efcElRock(x, z, r, seed, o = {}) {
  const [rx, ry, rz] = r, rot = o.rot !== undefined ? o.rot : EFC_EL.R() * TAU, y = smY(x, z, Math.min(rx, rz) * 0.75) - ry * (o.sink !== undefined ? o.sink : 0.18), k = EFC_EL.R.range(0.82, 1);
  DECOR.place(PF.boulder(1 + (seed % 6), rx, ry, rz, Math.max(rx, ry, rz) < 1 ? 1 : 0), x, y, z, rot, { tint: [k, k * 0.98, k * 0.93] });
  if (o.col === false) return;
  colShape(x, y, z, rot, [[-0.66 * rx, 0.66 * rx, 0, ry * 0.95, -0.66 * rz, 0.66 * rz], [-0.5 * rx, 0.5 * rx, ry * 0.95, ry * 1.25, -0.5 * rz, 0.5 * rz]], 'concrete');
  EFC_EL.keep.push([x, z, Math.max(rx, rz) * 0.8]);
}
/* Group of boulders: one large, a few against it */
function efcElRocks(x, z, s, n, seed) {
  const R = EFC_EL.R; efcElRock(x, z, [1.5 * s, 1.15 * s, 1.2 * s], seed);
  for (let i = 1; i < n; i++) { const a = (i / n) * TAU + R.range(-0.4, 0.4), d = s * R.range(1.3, 1.9), k = s * R.range(0.4, 0.75); efcElRock(x + Math.cos(a) * d, z + Math.sin(a) * d, [k * 1.3, k * 0.9, k], seed + i); }
}

/* PF.spruce (02i-hiver.js) for a whole forest: same trunk, crown and sway, a third fewer whorls and wider branches, so 400 of them
   cost the graphics card what 230 did. A branch is two crossed cards; one wider card in the top of a tall tree, which is never seen from near, and in
   the whole of a far one (nobody comes closer than 12 m) */
PF.efcElFir = (h = 9, seed = 1, base = 0, far = false) => prefab(`efcElFir${h}_${seed}${base ? '_' + base : ''}${far ? '_far' : ''}`, (M) => {
  const R = rngOf(seed * 31 + 7), r0 = 0.1 + h * 0.017;
  M.swFn = swCrown(0, 0, 0, h, h * 0.28, 0.75); // branch tips and top sway (02md-vent.js)
  M.color([0.62, 0.55, 0.48]).local(1);
  M.aoFn = (x, y) => lerp(0.5, 1, smoothstep(0, 1.4, y));
  M.cyl('bark', r0, h, 7, { r1: 0.025, caps: '', uR: 0.6 });
  M.aoFn = null;
  const y0r = 0.9 + R() * 0.6, y0 = base || y0r, n = Math.max(6, Math.round((h - y0) / 0.7));
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), y = lerp(y0, h - 0.5, t), L = 0.3 + h * 0.3 * Math.pow(1 - t, 1.05) * (0.85 + R() * 0.3);
    const k = t > 0.7 ? 3 : t > 0.35 ? 4 : 5, off = R() * TAU, rt = r0 * (1 - t);
    M.color([R.range(0.88, 1), R.range(0.92, 1.02), R.range(0.9, 1)]);
    for (let j = 0; j < k; j++) {
      const a = off + (j / k) * TAU + (R() - 0.5) * 0.45, ca = Math.cos(a), sa = Math.sin(a), droop = L * R.range(0.25, 0.42);
      const c0 = [ca * rt, y, sa * rt], c1 = [c0[0] + ca * L, y + 0.12 * L - droop, c0[2] + sa * L], one = far || (h > 10 && t > 0.3), hw = (L * 0.42 + 0.1) * (one ? 1.12 : 1);
      for (const roll of one ? [(i + j) % 2 ? 0.32 : -0.32] : [0.5, -0.5]) {
        const px = -sa * Math.cos(roll) * hw, py = Math.sin(roll) * hw, pz = ca * Math.cos(roll) * hw;
        foliageQuad(M, [c0[0] - px, c0[1] - py, c0[2] - pz], [c0[0] + px, c0[1] + py, c0[2] + pz], [c1[0] + px, c1[1] + py, c1[2] + pz], [c1[0] - px, c1[1] - py, c1[2] - pz],
          R() < 0.5 ? CONIF.branch : CONIF.branch2, 0.5, 'conifer');
      }
    }
  }
  for (const a of [0, Math.PI / 2]) {
    const ca = Math.cos(a) * 0.32, sa = Math.sin(a) * 0.32;
    foliageQuad(M, [-ca, h - 0.9, -sa], [ca, h - 0.9, sa], [ca, h + 0.35, sa], [-ca, h + 0.35, -sa], CONIF.branch2, 0.3, 'conifer');
  }
  M.occ(-h * 0.25, h * 0.25, 1.2, h * 0.8, -h * 0.25, h * 0.25, 0.3);
  M.col(-r0, r0, 0, h * 0.8, -r0, r0, 'wood');
});

/* ---------- Houses ---------- */
/* Rounded log courses on the outer face of a wall (wallOpen's dress callback, its own frame), split around the openings, the ends
   crossed at the corners. h0: the wall's foot */
function efcElLogs(M, L, ops, y, h, tint, seed) {
  const R = rngOf(seed), r = 0.155, n = Math.round(h / 0.27), dy = h / n;
  M.local(1); M.aoFn = null;
  for (let j = 0; j < n; j++) {
    const yc = y + dy * (j + 0.5), e = j % 2 ? 0.42 : 0.14, k = R.range(0.84, 1.08); let S = [[-e, L + e]];
    for (const p of ops) if (yc > p.y0 - 0.02 && yc < p.y1 + 0.02) S = S.flatMap((s) => (p.x0 >= s[1] || p.x1 <= s[0] ? [s] : [[s[0], p.x0 - 0.05], [p.x1 + 0.05, s[1]]].filter((q) => q[1] - q[0] > 0.12)));
    M.color(tint.map((v) => v * k)); M.cls = 0;
    for (const s of S) {
      M.save().move(s[0], yc, -0.02).rotZ(-Math.PI / 2); M.cyl('timber', r, s[1] - s[0], 7, { caps: '' }); M.restore();
      for (const [end, sg] of [[s[0], -1], [s[1], 1]]) if (end < 0 || end > L) { M.save().move(end, yc, -0.02).rotZ(-sg * Math.PI / 2); M.color([0.95, 0.88, 0.76]); M.cyl('logend', r, 0.004, 7, { caps: 't', side: false }); M.restore(); M.color(tint.map((v) => v * k)); }
    }
  }
}
/* Window joinery and open shutters on the outer face, door frame of squared beams */
function efcElJoinery(M, ops, o) {
  M.local(1); M.cls = 1; const z = o.log ? 0.14 : 0.03;
  for (const p of ops) {
    const door = p.y1 - p.y0 > 1.7; M.color(o.frame || EFC_EL_TINT.beam);
    for (const x of [p.x0 - 0.06, p.x1 - 0.02]) M.boxB('wood', x, x + 0.08, p.y0, p.y1 + 0.08, -0.12, z + 0.04);
    M.boxB('wood', p.x0 - 0.1, p.x1 + 0.1, p.y1, p.y1 + 0.1, -0.12, z + 0.05);
    if (door) continue;
    M.boxB('wood', p.x0 - 0.12, p.x1 + 0.12, p.y0 - 0.07, p.y0, -0.12, z + 0.12);
    const xm = (p.x0 + p.x1) / 2, ym = (p.y0 + p.y1) / 2; M.boxB('wood', xm - 0.02, xm + 0.02, p.y0, p.y1, -0.03, 0.01); M.boxB('wood', p.x0, p.x1, ym - 0.02, ym + 0.02, -0.03, 0.01);
    if (o.shutters === false) continue;
    const w = (p.x1 - p.x0) / 2; M.color(o.shutter || EFC_EL_TINT.shutter);
    for (const s of [-1, 1]) { const a = s < 0 ? p.x0 - 0.1 - w : p.x1 + 0.1; M.boxB('boards', a, a + w, p.y0 - 0.04, p.y1 + 0.04, z + 0.02, z + 0.06); for (const yy of [p.y0 + 0.12, p.y1 - 0.18]) M.boxB('wood', a + 0.02, a + w - 0.02, yy, yy + 0.08, z + 0.06, z + 0.085); }
  }
}
/* One storey of walls. o: x0, x1, z0, z1, y (floor), h, log (or stone), t (0.3), s / n / w / e: openings of each side, in map
   coordinates along it: [a0, a1] a door, [a0, a1, b0, b1] a window; seed */
function efcElWalls(o) {
  const t = o.t || 0.3, key = o.log ? 'boards' : o.mat || 'stone', tint = o.log ? [1.3, 1.08, 0.84] : o.tint || EFC_EL_TINT.stone;
  const mk = (l) => (l || []).map((q) => (q.length > 2 ? { a0: q[0], a1: q[1], b0: q[2], b1: q[3] } : { a0: q[0], a1: q[1], b0: 0, b1: 2.2 }));
  const side = (axis, fixed, a0, a1, l, out, seed) => wallOpen(key, axis, fixed, t, a0, a1, o.y, o.h, mk(l), { tint, m: o.log ? 'wood' : 'concrete', frames: false, dress: (M, L, lops, sd) => {
    if (sd !== out) return; if (o.log) efcElLogs(M, L, lops, o.y, o.h, o.logTint || EFC_EL_TINT.log, seed); efcElJoinery(M, lops, o);
  } });
  const sd = o.seed || 1;
  side('x', o.z0 + t / 2, o.x0, o.x1, o.s, -1, sd * 4 + 1); side('x', o.z1 - t / 2, o.x0, o.x1, o.n, 1, sd * 4 + 2);
  side('z', o.x0 + t / 2, o.z0 + t, o.z1 - t, o.w, -1, sd * 4 + 3); side('z', o.x1 - t / 2, o.z0 + t, o.z1 - t, o.e, 1, sd * 4 + 4);
}
/* Shelf flattened under a house and its stone footing; returns the floor height (5 cm above the ground) */
function efcElPad(x0, x1, z0, z1, margin = 1) { return reliefFlat((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, { margin }) + 0.05; }
function efcElFloor(x0, x1, z0, z1, y, mat = 'boards', tint = EFC_EL_TINT.floor) { box(mat, x0, x1, y - 0.3, y, z0, z1, { tint, ao: false, m: mat === 'boards' ? 'wood' : 'concrete' }); }
/* Upper floor of boards on beams, with a hole [x0, x1, z0, z1] for the stairs */
function efcElUpper(x0, x1, z0, z1, y, hole) {
  const parts = hole ? [[x0, x1, z0, hole[2]], [x0, x1, hole[3], z1], [x0, hole[0], hole[2], hole[3]], [hole[1], x1, hole[2], hole[3]]] : [[x0, x1, z0, z1]];
  for (const p of parts) if (p[1] - p[0] > 0.05 && p[3] - p[2] > 0.05) box('boards', p[0], p[1], y - 0.14, y, p[2], p[3], { tint: EFC_EL_TINT.floor, ao: false, m: 'wood' });
  const M = DECOR; M.save().color(EFC_EL_TINT.beam).local(1); M.cls = 1;
  for (let x = x0 + 0.8; x < x1 - 0.3; x += 1.5) M.boxB('wood', x - 0.08, x + 0.08, y - 0.34, y - 0.13, z0, hole && x > hole[0] && x < hole[1] ? hole[2] : z1);
  M.restore();
}
/* Straight open wooden stairs (nav ramp and step boxes for bullets, as ramp() in 02-map.js, but from the floor h0) */
function efcElStairs(x0, x1, z0, z1, axis, h0, h1) {
  RAMPS.push({ x0, x1, z0, z1, axis, h0, h1 });
  const M = DECOR, lo = Math.min(h0, h1), rise = Math.abs(h1 - h0), n = Math.round(rise / 0.2), X = axis === 'x', a0 = X ? x0 : z0, len = X ? x1 - x0 : z1 - z0;
  M.save().local(1);
  for (let i = 0; i < n; i++) {
    const p = a0 + (len * i) / n, q = a0 + (len * (i + 1)) / n, h = lerp(h0, h1, (i + 0.5) / n) + rise / n / 2;
    M.color([0.6, 0.47, 0.35]); if (X) M.boxB('wood', p - 0.02, q + 0.02, h - 0.05, h, z0, z1, { bevel: 0.01 }); else M.boxB('wood', x0, x1, h - 0.05, h, p - 0.02, q + 0.02, { bevel: 0.01 });
    if (X) M.col(p, q, h - 0.12, h, z0, z1, 'wood', true); else M.col(x0, x1, h - 0.12, h, p, q, 'wood', true);
  }
  // strings on both sides
  M.color(EFC_EL_TINT.beam); const L = hyp(len, rise), an = Math.atan2(h1 - h0, len);
  for (const s of X ? [z0 + 0.03, z1 - 0.03] : [x0 + 0.03, x1 - 0.03]) { M.save().move(X ? (x0 + x1) / 2 : s, lo + rise / 2 - 0.16, X ? s : (z0 + z1) / 2); if (X) M.rotZ(an); else M.rotX(-an); if (X) M.boxB('wood', -L / 2, L / 2, 0, 0.2, -0.03, 0.03); else M.boxB('wood', -0.03, 0.03, 0, 0.2, -L / 2, L / 2); M.restore(); }
  M.restore();
}
/* Wooden railing with collision, from a to b at height y (axis-aligned); ys: heights at both ends along stairs */
function efcElRail(axis, fixed, a0, a1, y, y2 = y) {
  const M = DECOR, n = Math.max(1, Math.round((a1 - a0) / 1.6)), X = axis === 'x', at = (a, f) => (X ? [a, f] : [f, a]), slope = Math.atan2(y2 - y, a1 - a0), L = hyp(a1 - a0, y2 - y);
  M.save().color(EFC_EL_TINT.beam).local(1);
  for (let i = 0; i <= n; i++) { const t = i / n, [x, z] = at(lerp(a0, a1, t), fixed); M.save().move(x, lerp(y, y2, t), z); M.boxB('wood', -0.05, 0.05, 0, 1.05, -0.05, 0.05); M.restore(); }
  for (const h of [0.4, 0.7, 1.0]) { const [x, z] = at((a0 + a1) / 2, fixed); M.save().move(x, (y + y2) / 2 + h, z); if (!X) M.rotY(-Math.PI / 2); M.rotZ(slope); M.boxB('wood', -L / 2, L / 2, -0.035, 0.035, h > 0.9 ? -0.06 : -0.025, h > 0.9 ? 0.06 : 0.025); M.restore(); }
  M.restore();
  for (let i = 0; i < n * 2; i++) { const p = lerp(a0, a1, i / (n * 2)), q = lerp(a0, a1, (i + 1) / (n * 2)), yy = lerp(y, y2, (i + 0.5) / (n * 2)), c = X ? { x0: p, x1: q, z0: fixed - 0.06, z1: fixed + 0.06 } : { x0: fixed - 0.06, x1: fixed + 0.06, z0: p, z1: q }; COL.push({ ...c, y0: yy - 0.1, y1: yy + 1.05, m: 'wood', ray: false, noRay: true }); }
}
/* Round posts carrying a porch, a gallery or an open hall */
function efcElPost(x, z, y0, y1, r = 0.13) { const M = DECOR; M.save().move(x, y0, z).color(EFC_EL_TINT.logOld).local(1); M.cyl('timber', r, y1 - y0, 8, { caps: '' }); M.col(-r * 0.8, r * 0.8, 0, y1 - y0, -r * 0.8, r * 0.8, 'wood'); M.restore(); }
/* Fieldstone chimney from the ground to y1, outside a wall */
function efcElChimney(x, z, y0, y1, w = 0.9, d = 0.7) {
  const M = DECOR; M.save().color([0.72, 0.68, 0.62]).world(1);
  M.boxB('drystone', x - w / 2, x + w / 2, y0 - 0.4, y0 + 2.4, z - d / 2, z + d / 2); M.boxB('drystone', x - w * 0.36, x + w * 0.36, y0 + 2.4, y1, z - d * 0.36, z + d * 0.36);
  M.color([0.55, 0.53, 0.5]).local(1); M.boxB('stone', x - w * 0.46, x + w * 0.46, y1, y1 + 0.12, z - d * 0.46, z + d * 0.46, { bevel: 0.02 });
  M.col(x - w / 2, x + w / 2, y0 - 0.4, y0 + 2.4, z - d / 2, z + d / 2, 'concrete'); M.col(x - w * 0.36, x + w * 0.36, y0 + 2.4, y1, z - d * 0.36, z + d * 0.36, 'concrete'); M.restore();
}
/* Open door leaf, folded back against the outer wall (no collision). axis: the wall's; dir: the side it swings to along the wall */
function efcElLeaf(axis, fixed, out, a, dir, y, w = 1) {
  const M = DECOR; M.save().color([0.46, 0.35, 0.26]).local(1); M.cls = 1; const p = Math.min(a, a + dir * w), f0 = fixed + out * 0.19, f1 = fixed + out * 0.25, X = axis === 'x', B = (mat, u0, u1, y0, y1, g0, g1) => (X ? M.boxB(mat, u0, u1, y0, y1, Math.min(g0, g1), Math.max(g0, g1)) : M.boxB(mat, Math.min(g0, g1), Math.max(g0, g1), y0, y1, u0, u1));
  B('boards', p, p + w, y + 0.02, y + 2.1, f0, f1); M.color(EFC_EL_TINT.beam); for (const yy of [0.3, 1.7]) B('wood', p + 0.05, p + w - 0.05, y + yy, y + yy + 0.12, f1, f1 + out * 0.03);
  M.restore();
}
function efcElRoof(x0, x1, z0, z1, y, o = {}) {
  const q = Object.assign({ snowT: 0, chimney: false, mat: 'boards', tint: EFC_EL_TINT.shingle, pitch: 0.5, ovE: 0.7, ovG: 0.55, wood: [0.6, 0.47, 0.35] }, o);
  alpineRoof(x0, x1, z0, z1, y, q);
  if (q.open) return;
  // the inside: alpineRoof's gables are drawn from outside only; then the ridge beam, tie beams and king posts of an open roof
  const M = DECOR, X = q.alongX !== undefined ? q.alongX : x1 - x0 >= z1 - z0, span = X ? z1 - z0 : x1 - x0, len = X ? x1 - x0 : z1 - z0, rise = (span / 2) * Math.tan(q.pitch);
  M.save(); if (X) M.move(x0, y, (z0 + z1) / 2); else M.move((x0 + x1) / 2, y, z1).rotY(Math.PI / 2);
  M.color(q.wood).world(1);
  for (const [xx, d] of [[0.03, 1], [len - 0.03, -1]]) M.tri3(q.gable || 'boards', [xx, -0.12, -span / 2], [xx, -0.12, span / 2], [xx, rise, 0], [d, 0, 0]);
  M.color(EFC_EL_TINT.beam).local(1); M.cls = 1; M.boxB('wood', 0, len, rise - 0.28, rise - 0.06, -0.09, 0.09);
  const n = Math.max(2, Math.round(len / 2.6));
  for (let i = 1; i < n; i++) { const x = (len * i) / n; M.boxB('wood', x - 0.08, x + 0.08, -0.06, 0.1, -span / 2 + 0.1, span / 2 - 0.1); M.boxB('wood', x - 0.07, x + 0.07, 0.1, rise - 0.28, -0.07, 0.07); }
  M.cls = 0; M.restore();
}

/* ---------- Timber yard ---------- */
/* Pyramid of logs along z (axis 'x' turns it), on ground flattened under it (the winter kit's logPile, at any height) */
function efcElLogPile(x, z, L, n, r, seed, axis = 'z') {
  const M = DECOR, R = rngOf(seed * 19 + 5), X = axis === 'x', y0 = reliefFlat(x, z, X ? L / 2 : n * r, X ? n * r : L / 2, 0, { margin: 0.5 });
  M.save().move(x, y0, z); if (X) M.rotY(Math.PI / 2); M.local(1);
  for (let cnt = n, y = r; cnt > 0; cnt--, y += r * 1.72) for (let i = 0; i < cnt; i++) {
    const xx = (i - (cnt - 1) / 2) * r * 2.02, rr = r * R.range(0.88, 1.06), len = L * R.range(0.92, 1), dz = R.range(-0.2, 0.2), k = R.range(0.75, 1);
    M.color([k, k * 0.95, k * 0.88]); M.save().move(xx, y, dz - len / 2).rotX(Math.PI / 2).rotY(R() * TAU); M.cyl('bark', rr, len, 9, { caps: '' }); M.restore();
    for (const s of [-1, 1]) { M.save().move(xx, y, dz + (s * len) / 2).rotX((s * Math.PI) / 2); M.cyl('logend', rr, 0.0005, 9, { caps: 't', side: false }); M.restore(); }
  }
  M.color([0.36, 0.3, 0.24]); for (const s of [-1, 1]) for (const dz of [-L * 0.3, L * 0.3]) M.boxB('wood', s * (n * r + 0.05) - 0.06, s * (n * r + 0.05) + 0.06, -0.2, r * 2.4, dz - 0.06, dz + 0.06);
  M.col(-n * r, n * r, -0.2, r * 1.6, -L / 2, L / 2, 'wood'); if (n > 1) M.col(-(n - 1) * r, (n - 1) * r, r * 1.6, r * (1.6 + 1.72 * (n - 1)), -L / 2, L / 2, 'wood');
  M.restore(); EFC_EL.keep.push([x, z, Math.max(L / 2, n * r) + 0.8]);
}
/* Fallen trunk (cover to crouch behind), lying along the ground from (x, z), direction a */
PF.efcElTrunk = (L = 6, r = 0.32, seed = 1) => prefab(`efcElTrunk${L}_${r}_${seed}`, (M) => {
  const R = rngOf(seed * 31 + 3); M.local(1).color([0.62, 0.56, 0.47]);
  M.save().move(-L / 2, r * 0.8, 0).rotZ(-Math.PI / 2); M.cyl('bark', r, L, 9, { r1: r * 0.72, caps: '', uR: 0.6 }); M.restore();
  for (const [s, q] of [[-1, r], [1, r * 0.72]]) { M.save().move((s * L) / 2, r * 0.8, 0).rotZ((-s * Math.PI) / 2); M.color([0.85, 0.76, 0.62]); M.cyl('logend', q, 0.004, 9, { caps: 't', side: false }); M.restore(); }
  M.color([0.5, 0.45, 0.38]); M.cls = 1;
  for (let i = 0; i < 6; i++) { const x = R.range(-L * 0.35, L * 0.48); M.save().move(x, r * 0.9, 0).rotX(R.range(-1.6, 1.6)).rotZ(R.range(-0.5, 0.1)); M.cyl('bark', 0.05, R.range(0.5, 1.1), 5, { r1: 0.015, caps: '' }); M.restore(); }
  M.color([0.55, 0.72, 0.32]); M.surf('mulch', 8, 3, (u, v) => { const a = (v - 0.5) * 1.9, q = r * lerp(1.03, 0.78, u) + 0.02 * Math.sin(u * 17) + 0.015; return [-L * 0.4 + u * L * 0.62, r * 0.8 + Math.cos(a) * q, Math.sin(a) * q]; }, { uL: L * 0.6, vL: r * 2, flipN: true }); // moss
});
function efcElTrunk(x, z, a, L = 6, r = 0.32, seed = 1) {
  const c = Math.cos(a), s = Math.sin(a), ya = gy0(x - (c * L) / 2, z + (s * L) / 2), yb = gy0(x + (c * L) / 2, z - (s * L) / 2), M = DECOR, y = Math.min((ya + yb) / 2, gy0(x, z)) - 0.06;
  M.save().move(x, y, z).rotY(a).rotZ(Math.atan2(yb - ya, L)); M.put(PF.efcElTrunk(L, r, seed)); M.restore();
  const n = Math.ceil(L / 0.8); for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n - 0.5) * L, px = x + c * t, pz = z - s * t, yy = lerp(ya, yb, (i + 0.5) / n); WORLD.col({ x0: px - 0.42, x1: px + 0.42, y0: yy - 0.4, y1: yy + r * 1.65, z0: pz - 0.42, z1: pz + 0.42 }, 'wood', false, false); }
  EFC_EL.keep.push([x - c * L * 0.3, z + s * L * 0.3, 1.3], [x + c * L * 0.3, z - s * L * 0.3, 1.3]);
}
PF.efcElStump = (seed = 1) => prefab('efcElStump' + seed, (M) => {
  const R = rngOf(seed * 7 + 2), r = R.range(0.22, 0.36), h = R.range(0.3, 0.55); M.local(1).color([0.62, 0.55, 0.46]); M.cyl('bark', r * 1.25, h + 0.2, 9, { r1: r, caps: '' });
  M.save().move(0, h + 0.2, 0); M.color([0.88, 0.76, 0.58]); M.cyl('logend', r, 0.002, 9, { caps: 't', side: false }); M.restore();
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + R(), c = Math.cos(a), s = Math.sin(a); M.color([0.55, 0.49, 0.41]); M.tube('bark', 0.07, [[c * r * 0.8, 0.3, s * r * 0.8], [c * r * 1.6, 0.16, s * r * 1.6], [c * r * 2.5, 0.02, s * r * 2.5]], 5); }
  M.col(-r, r, 0, h + 0.2, -r, r, 'wood');
});
/* Post-and-rail fence between two points on the slope, a post every 2 m; rails follow the ground. Low (0.95 m): it slows soldiers only where col is set */
function efcElFence(pts, col = true) {
  const M = DECOR, R = EFC_EL.R;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = hyp(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2));
    for (let k = 0; k < n; k++) {
      const x0 = lerp(ax, bx, k / n), z0 = lerp(az, bz, k / n), x1 = lerp(ax, bx, (k + 1) / n), z1 = lerp(az, bz, (k + 1) / n), y0 = gy0(x0, z0), y1 = gy0(x1, z1), l = hyp(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), sl = Math.atan2(y1 - y0, l);
      M.save().local(1).color([0.5, 0.42, 0.34].map((v) => v * R.range(0.85, 1.1)));
      M.save().move(x0, y0 - 0.2, z0).rotY(a + R.range(-0.2, 0.2)); M.boxB('wood', -0.06, 0.06, 0, 1.3 + R() * 0.08, -0.06, 0.06, { bevel: 0.01 }); M.restore();
      if (R() > 0.06) for (const h of [0.45, 0.92]) { M.save().move(x0, y0 + h, z0).rotY(a).rotZ(sl + R.range(-0.02, 0.02)); M.boxB('wood', 0, l / Math.cos(sl) + 0.05, -0.05, 0.05, 0.05, 0.1, { bevel: 0.01 }); M.restore(); }
      M.restore();
      if (col) { const m = Math.max(1, Math.ceil(l / 0.7)); for (let q = 0; q < m; q++) { const px = lerp(x0, x1, (q + 0.5) / m), pz = lerp(z0, z1, (q + 0.5) / m), yy = gy0(px, pz), e = Math.max(0.08, (Math.abs(x1 - x0) / m) / 2), f = Math.max(0.08, (Math.abs(z1 - z0) / m) / 2); COL.push({ x0: px - e, x1: px + e, y0: yy - 0.2, y1: yy + 0.98, z0: pz - f, z1: pz + f, m: 'wood', ray: false, noRay: true }); } }
    }
  }
}
/* Breastwork of stacked logs held by stakes (the outpost's own cover, 1.15 m): axis-aligned, on the ground at y */
function efcElBreast(axis, fixed, a0, a1, y, seed = 1) {
  const M = DECOR, R = rngOf(seed * 11 + 3), X = axis === 'x', L = a1 - a0, r = 0.15;
  M.save().move(X ? a0 : fixed, y, X ? fixed : a1); if (!X) M.rotY(Math.PI / 2); M.local(1);
  for (let j = 0; j < 4; j++) { const k = R.range(0.7, 0.95), e = R.range(-0.12, 0.12); M.color([k, k * 0.94, k * 0.86]); M.save().move(e, r + j * r * 1.85, 0).rotZ(-Math.PI / 2); M.cyl('bark', r, L, 8, { caps: '' }); M.restore(); for (const [xx, s] of [[e, -1], [e + L, 1]]) { M.save().move(xx, r + j * r * 1.85, 0).rotZ((-s * Math.PI) / 2); M.color([0.9, 0.82, 0.68]); M.cyl('logend', r, 0.004, 8, { caps: 't', side: false }); M.restore(); } }
  M.color([0.45, 0.37, 0.29]); for (let x = 0.4; x < L; x += 1.9) for (const s of [-1, 1]) M.boxB('wood', x - 0.05, x + 0.05, -0.2, 1.3, s * 0.2 - 0.05, s * 0.2 + 0.05);
  M.col(0, L, -0.2, 1.16, -0.2, 0.2, 'wood'); M.restore();
}

/* ---------- Furniture ---------- */
/* All stand on a floor at y; rot turns them (front +z) */
function efcElAt(x, y, z, rot, fn) { const M = DECOR; M.save().move(x, y, z).rotY(rot || 0).local(1); M.cls = 0; fn(M); M.restore(); }
/* Cast-iron stove with a pipe up to height h and embers (a warm lamp) */
function efcElStove(x, y, z, rot, h) {
  efcElAt(x, y, z, rot, (M) => {
    M.color([0.16, 0.15, 0.15]); M.boxB('steel', -0.3, 0.3, 0.14, 0.8, -0.24, 0.24, { bevel: 0.03 }); M.boxB('steel', -0.36, 0.36, 0.8, 0.86, -0.3, 0.3, { bevel: 0.015 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.boxB('steel', sx * 0.24 - 0.03, sx * 0.24 + 0.03, 0, 0.14, sz * 0.18 - 0.03, sz * 0.18 + 0.03);
    M.save().move(0, 0.86, -0.12); M.cyl('steel', 0.075, h - 0.86, 9, { caps: '' }); M.restore(); M.boxB('steel', -0.2, 0.2, 0.3, 0.62, 0.24, 0.265, { bevel: 0.01 });
    M.color([0.35, 0.33, 0.3]); M.save().move(0.17, 0.86, 0.08); M.lathe('steel', [[0, 0], [0.1, 0], [0.12, 0.1], [0.07, 0.16], [0, 0.17]], 9); M.restore();
    M.color([0.6, 0.57, 0.52]); M.boxB('stone', -0.55, 0.55, 0, 0.03, -0.45, 0.6);
    M.col(-0.36, 0.36, 0, 0.9, -0.3, 0.3, 'metal'); M.lamp(0, 0.55, 0.5, [1, 0.45, 0.16], 0.5, 2.6);
  });
}
/* Wall shelves with boxes, tins, folders and jars; w wide */
function efcElShelf(x, y, z, rot, w = 1.6, seed = 1) {
  const R = rngOf(seed * 17 + 4);
  efcElAt(x, y, z, rot, (M) => {
    M.color([0.56, 0.44, 0.32]); for (const sx of [-w / 2, w / 2 - 0.05]) M.boxB('wood', sx, sx + 0.05, 0, 1.95, -0.18, 0.18);
    for (const h of [0.12, 0.62, 1.12, 1.62]) M.boxB('wood', -w / 2, w / 2, h, h + 0.035, -0.18, 0.18);
    M.cls = 2;
    for (const h of [0.155, 0.655, 1.155, 1.655]) for (let u = -w / 2 + 0.16; u < w / 2 - 0.12; ) {
      const k = R(), b = R.range(0.1, 0.34);
      if (k < 0.3) { M.color(R.pick([[0.35, 0.38, 0.28], [0.5, 0.42, 0.28], [0.3, 0.3, 0.3]])); M.boxB('crate', u, u + b, h, h + R.range(0.14, 0.3), -0.13, 0.13, { bevel: 0.01 }); u += b + 0.05; }
      else if (k < 0.6) { M.color(R.pick([[0.6, 0.6, 0.58], [0.45, 0.14, 0.1], [0.5, 0.48, 0.3]])); M.save().move(u + 0.06, h, R.range(-0.06, 0.08)); M.cyl('steel', 0.055, R.range(0.1, 0.17), 8); M.restore(); u += 0.16; }
      else if (k < 0.8) { for (let j = 0; j < 4; j++) { M.color(R.pick([[0.5, 0.18, 0.14], [0.18, 0.26, 0.22], [0.56, 0.5, 0.38], [0.2, 0.22, 0.32]])); M.boxB('cardboard', u, u + 0.04, h, h + R.range(0.22, 0.3), -0.1, 0.1); u += 0.048; } u += 0.05; }
      else u += b;
    }
    M.col(-w / 2, w / 2, 0, 1.95, -0.18, 0.18, 'wood');
  });
}
/* Desk: 'radio' (sets with dials, microphone, headset, log book, desk lamp) or 'map' (the valley map under a lamp, pencils, mug) */
function efcElDesk(x, y, z, rot, kind = 'radio', w = 1.7) {
  efcElAt(x, y, z, rot, (M) => {
    M.color([0.52, 0.4, 0.29]); M.boxB('wood', -w / 2, w / 2, 0.72, 0.77, -0.4, 0.4, { bevel: 0.008 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.boxB('wood', sx * (w / 2 - 0.07) - 0.035, sx * (w / 2 - 0.07) + 0.035, 0, 0.72, sz * 0.32 - 0.035, sz * 0.32 + 0.035);
    M.boxB('wood', -w / 2 + 0.05, w / 2 - 0.05, 0.56, 0.72, -0.37, -0.33); M.col(-w / 2, w / 2, 0, 0.77, -0.4, 0.4, 'wood'); M.cls = 1;
    if (kind === 'radio') {
      for (const [sx, sw, sh, c] of [[-0.45, 0.56, 0.36, EFC_EL_TINT.occ], [0.14, 0.44, 0.28, [0.2, 0.22, 0.2]]]) {
        M.color(c); M.boxB('paint', sx - sw / 2, sx + sw / 2, 0.77, 0.77 + sh, -0.32, 0.02, { bevel: 0.015 });
        M.color([0.72, 0.7, 0.6]); M.boxB('plastic', sx - sw * 0.38, sx - sw * 0.02, 0.77 + sh * 0.52, 0.77 + sh * 0.84, 0.02, 0.026);
        M.color([0.08, 0.08, 0.08]); for (let k = 0; k < 4; k++) { M.save().move(sx - sw * 0.34 + k * sw * 0.22, 0.77 + sh * 0.25, 0.02).rotX(Math.PI / 2); M.cyl('plastic', 0.026, 0.03, 8); M.restore(); }
        for (let k = 0; k < 3; k++) M.boxB('plastic', sx + sw * 0.08, sx + sw * 0.4, 0.77 + sh * (0.55 + k * 0.1), 0.77 + sh * (0.58 + k * 0.1), 0.02, 0.028);
      }
      M.color([0.1, 0.1, 0.1]); M.save().move(-0.1, 0.77, 0.2); M.cyl('steel', 0.06, 0.02, 10); M.tube('steel', 0.008, [[0, 0.02, 0], [0, 0.16, -0.01], [0, 0.2, 0.05]], 5); M.save().move(0, 0.18, 0.05).rotX(0.9); M.cyl('steel', 0.024, 0.07, 8); M.restore(); M.restore();
      M.color([0.82, 0.8, 0.72]); M.boxB('cardboard', 0.42, 0.66, 0.77, 0.785, 0, 0.32);
    } else {
      M.color([0.8, 0.76, 0.62]); M.boxB('cardboard', -w * 0.4, w * 0.32, 0.771, 0.776, -0.3, 0.33);
      M.color([0.42, 0.52, 0.36]); for (const q of [[-0.42, -0.12, -0.2, 0.05], [-0.1, 0.28, 0.06, 0.26], [0.08, 0.36, -0.24, -0.08]]) M.boxB('cardboard', q[0], q[1], 0.776, 0.7775, q[2], q[3]);
      M.color(EFC_EL_TINT.red); M.boxB('cardboard', -0.3, 0.3, 0.7775, 0.779, 0.0, 0.012); for (const [px, pz] of [[-0.2, 0.12], [0.2, -0.12], [0.02, 0.2]]) { M.save().move(px, 0.777, pz); M.cyl('plastic', 0.012, 0.05, 6, { r1: 0.016 }); M.restore(); }
      M.color([0.8, 0.8, 0.76]); M.save().move(w * 0.4, 0.77, 0.2); M.lathe('plastic', [[0, 0], [0.04, 0], [0.043, 0.09], [0.036, 0.09], [0.034, 0.02], [0, 0.02]], 10); M.restore();
    }
  });
}
/* Plank bed with a grey blanket and a pillow (houses and the cabin) */
function efcElBed(x, y, z, rot, col = [0.36, 0.33, 0.3]) {
  efcElAt(x, y, z, rot, (M) => {
    M.color([0.5, 0.39, 0.29]); M.boxB('wood', -0.5, 0.5, 0.24, 0.32, -1.0, 1.0); for (const sz of [-1, 1]) M.boxB('boards', -0.52, 0.52, 0, sz < 0 ? 0.95 : 0.6, sz * 1.0 - 0.03, sz * 1.0 + 0.03);
    M.color([0.75, 0.72, 0.64]); M.boxB('canvas', -0.47, 0.47, 0.32, 0.46, -0.96, 0.96, { bevel: 0.05 }); M.color([0.84, 0.82, 0.76]); M.boxB('canvas', -0.32, 0.32, 0.46, 0.57, -0.88, -0.52, { bevel: 0.05 });
    M.color(col); M.boxB('canvas', -0.5, 0.5, 0.4, 0.5, -0.4, 0.97, { bevel: 0.03 }); M.col(-0.5, 0.5, 0, 0.5, -1, 1, 'wood');
  });
}
/* Bench of half a log */
function efcElBench(x, y, z, rot, w = 1.8) { efcElAt(x, y, z, rot, (M) => { M.color([0.6, 0.48, 0.36]); M.boxB('wood', -w / 2, w / 2, 0.38, 0.46, -0.17, 0.17, { bevel: 0.02 }); for (const s of [-1, 1]) M.boxB('wood', s * (w / 2 - 0.25) - 0.05, s * (w / 2 - 0.25) + 0.05, 0, 0.38, -0.14, 0.14); M.col(-w / 2, w / 2, 0, 0.46, -0.17, 0.17, 'wood'); }); }
/* Coats, a rifle sling and a hat on pegs */
function efcElPegs(x, y, z, rot, n = 4, seed = 1) {
  const R = rngOf(seed * 23 + 1);
  efcElAt(x, y, z, rot, (M) => {
    M.cls = 1; M.color([0.45, 0.35, 0.26]); M.boxB('wood', -n * 0.22, n * 0.22, 1.68, 1.78, 0, 0.03);
    for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 0.42; M.color([0.3, 0.25, 0.2]); M.boxB('wood', u - 0.012, u + 0.012, 1.71, 1.74, 0.03, 0.12); if (R() < 0.8) { M.color(R.pick([[0.32, 0.34, 0.26], [0.26, 0.24, 0.2], [0.38, 0.3, 0.22]])); M.boxB('canvas', u - 0.17, u + 0.17, 0.85 + R() * 0.2, 1.72, 0.03, 0.14, { bevel: 0.05 }); } }
  });
}
/* Antlers on a plaque */
function efcElAntlers(x, y, z, rot) { efcElAt(x, y, z, rot, (M) => { M.cls = 1; M.color([0.4, 0.29, 0.2]); M.boxB('wood', -0.13, 0.13, -0.18, 0.18, 0, 0.03, { bevel: 0.02 }); M.color([0.76, 0.7, 0.6]); for (const s of [-1, 1]) { M.tube('plastic', 0.018, [[s * 0.04, 0.05, 0.04], [s * 0.2, 0.2, 0.14], [s * 0.34, 0.42, 0.12], [s * 0.3, 0.66, 0.06]], 5); for (const [a, b] of [[[s * 0.2, 0.2, 0.14], [s * 0.18, 0.42, 0.24]], [[s * 0.33, 0.4, 0.12], [s * 0.48, 0.58, 0.16]]]) M.tube('plastic', 0.012, [a, b], 4); } }); }
/* Lamp on a wire from the ceiling at height h above the floor, with its baked light (k: extra light over the prefab's own) */
function efcElLamp(x, yFloor, z, h, k = 2.4, cool = false) { const M = DECOR, len = 0.5; M.place(PF.hangLamp(cool, len), x, yFloor + h, z, 0); if (k > 0) M.lamp(x, yFloor + h - len - 0.3, z, cool ? [0.78, 0.9, 1] : [1, 0.7, 0.4], k, 8, 0.5); }
/* Occupier banner: red cloth with a pale lozenge and hem, hanging flat on a wall (no text) */
function efcElBanner(x, y, z, rot, w = 0.8, h = 1.7) {
  efcElAt(x, y, z, rot, (M) => {
    M.cls = 1; M.color(EFC_EL_TINT.red); M.boxB('canvas', -w / 2, w / 2, -h, 0, 0, 0.012);
    M.color([0.7, 0.67, 0.6]); M.save().move(0, -h * 0.42, 0).scl(1, 1.35, 1).rotZ(Math.PI / 4); M.boxB('canvas', -w * 0.2, w * 0.2, -w * 0.2, w * 0.2, 0.012, 0.016); M.color(EFC_EL_TINT.red); M.boxB('canvas', -w * 0.11, w * 0.11, -w * 0.11, w * 0.11, 0.016, 0.019); M.restore();
    M.color([0.7, 0.67, 0.6]); M.boxB('canvas', -w / 2, w / 2, -h, -h + 0.07, 0.012, 0.016); M.color([0.3, 0.25, 0.2]); M.boxB('wood', -w / 2 - 0.06, w / 2 + 0.06, 0, 0.035, -0.01, 0.03);
  });
}
/* Plain wooden chair, a physics prop like the engine's plastic one (02k-dynprops.js)  */
PF.efcElChair = () => prefab('efcElChair', (M) => {
  M.local(1).color([0.62, 0.48, 0.35]); M.boxB('wood', -0.22, 0.22, 0.43, 0.47, -0.21, 0.21, { bevel: 0.012 });
  for (const sx of [-1, 1]) { M.boxB('wood', sx * 0.19 - 0.022, sx * 0.19 + 0.022, 0, 0.43, 0.15, 0.194); M.boxB('wood', sx * 0.19 - 0.022, sx * 0.19 + 0.022, 0, 0.94, -0.21, -0.166); M.boxB('wood', sx * 0.19 - 0.012, sx * 0.19 + 0.012, 0.18, 0.21, -0.17, 0.16); }
  M.color([0.55, 0.42, 0.3]); for (const y of [0.6, 0.74, 0.87]) M.boxB('wood', -0.19, 0.19, y, y + 0.065, -0.2, -0.178, { bevel: 0.006 });
});
propType('efcElChair', { sink: true, pf: () => PF.efcElChair(), shapes: [BOX(0, 0.45, 0, 0.22, 0.45, 0.21)], mass: 4, mu: 0.5, e: 0.2, resp: 2.8, blast: 8, mat: 'wood', snd: 'wood' });
