/* The PKM's own reload (18n), in the table format of 76j and played by it: the feed cover swings up, the old box comes off, a full one with
   its belt goes on, the belt is laid in the tray and the cover is slapped shut. After an empty box the right hand also hauls the handle back.
   All the time: the belt climbs one round with every shot, and an empty box has no belt. */
const EFC_PKM_WORK = EFC_GUNWORK.pkm;
const EFC_PKM_POSE = [-0.05, -0.02, -0.01, 0.16, 0.2, -0.3], EFC_PKM_OPEN = 1.12; // the gun while it is worked on; how far the cover opens (rad)
/* Where the hand takes the cover, gun metres, with the cover open by k. It lifts it a third of the way and lets it swing: followed further
   up, the arm would fill the view */
function efcPkmLatch(k) { const p = EFC_PKM.pivots.cover || [0, 0.067, -0.21], a = k * EFC_PKM_OPEN, y = 0.018, z = 0.2; return [0, p[1] + y * Math.cos(a) + z * Math.sin(a), p[2] - y * Math.sin(a) + z * Math.cos(a)]; }

function efcPkmReload(empty) {
  const P = EFC_PKM_POSE, G = (t, d, k) => efcRlGun(t, P, d, k), at = (t, k, d, pose) => { const L = efcPkmLatch(k); return [t, L[0] + d[0], L[1] + d[1], L[2] + d[2], 0, 1, pose, 0, 3]; };
  const s = 2.12, l = s + 0.32, d = l + 0.62; // the new box is on; the belt is laid; the cover comes down
  const T = { efc: true, ev: [[0.02, 'leve'], [0.3, 'boltsnd'], [0.86, 'magout'], [empty ? 1.1 : 1.24, empty ? 'drop' : 'efcStow'], [1.42, 'spare'], [s, 'insert'], [l + 0.2, 'draw'], [d + 0.13, 'catch']],
    gun: [[0, 0, 0, 0, 0, 0, 0], G(0.24, [0, 0, 0, 0.04, 0, 0]), G(0.36), G(0.56, [0, -0.01, 0, -0.03, 0, 0.03]), G(0.8), G(0.92, [0.003, -0.012, 0, -0.04, 0, 0.04]), G(1.15, [-0.002, 0.006, 0, 0.02, 0.01, -0.03]), G(1.6, [-0.004, 0, 0.004, 0, 0.03, -0.03]),
      G(s - 0.1), G(s + 0.01, [0.003, 0.016, 0.004, 0.05, 0, 0.03]), G(s + 0.12), G(l + 0.3, [0, -0.004, 0, 0.02, -0.02, 0.06]), G(d), G(d + 0.14, [0, -0.02, 0, -0.055, 0, 0.02]), G(d + 0.24)],
    lh: [[0, 0, 0, 0, 3, 0, 0, 0], [0.08, -0.01, 0, 0.02, 3, 0.15, 3, 0], at(0.24, 0, [-0.03, 0.03, 0.02], 3), at(0.32, 0, [0, 0.006, 0.004], 5), at(0.42, 0.33, [-0.002, 0.002, 0.004], 5), [0.5, -0.05, 0.12, -0.01, 0, 1, 3, 0, 3], [0.62, -0.075, 0.03, -0.06, 0, 0.9, 3, 0, 3],
      [0.74, -0.03, 0, 0.004, 1, 0.9, 3, 0], [0.82, 0, 0, 0, 1, 1, 2, 0], [0.86, 0, 0, 0, 1, 1, 2, 1], [0.98, -0.004, -0.06, 0, 1, 1, 2, 1], [1.08, -0.04, -0.14, 0.005, 1, 1, 2, 1]],
    tilt: [[0, 0], [s, 0]], cover: [[0, 0], [0.33, 0], [0.42, 0.33], [0.56, 1.03], [0.64, 0.98], [0.72, 1], [d - 0.03, 1], [d + 0.06, 0.6], [d + 0.13, 0], [d + 1, 0]] };
  T.lh.push(...(empty ? [[1.12, -0.07, -0.17, 0.01, 1, 1, 3, 0], [1.34, -0.19, -0.38, -0.17, 2, 0.85, 3, 0]] : [[1.2, -0.19, -0.42, -0.14, 2, 1, 2, 1], [1.26, -0.2, -0.43, -0.13, 2, 1, 3, 0]]),
    [1.44, -0.2, -0.42, -0.15, 2, 1, 2, 2], [1.72, -0.12, -0.25, -0.24, 2, 1, 2, 2], [s - 0.2, -0.014, -0.11, -0.012, 1, 1, 2, 2], [s - 0.08, 0, -0.045, -0.002, 1, 1, 2, 2], [s, 0, 0, 0, 1, 1, 2, 2], [s + 0.015, 0, 0, 0, 1, 1, 2, 0], [s + 0.09, -0.03, 0.01, 0.006, 1, 1, 3, 0]);
  // the belt: fingers over the tray from the left, pressed down and in
  T.lh.push([l, -0.03, 0.12, -0.13, 0, 1, 5, 0, 3], [l + 0.14, 0.022, 0.084, -0.15, 0, 1, 5, 0, 3], [l + 0.24, 0.014, 0.074, -0.15, 0, 1, 5, 0, 3], [l + 0.34, -0.03, 0.12, -0.12, 0, 1, 3, 0, 3]);
  T.lh.push([d - 0.1, -0.05, 0.14, -0.1, 0, 1, 3, 0, 3], [d - 0.02, -0.03, 0.17, -0.09, 0, 1, 4, 0, 3], at(d + 0.07, 0.4, [-0.012, 0.024, -0.01], 4), at(d + 0.13, 0, [0, 0.02, -0.02], 4), at(d + 0.2, 0, [-0.01, 0.02, -0.02], 4), at(d + 0.28, 0, [-0.05, 0.03, -0.05], 3));
  if (empty) {
    T.lh.push([d + 0.46, 0, 0.004, 0.02, 3, 0.2, 3, 0], [d + 0.56, 0, 0, 0, 3, 0, 0, 0]);
    const t = efcRlRackRight(T, d + 0.42, true);
    efcRlHome(T, t + 0.02, false); T.lh.push([T.dur, 0, 0, 0, 3, 0, 0, 0]);
  } else efcRlHome(T, d + 0.3);
  return efcRlSorted(T);
}
const efcPkmTableBase = efcRlTable;
/* eslint-disable no-global-assign, no-func-assign */
efcRlTable = function (H, empty) { return H === EFC_PKM_WORK ? efcPkmReload(empty) : efcPkmTableBase(H, empty); };

/* ---------- Cover, belt and trigger ---------- */
const EFC_PKM_STATE = { n: 0, run: 0 };
const efcPkmUpdateBase = updateViewmodel;
updateViewmodel = function (dt, S) {
  const out = efcPkmUpdateBase(dt, S), m = VM.cur, P = m && m.efcPkm; if (!P) return out;
  const w = curW(), T = VM.rlT?.efc ? VM.rlT : null, X = EFC_PKM_STATE, n = w?.def?.model === 'pkm' ? w.mag : 0;
  P.trigger.rotation.x = -0.28 * clamp(VM.trig, 0, 1);
  P.cover.rotation.x = T?.cover ? -EFC_PKM_OPEN * keyM(T.cover, VM.rlS)[0] : 0;
  if (n < X.n) X.run = 1; X.n = n; X.run = Math.max(0, X.run - dt / 0.07);
  // with the box, wherever the hand takes it; up by one round after a shot, when the next one is where the last one was
  const fresh = m.spare?.visible, box = fresh ? m.spare : m.mag;
  P.belt.visible = box.visible && (n > 0 || fresh || !!(T?.cover && VM.rlS > 1.4));
  P.belt.quaternion.copy(box.quaternion); P.belt.position.copy(box.position); if (X.run > 0) P.belt.position.y += EFC_PKM.pitch * (1 - X.run);
  return out;
};
