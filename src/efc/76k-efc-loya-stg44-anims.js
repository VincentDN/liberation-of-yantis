/* The StG 44's own animations (Vincent, 22 Dec 2026: "with proper animations"), in the table format of 76j and played by it.
   - Tactical reload: thumb on the magazine catch, the used magazine drawn out along its curve and kept (it goes down into the pouch), a full
     one brought up, seated and slapped home.
   - Empty reload: the magazine drops free, the new one goes straight in, then the left hand takes the cocking handle on the left side,
     hauls the bolt all the way back and lets it fly.
   - Inspection: the left side, then the right with the bolt eased back until the next round shows in the port, then home.
   - All the time: the bolt and its handle run back and forth with every shot, the trigger follows the finger, the selector lever turns to
     the mode it is in and the catch goes in under the thumb. */
const EFC_STG44_WORK = EFC_GUNWORK.stg44;
const EFC_STG44_POSE = [-0.068, 0.02, 0.02, 0.27, 0.24, -0.5]; // the magazine well turned to the free hand, the sights still low and right
const EFC_STG44_PULL = [0.0, -0.018, -0.055, 0.1, 0.13, -0.36]; // for the handle: less rolled, the left flank and the ejection port side clear
const EFC_STG44_KNOB = [-0.017, -0.006, 0]; // where the hand is taken from the knob: fingers and thumb round it, not over the receiver
const EFC_STG44_INSPECT = 4.4; // seconds

function efcStg44Reload(empty) {
  const P = EFC_STG44_POSE, G = (t, d, k) => efcRlGun(t, P, d, k);
  const T = { efc: true, tilt: [[0, 0]], ev: [[0.02, 'leve']],
    gun: [[0, 0, 0, 0, 0, 0, 0], G(0.17, [0.004, 0.008, 0, 0.05, 0, 0.05]), G(0.28)],
    // off the handguard, down the flank of the well: the thumb finds the catch as the palm closes on the magazine
    lh: [[0, 0, 0, 0, 3, 0, 0, 0], [0.05, -0.004, -0.006, 0.014, 3, 0.1, 3, 0], [0.16, -0.036, 0.03, 0.004, 1, 0.85, 3, 0], [0.23, -0.004, 0.012, 0.002, 1, 1, 1, 0], [0.28, 0, 0, 0, 1, 1, 2, 0]] };
  T.press = [0.2, 0.27, empty ? 0.36 : 0.42, empty ? 0.44 : 0.52]; // the catch: going in, in, out again
  let s; // when the new magazine is locked
  if (empty) {
    // let go of at once and thrown clear with a twist of the gun, the hand already on its way to the belt
    T.gun.push(G(0.35, [0.01, -0.02, 0, -0.09, 0, 0.13]), G(0.47, [-0.004, 0.008, 0, 0.05, 0.01, -0.06]), G(0.78, [-0.004, 0.003, 0.004, 0.01, 0.03, -0.03]));
    T.lh.push([0.3, 0, -0.004, 0, 1, 1, 2, 1], [0.37, -0.006, -0.07, -0.01, 1, 1, 2, 1], [0.41, -0.016, -0.11, -0.012, 1, 1, 3, 0], [0.62, -0.185, -0.37, -0.17, 2, 0.85, 3, 0], [0.7, -0.2, -0.4, -0.15, 2, 1, 2, 2], [0.84, -0.13, -0.23, -0.245, 2, 1, 2, 2]);
    T.tilt.push([0.3, 0], [0.42, 0.14], [0.66, 0]);
    T.ev.push([0.29, 'magout'], [0.4, 'drop'], [0.68, 'spare']); s = 1.14;
  } else {
    // drawn down and forward along its own curve, then carried away
    T.gun.push(G(0.36, [0.003, -0.012, 0, -0.045, 0, 0.05]), G(0.5, [-0.002, 0.008, 0, 0.035, 0.01, -0.03]), G(0.72, [-0.006, 0, 0.004, -0.01, 0.03, -0.03]), G(1.02, [-0.002, 0.004, 0.002, 0.02, 0.02, -0.05]));
    T.lh.push([0.32, 0, 0, 0, 1, 1, 2, 1], [0.41, 0, -0.05, -0.002, 1, 1, 2, 1], [0.5, -0.006, -0.115, -0.022, 1, 1, 2, 1], [0.6, -0.06, -0.19, -0.02, 1, 1, 2, 1], [0.8, -0.19, -0.42, -0.14, 2, 1, 2, 1], [0.86, -0.2, -0.43, -0.13, 2, 1, 3, 0], [0.96, -0.2, -0.41, -0.15, 2, 1, 2, 2],
      [1.12, -0.13, -0.23, -0.245, 2, 1, 2, 2]);
    T.tilt.push([0.32, 0], [0.5, 0.2], [0.7, 0.26], [0.9, 0]);
    T.ev.push([0.31, 'magout'], [0.85, 'efcStow'], [0.94, 'spare']); s = 1.42;
  }
  // the lips find the well, a short stop, then the push that locks it; the gun gives under it
  T.lh.push([s - 0.17, -0.012, -0.105, -0.018, 1, 1, 2, 2], [s - 0.1, 0, -0.056, -0.004, 1, 1, 2, 2], [s - 0.06, 0, -0.046, -0.002, 1, 1, 2, 2], [s, 0, 0, 0, 1, 1, 2, 2], [s + 0.015, 0, 0, 0, 1, 1, 2, 0]);
  T.tilt.push([s - 0.2, -0.22], [s - 0.08, 0.03], [s, 0], [s + 0.2, 0]);
  T.gun.push(G(s - 0.14, [0, 0, 0, 0.02, 0, 0]), G(s - 0.05, [0, -0.004, 0, -0.01, 0, 0]), G(s + 0.01, [0.003, 0.022, 0.004, 0.085, 0, 0.035]), G(s + 0.09, [0, -0.003, 0, -0.01, 0, 0]));
  T.ev.push([s + 0.005, 'insert']);
  if (!empty) {
    // the heel of the hand under it, once
    T.lh.push([s + 0.07, 0, -0.045, 0.006, 1, 1, 4, 0], [s + 0.13, 0, -0.012, 0, 1, 1, 4, 0], [s + 0.19, -0.008, -0.03, 0.006, 1, 1, 3, 0]);
    T.gun.push(G(s + 0.14, [0.001, 0.012, 0.002, 0.045, 0, 0.02]), G(s + 0.21, [0, 0, 0, 0, 0, 0]));
    efcRlHome(T, s + 0.2);
    T.allure = [[0, 1.3], [0.16, 1.5], [0.3, 1.6], [0.5, 1.7], [0.66, 1.1], [0.95, 0.95], [1.12, 1], [s - 0.1, 1.3], [s - 0.05, 2.2], [s, 2.2], [s + 0.06, 1.3], [s + 0.12, 2], [s + 0.2, 1.4], [s + 0.44, 1.2], [T.dur, 0.7]];
    return efcRlSorted(T);
  }
  // the handle: over the receiver's flank, two fingers and the thumb on the knob, back against the spring, let go of at the end
  const Q = EFC_STG44_PULL, q = (t, d, k) => efcRlGun(t, Q, d, k), a = s + 0.3, b = a + 0.13, c = b + 0.035;
  T.lh.push([s + 0.08, -0.03, 0.03, 0.01, 1, 0.9, 3, 0], [s + 0.17, -0.06, -0.002, -0.012, 7, 1, 3, 0, 2], [s + 0.25, -0.026, -0.004, -0.004, 7, 1, 3, 0, 2], [a - 0.02, ...EFC_STG44_KNOB, 7, 1, 5, 0, 2], [c, ...EFC_STG44_KNOB, 7, 1, 5, 0, 2],
    [c + 0.045, -0.036, 0.002, 0.05, 7, 1, 3, 0, 2], [c + 0.12, -0.05, -0.01, 0.03, 7, 0.8, 3, 0, 2]);
  T.charge = [[0, 0], [a, 0], [b, 1], [c, 1], [c + 0.04, 0], [c + 1, 0]];
  T.round = c; // from here on there is one in the chamber
  T.gun.push(q(s + 0.2, [0, 0.002, 0, 0.01, 0, -0.02]), q(a, [0, 0, -0.004, -0.01, 0, 0]), q(b, [0.006, 0.004, 0.026, 0.055, -0.03, 0.05]), q(c, [0.006, 0.004, 0.027, 0.055, -0.03, 0.05]), q(c + 0.05, [-0.002, -0.006, -0.016, -0.05, 0.012, -0.03]), q(c + 0.13, [0, 0, 0, 0, 0, 0]));
  T.ev.push([a + 0.02, 'boltsnd'], [c + 0.035, 'catch']);
  efcRlHome(T, c + 0.13);
  T.allure = [[0, 1.4], [0.2, 1.7], [0.42, 1.8], [0.56, 1.1], [0.72, 1], [0.86, 1.1], [s - 0.1, 1.4], [s - 0.05, 2.2], [s, 2.2], [s + 0.08, 1.3], [a - 0.03, 1.1], [a + 0.03, 1.9], [b, 1.9], [c, 1.4], [c + 0.05, 2], [c + 0.12, 1.3], [T.dur - 0.12, 1.2], [T.dur, 0.7]];
  return efcRlSorted(T);
}
function efcStg44Inspect() {
  const L = [-0.05, 0.02, 0.0, 0.2, 0.3, -0.52], R = [-0.055, -0.004, -0.03, 0.2, 0.34, 1.42]; // the left flank, then the right one with the port up to the light
  const l = (t, d) => efcRlGun(t, L, d), r = (t, d) => efcRlGun(t, R, d), K = EFC_STG44_KNOB;
  return efcRlSorted({ efc: true, dur: EFC_STG44_INSPECT, ev: [[0.02, 'draw'], [1.3, 'draw'], [2.12, 'boltsnd'], [3.02, 'catch'], [3.95, 'pret']],
    gun: [[0, 0, 0, 0, 0, 0, 0], l(0.36), l(0.52, [-0.005, 0.004, 0.004, 0.03, 0.05, -0.07]), l(1.15, [0, 0.004, 0.004, 0, -0.02, 0]),
      r(1.66), r(1.82, [0, -0.003, 0, 0.015, 0.02, 0.05]), r(2.12), r(2.34, [0.003, 0.002, 0.014, 0.03, 0.01, 0.02]), r(2.85, [0, 0.005, 0.016, 0.05, 0.04, 0.07]), r(3.04, [0, 0, 0, -0.01, -0.01, -0.02]), r(3.2),
      [3.78, 0.006, -0.008, 0, -0.035, 0.01, -0.05], [4.1, -0.001, 0.001, 0, 0.004, 0, 0.006], [EFC_STG44_INSPECT, 0, 0, 0, 0, 0, 0]],
    lh: [[0, 0, 0, 0, 3, 0, 0, 0], [0.4, 0, 0, 0, 3, 0, 0, 0], [0.8, 0, 0, 0.035, 3, 0, 0, 0], [1.3, 0, 0, 0.03, 3, 0, 0, 0], [1.62, -0.07, -0.01, -0.03, 7, 0.85, 3, 0, 2], [1.92, -0.03, -0.006, -0.005, 7, 1, 3, 0, 2], [2.04, ...K, 7, 1, 5, 0, 2],
      [3.06, ...K, 7, 1, 5, 0, 2], [3.18, -0.045, -0.006, 0.004, 7, 0.9, 3, 0, 2], [3.45, -0.012, -0.01, 0.03, 3, 0.35, 3, 0], [3.7, 0, 0, 0, 3, 0, 0, 0], [EFC_STG44_INSPECT, 0, 0, 0, 3, 0, 0, 0]],
    charge: [[0, 0], [2.1, 0], [2.36, 0.56], [2.6, 0.6], [2.84, 0.58], [3.03, 0], [EFC_STG44_INSPECT, 0]] });
}
const efcStg44TableBase = efcRlTable, efcStg44InspectBase = efcRlInspect, efcStg44StartBase = vmStartAction, efcStg44FireBase = vmFire;
/* eslint-disable no-global-assign, no-func-assign */
efcRlTable = function (H, empty) { return H === EFC_STG44_WORK ? efcStg44Reload(empty) : efcStg44TableBase(H, empty); };
efcRlInspect = function (m, H) { return m.model === 'stg44' ? efcStg44Inspect() : efcStg44InspectBase(m, H); };
vmStartAction = function (name, dur, data) { return efcStg44StartBase(name, name === 'inspect' && VM.cur?.model === 'stg44' ? EFC_STG44_INSPECT : dur, data); };
vmFire = function (ev, m, D, def) {
  if (ev === 'efcStow') { D.old = 2; sfxMech('draw'); return; } // the used magazine is in the pouch: not dropped, not in the gun
  return efcStg44FireBase(ev, m, D, def);
};

/* ---------- The small parts ---------- */
const EFC_STG44_LEVER = { semi: 0, auto: 1.05, safe: -1.05 }; // the selector lever, radians about its pin, tip towards the muzzle
const EFC_STG44_STATE = { lever: 0 };
const efcStg44UpdateBase = updateViewmodel;
updateViewmodel = function (dt, S) {
  const out = efcStg44UpdateBase(dt, S), m = VM.cur, P = m && m.efcStg; if (!P) return out;
  const w = curW(), T = VM.rlT?.efc ? VM.rlT : null, ts = VM.rlS;
  P.trigger.rotation.x = -0.3 * clamp(VM.trig, 0, 1);
  EFC_STG44_STATE.lever = damp(EFC_STG44_STATE.lever, w?.def?.model === 'stg44' ? EFC_STG44_LEVER[w.efcSafe ? 'safe' : efcFireMode(w)] ?? 0 : 0, 22, dt);
  P.selector.rotation.x = EFC_STG44_STATE.lever;
  const home = P.catch.userData.x ?? (P.catch.userData.x = P.catch.position.x);
  P.catch.position.x = home + (T?.press ? 0.0028 * env(ts, ...T.press) : 0);
  if (P.round) P.round.visible = P.charge.position.z > 0.003 && (T?.round ? ts >= T.round : (w?.mag || 0) > 0);
  return out;
};
/* eslint-enable no-global-assign, no-func-assign */
