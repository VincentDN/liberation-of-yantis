/* River checkpoint: everything outside the buildings. The checkpoint itself (canopy, search lanes, tower, bridge barrier), the queue of
   abandoned vehicles, the yard of seized cars, the raid starts, terraces, trees, riverbank and the hills around. */

/* ---------- The checkpoint ---------- */
function efcRvLanes() {
  efcRvLift(EFC_RV.bank, () => {
    const M = DECOR, S = [0.4, 0.42, 0.4], O = EFC_RV.tint.olive;
    // canopy over the road
    for (const x of [-35, -28, -21]) for (const z of [-5.4, 5.4]) { box('concrete', x - 0.35, x + 0.35, 0, 0.7, z - 0.35, z + 0.35, { tint: EFC_RV.tint.conc }); box('paint', x - 0.12, x + 0.12, 0.7, 4.7, z - 0.12, z + 0.12, { tint: S, m: 'metal' }); }
    box('corrugated', -36.2, -19.8, 4.95, 5.12, -6.3, 6.3, { tint: [0.5, 0.52, 0.5], m: 'metal' });
    M.save().color(S).local(1); for (const x of [-35, -28, -21]) { M.boxB('steel', x - 0.1, x + 0.1, 4.6, 4.95, -6.1, 6.1); } for (const z of [-5.4, 0, 5.4]) M.boxB('steel', -36, -20, 4.78, 4.95, z - 0.08, z + 0.08);
    M.color([0.34, 0.36, 0.33]); for (const x of [-36.24, -19.76]) M.boxB('paint', x - 0.04, x + 0.04, 4.75, 5.3, -6.3, 6.3); M.restore();
    for (const x of [-31.5, -24.5]) for (const z of [-2.6, 2.6]) { M.save().move(x, 4.72, z).local(1).color([0.6, 0.6, 0.58]); M.cls = 1; M.boxB('steel', -0.7, 0.7, 0, 0.08, -0.12, 0.12); M.color([1, 1, 0.96]); M.boxB('lamp', -0.65, 0.65, -0.03, 0, -0.08, 0.08); M.restore(); M.lamp(x, 4.5, z, [0.86, 0.93, 1], 1.8, 8, 0.7); }
    // the island between the lanes with the inspectors' booth
    box('concrete', -31.4, -24.2, 0, 0.18, -0.85, 0.85, { tint: EFC_RV.tint.conc });
    const w = { tint: [0.72, 0.7, 0.62], frames: false };
    wallOpen('plaster', 'x', -0.72, 0.12, -30, -27, 0.18, 2.4, [{ a0: -29.6, a1: -27.4, b0: 0.95, b1: 2.0 }], w); wallOpen('plaster', 'x', 0.72, 0.12, -30, -27, 0.18, 2.4, [{ a0: -29.6, a1: -27.4, b0: 0.95, b1: 2.0 }], w);
    wallOpen('plaster', 'z', -29.94, 0.12, -0.66, 0.66, 0.18, 2.4, [{ a0: -0.4, a1: 0.4, b0: 0.95, b1: 2.0 }], w); wallOpen('plaster', 'z', -27.06, 0.12, -0.66, 0.66, 0.18, 2.4, [{ a0: -0.62, a1: 0.62, b0: 0, b1: 2.1 }], w);
    box('concrete', -30.15, -26.85, 2.58, 2.72, -0.95, 0.95, { tint: [0.48, 0.48, 0.46] });
    M.save().color([0.36, 0.3, 0.24]).local(1); M.boxB('wood', -29.8, -28.9, 0.95, 1.0, -0.6, 0.6); M.restore(); M.lamp(-28.5, 2.4, 0, [1, 0.85, 0.62], 0.9, 3.5, 0.4);
    // barrier arms, one up and one down, on both sides of the canopy
    for (const [x, z, s, up] of [[-37.4, -4.2, 1, true], [-37.4, 4.2, -1, false], [-18.9, -4.2, 1, false], [-18.9, 4.2, -1, true]]) {
      box('paint', x - 0.22, x + 0.22, 0, 1.05, z - 0.22, z + 0.22, { tint: O, m: 'metal' });
      M.save().move(x, 0.98, z).rotX(up ? -s * 1.25 : 0).local(1); for (let i = 0; i < 8; i++) { M.color(i % 2 ? [0.84, 0.82, 0.76] : [0.5, 0.13, 0.1]); M.boxB('paint', -0.05, 0.05, -0.05, 0.05, Math.min(s * i * 0.46, s * (i + 1) * 0.46), Math.max(s * i * 0.46, s * (i + 1) * 0.46)); } M.restore();
      if (!up) glassWall(x - 0.05, x + 0.05, 0.85, 1.05, Math.min(z, z + s * 3.7), Math.max(z, z + s * 3.7));
    }
    // a car pulled apart in the south lane: its luggage on the search tables
    car(-32.6, 2.5, Math.PI / 2, [0.42, 0.5, 0.52], false, 'sedan');
    for (const [x, z] of [[-26.8, 4.6], [-24.4, 4.6]]) { box('paint', x - 0.95, x + 0.95, 0.74, 0.8, z - 0.4, z + 0.4, { tint: [0.5, 0.52, 0.5], m: 'metal' }); for (const a of [-0.85, 0.85]) for (const b of [-0.33, 0.33]) box('steel', x + a - 0.025, x + a + 0.025, 0, 0.74, z + b - 0.025, z + b + 0.025, { tint: [0.3, 0.3, 0.3], collide: false }); }
    for (const [x, y, z, a, r] of [[-27.2, 0.8, 4.6, [0.6, 0.28, 0.4], 0.2], [-26.4, 0.8, 4.55, [0.45, 0.35, 0.35], -0.3], [-24.6, 0.8, 4.65, [0.55, 0.3, 0.42], 0.1], [-29.4, 0, 4.7, [0.65, 0.45, 0.4], 0.4], [-29.0, 0, 5.1, [0.5, 0.4, 0.4], 1.0], [-22.6, 0, 4.9, [0.6, 0.45, 0.45], 0.1]]) M.dyn('cardboard', x, y, z, r, { a });
    M.dyn('tire', -30.4, 0, 4.9, 0.3); M.dyn('jerrycan', -31.0, 0, 4.8, 0.7, { tint: [0.3, 0.34, 0.26] });
    // chicane and positions
    for (const [x, z, a] of [[-43, -1.7, 1], [-48, 1.7, 1], [-16.6, 1.9, 1]]) { M.place(PF.jersey(4), x, 0, z, a ? 0 : Math.PI / 2, { nocol: true }); WORLD.col({ x0: x - 0.3, x1: x + 0.3, y0: 0, y1: 0.87, z0: z - 1.95, z1: z + 1.95 }, 'concrete'); }
    sandbagWall(-38.6, -6.2, 3, 0, { deep: 2 }); sandbagWall(-15.6, -6.2, 2.4, 0.0); sandbagWall(-15.4, 6.4, 2.4, 0);
    efcLmBarrier(-41.5, -40.3, -11.5, -6.6); efcLmBarrier(-41.5, -40.3, 6.2, 8.6, 1.4);
    efcLmTower(-17, -11, 3.6, 3.6, -1);
    M.place(PF.generator(), -23.6, 0, -12.6, 0.1);
    // truck and staff car of the garrison, field kitchen boxes by the cells
    efcLmTruck(-43.6, -15.6, 0); car(-46.6, -9.6, Math.PI / 2, [0.33, 0.36, 0.3], false, 'offroad');
    for (const [x, z, s] of [[-24.2, -20.2, 1], [-24.1, -21.4, 0.8], [-39.0, -12.6, 0.9]]) crate(x, 0, z, s, 0.1);
    M.dyn('barrel', -40.8, 0, -13.4, 0, { tint: O }); M.dyn('barrel', -41.4, 0, -13.0, 0, { tint: O });
    for (const [x, z, r] of [[-40, 5.6, Math.PI], [-16.5, -5.6, 0], [15, 5.6, Math.PI], [40, -5.6, 0], [58, 5.6, Math.PI]]) M.place(PF.lampPost(), x, 0, z, r + Math.PI / 2);
    // stop lines and lane lines
    M.save().color([0.8, 0.78, 0.7]).world(1); M.cls = 1; for (const x of [-37.9, -18.2]) M.quad('paint', [x, 0.03, -3.3], [x + 0.4, 0.03, -3.3], [x + 0.4, 0.03, 3.3], [x, 0.03, 3.3], [0, 1, 0]);
    for (let x = -62; x < 62; x += 6) if (x < -40 || x > 14) M.quad('paint', [x, 0.03, -0.07], [x + 3, 0.03, -0.07], [x + 3, 0.03, 0.07], [x, 0.03, 0.07], [0, 1, 0]); M.restore();
  });
}
/* East end of the bridge: the outer barrier, and the queue of vehicles nobody came back for */
function efcRvQueue() {
  efcRvLift(EFC_RV.bank, () => {
    const M = DECOR;
    for (const [x, z] of [[15.6, -2.4], [18.6, 2.5]]) { M.place(PF.jersey(3), x, 0, z, 0, { nocol: true }); WORLD.col({ x0: x - 0.3, x1: x + 0.3, y0: 0, y1: 0.87, z0: z - 1.45, z1: z + 1.45 }, 'concrete'); }
    sandbagWall(19.4, -5.2, 2.4, Math.PI / 2, { deep: 2 }); sandbagWall(14.6, 5.2, 2.2, 0);
    for (const [x, z] of [[21.4, -1.2], [22.6, 1.2]]) { M.save().move(x, 0, z).color([0.24, 0.23, 0.22]).local(1); for (const a of [0, TAU / 3, (2 * TAU) / 3]) { M.save().rotY(a).move(0, 0.42, 0).rotZ(0.96); M.boxB('rust', -0.05, 0.05, -0.75, 0.75, -0.05, 0.05); M.restore(); } M.restore(); WORLD.col({ x0: x - 0.45, x1: x + 0.45, y0: 0, y1: 0.8, z0: z - 0.45, z1: z + 0.45 }, 'metal'); }
    const E = Math.PI / 2;
    car(25.4, -0.6, E + 0.05, [0.66, 0.6, 0.46], false, 'hatch', { rack: true }); M.place(PF.busWreck(), 34.4, 0, -0.7, E); WORLD.col({ x0: 28.7, x1: 40.1, y0: 0, y1: 1.3, z0: -1.95, z1: 0.55 }, 'metal'); WORLD.col({ x0: 28.9, x1: 39.9, y0: 3.0, y1: 3.1, z0: -1.95, z1: 0.55 }, 'metal', true); car(43.2, -0.3, E - 0.12, [0.3, 0.42, 0.5], false, 'sedan'); car(48.6, -1.0, E + 0.1, [0.5, 0.17, 0.13], false, 'sedan', { dust: true });
    vehicle(PF.truck('army', { wreck: true }), 55.6, 0, -0.6, E); car(38.8, 5.6, E + 0.4, null, true, 'hatch');
    for (const [x, z, r, t] of [[24.8, 1.9, 0.3, 0], [44.6, 1.7, 1.1, 1], [50.4, 1.6, 0.2, 0], [47, 1.4, 0.8, 1]]) M.dyn('cardboard', x, 0, z, r, { a: t ? [0.6, 0.4, 0.45] : [0.5, 0.3, 0.35] });
    M.dyn('bicycle', 41, 0, 2.6, 0.4, { tint: [0.2, 0.36, 0.3] }); M.dyn('fdBallon', 27.6, 0, 2.6, 0, { a: [0.75, 0.6, 0.2] }); M.dyn('jerrycan', 51.6, 0, 1.4, 0.9, { tint: [0.6, 0.15, 0.1] }); M.dyn('tire', 37.4, 0, 4.2, 0);
  });
}
/* The yard of seized cars behind its fence */
function efcRvYard() {
  efcRvLift(EFC_RV.bank, () => {
    const M = DECOR;
    clvFence(-60, -53.2, 9.95, 10.05); clvFence(-48.8, -42, 9.95, 10.05); clvFence(-60.05, -59.95, 10, 34); clvFence(-60, -42, 33.95, 34.05); clvFence(-42.05, -41.95, 10, 19.4); clvFence(-42.05, -41.95, 22.6, 34);
    let i = 0; for (const [x, z, r, m, t] of [[-57.6, 14, 1.5, 'sedan', [0.6, 0.56, 0.48]], [-57.6, 17.6, 1.62, 'hatch', [0.3, 0.38, 0.44]], [-57.5, 21.2, 1.52, 'offroad', [0.46, 0.44, 0.34]], [-57.6, 24.8, 1.58, 'sedan', [0.5, 0.2, 0.16]], [-44.6, 13.4, -1.55, 'hatch', [0.72, 0.68, 0.58]], [-44.8, 27.0, -1.6, 'sedan', [0.28, 0.34, 0.3]], [-51, 24, 0.12, 'sedan', [0.62, 0.42, 0.24]]]) car(x, z, r, t, i++ === 3, m, { dust: true });
    clvContainer(-55, 0, 31.6, 'x', [0.34, 0.37, 0.31]); clvContainer(-46.4, 0, 31.6, 'x', [0.44, 0.22, 0.16], true);
    for (const [x, z, r] of [[-49.6, 13.6, 0], [-49.0, 14.0, 1.2], [-48.7, 13.2, 0.4]]) M.dyn('bicycle', x, 0, z, r, { tint: r > 1 ? [0.45, 0.14, 0.1] : [0.2, 0.3, 0.36] }); for (const [x, z, k] of [[-52.4, 29, 0], [-51.8, 28.4, 0], [-52, 28.9, 0.42], [-51.2, 29.1, 0]]) M.dyn('cardboard', x, k, z, x, { a: [0.6, 0.42, 0.5] });
    for (let k = 0; k < 4; k++) M.dyn('tire', -43.2, k * 0.2, 17.6, k); M.dyn('tire', -43.6, 0, 16.6, 0.4); M.place(PF.lampPost(), -50.6, 0, 19, 0);
  });
}

/* ---------- Raid starts: a stone shelter each, one door, no window, room for the player and four allies in line behind ---------- */
function efcRvShelter(cx, cz, dx, dz) {
  const t = 0.4, h = 2.7, hl = 3.9, hw = 2.2, ax = dx !== 0, x0 = cx - (ax ? hl : hw), x1 = cx + (ax ? hl : hw), z0 = cz - (ax ? hw : hl), z1 = cz + (ax ? hw : hl), y = reliefAt(cx, cz), M = DECOR;
  efcRvLift(y, () => {
    const o = { tint: [0.9, 0.84, 0.74], frameTint: [0.4, 0.31, 0.23], m: 'concrete' }, d = (c) => [{ a0: c - 1, a1: c + 1, b0: 0, b1: 2.2 }];
    wallOpen('stone', 'x', z0 + t / 2, t, x0, x1, 0, h, dz < 0 ? d(cx) : [], o); wallOpen('stone', 'x', z1 - t / 2, t, x0, x1, 0, h, dz > 0 ? d(cx) : [], o);
    wallOpen('stone', 'z', x0 + t / 2, t, z0 + t, z1 - t, 0, h, dx < 0 ? d(cz) : [], o); wallOpen('stone', 'z', x1 - t / 2, t, z0 + t, z1 - t, 0, h, dx > 0 ? d(cz) : [], o);
    pitchedRoof(x0, x1, z0, z1, h, [0.88, 0.8, 0.68], () => 0.9); box('wood', x0 + t, x1 - t, h - 0.1, h, z0 + t, z1 - t, { tint: [0.5, 0.4, 0.3], m: 'wood' });
    M.save(); if (x1 - x0 >= z1 - z0) M.move(x0, h, cz); else M.move(cx, h, z1).rotY(Math.PI / 2); efcRoofCol(M, hl * 2, hw * 2, Math.min(3.2, hw * 0.48)); M.restore();
    M.dyn('hayBale', cx - dx * 3.0 + (ax ? 0 : 1.1), 0, cz - dz * 3.0 + (ax ? 1.1 : 0), ax ? 0 : Math.PI / 2); M.dyn('jar', cx - dx * 3.1 - (ax ? 0 : 1.4), 0, cz - dz * 3.1 - (ax ? 1.4 : 0), 0);
    // a farmer's store along the walls, the middle kept clear for the squad
    M.save().move(cx, 0, cz).rotY(Math.atan2(dx, dz)); const at = (kind, x, z, r, ...a) => { M.save().move(x, 0, z).rotY(r).local(1); EFC_RV_F[kind](M, ...a); M.restore(); };
    at('shelf', 0.3, -hl + t + 0.02, 0, 1.6); at('bench', -hw + t + 0.02, 0.4, Math.PI / 2); at('sacks', hw - t - 0.02, 0.2, -Math.PI / 2, 5); M.restore();
    M.save().move(cx - dx * 0.5, h - 0.12, cz - dz * 0.5).color([1, 0.8, 0.5]).local(1); M.cls = 1; M.cyl('bulb', 0.05, 0.1, 6); M.restore(); M.lamp(cx - dx * 0.5, h - 0.35, cz - dz * 0.5, [1, 0.78, 0.5], 0.9, 5, 0.3);
  });
  return { x: +(cx + dx * 2.6).toFixed(2), z: +(cz + dz * 2.6).toFixed(2), y: +y.toFixed(2), yaw: Math.atan2(dx, dz), line: [-dx, -dz] };
}

/* ---------- Trees, terraces, riverbank ---------- */
function efcRvTree(pf, x, z, ry, s) { efcRvOn(x, z, () => DECOR.place(pf, x, -0.05, z, ry, s ? { s } : undefined)); }
function efcRvCountry() {
  const R = EFC_RV.R, far = (x, z, list, d) => list.every(([a, b]) => hyp(a - x, b - z) > d);
  // the olive grove
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) { const x = -57 + i * 7 + R.range(-0.7, 0.7), z = -56.5 + k * 7 + R.range(-0.7, 0.7); if ((x < -51 && z < -45) || z > -28) continue; efcRvTree(PF.cyOlive(R.pick([3.8, 4.4, 5]), 1 + ((i + k * 3) % 5)), x, z, R() * TAU); }
  // terraces: olives in rows behind their dry-stone walls
  for (let i = 0; i < 6; i++) for (const z of [33.4, 41.6, 57.4]) { const x = 23 + i * 6 + R.range(-0.6, 0.6); if (Math.abs(x - 41.5) < 2 || (x > 44 && z > 44)) continue; efcRvTree(PF.cyOlive(R.pick([3.8, 4.4]), 1 + ((i * 2 + (z | 0)) % 5)), x, z, R() * TAU); }
  for (const z of [35.6, 46.6]) for (const [a, b] of [[22.5, 39.4], [43.6, 63.5]]) efcRvDry(a, b, z - 0.35, z + 0.35, 0.85, { y: reliefAt((a + b) / 2, z - 1.6) + 0.45 });
  // field walls
  for (const q of [[-63, -46, -27.4, -27], [-24, -16, -45, -44.6], [-38, -20, 33, 33.4], [-40.4, -40, 36, 50], [20, 34, -31.4, -31], [57, 57.4, -30, -12], [54, 63.5, 27.6, 28], [18, 30, -56.4, -56]]) efcRvDry(q[0], q[1], q[2], q[3], 1.0);
  // cypresses by the road and houses, figs, a plane tree by the inn, pines
  for (const [x, z, h] of [[-62, -7.4, 8], [-54, -7.6, 9], [-54, 6.6, 8], [-40.6, 26, 9], [-16.2, 27, 8], [40.4, 22.4, 8], [54.2, 9, 9], [61, -7.6, 9], [60, 8, 8], [38.6, -27, 8], [-20.4, -30, 9], [57.4, 36, 8]]) efcRvTree(PF.cyCypress(h, 1 + (Math.abs(x | 0) % 4)), x, z, R() * TAU);
  for (const [x, z, h] of [[50.6, 26, 4.4], [38.6, -36, 4.4], [-26, 38, 4.4], [-44, 53, 4.4], [19, 44, 4.4]]) efcRvTree(PF.cyFig(h, 1 + (Math.abs(z | 0) % 4)), x, z, R() * TAU);
  efcRvTree(PF.cyPlane(9.5, 2), 35.4, 13.6, 0.4);
  for (const [x, z, h] of [[-46, 60, 9], [-34, 58, 10], [-61, 42, 9], [34, -60, 10], [22, -48, 9], [61, -34, 9], [16.5, -30, 9], [-19.5, 52, 9]]) efcRvTree(PF.efcStonePine(h, 1, 1 + (Math.abs(x | 0) % 4)), x, z, R() * TAU);
  // riverbank: tamarisks, oleanders and reeds at the foot of the walls, boulders for cover
  const keep = [[-9, 14.5], [-8.5, -30], [8.5, 30], [8.5, 40], [11, -52], [-10, 44.8], [2, -60], [8, -59.5], [5, 0], [-5, 0], [-8.5, -24], [-7, 58], [-12, 58]];
  for (const [x, z, h] of [[-8.6, -46, 3.8], [8, -30, 3.4], [-10.4, 9.6, 3.4], [-13, 29, 3.8], [8.4, 52, 3.8], [10.4, 13, 3.4]]) efcRvTree(PF.cyTamarisk(h, 1 + (Math.abs(z | 0) % 4)), x, z, R() * TAU);
  for (let i = 0; i < 90; i++) {
    const z = R.range(-86, 86), side = R() < 0.5 ? -1 : 1, x = side < 0 ? R.range(z > 20 ? -14.2 : z < -20 ? -9.2 : -11.2, -4.4) : R.range(5.6, z > 20 ? 9.2 : z < -20 ? 13.2 : 11.2), X = x + efcRvBend(z);
    if (!far(x, z, keep, 3.4) || (x < -3.4 && z > 44.5 && z < 57.5) || (x > 7.6 && z > -60 && z < -40)) continue;
    if (Math.abs(x) < 6.6 && R() < 0.6) efcRvTree(PF.smReeds(R.pick([0.8, 1])), X, z, R() * TAU); else efcRvTree(PF.cyBush(R.pick([0.9, 1.2, 1.5]), R() < 0.6 ? 2 : R.pick([1, 3])), X, z, R() * TAU);
  }
  for (const [x, z, rx, ry, rz, s] of [[-7.6, -15, 1.5, 0.95, 1.2, 1], [6.6, -13, 1.3, 0.85, 1.4, 2], [7.4, 9.4, 1.6, 1.0, 1.2, 3], [-6.4, 7.4, 1.2, 0.8, 1.1, 4], [-9.6, 24, 1.6, 1.0, 1.3, 5], [5.8, 46, 1.4, 0.9, 1.5, 2], [-8.6, 34, 1.3, 0.85, 1.2, 3], [6.8, -40, 1.5, 0.95, 1.3, 4], [-6.6, -40, 1.4, 0.9, 1.6, 1], [6.4, 60, 1.6, 1.0, 1.4, 5], [-6.4, -54, 1.3, 0.85, 1.3, 2], [1.2, -26, 0.9, 0.55, 1.0, 3], [-1.4, 14, 0.8, 0.5, 0.9, 1], [1.8, 30, 0.9, 0.55, 0.8, 4], [0.4, -47, 0.8, 0.5, 0.9, 5], [2.4, 52, 0.8, 0.5, 0.8, 2]]) {
    efcRvOn(x, z, () => { DECOR.save().move(x, -0.25, z); DECOR.put(PF.boulder(s, rx, ry, rz), { tint: [0.9, 0.84, 0.74] }); DECOR.restore(); WORLD.col({ x0: x - rx * 0.72, x1: x + rx * 0.72, y0: 0, y1: ry * 1.32 - 0.25, z0: z - rz * 0.72, z1: z + rz * 0.72 }, 'concrete'); });
  }
  // boulders on the banks, scrub and grass
  for (const [x, z, rx, ry, rz, s] of [[-50, -20, 1.6, 1.0, 1.3, 1], [-35, -30.6, 1.4, 0.9, 1.6, 2], [-24, 45, 1.7, 1.05, 1.4, 3], [-52, 47, 1.5, 0.95, 1.3, 4], [28, -44, 1.6, 1.0, 1.4, 5], [34, -34, 1.4, 0.9, 1.5, 1], [60, -20, 1.5, 0.95, 1.3, 2], [16.6, 26, 1.4, 0.9, 1.2, 3], [30, 26.6, 1.3, 0.85, 1.4, 4], [17, 56, 1.5, 0.95, 1.3, 5], [-20, -56, 1.5, 0.95, 1.4, 2], [36, 45, 1.2, 0.8, 1.2, 1]]) {
    efcRvOn(x, z, () => { DECOR.save().move(x, -0.25, z); DECOR.put(PF.boulder(s, rx, ry, rz), { tint: [0.9, 0.84, 0.74] }); DECOR.restore(); WORLD.col({ x0: x - rx * 0.72, x1: x + rx * 0.72, y0: 0, y1: ry * 1.32 - 0.25, z0: z - rz * 0.72, z1: z + rz * 0.72 }, 'concrete'); });
  }
  const built = [[-39.5, -16.5, 6.5, 25.5], [-41.5, -24.5, -25.5, -12.5], [16.5, 33.5, 4.8, 22.5], [18.5, 39.5, -25.5, -3.8], [40.5, 53.5, 8.5, 21.5], [40.5, 52.5, -25.5, -11.5], [38.5, 55.5, -53.5, -40.5], [-60.5, -41.5, 9.5, 34.5], [-16.4, 15.4, -64, 64], [-64, 64, -6.6, 6.6], [48.5, 58.5, 46.5, 53.5], [54.5, 61.5, -58, -44.5], [-59.5, -52.5, -62, -48.5], [-61.5, -54.5, 50.5, 64]];
  for (let i = 0; i < 330; i++) { const x = R.range(-63, 63), z = R.range(-63, 63); if (built.some((b) => x > b[0] && x < b[1] && z > b[2] && z < b[3])) continue; efcRvTree(i % 4 ? PF.cyGrass(R.pick([0.8, 1.1, 1.4])) : PF.cyBush(R.pick([0.8, 1.1]), R.pick([1, 3, 5])), x, z, R() * TAU); }
  for (const [x, z] of [[-48.6, 40], [28, 47.8], [60, 20]]) efcRvTree(PF.cyAgave(1.1), x, z, R());
  // village bits: power poles along the road, a well-worn cart, hay
  for (const x of [-57, -36.6, 22.6, 38, 54]) efcRvLift(EFC_RV.bank, () => DECOR.place(PF.pole(), x, 0, x < 0 ? -7.4 : 7.6 - (x < 40 ? 3.0 : 0), 0));
  efcRvLift(EFC_RV.bank, () => { DECOR.dyn('hayBale', 38.4, 0, -44, 0.3); DECOR.dyn('hayBale', 38.2, 0, -45.6, 1.2); DECOR.dyn('fdBrouette', 38.6, 0, -40.6, 0.6); });
  DECOR.dyn('barque', 6.6, reliefAt(6.6, 36) + 0.02, 36.4, 0.3);
}
/* Past the edge: farms, cypresses and pines on the hills (drawn only, no shadow) */
function efcRvBackdrop() {
  const M = DECOR, R = rngOf(9431);
  for (let i = 0; i < 46; i++) {
    const a = R() * TAU, r = R.range(92, 250), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(z) < 14 || (Math.abs(x) < 30 && r < 140)) continue;
    M.save().move(x, efcRvH(x, z) - 0.6, z).rotY(R() * TAU); M.cls = 1; efcYvHouse(M, R, R.range(7, 11), R.range(6, 8), R.range(3.4, 6.4)); M.restore();
  }
  for (let i = 0; i < 300; i++) {
    const a = R() * TAU, r = R.range(70, 260), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) < 67 || Math.abs(z) < 7 || (Math.abs(x - efcRvBend(z)) < 17 && Math.abs(z) < 170)) continue;
    const k = R(), pf = PF.efcMedTree(k < 0.3 ? 'cypress' : k < 0.55 ? 'pine' : 'olive', k < 0.3 ? 9 : k < 0.55 ? 8 : 5, 1 + (i % 4));
    M.save().move(x, efcRvH(x, z) - 0.2, z).rotY(a * 7); M.put(pf, { cls: 1, nocol: true }); M.restore();
  }
}
