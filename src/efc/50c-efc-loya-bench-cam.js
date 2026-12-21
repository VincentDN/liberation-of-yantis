/* LoYa workbench camera and hands-on part of the 3D bench (Vincent 21 Dec: "the same nice snap-to-part camera work" as Partisan). Ported
   from Partisan's workbench: the garage camera snap (shared/stage.js moveCamera, snapEase: wind up, accelerate, overshoot a touch, click
   into place), each slot's own angle and distance (workbench/attachments.js `camera`), parts that glide in and along their rail
   (viewer.js tween), and the StG 44 bench's drag to turn with inertia and drag a part to slide it (stg44/bench.js).
   The lights stay with the view as in Partisan, so the gun turns under them while the camera pans and dollies. */
/* direction: from the part to the camera (+x muzzle, +y up, +z the gun's right side); distance in metres; aim: from the slot's anchor
   when nothing is fitted there; from: where a new part comes in from (gun frame: -z muzzle, +x right) */
const EFC_B3_VIEWS = {
  optic: { direction: [-0.45, 0.4, 1], distance: 0.5, from: [0, 1, 0] },
  rail: { direction: [-0.3, 0.5, 1], distance: 0.5, from: [0, 1, 0] },
  muzzle: { direction: [0.55, 0.22, 0.8], distance: 0.42, from: [0, 0, -1] },
  handguard: { direction: [0.2, 0.25, 1], distance: 0.5, from: [0, 0, -1] },
  under: { direction: [0.1, -0.28, 1], distance: 0.46, from: [0, -1, 0] },
  side: { direction: [0.25, 0.2, 1], distance: 0.42, from: [1, 0, 0] },
  grip: { direction: [-0.35, 0.05, 1], distance: 0.42, from: [0, -1, 0] },
  stock: { direction: [-0.7, 0.25, 0.7], distance: 0.55, from: [0, 0, 1] },
  mag: { direction: [0.3, -0.05, 1], distance: 0.55, from: [0, -1, 0] }, // furniture has no view of its own: the whole gun
};
const EFC_B3_LIFT = 0.095; // the camera's height over what it looks at, as a share of its distance
const EFC_B3_ZOOM = [0.22, 3.4];
const EFC_B3_HERO = { yaw: -0.42, pitch: 0.14 };

/* ---------- What is where on the gun ---------- */
/* Box round objects of the model, in the gun's own frame whatever way it is turned */
function efcB3Box(objs) {
  const g = EFC_B3.info.group, box = new THREE.Box3(), m = new THREE.Matrix4(), b = new THREE.Box3();
  g.updateWorldMatrix(true, true);
  const back = g.matrixWorld.clone().invert();
  for (const o of objs) o.traverse((k) => {
    if (!k.isMesh || !k.visible) return;
    if (!k.geometry.boundingBox) k.geometry.computeBoundingBox();
    box.union(b.copy(k.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(back, k.matrixWorld)));
  });
  return box;
}
/* Where a slot is with nothing fitted: the model's mount points */
function efcB3Anchor(slot) {
  const I = EFC_B3.info, m = I.mount || {}, o = m.optic;
  const at = { optic: o && [0, o.y, o.z], rail: o && [0, o.y - 0.01, o.z + 0.06], muzzle: m.muzzle && [0, m.muzzle.y, m.muzzle.z], under: m.under && [0, m.under.y - 0.03, m.under.z],
    side: m.side && [m.side.x, m.side.y, m.side.z], handguard: [0, I.gripL.y, I.gripL.z], grip: [0, I.gripR.y, I.gripR.z],
    mag: [0, I.magHome.y - 0.06, I.magHome.z], stock: I.butt && [0, I.butt[1], I.butt[2] - 0.08] }[slot];
  return at ? new THREE.Vector3(...at) : null;
}
function efcB3Aim(slot) {
  const box = efcB3Box(efcRailParts(EFC_B3.info, slot));
  if (box.isEmpty()) return { at: efcB3Anchor(slot), size: 0 };
  return { at: box.getCenter(new THREE.Vector3()), size: box.getSize(new THREE.Vector3()).length() };
}
/* The slot under the pointer: the part that was hit, or the nearest empty mount point */
const _efcB3Ray = new THREE.Raycaster(), _efcB3Ndc = new THREE.Vector2();
function efcB3Hit(e) {
  const S = EFC_B3, b = S.r.domElement.getBoundingClientRect();
  if (!S.gun || !S.onPick) return null;
  _efcB3Ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
  _efcB3Ray.setFromCamera(_efcB3Ndc, S.cam);
  const hit = _efcB3Ray.intersectObject(S.gun, true)[0]; if (!hit) return null;
  const slots = S.onPick.slots(), on = new Set(); for (let o = hit.object; o; o = o.parent) on.add(o);
  const part = slots.find((s) => efcRailParts(S.info, s).some((o) => on.has(o))); if (part) return part;
  const p = S.info.group.worldToLocal(hit.point.clone());
  let best = null, bd = 0.06 * 0.06;
  for (const s of slots) { const a = efcB3Anchor(s), d = a ? p.distanceToSquared(a) : 9; if (d < bd) { bd = d; best = s; } }
  return best;
}

/* ---------- The snap ---------- */
/* Partisan's snapEase: a quadratic ease-in, then a back-out whose starting speed matches it, so there is no hitch at the seam */
const EFC_B3_SPLIT = 0.4;
function efcB3Ease(t, back) {
  const k = (back + 3) / (1 - EFC_B3_SPLIT), at = k / (2 / EFC_B3_SPLIT + k);
  if (t < EFC_B3_SPLIT) return at * (t / EFC_B3_SPLIT) ** 2;
  const x = (t - EFC_B3_SPLIT) / (1 - EFC_B3_SPLIT) - 1;
  return at + (1 - at) * (1 + (back + 1) * x ** 3 + back * x ** 2);
}
function efcB3MoveTo(to, now, seconds = 0.55, back = 1.7) {
  const S = EFC_B3, turns = Math.round((S.rot.yaw - to.yaw) / (Math.PI * 2)) * Math.PI * 2; // the short way round
  to = { ...to, yaw: to.yaw + turns };
  S.rot.vy = S.rot.vp = 0;
  S.move = { t: now || S.reduce ? 1 : 0, seconds, back, to, from: { look: S.look.clone(), yaw: S.rot.yaw, pitch: S.rot.pitch, dist: S.dist } };
  if (S.move.t === 1) efcB3CamStep(0, 0);
}
/* Look at the part in a slot from its own angle */
function efcB3Focus(slot) {
  const S = EFC_B3, V = EFC_B3_VIEWS[slot]; if (!S.info) return false;
  if (!V) { if (S.slot) efcB3Hero(); return true; }
  const { at, size } = efcB3Aim(slot); if (!at) return false;
  const [x, y] = V.direction, z = V.direction[2] * (slot === 'side' && (S.info.mount.side || {}).x < 0 ? -1 : 1); // the AK's side rail is on the right flank, the other guns' on the left
  const again = S.slot === slot;
  S.slot = slot; if (S.whole) S.whole.hidden = false;
  efcB3MoveTo({ look: at, yaw: -Math.atan2(x, z), pitch: Math.atan2(y, Math.hypot(x, z)) - Math.atan(EFC_B3_LIFT) - EFC_B3_CANT,
    dist: clamp(Math.max(V.distance * 1.18, size * 2.6), 0.4, S.hero.dist) }, false); // 1.18: Partisan's lens is 35 degrees, this one 30
  if (!again) efcEmit('workbench:turn-foley', 'handle', 0.7);
  return true;
}
function efcB3Hero(now) {
  const S = EFC_B3; if (!S.hero) return;
  const was = S.slot; S.slot = null; if (S.whole) S.whole.hidden = true;
  efcB3MoveTo({ look: S.hero.look.clone(), ...EFC_B3_HERO, dist: S.hero.dist }, now);
  if (was) efcEmit('workbench:turn-foley', 'handle', 0.6);
}
/* A changed build: the part in `slot` slides along its rail from its old place, or comes in from its side of the gun */
function efcB3Glide(before, slot) {
  const S = EFC_B3, I = S.info, V = EFC_B3_VIEWS[slot];
  if (V && before && !S.reduce) {
    const was = before.spec, is = I.spec, off = new THREE.Vector3();
    if (was.A[slot] !== is.A[slot]) off.fromArray(V.from).multiplyScalar(0.05);
    else off.z = (((is.pos || {})[slot] || 0) - ((was.pos || {})[slot] || 0)) / 1000;
    if (off.lengthSq()) S.slides = efcRailParts(I, slot).map((o) => ({ o, home: o.position.clone(), off, t: 0 }));
  }
  if (V && S.slot === slot) efcB3Focus(slot);
  else if (!S.slot) { // a snap that is still under way keeps its goal
    const { yaw, pitch, dist } = S.move ? S.move.to : { ...S.rot, dist: S.dist };
    efcB3MoveTo({ look: S.hero.look.clone(), yaw, pitch, dist });
  }
  for (const s of S.slides) s.o.position.copy(s.home).add(s.off);
}
/* One step of the camera: the snap, or the turn's inertia; and the gliding part */
function efcB3CamStep(dt, idle) {
  const S = EFC_B3, m = S.move;
  if (m) {
    m.t = Math.min(1, m.t + dt / m.seconds);
    const e = efcB3Ease(m.t, m.back), mix = (k) => m.from[k] + (m.to[k] - m.from[k]) * e;
    S.look.lerpVectors(m.from.look, m.to.look, e);
    S.rot.yaw = mix('yaw'); S.rot.pitch = mix('pitch'); S.dist = Math.max(EFC_B3_ZOOM[0], mix('dist'));
    if (m.t >= 1) S.move = null;
  } else if (!S.drag && !S.reduce) {
    S.rot.yaw += S.rot.vy; S.rot.pitch = clamp(S.rot.pitch + S.rot.vp, -0.9, 1.3); S.rot.vy *= 0.92; S.rot.vp *= 0.92;
  }
  for (const s of S.slides) {
    s.t = Math.min(1, s.t + dt / 0.4);
    s.o.position.copy(s.home).addScaledVector(s.off, (1 - s.t) ** 3);
  }
  if (S.slides.length && S.slides[0].t >= 1) S.slides = [];
  S.pivot.rotation.set(S.rot.pitch + idle, S.rot.yaw + idle * 0.6, 0);
}
const _efcB3Look = new THREE.Vector3();
function efcB3CamPlace() {
  const S = EFC_B3; if (!S.info) return;
  S.info.group.updateWorldMatrix(true, false);
  const at = S.info.group.localToWorld(_efcB3Look.copy(S.look));
  S.cam.position.set(at.x, at.y + S.dist * EFC_B3_LIFT, at.z + S.dist); S.cam.lookAt(at);
}

/* ---------- Pointer and keys ---------- */
/* Pixels to millimetres along the bore, for dragging a part on its rail (stg44/bench.js) */
function efcB3SlideDrag(slot, e) {
  const S = EFC_B3, g = S.info.group, b = S.r.domElement.getBoundingClientRect(), at = efcB3Aim(slot).at;
  const p = g.localToWorld(at.clone()).project(S.cam), q = g.localToWorld(at.clone().setZ(at.z - 0.1)).project(S.cam); // 100 mm towards the muzzle
  const dx = (q.x - p.x) * b.width / 2, dy = -(q.y - p.y) * b.height / 2, len = Math.hypot(dx, dy);
  if (len < 20) return null; // looking down the bore: no telling which way
  return { slot, x: e.clientX, y: e.clientY, ux: dx / len, uy: dy / len, perPx: 100 / len, start: S.onPick.pos(slot) };
}
function efcB3Slidable(slot) { const S = EFC_B3; return !!slot && slot === S.slot && !!S.onPick?.travel?.(slot); }
function efcB3Input(el) { // drag to turn with inertia, a turn sound every half radian, a tap on release; drag the part in view along its rail
  el.addEventListener('pointerdown', (e) => {
    const S = EFC_B3, slot = efcB3Hit(e); el.setPointerCapture(e.pointerId);
    S.move = null;
    S.drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, slot, slide: efcB3Slidable(slot) ? efcB3SlideDrag(slot, e) : null };
    efcEmit('workbench:turn-foley', 'handle', slot ? 0.4 : 0.6);
  });
  el.addEventListener('pointermove', (e) => {
    const S = EFC_B3, d = S.drag;
    if (!d) {
      const s = efcB3Hit(e); el.style.cursor = efcB3Slidable(s) ? 'ew-resize' : s ? 'pointer' : 'grab';
      if (S.cap) S.cap.textContent = s ? S.onPick.label(s) : '';
      return;
    }
    if (d.slide) {
      const s = d.slide, mm = s.start + ((e.clientX - s.x) * s.ux + (e.clientY - s.y) * s.uy) * s.perPx;
      S.onPick?.slide(s.slot, Math.round(mm / EFC_RAIL_STEP) * EFC_RAIL_STEP);
      return;
    }
    const dx = (e.clientX - d.x) * 0.006, dy = (e.clientY - d.y) * 0.004; d.x = e.clientX; d.y = e.clientY;
    S.rot.yaw += dx; S.rot.pitch = clamp(S.rot.pitch + dy, -0.9, 1.3); S.rot.vy = dx; S.rot.vp = dy;
    S.turned += Math.abs(dx) + Math.abs(dy);
    if (S.turned > 0.55) { S.turned = 0; efcEmit('workbench:turn-foley', 'handle', 0.35 + Math.min(0.5, Math.abs(dx) * 6)); }
  });
  const up = (e) => {
    const S = EFC_B3, d = S.drag; S.drag = null; if (!d) return;
    const still = Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 5;
    if (still && d.slot && S.onPick) { S.rot.vy = S.rot.vp = 0; efcB3Focus(d.slot); S.onPick.pick(d.slot); }
    else if (!d.slide && Math.abs(S.rot.vy) + Math.abs(S.rot.vp) < 0.004) efcEmit('workbench:turn-foley', 'hit', 0.5);
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', (e) => { e.preventDefault(); efcB3Zoom(e.deltaY > 0 ? 1.08 : 0.92); }, { passive: false });
}
function efcB3Zoom(k) { const S = EFC_B3; S.move = null; S.dist = clamp(S.dist * k, ...EFC_B3_ZOOM); }
function efcB3Key(e) { // on the stage element: arrows turn, + and - zoom, Home for the whole gun
  const S = EFC_B3, k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.08], ArrowDown: [0, 0.08] }[e.key];
  if (e.target !== S.el) return;
  if (k) { S.move = null; S.rot.yaw += k[0]; S.rot.pitch = clamp(S.rot.pitch + k[1], -0.9, 1.3); efcEmit('workbench:turn-foley', 'handle', 0.3); }
  else if (e.key === '+' || e.key === '=') efcB3Zoom(0.92);
  else if (e.key === '-') efcB3Zoom(1.08);
  else if (e.key === 'Home') efcB3Hero();
  else return;
  e.preventDefault();
}
efcProvide('bench3d:focus', efcB3Focus);
