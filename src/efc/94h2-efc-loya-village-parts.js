/* The village map's own parts (94h): the school with its store and its classroom, the church with the tower over its porch, the vineyard rows
   and what hides behind them, the machine gun, the notice board and the swing. In turn 0 a building's front looks along +z. */
/* School, 14.5 x 8.4 m, one storey: hall in the middle, to the west the classroom the Occupier filled with weapons, to the east the one
   still as the children left it, with his radio on the teacher's desk. Doors front and back */
function efcVlSchool(x, z, turn, o = {}) {
  const T = EFC_LC_TINT, S = efcLcStyle({ tint: [1.0, 0.86, 0.62], shutter: T.shutter[1], roof: T.roof[0], seed: 61, ...o }), t = S.t, H = 3.6, X0 = -7.25, X1 = 7.25, Z0 = -4.2, Z1 = 4.2, W = 1.65;
  [x, z] = efcLcSnap(x, z, turn, 0, 1);
  const big = (c, k = {}) => efcLcWin(c, 1.5, { b0: 1.0, b1: 2.7, sh: null, ...k });
  return efcLcOn(x, z, turn, 8, 5.4, (M) => {
    efcLcWall(S, 'x', Z1 - t / 2, X0, X1, 1, 0, H, [big(-5.6), big(-3.2, { kind: 'gap' }), efcLcDoor(0, 2.0, { b1: 2.5 }), big(3.2), big(5.6, { kind: 'gap' })]);
    efcLcWall(S, 'x', Z0 + t / 2, X0, X1, -1, 0, H, [big(-5.4, { kind: 'board' }), efcLcDoor(0, 1.5), big(3.2, { kind: 'gap' }), big(5.6)]);
    efcLcWall(S, 'z', X0 + t / 2, Z0 + t, Z1 - t, -1, 0, H, [efcLcDoor(-1.4, 1.5)]); efcLcWall(S, 'z', X1 - t / 2, Z0 + t, Z1 - t, 1, 0, H, []);
    const pl = { tint: [0.95, 0.93, 0.86], frameTint: T.timber, top: false, m: 'wood' };
    for (const s of [-1, 1]) wallOpen('plaster', 'z', s * W, 0.16, Z0 + t, Z1 - t, 0, H - 0.15, [{ a0: 0.25, a1: 1.75, b0: 0, b1: 2.2 }], pl);
    M.save().color([0.34, 0.5, 0.46]).world(1); M.cls = 1; for (const [a, b] of [[X0 + t, -W - 0.08], [W + 0.08, X1 - t]]) M.boxB('paint', a, b, 0, 0.9, Z0 + t, Z0 + t + 0.012); M.boxB('paint', X1 - t - 0.012, X1 - t, 0, 0.9, Z0 + t, Z1 - t); M.restore(); // painted lower wall, as in every school
    efcLcFloor('tiles', X0 + t, X1 - t, Z0 + t, Z1 - t, 0.012, [0.9, 0.84, 0.74]); efcLcFloor('concrete', -1, 1, Z1 - t, Z1, 0.014, T.sill); efcLcFloor('concrete', -0.75, 0.75, Z0, Z0 + t, 0.014, T.sill); efcLcFloor('concrete', X0, X0 + t, -2.15, -0.65, 0.014, T.sill);
    box('plaster', X0 + t, X1 - t, H - 0.15, H, Z0 + t, Z1 - t, { tint: [0.95, 0.93, 0.88], m: 'wood' });
    efcLcRoof(X0, X1, Z0, Z1, H, S, { chimney: 5.4 });
    // the front: a white band under the eaves, corner stones, the bell and the sign over the door, lamps
    M.save().color([0.96, 0.94, 0.88]).world(1); M.boxB('stone', X0 - 0.04, X1 + 0.04, H - 0.3, H - 0.06, Z0 - 0.04, Z1 + 0.04, { bevel: 0.02, skip: 'yY' }); for (const a of [X0, X1]) for (const b of [Z0, Z1]) M.boxB('stone', a - 0.2, a + 0.2, 0, H - 0.3, b - 0.2 + (b > 0 ? -0.14 : 0.14), b + 0.2 + (b > 0 ? -0.14 : 0.14), { bevel: 0.02 }); M.restore();
    M.save().move(0, 0, Z1); signBoard(M, 0, 2.66, 2.4, 0.55, 3); wallLamp(M, 1.45, 2.35, true); wallLamp(M, -1.45, 2.35, true); M.restore();
    M.save().move(1.5, 3.0, Z1 + 0.22).color([0.5, 0.36, 0.18]).local(1); M.cls = 1; M.lathe('steel', [[0, 0], [0.05, -0.02], [0.09, -0.14], [0.14, -0.26], [0, -0.25]], 10); M.color([0.2, 0.2, 0.2]); M.boxB('steel', -0.02, 0.02, 0, 0.03, -0.22, 0.03); M.restore();
    efcLcLamp(0, H - 0.15, 0.6); for (const a of [-4.3, 4.3]) for (const b of [-1.7, 1.9]) efcLcLamp(a, H - 0.15, b, 1.4, 6);
    // hall: coat hooks and small coats, a bench, the Occupier's orders
    M.place(PF.efcVlCoats(), -W + 0.09, 1.25, -1.6, Math.PI / 2); M.place(PF.efcLcBench(), -W + 0.36, 0, -1.6, Math.PI / 2); M.place(PF.efcLcHanging('orders'), W - 0.09, 1.55, -1.4, -Math.PI / 2); M.place(PF.efcLcFootlocker(), W - 0.36, 0, 2.9, Math.PI / 2);
    // the store
    M.place(PF.efcLcGunRack(), -5.9, 0, Z1 - t - 0.22, Math.PI); M.place(PF.efcLcGunRack(), -3.2, 0, Z0 + t + 0.22, 0); M.place(PF.efcLcAmmo(), -5.6, 0, Z0 + t + 0.42, Math.PI); M.place(PF.efcLcAmmo(), -2.75, 0, 2.9, 0.04); M.place(PF.efcLcSacks(2), X0 + t + 0.5, 0, 1.6, Math.PI / 2);
    for (const [a, b, c] of [[-4.6, -3.2, 0], [-4.55, -3.2, 0.62], [-4.3, 3.2, 0]]) M.dyn('crate', a, c, b, a, { s: 0.55 });
    // desks and chairs pushed out of the way, the blackboard beside them
    M.place(PF.efcVlDesk(2), -2.4, 0, -1.5, Math.PI / 2 + 0.2);
    // the classroom: the blackboard on the east wall, benches facing it, the radio on the teacher's side
    M.place(PF.efcVlBoard(), X1 - t - 0.01, 0.95, -0.6, -Math.PI / 2);
    for (const [a, b, k] of [[2.75, -2.9, 1], [4.3, -2.9, 2], [2.75, -1.1, 3], [4.3, -1.1, 1], [3.9, 3.0, 2]]) M.place(PF.efcVlDesk(k), a, 0, b, Math.PI / 2 + (b > 0 ? 0.25 : 0));
    M.place(PF.efcLcRadioDesk(), 6.1, 0, 2.6, -Math.PI / 2); M.place(PF.efcLcHanging('map'), W + 0.09, 1.6, -1.8, Math.PI / 2); M.dyn('chair', 5.2, 0, 2.5, Math.PI / 2, { tint: T.oak });
    M.dyn('cyPot', -1.3, 0, Z1 + 0.35, 0, { a: [0], s: 1.4 }); M.dyn('cyPot', 1.3, 0, Z1 + 0.35, 1, { a: [3], s: 1.4 });
  });
}
/* Church, 8.4 x 12 m, stone, with a bell tower over its porch: one walks in between the tower's four piers. No religious sign: Yantis keeps
   its own rites (as the chapel, 94d) */
function efcVlChurch(x, z, turn, o = {}) {
  const T = EFC_LC_TINT, S = efcLcStyle({ key: 'stone', tint: T.stone[0], roof: T.roof[1], seed: 60, ...o }), t = 0.5, H = 5.2, X0 = -4.2, X1 = 4.2, Z0 = -6, Z1 = 6, zt = Z1 + 1.9, w = 1.9; S.t = t;
  [x, z] = efcLcSnap(x, z, turn, 0, -3);
  const tall = (c, k = {}) => efcLcWin(c, 0.8, { b0: 1.7, b1: 3.9, sh: null, ...k });
  return efcLcOn(x, z, turn, 5, 10.2, (M) => {
    const B = (mat, a, b, c, d, e, f, tint = S.tint) => box(mat, a, b, c, d, e, f, { tint, m: 'concrete' });
    efcLcWall(S, 'x', Z1 - t / 2, X0, X1, 1, 0, H, [efcLcDoor(0, 2.0, { b1: 2.9 })]);
    efcLcWall(S, 'x', Z0 + t / 2, X0, X1, -1, 0, H, [tall(-1.8), tall(1.8)]);
    efcLcWall(S, 'z', X0 + t / 2, Z0 + t, Z1 - t, -1, 0, H, [efcLcDoor(-3, 1.5), tall(0.4), tall(3.6, { kind: 'gap' })]);
    efcLcWall(S, 'z', X1 - t / 2, Z0 + t, Z1 - t, 1, 0, H, [tall(-3), tall(0.4, { kind: 'gap' }), tall(3.6)]);
    for (const s of [-1, 1]) for (const c of [-1.4, 2.0]) B('stone', s > 0 ? X1 : X0 - 0.45, s > 0 ? X1 + 0.45 : X0, 0, 3.4, c - 0.35, c + 0.35, T.stone[1]); // buttresses
    efcLcFloor('pavers', X0 + t, X1 - t, Z0 + t, Z1 - t, 0.012, [0.86, 0.8, 0.72]); efcLcFloor('stone', -1, 1, Z1 - t, Z1, 0.014, T.sill); efcLcFloor('stone', X0, X0 + t, -3.75, -2.25, 0.014, T.sill); efcLcFloor('pavers', -w, w, Z1, zt + w, 0.012, [0.86, 0.8, 0.72]);
    box('boards', X0 + t, X1 - t, H - 0.1, H, Z0 + t, Z1 - t, { tint: [0.95, 0.78, 0.58], m: 'wood' }); M.save().color(T.timber).local(1); for (const c of [-3.6, -1.2, 1.2, 3.6]) M.boxB('wood', X0 + t, X1 - t, H - 0.38, H - 0.1, c - 0.11, c + 0.11); M.restore();
    M.save().rotY(Math.PI / 2); efcLcRoof(-Z1, -Z0, X0, X1, H, S); M.restore();
    // the tower: piers and arches below, a closed stage, the open belfry, a tiled cap
    for (const a of [-1, 1]) for (const b of [-1, 1]) { B('stone', a > 0 ? w - 0.7 : -w, a > 0 ? w : -w + 0.7, 0, 3.4, zt + (b > 0 ? w - 0.7 : -w), zt + (b > 0 ? w : -w + 0.7)); B('stone', a > 0 ? w - 0.6 : -w, a > 0 ? w : -w + 0.6, 8.3, 10.5, zt + (b > 0 ? w - 0.6 : -w), zt + (b > 0 ? w : -w + 0.6)); }
    B('stone', -w, w, 3.4, 8.3, zt - w, zt + w); B('stone', -w - 0.12, w + 0.12, 8.12, 8.34, zt - w - 0.12, zt + w + 0.12, T.sill); B('stone', -w - 0.12, w + 0.12, 5.3, 5.48, zt - w - 0.12, zt + w + 0.12, T.sill); B('stone', -w - 0.14, w + 0.14, 10.5, 10.85, zt - w - 0.14, zt + w + 0.14, T.sill);
    for (const y0 of [3.4, 10.5]) for (const [a, b] of [[0, zt + w - 0.02], [0, zt - w + 0.02]]) for (const s of [-1, 1]) { M.save().move(a + s * (w - 0.7), y0, b).color(S.tint).local(1); M.tri3('stone', [0, 0, 0.012], [-s * 0.7, 0, 0.012], [0, -0.7, 0.012], [0, 0, 1]); M.restore(); }
    M.save().move(0, 10.85, zt).rotY(Math.PI / 4).color(S.roof); M.cyl('rooftiles', 2.9, 2.1, 4, { r1: 0.05 }); M.restore(); for (let k = 0; k < 10; k++) { const h = 2.05 * (1 - (k + 0.6) / 10); M.col(-h, h, 10.85 + k * 0.21, 10.85 + (k + 1) * 0.21, zt - h, zt + h, 'concrete', true); } M.save().move(0, 12.9, zt).color(T.sill).local(1); M.cyl('stone', 0.12, 0.4, 8, { r1: 0.02 }); M.restore();
    M.save().move(0, 10.3, zt).color([0.5, 0.36, 0.18]).local(1); M.lathe('steel', [[0, 0], [0.14, -0.04], [0.28, -0.4], [0.48, -1.0], [0.42, -1.05], [0, -1.0]], 14); M.color(T.timber); M.boxB('wood', -1.4, 1.4, 0, 0.18, -0.09, 0.09); M.restore();
    M.save().move(0, 6.9, zt + w + 0.02).color([0.95, 0.93, 0.86]); M.save().rotX(Math.PI / 2); M.cyl('paint', 0.8, 0.05, 20); M.restore(); M.cls = 1; M.color([0.12, 0.12, 0.12]); for (let i = 0; i < 12; i++) { M.save().rotZ((i / 12) * TAU); M.boxB('dark', -0.02, 0.02, 0.62, 0.74, 0.05, 0.058); M.restore(); } M.save().rotZ(-0.9); M.boxB('dark', -0.03, 0.03, -0.05, 0.42, 0.055, 0.066); M.restore(); M.save().rotZ(0.5); M.boxB('dark', -0.02, 0.02, -0.05, 0.6, 0.055, 0.066); M.restore(); M.restore();
    // inside: pews, the altar table with its candles, kilims
    for (const b of [-1.4, 0.2, 1.8, 3.4]) for (const s of [-1, 1]) M.place(PF.efcLcPew(), s * 2.1, 0, b, 0);
    efcLcBox('stone', X0 + t, X1 - t, 0, 0.16, Z0 + t, Z0 + t + 1.8, T.sill, 'concrete'); efcLcBox('stone', -1.1, 1.1, 0.16, 1.12, Z0 + t + 0.4, Z0 + t + 1.15, T.sill, 'concrete'); M.save().color(T.linen).local(1); M.boxB('canvas', -1.16, 1.16, 1.11, 1.14, Z0 + t + 0.36, Z0 + t + 1.19); M.restore();
    for (const a of [-0.8, -0.6, 0.7]) { M.save().move(a, 1.14, Z0 + t + 0.75).color([0.95, 0.92, 0.82]); M.cyl('plastic', 0.03, 0.22, 7); M.color([1, 1, 1]); M.move(0, 0.22, 0); M.cyl('lamp', 0.012, 0.04, 5); M.restore(); }
    M.place(PF.efcLcHanging('kilim'), 0, 2.9, Z0 + t + 0.02, 0); M.lamp(0, 1.7, Z0 + t + 0.9, [1.0, 0.7, 0.4], 1.4, 6, 0); efcLcLamp(0, H - 0.4, -1.6, 1.7, 8); efcLcLamp(0, H - 0.4, 2.6, 1.7, 8);
    M.save().move(0, 3.4, zt).color([1, 1, 1]); M.cls = 1; M.cyl('lamp', 0.08, 0.05, 8); M.restore(); M.lamp(0, 3.0, zt, [1.0, 0.78, 0.5], 1.3, 6, 0.5);
    for (const s of [-1, 1]) M.dyn('cyPot', s * 2.3, 0, Z1 + 0.5, s, { a: [s > 0 ? 0 : 3], s: 1.5 });
  });
}

/* ---------- Vineyard ---------- */
/* 3 m of vines on two wires between stakes: leaves from 0.35 to 1.45 m, the stock (the grapes are in the leaves' picture) */
PF.efcVlVine = (seed = 1) => prefab('efcVlVine' + seed, (M) => {
  const R = rngOf(seed * 31 + 7); M.color([0.5, 0.42, 0.33]).local(1);
  M.boxB('wood', -1.5, -1.42, 0, 1.55, -0.04, 0.04); M.color([0.4, 0.4, 0.4]); for (const y of [0.75, 1.3]) M.boxB('steel', -1.5, 1.5, y, y + 0.012, -0.006, 0.006);
  M.color([0.36, 0.27, 0.19]); for (const x of [-0.8, 0.7]) M.tube('wood', 0.035, [[x, -0.05, 0], [x + 0.06, 0.35, 0.03], [x - 0.02, 0.72, -0.02]], 5);
  M.swFn = () => -0.6;
  for (let i = 0; i < 13; i++) { const k = R.range(0.36, 0.54); cyPatch(M, [-1.35 + (i / 12) * 2.7 + R.range(-0.08, 0.08), R.range(0.62, 1.28), R.range(-0.16, 0.16)], R.range(0.7, 0.92), CYF.vine, R, [k * 0.98, k, k * 0.72], { psi: R.range(-0.6, 0.6), tilt: R.range(-0.4, 0.5), up: 0.4 }); }
  M.swFn = null;
});
const EFC_VL_ROWS = []; // [x0, x1, z, height of the ground at x0, at x1]
/* Rows along x between two alleys, 3.2 m apart, following the ground. gaps: pairs of x where a way crosses them. They stop a walker (vault them),
   not a bullet, and hide whoever crouches behind them */
function efcVlVines(x0, x1, z0, z1, gaps) {
  const runs = [], g = [x0, ...gaps, x1]; for (let i = 0; i < g.length; i += 2) runs.push([g[i] + (i ? 1.2 : 0), g[i + 1] - (i + 2 < g.length ? 1.2 : 0)]);
  let k = 0;
  for (let z = z0; z <= z1 + 0.01; z += 3.2) for (const [a, b] of runs) {
    const n = Math.max(1, Math.floor((b - a) / 3)), s = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const x = a + (i + 0.5) * s; if (!efcLcFree(x, z, 1.4)) continue;
      const ya = gy0(x - 1.5, z), yb = gy0(x + 1.5, z), y = gy0(x, z);
      DECOR.save().move(x, y, z).rotZ(Math.atan2(yb - ya, 3)); DECOR.place(PF.efcVlVine(1 + (k++ % 5)), 0, 0, 0, 0, { nocol: true, s: s / 3 }); DECOR.restore();
      COL.push({ x0: x - s / 2, x1: x + s / 2, y0: y - 0.3, y1: y + 1.0, z0: z - 0.12, z1: z + 0.12, m: 'wood', ray: false, noRay: true });
      EFC_VL_ROWS.push([x - s / 2, x + s / 2, z, ya, yb]);
    }
  }
  efcLcKeep((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2 + 0.6);
}
/* The leaves stop a look, both ways, as the forest's crowns do (94e3-elatos): standing you see over a row, crouched you are hidden */
function efcVlVineBlocks(a, b) {
  const dz = b.z - a.z; if (Math.abs(dz) < 0.2) return false;
  for (const [x0, x1, z, ya, yb] of EFC_VL_ROWS) {
    const u = (z - a.z) / dz; if (u <= 0 || u >= 1) continue;
    const x = a.x + (b.x - a.x) * u; if (x < x0 || x > x1) continue;
    const h = a.y + (b.y - a.y) * u - lerp(ya, yb, (x - x0) / (x1 - x0)); if (h > 0.4 && h < 1.4) return true;
  }
  return false;
}
{
  const f0 = smokeBlocks;
  smokeBlocks = function (a, b) { return f0(a, b) || (MAPL.id === 'village' && efcVlVineBlocks(a, b)); };
}

/* ---------- Small things ---------- */
/* School bench for two, the seat joined to the desk; the children look along +z */
PF.efcVlDesk = (seed = 1) => prefab('efcVlDesk' + seed, (M) => {
  const T = EFC_LC_TINT, R = rngOf(seed * 13); M.color(T.oak).local(1);
  M.save().move(0, 0.7, 0.1).rotX(-0.1); M.boxB('wood', -0.6, 0.6, 0, 0.035, -0.22, 0.24, { bevel: 0.008 }); M.restore(); M.boxB('wood', -0.6, 0.6, 0.5, 0.52, -0.1, 0.3); M.boxB('wood', -0.6, 0.6, 0.42, 0.455, -0.72, -0.44, { bevel: 0.008 });
  M.color([0.2, 0.3, 0.28]); for (const s of [-1, 1]) { M.boxB('steel', s * 0.56 - 0.02, s * 0.56 + 0.02, 0, 0.7, 0.06, 0.12); M.boxB('steel', s * 0.56 - 0.02, s * 0.56 + 0.02, 0, 0.42, -0.6, -0.55); M.boxB('steel', s * 0.56 - 0.02, s * 0.56 + 0.02, 0.05, 0.09, -0.6, 0.12); }
  M.cls = 1; for (const s of [-1, 1]) if (R() < 0.7) { M.save().move(s * 0.3, 0.745, 0.06).rotX(-0.1).rotY(R.range(-0.4, 0.4)); M.color([0.93, 0.91, 0.84]); M.boxB('paint', -0.11, 0.11, 0, 0.008, -0.08, 0.08); M.color(R.pick([[0.7, 0.2, 0.15], [0.2, 0.35, 0.6], [0.3, 0.5, 0.3]])); M.boxB('paint', 0.13, 0.25, 0, 0.03, -0.08, 0.09); M.restore(); }
  M.col(-0.6, 0.6, 0, 0.76, -0.7, 0.32, 'wood');
});
/* Blackboard on a wall: a child's house and sun in chalk, and a sum */
PF.efcVlBoard = () => prefab('efcVlBoard', (M) => {
  M.color(EFC_LC_TINT.oak).local(1); M.boxB('wood', -1.4, 1.4, 0, 1.3, 0, 0.03, { bevel: 0.006 }); M.boxB('wood', -1.4, 1.4, -0.03, 0.01, 0.03, 0.12); M.cls = 1; M.color([0.09, 0.15, 0.12]); M.boxB('paint', -1.33, 1.33, 0.07, 1.23, 0.03, 0.034);
  M.color([0.88, 0.88, 0.84]); const ln = (x0, y0, x1, y1) => { M.save().move(x0, y0, 0.036).rotZ(Math.atan2(y1 - y0, x1 - x0)); M.boxB('paint', 0, hyp(x1 - x0, y1 - y0), -0.007, 0.007, 0, 0.002); M.restore(); };
  for (const p of [[-1.1, 0.25, -0.5, 0.25], [-1.1, 0.25, -1.1, 0.65], [-0.5, 0.25, -0.5, 0.65], [-1.16, 0.63, -0.8, 0.95], [-0.8, 0.95, -0.44, 0.63], [-0.88, 0.25, -0.88, 0.47], [-0.88, 0.47, -0.72, 0.47], [-0.72, 0.47, -0.72, 0.25]]) ln(...p);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ln(-0.18 + Math.cos(a) * 0.08, 0.98 + Math.sin(a) * 0.08, -0.18 + Math.cos(a) * 0.16, 0.98 + Math.sin(a) * 0.16); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const x = 0.25 + i * 0.2, y = 0.95 - r * 0.27; ln(x, y, x + 0.1, y); if (i % 2) ln(x + 0.05, y - 0.05, x + 0.05, y + 0.06); else ln(x, y - 0.12, x + 0.1, y); }
});
/* Coat hooks with three small coats and a satchel; the wall is at z = 0 */
PF.efcVlCoats = () => prefab('efcVlCoats', (M) => {
  M.color(EFC_LC_TINT.oak).local(1); M.boxB('wood', -0.9, 0.9, 0.2, 0.32, 0, 0.03); M.cls = 1; M.color([0.2, 0.2, 0.2]); for (let i = 0; i < 6; i++) M.boxB('steel', -0.76 + i * 0.3, -0.74 + i * 0.3, 0.22, 0.25, 0.03, 0.1);
  for (const [x, c] of [[-0.75, [0.62, 0.2, 0.16]], [-0.15, [0.24, 0.34, 0.5]], [0.45, [0.72, 0.58, 0.26]]]) { M.color(c); M.boxB('canvas', x - 0.13, x + 0.13, -0.38, 0.2, 0.04, 0.12, { bevel: 0.04 }); for (const s of [-1, 1]) M.boxB('canvas', x + s * 0.17 - 0.04, x + s * 0.17 + 0.04, -0.28, 0.14, 0.05, 0.12, { bevel: 0.03 }); }
  M.color([0.42, 0.27, 0.16]); M.boxB('leather' in TEXSCALE ? 'leather' : 'canvas', 0.62, 0.9, -0.2, 0.04, 0.04, 0.13, { bevel: 0.02 });
});
/* Heavy machine gun on its pintle, standing on the sandbags; it points along +z */
PF.efcVlGun = () => prefab('efcVlGun', (M) => {
  M.color([0.13, 0.13, 0.13]).local(1); for (const [x, z] of [[-0.3, 0.12], [0.3, 0.12], [0, -0.4]]) M.tube('steel', 0.018, [[0, 0.3, 0], [x, 0, z]], 5);
  M.boxB('steel', -0.05, 0.05, 0.3, 0.44, -0.45, 0.25, { bevel: 0.008 }); M.save().move(0, 0.38, 0.25).rotX(Math.PI / 2); M.cyl('steel', 0.028, 0.45, 8); M.cyl('steel', 0.016, 0.95, 8); M.restore(); M.boxB('steel', -0.012, 0.012, 0.44, 0.5, 0.05, 0.08); for (const s of [-1, 1]) M.boxB('plastic', s * 0.07 - 0.015, s * 0.07 + 0.015, 0.28, 0.42, -0.52, -0.48);
  M.color([0.33, 0.37, 0.27]); M.boxB('paint', 0.06, 0.24, 0.24, 0.42, -0.2, 0.1, { bevel: 0.008 }); M.color([0.7, 0.52, 0.2]); M.boxB('steel', 0.03, 0.12, 0.42, 0.44, -0.1, 0.0);
});
/* The village notice board with the Occupier's orders pinned over it; it faces +z */
PF.efcVlNotice = () => prefab('efcVlNotice', (M) => {
  M.color(EFC_LC_TINT.timber).local(1); for (const s of [-1, 1]) M.boxB('wood', s * 0.75 - 0.05, s * 0.75 + 0.05, 0, 2.0, -0.05, 0.05); M.boxB('wood', -0.95, 0.95, 2.0, 2.06, -0.2, 0.2, { bevel: 0.01 });
  M.save().move(0, 1.45, 0.02); M.put(PF.efcLcHanging('orders')); M.restore(); M.boxB('wood', -0.7, 0.7, 1.0, 1.9, -0.02, 0.02); M.col(-0.8, 0.8, 0, 2.0, -0.06, 0.06, 'wood');
});
/* Two swings in a steel frame, along z */
PF.efcVlSwing = () => prefab('efcVlSwing', (M) => {
  M.color([0.24, 0.4, 0.42]).local(1); for (const z of [-1.5, 1.5]) for (const s of [-1, 1]) M.tube('steel', 0.035, [[s * 0.75, 0, z], [0, 2.2, z]], 6); M.tube('steel', 0.035, [[0, 2.2, -1.5], [0, 2.2, 1.5]], 6);
  for (const [z, a] of [[-0.6, 0], [0.6, 0.12]]) { M.save().move(0, 2.2, z).rotZ(a); M.color([0.5, 0.5, 0.5]); for (const s of [-0.2, 0.2]) M.boxB('steel', -0.008, 0.008, -1.7, 0, s - 0.008, s + 0.008); M.color([0.7, 0.24, 0.16]); M.boxB('wood', -0.11, 0.11, -1.74, -1.7, -0.24, 0.24, { bevel: 0.008 }); M.restore(); }
  for (const z of [-1.5, 1.5]) M.col(-0.6, 0.6, 0, 2.2, z - 0.05, z + 0.05, 'metal');
});
