/* River checkpoint: the building kit and the eight buildings, all enterable and furnished. A building is made at y 0 and lifted to its
   ground (efcRvLift, 94e). The shell follows the show house of French Dream (fdTemoin, 02yn): one wallOpen per storey, windows with
   joinery and glass that stops soldiers but not bullets, floors with a stairwell, ramp stairs, physics props and ceiling lamps. */
const EFC_RV_W = { // openings: [bottom, top] above their floor
  d: [0, 2.2], w: [0.95, 2.25], W: [0.65, 2.45], s: [1.6, 2.25], g: [0, 3.0],
};
/* Shell of a building. c: { x0, x1, z0, z1 (outside), t, F: floor heights [0, ...], H: wall top, mat, tint, frame, shutter, ops, holes,
   roof: 'tiles' | 'flat', quoins, slab: false when the caller lays the ground floor }.
   ops: [side 'n' (-z) 's' 'e' 'w', storey, from, to, kind (EFC_RV_W), extra { bars, leaf: false }]; holes: stairwell per upper floor */
function efcRvShell(c) {
  const { x0, x1, z0, z1, F, H } = c, t = c.t || 0.4, M = DECOR, mat = c.mat || 'plaster', stone = mat === 'stone', frame = c.frame || [0.42, 0.34, 0.26], R = EFC_RV.R, ins = [x0 + t, x1 - t, z0 + t, z1 - t];
  const kind = stone || mat === 'concrete' ? 'concrete' : undefined;
  for (const side of ['n', 's', 'w', 'e']) {
    const axis = side === 'n' || side === 's' ? 'x' : 'z', a0 = axis === 'x' ? x0 : z0 + t, a1 = axis === 'x' ? x1 : z1 - t, fixed = side === 'n' ? z0 + t / 2 : side === 's' ? z1 - t / 2 : side === 'w' ? x0 + t / 2 : x1 - t / 2, ext = side === 's' || side === 'e' ? 1 : -1;
    for (let k = 0; k < F.length; k++) {
      const y0 = F[k], h = (k + 1 < F.length ? F[k + 1] : H) - y0, list = c.ops.filter((o) => o[0] === side && o[1] === k).map((o) => ({ a0: o[2], a1: o[3], b0: EFC_RV_W[o[4]][0], b1: Math.min(EFC_RV_W[o[4]][1], h - 0.15), kind: o[4], ...(o[5] || {}) }));
      wallOpen(mat, axis, fixed, t, a0, a1, y0, h, list, { tint: c.tint, frames: false, top: k === F.length - 1, m: kind, floorY: y0, dress: (MM, L, lops, s) => {
        if (s !== ext) return;
        if (!k && !stone && mat !== 'concrete') { let cur = 0; for (const p of lops.filter((q) => q.y0 < y0 + 0.3).sort((p, q) => p.x0 - q.x0)) { if (p.x0 - cur > 0.05) plinthSeg(MM, cur, p.x0, { mat: 'stone', h: 0.55, tint: [0.72, 0.67, 0.58] }); cur = p.x1; } if (L - cur > 0.05) plinthSeg(MM, cur, L, { mat: 'stone', h: 0.55, tint: [0.72, 0.67, 0.58] }); }
        for (const p of lops) {
          const win = p.y0 > y0 + 0.3, big = p.x1 - p.x0 > 1.7;
          lintel(MM, p, stone ? 'ashlar' : 'ashlar', [0.84, 0.78, 0.68]);
          if (win) sill(MM, p, 'ashlar', [0.84, 0.78, 0.68]); else casing(MM, p, [0.84, 0.78, 0.68], 'ashlar', 0.16);
          if (win && c.shutter && !big && p.y1 - p.y0 > 1) shutters(MM, p, c.shutter, R() < 0.8 ? 'open' : 'ajar', R);
          if (c.bars && win && !k) grille(MM, p);
        }
        if (c.dress) c.dress(MM, side, k, L);
      } });
      const face = (fn) => { M.save(); if (axis === 'x') { if (ext > 0) M.move(a0, 0, fixed + t / 2); else M.move(a1, 0, fixed - t / 2).rotY(Math.PI); } else if (ext > 0) M.move(fixed + t / 2, 0, a1).rotY(Math.PI / 2); else M.move(fixed - t / 2, 0, a0).rotY(-Math.PI / 2); fn(M); M.restore(); };
      const loc = (a) => (axis === 'x' ? (ext > 0 ? a - a0 : a1 - a) : (ext > 0 ? a1 - a : a - a0));
      for (const p of list) {
        const u0 = loc(p.a0), u1 = loc(p.a1), q = { x0: Math.min(u0, u1), x1: Math.max(u0, u1), y0: y0 + p.b0, y1: y0 + p.b1 };
        if (p.b0 > 0.3) {
          if (p.open) continue; // a bare hole (barn, mill)
          face((MM) => windowJoinery(MM, q, t * 0.6, frame, { glass: 'glassT' }));
          if (axis === 'x') glassWall(p.a0, p.a1, q.y0, q.y1, fixed - 0.04, fixed + 0.04); else glassWall(fixed - 0.04, fixed + 0.04, q.y0, q.y1, p.a0, p.a1);
        } else if (p.kind === 'd' && p.leaf !== false) face((MM) => efcRvLeaf(MM, q, t, c.door || [0.32, 0.4, 0.42])); // the open door leaf, swung inside
      }
    }
  }
  // floors: boards on joists, a stairwell where c.holes says so
  for (let k = 0; k < F.length; k++) {
    if (!k && c.slab === false) continue;
    const hole = c.holes && c.holes[k], [a, b, cc, d] = ins, y = k ? F[k] : 0.06, th = k ? 0.2 : 0.3;
    const parts = hole ? [[a, b, cc, hole[2]], [a, b, hole[3], d], [a, hole[0], hole[2], hole[3]], [hole[1], b, hole[2], hole[3]]] : [[a, b, cc, d]];
    const fm = (c.floors && c.floors[k]) || (k ? 'wood' : 'pavers'), ft = (c.floorTint && c.floorTint[k]) || (k ? [0.74, 0.6, 0.46] : [0.72, 0.66, 0.58]);
    for (const [p, q, r, s] of parts) if (q - p > 0.02 && s - r > 0.02) box(fm, p, q, y - th, y, r, s, { tint: ft, m: k ? 'wood' : 'concrete', aoBase: y - 1 });
    if (k) { M.save().color([0.46, 0.36, 0.27]).local(1); M.cls = 1; const along = b - a < d - cc; for (let s = (along ? cc : a) + 0.6; s < (along ? d : b) - 0.3; s += 1.2) { const e = along ? [a, b, s - 0.07, s + 0.07] : [s - 0.07, s + 0.07, cc, d]; if (hole && e[0] < hole[1] && e[1] > hole[0] && e[2] < hole[3] && e[3] > hole[2]) continue; M.boxB('timber', e[0], e[1], y - th - 0.16, y - th, e[2], e[3]); } M.restore(); }
  }
  // corner stones
  if (c.quoins !== false) for (const [x, sx] of [[x0, -1], [x1, 1]]) for (const [z, sz] of [[z0, -1], [z1, 1]]) {
    M.save().color([0.84, 0.78, 0.68]).local(1);
    for (let y = 0, i = 0; y < H - 0.1; y += 0.42, i++) { const lx = i % 2 ? 0.5 : 0.3, lz = i % 2 ? 0.3 : 0.5; M.boxB('ashlar', Math.min(x + sx * 0.03, x - sx * lx), Math.max(x + sx * 0.03, x - sx * lx), y, Math.min(H, y + 0.4), Math.min(z + sz * 0.03, z - sz * lz), Math.max(z + sz * 0.03, z - sz * lz), { bevel: 0.012 }); }
    M.restore();
  }
  if (c.roof === 'flat') {
    box('concrete', x0 - 0.15, x1 + 0.15, H, H + 0.22, z0 - 0.15, z1 + 0.15, { tint: EFC_RV.tint.conc, m: 'concrete' });
    for (const [a, b, e, f] of [[x0, x1, z0, z0 + 0.25], [x0, x1, z1 - 0.25, z1], [x0, x0 + 0.25, z0 + 0.25, z1 - 0.25], [x1 - 0.25, x1, z0 + 0.25, z1 - 0.25]]) box(mat, a, b, H + 0.22, H + 0.75, e, f, { tint: c.tint, aoBase: H, m: kind });
  } else {
    box('plaster', x0 + t, x1 - t, H - 0.14, H, z0 + t, z1 - t, { tint: [0.86, 0.83, 0.77], m: 'wood', collide: !c.openRoof, skip: c.openRoof ? 'xXyYzZ' : undefined });
    pitchedRoof(x0, x1, z0, z1, H, c.tint || [1, 1, 1], R);
    const alongX = x1 - x0 >= z1 - z0, span = alongX ? z1 - z0 : x1 - x0, len = alongX ? x1 - x0 : z1 - z0;
    M.save(); if (alongX) M.move(x0, H, (z0 + z1) / 2); else M.move((x0 + x1) / 2, H, z1).rotY(Math.PI / 2);
    efcRoofCol(M, len, span, Math.min(3.2, span * 0.24)); M.restore();
  }
}
/* A plank door leaf standing open inside its doorway */
function efcRvLeaf(M, q, t, tint) {
  const w = Math.min(q.x1 - q.x0 - 0.04, 1.3), h = q.y1 - q.y0 - 0.06;
  M.save().move(q.x0 + 0.03, q.y0 + 0.07, -t).rotY(1.42).color(tint).local(1);
  for (let i = 0; i < 5; i++) M.boxB('paintwood', (i * w) / 5 + 0.004, ((i + 1) * w) / 5 - 0.004, 0, h, -0.045, 0);
  for (const y of [0.25, h - 0.35]) M.boxB('paintwood', 0.03, w - 0.03, y, y + 0.12, 0, 0.025);
  M.color([0.2, 0.19, 0.18]); M.cls = 2; M.boxB('steel', w - 0.12, w - 0.07, 1.0, 1.14, 0, 0.06);
  M.restore();
}
/* Inner wall with door openings [[from, to], ...] */
function efcRvPart(axis, fixed, a0, a1, y, h, doors = [], o = {}) {
  wallOpen(o.mat || 'plaster', axis, fixed, o.t || 0.16, a0, a1, y, h, doors.map(([a, b]) => ({ a0: a, a1: b, b0: 0, b1: 2.15 })), { tint: o.tint || [0.86, 0.83, 0.76], frameTint: o.frame || [0.42, 0.34, 0.26], floorY: y, top: false, frames: o.frames });
}
/* Ceiling lamp, lit */
function efcRvLamp(x, y, z, p = 1.5, r = 6.5, cool = false, len = 0.6) {
  DECOR.place(PF.hangLamp(cool, len), x, y, z); DECOR.lamp(x, y - len - 0.25, z, cool ? [0.86, 0.93, 1.0] : [1.0, 0.8, 0.55], p * (cool ? 0.8 : 1.75), r * 1.25, 0.4); // the night turns lamps up 1.8 times: any more and the walls burn out
}

/* ---------- Furniture (local frame: back against z 0, front towards +z) ---------- */
const EFC_RV_F = {
  bed(M, tint = [0.55, 0.6, 0.66], w = 1.0) {
    M.color([0.4, 0.3, 0.21]); M.boxB('wood', -w / 2, w / 2, 0.18, 0.34, 0, 2.0); M.boxB('wood', -w / 2, w / 2, 0, 0.95, 0, 0.07, { bevel: 0.02 }); M.boxB('wood', -w / 2, w / 2, 0, 0.5, 1.95, 2.02, { bevel: 0.02 });
    M.color([0.88, 0.85, 0.78]); M.boxB('canvas', -w / 2 + 0.04, w / 2 - 0.04, 0.34, 0.48, 0.08, 1.94, { bevel: 0.04 }); M.boxB('canvas', -w * 0.34, w * 0.34, 0.48, 0.6, 0.14, 0.5, { bevel: 0.05 });
    M.color(tint); M.boxB('canvas', -w / 2 - 0.01, w / 2 + 0.01, 0.36, 0.53, 0.8, 1.95, { bevel: 0.04 });
    M.col(-w / 2, w / 2, 0, 0.5, 0, 2.0, 'dirt');
  },
  cot(M) { EFC_RV_F.bed(M, [0.33, 0.36, 0.3], 0.85); },
  wardrobe(M, tint = [0.5, 0.37, 0.25]) {
    M.color(tint); M.boxB('wood', -0.65, 0.65, 0.08, 2.05, 0, 0.58, { bevel: 0.015 }); M.color(tint.map((c) => c * 0.82)); M.boxB('wood', -0.7, 0.7, 2.05, 2.13, -0.01, 0.63); M.boxB('wood', -0.62, 0.62, 0, 0.08, 0.02, 0.54);
    for (const s of [-1, 1]) M.boxB('wood', s * 0.32 - 0.26, s * 0.32 + 0.26, 0.2, 1.95, 0.58, 0.6, { bevel: 0.01 });
    M.color([0.6, 0.5, 0.28]); M.cls = 2; for (const s of [-1, 1]) M.boxB('steel', s * 0.05 - 0.012, s * 0.05 + 0.012, 1.0, 1.12, 0.6, 0.63); M.cls = 0;
    M.col(-0.65, 0.65, 0, 2.1, 0, 0.6, 'wood');
  },
  /* shelf of boxes, jars and tins; w wide, 4 boards */
  shelf(M, w = 1.6, tint = [0.52, 0.4, 0.28], h = 1.9) {
    const R = EFC_RV.R;
    M.color(tint); for (const s of [-1, 1]) M.boxB('wood', s * (w / 2) - 0.025, s * (w / 2) + 0.025, 0, h, 0, 0.36);
    for (let k = 0; k < 4; k++) {
      const y = 0.12 + (k * (h - 0.2)) / 3.4; M.color(tint); M.boxB('wood', -w / 2, w / 2, y, y + 0.03, 0, 0.36); M.cls = 2;
      for (let x = -w / 2 + 0.08; x < w / 2 - 0.2;) { const bw = R.range(0.08, 0.26), bh = R.range(0.1, 0.32); if (R() < 0.82) { M.color(R.pick([[0.62, 0.22, 0.16], [0.78, 0.66, 0.34], [0.24, 0.36, 0.46], [0.82, 0.79, 0.7], [0.36, 0.44, 0.28], [0.55, 0.42, 0.28]])); M.boxB(R() < 0.55 ? 'cardboard' : 'plastic', x, x + bw, y + 0.03, y + 0.03 + bh, 0.06, 0.06 + R.range(0.14, 0.26)); } x += bw + R.range(0.02, 0.1); }
      M.cls = 0;
    }
    M.col(-w / 2, w / 2, 0, h, 0, 0.36, 'wood');
  },
  /* worktop with cupboards, sink and a wall cupboard */
  kitchen(M, w = 2.4, tint = [0.62, 0.7, 0.68]) {
    M.color(tint); M.boxB('paintwood', -w / 2, w / 2, 0.08, 0.86, 0, 0.56); const n = Math.round(w / 0.6);
    for (let i = 0; i < n; i++) { const x = -w / 2 + ((i + 0.5) * w) / n; M.color(tint.map((c) => c * 1.12)); M.boxB('paintwood', x - 0.27, x + 0.27, 0.14, 0.82, 0.56, 0.58, { bevel: 0.01 }); M.color([0.3, 0.3, 0.3]); M.cls = 2; M.boxB('steel', x + 0.16, x + 0.2, 0.66, 0.78, 0.58, 0.61); M.cls = 0; }
    M.color([0.72, 0.68, 0.6]); M.boxB('ashlar', -w / 2 - 0.02, w / 2 + 0.02, 0.86, 0.91, 0, 0.6, { bevel: 0.012 });
    M.color([0.32, 0.33, 0.34]); M.boxB('dark', -w / 2 + 0.3, -w / 2 + 0.8, 0.905, 0.914, 0.12, 0.48); M.cls = 1; M.color([0.7, 0.7, 0.7]); M.tube('steel', 0.014, [[-w / 2 + 0.55, 0.91, 0.06], [-w / 2 + 0.55, 1.16, 0.06], [-w / 2 + 0.55, 1.18, 0.2]], 6); M.cls = 0;
    M.color(tint); M.boxB('paintwood', -w / 2 + 0.9, w / 2, 1.5, 2.15, 0, 0.32, { bevel: 0.01 });
    M.col(-w / 2, w / 2, 0, 0.91, 0, 0.6, 'wood');
  },
  stove(M) {
    M.color([0.86, 0.85, 0.81]); M.boxB('paint', -0.3, 0.3, 0.04, 0.88, 0, 0.58, { bevel: 0.015 }); M.color([0.08, 0.08, 0.09]); M.boxB('dark', -0.22, 0.22, 0.24, 0.6, 0.58, 0.59); M.boxB('steel', -0.29, 0.29, 0.88, 0.9, 0.02, 0.56);
    M.cls = 1; for (const x of [-0.14, 0.14]) for (const z of [0.18, 0.42]) { M.save().move(x, 0.9, z); M.cyl('steel', 0.08, 0.02, 10); M.restore(); } M.color([0.5, 0.5, 0.5]); M.save().move(0.14, 0.92, 0.18); M.cyl('steel', 0.1, 0.13, 12); M.restore(); M.cls = 0;
    M.col(-0.3, 0.3, 0, 0.9, 0, 0.58, 'metal');
  },
  fridge(M) { M.color([0.88, 0.88, 0.84]); M.boxB('paint', -0.32, 0.32, 0.05, 1.75, 0, 0.6, { bevel: 0.03 }); M.color([0.5, 0.5, 0.5]); M.boxB('dark', -0.32, 0.32, 1.18, 1.195, 0.585, 0.605); M.boxB('steel', 0.22, 0.25, 0.8, 1.1, 0.6, 0.64); M.col(-0.32, 0.32, 0, 1.75, 0, 0.62, 'metal'); },
  /* office desk with drawers, a paper pile, a lamp and a terminal */
  desk(M, terminal = true) {
    M.color([0.44, 0.33, 0.23]); M.boxB('wood', -0.85, 0.85, 0.72, 0.77, 0, 0.8, { bevel: 0.01 }); for (const s of [-1, 1]) M.boxB('wood', s * 0.62 - 0.2, s * 0.62 + 0.2, 0.04, 0.72, 0.05, 0.75); M.boxB('wood', -0.42, 0.42, 0.3, 0.72, 0.68, 0.72);
    M.cls = 2; M.color([0.88, 0.86, 0.8]); M.boxB('paper' in MAT ? 'paper' : 'cardboard', -0.7, -0.48, 0.77, 0.83, 0.2, 0.5); M.boxB('cardboard', -0.35, -0.13, 0.77, 0.78, 0.34, 0.64); M.color([0.25, 0.32, 0.24]); M.boxB('plastic', 0.6, 0.76, 0.77, 0.79, 0.4, 0.62); M.cls = 1;
    if (terminal) { M.color([0.3, 0.31, 0.3]); M.boxB('plastic', 0.08, 0.5, 0.77, 1.14, 0.12, 0.5, { bevel: 0.02 }); M.color([0.12, 0.2, 0.14]); M.boxB('dark', 0.12, 0.46, 0.84, 1.1, 0.1, 0.12); M.color([0.26, 0.27, 0.26]); M.boxB('plastic', 0.08, 0.5, 0.77, 0.8, 0.54, 0.7); }
    M.cls = 0; M.col(-0.85, 0.85, 0, 0.77, 0, 0.8, 'wood');
  },
  cabinet(M) { M.color([0.4, 0.44, 0.4]); M.boxB('paint', -0.24, 0.24, 0, 1.34, 0, 0.6, { bevel: 0.01 }); for (let k = 0; k < 4; k++) { M.color([0.44, 0.48, 0.44]); M.boxB('paint', -0.22, 0.22, 0.05 + k * 0.32, 0.34 + k * 0.32, 0.6, 0.615); M.color([0.7, 0.7, 0.68]); M.cls = 2; M.boxB('steel', -0.05, 0.05, 0.22 + k * 0.32, 0.245 + k * 0.32, 0.615, 0.64); M.cls = 0; } M.col(-0.24, 0.24, 0, 1.34, 0, 0.61, 'metal'); },
  bench(M, w = 1.8) { M.color([0.5, 0.38, 0.26]); M.boxB('wood', -w / 2, w / 2, 0.42, 0.47, 0.02, 0.42, { bevel: 0.01 }); M.boxB('wood', -w / 2, w / 2, 0.62, 0.9, 0.0, 0.04); for (const s of [-1, 1]) M.boxB('wood', s * (w / 2 - 0.12) - 0.03, s * (w / 2 - 0.12) + 0.03, 0, 0.9, 0.0, 0.4); M.col(-w / 2, w / 2, 0, 0.47, 0, 0.42, 'wood'); },
  /* bar or customs counter: panelled front towards +z, thick top */
  counter(M, w = 4, tint = [0.42, 0.3, 0.2]) {
    M.color(tint); M.boxB('wood', -w / 2, w / 2, 0, 1.02, 0, 0.55); const n = Math.max(2, Math.round(w / 0.8)); M.color(tint.map((c) => c * 1.25)); for (let i = 0; i < n; i++) { const x = -w / 2 + ((i + 0.5) * w) / n; M.boxB('wood', x - 0.34, x + 0.34, 0.18, 0.9, 0.55, 0.575, { bevel: 0.012 }); }
    M.color(tint.map((c) => c * 0.8)); M.boxB('wood', -w / 2 - 0.06, w / 2 + 0.06, 1.02, 1.09, -0.06, 0.66, { bevel: 0.015 }); M.col(-w / 2, w / 2, 0, 1.09, 0, 0.6, 'wood');
  },
  fireplace(M) {
    M.color([0.8, 0.74, 0.64]).world(1); for (const s of [-1, 1]) M.boxB('stone', s * 0.75 - 0.2, s * 0.75 + 0.2, 0, 1.15, 0, 0.6); M.boxB('stone', -0.95, 0.95, 1.15, 1.4, 0, 0.68); M.boxB('stone', -0.7, 0.7, 1.4, 2.75, 0, 0.45); M.local(1); M.color([0.05, 0.045, 0.04]); M.boxB('dark', -0.55, 0.55, 0, 1.15, 0, 0.06); M.color([0.35, 0.25, 0.17]);
    for (const [x, r] of [[-0.16, 0.2], [0.14, -0.25], [0, 0.05]]) { M.save().move(x, 0.1, 0.3).rotY(Math.PI / 2 + r).rotZ(Math.PI / 2); M.cyl('wood', 0.06, 0.6, 7); M.restore(); } M.col(-0.95, 0.95, 0, 2.75, 0, 0.62, 'concrete');
  },
  radio(M) {
    M.color([0.34, 0.31, 0.25]); M.boxB('wood', -1.0, 1.0, 0.7, 0.75, 0, 0.75); for (const s of [-1, 1]) M.boxB('wood', s * 0.92 - 0.04, s * 0.92 + 0.04, 0, 0.7, 0.05, 0.7);
    M.color([0.24, 0.27, 0.22]); M.boxB('paint', -0.85, -0.1, 0.75, 1.25, 0.06, 0.5, { bevel: 0.015 }); M.boxB('paint', 0.02, 0.6, 0.75, 1.08, 0.06, 0.48, { bevel: 0.015 }); M.cls = 2;
    M.color([0.1, 0.1, 0.1]); for (const [x, y] of [[-0.7, 1.12], [-0.5, 1.12], [-0.3, 1.12], [0.14, 0.95], [0.32, 0.95]]) M.boxB('dark', x - 0.055, x + 0.055, y - 0.05, y + 0.05, 0.5, 0.515);
    M.color([1.1, 0.5, 0.2]); M.boxB('bulb', -0.62, -0.58, 0.9, 0.93, 0.5, 0.52); M.color([0.4, 1.1, 0.4]); M.boxB('bulb', 0.46, 0.5, 0.88, 0.91, 0.48, 0.5); M.color([0.15, 0.15, 0.15]); M.boxB('plastic', 0.68, 0.86, 0.75, 0.82, 0.3, 0.5); M.cls = 0; M.col(-1, 1, 0, 1.1, 0, 0.75, 'wood');
  },
  /* a stack of sacks */
  sacks(M, n = 6) { const R = EFC_RV.R; for (let i = 0; i < n; i++) { const r = Math.floor(i / 3), x = (i % 3 - 1) * 0.5 + (r % 2) * 0.12; M.save().move(x, r * 0.24, 0.35).rotY(R.range(-0.2, 0.2)); M.color(R.pick([[0.72, 0.64, 0.5], [0.66, 0.58, 0.44], [0.78, 0.71, 0.58]])); M.boxB('burlap', -0.25, 0.25, 0, 0.25, -0.35, 0.35, { bevel: 0.09 }); M.restore(); } M.col(-0.75, 0.8, 0, Math.ceil(n / 3) * 0.24, 0, 0.7, 'dirt'); },
  pictures(M) { for (const [x, y, w, h, c] of [[-0.35, 1.55, 0.4, 0.5, [0.45, 0.5, 0.44]], [0.25, 1.62, 0.5, 0.36, [0.56, 0.46, 0.34]]]) { M.cls = 1; M.color([0.3, 0.22, 0.14]); M.boxB('wood', x - w / 2, x + w / 2, y - h / 2, y + h / 2, 0, 0.025); M.color(c); M.boxB('canvas', x - w / 2 + 0.04, x + w / 2 - 0.04, y - h / 2 + 0.04, y + h / 2 - 0.04, 0.025, 0.03); } M.cls = 0; },
  toilet(M) { M.color([0.9, 0.9, 0.87]); M.boxB('paint', -0.2, 0.2, 0.4, 0.8, 0, 0.18, { bevel: 0.03 }); M.save().move(0, 0, 0.42); M.lathe('paint', [[0.12, 0], [0.14, 0.2], [0.21, 0.38], [0.21, 0.42], [0, 0.42]], 12, { sharp: 0.6 }); M.restore(); M.col(-0.2, 0.2, 0, 0.42, 0, 0.62, 'concrete'); },
  machine(M) { M.color([0.32, 0.4, 0.38]); M.boxB('paint', -0.4, 0.4, 0, 0.85, 0.05, 0.6, { bevel: 0.03 }); M.boxB('paint', -0.1, 0.12, 0.85, 1.7, 0.1, 0.32, { bevel: 0.02 }); M.boxB('paint', -0.18, 0.2, 1.4, 1.75, 0.08, 0.62, { bevel: 0.03 }); M.color([0.6, 0.6, 0.58]); M.save().move(0.0, 1.05, 0.46); M.cyl('steel', 0.03, 0.36, 8); M.restore(); M.boxB('steel', -0.28, 0.28, 0.85, 0.92, 0.2, 0.66); M.col(-0.4, 0.4, 0, 1.7, 0.05, 0.62, 'metal'); },
};
/* Places furniture: [[kind, x, y, z, ry, ...args], ...]; ry 0 faces +z (south), PI faces north, PI/2 east, -PI/2 west */
const EFC_RV_S = 0, EFC_RV_N = Math.PI, EFC_RV_E = Math.PI / 2, EFC_RV_O = -Math.PI / 2;
function efcRvPlace(list) { const M = DECOR; for (const [k, x, y, z, ry, ...a] of list) { M.save().move(x, y, z).rotY(ry).local(1); M.cls = 0; EFC_RV_F[k](M, ...a); M.restore(); } }
/* Table with chairs (physics props), a rug, bottles on a surface */
function efcRvTable(x, y, z, ry, seats = 4, tint = [0.56, 0.43, 0.3]) {
  const M = DECOR; M.dyn('table', x, y, z, ry, { tint }); const c = Math.cos(ry), s = Math.sin(ry);
  for (let i = 0; i < seats; i++) { const a = (i % 2 ? 0.5 : -0.5), b = i < 2 ? 0.78 : -0.78; M.dyn('chair', x + a * c + b * s, y, z - a * s + b * c, ry + (b > 0 ? Math.PI : 0) + (i - 1.5) * 0.08, { tint: EFC_RV.tint.chair }); }
}
function efcRvRug(x0, x1, z0, z1, y, tint = [0.6, 0.42, 0.34]) { const M = DECOR; M.save().color(tint).local(1); M.cls = 1; M.quad('rug', [x0, y + 0.012, z0], [x1, y + 0.012, z0], [x1, y + 0.012, z1], [x0, y + 0.012, z1], [0, 1, 0]); M.restore(); }
function efcRvBottles(pts, y) { pts.forEach(([x, z], i) => DECOR.dyn('bottle', x, y, z, 0, { a: [[0.3, 0.26, 0.22][i % 3]] })); }

/* ---------- 1. Customs hall: public hall, office, armoury and stairs; operations room, bunk room, commander upstairs; cellar (94e) ---------- */
function efcRvHall() {
  const B = EFC_RV.bank, F1 = 3.8;
  ramp(-27, -25.3, 12.6, 19.4, 'z', 1.6, B + 0.06, 'stone', [0.72, 0.67, 0.58], { mat: 'stone' });
  efcRvPlace([['shelf', -20.4, 1.62, 12.02, EFC_RV_S, 1.8], ['shelf', -22.6, 1.62, 12.02, EFC_RV_S, 1.8], ['sacks', -20.2, 1.62, 20.95, EFC_RV_N], ['sacks', -22.1, 1.62, 20.95, EFC_RV_N, 3]]);
  for (const [x, z] of [[-24.4, 20.4], [-23.7, 20.5]]) DECOR.dyn('barrel', x, 1.62, z, x, { tint: [0.4, 0.32, 0.24] });
  DECOR.dyn('crate', -19.7, 1.62, 13.9, 0.1, { a: [0.8] });
  efcRvLift(B, () => {
    const M = DECOR, C = { x0: -38, x1: -18, z0: 8, z1: 24, F: [0, F1], H: 7.3, tint: [0.88, 0.76, 0.56], shutter: [0.3, 0.38, 0.36], bars: true, slab: false, holes: [null, [-20.1, -18.4, 13.4, 18.4]], floors: ['tiles', 'wood'], ops: [
      ['n', 0, -34.1, -31.9, 'd', { leaf: false }], ['n', 0, -37, -35.6, 'w'], ['n', 0, -30.4, -29, 'w'], ['n', 0, -25.5, -24.1, 'w'], ['n', 0, -21.6, -20.2, 'w'],
      ['w', 0, 11, 12.4, 'w'], ['w', 0, 15, 16.6, 'd'], ['w', 0, 19.4, 20.8, 'w'], ['s', 0, -36, -34.6, 'w'], ['s', 0, -31, -29.6, 'w'], ['s', 0, -24.2, -22.6, 'd'], ['e', 0, 9.6, 11, 'w'],
      ['n', 1, -36.5, -35.1, 'w'], ['n', 1, -33.7, -32.3, 'w'], ['n', 1, -30.4, -29, 'w'], ['n', 1, -25.5, -24.1, 'w'], ['n', 1, -21.6, -20.2, 'w'],
      ['s', 1, -36, -34.6, 'w'], ['s', 1, -31, -29.6, 'w'], ['s', 1, -24.1, -22.7, 'w'], ['w', 1, 11, 12.4, 'w'], ['w', 1, 19.4, 20.8, 'w'], ['e', 1, 9.8, 11.2, 'w'], ['e', 1, 20.8, 22.2, 'w'],
    ] };
    efcRvShell(C);
    // ground floor: tiles on a slab, open over the cellar stair (x -27..-25.3, z 14..19.4)
    for (const [a, b, c, d] of [[-37.6, -27, 8.4, 23.6], [-25.3, -18.4, 8.4, 23.6], [-27, -25.3, 8.4, 14], [-27, -25.3, 19.4, 23.6]]) box('pavers', a, b, -0.14, 0.06, c, d, { tint: [0.76, 0.7, 0.62], m: 'concrete', aoBase: -1 });
    efcRvRail(-25.34, -25.26, 14, 19.3, 0.06, [0.3, 0.3, 0.29], 'steel'); efcRvRail(-26.9, -25.3, 13.96, 14.04, 0.06, [0.3, 0.3, 0.29], 'steel');
    // partitions
    efcRvPart('z', -27.1, 8.4, 23.6, 0, F1 - 0.2, [[9.3, 10.9], [20.4, 22]]); efcRvPart('x', 12.5, -25.2, -18.4, 0, F1 - 0.2, [[-23.6, -22.2]]);
    efcRvPart('z', -27.1, 8.4, 23.6, F1, 3.36, [[9.4, 11], [20.6, 22]]); efcRvPart('x', 16.2, -37.6, -27.2, F1, 3.36, [[-33.2, -31.8]]); efcRvPart('x', 19, -27, -18.4, F1, 3.36, [[-24.4, -23]]);
    ramp(-20.1, -18.4, 13.4, 20, 'z', F1, 0.06, 'wood', [0.58, 0.45, 0.33], { mat: 'wood' });
    efcRvRail(-20.16, -20.08, 13.5, 18.4, F1, [0.42, 0.32, 0.23]); efcRvRail(-20.1, -18.4, 18.38, 18.46, F1, [0.42, 0.32, 0.23]);
    // public hall: the long customs counter with a gate, benches, weighing scale, luggage waiting to be searched
    efcRvPlace([
      ['counter', -30.6, 0.06, 17.6, EFC_RV_N, 5.4, [0.36, 0.27, 0.19]], ['counter', -36.6, 0.06, 17.6, EFC_RV_N, 1.8, [0.36, 0.27, 0.19]], ['bench', -37.55, 0.06, 13.8, EFC_RV_E, 1.6], ['bench', -29.7, 0.06, 8.45, EFC_RV_S, 2.0], ['bench', -27.25, 0.06, 13.4, EFC_RV_O, 2.4],
      ['desk', -36, 0.06, 21.0, EFC_RV_N], ['cabinet', -33.2, 0.06, 23.55, EFC_RV_N], ['cabinet', -32.6, 0.06, 23.55, EFC_RV_N], ['cabinet', -28.8, 0.06, 23.55, EFC_RV_N], ['shelf', -27.25, 0.06, 18.4, EFC_RV_O, 1.6, [0.4, 0.42, 0.4]],
      // office
      ['desk', -20.4, 0.06, 10.4, EFC_RV_O], ['cabinet', -18.45, 0.06, 11.9, EFC_RV_O], ['shelf', -24.8, 0.06, 12.36, EFC_RV_N, 1.7], ['pictures', -18.45, 0.06, 9.0, EFC_RV_O],
      // armoury and back stairs
      ['shelf', -21.2, 0.06, 12.62, EFC_RV_S, 1.6, [0.4, 0.42, 0.4]], ['shelf', -20.0, 0.06, 23.55, EFC_RV_N, 2.2, [0.4, 0.42, 0.4]],
    ]);
    clvLockers(-26.4, 23.25, Math.PI, 2, 0.06);
    // the waiting hall: two rows of benches back to back, a table where bags are opened, plants
    efcRvPlace([['bench', -33.6, 0.06, 13.1, EFC_RV_S, 2.2], ['bench', -33.6, 0.06, 13.04, EFC_RV_N, 2.2], ['bench', -30.6, 0.06, 13.1, EFC_RV_S, 2.2], ['bench', -30.6, 0.06, 13.04, EFC_RV_N, 2.2]]);
    M.dyn('table', -34.4, 0.06, 16.6, 0, { tint: [0.5, 0.38, 0.27] }); M.dyn('cardboard', -34.8, 0.88, 16.6, 0.2, { a: [0.5, 0.28, 0.34] }); M.dyn('cardboard', -33.2, 0.06, 17.2, 0.7, { a: [0.62, 0.42, 0.42] }); M.dyn('cyPot', -37.1, 0.06, 8.9, 0.4); M.dyn('cyPot', -28.0, 0.06, 8.9, 1.4);
    M.dyn('chair', -36, 0.06, 22.4, Math.PI, { tint: EFC_RV.tint.chair }); M.dyn('chair', -21.6, 0.06, 10.3, Math.PI / 2, { tint: EFC_RV.tint.chair }); M.dyn('chair', -29.4, 0.06, 19.2, 0.2, { tint: EFC_RV.tint.chair });
    for (const [x, z, a, r] of [[-35.4, 9.3, [0.6, 0.4, 0.35], 0.2], [-34.9, 14.4, [0.7, 0.45, 0.4], 0.5], [-34.2, 14.9, [0.5, 0.35, 0.3], -0.3], [-28.4, 15.4, [0.5, 0.4, 0.4], 0.1]]) M.dyn('cardboard', x, 0.06, z, r, { a });
    M.dyn('cardboard', -31.4, 1.15, 17.3, 0.3, { a: [0.45, 0.3, 0.35] }); M.dyn('cyPot', -37.2, 0.06, 8.9, 0); M.dyn('cyPot', -27.7, 0.06, 23.1, 0);
    // upstairs: operations room (map table; the radio set is 96d's), bunk room, commander
    efcRvPlace([
      ['desk', -28.6, F1, 13.4, EFC_RV_O], ['cabinet', -27.25, F1, 15.8, EFC_RV_O], ['cabinet', -27.25, F1, 15.2, EFC_RV_O], ['shelf', -30.6, F1, 16.1, EFC_RV_N, 1.8], ['pictures', -35.2, F1, 16.1, EFC_RV_N],
      ['cot', -37.0, F1, 23.55, EFC_RV_N], ['cot', -33.6, F1, 23.55, EFC_RV_N], ['cot', -32.2, F1, 23.55, EFC_RV_N], ['cot', -28.6, F1, 23.55, EFC_RV_N], ['wardrobe', -35.6, F1, 16.3, EFC_RV_S, [0.4, 0.44, 0.4]], ['wardrobe', -29.2, F1, 16.3, EFC_RV_S, [0.4, 0.44, 0.4]],
      ['desk', -23.4, F1, 10.8, EFC_RV_N], ['shelf', -26.95, F1, 13.6, EFC_RV_E, 2.0], ['wardrobe', -26.95, F1, 16.4, EFC_RV_E], ['cabinet', -18.45, F1, 12.6, EFC_RV_O],
      ['shelf', -26.95, F1, 21.0 + 2.0, EFC_RV_E, 1.0], ['shelf', -21.8, F1, 19.12, EFC_RV_S, 2.0], ['bed', -19.0, F1, 23.55, EFC_RV_N, [0.5, 0.2, 0.17]], ['cabinet', -21.4, F1, 23.55, EFC_RV_N],
    ]);
    efcRvTable(-33, F1, 11.8, 0, 3); efcRvRug(-25, -21.8, 9.2, 12.6, F1, [0.5, 0.24, 0.2]); M.dyn('chair', -23.4, F1, 9.4, 0, { tint: EFC_RV.tint.chair }); M.dyn('chair', -23.6, F1, 12.4, Math.PI, { tint: EFC_RV.tint.chair });
    M.save().move(-33, F1 + 0.805, 11.8).color([0.82, 0.77, 0.62]).local(1); M.cls = 1; M.boxB('cardboard', -0.8, 0.8, 0, 0.008, -0.4, 0.4); M.color([0.5, 0.2, 0.16]); M.boxB('plastic', 0.2, 0.26, 0.008, 0.05, -0.1, -0.04); M.boxB('plastic', -0.3, -0.24, 0.008, 0.05, 0.1, 0.16); M.restore();
    for (const [x, y, z] of [[-34.8, F1 - 0.2, 12], [-30, F1 - 0.2, 13], [-32.5, F1 - 0.2, 20.8], [-22, F1 - 0.2, 10.4], [-22.6, F1 - 0.2, 16.4], [-24.6, F1 - 0.2, 21.8], [-33, 7.16, 12], [-32.4, 7.16, 20], [-23.4, 7.16, 11.2], [-23, 7.16, 16], [-22.6, 7.16, 21.4]]) efcRvLamp(x, y, z, 1.6, 7);
    // outside: door steps, a balcony with the Occupier's colours over the door
    box('ashlar', -34.6, -31.4, 0, 0.14, 7.1, 8, { tint: EFC_RV.tint.ashlar, m: 'concrete' });
    box('ashlar', -35, -31, F1 - 0.2, F1, 6.9, 8, { tint: EFC_RV.tint.ashlar, m: 'concrete' });
    for (const x of [-34.7, -31.3]) { M.save().color([0.86, 0.8, 0.7]).local(1); M.boxB('ashlar', x - 0.12, x + 0.12, F1 - 0.75, F1 - 0.2, 7.3, 8, { bevel: 0.05 }); M.restore(); }
    efcRvRail(-34.95, -31.05, 6.93, 6.99, F1, [0.2, 0.2, 0.2], 'steel');
    for (const x of [-34.6, -31.4]) { M.save().move(x, F1 + 2.75, 7.9).color([0.36, 0.09, 0.07]).local(1); clothPiece(M, [-0.45, -2.3, 0], [0.45, -2.3, 0], [0.45, 0, 0], [-0.45, 0, 0], [0, 0, -1], { hoist: false, genre: 'drapeau', grp: 'efcrv' + x }); M.color([0.2, 0.2, 0.2]); M.boxB('steel', -0.5, 0.5, 0, 0.04, -0.03, 0.03); M.restore(); }
    M.place(PF.dish(), -20, 7.4, 23.0, 0.4, { nocol: true });
  });
}

/* ---------- 2. Holding cells: guard room and corridor, four barred cells ---------- */
function efcRvCells() {
  efcRvLift(EFC_RV.bank, () => {
    const M = DECOR, G = [0.62, 0.63, 0.6], zb = -19.9;
    efcRvShell({ x0: -40, x1: -26, z0: -24, z1: -14, F: [0], H: 3.2, mat: 'concrete', tint: [0.68, 0.67, 0.62], roof: 'flat', quoins: false, bars: true, floors: ['concrete'], floorTint: [[0.5, 0.5, 0.48]], door: [0.28, 0.33, 0.3], ops: [
      ['s', 0, -34, -32.4, 'd'], ['e', 0, -18.2, -16.6, 'd'], ['s', 0, -38.6, -37.2, 'w'], ['s', 0, -30.6, -29.2, 'w'], ['w', 0, -18, -16.6, 'w'],
      ['n', 0, -38.4, -37.4, 's'], ['n', 0, -34.9, -33.9, 's'], ['n', 0, -31.6, -30.6, 's'], ['n', 0, -28.4, -27.4, 's'] ] });
    const xs = [-39.6, -36.25, -32.95, -29.65, -26.4];
    for (const x of xs.slice(1, 4)) box('concrete', x - 0.1, x + 0.1, 0, 3.2, -23.6, zb, { tint: G, m: 'concrete' });
    for (let i = 0; i < 4; i++) { // barred front, the gate open
      const a = xs[i] + 0.1, b = xs[i + 1] - 0.1, d0 = a + 0.25, d1 = d0 + 1.4;
      for (const [p, q] of [[a, d0], [d1, b]]) if (q - p > 0.05) { glassWall(p, q, 0, 3.2, zb - 0.04, zb + 0.04); }
      M.save().color([0.24, 0.25, 0.25]).local(1); M.cls = 1;
      for (let x = a; x <= b; x += 0.14) if (x < d0 || x > d1) M.boxB('steel', x - 0.012, x + 0.012, 0, 3.0, zb - 0.012, zb + 0.012);
      for (const y of [0.1, 1.2, 2.25, 2.95]) { M.boxB('steel', a, y > 2.2 ? b : d0, y - 0.025, y + 0.025, zb - 0.02, zb + 0.02); if (y < 2.2) M.boxB('steel', d1, b, y - 0.025, y + 0.025, zb - 0.02, zb + 0.02); }
      for (let x = d0; x <= d1; x += 0.14) M.boxB('steel', x - 0.012, x + 0.012, 2.25, 3.0, zb - 0.012, zb + 0.012);
      M.save().move(d1, 0, zb).rotY(1.3 + i * 0.12); for (let x = 0; x <= 1.36; x += 0.15) M.boxB('steel', x - 0.012, x + 0.012, 0.08, 2.2, -0.012, 0.012); for (const y of [0.1, 1.2, 2.2]) M.boxB('steel', 0, 1.36, y - 0.025, y + 0.025, -0.02, 0.02); M.restore();
      M.restore();
      efcRvPlace([['cot', b - 0.5, 0.06, -23.55, EFC_RV_S], ['toilet', a + 0.35, 0.06, -23.55, EFC_RV_S]]);
      efcRvLamp((a + b) / 2, 3.2, -21.8, 1.1, 4.5, true, 0.25);
    }
    efcRvPlace([['desk', -38.6, 0.06, -15.9, EFC_RV_E], ['cabinet', -39.55, 0.06, -19.3, EFC_RV_E], ['bench', -28.4, 0.06, -19.75, EFC_RV_S, 2], ['bench', -35.6, 0.06, -14.45, EFC_RV_N, 1.8]]);
    clvLockers(-27.4, -14.75, Math.PI, 3, 0.06); M.dyn('chair', -37.2, 0.06, -15.8, -Math.PI / 2, { tint: EFC_RV.tint.chair });
    M.dyn('cardboard', -31.6, 0.06, -14.9, 0.2, { a: [0.5, 0.4, 0.4] }); M.dyn('cardboard', -31.55, 0.47, -14.95, 0.5, { a: [0.4, 0.3, 0.3] });
    for (const x of [-37.4, -33, -28.6]) efcRvLamp(x, 3.2, -17, 1.7, 7, true, 0.35);
    M.place(PF.antenna(), -28, 3.42, -22.5, 0, { nocol: true });
  });
}

/* ---------- 3. The mill, in the gorge: grinding floor below, loft level with the west bank ---------- */
function efcRvMill() {
  efcRvLift(EFC_RV.bed, () => {
    const M = DECOR, F1 = 4.4;
    efcRvShell({ x0: -15, x1: -5, z0: 46, z1: 56, F: [0, F1], H: 7.3, mat: 'stone', tint: [0.92, 0.86, 0.76], shutter: [0.44, 0.3, 0.22], holes: [null, [-7.1, -5.4, 47.4, 52.4]], ops: [
      ['n', 0, -11.4, -9.8, 'd'], ['s', 0, -13.2, -11.6, 'd'], ['e', 0, 49, 50.2, 'w'], ['e', 0, 52.6, 53.8, 'w'], ['n', 0, -14, -12.8, 'w'], ['s', 0, -9.4, -8.2, 'w'],
      ['w', 1, 50, 51.6, 'd'], ['n', 1, -12, -10.8, 'w'], ['e', 1, 53.4, 54.6, 'w'], ['s', 1, -12.6, -11.4, 'w'], ['s', 1, -8.6, -7.4, 'w'], ['w', 1, 47.6, 48.8, 'w'] ] });
    ramp(-7.1, -5.4, 47.4, 54, 'z', F1, 0.06, 'wood', [0.56, 0.44, 0.32], { mat: 'wood' });
    efcRvRail(-7.16, -7.08, 47.5, 52.4, F1, [0.42, 0.32, 0.23]); efcRvRail(-7.1, -5.4, 52.38, 52.46, F1, [0.42, 0.32, 0.23]);
    // millstones on their stone bed, the hopper above, the shaft up to the loft
    M.save().move(-12.3, 0, 52.2).color([0.78, 0.73, 0.64]).local(1); M.cyl('stone', 1.2, 0.6, 14); M.color([0.7, 0.68, 0.63]); M.save().move(0, 0.6, 0); M.cyl('concrete', 0.95, 0.26, 18); M.restore(); M.color([0.62, 0.6, 0.56]); M.save().move(0, 0.88, 0); M.cyl('concrete', 0.93, 0.28, 18); M.restore();
    M.color([0.5, 0.38, 0.26]); M.save().move(0, 1.2, 0).rotY(Math.PI / 4); M.cyl('wood', 0.24, 0.62, 4, { r1: 0.72, caps: 'b' }); M.restore(); for (const [x, z] of [[-0.62, -0.62], [0.62, -0.62], [-0.62, 0.62], [0.62, 0.62]]) M.boxB('timber', x - 0.05, x + 0.05, 0.6, 1.8, z - 0.05, z + 0.05);
    M.color([0.36, 0.28, 0.2]); M.save().move(0, 1.8, 0); M.cyl('timber', 0.1, F1 - 1.9, 8); M.restore(); M.col(-1.1, 1.1, 0, 1.2, -1.1, 1.1, 'concrete'); M.restore();
    efcRvPlace([['sacks', -14.55, 0.06, 47.7, EFC_RV_E, 9], ['sacks', -9.2, 0.06, 55.55, EFC_RV_N, 6], ['shelf', -8.4, 0.06, 46.45, EFC_RV_S, 1.6], ['bench', -14.55, 0.06, 54.6, EFC_RV_E, 1.6],
      ['sacks', -13.8, F1, 55.5, EFC_RV_N, 6], ['cot', -9.6, F1, 55.55, EFC_RV_N], ['wardrobe', -14.55, F1, 53.4, EFC_RV_E], ['shelf', -9, F1, 46.45, EFC_RV_S, 1.8]]);
    efcRvTable(-11.4, F1, 49, Math.PI / 2, 2); M.dyn('crate', -8.3, F1, 54.9, 0.2, { a: [0.8] }); M.dyn('barrel', -14.3, F1, 46.9, 0, { tint: [0.42, 0.33, 0.24] }); M.dyn('jar', -8.0, 0.06, 47.8, 0);
    for (const [x, y, z] of [[-10.6, F1 - 0.2, 49], [-9.6, F1 - 0.2, 53.6], [-11, 7.16, 51]]) efcRvLamp(x, y, z, 1.6, 7);
    // the wheel on the stream side, stopped, and its trough
    M.save().move(-4.1, 2.3, 51.2).rotY(Math.PI / 2).color([0.4, 0.31, 0.23]).local(1);
    for (const s of [-0.42, 0.42]) { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; M.save().rotZ(a).move(0, 2.1, s); M.boxB('timber', -0.44, 0.44, -0.1, 0.1, -0.05, 0.05); M.restore(); } for (let i = 0; i < 4; i++) { M.save().rotZ((i / 4) * Math.PI).move(0, 0, s); M.boxB('timber', -0.06, 0.06, -2.05, 2.05, -0.04, 0.04); M.restore(); } }
    for (let i = 0; i < 16; i++) { M.save().rotZ(((i + 0.5) / 16) * TAU).move(0, 2.05, 0); M.color(i % 3 ? [0.44, 0.35, 0.26] : [0.36, 0.3, 0.2]); M.boxB('timber', -0.03, 0.03, -0.26, 0.24, -0.4, 0.4); M.restore(); }
    M.color([0.24, 0.23, 0.22]); M.save().rotX(Math.PI / 2).move(0, -0.95, 0); M.cyl('steel', 0.09, 1.7, 8); M.restore(); M.restore();
    WORLD.col({ x0: -4.6, x1: -3.6, y0: 0, y1: 4.4, z0: 49.2, z1: 53.2 }, 'wood');
  });
}

/* ---------- 4. The inn: taverna and kitchen below, three guest rooms above, a terrace under a pergola ---------- */
function efcRvInn() {
  efcRvLift(EFC_RV.bank, () => {
    const M = DECOR, F1 = 3.2, blue = [0.2, 0.36, 0.5];
    efcRvShell({ x0: 18, x1: 32, z0: 9, z1: 21, F: [0, F1], H: 6.2, tint: [0.93, 0.9, 0.83], frame: blue, shutter: blue, door: blue, holes: [null, [29.9, 31.6, 12.4, 17.2]], floorTint: [[0.72, 0.5, 0.4], [0.72, 0.58, 0.44]], ops: [
      ['n', 0, 24.7, 26.3, 'd'], ['n', 0, 19.4, 21.6, 'W'], ['n', 0, 27.4, 29.2, 'W'], ['w', 0, 11.4, 13.2, 'W'], ['w', 0, 18.4, 19.8, 'w'], ['s', 0, 19.8, 21.4, 'd'], ['s', 0, 25.6, 27, 'w'], ['e', 0, 18.4, 19.8, 'w'],
      ['n', 1, 20, 21.4, 'w'], ['n', 1, 24.4, 25.8, 'w'], ['n', 1, 28.6, 30, 'w'], ['w', 1, 10.4, 11.8, 'w'], ['w', 1, 14.4, 15.8, 'w'], ['w', 1, 18.4, 19.8, 'w'], ['s', 1, 20.4, 21.8, 'w'], ['s', 1, 25.4, 26.8, 'w'], ['e', 1, 18.4, 19.8, 'w'] ] });
    efcRvPart('x', 16.9, 18.4, 31.6, 0, F1 - 0.2, [[26.4, 28]]); ramp(29.9, 31.6, 11.2, 17.2, 'z', 0.06, F1, 'wood', [0.6, 0.47, 0.34], { mat: 'wood' });
    efcRvPart('z', 27.9, 9.4, 20.6, F1, 2.86, [[10.4, 11.9], [14.3, 15.8], [18.4, 19.9]]); efcRvPart('x', 13.1, 18.4, 27.8, F1, 2.86); efcRvPart('x', 17, 18.4, 27.8, F1, 2.86);
    efcRvRail(29.86, 29.94, 12.4, 17.1, F1, [0.42, 0.32, 0.23]); efcRvRail(29.9, 31.6, 12.36, 12.44, F1, [0.42, 0.32, 0.23]);
    efcRvPlace([
      ['counter', 21.0, 0.06, 15.4, EFC_RV_N, 4.2], ['shelf', 20.0, 0.06, 16.8, EFC_RV_N, 2.2], ['shelf', 22.4, 0.06, 16.8, EFC_RV_N, 2.0], ['fireplace', 18.42, 0.06, 14.4, EFC_RV_E], ['pictures', 25, 0.06, 16.8, EFC_RV_N],
      ['kitchen', 24.0, 0.06, 20.55, EFC_RV_N, 2.4], ['stove', 22.4, 0.06, 20.55, EFC_RV_N], ['fridge', 28.4, 0.06, 20.55, EFC_RV_N], ['shelf', 18.42, 0.06, 17.7, EFC_RV_E, 1.2], ['shelf', 22.6, 0.06, 17.0, EFC_RV_S, 2.0], ['sacks', 30.8, 0.06, 20.5, EFC_RV_N, 6],
      ['bed', 19.2, F1, 9.45, EFC_RV_S, [0.32, 0.44, 0.56], 1.3], ['wardrobe', 23, F1, 13.0, EFC_RV_N], ['pictures', 26.6, F1, 9.42, EFC_RV_S], ['bed', 22.6, F1, 13.2, EFC_RV_S, [0.6, 0.36, 0.28], 1.3], ['wardrobe', 25.6, F1, 16.9, EFC_RV_N, [0.44, 0.33, 0.24]], ['bed', 19.2, F1, 20.55, EFC_RV_N, [0.48, 0.5, 0.36], 1.3], ['wardrobe', 24, F1, 17.1, EFC_RV_S], ['desk', 23.6, F1, 20.5, EFC_RV_N, false], ['shelf', 31.55, F1, 20.0, EFC_RV_O, 1.0],
    ]);
    for (const [x, z, r] of [[21.4, 11.2, 0], [28.1, 13.9, Math.PI / 2], [24, 13.8, 0]]) efcRvTable(x, 0.06, z, r, r ? 4 : 3);
    efcRvBottles([[19.6, 15.2], [19.8, 15.1], [22.6, 15.2], [22.75, 15.1]], 1.16); for (const [x, z] of [[21.6, 11.3], [24.1, 13.7]]) efcRvBottles([[x, z]], 0.87);
    efcRvRug(21, 24, 10.2, 12.2, F1, [0.36, 0.42, 0.5]); efcRvRug(19.6, 22, 14, 16, F1); M.dyn('chair', 23.6, F1, 19.2, 0, { tint: EFC_RV.tint.chair }); M.dyn('cyPot', 28.4, 0.06, 9.9, 0); M.dyn('cyPot', 28.4, F1, 20.1, 0); M.dyn('gasBottle', 21.7, 0.06, 20.3, 0, { tint: [0.3, 0.42, 0.55] });
    for (const [x, y, z] of [[21.4, F1 - 0.2, 12], [27, F1 - 0.2, 12.6], [22.6, F1 - 0.2, 18.8], [28.4, F1 - 0.2, 18.8], [22.6, 6.06, 11.2], [22.6, 6.06, 15], [22.4, 6.06, 18.8], [29, 6.06, 13]]) efcRvLamp(x, y, z, 1.6, 6.5);
    // terrace: flagstones, posts and beams with a vine, tables, pots, a chalk board
    M.save().color([0.8, 0.75, 0.66]).world(1); M.quad('pavers', [18, 0.05, 5.6], [32, 0.05, 5.6], [32, 0.05, 9], [18, 0.05, 9], [0, 1, 0]); M.restore();
    for (let x = 18.4; x <= 31.7; x += 3.3) { box('timber', x - 0.08, x + 0.08, 0, 2.6, 5.8, 5.96, { tint: [0.5, 0.4, 0.3], m: 'wood' }); }
    M.save().color([0.48, 0.38, 0.28]).local(1); M.boxB('timber', 18.2, 31.8, 2.6, 2.74, 5.8, 5.96); for (let x = 18.4; x < 31.8; x += 0.83) M.boxB('timber', x - 0.04, x + 0.04, 2.74, 2.84, 5.5, 9); M.restore();
    { const R = EFC_RV.R; M.save(); M.swFn = () => -0.6; for (let i = 0; i < 90; i++) cyPatch(M, [R.range(18.2, 31.8), 2.88 + R() * 0.16, R.range(5.5, 8.9)], R.range(0.6, 1.0), CYF.fig, R, R.pick(CY_GREENS.fig), { tilt: R.range(1.2, 1.7), up: 0.8 }); M.swFn = null; M.restore(); M.occ(18.2, 31.8, 2.8, 3.1, 5.5, 9, 0.5); }
    for (const [x, z] of [[20.4, 7.4], [23, 6.9], [27.4, 7.3], [30.2, 7.0]]) { M.dyn('cafeTable', x, 0.05, z, 0); M.dyn('chair', x - 0.65, 0.05, z, Math.PI / 2, { tint: EFC_RV.tint.chair }); M.dyn('chair', x + 0.62, 0.05, z + 0.15, -Math.PI / 2 - 0.3, { tint: EFC_RV.tint.chair }); }
    for (const x of [18.7, 23.6, 27, 31.5]) M.dyn('cyPot', x, 0.05, 8.6, x);
    M.save().move(23.4, 0.05, 6.0).rotY(2.8).color([0.34, 0.25, 0.17]).local(1); M.boxB('wood', -0.32, 0.32, 0, 1.0, -0.02, 0.02); M.color([0.08, 0.1, 0.09]); M.boxB('dark', -0.27, 0.27, 0.2, 0.94, 0.02, 0.03); M.restore();
    M.save().move(18.0, 0, 16.4).rotY(-Math.PI / 2); M.put(PF.cyClimber('bougain', 2.6, 4.2)); M.restore();
  });
}

/* ---------- 5. Garage and fuel stop: two bays, a shop, the pumps under a canopy ---------- */
function efcRvGarage() {
  efcRvLift(EFC_RV.bank, () => {
    const M = DECOR;
    efcRvShell({ x0: 20, x1: 38, z0: -24, z1: -11, F: [0], H: 4, tint: [0.84, 0.82, 0.74], roof: 'flat', quoins: false, frame: [0.6, 0.6, 0.56], door: [0.55, 0.2, 0.15], floors: ['concrete'], floorTint: [[0.52, 0.51, 0.48]], ops: [
      ['s', 0, 21.4, 24.6, 'g'], ['s', 0, 26, 29.2, 'g'], ['s', 0, 32.4, 34, 'd'], ['s', 0, 35, 37.2, 'W'], ['e', 0, -16, -14, 'W'], ['e', 0, -22.4, -21, 'w'], ['n', 0, 29, 30.6, 'd'], ['n', 0, 22, 23.4, 's'], ['n', 0, 25.6, 27, 's'], ['w', 0, -20, -18.6, 'w'], ['w', 0, -15.4, -14, 'w'] ] });
    efcRvPart('z', 31.3, -23.6, -11.4, 0, 4, [[-16, -14.4]], { mat: 'plaster' }); efcRvPart('x', -18.4, 31.4, 37.6, 0, 4, [[33, 34.4]]);
    // raised shutters over the bays
    M.save().color([0.5, 0.56, 0.56]).local(1); for (const x of [21.4, 26]) { M.boxB('rollshutter', x, x + 3.2, 2.75, 3.0, -11.3, -11.2); M.save().move(x + 1.6, 3.1, -11.7).rotZ(Math.PI / 2).move(0, -1.6, 0); M.cyl('rollshutter', 0.22, 3.2, 10); M.restore(); } M.restore();
    // left bay: a car on a two-post lift, with room to walk under; right bay clear
    const ly = 1.95, cx = 23, cz = -17.4;
    DECOR.place(PF.car('sedan', {}), cx, ly, cz, 0, { tint: [0.62, 0.55, 0.42], nocol: true }); WORLD.col({ x0: cx - 0.85, x1: cx + 0.85, y0: ly + 0.15, y1: ly + 1.4, z0: cz - 2.1, z1: cz + 2.1 }, 'metal');
    for (const s of [-1, 1]) { box('paint', cx + s * 1.5 - 0.16, cx + s * 1.5 + 0.16, 0, 3.5, cz - 0.2, cz + 0.2, { tint: [0.66, 0.4, 0.12], m: 'metal' }); M.save().color([0.3, 0.3, 0.3]).local(1); for (const z of [-0.9, 0.9]) M.boxB('steel', Math.min(cx + s * 0.55, cx + s * 1.45), Math.max(cx + s * 0.55, cx + s * 1.45), ly + 0.05, ly + 0.17, cz + z - 0.07, cz + z + 0.07); M.restore(); }
    efcRvPlace([['machine', 20.45, 0.06, -22.4, EFC_RV_E], ['shelf', 24.8, 0.06, -23.55, EFC_RV_S, 2.4, [0.4, 0.42, 0.42]], ['shelf', 31.2, 0.06, -21, EFC_RV_O, 2.2, [0.4, 0.42, 0.42]], ['cabinet', 31.2, 0.06, -19, EFC_RV_O], ['cabinet', 31.2, 0.06, -18.4, EFC_RV_O],
      ['counter', 36.0, 0.06, -16.8, EFC_RV_S, 2.2, [0.5, 0.52, 0.5]], ['shelf', 37.55, 0.06, -17, EFC_RV_O, 1.7], ['fridge', 36.4, 0.06, -18.3, EFC_RV_S], ['shelf', 31.4, 0.06, -12.6, EFC_RV_E, 1.6], ['cot', 37.0, 0.06, -23.55, EFC_RV_S], ['desk', 34.4, 0.06, -23.5, EFC_RV_S], ['shelf', 32.4, 0.06, -23.55, EFC_RV_S, 1.4], ['toilet', 37.55, 0.06, -19.4, EFC_RV_O]]);
    clvBench(20.9, -17.2, Math.PI / 2, 0.06, 2.4, 0.8); clvBench(28.2, -23.1 + 0.02, 0, 0.06, 1.4, 0.7);
    for (const [x, z] of [[20.8, -12.6], [30.8, -12.4]]) for (let k = 0; k < 4; k++) M.dyn('tire', x, 0.06 + k * 0.2, z, k * 0.5); for (let k = 0; k < 2; k++) M.dyn('tire', 25.5, 0.06 + k * 0.2, -13.3, k);
    for (const [x, z, t] of [[27.2, -23, [0.5, 0.16, 0.12]], [26.6, -22.7, [0.2, 0.32, 0.42]], [25.4, -11.9, [0.4, 0.42, 0.36]]]) M.dyn('barrel', x, 0.06, z, x, { tint: t }); M.dyn('jerrycan', 26.6, 0.06, -20.5, 0.4, { tint: [0.4, 0.14, 0.1] }); M.dyn('gasBottle', 30.9, 0.06, -17.4, 0, { tint: [0.3, 0.42, 0.5] });
    M.dyn('cardboard', 35.8, 0.06, -20.2, 0.2, { a: [0.5, 0.4, 0.4] }); M.dyn('cardboard', 33, 0.06, -20.6, 0.6, { a: [0.6, 0.4, 0.45] }); M.dyn('chair', 34.4, 0.06, -22, Math.PI, { tint: EFC_RV.tint.chair });
    efcRvBottles([[35.4, -16.5], [35.6, -16.45]], 1.16);
    M.save().color([0.24, 0.23, 0.21]).local(1); M.cls = 1; for (const [x, z, r] of [[27.6, -16, 0.42], [27.1, -15.5, 0.16], [23, -14, 0.3], [28.6, -20, 0.26], [28.9, -19.65, 0.1]]) { M.save().move(x, 0.066, z); M.cyl('concrete', r, 0.004, 14); M.restore(); } M.restore();
    for (const [x, z] of [[23, -20.8], [23, -13.4], [28.4, -20.4], [28.4, -14]]) efcRvLamp(x, 4, z, 1.7, 8, true, 0.5); for (const [x, z] of [[34.6, -14.6], [34.6, -21.2]]) efcRvLamp(x, 4, z, 1.5, 6.5, false, 0.8);
    // forecourt: canopy on two columns, two pumps on an island, price board, air bottle
    for (const x of [24, 34]) box('paint', x - 0.14, x + 0.14, 0, 3.7, -7.44, -7.16, { tint: [0.7, 0.68, 0.62], m: 'metal' });
    box('corrugated', 21.5, 36.5, 3.7, 3.95, -9.6, -5, { tint: [0.74, 0.72, 0.66], m: 'metal' }); M.save().color([0.5, 0.17, 0.12]).local(1); for (const z of [-9.62, -4.98]) M.boxB('paint', 21.45, 36.55, 3.62, 4.05, z - 0.03, z + 0.03); for (const x of [21.47, 36.53]) M.boxB('paint', x - 0.03, x + 0.03, 3.62, 4.05, -9.6, -5); M.restore();
    box('concrete', 26, 32, 0, 0.16, -7.7, -6.9, { tint: EFC_RV.tint.conc });
    for (const x of [27.4, 30.6]) {
      M.save().move(x, 0.16, -7.3).color([0.58, 0.18, 0.13]).local(1); M.boxB('paint', -0.38, 0.38, 0, 0.9, -0.24, 0.24, { bevel: 0.03 }); M.color([0.86, 0.84, 0.78]); M.boxB('paint', -0.36, 0.36, 0.9, 1.6, -0.22, 0.22, { bevel: 0.04 }); M.cls = 1; M.color([0.08, 0.09, 0.09]); for (const s of [-1, 1]) M.boxB('dark', -0.26, 0.26, 1.1, 1.45, s * 0.225 - 0.005, s * 0.225 + 0.005); M.tube('rubber', 0.02, [[0.38, 0.95, 0.1], [0.55, 0.6, 0.12], [0.52, 0.25, 0.1], [0.44, 0.5, 0.08], [0.41, 1.05, 0.0]], 6); M.restore();
      WORLD.col({ x0: x - 0.4, x1: x + 0.4, y0: 0, y1: 1.76, z0: -7.55, z1: -7.05 }, 'metal');
    }
    M.lamp(29, 3.6, -7.3, [0.9, 0.95, 1.0], 1.8, 8, 0.7);
    M.place(PF.dumpster(), 40.2, 0, -21, Math.PI / 2); WORLD.col({ x0: 39.4, x1: 40.95, y0: 0, y1: 1.25, z0: -22.1, z1: -19.9 }, 'metal'); M.place(PF.acUnit(), 38, 2.6, -18.6, Math.PI / 2, { nocol: true });
  });
}

/* ---------- 6. The two-storey house by the inn ---------- */
function efcRvHouseA() {
  efcRvLift(EFC_RV.bank, () => {
    const M = DECOR, F1 = 3.0, g = [0.34, 0.44, 0.34];
    efcRvShell({ x0: 42, x1: 52, z0: 10, z1: 20, F: [0, F1], H: 5.8, tint: [0.9, 0.72, 0.55], frame: [0.8, 0.77, 0.7], shutter: g, door: g, holes: [null, [49.9, 51.6, 13.2, 17.8]], ops: [
      ['n', 0, 46, 47.5, 'd'], ['n', 0, 43.2, 44.6, 'w'], ['n', 0, 49.4, 50.6, 'w'], ['s', 0, 43.8, 45.3, 'd'], ['s', 0, 47.4, 48.8, 'w'], ['w', 0, 12, 13.4, 'w'], ['w', 0, 17, 18.4, 'w'],
      ['n', 1, 43.4, 44.8, 'w'], ['n', 1, 46.8, 48.2, 'w'], ['s', 1, 43.8, 45.2, 'w'], ['s', 1, 48.6, 50, 'w'], ['w', 1, 12, 13.4, 'w'], ['w', 1, 17, 18.4, 'w'], ['e', 1, 17.4, 18.6, 'w'] ] });
    ramp(49.9, 51.6, 12, 17.8, 'z', 0.06, F1, 'wood', [0.6, 0.47, 0.34], { mat: 'wood' });
    efcRvPart('x', 15, 42.4, 49.8, 0, F1 - 0.2, [[45.6, 47.1]]); efcRvPart('x', 15, 42.4, 48.1, F1, 2.66); efcRvPart('z', 48, 10.4, 19.6, F1, 2.66, [[12.9, 14.4], [17.4, 18.9]]);
    efcRvRail(49.86, 49.94, 13.2, 17.7, F1, [0.42, 0.32, 0.23]); efcRvRail(49.9, 51.6, 13.16, 13.24, F1, [0.42, 0.32, 0.23]);
    M.place(PF.fdSofa([0.5, 0.42, 0.34]), 44.6, 0.06, 14.45, Math.PI); efcRvRug(43.2, 46, 11.6, 13.9, 0.06, [0.56, 0.36, 0.3]);
    efcRvPlace([['fireplace', 42.42, 0.06, 11.0 - 0.02, EFC_RV_E], ['shelf', 48.6, 0.06, 14.9, EFC_RV_N, 1.6], ['pictures', 47.9, 0.06, 14.9, EFC_RV_N],
      ['kitchen', 50.2, 0.06, 19.55, EFC_RV_N, 2.4], ['stove', 42.42, 0.06, 16.2, EFC_RV_E], ['fridge', 42.42, 0.06, 19.1, EFC_RV_E],
      ['bed', 43.3, F1, 14.9, EFC_RV_N, [0.6, 0.32, 0.26], 1.5], ['wardrobe', 45.8, F1, 10.45, EFC_RV_S], ['shelf', 47.2, F1, 14.9, EFC_RV_N, 1.3], ['bed', 42.42, F1, 16.2, EFC_RV_E, [0.36, 0.46, 0.4], 0.9], ['wardrobe', 46.6, F1, 19.55, EFC_RV_N, [0.6, 0.52, 0.4]], ['desk', 46.9, F1, 15.1, EFC_RV_S, false], ['shelf', 51.55, F1, 19.0 - 2.0 + 2.2, EFC_RV_O, 0.5]]);
    efcRvTable(46.2, 0.06, 17.6, 0, 4); efcRvBottles([[46.4, 17.5]], 0.87); efcRvRug(44.8, 47.4, 11.4, 13.6, F1); M.dyn('fdBallon', 45, F1, 18.4, 0, { a: [0.2, 0.35, 0.7] }); M.dyn('chair', 46.9, F1, 16.8, Math.PI, { tint: EFC_RV.tint.chair }); M.dyn('pot', 48.2, 0.06, 10.8, 0);
    for (const [x, y, z] of [[45.4, F1 - 0.2, 12.6], [46.2, F1 - 0.2, 17.6], [45.4, 5.66, 12.8], [45.2, 5.66, 17.6], [49, 5.66, 17]]) efcRvLamp(x, y, z, 1.5, 6);
    // yard: washing line, pots, garden table under a fig
    M.place(PF.fdDryer(), 46, 0, 24.4, 0.3); M.dyn('fdTableJardin', 49.4, 0, 23.6, 0.2); M.dyn('fdChaise', 48.4, 0, 23.4, 1.4); M.dyn('fdChaise', 50.4, 0, 23.9, -1.4);
    for (const [x, z] of [[45.6, 9.6], [47.9, 9.6], [43.4, 20.5], [45.7, 20.5]]) M.dyn('cyPot', x, 0, z, x);
  });
}
/* ---------- 7. The stone cottage by the garage ---------- */
function efcRvHouseB() {
  efcRvLift(EFC_RV.bank, () => {
    const M = DECOR, c = [0.5, 0.26, 0.2];
    efcRvShell({ x0: 42, x1: 51, z0: -24, z1: -14, F: [0], H: 3.1, mat: 'stone', tint: [0.95, 0.89, 0.78], shutter: c, door: c, frame: [0.78, 0.74, 0.66], ops: [
      ['s', 0, 45.4, 47, 'd'], ['s', 0, 43, 44.3, 'w'], ['s', 0, 48.6, 49.9, 'w'], ['n', 0, 44, 45.5, 'd'], ['n', 0, 48.4, 49.7, 'w'], ['w', 0, -17.6, -16.2, 'w'], ['e', 0, -17.4, -16, 'w'], ['e', 0, -22, -20.6, 'w'] ] });
    efcRvPart('x', -19.2, 42.4, 50.6, 0, 2.96, [[45.2, 46.7]]); efcRvPart('z', 47.4, -23.6, -19.3, 0, 2.96, [[-21.4, -19.9]]);
    efcRvPlace([['fireplace', 50.58, 0.06, -18.0 - 0.05, EFC_RV_O], ['kitchen', 43.6, 0.06, -19.1, EFC_RV_S, 2.2, [0.68, 0.6, 0.46]], ['bench', 42.42, 0.06, -15.2, EFC_RV_E, 1.4], ['shelf', 48.4, 0.06, -19.1, EFC_RV_S, 1.4],
      ['bed', 49.6, 0.06, -23.55, EFC_RV_S, [0.42, 0.48, 0.56], 1.4], ['wardrobe', 48.3, 0.06, -19.32, EFC_RV_N], ['shelf', 42.42, 0.06, -21.6, EFC_RV_E, 2.0], ['sacks', 43.0, 0.06, -23.5, EFC_RV_S, 3]]);
    efcRvTable(48.3, 0.06, -16.3, Math.PI / 2, 3); efcRvBottles([[48.2, -16.0]], 0.87); efcRvRug(47.8, 50, -22.4, -20.2, 0.06, [0.42, 0.46, 0.52]); M.dyn('jar', 46.9, 0.06, -23.1, 0);
    for (const [x, z] of [[44.8, -16.6], [48.8, -16.8], [44.8, -21.6], [49, -21.6]]) efcRvLamp(x, 2.96, z, 1.4, 5.5, false, 0.4);
    // porch of posts and tiles, wood pile, well-used yard
    for (const x of [44.6, 47.8]) box('timber', x - 0.09, x + 0.09, 0, 2.5, -12.3, -12.12, { tint: [0.46, 0.36, 0.27], m: 'wood' });
    M.save().color([0.86, 0.6, 0.46]).world(1); M.quad('rooftiles', [44.2, 2.5, -12.0], [48.2, 2.5, -12.0], [48.2, 3.0, -14], [44.2, 3.0, -14], [0, 0.97, 0.24]); M.color([0.4, 0.3, 0.22]); M.quad('paintwood', [44.2, 2.45, -12.0], [48.2, 2.45, -12.0], [48.2, 2.95, -14], [44.2, 2.95, -14], [0, -1, 0]); M.restore(); M.occ(44.2, 48.2, 2.5, 2.9, -14, -12, 0.9);
    M.place(PF.woodpile(2.4, 1.2, 0.5), 41.6, 0, -20, Math.PI / 2); for (const x of [44.9, 47.5]) M.dyn('cyPot', x, 0, -13.6, x);
  });
}
/* ---------- 8. The barn: two big doors, stalls, a hay loft ---------- */
function efcRvBarn() {
  efcRvLift(EFC_RV.bank, () => {
    const M = DECOR, W = [0.5, 0.4, 0.3];
    efcRvShell({ x0: 40, x1: 54, z0: -52, z1: -42, F: [0], H: 4.6, mat: 'stone', tint: [0.88, 0.82, 0.72], floors: ['dirt'], floorTint: [[0.42, 0.37, 0.3]], ops: [
      ['w', 0, -48.6, -45.4, 'g'], ['s', 0, 44.4, 47.6, 'g'], ['n', 0, 42.6, 44.2, 'd'], ['n', 0, 48.6, 49.8, 's', { open: true }], ['e', 0, -48, -46.8, 's', { open: true }], ['s', 0, 50.4, 51.6, 's', { open: true }] ] });
    // loft over the east end, its stair along the north wall
    const y = 2.55, x0 = 49; box('wood', x0, 53.6, y - 0.14, y, -51.6, -42.4, { tint: [0.6, 0.48, 0.35], m: 'wood' });
    for (const z of [-48.6, -45.4]) box('timber', x0 - 0.12, x0 + 0.12, 0, 4.5, z - 0.12, z + 0.12, { tint: W, m: 'wood' }); M.save().color(W).local(1); M.boxB('timber', x0 - 0.12, x0 + 0.12, y - 0.34, y - 0.14, -51.6, -42.4); for (const x of [44, 49]) M.boxB('timber', x - 0.14, x + 0.14, 4.2, 4.46, -51.6, -42.4); M.restore();
    ramp(44.6, 49, -51.6, -50.1, 'x', 0.06, y, 'wood', [0.56, 0.44, 0.32], { mat: 'wood' }); efcRvRail(48.96, 49.04, -49.3, -42.5, y, W);
    // stalls under the loft
    for (const z of [-48.6, -45.4]) box('wood', 49.2, 52.4, 0, 1.3, z - 0.05, z + 0.05, { tint: [0.56, 0.44, 0.32], m: 'wood' });
    for (const [px, py, pz, r] of [[52.4, y, -44, 0], [51.4, y, -43.4, 0.2], [52.6, y + 0.45, -43.8, 0.1], [52.6, y, -50.4, 1.5], [41.6, 0.06, -50.8, 0.2], [41.4, 0.06, -49.9, 0], [41.5, 0.5, -50.4, 0.1], [53, 0.06, -47, 1.5], [42.4, 0.06, -43.2, 0.1], [41.4, 0.06, -43.3, 1.5]]) M.dyn('hayBale', px, py, pz, r);
    M.place(PF.wheelbarrow(), 47.8, 0.06, -48.6, 0.8); efcRvPlace([['shelf', 42.6, 0.06, -42.45, EFC_RV_N, 1.0], ['sacks', 52.9, 0.06, -43.2, EFC_RV_N, 6]]);
    for (const [x, z] of [[48.2, -43.1], [47.5, -42.95]]) M.dyn('barrel', x, 0.06, z, x, { tint: [0.44, 0.35, 0.26] }); M.dyn('crate', 53, 0.06, -50.9, 0.1, { a: [0.9] });
    for (const x of [43.2, 47]) efcRvLamp(x, 4.46, -47, 1.6, 8, false, 0.7); efcRvLamp(51.4, y - 0.14, -47, 1.1, 5, false, 0.25);
  });
}
