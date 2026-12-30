/* U13 (30 Dec 2026): every sight's mark is where the bullet goes. The mark of a red dot, holographic sight or the 4x (info.dot, and the 4x's
   black lines info.dotInk) stands on the shot's line while aiming, like a collimated dot at infinity: walking, turning and the gun's kick move
   the housing round it, never the mark off the shot (until then the mark was fixed to the glass and shots landed up to 2 m beside it at
   100 m in a burst). Where shots go did not change. Outside the glass there is no mark to see. Replaces C25-3d's capped lag: the mark still
   trails its housing, now by exactly what the housing moves. Irons are the other way round: the shot follows the post (18f).
   Checked on every gun by tools/dev/efc/sight-check.mjs optics. */
const EFC_RETICLE_LAG = { from: 0.7, to: 0.97, glass: 0.0125, glassPistol: 0.0085, m: null, dot: null };
const _efcRlP = new THREE.Vector3(), _efcRlA = new THREE.Vector3(), _efcRlB = new THREE.Vector3(), _efcRlC = new THREE.Vector3();

/* The point of the mark that aims, in its own frame: the middle, or the tip of the 4x's chevron */
function efcReticleTip(m, out) {
  const g = m.dot.geometry; if (!g.boundingBox) g.computeBoundingBox();
  const b = g.boundingBox; return out.set((b.min.x + b.max.x) / 2, m.ocular ? b.max.y : (b.min.y + b.max.y) / 2, 0);
}

function efcReticleLagReset() {
  const L = EFC_RETICLE_LAG;
  if (L.m) for (const o of [L.m.dot, L.m.dotInk]) if (o && o.userData.efcRest) { o.position.copy(o.userData.efcRest); o.visible = true; }
  L.m = L.dot = null;
}

/* The point of the weapon's own view drawn over the shot's line, at depth d from the eye (the way back of efcVmToWorld, 67b) */
function efcShotInVm(d, out) {
  camera.updateMatrixWorld(); vmCamera.updateMatrixWorld();
  out.copy(camFwd(out)).transformDirection(camera.matrixWorldInverse);
  const k = d * Math.tan(vmCamera.getEffectiveFOV() * Math.PI / 360) / Math.tan(camera.getEffectiveFOV() * Math.PI / 360) / -out.z;
  return out.set(out.x * k, out.y * k, -d).applyMatrix4(vmCamera.matrixWorld);
}

/* Called at the end of updateViewmodel (src/06-weapons.js) */
function efcReticleLag() {
  const L = EFC_RETICLE_LAG, m = VM.cur, dot = m && m.dot;
  if (!dot || m !== L.m) efcReticleLagReset();
  const w = dot ? smoothstep(L.from, L.to, VM.ads) : 0;
  if (!w || EFC_FREE_LOOK.active) { if (L.m) efcReticleLagReset(); return; }
  L.m = m; L.dot = dot;
  const rest = dot.userData.efcRest || (dot.userData.efcRest = dot.position.clone()), ink = m.dotInk;
  dot.position.copy(rest); VM.root.updateMatrixWorld(true);
  dot.localToWorld(efcReticleTip(m, _efcRlP)); vmCamera.updateMatrixWorld();
  const depth = -_efcRlA.copy(_efcRlP).applyMatrix4(vmCamera.matrixWorldInverse).z;
  if (depth < 0.02) { dot.visible = false; if (ink) ink.visible = false; return; } // the kick pushed the sight past the eye
  dot.parent.worldToLocal(efcShotInVm(depth, _efcRlB)); dot.parent.worldToLocal(_efcRlC.copy(_efcRlP));
  const off = _efcRlB.sub(_efcRlC).multiplyScalar(w), seen = Math.hypot(off.x, off.y) < (m.kind === 'pistol' ? L.glassPistol : L.glass);
  dot.position.add(off); dot.visible = seen;
  if (ink) { ink.position.copy(ink.userData.efcRest || (ink.userData.efcRest = ink.position.clone())).add(off); ink.visible = seen; }
}
efcOn('raid:over', efcReticleLagReset);
