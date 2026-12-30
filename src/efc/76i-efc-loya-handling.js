/* How each gun is held and worked in first person (Vincent, 21 Dec 2026, ROADMAP S62: "proper animations on all the guns"; settles V1 and V2).
   - EFC_GUNWORK: one line per gun: how its magazine goes in, where its charging handle is, how it is made ready again.
   - Reloads are built from that line (76j-efc-loya-reloads.js) and play through the engine's own choreography player (06d-reload.js):
     same clock, same events and sounds, and the gun's own reload times are unchanged.
   - Charging handles and bolts are cut out of the gun's mesh, so the hand really pulls them, and they run back when the gun fires.
   - Resting poses: the 10 Dec angles belong to the AKs only (V1); every other gun has its earlier pose back. While an AK is
     reloaded, inspected or its magazine checked, it eases back to that shared framing, which covers less of the screen (V2). */

/* fam: mag (straight up), rock (front lug first, then rolled back into place), top (magazine above the gun), grip (magazine in the pistol grip),
   tube, clip (SKS), stripper (bolt action fed from a clip above the receiver), drum (revolver)
   ready: catch (palm on the bolt catch), right (right hand on a handle on the right), left (left hand on a handle on the left), slap (HK:
   handle pulled back first, slapped down last), over (left hand on a handle on top)
   mag: the box a magazine is cut from, where the model has none; scoped: a long optic or a tall magazine in the way; heavy: slower hands
   pose: how the gun is held up while its magazine is out, in place of its family's (EFC_RL_POSE, 76j): a bullpup is held further forward
   at: the handle, gun metres; box: half sizes of the piece of mesh that moves with it; run: how far it travels; auto: it runs back at each shot */
const EFC_GUNWORK = {
  m4: { fam: 'mag', ready: 'catch' }, m16: { fam: 'mag', ready: 'catch' }, m4a1lp: { fam: 'mag', ready: 'catch' }, qhb: { fam: 'mag', ready: 'catch' },
  spear: { fam: 'mag', ready: 'catch' }, spearretro: { fam: 'mag', ready: 'catch' }, mp7: { fam: 'grip', ready: 'catch', pose: [-0.1, 0.03, -0.16, 0.34, 0.22, -0.46] },
  bren805: { fam: 'mag', ready: 'left', at: [-0.036, 0.064, -0.128], box: [0.03, 0.007, 0.006], run: 0.06, auto: true },
  ia2: { fam: 'mag', ready: 'left', at: [-0.026, 0.031, -0.066], box: [0.012, 0.013, 0.013], run: 0.06, auto: true },
  scarh: { fam: 'mag', ready: 'left', at: [-0.036, 0.047, -0.29], run: 0.07 },
  vector: { fam: 'mag', ready: 'left', at: [-0.028, 0.026, -0.262], box: [0.006, 0.006, 0.04], run: 0.05 },
  stg44: { fam: 'mag', ready: 'left', at: [-0.034, 0.0666, -0.089], run: 0.07, auto: true }, // its bolt is a piece of the file (18k); reloads of its own: 76k
  mp5: { fam: 'mag', ready: 'slap', at: [-0.028, 0.07, -0.3], box: [0.008, 0.009, 0.009], run: 0.06 },
  ump45: { fam: 'mag', ready: 'slap', at: [-0.03, 0.058, -0.265], run: 0.06 },
  g3: { fam: 'rock', ready: 'slap', at: [-0.022, 0.07, -0.245], run: 0.07 },
  g3m: { fam: 'rock', ready: 'slap', at: [-0.026, 0.067, -0.33], run: 0.07 },
  famas: { fam: 'mag', ready: 'over', at: [0, 0.066, -0.075], run: 0.05, pose: [-0.1, 0.045, -0.2, 0.3, 0.3, -0.5] },
  aa12: { fam: 'mag', ready: 'over', at: [0, 0.088, -0.205], run: 0.06, pose: [-0.09, 0, -0.1, 0.28, 0.24, -0.48] },
  ak47: { fam: 'rock', ready: 'right', at: [0.04, 0.079, 0.022], box: [0.022, 0.012, 0.022], run: 0.075, auto: true },
  ak74m: { fam: 'rock', ready: 'right', at: [0.04, 0.079, 0.022], box: [0.022, 0.012, 0.022], run: 0.075, auto: true },
  ak15k: { fam: 'rock', ready: 'right', at: [0.034, 0.086, -0.07], box: [0.022, 0.012, 0.022], run: 0.075, auto: true },
  draco: { fam: 'rock', ready: 'right', at: [0.0431, 0.086, -0.07], box: [0.022, 0.012, 0.022], run: 0.075, auto: true }, // the AK-15K's receiver, on its centre line (18l)
  sak21: { fam: 'rock', ready: 'right', at: [0.038, 0.058, -0.155], run: 0.07, auto: true }, // its bolt is a piece of the file (18m)
  pkm: { fam: 'mag', ready: 'right', at: [0.044, 0.0288, -0.092], run: 0.1, heavy: true }, // its handle is a piece of the file and stays forward when it fires (18n); a reload of its own: 76l
  rpk: { fam: 'rock', ready: 'right', at: [0.044, 0.103, 0.055], box: [0.022, 0.012, 0.022], run: 0.075, auto: true },
  rpkc: { fam: 'rock', ready: 'right', at: [0.034, 0.103, 0.055], box: [0.022, 0.012, 0.022], run: 0.075, auto: true },
  pp19: { fam: 'rock', ready: 'right', at: [0.035, 0.0565, -0.048], box: [0.016, 0.0055, 0.006], run: 0.06, auto: true },
  vz58a: { fam: 'rock', ready: 'right', at: [0.034, 0.046, -0.132], box: [0.026, 0.011, 0.009], run: 0.06, auto: true },
  vz58b: { fam: 'rock', ready: 'right', at: [0.028, 0.056, -0.098], box: [0.022, 0.01, 0.008], run: 0.06, auto: true },
  svd: { fam: 'rock', ready: 'right', at: [0.036, 0.041, -0.12], box: [0.022, 0.009, 0.009], run: 0.07, auto: true, scoped: true },
  mk14: { fam: 'rock', ready: 'right', at: [0.036, 0.053, 0.08], box: [0.014, 0.01, 0.022], run: 0.05, auto: true },
  m82: { fam: 'rock', ready: 'right', at: [0.046, 0.03, -0.05], box: [0.016, 0.012, 0.012], run: 0.07, auto: true, heavy: true, scoped: true },
  ppsh41: { fam: 'mag', ready: 'right', at: [0.036, 0.084, -0.038], box: [0.024, 0.009, 0.009], run: 0.05, auto: true },
  chauchat: { mag: { at: [-0.007, -0.035, -0.045], half: [0.05, 0.073, 0.15] }, fam: 'rock', ready: 'right', at: [0.034, 0.014, 0.096], box: [0.024, 0.014, 0.016], run: 0.07, auto: true, heavy: true },
  bren: { fam: 'top', ready: 'right', at: [0.04, -0.058, 0.15], box: [0.022, 0.012, 0.014], run: 0.07, scoped: true },
  m1014: { fam: 'tube', ready: 'right', at: [0.03, 0.033, -0.13], run: 0.06 },
  sks: { fam: 'clip', ready: 'right', at: [0.038, 0.05, -0.06], run: 0.036 }, // its handle is the model's own (info.efcCheckHandle)
  revolver: { fam: 'drum', ready: 'none' },
  mosin: { fam: 'stripper', ready: 'none' }, // turning bolt, five rounds from a clip or one at a time (info.boltHome, boltKnob, magHome)
};
const EFC_GUNWORK_SKS_BOX = { ...EFC_GUNWORK.sks, fam: 'rock' }; // the SKS with its detachable magazine (18i)
const EFC_GUNWORK_BY_KIND = { rifle: { fam: 'mag', ready: 'catch' }, smg: { fam: 'mag', ready: 'catch' } };
const EFC_GUNWORK_STATE = { shot: 0, T: null };

/* The line for a mounted gun. Null: the engine's own table is right for it (pistols, the L96, the pump shotguns) */
function efcHandlingOf(m) { return m ? (m.model === 'sks' && !m.tubeFed && EFC_GUNWORK_SKS_BOX) || EFC_GUNWORK[m.model] || (m.tubeFed ? null : EFC_GUNWORK_BY_KIND[m.kind]) || null : null; }

/* ---------- Moving parts ---------- */
/* Takes the triangles that lie inside a box (gun space) out of the gun's meshes and gives them back as one group that can slide.
   Runs before the parts are merged (vmGunModel): bakeRig keeps a group with its own children as a moving bone. */
function efcHandlingCut(m, at, half, minX = 0) {
  const g = m.group, group = new THREE.Group(), v = new V3(), M = new THREE.Matrix4(), inv = new THREE.Matrix4();
  g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert();
  const cuts = [];
  g.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || Array.isArray(o.material) || !o.geometry.attributes.position) return;
    for (let p = o; p && p !== g; p = p.parent) if (p === m.mag || p === m.muzzle || p === m.pump || p === m.slide || m.keep?.includes(p)) return;
    M.multiplyMatrices(inv, o.matrixWorld);
    const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, inside = [], rest = [];
    const ok = new Uint8Array(P.count);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(M);
      ok[i] = Math.abs(v.x - at[0]) <= half[0] && Math.abs(v.y - at[1]) <= half[1] && Math.abs(v.z - at[2]) <= half[2] && Math.abs(v.x) >= minX ? 1 : 0;
    }
    for (let i = 0; i < n; i += 3) {
      const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2;
      (ok[a] && ok[b] && ok[c] ? inside : rest).push(a, b, c);
    }
    if (inside.length) cuts.push([o, inside, rest, M.clone()]);
  });
  for (const [o, inside, rest, T] of cuts) {
    const part = o.geometry.clone(); part.setIndex(inside);
    const moved = new THREE.Mesh(efcHandlingCompact(part).applyMatrix4(T), o.material);
    moved.castShadow = o.castShadow; moved.receiveShadow = o.receiveShadow; group.add(moved);
    if (rest.length) { const left = o.geometry.clone(); left.setIndex(rest); o.geometry = left; } else o.visible = false;
  }
  if (!group.children.length) return null;
  g.add(group);
  return group;
}
/* Only the vertices a part uses */
function efcHandlingCompact(g) {
  const I = g.index, map = new Map(), order = [], idx = [];
  for (let i = 0; i < I.count; i++) { const a = I.getX(i); if (!map.has(a)) { map.set(a, order.length); order.push(a); } idx.push(map.get(a)); }
  const out = new THREE.BufferGeometry();
  for (const k of Object.keys(g.attributes)) {
    const A = g.attributes[k], s = A.itemSize, arr = new Float32Array(order.length * s), get = ['getX', 'getY', 'getZ', 'getW'];
    order.forEach((a, i) => { for (let j = 0; j < s; j++) arr[i * s + j] = A[get[j]](a); });
    out.setAttribute(k, new THREE.BufferAttribute(arr, s));
  }
  out.setIndex(idx);
  return out;
}
/* A magazine that the model draws as part of the gun (the Chauchat's half moon): cut out, and made the gun's magazine */
function efcHandlingMagazine(m, box) {
  const cut = efcHandlingCut(m, box.at, box.half);
  if (!cut) return;
  m.group.remove(cut);
  const parts = cut.children.map((c) => [c.geometry.translate(-m.magHome.x, -m.magHome.y, -m.magHome.z), c.material]), own = m.buildMag;
  const add = (parent) => { for (const [g, mat] of parts) parent.add(new THREE.Mesh(g, mat)); };
  m.buildMag = (parent) => { own?.(parent); add(parent); };
  add(m.mag);
}
/* The M4A1's magazine was cut out of a mesh merged with the rifle, triangle by triangle: above the well only spikes of its sides were left, and
   the hand carried those. Cut level at the well's mouth, with a plain body above it (cut, top: heights in the magazine's frame, m) */
const EFC_MAG_LEVEL = { m4a1lp: { cut: -0.032, top: 0.022 } };
const efcMagLevelBase = efcGlbGunBuild;
// eslint-disable-next-line no-global-assign
efcGlbGunBuild = function (id, c) {
  const L = EFC_MAG_LEVEL[id], P = EFC_GLBGUN.parts[id];
  if (L && P && !L.done) { L.done = true; P.mag = P.mag.map((p) => Object.assign({}, p, { geo: efcMagLevel(p.geo, L) })); }
  return efcMagLevelBase(id, c);
};
function efcMagLevel(geo, { cut, top }) {
  const g = geo.index ? geo.toNonIndexed() : geo, names = Object.keys(g.attributes), A = names.map((k) => g.attributes[k]), out = names.map(() => []), P = g.attributes.position, box = new THREE.Box3(), v = new V3();
  const at = (i) => A.map((a) => Array.from({ length: a.itemSize }, (_, j) => a.array[i * a.itemSize + j])), py = names.indexOf('position');
  for (let t = 0; t < P.count; t += 3) {
    const T = [at(t), at(t + 1), at(t + 2)], poly = [];
    for (let i = 0; i < 3; i++) {
      const a = T[i], b = T[(i + 1) % 3], ya = a[py][1] - cut, yb = b[py][1] - cut;
      if (ya <= 0) poly.push(a);
      if (ya * yb < 0) { const k = ya / (ya - yb); poly.push(a.map((q, n) => q.map((x, j) => x + (b[n][j] - x) * k))); }
    }
    for (let i = 2; i < poly.length; i++) for (const q of [poly[0], poly[i - 1], poly[i]]) { q.forEach((x, n) => out[n].push(...x)); if (q[py][1] > cut - 0.012) box.expandByPoint(v.fromArray(q[py])); }
  }
  const body = new THREE.BoxGeometry(box.max.x - box.min.x - 0.0006, top - cut + 0.002, box.max.z - box.min.z - 0.0006).toNonIndexed(), n = body.attributes.position.count;
  body.translate((box.min.x + box.max.x) / 2, (top + cut) / 2 - 0.001, (box.min.z + box.max.z) / 2);
  names.forEach((k, i) => { const size = A[i].itemSize, b = body.attributes[k]; for (let j = 0; j < n * size; j++) out[i].push(b && b.itemSize === size ? b.array[j] : k === 'color' ? 1 : 0); });
  const r = new THREE.BufferGeometry(); names.forEach((k, i) => r.setAttribute(k, new THREE.Float32BufferAttribute(out[i], A[i].itemSize))); return r;
}
/* Six rounds in a holder, for the revolver */
function efcHandlingSpeedloader(parent) {
  const M = gunMaterials(), y = -0.092, z = 0.018;
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * TAU, x = Math.cos(a) * 0.012, h = y + Math.sin(a) * 0.012;
    const round = new THREE.Mesh(G_CYL, M.brass); round.position.set(x, h, z - 0.022); round.rotation.x = Math.PI / 2; round.scale.set(0.0042, 0.03, 0.0042); parent.add(round);
  }
  const body = new THREE.Mesh(G_CYL, M.dark); body.position.set(0, y, z); body.rotation.x = Math.PI / 2; body.scale.set(0.018, 0.016, 0.018); parent.add(body);
  const knob = new THREE.Mesh(G_CYL, M.metal); knob.position.set(0, y, z + 0.014); knob.rotation.x = Math.PI / 2; knob.scale.set(0.008, 0.014, 0.008); parent.add(knob);
}
// eslint-disable-next-line no-global-assign
vmGunModel = function (key) {
  const m = buildGunModel(key), H = EFC_GUNWORK[m.model];
  try {
    if (H?.box) m.efcCharge = efcHandlingCut(m, H.at, H.box, H.at[0] ? 0.012 : 0);
    if (H?.mag) efcHandlingMagazine(m, H.mag);
    if (H?.mag) efcHandlingMagazine(m, H.mag);
    if (H?.fam === 'top') m.magGrip = new V3(0, 0.055, 0.015);
    if (H?.fam === 'drum') { m.efcDrum = efcHandlingCut(m, [0, 0.0345, -0.022], [0.022, 0.022, 0.024]); m.buildMag = efcHandlingSpeedloader; }
  } catch (e) { console.warn('[handling]', key, e); }
  bakeRig(m.group, { keep: m.keep });
  return m;
};

/* ---------- Resting poses ---------- */
const EFC_HOLD = {
  // V1: the poses from before 10 Dec, for every long gun but the AKs
  hip: { rifle: [0.13, -0.15, -0.28, 0.07, 0.12, -0.04], smg: [0.13, -0.14, -0.28, 0.06, 0.12, -0.04], sniper: [0.14, -0.16, -0.26, 0.015, 0.08, -0.02], shotgun: [0.13, -0.144, -0.27, 0.02, 0.09, -0.03] },
  fov: 58,
  arm: { L: [-0.3, -0.14, -0.02], poleL: [-0.04, -0.3, -0.14], LA: [-0.3, -0.14, -0.02], poleLA: [0, -0.3, -0.12] },
  // the AKs keep the 10 Dec angles at the hip and when shooting
  ak: { hip: VM_HIP.rifle.slice(), fov: VM.fovHip, arm: { L: VM_BODY.L.toArray(), poleL: VM_BODY.poleL.toArray(), LA: VM_BODY.LA.toArray(), poleLA: VM_BODY.poleLA.toArray() } },
  k: 0, m: null, // 0 the AK's own framing, 1 the shared one
};
for (const k in EFC_HOLD.hip) VM_HIP[k] = EFC_HOLD.hip[k].slice();
for (const k in EFC_HOLD.arm) VM_BODY[k].fromArray(EFC_HOLD.arm[k]);
VM.fovHip = EFC_HOLD.fov;

/* The gun is moved so that its pistol grip falls where the reference gun's is. The reference 'ak47' of the vz. 58s and the StG 44 is the
   engine's AK: since the AKMS took that name (18g) they were measured on its grip, 16 cm further back, and hung in front of the lens. */
const efcPartisanViewGripBase = efcPartisanViewGrip;
// eslint-disable-next-line no-global-assign
efcPartisanViewGrip = function (info, template) {
  info.efcAk = template === 'ak47engine';
  if (template === 'ak47' && GUN_MODELS.ak47engine) template = 'ak47engine';
  const keep = VM_HIP.rifle;
  if (info.efcAk && info.kind === 'rifle') VM_HIP.rifle = EFC_HOLD.ak.hip;
  try { efcPartisanViewGripBase(info, template); } finally { VM_HIP.rifle = keep; }
};

const efcHandlingFovBase = vmFovAt;
// eslint-disable-next-line no-global-assign
vmFovAt = function (base, ads) { return efcHandlingFovBase(VM.cur?.efcAk ? lerp(EFC_HOLD.ak.fov, base, smoothstep(0, 1, EFC_HOLD.k)) : base, ads); };

const efcHandlingUpdateBase = updateViewmodel;
const _efcHoldHip = [0, 0, 0, 0, 0, 0], _efcHoldArm = { L: new V3(), poleL: new V3(), LA: new V3(), poleLA: new V3() };
// eslint-disable-next-line no-global-assign
updateViewmodel = function (dt, S) {
  const m = VM.cur, H = EFC_HOLD, X = EFC_GUNWORK_STATE;
  X.dt = dt; X.shot = Math.max(0, X.shot - dt / 0.09);
  if (m) {
    const run = EFC_GUNWORK[m.model]?.run || 0;
    if (m.efcCharge) m.efcCharge.position.z = EFC_GUNWORK[m.model].auto ? run * 0.8 * Math.sin(Math.PI * X.shot) : 0;
    if (m.efcDrum) { m.efcDrum.position.set(0, 0, 0); m.efcDrum.rotation.z = 0; }
  }
  if (!m?.efcAk) return efcHandlingUpdateBase(dt, S);
  if (H.m !== m) { H.m = m; H.k = 0; }
  const busy = VM.action && (VM_FAR_ACTIONS.has(VM.action) || (VM.action === 'raidCheck' && VM.actionData?.magazine)) && VM.actionDur - VM.actionT > 0.35;
  H.k = damp(H.k, busy ? 1 : 0, 7, dt);
  const k = smoothstep(0, 1, H.k), shared = VM_HIP.rifle, keep = {};
  for (let i = 0; i < 6; i++) _efcHoldHip[i] = lerp(H.ak.hip[i], shared[i], k);
  for (const a in _efcHoldArm) { keep[a] = VM_BODY[a]; _efcHoldArm[a].fromArray(H.ak.arm[a]).lerp(keep[a], k); VM_BODY[a] = _efcHoldArm[a]; }
  VM_HIP.rifle = _efcHoldHip;
  try { return efcHandlingUpdateBase(dt, S); } finally { VM_HIP.rifle = shared; Object.assign(VM_BODY, keep); }
};
const efcHandlingKickBase = vmKick;
// eslint-disable-next-line no-global-assign
vmKick = function (def, ads) { EFC_GUNWORK_STATE.shot = 1; return efcHandlingKickBase(def, ads); };

/* ---------- Fingers that are never quite still ----------
   Added on top of the pose each frame, first-person hands only:
   - the trigger finger rests along the receiver until the gun is aimed or fired, and comes back a moment after;
   - the support hand re-seats its fingers one after the other every few seconds, and both hands tighten under recoil. */
const EFC_FINGERS = { idx: 1, still: 0, next: 5, wave: -1, squeeze: 0, on: true };
function efcFingersStep(dt) {
  const F = EFC_FINGERS, firing = VM.trig > 0.05 || EFC_GUNWORK_STATE.shot > 0;
  F.still = firing || VM.ads > 0.15 ? 0 : F.still + dt;
  F.idx = damp(F.idx, F.still > 0.7 && VM.sprK < 0.9 ? 1 : 0, F.still > 0 ? 7 : 22, dt);
  F.squeeze = damp(F.squeeze, EFC_GUNWORK_STATE.shot > 0 ? 1 : 0, 18, dt);
  if (F.wave >= 0) { F.wave += dt; if (F.wave > 0.9) { F.wave = -1; F.next = 5 + Math.random() * 7; } } else if (!VM.action && VM.ads < 0.1) { F.next -= dt; if (F.next <= 0) F.wave = 0; }
}
const efcFingersPlaceBase = placeHands;
// eslint-disable-next-line no-global-assign
placeHands = function (m, gR, gL) { efcFingersStep(VM.handDt || 0); return efcFingersPlaceBase(m, gR, gL); };
const efcFingersApplyBase = handApply;
// eslint-disable-next-line no-global-assign
handApply = function (u) {
  efcFingersApplyBase(u);
  const A = VM.arms, F = EFC_FINGERS;
  if (!A || !F.on || !u.gName) return; // only while it holds something
  if (u === A.R.hand.userData) {
    const f = u.fingers[0], k = u.gName === 'trigger' || u.gName === 'ptrig' ? F.idx * (1 - u.cur.trig) : 0;
    const r = u.G?.rest; // laid on the side of the receiver, gun by gun (76k)
    f.base.rotation.x = lerp(f.base.rotation.x, r ? -r.a[0] : 0.02, k); f.base.rotation.y += lerp(u.G?.up || 0, r ? r.y : 0.1, k); f.mid.rotation.x = lerp(f.mid.rotation.x, r ? -r.a[1] : -0.12, k); f.tip.rotation.x = lerp(f.tip.rotation.x, r ? -r.a[2] : -0.1, k);
  } else if (u === A.L.hand.userData) {
    for (let i = 0; i < 4; i++) {
      const f = u.fingers[i], w = F.wave < 0 ? 0 : Math.sin(Math.PI * clamp((F.wave - (3 - i) * 0.12) / 0.45, 0, 1));
      f.base.rotation.x += 0.34 * w - 0.05 * F.squeeze; f.mid.rotation.x += 0.16 * w - 0.05 * F.squeeze;
    }
  }
};
