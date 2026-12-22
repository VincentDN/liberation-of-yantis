/* LoYa: the people who live in an occupied town, seen when you scout it (W21, 99d). A few stand and talk, a few walk about their day; plain
   clothes (93k) on the militia body, posed by hand like the two on the range (66-efc-range-fox.js). They are figures, not soldiers: no
   bullet, blast or knife finds them, nobody aims at them and they have no health, so nothing can hurt them (Vincent's rule: no civilians
   killed by anyone). Beside one of them you look like one of them: a Warden's suspicion grows slower (service 'town:beside').
   When you are recognised they get off the street and are gone once you no longer see them. */
const EFC_TOWN = {
  on: [], t: 0, near: 5, speed: 1.15, run: 3.1, shown: 85, fine: 16, // m: beside them; m/s; m: drawn at all, drawn in full
  looks: [
    { neck: 'scarf-olive', shirt: 'work-olive', pants: 'khaki', hat: 'none' }, { neck: 'scarf-charcoal', shirt: 'sheepskin-grey', pants: 'jeans-black', hat: 'beanie' },
    { neck: 'scarf-sand', shirt: 'waistcoat-brown', pants: 'khaki', hat: 'none' }, { neck: 'scarf-red', shirt: 'smock-navy', pants: 'jeans-black', hat: 'boonie' },
    { neck: 'scarf-charcoal', shirt: 'denim', pants: 'surplus-green', hat: 'beanie' },
  ],
  // where they are: at [x, z, looking towards x, z], or a round of places they walk
  places: {
    claudov: {
      stand: [[60, 54.5, 62, 54], [61.7, 53.8, 60, 54.5], [47.5, 12, 49, 13], [49, 13.2, 47.5, 12], [9, 62.5, 10, 50], [-47, 46, -70, 46]],
      walk: [[[66, 61], [46, 61], [48, 28], [50, 12]], [[70, 12], [60, -10], [48, 10]], [[-2, 61], [-24, 59], [-44, 62]], [[-49, 40], [-49, -8]]],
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
  return { pel: [0, 0.93 - bob, 0], che: [0, 1.38 - bob, -0.035 * k], head: [0, 0.183, -0.03], elbow: {}, hand: { L: [-0.25, l[0], l[1]], R: [0.25, r[0], r[1]] }, foot: { L: [-0.085, L[0], L[1]], R: [0.085, R[0], R[1]] } };
}
function efcTownFigure(i) {
  const skin = efcPlainSkin(EFC_TOWN.looks[i % EFC_TOWN.looks.length], 'r1'), M = makeSoldier(skin, 0, 'ak47'), mat = soldierMaterial(skin, 'npc');
  skinTone(skin, 0, mat.color); mat.userData.skU?.tag?.value.setHex(0x3a3a31).convertSRGBToLinear(); // neither friend nor foe (66)
  M.lod.mat = mat; for (const k of ['hi', 'lo']) if (M.lod[k]) M.lod[k].material = mat;
  M.gun.visible = false; M.fp = [0, 0]; M.fy = [0, 0]; M.root.name = 'townsperson'; setSoldierLod(M, false);
  return { M, x: 0, y: 0, z: 0, yaw: 0, head: 0, ph: i * 0.37, k: 0, pose: null, path: null, i: 0, to: 0, wait: 0 };
}
function efcTownClear() {
  for (const F of EFC_TOWN.on) { scene.remove(F.M.root); if (typeof EFC_LOYA_HEAD !== 'undefined') EFC_LOYA_HEAD.soldiers.delete(F.M); }
  EFC_TOWN.on = [];
}
efcOn('raid:begin', () => {
  efcTownClear(); const P = EFC_SCT.on && EFC_TOWN.places[MAPL.id]; if (!P) return;
  let n = 0; const at = (F, x, z) => { const p = efcDefFloor(x, z); F.x = p.x; F.y = p.y; F.z = p.z; };
  for (const [x, z, lx, lz] of P.stand) { const F = efcTownFigure(n); at(F, x, z); F.yaw = Math.atan2(-(lx - F.x), -(lz - F.z)); F.yaw0 = F.yaw; F.pose = n % 2 ? 'wait' : 'talk'; EFC_TOWN.on.push(F); n++; }
  for (const r of P.walk) { const F = efcTownFigure(n); at(F, r[0][0], r[0][1]); F.round = r; F.to = 0; EFC_TOWN.on.push(F); n++; }
  for (const F of EFC_TOWN.on) efcTownDraw(F, 0);
});
/* Where he goes next: the next place of his round, or away from you once there is shooting in the air */
function efcTownNext(F) {
  let p;
  if (F.flee) {
    const me = PL.ent.pos, all = Object.values(EFC_TOWN.places[MAPL.id].walk).flat();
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
function efcTownDraw(F, dt) {
  const M = F.M, me = PL.ent.pos, d = hyp(me.x - F.x, me.z - F.z), show = d < EFC_TOWN.shown && !F.gone; M.root.visible = show; if (!show) return;
  setSoldierLod(M, d < EFC_TOWN.fine);
  const still = efcFoxStill(), D = F.k > 0.05 ? efcTownStride(F.ph, F.k) : EFC_TOWN_POSE[F.pose || 'wait'], J = efcFoxJoints(D, still ? 0 : EFC_TOWN.t / 4.4 + F.ph, null);
  M.fy = D.fy || [0, 0];
  for (let i = 0; i < 15; i++) M.J[i].copy(J[i]).applyAxisAngle(UP, F.yaw).add(_town.v.set(F.x, F.y, F.z));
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
    efcTownMove(F, dt); efcTownDraw(F, dt);
    if (F.flee && (F.hideT = (F.hideT || 0) - dt) <= 0) { // out of sight: indoors
      F.hideT = 0.5; const p = _town.v.set(F.x, F.y + 1.2, F.z), far = p.distanceTo(camera.position) > 8, seen = p.clone().sub(camera.position).normalize().dot(camFwd(new V3())) > 0.4 && lineClear(camera.position, p);
      if (far && !seen) { F.gone = true; F.M.root.visible = false; }
    }
  }
});
efcOn('scout:burnt', () => { for (const F of EFC_TOWN.on) { F.flee = true; F.path = null; F.wait = 0; } });
efcOn('match:left', efcTownClear);
efcProvide('town:beside', () => { const me = PL.ent.pos; return EFC_TOWN.on.some((F) => !F.gone && !F.flee && hyp(F.x - me.x, F.z - me.z) < EFC_TOWN.near && Math.abs(F.y - me.y) < 2); });

/* The one who walks in stands like one of them on the operator screen: nothing in the hands (92b draws a rifle in them otherwise) */
const efcTownWaist0 = efcLoyaOpDrawWaist, efcTownIdle0 = efcLoyaIdlePose;
efcLoyaOpDrawWaist = function (ctx, dw, dh, skin, a, key, kit, t, zoom, fit) {
  if (!efcPlainOf(skin) || !efcSctScreen()) { efcTownWaist0(ctx, dw, dh, skin, a, key, kit, t, zoom, fit); return; }
  efcLoyaIdlePose = (M, k, s) => { const J = efcFoxJoints(EFC_TOWN_POSE.wait, s / 4.4, null); for (let i = 0; i < 15; i++) M.J[i].copy(J[i]); M.fy = EFC_TOWN_POSE.wait.fy; M.gun.visible = false; };
  try { efcTownWaist0(ctx, dw, dh, skin, a, key, kit, t, zoom, fit); } finally { efcLoyaIdlePose = efcTownIdle0; }
};
