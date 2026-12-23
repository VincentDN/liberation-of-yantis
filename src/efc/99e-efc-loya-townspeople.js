/* LoYa: the people who live in an occupied town, seen when you scout it (W21, 99d). A few stand and talk, a few walk about their day; plain
   clothes (93k) on the militia body, posed by hand like the two on the range (66-efc-range-fox.js). They are figures, not soldiers: no
   bullet, blast or knife finds them, nobody aims at them and they have no health, so nothing can hurt them (Vincent's rule: no civilians
   killed by anyone). Beside one of them you look like one of them: a Warden's suspicion grows slower (service 'town:beside').
   When you are recognised they get off the street and are gone once you no longer see them. */
const EFC_TOWN = {
  on: [], t: 0, near: 5, speed: 1.15, run: 3.1, shown: 85, fine: 16, // m: beside them; m/s; m: drawn at all, drawn in full
  // who lives there (who: their number in EFC_PEOPLE, 93l), in this order; every town starts somewhere else in the list
  looks: [
    { who: 2, neck: 'scarf-red', shirt: 'smock-navy', pants: 'surplus-green', hat: 'none' }, { who: 5, neck: 'scarf-charcoal', shirt: 'sheepskin-grey', pants: 'jeans-black', hat: 'beanie' },
    { who: 1, neck: 'scarf-sand', shirt: 'work-olive', pants: 'jeans-black', hat: 'none' }, { who: 0, neck: 'scarf-olive', shirt: 'work-olive', pants: 'khaki', hat: 'none' },
    { who: 6, neck: 'scarf-charcoal', shirt: 'waistcoat-olive', pants: 'khaki', hat: 'none' }, { who: 4, neck: 'scarf-red', shirt: 'denim', pants: 'khaki', hat: 'none' },
    { who: 3, neck: 'scarf-charcoal', shirt: 'hunting-brown', pants: 'jeans-black', hat: 'none' }, { who: 7, neck: 'scarf-sand', shirt: 'hunting-brown', pants: 'surplus-green', hat: 'none' },
    { who: 8, neck: 'scarf-sand', shirt: 'waistcoat-brown', pants: 'khaki', hat: 'none' }, { who: 9, neck: 'scarf-charcoal', shirt: 'waistcoat-olive', pants: 'jeans-black', hat: 'none' },
  ],
  // where they are, by the map or the town's own id (as EFC_SCT_TOWNS): at [x, z, looking towards x, z], or a round of places they walk
  places: {
    claudov: {
      stand: [[60, 54.5, 62, 54], [61.7, 53.8, 60, 54.5], [47.5, 12, 49, 13], [49, 13.2, 47.5, 12], [9, 62.5, 10, 50], [-47, 46, -70, 46]],
      walk: [[[58, 62], [46, 61], [44, 28], [50, 12]], [[70, 12], [60, -10], [48, 10]], [[-2, 61], [-24, 59], [-44, 62]], [[-49, 40], [-49, -8]]],
    },
    outpost: { // Ghoravi: the hamlet, the gate and the grove
      stand: [[43, 26, 44, 27], [44, 27.2, 43, 26], [52, -20, 44, -20], [-30, 34, -15, 30], [12, -30, 13, -29], [13, -28.8, 12, -30]],
      walk: [[[46.5, 20], [46.5, -12.5], [40, -2]], [[0, -58], [0, -30], [20, -33]], [[-31, -5], [-38, -34], [-48, -10]], [[31, 2], [31, 27], [2, 29]]],
    },
    village: { // the market, the well, the street and the gardens
      stand: [[-6.4, -2.9, -6.4, -5], [-2.4, -3.2, -2.6, -5], [2.8, 3.4, 4, 2], [4.6, 4, 2.8, 3.4], [-35, 19.6, -36, 21], [12.4, 14, 13.4, 14.6]],
      walk: [[[-3, 14], [3, 9], [0, -1.5]], [[-40, 3.4], [-12, 3.6]], [[26, 1], [18.5, 2], [27, 4]], [[6, 16], [6, 40]]],
    },
    simoun: {
      stand: [[33, 40, 35, 41], [35, 41.3, 33, 40], [-3, 48, 0, 40], [-26, 18, -20, 10], [20, 20, 10, 10], [44, 38, 36, 40]],
      walk: [[[2, 54], [2, 42], [-14, 41]], [[16, 28], [14, 16], [24, 6]], [[-24, 40], [-30, 24], [-24, 8]], [[30, 48], [16, 44]]],
    },
    embruns: {
      stand: [[0, 40.5, 1.5, 41], [1.5, 41, 0, 40.5], [-26, 28, -40, 28], [13, -40, 14, -39], [14, -38.8, 13, -40], [10, 20, 12, 10]],
      walk: [[[12, 36], [12, 20], [12, -20]], [[-24, 38], [-24, 26]], [[-24, -26], [-24, -38], [0, -40]], [[10, 40], [-14, 38]]],
    },
    meltem: {
      stand: [[-14, 31, -12.8, 30.5], [-12.8, 30.2, -14, 31], [-1.5, 14, -1.5, 0], [-25, -28, -40, -28], [20, 15.5, 21, 10], [6, -41, 6, -30]],
      walk: [[[-2.5, 21], [-2.5, -21]], [[20, 28], [20, 9]], [[9, -39], [9, -12]], [[-24, 30], [-27, 9]]],
    },
    floreal: {
      stand: [[-18, 33, -17, 34], [-17, 34.2, -18, 33], [-30, 20, -35, 20], [12, 27, 12, 15], [-16, -30, -15, -31], [26, 20, 30, 20]],
      walk: [[[-20, 40], [-20, 18], [-8, 17]], [[8, 40], [8, 22]], [[-30, -18], [-12, -17]], [[14, 40], [30, 41]]],
    },
    givre: {
      stand: [[7, 33, 8, 34], [8, 34.2, 7, 33], [4.5, 21.5, 2, 30], [20, 20, 13, 20], [10, -34, 9, -33], [-12.5, 40, -20, 40]],
      walk: [[[10, 36], [2, 28], [2, 14]], [[12, 20], [22, 22]], [[8, -14], [2, -30], [14, -36]], [[-14, 44], [-11.5, 19.5]]],
    },
    lotissement: {
      stand: [[-6, 31, -5, 32], [-5, 32.2, -6, 31], [10, 33, 10, 20], [26, -28, 27, -27], [-16, 1, -10, 1], [28, 12, 28, 0]],
      walk: [[[-20, 35], [12, 36]], [[-14, 2], [12, -4]], [[27, 20], [28, -16]], [[-12, -31], [12, -31]]],
    },
    tephra: {
      stand: [[-4, 45, -3, 46], [-3, 46.2, -4, 45], [20, 45, 20, 30], [-24, 30, -24, 20], [4, -32, 5, -31], [-14, -46, -14, -30]],
      walk: [[[0, 50], [0, 30]], [[-22, 45], [22, 46]], [[-4, 8], [-24, 8]], [[0, -28], [0, -50]]],
    },
    sable: {
      stand: [[-4, 36, -3, 37], [-3, 37.2, -4, 36], [3, 28, 0, 20], [-30, 25, -30, 10], [-2, -32, -1, -31], [24, 37, 30, 37]],
      walk: [[[0, 42], [0, 22]], [[-30, 38], [-30, 10]], [[-3, -20], [-3, -42], [20, -43]], [[26, 40], [-20, 42]]],
    },
  },
};
const EFC_TOWN_POSE = {
  talk: { pel: [0, 0.95, 0], che: [0, 1.4, -0.015], head: [0, 0.185, -0.02], elbow: {}, hand: { L: [-0.25, 0.86, -0.07], R: [0.16, 1.12, -0.29] }, foot: { L: [-0.11, 0.077, 0.03], R: [0.12, 0.077, -0.06] }, fy: [0.25, -0.3] },
  wait: { pel: [0, 0.95, 0], che: [0, 1.4, 0], head: [0, 0.183, -0.03], elbow: {}, hand: { L: [-0.26, 0.85, -0.04], R: [0.26, 0.85, -0.05] }, foot: { L: [-0.1, 0.077, -0.05], R: [0.12, 0.077, 0.05] }, fy: [0.2, -0.35] },
};
const _town = { v: new V3(), q: new THREE.Quaternion(), e: new THREE.Euler(0, 0, 0, 'YXZ') };
/* One step of a walk, phase 0 to 1: the foot on the ground goes straight back, the other swings through; the arms go against the legs */
function efcTownStride(ph, k) {
  const leg = (q) => { q -= Math.floor(q); return q < 0.5 ? [0.077, lerp(-0.29, 0.29, q * 2) * k] : [0.077 + Math.sin((q - 0.5) * TAU) * 0.11 * k, lerp(0.29, -0.29, smoothstep(0, 1, (q - 0.5) * 2)) * k]; };
  const L = leg(ph), R = leg(ph + 0.5), arm = (z) => [0.86 + Math.abs(z) * 0.12, -0.05 - z * 0.75], bob = Math.cos(ph * 2 * TAU) * 0.012 * k;
  const l = arm(L[1]), r = arm(R[1]);
  return { pel: [0, 0.95 - bob, 0], che: [0, 1.38 - bob, -0.035 * k], head: [0, 0.183, -0.03], elbow: {}, hand: { L: [-0.25, l[0], l[1]], R: [0.25, r[0], r[1]] }, foot: { L: [-0.085, L[0], L[1]], R: [0.085, R[0], R[1]] } };
}
function efcTownPlan() { const op = EFC_LOYA_RAID.op || {}; return EFC_TOWN.places[op.region] || EFC_TOWN.places[MAPL.id] || null; }
function efcTownFigure(i) {
  const look = EFC_TOWN.looks[i % EFC_TOWN.looks.length], W = EFC_PEOPLE[look.who], skin = efcPersonSkin(look, look.who), M = makeSoldier(skin, 0, 'ak47'), mat = soldierMaterial(skin, 'npc');
  skinTone(skin, 0, mat.color); mat.userData.skU?.tag?.value.setHex(0x3a3a31).convertSRGBToLinear(); // neither friend nor foe (66)
  M.lod.mat = mat; for (const k of ['hi', 'lo']) if (M.lod[k]) M.lod[k].material = mat;
  M.gun.visible = false; M.fp = [0, 0]; M.fy = [0, 0]; M.root.name = 'townsperson'; setSoldierLod(M, false);
  return { M, size: W ? W.size : 1, stoop: !!(W && W.stoop), x: 0, y: 0, z: 0, yaw: 0, head: 0, ph: i * 0.37, k: 0, pose: null, path: null, i: 0, to: 0, wait: 0 };
}
function efcTownClear() {
  for (const F of EFC_TOWN.on) efcSoldierDrop(F.M);
  EFC_TOWN.on = [];
}
efcOn('raid:begin', () => {
  efcTownClear(); const P = EFC_SCT.on && efcTownPlan(); if (!P) return;
  // (every town starts somewhere else in the list of people)
  let n = 0; const from = Object.keys(EFC_TOWN.places).indexOf(EFC_TOWN.places[EFC_LOYA_RAID.op.region] ? EFC_LOYA_RAID.op.region : MAPL.id) * 3;
  const at = (F, x, z) => { const p = efcDefFloor(x, z); F.x = p.x; F.y = p.y; F.z = p.z; };
  for (const [x, z, lx, lz] of P.stand) { const F = efcTownFigure(n + from); at(F, x, z); F.yaw = Math.atan2(-(lx - F.x), -(lz - F.z)); F.yaw0 = F.yaw; F.pose = n % 2 ? 'wait' : 'talk'; EFC_TOWN.on.push(F); n++; }
  for (const r of P.walk) { const F = efcTownFigure(n + from); at(F, r[0][0], r[0][1]); F.round = r; F.to = 0; EFC_TOWN.on.push(F); n++; }
  for (const F of EFC_TOWN.on) efcTownDraw(F, 0);
});
/* Where he goes next: the next place of his round, or away from you once there is shooting in the air */
function efcTownNext(F) {
  let p;
  if (F.flee) {
    const me = PL.ent.pos, all = efcTownPlan().walk.flat();
    const best = all.map((q) => [q, hyp(q[0] - me.x, q[1] - me.z) - hyp(q[0] - F.x, q[1] - F.z) * 0.6]).sort((a, b) => b[1] - a[1])[0]; p = best[0];
  } else { F.to = (F.to + 1) % F.round.length; p = F.round[F.to]; }
  F.path = findPath(_town.v.set(F.x, F.y, F.z).clone(), efcDefFloor(p[0], p[1])); F.i = 1; if (!F.path) F.wait = 2;
}
function efcTownMove(F, dt) {
  const T = EFC_TOWN, me = PL.ent.pos; let v = 0;
  if (F.round || F.flee) {
    if (F.wait > 0) F.wait -= dt;
    else if (!F.path || F.i >= F.path.length) { if (F.path && !F.flee && F.path.length > 1) { F.path = null; F.wait = 3 + (F.to % 3) * 2; } else efcTownNext(F); }
    else {
      const q = F.path[F.i], dx = q.x - F.x, dz = q.z - F.z, d = hyp(dx, dz), sp = F.flee ? T.run : T.speed, front = hyp(me.x - F.x, me.z - F.z) < 1.1 && (me.x - F.x) * dx + (me.z - F.z) * dz > 0;
      if (d < 0.25) F.i++;
      else if (!front || F.flee) { // (he waits for you to step aside)
        v = Math.min(sp, d / dt); F.x += (dx / d) * v * dt; F.z += (dz / d) * v * dt; F.y = damp(F.y, groundHeight(F.x, F.z, F.y + 0.7), 14, dt);
        F.yaw += clamp(angDiff(F.yaw, Math.atan2(-dx, -dz)), -4 * dt, 4 * dt);
      }
    }
  }
  F.k = damp(F.k, v > 0.1 ? 1 : 0, 8, dt); F.ph += (v * dt) / 1.16;
}
/* Out of the way of an armoured vehicle (97l), to the nearer side of its street: beside its hull, or in the metres it is about to drive */
function efcTownAside(F, dt) {
  for (const V of EFC_VEH.list) {
    const dx = F.x - V.x, dz = F.z - V.z, f = (dx * V.ux + dz * V.uz) * V.gear, s = dx * V.uz - dz * V.ux, L = V.K.half[0] + 0.5, w = V.K.half[1] + 0.5;
    if (f < -L || f > L + (V.v > 0.1 ? 5 : 0) || Math.abs(s) >= w) continue;
    const m = Math.min(EFC_TOWN.run * dt, w - Math.abs(s)) * (s < 0 ? -1 : 1); F.x += V.uz * m; F.z -= V.ux * m;
  }
}
/* An old back: the chest forward over the hips, the head forward of it */
function efcTownBent(F, D) {
  if (!F.stoop) return D;
  return { ...D, che: [D.che[0], D.che[1] - 0.02, D.che[2] - 0.13], head: [0, 0.172, -0.075], hand: { L: [D.hand.L[0], D.hand.L[1], D.hand.L[2] - 0.08], R: [D.hand.R[0], D.hand.R[1], D.hand.R[2] - 0.08] } };
}
function efcTownDraw(F, dt) {
  const M = F.M, me = PL.ent.pos, d = hyp(me.x - F.x, me.z - F.z), show = d < EFC_TOWN.shown && !F.gone; M.root.visible = show; if (!show) return;
  setSoldierLod(M, d < EFC_TOWN.fine);
  const still = efcFoxStill(), D = efcTownBent(F, F.k > 0.05 ? efcTownStride(F.ph, F.k) : EFC_TOWN_POSE[F.pose || 'wait']), J = efcFoxJoints(D, still ? 0 : EFC_TOWN.t / 4.4 + F.ph, null);
  M.fy = D.fy || [0, 0];
  for (let i = 0; i < 15; i++) M.J[i].copy(J[i]).applyAxisAngle(UP, F.yaw).add(_town.v.set(F.x, F.y, F.z));
  M.root.scale.setScalar(F.size); M.root.position.set(F.x, F.y, F.z).multiplyScalar(1 - F.size); // smaller about the feet: the joints are in the world
  layoutSoldier(M, true);
  let want = 0; if (d < 6) { want = angDiff(F.yaw, Math.atan2(-(me.x - F.x), -(me.z - F.z))); if (Math.abs(want) > 1.3) want = 0; } // a look at a stranger
  F.head = still ? want : damp(F.head, want, 4, dt);
  const H = M.bones[SB.HEA]; H.quaternion.copy(_town.q.setFromEuler(_town.e.set(0, F.yaw + F.head, 0))).multiply(soldierRest().q[SB.HEA]); H.updateMatrixWorld(true);
}
efcOn('tick', (dt) => {
  const T = EFC_TOWN; if (!T.on.length || !efcRaidMode()) return;
  T.t += dt;
  for (const F of T.on) {
    if (F.gone) continue;
    efcTownMove(F, dt); efcTownAside(F, dt); efcTownDraw(F, dt);
    if (F.flee && (F.hideT = (F.hideT || 0) - dt) <= 0) { // out of sight: indoors
      F.hideT = 0.5; const p = _town.v.set(F.x, F.y + 1.2, F.z), far = p.distanceTo(camera.position) > 8, seen = p.clone().sub(camera.position).normalize().dot(camFwd(new V3())) > 0.4 && lineClear(camera.position, p);
      if (far && !seen) { F.gone = true; F.M.root.visible = false; }
    }
  }
});
efcOn('scout:burnt', () => { for (const F of EFC_TOWN.on) { F.flee = true; F.path = null; F.wait = 0; } });
efcOn('match:left', efcTownClear);
efcProvide('town:beside', () => { const me = PL.ent.pos; return EFC_TOWN.on.some((F) => !F.gone && !F.flee && hyp(F.x - me.x, F.z - me.z) < EFC_TOWN.near && Math.abs(F.y - me.y) < 2); });

/* The one who walks in stands like one of them on the operator screen: nothing in the hands (92b draws a rifle in them otherwise). So does
   anybody with no gun in the loadout (key null) */
const efcTownWaist0 = efcLoyaOpDrawWaist, efcTownIdle0 = efcLoyaIdlePose;
efcLoyaOpDrawWaist = function (ctx, dw, dh, skin, a, key, kit, t, zoom, fit) {
  if (key && (!efcPlainOf(skin) || !efcSctScreen())) { efcTownWaist0(ctx, dw, dh, skin, a, key, kit, t, zoom, fit); return; }
  efcLoyaIdlePose = (M, k, s) => { const J = efcFoxJoints(EFC_TOWN_POSE.wait, s / 4.4, null); for (let i = 0; i < 15; i++) M.J[i].copy(J[i]); M.fy = EFC_TOWN_POSE.wait.fy; M.gun.visible = false; };
  try { efcTownWaist0(ctx, dw, dh, skin, a, key || skinPvGunKey(), kit, t, zoom, fit); } finally { efcLoyaIdlePose = efcTownIdle0; }
};
