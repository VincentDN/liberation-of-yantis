/* LoYa V1/V2 (Vincent, 14 Dec 2026): the 10 Dec FPS pose (30e048a, 912342e, 8723588) was made for the AK but written into the
   engine's shared tables, so it moved every long gun. The shared tables are back at their earlier values (VM_HIP and VM.fovHip in
   06-weapons.js, VM_BODY L/LA/poleL/poleLA in 06c-models.js) and the 10 Dec values live here, for the guns built on the ak47
   template only (efcPartisanBuild: AKMS, AK-74M, AK-15K, RPK), which carry info.efcAkVm.
   V2: the AK keeps these angles at the hip and when shooting, but eases back to the shared (pre-change) framing for a reload, an
   inspect or a magazine check, the poses those choreographies were tuned for: with the 10 Dec framing they blocked too much of the
   screen. Engine hooks: updateViewmodel (hip pose), vmFovAt (hip FOV), placeHands (left arm target and elbow pole). */
const EFC_AK_VM = {
  // hip pose per class (x, y, z, pitch, yaw, roll), the 10 Dec values; the AKs are all 'rifle' today, the rest is kept for safety
  hip: {
    rifle: [0.1125, -0.108, -0.228, 0.017, 0.004, 0.173], smg: [0.115, -0.118, -0.235, 0.02, 0.03, 0.12],
    sniper: [0.125, -0.132, -0.22, 0.015, 0.04, 0.08], shotgun: [0.115, -0.124, -0.23, 0.02, 0.04, 0.10],
  },
  fovHip: 52,
  // left arm shoulder target and elbow pole, hip (L, poleL) and aim (LA, poleLA): lower and further left, ~45 deg forearm entry
  L: new V3(-0.36, -0.32, 0.02), poleL: new V3(-0.60, -0.58, 0.04),
  LA: new V3(-0.30, -0.29, 0.04), poleLA: new V3(-0.38, -0.60, 0.05),
  ease: 7, // per second, toward the old framing for a magazine check and back (the same rate as VM.farK for reload and inspect)
};
/* k: 0 = the AK framing, 1 = the shared (pre-change) framing. m: the gun it was worked out for */
const EFC_AK_VM_STATE = { m: null, mag: 0, k: 0, hip: [0, 0, 0, 0, 0, 0] };
const _efcAkS = new V3(), _efcAkP = new V3();

/* From efcPartisanBuild, after efcPartisanViewGrip: info.efcHip (the grip offset, turned by the shared hip rotation) stays as it
   is, and the AK hip folds in the difference, so the AK sits exactly where the 10 Dec tables put it and the shared framing
   (reload, inspect, magazine check) exactly where it was before. */
function efcAkVmSetup(info) {
  const ak = EFC_AK_VM.hip[info.kind], old = VM_HIP[info.kind];
  if (!ak || !old || !info.efcHip) return;
  const qOld = new THREE.Quaternion().setFromEuler(new THREE.Euler(old[3], old[4], old[5]));
  const qAk = new THREE.Quaternion().setFromEuler(new THREE.Euler(ak[3], ak[4], ak[5]));
  const off = info.efcHip.clone().applyQuaternion(qOld.invert()).applyQuaternion(qAk); // the same grip offset, turned the AK way
  info.efcAkVm = { hip: [ak[0] + off.x - info.efcHip.x, ak[1] + off.y - info.efcHip.y, ak[2] + off.z - info.efcHip.z, ak[3], ak[4], ak[5]] };
}

/* updateViewmodel: the hip pose of an AK, fk the reload/inspect weight the engine already works out */
function efcAkVmHip(m, fk, dt) {
  const S = EFC_AK_VM_STATE, D = VM.actionData;
  if (S.m !== m) { S.m = m; S.mag = 0; }
  S.mag = damp(S.mag, VM.action === 'raidCheck' && D && D.magazine ? 1 : 0, EFC_AK_VM.ease, dt);
  S.k = Math.max(fk, smoothstep(0, 1, S.mag));
  const ak = m.efcAkVm.hip, old = VM_HIP[m.kind] || VM_HIP.rifle;
  for (let i = 0; i < 6; i++) S.hip[i] = lerp(ak[i], old[i], S.k);
  return S.hip;
}

function efcAkVmK() { return EFC_AK_VM_STATE.m === VM.cur ? EFC_AK_VM_STATE.k : 0; }

/* vmFovAt: the AK hip FOV, back to the shared one during a reload, inspect or magazine check */
function efcAkVmFov(base) { return lerp(EFC_AK_VM.fovHip, base, efcAkVmK()); }

/* placeHands: sL, pL hold the shared left arm target and pole for this aim weight ka; the AK ones replace them */
function efcAkVmArms(ka, sL, pL) {
  const k = efcAkVmK(), A = EFC_AK_VM;
  sL.copy(_efcAkS.lerpVectors(A.L, A.LA, ka).lerp(sL, k));
  pL.copy(_efcAkP.lerpVectors(A.poleL, A.poleLA, ka).lerp(pL, k));
}
