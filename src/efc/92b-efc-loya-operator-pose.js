/* LoYa operator screen: the rebel's one idle pose and its subtle motion, as data (P0-4). The base pose is the engine's own preview pose
   at aim 0, rifle low across the body (SK_POSE in 09u-tenues.js, the pose v1 baked into data/poses.json); the motion layers are v1's
   (period 12 s: breathing, weight shift, a slow look around). Joint moves are metres in the soldier frame, head turns degrees.
   The arms are re-solved onto the rifle's grips every frame with the engine's two-bone solver, as the hideout idle does
   (55-efc-operator-idle.js). Under reduced motion the time stays 0: the base pose, still. */
const EFC_LOYA_IDLE = {
  aim: 0, pitch: -0.12, period: 12,
  // F20, P1 leg fix (Vincent 10 and 16 Dec): right leg forward with its knee and boot facing forward-right, left leg set slightly back
  // and turned slightly out, in line with the rifle and body. hips: degrees the hips turn about the pelvis (positive brings the right
  // hip forward); toes: boot turns in degrees, left then right (positive = towards the rebel's left); feet: where the boots stand,
  // [x, z] metres in the soldier frame (-z is forward), left then right; rise: metres the body stands taller than the engine's combat
  // crouch, so the knees are nearly straight and do not bow out (Vincent 21 Dec). The knees are solved again over the boots.
  stance: { hips: 8, toes: [4, -10], feet: [[-0.135, 0.055], [0.135, -0.065]], rise: 0.025 },
  layers: [
    { what: 'breathing', joints: ['chest', 'head', 'shoulders'], move: [0, 0.006, 0], cycles: 3 },
    { what: 'breathing', joints: ['chest', 'head'], move: [0, 0, 0.003], cycles: 3, phase: 0.1 },
    { what: 'weight shift', joints: ['pelvis'], move: [0.012, -0.004, 0], cycles: 1 },
    { what: 'weight shift', joints: ['chest', 'head', 'shoulders'], move: [0.016, 0, 0], cycles: 1, phase: 0.05 },
    { what: 'look around', head: [0, 4, 0], cycles: 1, phase: 0.3 },
    { what: 'look around', head: [1.2, 0, 0], cycles: 2, phase: 0.6 },
    { what: 'rifle settle', gun: [0, 0.8, 0.6], cycles: 2, phase: 0.45 },
  ],
};
const EFC_LOYA_IDLE_JOINTS = { pelvis: [J_PEL], chest: [J_CHE], head: [J_HEAD], shoulders: [J_SHL, J_SHR] };
const EFC_LOYA_IDLE_BASE = {};

/* Per-gun low-ready hold offset on the operator screen (gun-local metres & radians): aligns AKMS grips with the engine AK-47 */
const EFC_LOYA_GUN_HOLD = {
  ak47: { pos: [0.0044, -0.0162, -0.1639], rot: [0, 0, 0] },
};

efcOn('glbguns:ready', (id) => { for (const k of Object.keys(EFC_LOYA_IDLE_BASE)) if (k === id || k.startsWith(id + '~')) delete EFC_LOYA_IDLE_BASE[k]; }); // solved on its stand-in
/* The base pose for gun key: the engine's preview pose solved at EFC_LOYA_IDLE.aim (its cached pose and SK_POSE are put back) */
function efcLoyaIdleBase(key) {
  if (EFC_LOYA_IDLE_BASE[key]) return EFC_LOYA_IDLE_BASE[key];
  const keep = [SK_POSE.aim, SK_POSE.pitch, SKV.pose];
  SK_POSE.aim = EFC_LOYA_IDLE.aim; SK_POSE.pitch = EFC_LOYA_IDLE.pitch; SKV.pose = null;
  try {
    const P = skinPvPose(key);
    const gunP = P.gun.position.clone(), gunQ = P.gun.quaternion.clone();
    const hold = EFC_LOYA_GUN_HOLD[key];
    if (hold) {
      gunQ.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(hold.rot[0], hold.rot[1], hold.rot[2])));
      gunP.add(new V3(hold.pos[0], hold.pos[1], hold.pos[2]).applyQuaternion(gunQ));
    }
    return (EFC_LOYA_IDLE_BASE[key] = { J: P.J.slice(0, 15).map((v) => v.clone()), headQ: P.headQ.clone(), gunP, gunQ, fy: P.fy.slice() });
  } finally { [SK_POSE.aim, SK_POSE.pitch, SKV.pose] = keep; }
}

/* F20 stance on the posed joints of M: hips turned about the pelvis, boots placed and turned (EFC_LOYA_IDLE.stance), knees re-solved
   with the engine's two-bone solver (pole: ahead of the hip, in the direction of the toe, a little outward, as poseSoldier does) */
function efcLoyaStance(M, base) {
  const st = EFC_LOYA_IDLE.stance, R = THREE.MathUtils.degToRad, J = M.J, T = _efcLoyaIdle;
  if (!M.fy) M.fy = base.fy.slice();
  for (const [i, side, hip, knee, foot] of [[0, -1, J_HIL, J_KNL, J_FTL], [1, 1, J_HIR, J_KNR, J_FTR]]) {
    J[hip].sub(J[J_PEL]).applyAxisAngle(UP, R(st.hips)).add(J[J_PEL]);
    if (st.feet) J[foot].set(st.feet[i][0], J[foot].y, st.feet[i][1]);
    M.fy[i] = base.fy[i] + R(st.toes[i]);
    const pole = T.v.set(side * 0.08, -0.1, -1).applyAxisAngle(UP, M.fy[i]).add(J[hip]);
    ik2(J[hip], J[foot].clone(), SD.thigh, SD.shin, pole, J[knee], J[foot]);
  }
}
/* Poses preview soldier M (already placed for gun key by skinPvPlace) at t seconds of the idle loop */
const _efcLoyaIdle = { off: [], e: new THREE.Euler(), q: new THREE.Quaternion(), g: new V3(), v: new V3() };
function efcLoyaIdlePose(M, key, t) {
  const base = efcLoyaIdleBase(key), D = EFC_LOYA_IDLE, T = _efcLoyaIdle, R = THREE.MathUtils.degToRad;
  for (let i = 0; i < 15; i++) { M.J[i].copy(base.J[i]); (T.off[i] || (T.off[i] = new V3())).set(0, 0, 0); }
  const head = [0, 0, 0], gun = [0, 0, 0];
  for (const L of D.layers) {
    const s = Math.sin(((t / D.period) * L.cycles + (L.phase || 0)) * TAU) - Math.sin((L.phase || 0) * TAU); // 0 at t = 0
    if (L.joints) for (const name of L.joints) for (const j of EFC_LOYA_IDLE_JOINTS[name]) T.off[j].x += L.move[0] * s, T.off[j].y += L.move[1] * s, T.off[j].z += L.move[2] * s;
    if (L.head) for (let k = 0; k < 3; k++) head[k] += L.head[k] * s;
    if (L.gun) for (let k = 0; k < 3; k++) gun[k] += L.gun[k] * s;
  }
  for (let i = 0; i < 15; i++) { if (i !== J_FTL && i !== J_FTR) T.off[i].y += D.stance.rise || 0; M.J[i].add(T.off[i]); }
  efcLoyaStance(M, base);
  M.headQ = base.headQ.clone().multiply(T.q.setFromEuler(T.e.set(R(head[0]), R(head[1]), R(head[2]))));
  // the rifle rides with the chest, with a slight settle in the hands
  M.gun.position.copy(base.gunP).add(T.off[J_CHE]);
  M.gun.quaternion.copy(base.gunQ).multiply(T.q.setFromEuler(T.e.set(R(gun[0]), R(gun[1]), R(gun[2]))));
  if (!M.grips || !M.gun.visible) return;
  const frames = soldierHandFrames(M);
  for (const [i, side] of [-1, 1].entries()) {
    const arm = SIDE_B(side), frame = frames[i], q = M.gun.quaternion;
    const grip = (i ? M.grips.R : M.grips.L).clone().applyQuaternion(q).add(M.gun.position);
    const hand = T.v.set(0, 0, WRIST_OFF).sub(frame.off).applyQuaternion(frame.q).applyQuaternion(q).add(grip);
    const pole = M.J[arm.jSh].clone().add(T.g.set(side * 0.32, -0.4, 0.12));
    ik2(M.J[arm.jSh], hand.clone(), SD.ua, SD.fa, pole, M.J[arm.jEl], M.J[arm.jHa]);
  }
}

/* Draws outfit skin (camera a little from the rebel's right), holding gun key, in its idle at t seconds. zoom 0: waist-up, camera at
   the chest; 1: the whole rebel, head to boots (Vincent 9 Dec: mouse-wheel zoom). The engine's skinDraw with its own camera framing.
   kit: carried gear on the chest (efcOperatorGear). fit: width/height of the area the rebel must fit (the canvas may be wider). */
const EFC_LOYA_OP_CAM = [{ y: 1.3, height: 1.12, pitch: 0.03 }, { y: 0.97, height: 2.12, pitch: 0.07 }];
const _efcLoyaCamAim = new V3();
const EFC_LOYA_BAND_COLOR = 0x245b51; // dyed-cloth armband/headband green in the #1a6b5e flag-green family
let _efcLoyaLights = null;
function efcLoyaOpLights() {
  if (_efcLoyaLights) return _efcLoyaLights;
  const key = new THREE.DirectionalLight(0xfff4e4, 3.2); key.position.set(-1.3, 2.1, -2.0);
  const fill = new THREE.DirectionalLight(0xc8d8f0, 1.35); fill.position.set(1.9, 1.2, -1.4);
  const rim = new THREE.DirectionalLight(0xfff0d8, 1.45); rim.position.set(0.8, 2.3, 2.0);
  const hemi = new THREE.HemisphereLight(0xedf2fa, 0x3b3326, 0.9);
  return (_efcLoyaLights = [key, fill, rim, hemi]);
}
function efcLoyaOpDrawWaist(ctx, dw, dh, skin, a, key, kit, t, zoom = 0, fit = dw / dh) {
  const S = vwScene(), M = skinPvModel(skin), m = skinPvMat(skin), live = VW.model && VW.model.visible ? VW.model : null;
  skinPvPlace(M, key);
  const gunVisible = M.gun.visible;
  M.gun.visible = true; M.key = null;
  efcLoyaIdlePose(M, key, t); layoutSoldier(M, true);
  skinTone(skin, 0, m.color);
  if (efcLoyaIsMil(skin)) { m.userData.skU.tag.value.setHex(EFC_LOYA_BAND_COLOR).convertSRGBToLinear(); m.userData.skU.glow.value = 0; }
  else skinRelColor(0, m.userData.skU.tag.value);
  if (kit) M.bones[SB.CHE].add(kit);
  skinSkel(M);
  if (live) live.visible = false;
  const baseLights = S.scene.children.filter((o) => o.isLight), opLights = efcLoyaOpLights();
  for (const l of baseLights) l.visible = false;
  for (const l of opLights) S.scene.add(l);
  S.scene.add(M.root);
  S.cam.aspect = dw / dh; S.cam.updateProjectionMatrix();
  const [A, B] = EFC_LOYA_OP_CAM, z = clamp(zoom, 0, 1), height = lerp(A.height, B.height, z);
  const d = (height / 2) / Math.tan(THREE.MathUtils.degToRad(VW_FOV) / 2) * Math.max(1, 0.7 / fit);
  vwCamPlace(S.cam, a + Math.PI / 2, lerp(A.pitch, B.pitch, z), d, _efcLoyaCamAim.set(0, lerp(A.y, B.y, z), 0));
  // the showcase target has a 16-bit depth buffer: a tight range around the soldier, or thin layers (hat band, face cover) flicker
  const { near, far } = S.cam;
  S.cam.near = Math.max(near, d - 1.6); S.cam.far = d + 2; S.cam.updateProjectionMatrix();
  try { vwDraw(ctx, dw, dh, dw, dh); } finally {
    S.cam.near = near; S.cam.far = far; S.cam.updateProjectionMatrix();
    for (const l of opLights) S.scene.remove(l);
    for (const l of baseLights) l.visible = true;
    S.scene.remove(M.root); kit?.removeFromParent(); M.gun.visible = gunVisible; M.key = null; if (live) live.visible = true;
  }
}
