/* LoYa country kit: what the mission maps (94a outpost, 94b convoy, 94f roadblock) share to look and play like the converted city maps:
   rolling ground (02-relief.js), stone and limewash houses you can walk through (French Dream's show house pattern, fdTemoin), their
   furniture, Mediterranean planting (Meltem's and Simoun's trees), dry-stone walls, limestone rocks, far hills with groves and hamlets.
   Everything is laid down between efcLcBegin and efcLcEnd. A house or a yard is built inside efcLcOn: it levels the ground, moves the
   Maker there and turns it by quarter turns, so the plan is written once around (0, 0) with its front towards +z.
   Occupied spots (houses, roads, loot, posts) are kept in EFC_LC.keep: the scattered plants and rocks stay out of them. */
const EFC_LC = { R: null, keep: [], floors: [] }; // floors: houses without a laid floor, trodden earth instead of grass
const EFC_LC_TINT = {
  lime: [[1.0, 0.98, 0.93], [0.98, 0.94, 0.86], [1.0, 0.9, 0.74], [0.98, 0.84, 0.72], [0.93, 0.95, 0.93]], // limewash: white, cream, ochre, rose, pale blue-grey
  stone: [[0.98, 0.92, 0.82], [0.9, 0.85, 0.76], [0.96, 0.88, 0.76]],
  shutter: [[0.2, 0.36, 0.42], [0.24, 0.4, 0.3], [0.44, 0.24, 0.16], [0.5, 0.52, 0.48], [0.18, 0.3, 0.5]],
  roof: [[0.8, 0.46, 0.32], [0.74, 0.44, 0.32], [0.84, 0.54, 0.4]],
  timber: [0.42, 0.31, 0.21], oak: [0.6, 0.45, 0.3], linen: [0.86, 0.83, 0.76], sill: [0.8, 0.76, 0.68],
  dry: [[0.86, 0.82, 0.74], [0.8, 0.77, 0.7], [0.9, 0.85, 0.75]], rock: [[0.86, 0.83, 0.77], [0.78, 0.76, 0.7], [0.92, 0.87, 0.78]],
  maquis: [[0.86, 0.94, 0.7], [0.78, 0.88, 0.62], [0.92, 0.96, 0.74]], hay: [0.9, 0.78, 0.5],
};

/* ---------- Frame: start, end, levelled plots ---------- */
function efcLcBegin(seed) { EFC_LC.R = EFC_LM.R = rngOf(seed); SR.rng = rngOf(seed + 2); EFC_LC.keep.length = EFC_LC.floors.length = 0; }
/* Keep the scatter out of a rectangle (centre, half sides) */
function efcLcKeep(x, z, hw, hd = hw) { EFC_LC.keep.push([x - hw, x + hw, z - hd, z + hd]); }
const efcLcFree = (x, z, r = 0) => !EFC_LC.keep.some((k) => x > k[0] - r && x < k[1] + r && z > k[2] - r && z < k[3] + r);
/* Trodden earth over a rectangle of the current plan (painted by efcLcGround) */
function efcLcEarth(x0, x1, z0, z1) { const b = DECOR._aabb(x0, x1, 0, 1, z0, z1, true); EFC_LC.floors.push([b.x0, b.x1, b.z0, b.z1]); }
/* Bunk bed against a wall, with its substance: PF.tpBunk alone can be walked through */
function efcLcBunk(x, y, z, rot = 0) { DECOR.place(PF.tpBunk(), x, y, z, rot); DECOR.col(x - 1.03, x + 1.03, y, y + 1.75, z - 0.48, z + 0.48, 'metal'); }
/* fn(M) with the Maker at (x, ground, z), turned by quarter turns (turn 1: the front, +z, faces +x). hw, hd: half size of the levelled
   plot in the plan's own axes. o: y (impose the height), keep (false: plants may stand on it). Returns the ground height */
function efcLcOn(x, z, turn, hw, hd, fn, o = {}) {
  const odd = turn % 2 !== 0, wx = odd ? hd : hw, wz = odd ? hw : hd, y = reliefFlat(x, z, wx, wz, 0, { margin: 0.6, y: o.y, fade: o.fade || 3 });
  if (o.keep !== false) efcLcKeep(x, z, wx + 0.6, wz + 0.6);
  DECOR.save().move(x, y, z).rotY((turn * Math.PI) / 2);
  fn(DECOR); DECOR.restore();
  return y;
}
/* World position of a point of the current plan */
function efcLcWorld(x, z) { const e = DECOR.m.elements; return [e[0] * x + e[8] * z + e[12], e[2] * x + e[10] * z + e[14]]; }
/* Window pane: stops soldiers, not bullets nor sight (glassWall, in the current frame) */
function efcLcGlass(x0, x1, y0, y1, z0, z1) { const b = DECOR._aabb(x0, x1, y0, y1, z0, z1, true); COL.push({ x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, z0: b.z0, z1: b.z1, m: 'glass', ray: false, noRay: true }); }
/* Bots walk a 1 m grid: move a house (at most 0.5 m) so its stairs, at (lx, lz) in the plan, fall on the middle of a cell */
function efcLcSnap(x, z, turn, lx, lz) {
  const [a, b] = [[lx, lz], [lz, -lx], [-lx, -lz], [-lz, lx]][((turn % 4) + 4) % 4], q = (v) => Math.floor(v) + 0.5;
  return [q(x + a) - a, q(z + b) - b];
}
/* Stairs in the current frame: ramp() draws in it but files its walkable slope in world axes */
function efcLcRamp(x0, x1, z0, z1, axis, h0, h1, mat = 'wood', tint = EFC_LC_TINT.oak) {
  ramp(x0, x1, z0, z1, axis, h0, h1, mat, tint, { mat });
  RAMPS.pop();
  const b = DECOR._aabb(x0, x1, 0, 1, z0, z1, true), y = DECOR.m.elements[13];
  const p = axis === 'x' ? [efcLcWorld(x0, 0), efcLcWorld(x1, 0)] : [efcLcWorld(0, z0), efcLcWorld(0, z1)], dx = p[1][0] - p[0][0], dz = p[1][1] - p[0][1];
  const ax = Math.abs(dx) > Math.abs(dz) ? 'x' : 'z', up = (ax === 'x' ? dx : dz) > 0;
  RAMPS.push({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, axis: ax, h0: y + (up ? h0 : h1), h1: y + (up ? h1 : h0) });
}
/* A vehicle on levelled ground; rot in radians */
function efcLcVehicle(pf, x, z, rot, o = {}, hw = 1.3, hd = 2.6) {
  const y = reliefFlat(x, z, hw, hd, rot, { margin: 0.3 }), r = Math.max(hw, hd);
  efcLcKeep(x, z, r); vehicle(pf, x, y, z, rot, o);
}
/* The raid data on this ground: y of every post, exit and crate (up: height of the floor it stands on above the plot), and of the bots' points */
function efcLcSettle(raid, poi) {
  for (const list of [raid.extracts, raid.containers, raid.guards]) for (const p of list) p.y = +(gy0(p.x, p.z) + (p.up || 0)).toFixed(3);
  for (const p of poi) { if (p.up === undefined) p.up = p[1]; p[1] = gy0(p[0], p[2]) + p.up; }
}
/* Loot, posts and exits keep plants away (before the scatter) */
function efcLcKeepRaid(raid) {
  for (const c of raid.containers) efcLcKeep(c.x, c.z, 1.1);
  for (const x of raid.extracts) efcLcKeep(x.x, x.z, 3);
  for (const g of raid.guards) efcLcKeep(g.x, g.z, 1.5);
}

/* ---------- Houses ---------- */
const efcLcBox = (mat, x0, x1, y0, y1, z0, z1, tint, m = 'wood') => box(mat, x0, x1, y0, y1, z0, z1, { tint, m });
/* One wall of one storey with its openings, dressed outside. ext: +1 or -1, the side that faces out. An opening is { a0, a1, b0, b1 (above
   the floor), kind: 'win' (glazed), 'gap' (glass gone, one can shoot and climb through), 'board', 'door' (an open leaf), 'open', sh: shutters } */
function efcLcWall(S, axis, fixed, a0, a1, ext, y0, h, ops) {
  ops = ops.slice().sort((p, q) => p.a0 - q.a0);
  const t = S.t, R = S.R;
  wallOpen(S.key, axis, fixed, t, a0, a1, y0, h, ops, {
    tint: S.tint, m: 'concrete', frameTint: EFC_LC_TINT.timber, top: false,
    dress: (M, L, lops, side) => {
      if (side !== ext) return;
      const ord = lops.slice().sort((p, q) => p.x0 - q.x0), kinds = side === (axis === 'x' ? 1 : -1) ? ops : ops.slice().reverse();
      if (!y0) { let cur = 0; const seg = (a, b) => { if (b - a > 0.05) plinthSeg(M, a, b, { mat: 'stone', h: 0.42, tint: S.base }); }; for (const p of ord) if (p.y0 < 0.3) { seg(cur, p.x0); cur = p.x1; } seg(cur, L); }
      ord.forEach((p, i) => {
        const q = kinds[i];
        lintel(M, p, 'stone', EFC_LC_TINT.sill);
        if (q.kind === 'door') {
          M.save().move(p.x0 + 0.03, 0, -t + 0.03).rotY(1.42).color(S.shutter).local(1); M.cls = 1; // the leaf stands open against the inside
          M.boxB('paintwood', 0, p.x1 - p.x0 - 0.06, p.y0 + 0.02, p.y1 - 0.04, -0.025, 0.025); M.color([0.2, 0.2, 0.2]); M.boxB('steel', p.x1 - p.x0 - 0.2, p.x1 - p.x0 - 0.1, p.y0 + 1.0, p.y0 + 1.04, -0.06, 0.06);
          M.restore(); return;
        }
        if (q.kind === 'open') return;
        sill(M, p, 'stone', EFC_LC_TINT.sill);
        if (q.kind === 'board') boardedWindow(M, p, t / 2, R);
        else if (q.kind === 'win') windowJoinery(M, p, t / 2, S.frame, { glass: 'glassT' });
        if (q.sh) shutters(M, p, S.shutter, q.sh, R);
      });
    },
  });
  for (const q of ops) if (q.kind === 'win' || q.kind === 'board') { if (axis === 'x') efcLcGlass(q.a0, q.a1, y0 + q.b0, y0 + q.b1, fixed - 0.05, fixed + 0.05); else efcLcGlass(fixed - 0.05, fixed + 0.05, y0 + q.b0, y0 + q.b1, q.a0, q.a1); }
}
/* Tiled roof with its collision (the Marksman and grenades stand on the tiles) */
function efcLcRoof(x0, x1, z0, z1, y, S, o = {}) {
  const pvc = FDP.pvc, ridge = FDP.ridge; FDP.pvc = EFC_LC_TINT.timber; FDP.ridge = S.roof.map((c) => c * 0.9);
  try {
    const { rise } = fdRoof(x0, x1, z0, z1, y, Object.assign({ mat: 'rooftiles', tint: S.roof, gable: S.tint, wallMat: S.key, pitch: 0.42, ov: 0.35, ovx: 0.25, col: false }, o));
    DECOR.save().move(x0, y, (z0 + z1) / 2); efcRoofCol(DECOR, x1 - x0, z1 - z0, rise); DECOR.restore();
    if (o.chimney !== undefined) { const zm = (z0 + z1) / 2; DECOR.col(o.chimney - 0.38, o.chimney + 0.38, y + rise * 0.55, y + rise + 0.95, zm - 0.38, zm + 0.38, 'concrete'); }
    return rise;
  } finally { FDP.pvc = pvc; FDP.ridge = ridge; }
}
/* Flat roof one can stand on: slab and parapet; gap: { side 'e', z0, z1 } where the outside stairs arrive */
function efcLcTerrace(x0, x1, z0, z1, y, S, gap) {
  box('plaster2', x0, x1, y, y + 0.22, z0, z1, { tint: [0.8, 0.77, 0.7], m: 'concrete' });
  const p = 0.22, a = y + 0.22, b = a + 0.85, w = (u0, u1, v0, v1) => { if (u1 - u0 > 0.05 && v1 - v0 > 0.05) box(S.key, u0, u1, a, b, v0, v1, { tint: S.tint, m: 'concrete' }); };
  w(x0, x1, z0, z0 + p); w(x0, x1, z1 - p, z1); w(x0, x0 + p, z0 + p, z1 - p);
  if (gap) { w(x1 - p, x1, z0 + p, gap.z0); w(x1 - p, x1, gap.z1, z1 - p); } else w(x1 - p, x1, z0 + p, z1 - p);
}
/* Floor quad just above the ground or a slab */
function efcLcFloor(mat, x0, x1, z0, z1, y, tint) { const M = DECOR, k = mat === 'tiles' || mat === 'pavers' ? 0.66 : 0.88; M.save().color(tint.map((c) => c * k)).world(1); M.cls = 1; M.quad(mat, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0]); M.restore(); }
/* Ceiling lamp: enamel shade, warm bulb, its light baked in the room */
function efcLcLamp(x, y, z, p = 1.7, r = 6.5) {
  const M = DECOR; M.save().move(x, y, z).local(1); M.cls = 1;
  M.color([0.12, 0.12, 0.12]); M.boxB('steel', -0.008, 0.008, -0.45, 0, -0.008, 0.008);
  M.color([0.3, 0.42, 0.38]); M.save().move(0, -0.6, 0); M.cyl('paint', 0.2, 0.15, 10, { r1: 0.05 }); M.restore();
  M.color([1, 1, 1]); M.save().move(0, -0.62, 0); M.cyl('lamp', 0.07, 0.04, 8); M.restore();
  M.restore(); M.lamp(x, y - 0.68, z, [1.0, 0.78, 0.5], p, r, 0.5);
}
/* The look shared by the parts of one house. o: key 'plaster' or 'stone', tint, shutter, roof, seed */
function efcLcStyle(o) {
  const R = rngOf(o.seed || 1), stone = o.key === 'stone', T = EFC_LC_TINT;
  return { R, t: 0.32, key: o.key || 'plaster', tint: o.tint || R.pick(stone ? T.stone : T.lime), base: T.stone[1], shutter: o.shutter || R.pick(T.shutter), roof: o.roof || R.pick(T.roof), frame: o.frame || [0.86, 0.84, 0.78] };
}
const efcLcWin = (c, w = 1.0, o = {}) => ({ a0: c - w / 2, a1: c + w / 2, b0: 0.95, b1: 2.05, kind: 'win', sh: 'open', ...o });
const efcLcDoor = (c, w = 1.5, o = {}) => ({ a0: c - w / 2, a1: c + w / 2, b0: 0, b1: 2.2, kind: 'door', ...o });

/* Cottage, one storey, 8.8 x 6.8 m: living room and kitchen with a hearth, a bedroom to the west; front and back doors.
   o.flat: roof terrace reached by stairs outside the east wall. o.kit: 'home', 'billet' (the Occupier sleeps there), 'store' */
function efcLcCottage(x, z, turn, o = {}) {
  const S = efcLcStyle(o), R = S.R, t = S.t, H = 2.9, X0 = -4.4, X1 = 4.4, Z0 = -3.4, Z1 = 3.4, px = -1.35, kit = o.kit || 'home', T = EFC_LC_TINT;
  [x, z] = o.flat ? efcLcSnap(x, z, turn, X1 + 0.65, Z0 + 0.8) : efcLcSnap(x, z, turn, 0.4, 1.35); // stairs, or the front and inner doors, on the paths' cells
  return efcLcOn(x, z, turn, o.flat ? 6 : 5.4, 5, (M) => {
    efcLcWall(S, 'x', Z1 - t / 2, X0, X1, 1, 0, H, [efcLcWin(-2.9, 1.0, { sh: 'ajar' }), efcLcDoor(0.4), efcLcWin(2.7, 1.1)]);
    efcLcWall(S, 'x', Z0 + t / 2, X0, X1, -1, 0, H, [efcLcWin(-2.9, 0.9, { sh: R.pick(['closed', 'open']) }), efcLcDoor(1.0)]);
    efcLcWall(S, 'z', X0 + t / 2, Z0 + t, Z1 - t, -1, 0, H, [efcLcWin(0, 1.1, { kind: 'gap', sh: 'open' })]);
    efcLcWall(S, 'z', X1 - t / 2, Z0 + t, Z1 - t, 1, 0, H, [efcLcWin(1.5, 0.9)]);
    wallOpen('plaster', 'z', px, 0.16, Z0 + t, Z1 - t, 0, H - 0.15, [{ a0: 0.6, a1: 2.1, b0: 0, b1: 2.1 }], { tint: [0.96, 0.94, 0.88], frameTint: T.timber, top: false, m: 'wood' });
    efcLcFloor('cement_tiles' in TEXSCALE ? 'tiles' : 'concrete', px, X1 - t, Z0 + t, Z1 - t, 0.012, [0.86, 0.78, 0.68]);
    efcLcFloor('wood', X0 + t, px, Z0 + t, Z1 - t, 0.012, [0.8, 0.64, 0.48]);
    for (const c of [-0.45, 0.45]) efcLcFloor('concrete', c === -0.45 ? -0.35 : 0.25, c === -0.45 ? 1.15 : 1.75, c < 0 ? Z1 - t : Z0, c < 0 ? Z1 : Z0 + t, 0.014, T.sill); // thresholds
    box('plaster', X0 + t, X1 - t, H - 0.15, H, Z0 + t, Z1 - t, { tint: [0.95, 0.93, 0.88], m: 'wood' });
    M.save().color(T.timber).local(1); for (let bx = X0 + 1; bx < X1 - 0.5; bx += 1.1) M.boxB('wood', bx - 0.07, bx + 0.07, H - 0.31, H - 0.15, Z0 + t, Z1 - t); M.restore(); // beams
    if (o.flat) {
      box('plaster', X0, X1, H - 0.02, H, Z0, Z1, { tint: S.tint, collide: false });
      efcLcTerrace(X0, X1, Z0, Z1, H, S, { z0: Z0 + 0.22, z1: Z0 + 1.6 });
      box('stone', X1, X1 + 1.3, 0, H + 0.22, Z0, Z0 + 1.6, { tint: S.base, m: 'concrete' });
      efcLcRamp(X1, X1 + 1.3, Z0 + 1.6, Z0 + 6.9, 'z', H + 0.22, 0, 'stone', S.base);
      M.place(PF.solarHeater(), -2.6, H + 0.22, -1.4, 0); M.place(PF.waterTank(), 2.6, H + 0.22, -2.2, 0, { tint: { plastic: [0.86, 0.85, 0.8] } });
      M.col(-3.65, -1.55, H + 0.22, H + 1.85, -2.05, -0.9, 'metal'); M.col(2.05, 3.15, H + 0.22, H + 1.64, -2.75, -1.65, 'metal');
      M.place(PF.efcLcClothesline(), 0, H + 0.22, 1.6, 0);
    } else efcLcRoof(X0, X1, Z0, Z1, H, S, { chimney: 3.5 });
    // furniture
    M.place(PF.efcLcHearth(), X1 - t, 0, -0.9, -Math.PI / 2);
    efcLcLamp(1.6, H - 0.15, 0.2); efcLcLamp(-2.8, H - 0.15, 0, 1.3, 5);
    M.place(PF.efcLcHanging(kit === 'home' ? 'frames' : kit === 'billet' ? 'orders' : 'kilim'), X1 - t - 0.01, 1.6, 0.75, -Math.PI / 2);
    if (kit === 'store') {
      for (const [a, b, r] of [[-0.8, -2.6, 0.1], [2.4, -2.6, 0]]) M.place(PF.efcLcSacks(3), a, 0, b, r);
      M.place(PF.efcLcShelf(1.8, 2), 3.0, 0, Z1 - t - 0.2, Math.PI); M.place(PF.efcLcCasks(), -3.1, 0, -2.4, 0);
      for (const [a, b, c] of [[-3.6, 1.2, 0], [-3.55, 1.9, 0.1], [-3.6, 1.5, 0.5]]) M.dyn('crate', a, c > 0.3 ? 0.62 : 0, b, c, { s: 0.55 });
    } else {
      M.place(PF.efcLcDresser(1), -0.75, 0, Z0 + t + 0.25, 0); M.place(PF.efcLcSink(), 2.6, 0, Z0 + t + 0.32, 0);
      M.dyn('table', 2.0, 0, 1.2, 0, { tint: T.oak }); for (const [a, b, r] of [[1.2, 1.2, Math.PI / 2], [2.8, 1.2, -Math.PI / 2], [2.0, 2.0, Math.PI]]) M.dyn('chair', a, 0, b, r, { tint: T.oak });
      M.dyn('bottle', 2.1, 0.8, 1.15, 0, { a: [0.3] });
      if (kit === 'billet') { for (const b of [-2.2, 2.0]) efcLcBunk(X0 + t + 1.05, 0, b, b > 0 ? Math.PI : 0); M.place(PF.efcLcFootlocker(), px - 0.45, 0, -1.4, Math.PI / 2); } else {
        M.place(PF.efcLcBed(R.pick([0, 1, 2])), X0 + t + 0.75, 0, Z0 + t + 1.1, 0); M.place(PF.efcLcWardrobe(), X0 + t + 0.95, 0, Z1 - t - 0.32, Math.PI); M.place(PF.rugFloor(), -2.4, 0.015, 0.6, 0.1);
      }
    }
    efcLcFront(M, S, Z1, o, [[-4.0, 0], [3.9, 1]], 0.4);
  });
}
/* What stands before a front door (at x = d): lamp by the door, pots, bench, a climber, satellite dish */
function efcLcFront(M, S, z, o, corners, d) {
  const R = S.R;
  M.save().move(0, 0, z);
  wallLamp(M, d + 1.05, 2.35, o.lit !== false);
  if (o.climber !== false) M.place(PF.cyClimber(o.climber || R.pick(['bougain', 'vine', 'jasmine', 'ivy']), 1.8, 2.8), corners[0][0] + 0.5, 0, 0.02, 0, { nocol: true, tint: [0.72, 0.72, 0.68] });
  M.restore();
  M.place(PF.efcLcBench(), corners[1][0] - 1.2, 0, z + 0.42, 0);
  for (const [a, k] of [[d - 1.05, 0], [d + 1.1, 3], [corners[0][0] + 1.5, 1]]) M.dyn('cyPot', a, 0, z + 0.32, R() * TAU, { a: [k], s: 1.35 });
}
/* Farmhouse, two storeys, 10 x 8.2 m: kitchen, stair hall, two bedrooms upstairs; doors front and back, windows upstairs over the fields.
   o.kit: 'home', or 'command' (the Occupier's local command post: maps, radio, cots) */
function efcLcFarmhouse(x, z, turn, o = {}) {
  const S = efcLcStyle(o), R = S.R, t = S.t, F1 = 2.85, H = 5.6, X0 = -5, X1 = 5, Z0 = -4.1, Z1 = 4.1, xs = X1 - t - 1.6, za = Z0 + t + 1.35, zb = Z1 - t - 1.3, T = EFC_LC_TINT, cmd = o.kit === 'command';
  const up = Object.assign({}, S, o.upper ? { key: 'plaster', tint: o.upper } : null);
  [x, z] = efcLcSnap(x, z, turn, (xs + X1 - t) / 2, Z0 + t + 0.795);
  return efcLcOn(x, z, turn, 6, 5.8, (M) => {
    efcLcWall(S, 'x', Z1 - t / 2, X0, X1, 1, 0, F1, [efcLcWin(-3.2, 1.2), efcLcDoor(-0.4, 1.6), efcLcWin(1.7, 1.0)]);
    efcLcWall(S, 'x', Z0 + t / 2, X0, X1, -1, 0, F1, [efcLcWin(-3.3, 1.0), efcLcDoor(0.7, 1.5), efcLcWin(3.9, 0.7, { b0: 1.3 })]);
    efcLcWall(S, 'z', X0 + t / 2, Z0 + t, Z1 - t, -1, 0, F1, [efcLcWin(1.4, 1.1, { sh: 'ajar' })]);
    efcLcWall(S, 'z', X1 - t / 2, Z0 + t, Z1 - t, 1, 0, F1, []);
    efcLcWall(up, 'x', Z1 - t / 2, X0, X1, 1, F1, H - F1, [efcLcWin(-3.2, 1.1, { kind: 'gap' }), efcLcWin(-0.4, 1.1), efcLcWin(2.0, 1.0, { sh: 'ajar' })]);
    efcLcWall(up, 'x', Z0 + t / 2, X0, X1, -1, F1, H - F1, [efcLcWin(-3.3, 1.1), efcLcWin(0.7, 1.1, { kind: 'gap' })]);
    efcLcWall(up, 'z', X0 + t / 2, Z0 + t, Z1 - t, -1, F1, H - F1, [efcLcWin(0, 1.1)]);
    efcLcWall(up, 'z', X1 - t / 2, Z0 + t, Z1 - t, 1, F1, H - F1, [efcLcWin(-2.8, 1.0)]);
    if (o.upper) { M.save().color(T.sill).world(1); M.boxB('stone', X0 - 0.05, X1 + 0.05, F1 - 0.1, F1 + 0.08, Z0 - 0.05, Z1 + 0.05, { bevel: 0.02, skip: 'yY' }); M.restore(); }
    const pl = { tint: [0.96, 0.94, 0.88], frameTint: T.timber, top: false, m: 'wood' };
    wallOpen('plaster', 'z', xs - 0.08, 0.16, za, zb, 0, F1 - 0.2, [], { ...pl, frames: false });
    wallOpen('plaster', 'z', xs - 0.08, 0.16, za, Z1 - t, F1, H - F1 - 0.15, [], { ...pl, frames: false });
    wallOpen('plaster', 'x', -0.1, 0.16, X0 + t, xs - 0.16, F1, H - F1 - 0.15, [{ a0: 1.05, a1: 2.55, b0: 0, b1: 2.1 }], { ...pl, floorY: F1 }); // the door's middle on a path cell: enemies use it
    // floors: tiles below, boards above; the stair well stays open from the front wall to the landing at the back
    efcLcFloor('tiles', X0 + t, X1 - t, Z0 + t, Z1 - t, 0.012, [0.84, 0.74, 0.62]);
    efcLcFloor('concrete', -1.2, 0.4, Z1 - t, Z1, 0.014, T.sill); efcLcFloor('concrete', -0.05, 1.45, Z0, Z0 + t, 0.014, T.sill);
    for (const [a, b, c, d] of [[X0 + t, xs, Z0 + t, Z1 - t], [xs, X1 - t, Z0 + t, za]]) { box('plaster', a, b, F1 - 0.2, F1, c, d, { tint: [0.93, 0.91, 0.86], m: 'wood' }); efcLcFloor('wood', a, b, c, d, F1 + 0.012, [0.84, 0.68, 0.5]); }
    box('plaster', X0 + t, X1 - t, H - 0.15, H, Z0 + t, Z1 - t, { tint: [0.95, 0.93, 0.88], m: 'wood' });
    M.save().color(T.timber).local(1); for (let bx = X0 + 1; bx < xs - 0.3; bx += 1.15) M.boxB('wood', bx - 0.08, bx + 0.08, F1 - 0.36, F1 - 0.2, Z0 + t, Z1 - t); M.restore();
    efcLcRamp(xs, X1 - t, za, zb, 'z', F1, 0);
    efcLcRoof(X0, X1, Z0, Z1, H, up, { chimney: -3.6 });
    M.place(PF.efcLcHanging(cmd ? 'map' : 'kilim'), -1.6, F1 + 1.45, -0.01, 0); M.place(PF.efcLcHanging(cmd ? 'orders' : 'frames'), -1.9, F1 + 1.5, -0.19, Math.PI); // on the wall between the upper rooms
    M.place(PF.efcLcHanging(cmd ? 'orders' : 'frames'), xs - 0.17, 1.55, cmd ? -0.6 : 0.1, -Math.PI / 2);
    // ground floor
    M.place(PF.efcLcHearth(), X0 + t, 0, -1.4, Math.PI / 2);
    efcLcLamp(-2.2, F1 - 0.2, 1.4); efcLcLamp(1.0, F1 - 0.2, -1.4, 1.5, 6); efcLcLamp(-1.6, H - 0.15, 2.0, 1.4, 6); efcLcLamp(-1.6, H - 0.15, -2.2, 1.4, 6);
    if (cmd) {
      M.place(PF.efcLcMapTable(), -2.3, 0, 1.5, 0); M.place(PF.efcLcRadioDesk(), 1.6, 0, 1.2, -Math.PI / 2); M.place(PF.efcLcGunRack(), -1.4, 0, Z0 + t + 0.22, 0);
      M.place(PF.efcLcFootlocker(), 1.95, 0, -0.9, Math.PI / 2);
      efcLcBunk(-3.4, F1, -2.95); efcLcBunk(-3.4, F1, 3.0, Math.PI); M.place(PF.efcLcFootlocker(), -0.8, F1, Z1 - t - 0.35, 0); M.place(PF.efcLcRadioDesk(), 1.0, F1, 2.6, Math.PI);
    } else {
      M.dyn('table', -2.2, 0, 1.6, 0, { tint: T.oak }); for (const [a, b, r] of [[-3.05, 1.6, Math.PI / 2], [-1.35, 1.6, -Math.PI / 2], [-2.2, 0.8, 0], [-2.2, 2.4, Math.PI]]) M.dyn('chair', a, 0, b, r, { tint: T.oak });
      M.dyn('bottle', -2.3, 0.8, 1.5, 0, { a: [0.3] }); M.place(PF.efcLcDresser(2), -1.3, 0, Z0 + t + 0.25, 0); M.place(PF.efcLcSink(), -3.3, 0, Z0 + t + 0.32, 0); M.place(PF.efcLcShelf(1.4, 1), xs - 0.35, 0, 1.2, -Math.PI / 2);
      M.place(PF.efcLcBed(1), -3.7, F1, Z0 + t + 1.1, 0); M.place(PF.efcLcWardrobe(), -1.2, F1, Z0 + t + 0.32, 0); M.place(PF.efcLcBed(0), -3.7, F1, Z1 - t - 1.1, Math.PI); M.place(PF.efcLcBed(2), -1.9, F1, Z1 - t - 1.1, Math.PI);
      M.place(PF.rugFloor(), -1.6, F1 + 0.015, -1.6, 0.05);
    }
    efcLcFront(M, S, Z1, o, [[-4.7, 0], [4.6, 1]], -0.4);
  });
}
/* Stone barn, 9.6 x 6.6 m: wide doorway in front, a door at the back, hay loft over the west end (stairs), stalls, tools */
function efcLcBarn(x, z, turn, o = {}) {
  const S = efcLcStyle({ key: 'stone', ...o }), t = S.t, H = 4.4, X0 = -4.8, X1 = 4.8, Z0 = -3.3, Z1 = 3.3, L = 2.3, xl = -1.4, T = EFC_LC_TINT;
  [x, z] = efcLcSnap(x, z, turn, xl + 2, Z0 + t + 0.65);
  return efcLcOn(x, z, turn, 5.6, 4.6, (M) => {
    efcLcWall(S, 'x', Z1 - t / 2, X0, X1, 1, 0, H, [{ a0: 0.2, a1: 3.0, b0: 0, b1: 3.0, kind: 'open' }]);
    efcLcWall(S, 'x', Z0 + t / 2, X0, X1, -1, 0, H, [efcLcDoor(-0.2, 1.6)]);
    efcLcWall(S, 'z', X0 + t / 2, Z0 + t, Z1 - t, -1, 0, H, [{ a0: -0.6, a1: 0.6, b0: L + 0.5, b1: L + 1.7, kind: 'gap' }]);
    efcLcWall(S, 'z', X1 - t / 2, Z0 + t, Z1 - t, 1, 0, H, [efcLcWin(0, 0.7, { b0: 1.5, b1: 2.2, kind: 'gap', sh: null })]);
    for (const [hx, s] of [[0.2, -1], [3.0, 1]]) { M.save().move(hx, 0, Z1 + 0.06).rotY(s * 0.12).color(S.shutter.map((c) => c * 0.8)).local(1); M.boxB('boards', s > 0 ? 0 : -1.4, s > 0 ? 1.4 : 0, 0.05, 2.95, 0, 0.07); M.restore(); }
    box('wood', X0 + t, xl, L - 0.14, L, Z0 + t, Z1 - t, { tint: T.oak, m: 'wood' });
    for (const c of [Z0 + t + 1.7, Z1 - t - 0.2]) efcLcBox('wood', xl - 0.16, xl, 0, H, c - 0.08, c + 0.08, T.timber);
    efcLcRamp(xl, xl + 3.75, Z0 + t, Z0 + t + 1.3, 'x', L, 0);
    M.save().color(T.timber).local(1); for (const c of [-1.4, 1.2, 3.4]) M.boxB('wood', c - 0.1, c + 0.1, H - 0.25, H - 0.02, Z0 + t, Z1 - t); M.restore();
    box('boards', X0 + t, X1 - t, H - 0.02, H + 0.04, Z0 + t, Z1 - t, { tint: [0.6, 0.5, 0.4], m: 'wood' });
    efcLcRoof(X0, X1, Z0, Z1, H, S);
    for (const [a, y, b, r] of [[-4.0, L, 2.4, 0], [-4.0, L, 1.8, 0.05], [-4.0, L + 0.46, 2.1, 0], [-3.0, L, 2.6, 0.1], [-4.0, 0, 2.3, 0], [-3.0, 0, 2.35, 0], [-3.5, 0.46, 2.3, 0]]) M.dyn('hayBale', a, y, b, r);
    M.place(PF.efcLcTrough(), -3.6, 0, 0.2, Math.PI / 2, 0); M.place(PF.efcLcTools(), X1 - t, 0, 1.6, -Math.PI / 2); M.place(PF.wheelbarrow(), 3.6, 0, 2.0, 0.5); M.place(PF.efcLcSacks(1), 4.0, 0, -0.4, Math.PI / 2);
    efcLcLamp(1.4, H - 0.2, 0.6, 1.7, 7); efcLcEarth(X0, X1, Z0, Z1);
  });
}
/* Kafeneio, 10.4 x 7.2 m, one room: bar, shelves, tables; a pergola with a vine and more tables in front */
function efcLcTavern(x, z, turn, o = {}) {
  const S = efcLcStyle(o), t = S.t, H = 3.2, X0 = -5.2, X1 = 5.2, Z0 = -3.6, Z1 = 3.6, T = EFC_LC_TINT;
  return efcLcOn(x, z, turn, 6, 8.2, (M) => {
    efcLcWall(S, 'x', Z1 - t / 2, X0, X1, 1, 0, H, [efcLcWin(-3.4, 1.7), efcLcDoor(-0.6, 1.9), efcLcWin(3.0, 1.9, { kind: 'gap' })]);
    efcLcWall(S, 'x', Z0 + t / 2, X0, X1, -1, 0, H, [efcLcDoor(3.6, 1.5), efcLcWin(-3.2, 0.9)]);
    efcLcWall(S, 'z', X0 + t / 2, Z0 + t, Z1 - t, -1, 0, H, [efcLcWin(0.6, 1.2)]);
    efcLcWall(S, 'z', X1 - t / 2, Z0 + t, Z1 - t, 1, 0, H, [efcLcWin(1.2, 1.2, { sh: 'ajar' })]);
    efcLcFloor('tiles', X0 + t, X1 - t, Z0 + t, Z1 - t, 0.012, [0.94, 0.9, 0.82]); efcLcFloor('concrete', -1.55, 0.35, Z1 - t, Z1, 0.014, T.sill); efcLcFloor('concrete', 2.85, 4.35, Z0, Z0 + t, 0.014, T.sill);
    box('plaster', X0 + t, X1 - t, H - 0.15, H, Z0 + t, Z1 - t, { tint: [0.95, 0.93, 0.88], m: 'wood' });
    M.save().color(T.timber).local(1); for (let bx = X0 + 1; bx < X1 - 0.5; bx += 1.2) M.boxB('wood', bx - 0.08, bx + 0.08, H - 0.33, H - 0.15, Z0 + t, Z1 - t); M.restore();
    efcLcRoof(X0, X1, Z0, Z1, H, S, { chimney: -4.2 });
    M.save().move(0, 0, Z1); signBoard(M, -0.6, 2.42, 2.6, 0.62, 2); M.restore();
    // bar along the back wall, bottles behind it
    efcLcBox('wood', -3.6, 1.6, 0, 1.02, -1.75, -1.25, [0.45, 0.31, 0.2]); M.save().color([0.74, 0.7, 0.64]).local(1); M.boxB('stone', -3.68, 1.68, 1.02, 1.07, -1.85, -1.18, { bevel: 0.01 }); M.restore();
    for (const a of [-2.8, -0.9, 0.9]) M.place(PF.efcLcShelf(1.7, 3), a, 0, Z0 + t + 0.2, 0);
    for (const [a, h] of [[-3.2, 0.3], [-3.0, 0.26], [-0.4, 0.3], [1.2, 0.28]]) M.dyn('bottle', a, 1.07, -1.5, 0, { a: [h] });
    for (const [a, b] of [[-3.7, 1.7], [-1.7, 0.3], [2.6, 0.2], [3.7, 2.2]]) { M.dyn('cafeTable', a, 0, b, 0); for (const r of [0, 2.2]) M.dyn('chair', a + Math.sin(r + 0.6) * 0.75, 0, b + Math.cos(r + 0.6) * 0.75, r + 0.6 + Math.PI, { tint: S.shutter }); }
    efcLcLamp(-2.6, H - 0.15, 0.6); efcLcLamp(2.4, H - 0.15, 0.6);
    // the terrace
    efcLcFloor('pavers', X0, X1, Z1, Z1 + 4.4, 0.012, [0.92, 0.86, 0.76]);
    efcLcPergola(X0 + 0.3, X1 - 0.3, Z1 + 0.5, Z1 + 4.0, 2.6, 61, { tint: T.oak, vine: true });
    for (const [a, b] of [[-3.7, 1.5], [-3.4, 3.2], [2.6, 1.6], [3.9, 3.2]]) { M.dyn('cafeTable', a, 0, Z1 + b, 0); for (const r of [0.4, 2.6]) M.dyn('chair', a + Math.sin(r) * 0.75, 0, Z1 + b + Math.cos(r) * 0.75, r + Math.PI, { tint: S.shutter }); }
    for (const [a, k] of [[X0 + 0.2, 0], [X1 - 0.2, 3], [-1.9, 1], [0.7, 0]]) M.dyn('cyPot', a, 0, Z1 + (Math.abs(a) > 4 ? 4.3 : 0.35), a, { a: [k], s: 1.5 });
  });
}
/* Chapel, 6.4 x 9 m, stone: bell gable over the door, benches, altar table with candles. No religious sign: Yantis keeps its own rites */
function efcLcChapel(x, z, turn, o = {}) {
  const S = efcLcStyle({ key: 'stone', ...o }), t = 0.45, H = 3.9, X0 = -3.2, X1 = 3.2, Z0 = -4.5, Z1 = 4.5, T = EFC_LC_TINT; S.t = t;
  return efcLcOn(x, z, turn, 4.4, 6, (M) => {
    efcLcWall(S, 'x', Z1 - t / 2, X0, X1, 1, 0, H, [efcLcDoor(0, 1.8, { b1: 2.5 })]);
    efcLcWall(S, 'x', Z0 + t / 2, X0, X1, -1, 0, H, [efcLcWin(0, 0.7, { b0: 1.7, b1: 3.1, sh: null })]);
    for (const [xx, e, side] of [[X0 + t / 2, -1, [efcLcWin(-2, 0.6, { b0: 1.5, b1: 2.8, sh: null }), efcLcWin(1.4, 0.6, { b0: 1.5, b1: 2.8, sh: null, kind: 'gap' })]], [X1 - t / 2, 1, [efcLcDoor(-2.4, 1.4), efcLcWin(1.4, 0.6, { b0: 1.5, b1: 2.8, sh: null })]]]) efcLcWall(S, 'z', xx, Z0 + t, Z1 - t, e, 0, H, side);
    efcLcFloor('pavers', X0 + t, X1 - t, Z0 + t, Z1 - t, 0.012, [0.86, 0.8, 0.72]); efcLcFloor('stone', -0.9, 0.9, Z1 - t, Z1, 0.014, T.sill); efcLcFloor('stone', X1 - t, X1, -3.1, -1.7, 0.014, T.sill);
    box('boards', X0 + t, X1 - t, H - 0.1, H, Z0 + t, Z1 - t, { tint: [0.95, 0.78, 0.58], m: 'wood' });
    M.save().rotY(Math.PI / 2); efcLcRoof(Z0, Z1, X0, X1, H, S); M.restore();
    // bell gable on the front wall
    for (const [a, b] of [[-0.95, -0.45], [0.45, 0.95]]) box('stone', a, b, H + 0.9, H + 3.0, Z1 - 0.5, Z1, { tint: S.tint, m: 'concrete' });
    box('stone', -1.05, 1.05, H + 3.0, H + 3.3, Z1 - 0.55, Z1 + 0.05, { tint: T.sill, m: 'concrete' }); box('stone', -0.95, 0.95, H, H + 1.0, Z1 - 0.5, Z1, { tint: S.tint, m: 'concrete' });
    M.save().move(0, H + 2.85, Z1 - 0.25).color([0.5, 0.36, 0.18]).local(1); M.lathe('steel', [[0, 0], [0.09, -0.03], [0.17, -0.26], [0.27, -0.6], [0.24, -0.63], [0, -0.6]], 12); M.restore(); M.col(-0.25, 0.25, H + 2.2, H + 2.9, Z1 - 0.48, Z1 - 0.02, 'metal');
    for (const b of [-0.6, 0.9, 2.4]) for (const s of [-1, 1]) M.place(PF.efcLcPew(), s * 1.6, 0, b, 0);
    efcLcBox('stone', -0.8, 0.8, 0, 0.95, Z0 + t + 0.3, Z0 + t + 1.0, T.sill, 'concrete'); M.save().color(T.linen).local(1); M.boxB('canvas', -0.86, 0.86, 0.94, 0.97, Z0 + t + 0.26, Z0 + t + 1.04); M.restore();
    for (const a of [-0.55, -0.4, 0.5]) { M.save().move(a, 0.97, Z0 + t + 0.6).color([0.95, 0.92, 0.82]); M.cyl('plastic', 0.03, 0.2, 7); M.color([1, 1, 1]); M.move(0, 0.2, 0); M.cyl('lamp', 0.012, 0.04, 5); M.restore(); }
    M.lamp(0, 1.4, Z0 + t + 0.7, [1.0, 0.7, 0.4], 1.2, 5, 0); efcLcLamp(0, H - 0.7, 0.6, 1.6, 8);
    wallLamp(M.save().move(0, 0, Z1), 1.35, 2.6, true); M.restore();
  }, { y: o.y });
}
/* Occupier post hut, 6.4 x 5 m: painted concrete, flat roof with sandbags, radio, bunk; door in front, one at the side */
function efcLcPostHut(x, z, turn, o = {}) {
  const S = efcLcStyle({ key: 'concrete', tint: [0.66, 0.68, 0.6], shutter: [0.3, 0.34, 0.28], frame: [0.25, 0.27, 0.24], ...o }), t = S.t, H = 2.8, X0 = -3.2, X1 = 3.2, Z0 = -2.5, Z1 = 2.5; S.base = [0.5, 0.5, 0.47];
  return efcLcOn(x, z, turn, 4.2, 3.8, (M) => {
    efcLcWall(S, 'x', Z1 - t / 2, X0, X1, 1, 0, H, [efcLcDoor(-1.6), efcLcWin(1.2, 2.2, { kind: 'gap', sh: null, b0: 1.05, b1: 1.95 })]);
    efcLcWall(S, 'x', Z0 + t / 2, X0, X1, -1, 0, H, [efcLcWin(0, 1.2, { sh: null })]);
    efcLcWall(S, 'z', X0 + t / 2, Z0 + t, Z1 - t, -1, 0, H, [efcLcWin(0.9, 1.3, { sh: null })]); efcLcWall(S, 'z', X1 - t / 2, Z0 + t, Z1 - t, 1, 0, H, [efcLcDoor(-0.9, 1.4)]);
    efcLcFloor('concrete', X0 + t, X1 - t, Z0 + t, Z1 - t, 0.012, [0.6, 0.6, 0.57]);
    box('concrete', X0 - 0.35, X1 + 0.35, H, H + 0.22, Z0 - 0.35, Z1 + 0.35, { tint: [0.58, 0.59, 0.54] });
    M.place(PF.efcLcRadioDesk(), 1.2, 0, Z1 - t - 0.45, Math.PI); efcLcBunk(-1.75, 0, Z0 + t + 0.52); M.place(PF.efcLcGunRack(), 1.4, 0, Z0 + t + 0.22, 0);
    M.place(PF.antenna(), -2.4, H + 0.22, -1.6, 0); M.place(PF.acUnit(), 1.4, 1.9, Z0, Math.PI);
    M.save().color([1, 1, 1]); M.cls = 1; M.cyl('lampCool', 0.01, 0.01, 4); M.boxB('lampCool', -0.6, 0.6, H - 0.06, H - 0.02, -0.06, 0.06); M.restore(); M.lamp(0, H - 0.15, 0, [0.85, 0.94, 1.0], 1.7, 7, 0.5);
    M.save().move(0, 0, Z1); wallLamp(M, -0.5, 2.4, true); M.restore();
  });
}
/* Shepherd's hut (raid insert): the squad starts inside behind a door that faces out of the map (dx, dz), so no post sees it. Returns the insert */
function efcLcHut(cx, cz, dx, dz) {
  const S = efcLcStyle({ key: 'stone', seed: Math.round(cx * 7 + cz * 13 + 500) }), t = 0.4, H = 2.55, X0 = -2.7, X1 = 2.7, Z0 = -2, Z1 = 2, turn = dz > 0 ? 0 : dx > 0 ? 1 : dz < 0 ? 2 : 3; S.t = t;
  const y = efcLcOn(cx, cz, turn, 3.4, 3.6, (M) => {
    efcLcWall(S, 'x', Z1 - t / 2, X0, X1, 1, 0, H, [efcLcDoor(0, 2.0, { kind: 'open' })]);
    efcLcWall(S, 'x', Z0 + t / 2, X0, X1, -1, 0, H, []);
    for (const s of [-1, 1]) efcLcWall(S, 'z', s * (X1 - t / 2), Z0 + t, Z1 - t, s, 0, H, []);
    box('boards', X0 + t, X1 - t, H - 0.08, H, Z0 + t, Z1 - t, { tint: [0.5, 0.4, 0.3], m: 'wood' });
    efcLcRoof(X0, X1, Z0, Z1, H, S);
    M.place(PF.efcLcSacks(2), -1.9, 0, -1.1, 0); M.place(PF.efcLcCot(), 1.75, 0, -0.4, Math.PI / 2); M.dyn('jerrycan', -2.0, 0, 0.9, 0.4, { tint: [0.33, 0.37, 0.25] }); efcLcEarth(X0, X1, Z0, Z1); M.dyn('jar', 2.05, 0, 1.2, 0, { s: 0.8 });
    M.lamp(0, 2.0, -0.4, [1.0, 0.74, 0.44], 0.9, 4, 0.3); M.save().move(0, 2.1, -0.5).color([1, 1, 1]); M.cls = 1; M.cyl('lamp', 0.05, 0.09, 8); M.restore();
    M.place(PF.woodpile(2, 1.0, 0.5), X1 + 0.35, 0, -0.4, Math.PI / 2); M.dyn('cyPot', -1.5, 0, Z1 + 0.35, 0, { a: [1], s: 1.3 });
  });
  return { x: +(cx + dx * 0.8).toFixed(2), z: +(cz + dz * 0.8).toFixed(2), y: +y.toFixed(3), yaw: Math.atan2(dx, dz), line: [-dx, -dz] };
}
/* Roofless old house: broken stone walls with a doorway and a window hole, rubble, a fig tree growing inside */
function efcLcRuin(x, z, turn, seed = 1) {
  const S = efcLcStyle({ key: 'stone', seed }), R = S.R, t = 0.45, X0 = -3.6, X1 = 3.6, Z0 = -2.8, Z1 = 2.8; S.t = t;
  return efcLcOn(x, z, turn, 4.4, 3.6, (M) => {
    efcLcWall(S, 'x', Z1 - t / 2, X0, 0.2, 1, 0, 2.3, [{ a0: -1.6, a1: -0.1, b0: 0, b1: 2.1, kind: 'open' }]);
    efcLcWall(S, 'x', Z1 - t / 2, 0.2, X1 - 1.4, 1, 0, 1.3, []);
    efcLcWall(S, 'z', X0 + t / 2, Z0 + t, Z1 - t, -1, 0, 2.7, [efcLcWin(0, 0.9, { kind: 'gap', sh: null })]);
    efcLcWall(S, 'x', Z0 + t / 2, X0, 0.8, -1, 0, 2.2, []); efcLcWall(S, 'x', Z0 + t / 2, 0.8, X1, -1, 0, 1.0, []);
    efcLcWall(S, 'z', X1 - t / 2, Z0 + t, 0.2, 1, 0, 1.0, []);
    for (const [a, b, k] of [[2.4, 2.3, 1], [2.9, 1.2, 2], [-2.4, -1.9, 3], [1.2, -1.9, 4]]) M.place(PF.rubble(k, 0.9), a, 0, b, R() * TAU);
    for (let i = 0; i < 9; i++) M.place(PF.efcLcRock(0.35, 1 + (i % 4)), R.range(1.4, 4.4), 0, R.range(0.6, 3.8), R() * TAU, { nocol: true });
    M.place(PF.cyFig(3.6, seed), 0.9, 0, -0.6, 0, { tint: [0.62, 0.64, 0.56] }); M.place(PF.cyClimber('ivy', 2.4, 2.2), -2.4, 0, Z1 + 0.02, 0, { nocol: true, tint: [0.72, 0.72, 0.68] });
  });
}

/* ---------- Furniture and yard pieces (prefabs; backs against the wall at z = 0 or centred, front towards +z) ---------- */
/* On a wall (back at z = 0, centred on y = 0): woven kilim, family pictures, the Occupier's district map or pinned orders */
PF.efcLcHanging = (kind) => prefab('efcLcHanging_' + kind, (M) => {
  M.local(1); M.cls = 1; const T = EFC_LC_TINT;
  if (kind === 'kilim') {
    M.color(T.oak); M.boxB('wood', -0.85, 0.85, 0.6, 0.64, 0, 0.04);
    [[0.6, 0.18, 0.14], [0.86, 0.74, 0.5], [0.2, 0.3, 0.4], [0.86, 0.74, 0.5], [0.6, 0.18, 0.14], [0.78, 0.5, 0.2], [0.6, 0.18, 0.14]].forEach((c, i) => { M.color(c); M.boxB('canvas', -0.78, 0.78, 0.6 - (i + 1) * 0.17, 0.6 - i * 0.17, 0, 0.015); });
    M.color([0.2, 0.3, 0.4]); for (const x of [-0.5, 0, 0.5]) { M.save().move(x, 0.005, 0.017).rotZ(Math.PI / 4); M.boxB('canvas', -0.12, 0.12, -0.12, 0.12, 0, 0.004); M.restore(); }
  } else if (kind === 'frames') {
    for (const [x, y, w, h, c] of [[-0.45, 0.05, 0.22, 0.28, [0.62, 0.55, 0.44]], [0.1, 0.12, 0.17, 0.21, [0.5, 0.56, 0.58]], [0.52, 0, 0.15, 0.19, [0.68, 0.6, 0.46]]]) {
      M.color(T.oak); M.boxB('wood', x - w, x + w, y - h, y + h, 0, 0.025); M.color([0.92, 0.89, 0.8]); M.boxB('paint', x - w + 0.03, x + w - 0.03, y - h + 0.03, y + h - 0.03, 0.025, 0.029);
      M.color(c); M.boxB('paint', x - w + 0.07, x + w - 0.07, y - h + 0.07, y + h - 0.07, 0.029, 0.031); M.color(c.map((v) => v * 0.35)); M.boxB('paint', x - w * 0.3, x + w * 0.3, y - h + 0.07, y + h * 0.15, 0.031, 0.033); M.boxB('paint', x - w * 0.16, x + w * 0.16, y + h * 0.15, y + h * 0.42, 0.031, 0.033); // someone standing
    }
  } else if (kind === 'map') {
    M.color(T.oak); M.boxB('wood', -0.95, 0.95, -0.65, 0.65, 0, 0.02); M.color([0.86, 0.8, 0.62]); M.boxB('paint', -0.9, 0.9, -0.6, 0.6, 0.02, 0.024);
    M.color([0.5, 0.62, 0.68]); M.boxB('paint', -0.9, -0.45, -0.6, 0.6, 0.024, 0.026); M.color([0.62, 0.66, 0.44]); M.boxB('paint', 0.05, 0.75, 0.05, 0.5, 0.024, 0.026); M.boxB('paint', -0.3, 0.3, -0.5, -0.15, 0.024, 0.026);
    M.color([0.4, 0.3, 0.24]); for (const [x0, x1, y0, y1] of [[-0.45, 0.9, -0.07, -0.045], [0.0, 0.025, -0.6, 0.6], [0.0, 0.5, 0.3, 0.325]]) M.boxB('paint', x0, x1, y0, y1, 0.026, 0.028);
    M.color([0.75, 0.12, 0.1]); for (const [x, y] of [[0.01, -0.06], [0.5, 0.31], [-0.4, -0.06], [0.2, -0.3]]) M.boxB('plastic', x - 0.025, x + 0.025, y - 0.025, y + 0.025, 0.026, 0.05);
  } else {
    const R = rngOf(77); M.color([0.5, 0.38, 0.26]); M.boxB('cardboard', -0.6, 0.6, -0.4, 0.4, 0, 0.02);
    for (const [x, y, a] of [[-0.38, 0.08, 0.04], [-0.05, -0.05, -0.05], [0.33, 0.1, 0.02]]) { M.save().move(x, y, 0.021).rotZ(a); M.color([0.92, 0.9, 0.84]); M.boxB('paint', -0.13, 0.13, -0.19, 0.19, 0, 0.003); M.color([0.72, 0.14, 0.1]); M.boxB('paint', -0.02, 0.02, 0.15, 0.18, 0.003, 0.02); M.color([0.25, 0.25, 0.27]); for (let i = 0; i < 6; i++) M.boxB('paint', -0.1, R.range(0.0, 0.1), 0.1 - i * 0.045, 0.112 - i * 0.045, 0.003, 0.004); M.restore(); }
  }
});
PF.efcLcHearth = () => prefab('efcLcHearth', (M) => {
  M.color([0.9, 0.84, 0.74]).local(1); for (const s of [-1, 1]) M.boxB('stone', s > 0 ? 0.55 : -0.85, s > 0 ? 0.85 : -0.55, 0, 1.25, 0, 0.6);
  M.boxB('stone', -0.95, 0.95, 1.25, 1.45, 0, 0.7, { bevel: 0.02 }); M.color([0.97, 0.95, 0.9]); M.boxB('plaster', -0.7, 0.7, 1.45, 2.75, 0, 0.45);
  M.color([0.08, 0.07, 0.07]); M.boxB('charred', -0.55, 0.55, 0, 1.25, 0, 0.05); M.boxB('charred', -0.55, 0.55, 0, 0.05, 0.05, 0.55);
  for (let i = 0; i < 4; i++) { M.save().move(-0.25 + i * 0.12, 0.1, 0.3).rotY(0.9 * i).rotZ(1.4); M.color([0.3, 0.22, 0.16]); M.cyl('wood', 0.045, 0.45, 6); M.restore(); }
  M.color([0.16, 0.16, 0.17]); M.save().move(0.5, 1.45, 0.45); M.lathe('steel', [[0, 0], [0.1, 0], [0.12, 0.14], [0.06, 0.2], [0, 0.2]], 10); M.restore();
  M.color([0.7, 0.42, 0.28]); M.save().move(-0.6, 1.45, 0.45); M.lathe('concrete', [[0, 0], [0.06, 0], [0.09, 0.12], [0.04, 0.22], [0.05, 0.26], [0, 0.26]], 10); M.restore();
  M.col(-0.95, 0.95, 0, 1.45, 0, 0.65, 'concrete'); M.col(-0.7, 0.7, 1.45, 2.75, 0, 0.45, 'concrete');
});
/* Shelf with goods: seed 1 kitchen jars, 2 stores, 3 bottles */
PF.efcLcShelf = (w = 1.6, seed = 1) => prefab(`efcLcShelf${w}_${seed}`, (M) => {
  const R = rngOf(seed * 41 + 3); M.color([0.46, 0.33, 0.22]).local(1);
  for (const s of [-1, 1]) M.boxB('wood', s * w / 2 - 0.025, s * w / 2 + 0.025, 0, 1.95, -0.16, 0.16);
  for (const y of [0.12, 0.7, 1.25, 1.8]) M.boxB('wood', -w / 2, w / 2, y, y + 0.03, -0.16, 0.16);
  const cols = seed === 3 ? [[0.16, 0.3, 0.16], [0.36, 0.2, 0.1], [0.7, 0.74, 0.7]] : [[0.74, 0.46, 0.3], [0.86, 0.83, 0.74], [0.34, 0.44, 0.46], [0.72, 0.6, 0.34]];
  for (const y of [0.15, 0.73, 1.28]) for (let x = -w / 2 + 0.12; x < w / 2 - 0.08; x += seed === 3 ? 0.11 : 0.2) {
    if (R() < 0.18) continue; M.color(R.pick(cols)); M.save().move(x, y, R.range(-0.05, 0.05));
    if (seed === 3) M.lathe('plastic', [[0, 0], [0.036, 0], [0.036, 0.18], [0.013, 0.24], [0.013, 0.3], [0, 0.3]], 7); else if (R() < 0.6) M.lathe('concrete', [[0, 0], [0.06, 0], [0.085, 0.1], [0.07, 0.2], [0.05, 0.22], [0, 0.22]], 8); else M.boxB('cardboard', -0.08, 0.08, 0, R.range(0.12, 0.3), -0.09, 0.09);
    M.restore();
  }
  M.col(-w / 2, w / 2, 0, 1.95, -0.17, 0.17, 'wood');
});
PF.efcLcDresser = (seed = 1) => prefab('efcLcDresser' + seed, (M) => {
  M.color([0.36, 0.45, 0.42]).local(1); M.boxB('paintwood', -0.65, 0.65, 0.06, 0.9, -0.24, 0.24, { bevel: 0.01 }); M.color([0.5, 0.37, 0.25]); M.boxB('wood', -0.7, 0.7, 0.9, 0.94, -0.26, 0.28);
  M.color([0.3, 0.38, 0.36]); for (const x of [-0.33, 0.33]) M.boxB('paintwood', x - 0.28, x + 0.28, 0.14, 0.82, 0.24, 0.255); M.color([0.75, 0.62, 0.3]); for (const x of [-0.1, 0.1]) M.boxB('steel', x - 0.015, x + 0.015, 0.46, 0.52, 0.255, 0.28);
  M.color([0.36, 0.45, 0.42]); for (const y of [1.25, 1.6]) M.boxB('paintwood', -0.62, 0.62, y, y + 0.03, -0.24, 0); for (const s of [-1, 1]) M.boxB('paintwood', s * 0.62 - 0.02, s * 0.62 + 0.02, 0.94, 1.95, -0.24, 0);
  for (let i = 0; i < 6; i++) { M.color(i % 2 ? [0.9, 0.88, 0.82] : [0.36, 0.5, 0.6]); M.save().move(-0.5 + i * 0.2, 1.39 + (i % 2) * 0.35, -0.16).rotX(Math.PI / 2 - 0.15); M.cyl('plastic', 0.09, 0.012, 10); M.restore(); }
  M.color([0.7, 0.42, 0.28]); M.save().move(0.35 * (seed === 1 ? 1 : -1), 0.94, 0.05); M.lathe('concrete', [[0, 0], [0.09, 0], [0.13, 0.12], [0.1, 0.2], [0, 0.2]], 10); M.restore();
  M.col(-0.7, 0.7, 0, 0.94, -0.26, 0.28, 'wood'); M.col(-0.65, 0.65, 0.94, 1.95, -0.26, 0, 'wood');
});
PF.efcLcSink = () => prefab('efcLcSink', (M) => {
  M.color([0.92, 0.88, 0.8]).local(1); M.boxB('stone', -0.75, 0.75, 0, 0.78, -0.3, 0.3); M.color([0.8, 0.78, 0.74]); M.boxB('stone', -0.8, 0.8, 0.78, 0.9, -0.32, 0.34, { bevel: 0.015 });
  M.color([0.2, 0.2, 0.2]); M.boxB('dark', -0.6, 0, 0.9, 0.905, -0.2, 0.22); M.color([0.75, 0.6, 0.3]); M.tube('steel', 0.014, [[-0.3, 0.9, -0.28], [-0.3, 1.2, -0.28], [-0.3, 1.22, -0.12], [-0.3, 1.14, -0.08]], 6);
  M.color([0.3, 0.42, 0.52]); M.boxB('canvas', 0.15, 0.6, 0.1, 0.74, 0.3, 0.315); M.color([0.5, 0.52, 0.52]); M.save().move(0.45, 0.9, 0); M.lathe('steel', [[0, 0], [0.14, 0], [0.16, 0.16], [0.15, 0.16], [0.13, 0.02], [0, 0.02]], 12); M.restore();
  M.col(-0.8, 0.8, 0, 0.9, -0.32, 0.32, 'concrete');
});
/* Bed 1.4 x 2.1 m, head towards -z */
PF.efcLcBed = (k = 0) => prefab('efcLcBed' + k, (M) => {
  M.color([0.42, 0.29, 0.19]).local(1); M.boxB('wood', -0.7, 0.7, 0.18, 0.32, -1.05, 1.05); M.boxB('wood', -0.72, 0.72, 0, 1.05, -1.1, -1.04, { bevel: 0.01 }); M.boxB('wood', -0.72, 0.72, 0, 0.55, 1.04, 1.1, { bevel: 0.01 });
  M.color([0.9, 0.88, 0.82]); M.boxB('canvas', -0.66, 0.66, 0.32, 0.52, -1.02, 1.02, { bevel: 0.05 }); M.color([[0.46, 0.2, 0.16], [0.24, 0.36, 0.42], [0.5, 0.46, 0.3]][k]); M.boxB('laine', -0.7, 0.7, 0.34, 0.55, -0.4, 1.03, { bevel: 0.05 });
  M.color([0.95, 0.94, 0.9]); for (const x of [-0.33, 0.33]) M.boxB('canvas', x - 0.28, x + 0.28, 0.5, 0.64, -0.98, -0.62, { bevel: 0.05 });
  M.col(-0.72, 0.72, 0, 0.55, -1.1, 1.1, 'wood');
});
PF.efcLcWardrobe = () => prefab('efcLcWardrobe', (M) => {
  M.color([0.44, 0.3, 0.2]).local(1); M.boxB('wood', -0.6, 0.6, 0.08, 1.95, -0.28, 0.28, { bevel: 0.01 }); M.color([0.36, 0.24, 0.16]); M.boxB('wood', -0.66, 0.66, 1.95, 2.03, -0.32, 0.32, { bevel: 0.015 });
  for (const x of [-0.3, 0.3]) M.boxB('wood', x - 0.26, x + 0.26, 0.2, 1.85, 0.28, 0.3); M.color([0.7, 0.6, 0.35]); for (const x of [-0.06, 0.06]) M.boxB('steel', x - 0.012, x + 0.012, 1.0, 1.1, 0.3, 0.33);
  M.col(-0.62, 0.62, 0, 2.0, -0.3, 0.3, 'wood');
});
PF.efcLcBench = () => prefab('efcLcBench', (M) => {
  M.color([0.5, 0.37, 0.25]).local(1); M.boxB('wood', -0.8, 0.8, 0.42, 0.48, -0.2, 0.2, { bevel: 0.01 }); for (const s of [-1, 1]) M.boxB('wood', s * 0.66 - 0.04, s * 0.66 + 0.04, 0, 0.42, -0.17, 0.17);
  M.col(-0.8, 0.8, 0, 0.48, -0.2, 0.2, 'wood');
});
PF.efcLcPew = () => prefab('efcLcPew', (M) => {
  M.color([0.4, 0.28, 0.18]).local(1); M.boxB('wood', -0.95, 0.95, 0.42, 0.47, -0.2, 0.22); M.boxB('wood', -0.95, 0.95, 0.47, 0.92, 0.2, 0.25); for (const s of [-1, 1]) M.boxB('wood', s * 0.92 - 0.03, s * 0.92 + 0.03, 0, 0.92, -0.2, 0.25);
  M.col(-0.95, 0.95, 0, 0.5, -0.2, 0.25, 'wood');
});
PF.efcLcSacks = (seed = 1) => prefab('efcLcSacks' + seed, (M) => {
  const R = rngOf(seed * 19); M.local(1); [[-0.5, 0, 0], [0, 0, 0.05], [0.5, 0, 0], [-0.25, 0.34, 0], [0.27, 0.34, 0.03]].forEach(([x, y, z]) => { const k = R.range(0.85, 1.05); M.color([0.86 * k, 0.76 * k, 0.56 * k]); M.save().move(x, y, z).rotY(R.range(-0.2, 0.2)); M.boxB('burlap', -0.24, 0.24, 0, 0.36, -0.34, 0.34, { bevel: 0.1 }); M.restore(); });
  M.col(-0.75, 0.75, 0, 0.55, -0.34, 0.36, 'dirt');
});
/* Two wine casks on their rest */
PF.efcLcCasks = () => prefab('efcLcCasks', (M) => {
  M.local(1); M.color([0.36, 0.26, 0.18]); for (const z of [-0.4, 0.4]) M.boxB('wood', -1.0, 1.0, 0, 0.2, z - 0.06, z + 0.06);
  for (const x of [-0.5, 0.5]) { M.save().move(x, 0.56, -0.6).rotX(Math.PI / 2); M.color([0.52, 0.37, 0.24]); M.lathe('wood', [[0, 0], [0.33, 0], [0.42, 0.35], [0.45, 0.6], [0.42, 0.85], [0.33, 1.2], [0, 1.2]], 14); M.color([0.25, 0.24, 0.23]); for (const [y, r] of [[0.12, 0.372], [0.4, 0.434], [0.78, 0.434], [1.05, 0.378]]) { M.save().move(0, y, 0); M.cyl('steel', r + 0.006, 0.05, 14, { caps: '' }); M.restore(); } M.restore(); }
  M.col(-1.0, 1.0, 0, 1.0, -0.62, 0.62, 'wood');
});
PF.efcLcTrough = () => prefab('efcLcTrough', (M) => {
  M.color([0.86, 0.8, 0.7]).local(1); M.boxB('stone', -1.0, 1.0, 0, 0.18, -0.32, 0.32); for (const s of [-1, 1]) { M.boxB('stone', -1.0, 1.0, 0.18, 0.55, s * 0.27 - 0.05, s * 0.27 + 0.05); M.boxB('stone', s * 0.95 - 0.05, s * 0.95 + 0.05, 0.18, 0.55, -0.22, 0.22); }
  M.color(EFC_LC_TINT.hay); M.boxB('burlap', -0.9, 0.9, 0.18, 0.46, -0.22, 0.22, { bevel: 0.05 }); M.col(-1.0, 1.0, 0, 0.55, -0.32, 0.32, 'concrete');
});
/* Tools on a wall rail (the wall at z = 0): fork, spade, rake, scythe, coil of rope */
PF.efcLcTools = () => prefab('efcLcTools', (M) => {
  M.local(1); M.color([0.36, 0.26, 0.18]); M.boxB('wood', -0.9, 0.9, 1.6, 1.7, 0, 0.05); M.cls = 1;
  for (const [x, k] of [[-0.7, 0], [-0.3, 1], [0.1, 2]]) { M.color([0.62, 0.48, 0.32]); M.save().move(x, 0.35, 0.07); M.cyl('wood', 0.016, 1.4, 6); M.restore(); M.color([0.3, 0.3, 0.3]); if (k === 1) M.boxB('steel', x - 0.1, x + 0.1, 0.08, 0.38, 0.06, 0.08); else { M.boxB('steel', x - 0.14, x + 0.14, 0.35, 0.38, 0.06, 0.09); for (let i = -2; i <= 2; i++) M.boxB('steel', x + i * 0.065 - 0.008, x + i * 0.065 + 0.008, k ? 0.27 : 0.06, 0.35, 0.065, 0.082); } }
  M.color([0.66, 0.54, 0.34]); M.save().move(0.6, 1.35, 0.06).rotX(Math.PI / 2); M.lathe('burlap', [[0.16, 0], [0.24, 0], [0.24, 0.08], [0.16, 0.08], [0.16, 0]], 14); M.restore();
});
PF.efcLcClothesline = () => prefab('efcLcClothesline', (M) => {
  M.local(1); M.color([0.45, 0.4, 0.34]); for (const s of [-1, 1]) { M.save().move(s * 1.8, 0, 0); M.cyl('wood', 0.04, 1.9, 6); M.restore(); }
  M.color([0.8, 0.8, 0.76]); M.cls = 1; M.boxB('steel', -1.8, 1.8, 1.8, 1.808, -0.004, 0.004);
  for (const [x, w, h, c] of [[-1.3, 0.7, 0.9, [0.95, 0.94, 0.9]], [-0.4, 0.55, 0.6, [0.46, 0.56, 0.62]], [0.4, 0.8, 1.0, [0.92, 0.86, 0.72]], [1.25, 0.5, 0.55, [0.66, 0.32, 0.26]]]) { M.color(c); clothPiece(M, [x - w / 2, 1.8 - h, 0], [x + w / 2, 1.8 - h, 0], [x + w / 2, 1.8, 0], [x - w / 2, 1.8, 0], [0, 0, 1]); }
});
/* --- the Occupier's things --- */
PF.efcLcCot = () => prefab('efcLcCot', (M) => {
  M.color([0.34, 0.37, 0.31]).local(1); M.boxB('canvas', -0.95, 0.95, 0.36, 0.42, -0.36, 0.36, { bevel: 0.02 }); M.color([0.3, 0.3, 0.28]); for (const x of [-0.8, 0, 0.8]) for (const s of [-1, 1]) M.boxB('steel', x - 0.015, x + 0.015, 0, 0.36, s * 0.32 - 0.015, s * 0.32 + 0.015);
  M.color([0.46, 0.44, 0.36]); M.boxB('laine', 0.45, 0.9, 0.42, 0.56, -0.3, 0.3, { bevel: 0.05 }); M.col(-0.95, 0.95, 0, 0.45, -0.36, 0.36, 'wood');
});
PF.efcLcFootlocker = () => prefab('efcLcFootlocker', (M) => {
  M.color([0.32, 0.36, 0.29]).local(1); M.boxB('paint', -0.45, 0.45, 0.02, 0.42, -0.24, 0.24, { bevel: 0.015 }); M.color([0.24, 0.27, 0.22]); M.boxB('paint', -0.46, 0.46, 0.33, 0.35, -0.25, 0.25); M.color([0.6, 0.6, 0.58]); M.boxB('steel', -0.05, 0.05, 0.28, 0.38, 0.24, 0.26);
  M.col(-0.45, 0.45, 0, 0.42, -0.24, 0.24, 'metal');
});
/* Rifles standing in a rack (simple shapes), back at z = -0.2 */
PF.efcLcGunRack = () => prefab('efcLcGunRack', (M) => {
  M.color([0.32, 0.36, 0.29]).local(1); M.boxB('paint', -0.8, 0.8, 0, 0.12, -0.2, 0.2); M.boxB('paint', -0.8, 0.8, 0.95, 1.02, -0.2, -0.06); for (const s of [-1, 1]) M.boxB('paint', s * 0.78 - 0.03, s * 0.78 + 0.03, 0.12, 1.3, -0.2, -0.12); M.cls = 1;
  for (let i = 0; i < 5; i++) { M.save().move(-0.56 + i * 0.28, 0.12, 0.05).rotX(-0.14); M.color([0.12, 0.12, 0.12]); M.boxB('steel', -0.02, 0.02, 0.28, 0.6, -0.035, 0.035); M.boxB('steel', -0.01, 0.01, 0.6, 1.08, -0.01, 0.01); M.boxB('steel', -0.016, 0.016, 0.32, 0.5, 0.03, 0.16); M.color([0.36, 0.25, 0.16]); M.boxB('wood', -0.02, 0.02, 0, 0.28, -0.06, 0.03); M.boxB('wood', -0.022, 0.022, 0.6, 0.8, -0.025, 0.025); M.restore(); }
  M.col(-0.8, 0.8, 0, 1.2, -0.2, 0.2, 'metal');
});
/* Field desk with a radio set, a lit screen, headphones and papers; the operator sits on the +z side */
PF.efcLcRadioDesk = () => prefab('efcLcRadioDesk', (M) => {
  M.color([0.34, 0.37, 0.3]).local(1); M.boxB('paint', -0.9, 0.9, 0.72, 0.76, -0.4, 0.4, { bevel: 0.008 }); for (const x of [-0.85, 0.85]) for (const z of [-0.35, 0.35]) M.boxB('steel', x - 0.02, x + 0.02, 0, 0.72, z - 0.02, z + 0.02);
  M.color([0.24, 0.27, 0.22]); M.boxB('paint', -0.75, -0.1, 0.76, 1.12, -0.36, 0.0, { bevel: 0.012 }); M.boxB('paint', -0.68, -0.2, 1.12, 1.36, -0.34, -0.04, { bevel: 0.012 }); M.cls = 1;
  M.color([0.1, 0.11, 0.1]); M.boxB('dark', -0.68, -0.4, 0.84, 1.04, 0, 0.006); M.color([0.7, 0.7, 0.66]); for (let i = 0; i < 3; i++) for (const y of [0.86, 0.98]) { M.save().move(-0.33 + i * 0.08, y, 0).rotX(Math.PI / 2); M.cyl('steel', 0.022, 0.025, 8); M.restore(); }
  M.color([1.6, 0.9, 0.25]); M.boxB('bulb', -0.64, -0.46, 0.94, 0.99, 0.006, 0.009); M.color([0.2, 1.2, 0.4]); M.boxB('bulb', -0.62, -0.6, 1.2, 1.22, -0.04, -0.034);
  M.color([0.2, 0.22, 0.2]); M.boxB('plastic', 0.15, 0.75, 0.76, 0.79, -0.28, 0.1); M.save().move(0.45, 0.79, -0.28).rotX(-0.2); M.boxB('plastic', -0.3, 0.3, 0, 0.4, -0.02, 0.02); M.color([0.25, 0.7, 0.75]); M.boxB('bulb', -0.27, 0.27, 0.03, 0.37, 0.02, 0.022); M.color([0.05, 0.2, 0.22]); for (const y of [0.1, 0.18, 0.27]) M.boxB('bulb', -0.24, 0.1 + y * 0.4, y, y + 0.03, 0.022, 0.024); M.restore();
  M.color([0.92, 0.9, 0.82]); M.boxB('cardboard', 0.0, 0.2, 0.76, 0.768, 0.12, 0.36); M.color([0.12, 0.12, 0.12]); M.tube('rubber', 0.012, [[-0.72, 1.36, -0.3], [-0.74, 2.0, -0.32]], 4);
  M.col(-0.9, 0.9, 0, 0.78, -0.4, 0.4, 'metal'); M.lamp(0.45, 1.05, 0.0, [0.4, 0.9, 1.0], 0.35, 2.5, 0);
});
/* Map table: a relief map under a lamp, pins and a ruler */
PF.efcLcMapTable = () => prefab('efcLcMapTable', (M) => {
  const R = rngOf(77); M.color([0.42, 0.33, 0.23]).local(1); M.boxB('wood', -1.0, 1.0, 0.8, 0.86, -0.65, 0.65, { bevel: 0.01 }); for (const x of [-0.9, 0.9]) for (const z of [-0.55, 0.55]) M.boxB('wood', x - 0.04, x + 0.04, 0, 0.8, z - 0.04, z + 0.04);
  M.cls = 1; M.color([0.84, 0.8, 0.66]); M.boxB('cardboard', -0.85, 0.85, 0.86, 0.866, -0.52, 0.52); M.color([0.5, 0.6, 0.42]); for (let i = 0; i < 7; i++) { const x = R.range(-0.65, 0.4), z = R.range(-0.4, 0.2); M.boxB('cardboard', x, x + R.range(0.12, 0.4), 0.866, 0.868, z, z + R.range(0.08, 0.25)); }
  M.color([0.35, 0.33, 0.3]); M.boxB('cardboard', -0.85, 0.85, 0.868, 0.87, 0.05, 0.07); for (const [x, z, c] of [[-0.4, 0.06, [0.8, 0.15, 0.1]], [0.1, -0.2, [0.8, 0.15, 0.1]], [0.5, 0.3, [0.15, 0.3, 0.7]], [-0.2, 0.35, [0.8, 0.15, 0.1]]]) { M.color(c); M.save().move(x, 0.866, z); M.cyl('plastic', 0.02, 0.06, 6, { r1: 0 }); M.restore(); }
  M.col(-1.0, 1.0, 0, 0.87, -0.65, 0.65, 'wood');
});
/* Ammunition boxes stacked three and two */
PF.efcLcAmmo = () => prefab('efcLcAmmo', (M) => {
  M.local(1); for (const [x, y, z] of [[-0.42, 0, 0], [0.42, 0, 0.03], [0, 0.34, 0], [-0.42, 0, -0.5], [0.42, 0, -0.48]]) { M.color([0.33, 0.37, 0.27]); M.boxB('paintwood', x - 0.4, x + 0.4, y, y + 0.32, z - 0.21, z + 0.21, { bevel: 0.01 }); M.color([0.24, 0.27, 0.2]); for (const s of [-0.28, 0.28]) M.boxB('paintwood', x + s - 0.03, x + s + 0.03, y - 0.002, y + 0.33, z - 0.22, z + 0.22); M.color([0.82, 0.76, 0.4]); M.boxB('paintwood', x - 0.12, x + 0.12, y + 0.12, y + 0.18, z + 0.21, z + 0.214); }
  M.col(-0.84, 0.84, 0, 0.5, -0.72, 0.25, 'wood');
});
/* Lattice radio mast h m, guyed, red lamp */
PF.efcLcMast = (h = 14) => prefab('efcLcMast' + h, (M) => {
  M.local(1); M.color([0.66, 0.64, 0.6]); M.boxB('concrete', -0.6, 0.6, 0, 0.25, -0.6, 0.6); const w = 0.26;
  for (let y = 0; y < h; y += 2) { const c = (y / 2) % 2 ? [0.86, 0.85, 0.82] : [0.7, 0.16, 0.12]; M.color(c); for (const [x, z] of [[-w, -w], [w, -w], [w, w], [-w, w]]) M.boxB('paint', x - 0.03, x + 0.03, y + 0.25, y + 2.25, z - 0.03, z + 0.03); M.cls = 1; for (const s of [-1, 1]) { M.tube('paint', 0.016, [[-w, y + 0.3, s * w], [w, y + 1.25, s * w], [-w, y + 2.2, s * w]], 4); M.tube('paint', 0.016, [[s * w, y + 0.3, w], [s * w, y + 1.25, -w], [s * w, y + 2.2, w]], 4); } M.cls = 0; }
  M.color([0.3, 0.3, 0.3]); for (const [x, y, z, r] of [[0.45, h * 0.7, 0, 0.35], [0, h * 0.85, 0.45, 0.28]]) { M.save().move(x, y, z).rotY(Math.atan2(x, z)).rotX(Math.PI / 2); M.color([0.85, 0.85, 0.82]); M.lathe('paint', [[0, 0], [r * 0.6, 0.04], [r, 0.15], [r * 0.95, 0.16], [0, 0.04]], 12); M.restore(); }
  M.color([2.4, 0.3, 0.2]); M.save().move(0, h + 0.3, 0); M.cyl('bulb', 0.08, 0.16, 8); M.restore();
  M.color([0.4, 0.4, 0.4]); M.cls = 1; for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.4; M.tube('steel', 0.012, [[0, h * 0.8, 0], [Math.cos(a) * h * 0.38, 0, Math.sin(a) * h * 0.38]], 3); }
  M.col(-0.35, 0.35, 0, h, -0.35, 0.35, 'metal'); M.col(-0.6, 0.6, 0, 0.25, -0.6, 0.6, 'concrete');
});
/* Petrol pump of the old filling station */
PF.efcLcPump = (c = 0) => prefab('efcLcPump' + c, (M) => {
  M.color([0.6, 0.58, 0.54]).local(1); M.boxB('concrete', -0.45, 0.45, 0, 0.15, -0.35, 0.35); M.color(c ? [0.72, 0.2, 0.14] : [0.86, 0.82, 0.7]); M.boxB('paint', -0.32, 0.32, 0.15, 1.45, -0.22, 0.22, { bevel: 0.04 }); M.color([0.92, 0.9, 0.84]); M.boxB('paint', -0.28, 0.28, 1.45, 1.75, -0.12, 0.12, { bevel: 0.05 });
  M.cls = 1; for (const s of [-1, 1]) { M.color([0.1, 0.1, 0.1]); M.boxB('dark', -0.22, 0.22, 1.0, 1.3, s * 0.22 - 0.004, s * 0.22 + 0.004); M.color([0.85, 0.85, 0.8]); for (const y of [1.06, 1.18]) M.boxB('plastic', -0.15, 0.15, y, y + 0.06, s * 0.226 - 0.003, s * 0.226 + 0.003); }
  M.color([0.1, 0.1, 0.1]); M.tube('rubber', 0.022, [[0.32, 0.4, 0], [0.5, 0.25, 0.05], [0.52, 0.8, 0.05], [0.36, 1.1, 0]], 6); M.boxB('steel', 0.32, 0.4, 0.95, 1.2, -0.03, 0.03);
  M.col(-0.45, 0.45, 0, 1.6, -0.3, 0.3, 'metal');
});
/* Limestone rock, size s (m); a box of collision a little inside its faces */
PF.efcLcRock = (s = 1.6, seed = 1, sq = 0.7) => prefab(`efcLcRock${s}_${seed}_${sq}`, (M) => {
  const R = rngOf(seed * 17 + 5); M.color(R.pick(EFC_LC_TINT.rock)).local(1); rockMesh(M, R, s * 0.62, s * 0.62 * sq, s * 0.52, 9, s > 0.8 ? 12 : 8, s > 0.8 ? 8 : 5, 'rock');
  if (s > 0.8) M.col(-s * 0.46, s * 0.46, 0, s * sq * 1.0, -s * 0.38, s * 0.38, 'concrete');
});

/* ---------- Country: walls, rocks, trees, scrub ---------- */
/* Dry-stone wall along points [x, z], following the ground; h its height (cover). Rounded cap stones on top */
function efcLcStoneWall(pts, h = 1.05) {
  const M = DECOR, R = EFC_LC.R;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = hyp(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2)), ry = -Math.atan2(bz - az, bx - ax);
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n, x = lerp(ax, bx, u), z = lerp(az, bz, u), y = gy0(x, z), l = L / n + 0.12, hh = h + R.range(-0.07, 0.05), c = R.pick(EFC_LC_TINT.dry);
      M.save().move(x, y, z).rotY(ry).color(c).local(1); M.boxB('drystone', -l / 2, l / 2, -0.5, hh, -0.24, 0.24, { bevel: 0.04 });
      for (let a = -l / 2 + 0.2; a < l / 2 - 0.05; a += 0.36) { M.save().move(a, hh - 0.04, R.range(-0.04, 0.04)).rotY(R.range(-0.25, 0.25)).rotZ(R.range(-0.12, 0.12)); M.boxB('drystone', -0.17, 0.17, 0, R.range(0.1, 0.17), -0.25, 0.25, { bevel: 0.05 }); M.restore(); }
      M.col(-l / 2, l / 2, -0.3, hh + 0.06, -0.24, 0.24, 'concrete'); M.restore();
      efcLcKeep(x, z, 0.8);
    }
  }
}
/* A rock on the ground (sunk a little); s size */
/* What `place` puts down keeps its boxes for whoever walks (the ways of the map stay as they are), while looks and shots meet `shape` instead: a box
   turned with a round trunk or rock grows corners nobody sees (U22) */
function efcLcShaped(place, shape) { const n = COL.length; place(); const own = COL.length > n; for (let i = n; i < COL.length; i++) COL[i].noRay = true; if (own) shape(); }
/* An upright oval (half lengths a and b, turned by `rot`) as n boxes side by side along x, for looks and shots only */
function efcLcOval(x, z, a, b, rot, y0, y1, n, m) {
  const c = Math.cos(rot), s = Math.sin(rot), A = c * c / (a * a) + s * s / (b * b), B = c * s * (1 / (b * b) - 1 / (a * a)) * -1, C = s * s / (a * a) + c * c / (b * b), X = Math.sqrt(C / (A * C - B * B)); // the oval: A x2 + 2 B x z + C z2 = 1
  for (let i = 0; i < n; i++) { const p = -X + (2 * X * i) / n, q = p + (2 * X) / n, u = (p + q) / 2, h = Math.sqrt(Math.max(0, B * B * u * u - C * (A * u * u - 1))) / C, w = -B * u / C; WORLD.col({ x0: x + p, x1: x + q, y0, y1, z0: z + w - h, z1: z + w + h }, m, true); }
}
function efcLcRock(x, z, s, sq = 0.7) { const R = EFC_LC.R, q = Math.round(s * 5) / 5; const pf = PF.efcLcRock(q, 1 + Math.floor(R() * 7), sq), y = gy0(x, z) - q * 0.08, a = R() * TAU; efcLcShaped(() => DECOR.place(pf, x, y, z, a), () => { for (const [y0, y1, k] of [[0, 0.66, 1], [0.66, 0.92, 0.7]]) efcLcOval(x, z, q * 0.52 * k, q * 0.45 * k, a, y + q * sq * y0, y + q * sq * y1, q > 2 ? 6 : 4, 'concrete'); }); efcLcKeep(x, z, s * 0.6); }
/* An outcrop: a big rock, two or three beside it and stones at its foot */
function efcLcOutcrop(x, z, s) {
  const R = EFC_LC.R, a0 = R() * TAU; efcLcRock(x, z, s, 0.85);
  for (let i = 0, n = 2 + Math.floor(R() * 2); i < n; i++) { const a = a0 + i * 2.1, d = s * R.range(0.62, 0.85); efcLcRock(x + Math.cos(a) * d, z + Math.sin(a) * d, s * R.range(0.4, 0.62), 0.65); }
  for (let i = 0; i < 7; i++) { const a = R() * TAU, d = s * R.range(0.8, 1.5), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; DECOR.place(PF.efcLcRock(0.4, 1 + (i % 5)), px, gy0(px, pz) - 0.05, pz, a, { nocol: true, cls: 2 }); }
}
const efcLcTree = (pf, x, z, r = 0.9, tint = [0.74, 0.74, 0.66]) => {
  const y = gy0(x, z) - 0.08, a = EFC_LC.R() * TAU, c = Math.cos(a), s = Math.sin(a);
  efcLcShaped(() => DECOR.place(pf, x, y, z, a, { tint }), () => { for (const b of pf.cols) { const u = (b.x0 + b.x1) / 2, w = (b.z0 + b.z1) / 2, h = Math.min(b.x1 - b.x0, b.z1 - b.z0) * 0.45, px = x + u * c + w * s, pz = z - u * s + w * c; WORLD.col({ x0: px - h, x1: px + h, y0: y + b.y0, y1: y + b.y1 + 0.05, z0: pz - h, z1: pz + h }, b.m, true); } });
  efcLcKeep(x, z, r);
};
/* Meltem's olive and Simoun's stone pine with a second, darker layer of leaf cards inside, so the crown stays full at range */
PF.efcLcOlive = (h = 4.4, seed = 1) => prefab(`efcLcOlive${h}_${seed}`, (M) => {
  const R = rngOf(seed * 23 + 3), dark = [[0.5, 0.56, 0.44], [0.42, 0.48, 0.36], [0.58, 0.62, 0.5]]; M.put(PF.cyOlive(h, seed)); M.swFn = swCrown(0, 0, h * 0.5, h + 0.8, 2.8, 0.75);
  cyCanopy(M, 0, h * 0.86, 0, 1.9, 0.85, 1.9, 90, 1.3, CYF.olive, R, dark);
});
PF.efcLcPine = (h = 9, seed = 1) => prefab(`efcLcPine${h}_${seed}`, (M) => {
  const R = rngOf(seed * 31 + 5), r = h * 0.38; M.put(PF.efcStonePine(h, 1, seed)); M.swFn = swCrown(0, 0, h * 0.7, h + 0.6, h * 0.5, 0.6);
  cyCanopy(M, 0, h * 0.87, 0, r, h * 0.09, r, Math.round(h * 9), 1.5, CYF.cypress, R, [[0.5, 0.6, 0.42], [0.58, 0.68, 0.48]], { tilt: 0.5 });
});
/* Far trees, plain faceted leaf (efcLeaf): a rounded umbrella of lumps on a forked trunk, and a round olive (82d's are flat discs) */
const efcLcCrown = (M, x, y, z, r, ry, c) => { M.save().move(x, y, z).color(c).local(1); M.lathe('efcLeaf', [[0, -0.6 * ry], [r * 0.8, -0.35 * ry], [r, 0.1 * ry], [r * 0.7, 0.6 * ry], [0, 0.85 * ry]], 7, { sharp: 0.2 }); M.restore(); };
PF.efcLcFarTree = (kind, h = 9, seed = 1) => prefab(`efcLcFar_${kind}${h}_${seed}`, (M) => {
  const R = rngOf(seed * 41 + 7), pine = kind === 'pine', tones = pine ? [[0.2, 0.29, 0.15], [0.17, 0.26, 0.13], [0.23, 0.32, 0.17]] : [[0.33, 0.37, 0.25], [0.29, 0.34, 0.22], [0.37, 0.41, 0.28]];
  M.color([0.34, 0.27, 0.21]).local(1); M.cyl('efcLeaf', 0.24, h * (pine ? 0.74 : 0.5), 5, { r1: 0.13 });
  for (let i = 0; i < 4; i++) { const a = (i / 3) * TAU + seed, d = i < 3 ? h * 0.17 : 0; efcLcCrown(M, Math.cos(a) * d, h * (pine ? 0.76 : 0.62) + (i === 3 ? h * 0.1 : R.range(-0.2, 0.2)), Math.sin(a) * d, h * (pine ? 0.2 : 0.24), h * (pine ? 0.17 : 0.3), R.pick(tones)); }
});
function efcLcOlive(x, z) { const R = EFC_LC.R; efcLcTree(PF.efcLcOlive(R.pick([3.8, 4.4, 5]), 1 + Math.floor(R() * 5)), x, z); }
function efcLcCypress(x, z, h = 8) { efcLcTree(PF.cyCypress(h, 1 + Math.floor(EFC_LC.R() * 4)), x, z); }
function efcLcPine(x, z, h = 9) { efcLcTree(PF.efcLcPine(h, 1 + Math.floor(EFC_LC.R() * 4)), x, z); }
/* Olive grove in rows over a rectangle, spacing sp; free ground only */
function efcLcGrove(x0, x1, z0, z1, sp = 7) { const R = EFC_LC.R; for (let x = x0; x <= x1; x += sp) for (let z = z0; z <= z1; z += sp) { const px = x + R.range(-0.9, 0.9), pz = z + R.range(-0.9, 0.9); if (efcLcFree(px, pz, 1.3)) efcLcOlive(px, pz); } }
/* Scrub over the play square (half side r): maquis clumps, dry grass, agaves, stones, clear of the kept spots. No collision under 0.9 m */
function efcLcScrub(r = 72, clumps = 120, tufts = 420) {
  const M = DECOR, R = EFC_LC.R, T = EFC_LC_TINT.maquis, at = (pf, x, z, o) => M.place(pf, x, gy0(x, z) - 0.05, z, R() * TAU, Object.assign({ cls: 2, nocol: true }, o));
  for (let c = 0; c < clumps; c++) {
    const cx = R.range(-r, r), cz = R.range(-r, r);
    for (let k = 0, n = 3 + Math.floor(R() * 5); k < n; k++) { const x = cx + R.range(-2.4, 2.4), z = cz + R.range(-2.4, 2.4); if (efcLcFree(x, z, 0.7)) at(PF.cyBush(R.pick([0.7, 0.85, 1, 1.15]), R() < 0.65 ? 1 : 2), x, z, { tint: R.pick(T) }); }
  }
  for (let i = 0; i < tufts; i++) { const x = R.range(-r, r), z = R.range(-r, r); if (efcLcFree(x, z, 0.3)) at(PF.cyGrass(R.pick([0.7, 0.9, 1.1])), x, z, { tint: R.pick([[0.62, 0.56, 0.42], [0.56, 0.54, 0.4], [0.5, 0.54, 0.36]]) }); }
  for (let i = 0; i < 26; i++) { const x = R.range(-r, r), z = R.range(-r, r); if (efcLcFree(x, z, 1.2)) at(R() < 0.5 ? PF.cyAgave(R.pick([0.8, 1])) : PF.cyOpuntia(R.pick([0.8, 1])), x, z, { cls: 1, tint: [0.62, 0.6, 0.5] }); }
  for (let i = 0; i < 150; i++) { const x = R.range(-r, r), z = R.range(-r, r); if (efcLcFree(x, z, 0.4)) at(PF.efcLcRock(R.pick([0.2, 0.3, 0.45]), 1 + (i % 6)), x, z); }
}
/* Electric line: poles at the points, two sagging wires between them */
function efcLcPoles(pts) {
  const M = DECOR;
  pts.forEach(([x, z], i) => {
    const q = pts[i + 1] || pts[i - 1], ry = -Math.atan2(q[1] - z, q[0] - x) + Math.PI / 2, y = gy0(x, z); M.place(PF.pole(), x, y - 0.1, z, ry); efcLcKeep(x, z, 0.5);
    if (!pts[i + 1]) return;
    for (const s of [-0.75, 0.75]) { const ox = Math.cos(ry) * s, oz = -Math.sin(ry) * s, y1 = gy0(q[0], q[1]), P = []; for (let k = 0; k <= 8; k++) { const t = k / 8; P.push([lerp(x, q[0], t) + ox, lerp(y, y1, t) + 7.75 - 4 * t * (1 - t) * 0.9, lerp(z, q[1], t) + oz]); } M.save().color([0.12, 0.12, 0.12]).local(1); M.cls = 1; M.tube('rubber', 0.018, P, 3); M.restore(); }
  });
}
/* Occupier flag on a pole: red cloth; in a place of yours the green seahorse (98n) */
const EFC_LC_FLAG = { theirs: [0.66, 0.12, 0.1], ours: [0.16, 0.42, 0.2], color: [0.66, 0.12, 0.1] }; // ours: a freed place, set by the town defence (98d)
function efcLcFlag(x, z, h = 8) {
  const M = DECOR, y = gy0(x, z), ours = EFC_LC_FLAG.color === EFC_LC_FLAG.ours; box('steel', x - 0.06, x + 0.06, y, y + h, z - 0.06, z + 0.06, { tint: [0.6, 0.6, 0.58], m: 'metal' });
  M.save().move(x, y + h - 1.6, z).color(ours ? [1, 1, 1] : EFC_LC_FLAG.color).local(1);
  clothPiece(M, [0.07, 0, 0], [2.2, 0, 0], [2.2, 1.4, 0], [0.07, 1.4, 0], [0, 0, 1], { hoist: true, genre: 'drapeau', grp: 'efcLcFlag' + Math.round(x + z), mat: ours ? efcShfMat() : undefined });
  if (ours) efcShfFlagUv(2.13, 1.4);
  M.restore();
  efcLcKeep(x, z, 0.4);
}
/* Low wooden fence with collision, along points */
function efcLcFence(pts) {
  const M = DECOR; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = hyp(bx - ax, bz - az), n = Math.max(1, Math.round(L / 3)), ry = -Math.atan2(bz - az, bx - ax); for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, x = lerp(ax, bx, u), z = lerp(az, bz, u); M.save().move(x, gy0(x, z), z).rotY(ry); M.put(PF.fence(+(L / n).toFixed(1))); M.col(-L / n / 2, L / n / 2, 0, 1.1, -0.06, 0.12, 'wood'); M.restore(); efcLcKeep(x, z, 0.8); } }
}

/* ---------- Ground and horizon ---------- */
const efcLcNz = (x, z, f, s = 0) => { // smooth value noise in 0..1, period f metres
  const u = x / f + 100 + s, v = z / f + 100 + s * 1.7, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = (p, q) => { const n = Math.sin(p * 127.1 + q * 311.7) * 43758.5453; return n - Math.floor(n); };
  const sx = a * a * (3 - 2 * a), sz = b * b * (3 - 2 * b); return lerp(lerp(h(i, j), h(i + 1, j), sx), lerp(h(i, j + 1), h(i + 1, j + 1), sx), sz);
};
/* Hills past the play square: height added at distance r from the centre; top their crest */
function efcLcRim(x, z, top) { const r = hyp(x, z), k = smoothstep(78, 230, r); return k ? k * top * (0.35 + 0.9 * efcLcNz(x, z, 95, 3)) + smoothstep(90, 160, r) * efcLcNz(x, z, 31, 8) * 5 : 0; }
/* How grassy the ground is at (x, z), 0..1: drives both the grass layer and the tint */
const efcLcGrass = (x, z) => smoothstep(0.27, 0.55, efcLcNz(x, z, 17, 21) * 0.65 + efcLcNz(x, z, 6, 33) * 0.35);
/* The ground: splat (paint: roads and tracks), then the relief mesh. Call last, once every plot is levelled. o: other ground layers and tones (94g's forest) */
function efcLcGround(paint, o = {}) {
  const sp = new Splat(), S = SPLAT;
  // grassy patches, painted pixel by pixel; faded at the rim, because the splat's edge pixels stretch to the horizon
  for (let j = 0; j < sp.H; j++) for (let i = 0; i < sp.W; i++) { const x = S.x0 + (i + 0.5) / S.ppm, z = S.z0 + (j + 0.5) / S.ppm; sp.px[(j * sp.W + i) * 4 + 2] = 0.85 * efcLcGrass(x, z) * (1 - smoothstep(71, 77, Math.max(Math.abs(x), Math.abs(z)))); }
  paint(sp);
  for (const [x0, x1, z0, z1] of EFC_LC.floors) {
    sp.rect(1, x0 + 0.1, x1 - 0.1, z0 + 0.1, z1 - 0.1, 0.2, 1, 0.1);
    for (let j = Math.ceil((z0 - S.z0) * S.ppm); j < (z1 - S.z0) * S.ppm; j++) for (let i = Math.ceil((x0 - S.x0) * S.ppm); i < (x1 - S.x0) * S.ppm; i++) if (i >= 0 && j >= 0 && i < sp.W && j < sp.H) sp.px[(j * sp.W + i) * 4 + 2] = 0; // no grass
  }
  EFC_LM.splat = sp;
  MAT.ground = groundMat(sp.finish(0.2), [S.x0, S.z0, S.w, S.d], o.ground || EFC_LM_GROUND);
  const U = MAT.ground.userData.wmU; if (U.tN2) U.tN2.value = U.tN3.value; // the gravel's own normals carry a gloss that turns slopes seen against the sun to white glare
  WORLD.force = 'g';
  const { scrub, dirt, dry, rock } = Object.assign({ scrub: [0.1, 0.135, 0.045], dirt: [0.3, 0.28, 0.225], dry: [0.27, 0.265, 0.135], rock: [0.3, 0.28, 0.25] }, o.tones);
  reliefMesh(100, 500, { ring: 30, seg: 176, tintAt: (x, z, y) => {
    if (EFC_LC.floors.some((f) => x > f[0] - 0.8 && x < f[1] + 0.8 && z > f[2] - 0.8 && z < f[3] + 0.8)) return [dirt[0] * 0.8, dirt[1] * 0.7, dirt[2] * 0.62]; // bare earth indoors
    const r = hyp(x, z), g = efcLcGrass(x, z), n = efcLcNz(x, z, 42, 5), s = smoothstep(76, 110, r) * smoothstep(0.12, 0.48, n * 0.6 + efcLcNz(x, z, 13, 9) * 0.4), c = [0, 1, 2].map((i) => lerp(dirt[i], dry[i], g) * (0.9 + 0.2 * n) * (1 - 0.42 * Math.min(1, sp.at(1, clamp(x, S.x0 + 1, S.x0 + S.w - 1), clamp(z, S.z0 + 1, S.z0 + S.d - 1))))); // pale gravel burns out in this sun
    const hi = smoothstep(24, 44, y) * 0.6; return c.map((v, i) => lerp(lerp(v, scrub[i], s * 0.95), rock[i] * 0.8, hi));
  } });
  WORLD.force = null;
  // where blades may stand: a 0.5 m grid of the kept spots, read by EFC_LC_GRASS once the map is built
  const n = 160, K = new Uint8Array(n * n * 4); for (const k of EFC_LC.keep) for (let j = Math.max(0, Math.floor((k[2] + 80) * 2)); j < Math.min(n * 2, (k[3] + 80) * 2); j++) for (let i = Math.max(0, Math.floor((k[0] + 80) * 2)); i < Math.min(n * 2, (k[1] + 80) * 2); i++) K[j * n * 2 + i] = 1;
  EFC_LC.grid = K;
}
/* Standing dry grass (engine 02nb): on the grassy patches, off roads, tracks and plots. relief: the blades follow the ground (below) */
const EFC_LC_GRASS = {
  relief: true, dens: 42,
  density: (x, z) => {
    const S = EFC_LM.splat, K = EFC_LC.grid; if (!S || !K) return 0; const i = Math.floor((x + 80) * 2), j = Math.floor((z + 80) * 2); if (i < 0 || j < 0 || i > 319 || j > 319 || K[j * 320 + i]) return 0;
    return clamp((0.5 - Math.max(S.at(0, x, z), S.at(1, x, z))) * 3, 0, 1) * (0.05 + 0.95 * efcLcGrass(x, z));
  },
  height: (x, z, r) => (0.12 + 0.2 * r) * (0.6 + 0.7 * efcLcGrass(x, z)),
  colors: [[0.34, 0.34, 0.16], [0.6, 0.58, 0.32], [0.74, 0.66, 0.4]], wind: [0.9, 0.3, 0.45], width: 0.012, amb: 0.7, seed: 9490,
};
/* The engine's grass stands at y 0: for a map with grass.relief, each blade gets its ground height as one more instance attribute */
const efcLcGrassSteps0 = grassSteps;
grassSteps = function* (G) { // eslint-disable-line no-func-assign
  yield* efcLcGrassSteps0(G); if (!G || !G.relief || !GRASS.on) return;
  const m = GRASS.mat, H = THREE.DataUtils.fromHalfFloat;
  m.vertexShader = m.vertexShader.replace('attribute vec4 aGr;', 'attribute vec4 aGr; attribute float aGy;').replace('vec4(aGr.x, 0.0, aGr.y, 1.0)', 'vec4(aGr.x, aGy, aGr.y, 1.0)'); m.needsUpdate = true;
  for (const c of GRASS.chunks) {
    yield; const a = c.mN.geometry.attributes.aGr.array, y = new Float32Array(c.n); let y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < c.n; i++) { y[i] = gy0(c.x0 + H(a[i * 4]), c.z0 + H(a[i * 4 + 1])) - 0.02; y0 = Math.min(y0, y[i]); y1 = Math.max(y1, y[i]); }
    const at = new THREE.InstancedBufferAttribute(y, 1); for (const o of [c.mN, c.mF]) o.geometry.setAttribute('aGy', at);
    c.box.min.y = y0 - 0.2; c.box.max.y = y1 + 1.2; GRASS.bytes += c.n * 4;
  }
};
/* Meltem's pergola with its reed and vine cards toned down: this sun burns them to neon */
function efcLcPergola(...a) { const f = cyPatch; cyPatch = (M, c, s, reg, R, t, o) => f(M, c, s, reg, R, t.map((v, i) => v * [0.6, 0.55, 0.5][i]), o); try { cyPergola(...a); } finally { cyPatch = f; } } // eslint-disable-line no-func-assign
/* Past the play square: olive groves behind terrace walls, cypress rows, stone pines, hamlets, maquis. clear(x, z): keep a view or a road open */
function efcLcFar(seed, o = {}) {
  const M = DECOR, R = rngOf(seed), Y = RELIEF.fn, ok = (x, z) => (Math.abs(x) > 78 || Math.abs(z) > 78) && !(o.clear && o.clear(x, z)), put = (pf, x, z, s) => M.place(pf, x, (hyp(x, z) < 96 ? gy0(x, z) : Y(x, z)) - 0.25, z, R() * TAU, { nocol: true, s });
  const spots = [], find = (r0, r1, gap) => { for (let i = 0; i < 60; i++) { const a = R() * TAU, r = R.range(r0, r1), x = Math.cos(a) * r, z = Math.sin(a) * r; if (ok(x, z) && !spots.some((q) => hyp(q[0] - x, q[1] - z) < gap)) { spots.push([x, z]); return [x, z]; } } return null; };
  for (let k = 0; k < (o.hamlets || 6); k++) { const p = find(105, 210, 50); if (!p) continue; for (let i = 0, n = 3 + Math.floor(R() * 4); i < n; i++) { const a = R() * TAU, d = i ? R.range(8, 18) : 0; efcLcFarHouse(p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d, R, i === 0 && k % 2 === 0); } for (let i = 0; i < 4; i++) put(PF.efcMedTree('cypress', R.pick([8, 10, 12]), 1 + i), p[0] + R.range(-16, 16), p[1] + R.range(-16, 16)); }
  for (let k = 0; k < (o.groves || 16); k++) { const p = find(92, 200, 26); if (!p) continue; const ry = R() * Math.PI, c = Math.cos(ry), s = Math.sin(ry); for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) { const u = i * 7 + R.range(-1, 1), v = j * 7 + R.range(-1, 1), x = p[0] + u * c + v * s, z = p[1] - u * s + v * c; if (ok(x, z)) put(PF.efcLcFarTree('olive', R.pick([3.6, 4.4, 5]), 1 + Math.floor(R() * 5)), x, z); } }
  for (let k = 0; k < (o.pines || 70); k++) { const a = R() * TAU, r = R.range(84, 260), x = Math.cos(a) * r, z = Math.sin(a) * r; if (ok(x, z)) put(R() < 0.75 ? PF.efcLcFarTree('pine', R.pick([6, 7.5, 9]), 1 + (k % 5)) : PF.efcMedTree('cypress', R.pick([7, 9, 11]), 1 + (k % 5)), x, z); }
  for (let k = 0; k < 700; k++) { const a = R() * TAU, r = R.range(80, 175), x = Math.cos(a) * r, z = Math.sin(a) * r; if (ok(x, z)) M.place(PF.cyBush(R.pick([1, 1.15]), R() < 0.6 ? 1 : 2), x, (r < 96 ? gy0(x, z) : Y(x, z)) - 0.1, z, R() * TAU, { nocol: true, s: R.range(1.2, 2.2), tint: R.pick(EFC_LC_TINT.maquis) }); }
}
function efcLcFarHouse(x, z, R, tower) {
  const M = DECOR, w = R.range(6, 10), d = R.range(5.5, 7.5), h = R.pick([3.2, 5.8, 5.8]), S = { key: 'plaster', tint: R.pick(EFC_LC_TINT.lime), roof: R.pick(EFC_LC_TINT.roof) }, rise = d * 0.21;
  M.save().move(x, RELIEF.fn(x, z) - 0.8, z).rotY(R() * TAU).color(S.tint).world(1); M.boxB('plaster', -w / 2, w / 2, 0, h + 0.8, -d / 2, d / 2, { skip: 'yY' });
  for (const s of [-1, 1]) { M.tri3('plaster', [s * w / 2, h + 0.8, -d / 2], [s * w / 2, h + 0.8, d / 2], [s * w / 2, h + 0.8 + rise, 0], [s, 0, 0]); M.color(S.roof); M.quad('rooftiles', [-w / 2 - 0.3, h + 0.65, s * (d / 2 + 0.35)], [w / 2 + 0.3, h + 0.65, s * (d / 2 + 0.35)], [w / 2 + 0.3, h + 0.82 + rise, 0], [-w / 2 - 0.3, h + 0.82 + rise, 0], [0, 0.92, s * 0.39]); M.color(S.tint); }
  M.color([0.16, 0.18, 0.2]).local(1); M.cls = 1; for (const s of [-1, 1]) for (let yy = 1.9; yy < h; yy += 2.7) for (let a = -w / 2 + 1.3; a < w / 2 - 0.8; a += 2.2) M.boxB('dark', a - 0.4, a + 0.4, yy, yy + 1.1, s * d / 2 - 0.03, s * d / 2 + 0.03);
  if (tower) { M.color(EFC_LC_TINT.stone[1]).world(1); M.cls = 0; M.boxB('stone', w / 2 + 0.4, w / 2 + 3.2, 0, h + 6.5, -1.4, 1.4); M.color(S.roof); M.save().move(w / 2 + 1.8, h + 6.5, 0).rotY(Math.PI / 4); M.cyl('rooftiles', 2.2, 1.5, 4, { r1: 0.05 }); M.restore(); }
  M.restore();
}
