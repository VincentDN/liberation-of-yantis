/* Reloads, checks and inspections per gun (Vincent, 21 Dec 2026, ROADMAP S62), built from EFC_GUNWORK (76i) in the table format of
   06d-reload.js and played by it. Two additions to that format, used only by tables marked efc:
   - anchor 7: the gun's charging handle, wherever it has travelled to;
   - a 9th column naming the hand's frame (EFC_HAND_FRAMES), and T.tilt [t, angle]: the magazine hand rolled about the gun's x axis,
     magazine included, which is how an AK magazine is rocked in.
   T.charge [t, 0..1] moves the charging handle, T.drum [t, 0..1] swings the revolver's drum out. */
const EFC_HAND_FRAMES = [
  null,
  HAND_FRAMES.Lr, // 1: palm flat on the left side (the engine's own, pistol slide)
  // 2: a handle on the left side: palm to the gun, fingers forward over it
  { q: frameQ([0.1, 0.9, 0.42], [-1, 0.12, 0]), off: new V3(0.004, -0.024, -0.05), pose: 'pinch', side: 1, axis: new V3(0, 1, 0), range: 0.5 },
  // 3: from above, palm down, fingers across the gun: HK slap, handles on top, rounds pushed into the action
  { q: frameQ([0.86, 0.1, 0.5], [-0.25, 1, 0.1]), off: new V3(0, -0.026, -0.05), pose: 'mag', side: 1, axis: new V3(0, 1, 0), range: 0.6 },
];
/* The right hand on a handle on the right: from behind and outside, palm in and down, first fingers hooked over the handle */
const EFC_RIGHT_HOOK = { q: frameQ([0.45, -0.55, -0.7], [0.72, 0.7, -0.08]), off: new V3(0.004, -0.022, -0.055), pose: 'mag', side: -1, axis: new V3(0, 1, 0), range: 0.6 };
const EFC_RELOADS = { cache: new Map(), Rb: HAND_FRAMES.Rb, Lr: HAND_FRAMES.Lr, frame: { q: new THREE.Quaternion(), off: new V3() } };

/* ---------- Building blocks. Gun rows: [t, x, y, z, pitch, yaw, roll]; hand rows: [t, x, y, z, anchor, frame weight, pose, carry, frame] ----------
   Poses: 0 support, 1 mag, 2 grip, 3 open, 4 slap, 5 pinch, 6 trigger, 7 relaxed. The gun stays low and to the right: the hands are
   seen working, and most of the view past them stays open (V2). */
const EFC_RL_POSE = { // how the gun is presented while the magazine is out, by magazine type
  mag: [-0.07, 0.018, 0.02, 0.29, 0.22, -0.5], rock: [-0.075, 0.022, 0.03, 0.26, 0.27, -0.42], top: [0.015, -0.17, -0.13, -0.1, 0.16, 0.1], grip: [-0.075, 0.075, 0.02, 0.38, 0.2, -0.46],
};
function efcRlGun(t, P, d = [0, 0, 0, 0, 0, 0], k = 1) { return [t, ...P.map((v, i) => v * k + d[i])]; }

/* Magazine out, a fresh one from the belt, magazine in. s0: when the hand leaves the handguard. Returns rows and the time it is seated */
function efcRlMagazine(fam, s0, heavy) {
  const P = EFC_RL_POSE[fam] || EFC_RL_POSE.mag, w = heavy ? 1.18 : 1, t = (x) => s0 + x * w, up = fam === 'top' ? 1 : -1;
  const gun = [], lh = [], tilt = [], ev = [[Math.max(0.02, s0 - 0.02), 'leve']];
  gun.push(efcRlGun(t(0.17), P, [0, 0.004, 0, 0.02, 0, 0.04]), efcRlGun(t(0.3), P));
  lh.push([t(0.03), 0, 0.004, 0.012, 3, 0.1, 3, 0], [t(0.17), -0.035, up * 0.02, 0.01, 1, 0.9, 3, 0], [t(0.25), 0, 0, 0, 1, 1, 1, 0]);
  if (fam === 'rock' || fam === 'top') {
    // thumb on the catch, the magazine rolled forward off its rear lug, then lifted away
    const s = fam === 'top' ? -1 : 1;
    lh.push([t(0.29), 0, 0, 0, 1, 1, 2, 1], [t(0.4), 0, up * 0.008, -0.03 * s, 1, 1, 2, 1], [t(0.52), -0.03, up === 1 ? 0.05 : -0.11, -0.055 * s, 1, 1, 2, 1], [t(0.6), -0.07 * (up === 1 ? 1.6 : 1), up === 1 ? 0.03 : -0.15, -0.05, 1, 1, 3, 0]);
    tilt.push([t(0.29), 0], [t(0.4), 0.46 * s], [t(0.6), 0.5 * s], [t(0.75), 0], [t(1.0), 0.42 * s], [t(1.2), 0.46 * s], [t(1.33), 0]);
    gun.push(efcRlGun(t(0.4), P, [0.004, -0.008, 0, -0.05, 0.02, -0.06]), efcRlGun(t(0.56), P, [0, 0.006, 0, 0.03, -0.01, 0.02]), efcRlGun(t(0.85), P, [-0.004, 0.002, 0.004, 0.01, 0.02, -0.03]));
    lh.push([t(0.82), -0.19, -0.38, -0.17, 2, 0.85, 3, 0], [t(0.9), -0.2, -0.4, -0.15, 2, 1, 2, 2], [t(1.04), -0.13, -0.22, -0.25, 2, 1, 2, 2],
      [t(1.18), -0.004, up * 0.028, -0.034 * s, 1, 1, 2, 2], [t(1.23), 0, up * 0.01, -0.03 * s, 1, 1, 2, 2], [t(1.33), 0, 0, 0, 1, 1, 2, 2], [t(1.345), 0, 0, 0, 1, 1, 2, 0]);
    gun.push(efcRlGun(t(1.18), P), efcRlGun(t(1.23), P, [0.002, 0.004, -0.004, 0.02, 0, -0.02]), efcRlGun(t(1.34), P, [0.004, up * -0.012, 0.004, -0.08, 0.02, 0.06]), efcRlGun(t(1.46), P, [0, 0.004, 0, 0.02, 0, 0]));
    // a short tug: is it locked
    lh.push([t(1.42), 0, up * 0.004, 0.002, 1, 1, 2, 0], [t(1.5), -0.006, up * 0.016, 0.004, 1, 1, 1, 0]);
    ev.push([t(0.3), 'magout'], [t(0.59), 'drop'], [t(0.88), 'spare'], [t(1.335), 'insert']);
    return { gun, lh, tilt, ev, end: t(1.5), P };
  }
  const deep = fam === 'grip' ? 0.15 : 0.13;
  lh.push([t(0.3), 0, 0, 0, 1, 1, 2, 1], [t(0.4), -0.004, -deep * 0.7, -0.008, 1, 1, 2, 1], [t(0.46), -0.012, -deep, -0.012, 1, 1, 3, 0], [t(0.7), -0.19, -0.38, -0.17, 2, 0.85, 3, 0], [t(0.78), -0.2, -0.4, -0.15, 2, 1, 2, 2],
    [t(0.92), -0.13, -0.23, -0.24, 2, 1, 2, 2], [t(1.06), -0.012, -0.1, -0.006, 1, 1, 2, 2], [t(1.13), 0, -0.05, 0, 1, 1, 2, 2], [t(1.2), 0, 0, 0, 1, 1, 2, 2], [t(1.215), 0, 0, 0, 1, 1, 2, 0]);
  tilt.push([t(0.3), 0], [t(0.5), 0.12], [t(0.78), 0], [t(0.98), -0.2], [t(1.1), 0], [t(1.3), 0]);
  gun.push(efcRlGun(t(0.4), P, [0.004, -0.014, 0, -0.05, 0, 0.04]), efcRlGun(t(0.56), P, [0, 0.006, 0, 0.02, 0.01, -0.03]), efcRlGun(t(0.8), P, [-0.004, 0.002, 0.004, 0, 0.03, -0.04]), efcRlGun(t(1.08), P, [0, 0, 0, 0.02, 0, 0]),
    efcRlGun(t(1.21), P, [0.002, 0.018, 0.004, 0.07, 0, 0.03]), efcRlGun(t(1.31), P, [0, -0.004, 0, -0.01, 0, 0]));
  // the heel of the hand once under the magazine
  lh.push([t(1.27), 0, -0.035, 0.004, 1, 1, 4, 0], [t(1.33), 0, -0.012, 0, 1, 1, 4, 0], [t(1.38), -0.006, -0.03, 0.006, 1, 1, 3, 0]);
  ev.push([t(0.3), 'magout'], [t(0.455), 'drop'], [t(0.76), 'spare'], [t(1.205), 'insert']);
  return { gun, lh, tilt, ev, end: t(1.38), P };
}
/* Back to the shoulder: a small overshoot, then still */
function efcRlHome(T, t0, lh = true) {
  T.gun.push([t0 + 0.24, 0.006, -0.01, 0.004, -0.045, -0.012, 0.05], [t0 + 0.38, -0.001, 0.002, -0.001, 0.008, 0.002, -0.008], [t0 + 0.5, 0, 0, 0, 0, 0, 0]);
  if (lh) T.lh.push([t0 + 0.13, 0, 0.012, 0.045, 3, 0.35, 3, 0], [t0 + 0.26, 0, 0, 0.004, 3, 0, 0, 0], [t0 + 0.5, 0, 0, 0, 3, 0, 0, 0]);
  T.ev.push([t0 + 0.22, 'pret']); T.dur = t0 + 0.5;
}
const EFC_RL_RIGHT_POSE = [-0.045, 0.02, 0.035, 0.12, 0.1, 0.34]; // the gun rolled the other way: the handle comes up to the right hand
const EFC_RL_RIGHT_SCOPED = [-0.03, -0.045, -0.03, 0.04, 0.12, 0.3]; // a long scope is kept down and away from the lens
/* Right hand to the handle, back, let go, back to the grip. From t0; the left hand already holds the handguard */
function efcRlRackRight(T, t0, heavy, scoped) {
  const w = heavy ? 1.25 : 1, t = (x) => t0 + x * w, P = scoped ? EFC_RL_RIGHT_SCOPED : EFC_RL_RIGHT_POSE;
  T.gun.push(efcRlGun(t(0.12), P, [0, 0, 0, 0.02, 0, -0.03]), efcRlGun(t(0.22), P), efcRlGun(t(0.33), P, [0.004, 0.002, 0.022, 0.05, -0.02, 0.05]), efcRlGun(t(0.4), P, [0, 0, -0.012, -0.03, 0.01, 0]), efcRlGun(t(0.5), P, [0, 0, 0, 0, 0, 0], 0.85));
  T.rh = (T.rh || [[0, 0, 0, 0, 6, 0, 6, 0]]).concat([[t(0), 0, 0, 0, 6, 0, 6, 0], [t(0.07), 0.035, 0.02, -0.005, 6, 0.4, 3, 0], [t(0.19), 0.012, 0.006, -0.004, 7, 1, 3, 0], [t(0.23), 0, 0, 0, 7, 1, 1, 0],
    [t(0.34), 0, 0, 0, 7, 1, 1, 0], [t(0.375), 0.014, 0.006, 0.05, 7, 1, 3, 0], [t(0.47), 0.035, 0.015, 0.01, 6, 0.4, 3, 0], [t(0.56), 0, 0, 0, 6, 0, 6, 0], [t(0.7), 0, 0, 0, 6, 0, 6, 0]]);
  T.charge = [[0, 0], [t(0.23), 0]].concat([[t(0.33), 1], [t(0.345), 1], [t(0.375), 0], [t(0.6), 0]]);
  T.ev.push([t(0.24), 'boltsnd'], [t(0.37), 'catch']);
  return t(0.5);
}
function efcRlFinish(T, A, H) {
  const e = A.end, P = A.P;
  if (H.ready === 'right') {
    T.lh.push([e + 0.14, 0, 0.006, 0.03, 3, 0.3, 3, 0], [e + 0.24, 0, 0, 0, 3, 0, 0, 0]);
    const t = efcRlRackRight(T, e + 0.1, H.heavy, H.scoped);
    T.lh.push([t + 0.1, 0, 0, 0, 3, 0, 0, 0]); efcRlHome(T, t + 0.02, false); T.lh.push([T.dur, 0, 0, 0, 3, 0, 0, 0]);
  } else if (H.ready === 'left' || H.ready === 'over') {
    const f = H.ready === 'left' ? 2 : 3, side = H.ready === 'left' ? [-0.03, 0.004] : [-0.01, 0.035], Q = H.ready === 'left' ? [0.03, -0.012, -0.004, -0.14, -0.04, 0.2] : [0.03, -0.035, -0.02, -0.26, -0.06, 0.36];
    T.lh.push([e + 0.13, side[0] * 1.8, side[1] - 0.01, 0.02, 7, 0.8, 3, 0, f], [e + 0.24, side[0] * 0.3, side[1] * 0.3, -0.004, 7, 1, 3, 0, f], [e + 0.28, 0, 0, 0, 7, 1, 5, 0, f], [e + 0.4, 0, 0, 0, 7, 1, 5, 0, f],
      [e + 0.44, side[0] * 0.8, side[1] * 0.6, 0.045, 7, 1, 3, 0, f]);
    T.charge = [[0, 0], [e + 0.28, 0], [e + 0.385, 1], [e + 0.4, 1], [e + 0.43, 0], [e + 1, 0]];
    T.gun.push(efcRlGun(e + 0.2, P, Q), efcRlGun(e + 0.3, P, Q), efcRlGun(e + 0.4, P, Q.map((v, i) => v + [0, 0, 0.02, 0.04, 0.02, 0][i])), efcRlGun(e + 0.45, P, Q.map((v, i) => v + [0, 0, -0.01, -0.03, 0, 0][i])));
    T.ev.push([e + 0.29, 'boltsnd'], [e + 0.42, 'catch']); efcRlHome(T, e + 0.48);
  } else if (H.ready === 'slap') {
    // the handle waits locked at the back; the hand comes over it and knocks it down and forward
    const Q = [0.02, -0.02, 0, -0.16, -0.02, 0.2];
    T.lh.push([e + 0.14, -0.05, 0.015, 0.04, 7, 0.8, 3, 0, 3], [e + 0.27, -0.012, 0.036, 0.012, 7, 1, 4, 0, 3], [e + 0.34, -0.012, 0.004, 0.004, 7, 1, 4, 0, 3], [e + 0.41, -0.03, -0.035, -0.02, 7, 1, 3, 0, 3]);
    T.charge = [[0, 0], [0.24, 0], [0.36, 1], [e + 0.33, 1], [e + 0.37, 0], [e + 1, 0]];
    T.gun.push(efcRlGun(e + 0.2, P, Q), efcRlGun(e + 0.32, P, Q.map((v, i) => v + [0, 0.004, 0, 0.02, 0, 0][i])), efcRlGun(e + 0.38, P, Q.map((v, i) => v + [0, -0.02, 0, -0.07, 0.01, 0.05][i])));
    T.ev.push([e + 0.345, 'catch']); efcRlHome(T, e + 0.46);
  } else {
    // bolt catch: the palm goes up the side of the magazine well and presses
    T.lh.push([e + 0.1, -0.012, 0.03, 0.01, 1, 1, 3, 0], [e + 0.18, -0.004, 0.055, 0.02, 1, 1, 4, 0], [e + 0.24, -0.02, 0.05, 0.016, 1, 1, 3, 0]);
    T.gun.push(efcRlGun(e + 0.1, P), efcRlGun(e + 0.18, P, [0.012, -0.004, 0, -0.03, 0.03, -0.05]), efcRlGun(e + 0.26, P, [0.01, -0.008, 0, -0.04, -0.02, 0.06]));
    T.ev.push([e + 0.18, 'catch']); efcRlHome(T, e + 0.28);
  }
}
function efcRlTable(H, empty) {
  const T = { efc: true, gun: [[0, 0, 0, 0, 0, 0, 0]], lh: [[0, 0, 0, 0, 3, 0, 0, 0]], ev: [], tilt: [[0, 0]] };
  let s0 = 0.02;
  if (empty && H.ready === 'slap') {
    // HK: the handle is pulled back and up into its notch before anything else
    s0 = 0.46;
    const P = EFC_RL_POSE.mag;
    T.lh.push([0.12, -0.03, 0.01, -0.01, 7, 0.8, 3, 0, 2], [0.2, -0.004, 0, -0.004, 7, 1, 3, 0, 2], [0.24, 0, 0, 0, 7, 1, 5, 0, 2], [0.36, 0, 0, 0, 7, 1, 5, 0, 2], [0.41, -0.012, 0.01, 0.01, 7, 1, 3, 0, 2]);
    T.gun.push(efcRlGun(0.16, P, [0.02, -0.02, 0, -0.12, 0, 0.16], 0.8), efcRlGun(0.36, P, [0.02, -0.016, 0.018, -0.08, 0, 0.12], 0.85));
    T.ev.push([0.25, 'boltsnd']);
  }
  const A = efcRlMagazine(H.fam, s0, H.heavy);
  T.gun.push(...A.gun); T.lh.push(...(s0 > 0.1 ? A.lh.slice(1) : A.lh)); T.tilt.push(...A.tilt); T.ev.push(...A.ev);
  if (empty) efcRlFinish(T, A, H); else efcRlHome(T, A.end);
  return efcRlSorted(T);
}
function efcRlSorted(T) { for (const k of ['gun', 'lh', 'rh', 'tilt', 'charge', 'ev']) if (T[k]) T[k].sort((a, b) => a[0] - b[0]); return T; }

/* Revolver: muzzle up, the drum swung out, spent cases knocked out with the palm, six rounds from a speedloader, drum flicked shut */
function efcRlRevolver() {
  const U = [-0.05, 0.0, -0.06, 0.7, 0.25, -0.35], D = [-0.02, -0.03, -0.09, -0.22, 0.42, -0.3];
  return efcRlSorted({ efc: true, dur: 2.9, tilt: [[0, 0]],
    gun: [[0, 0, 0, 0, 0, 0, 0], efcRlGun(0.22, D, [0, 0, 0, 0.3, 0, 0]), efcRlGun(0.5, U), efcRlGun(0.66, U), efcRlGun(0.72, U, [0, -0.014, 0, 0.06, 0, 0]), efcRlGun(0.86, U), efcRlGun(1.2, D), efcRlGun(1.62, D), efcRlGun(1.74, D, [0, -0.012, -0.004, -0.05, 0, 0]), efcRlGun(1.95, D),
      efcRlGun(2.2, D, [0.01, 0, 0, 0.2, -0.05, -0.25]), efcRlGun(2.28, D, [0.03, 0, 0, 0.24, -0.1, 0.25]), [2.55, 0.004, -0.008, 0, -0.04, 0, 0.04], [2.9, 0, 0, 0, 0, 0, 0]],
    lh: [[0, 0, 0, 0, 3, 0, 2, 0], [0.12, -0.02, -0.01, 0.01, 3, 0.2, 3, 0], [0.28, -0.03, 0.035, -0.02, 0, 0.8, 3, 0, 1], [0.42, -0.045, 0.03, -0.03, 0, 1, 5, 0, 1], [0.6, -0.045, 0.045, -0.12, 0, 1, 3, 0, 1], [0.7, -0.045, 0.034, -0.075, 0, 1, 4, 0, 1], [0.8, -0.05, 0.045, -0.12, 0, 1, 3, 0, 1],
      [1.05, -0.19, -0.38, -0.17, 2, 0.9, 3, 0], [1.16, -0.2, -0.4, -0.15, 2, 1, 5, 2], [1.36, -0.09, -0.04, 0.05, 0, 1, 5, 2], [1.58, -0.036, 0.03, 0.045, 0, 1, 5, 2], [1.72, -0.036, 0.032, 0.022, 0, 1, 5, 2], [1.76, -0.04, 0.03, 0.026, 0, 1, 3, 0], [1.95, -0.08, 0.0, 0.03, 0, 0.9, 3, 0],
      [2.12, -0.06, 0.03, -0.02, 0, 1, 4, 0, 1], [2.24, -0.03, 0.034, -0.02, 0, 1, 4, 0, 1], [2.42, -0.03, -0.02, 0.02, 3, 0.3, 3, 0], [2.6, 0, 0, 0, 3, 0, 2, 0], [2.9, 0, 0, 0, 3, 0, 2, 0]],
    drum: [[0, 0], [0.3, 0], [0.44, 1], [2.1, 1], [2.24, 0], [2.9, 0]],
    ev: [[0.02, 'leve'], [0.32, 'boltsnd'], [0.7, 'magout'], [1.1, 'spare'], [1.73, 'insert'], [2.24, 'catch'], [2.52, 'pret']] });
}
/* SKS: bolt held open, rounds pressed down into the action from above with the thumb, then the handle let go */
const EFC_RL_CLIP = [-0.05, -0.012, 0.0, -0.13, 0.16, 0.3];
function efcRlClip(name, empty) {
  const P = EFC_RL_CLIP, T = { efc: true, lh: [], ev: [] };
  if (name === 'shellStart') {
    T.dur = 0.32; T.gun = [[0, 0, 0, 0, 0, 0, 0], efcRlGun(0.18, P, [0, 0.004, 0, 0, 0, 0.04]), efcRlGun(0.32, P)];
    T.lh = [[0, 0, 0, 0, 3, 0, 0, 0], [0.1, -0.02, 0.0, 0.03, 3, 0.4, 3, 0], [0.32, -0.06, 0.02, -0.03, 0, 0.8, 3, 0]];
    T.ev = [[0.02, 'draw'], [0.02, 'leve']];
    if (empty) T.charge = [[0, 0], [0.1, 0], [0.22, 1], [0.32, 1]];
  } else if (name === 'shell') {
    T.dur = 0.46; T.gun = [efcRlGun(0, P), efcRlGun(0.3, P, [0, 0.003, 0, 0.012, 0, 0]), efcRlGun(0.38, P, [0, -0.012, 0, -0.05, 0, 0.02]), efcRlGun(0.46, P)];
    T.lh = [[0, -0.06, 0.02, -0.03, 0, 0.8, 3, 0], [0.12, -0.17, -0.27, -0.2, 2, 0.9, 3, 0], [0.17, -0.18, -0.29, -0.19, 2, 1, 5, 2], [0.29, -0.012, 0.15, -0.03, 0, 1, 5, 2, 3], [0.375, 0, 0.098, -0.03, 0, 1, 5, 2, 3], [0.4, 0, 0.1, -0.03, 0, 1, 1, 0, 3], [0.46, -0.05, 0.06, -0.03, 0, 0.9, 3, 0, 3]];
    T.ev = [[0.16, 'spare'], [0.38, 'shellin']];
    if (empty) T.charge = [[0, 1], [0.46, 1]];
  } else {
    T.dur = empty ? 0.62 : 0.3; T.gun = [efcRlGun(0, P)];
    T.lh = [[0, -0.05, 0.05, -0.03, 0, 0.8, 3, 0], [T.dur * 0.62, 0, 0.004, 0.02, 3, 0.2, 3, 0], [T.dur * 0.9, 0, 0, 0, 3, 0, 0, 0], [T.dur, 0, 0, 0, 3, 0, 0, 0]];
    if (empty) efcRlTubeRack(T, 0.02, 1); else T.gun.push([0.2, 0.004, -0.006, 0, -0.03, 0, 0.03]);
    T.gun.push([T.dur, 0, 0, 0, 0, 0, 0]);
  }
  return efcRlSorted(T);
}
/* The short rack that ends a tube reload (0.3 s of game time): only the handle's own seconds */
function efcRlTubeRack(T, t0, from) {
  T.rh = [[0, 0, 0, 0, 6, 0, 6, 0], [t0 + 0.12, 0.01, 0.006, 0, 7, 1, 3, 0], [t0 + 0.16, 0, 0, 0, 7, 1, 1, 0], [t0 + 0.27, 0, 0, 0, 7, 1, 1, 0], [t0 + 0.31, 0.014, 0.006, 0.04, 7, 1, 3, 0], [t0 + 0.46, 0, 0, 0, 6, 0, 6, 0], [T.dur, 0, 0, 0, 6, 0, 6, 0]];
  T.charge = [[0, from], [t0 + 0.16, from], [t0 + 0.26, 1], [t0 + 0.27, 1], [t0 + 0.31, 0], [T.dur, 0]];
  T.gun.push(efcRlGun(t0 + 0.12, EFC_RL_RIGHT_POSE), efcRlGun(t0 + 0.28, EFC_RL_RIGHT_POSE, [0, 0, 0.015, 0.03, 0, 0.03]), [t0 + 0.48, 0.004, -0.006, 0, -0.03, 0, 0.03]);
  T.ev.push([t0 + 0.17, 'boltsnd'], [t0 + 0.3, 'catch']);
}
/* A self-loading shotgun has no pump to work: its bolt handle is pulled */
function efcRlAutoShotgunEnd() {
  const S = RELOAD.shotgun.shellEnd, T = { efc: true, dur: 0.62, ev: [], gun: [S.gun[0].slice()], lh: [S.lh[0].slice(), [0.12, 0, 0, 0.01, 3, 0.1, 3, 0], [0.2, 0, 0, 0, 3, 0, 0, 0], [0.62, 0, 0, 0, 3, 0, 0, 0]] };
  efcRlTubeRack(T, 0.04, 0); T.gun.push([0.62, 0, 0, 0, 0, 0, 0]);
  return efcRlSorted(T);
}

/* Inspection (I): the left side, a look at the magazine or the action, the right side. The support hand moves with it */
function efcRlInspect(m, H) {
  const mag = H && !['tube', 'clip', 'drum'].includes(H.fam), top = H?.fam === 'top';
  const T = { efc: true, dur: INSPECT_LONG.dur, ev: [[0.02, 'draw'], [1.62, 'draw']],
    gun: [[0, 0, 0, 0, 0, 0, 0], [0.36, -0.07, 0.014, 0.03, 0.16, 0.5, 0.52], [0.52, -0.076, 0.016, 0.032, 0.18, 0.55, 0.6], [1.3, -0.072, 0.02, 0.034, 0.15, 0.5, 0.55],
      [1.75, -0.03, 0.022, 0.02, 0.14, -0.1, -0.5], [1.92, -0.03, 0.02, 0.02, 0.15, -0.13, -0.56], [2.55, -0.028, 0.022, 0.022, 0.12, -0.1, -0.48], [2.98, 0.005, -0.007, 0, -0.03, 0.01, 0.04], [3.3, 0, 0, 0, 0, 0, 0]],
    lh: [[0, 0, 0, 0, 3, 0, 0, 0], [0.4, 0, 0, 0, 3, 0, 0, 0], [0.75, 0, 0, 0.03, 3, 0, 0, 0], [1.2, 0, 0, 0.03, 3, 0, 0, 0]] };
  if (mag) T.lh.push([1.45, -0.03, top ? 0.02 : -0.02, 0, 1, 0.8, 3, 0], [1.7, 0, 0, 0, 1, 1, 1, 0], [2.0, -0.004, 0, 0.006, 1, 1, 1, 0], [2.14, 0.002, 0, -0.004, 1, 1, 1, 0], [2.3, 0, 0, 0, 1, 1, 1, 0], [2.55, -0.02, 0.01, 0.02, 3, 0.5, 3, 0]);
  T.lh.push([2.8, 0, 0, 0, 3, 0, 0, 0], [3.3, 0, 0, 0, 3, 0, 0, 0]);
  return efcRlSorted(T);
}

/* The engine's own tables that stay in use (pistols, the L96, shotgun shells) are framed like the rest: lower, and less tipped up. The
   pistol is held further out while its slide is pulled, so the hand does not fill the view. */
function efcRlLower(rows, k) { return rows.map((r) => [r[0], ...k.map((v, i) => r[i + 1] * v)]); }
for (const k in RELOAD.shotgun) RELOAD.shotgun[k].gun = efcRlLower(RELOAD.shotgun[k].gun, [0.75, 0.3, 1, 0.62, 0.9, 0.8]);
for (const k in RELOAD.sniper) RELOAD.sniper[k].gun = efcRlLower(RELOAD.sniper[k].gun, [0.75, 0.3, 1, 0.65, 0.9, 0.8]);
RELOAD.boltAction.gun = efcRlLower(RELOAD.boltAction.gun, [0.8, 0.4, 1, 0.8, 1, 1]);
RELOAD.pistol.empty.gun = RELOAD.pistol.empty.gun.map((r) => r[0] > 1 && r[0] < 1.5 ? [r[0], -0.05, r[2] - 0.055, r[3] - 0.11, r[4] + 0.03, 0.3, -0.42] : r);

/* ---------- Playing them ---------- */
function efcReloadTable(name, D, def, m) {
  const H = efcHandlingOf(m), long = m.kind !== 'pistol';
  let k = null, make = null;
  if (name === 'reload' && H && H.fam !== 'tube' && H.fam !== 'clip') { k = D.empty ? 'e' : 'n'; make = () => H.fam === 'drum' ? efcRlRevolver() : efcRlTable(H, !!D.empty); if (H.fam === 'drum') k = 'n'; }
  else if (name === 'inspect' && long) { k = 'i'; make = () => efcRlInspect(m, H); }
  else if (H?.fam === 'clip' && /^shell/.test(name)) { const e = !!(D.empty || PL.reload?.empty); k = name + e; make = () => efcRlClip(name, e); }
  else if (H?.fam === 'tube' && name === 'shellEnd' && D.empty) { k = 'end'; make = efcRlAutoShotgunEnd; }
  if (!make) return null;
  const key = m.model + ':' + k; let T = EFC_RELOADS.cache.get(key);
  if (!T) { EFC_RELOADS.cache.set(key, (T = make())); T.hook = []; for (const a of ['lh', 'rh']) for (const r of T[a] || []) if (r[4] === 7) { T.hook.push([r, r[1], r[2], r[3]]); r[4] = 0; } }
  return T;
}
const efcReloadChoreoBase = vmChoreo;
// eslint-disable-next-line no-global-assign
vmChoreo = function (name, tFrac, D, def, m) {
  const T = efcReloadTable(name, D, def, m), X = EFC_GUNWORK_STATE; X.T = T;
  if (!T) return efcReloadChoreoBase(name, tFrac, D, def, m);
  // the engine picks its table by name: ours stands in for the inspection's, for this call
  const fam = def.rig || def.fam, keepR = RELOAD[fam], keepS = RELOAD.shotgun;
  let go;
  if (name === 'inspect') {
    const keep = Object.assign({}, INSPECT_LONG); Object.assign(INSPECT_LONG, T);
    try { go = efcReloadChoreoBase(name, tFrac, D, { fam: 'rifle', id: def.id, rig: def.rig }, m); } finally { for (const k of Object.keys(INSPECT_LONG)) delete INSPECT_LONG[k]; Object.assign(INSPECT_LONG, keep); }
  } else if (name === 'reload') {
    RELOAD[fam] = { norm: T, empty: T };
    try { go = efcReloadChoreoBase(name, tFrac, D, def, m); } finally { RELOAD[fam] = keepR; }
  } else {
    RELOAD.shotgun = { [name]: T, shellEndQuick: T };
    try { go = efcReloadChoreoBase(name, tFrac, D, def, m); } finally { RELOAD.shotgun = keepS; }
  }
  VM.rlT = T; // the hands read it later this frame
  const ts = VM.rlS, H = EFC_GUNWORK[m.model], run = H?.run || 0, c = T.charge ? keyM(T.charge, ts)[0] * run : 0;
  if (T.charge) { if (m.efcCharge) m.efcCharge.position.z = c; if (H.fam === 'clip' && m.efcCheckHandle) m.efcCheckHandle.position.z = c; }
  if (T.drum && m.efcDrum) { const u = keyM(T.drum, ts)[0]; m.efcDrum.position.set(-0.03 * u, -0.004 * u, 0); }
  if (H?.at) for (const [r, x, y, z] of T.hook) { r[1] = x + H.at[0]; r[2] = y + H.at[1]; r[3] = z + H.at[2] + c; }
  return go;
};
/* The frame a hand is in: ours take the slot the engine keeps for the pistol slide, for as long as they are used */
const efcReloadLeftBase = vmLeftHand, efcReloadRightBase = vmRightHand;
const _efcHandQ = new THREE.Quaternion(), _efcHandX = new V3(1, 0, 0);
// eslint-disable-next-line no-global-assign
vmLeftHand = function (m, toGun) {
  const h = efcReloadLeftBase(m, toGun), T = VM.rlT; HAND_FRAMES.Lr = EFC_RELOADS.Lr;
  if (!h || !T?.efc) return h;
  if (h.frame > 1) { HAND_FRAMES.Lr = EFC_HAND_FRAMES[h.frame]; h.frame = 1; return h; }
  const a = !h.frame && T.tilt ? keyM(T.tilt, VM.rlS)[0] : 0;
  if (Math.abs(a) > 1e-3) {
    const F = Object.assign(EFC_RELOADS.frame, HAND_FRAMES.Lp, { q: EFC_RELOADS.frame.q, off: HAND_FRAMES.Lp.off });
    F.q.copy(_efcHandQ.setFromAxisAngle(_efcHandX, a)).multiply(HAND_FRAMES.Lp.q); HAND_FRAMES.Lr = F; h.frame = 1;
  }
  return h;
};
// eslint-disable-next-line no-global-assign
vmRightHand = function (m) { const h = efcReloadRightBase(m); HAND_FRAMES.Rb = VM.rlT?.efc ? EFC_RIGHT_HOOK : EFC_RELOADS.Rb; return h; };
