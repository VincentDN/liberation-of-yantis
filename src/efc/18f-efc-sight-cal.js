/* C38 (BD-27, steps S1 and S2): sights that hit where they point. EFC_SIGHT_CAL (18e, measured from depth renders by
   tools/dev/efc/sight-calibrate.mjs) replaces each gun's hand-typed sight height: in aim the rear sight centre sits on the eye and the
   front post tip on the screen centre, within 1 px at 1080p. In aim the shot then follows the drawn front post (owner decision D1,
   7 Dec 2026): sway, breathing and the gun's kick move the post, and the bullet goes where the post is, not to a hidden crosshair.
   Optics and guns not in the table keep their own numbers and the camera direction. Plan: docs/plans/2026-12-07-sights-muzzle-tracers.md. */
const EFC_SIGHTCAL = { off: false, follow: 1, used: 0 };
/* V3 (21 Dec 2026): sights read off the mesh's own vertices, for guns whose sights the depth pictures cannot tell apart (a low-poly notch, a
   protective wing or a hood beside the post, a second hole under the aperture). They win over the measured table. Per gun, in mm of the
   gun's frame: rear (aperture centre, or the middle of the notch at its shoulders), post (front post tip, or the bead), and eye, the
   distance from the eye to the rear sight. tools/dev/efc/sight-check.mjs checks all of them against the drawn gun. */
const EFC_SIGHT_READ = {
  m4: { rear: [0, 103.6, 58.6], post: [0, 103.6, -385.5], eye: 190 },
  ak47: { rear: [-4.4, 114.4, 18.1], post: [-4.4, 114.4, -374], eye: 191 },
  ak74m: { rear: [-4.4, 114.4, 18.1], post: [-4.4, 114.4, -374], eye: 191 },
  rpk: { rear: [0, 149, 61.4], post: [0, 149, -505.5], eye: 192 },
  ak15k: { rear: [-9.1, 133.2, 139.6], post: [-9.1, 133.2, -293.2], eye: 195 },
  g3: { rear: [1, 105.2, 189], post: [1, 106.4, -362.4], eye: 190 },
  m16: { rear: [0, 120.5, 184.5], post: [0, 113.6, -321.4], eye: 190 },
  chauchat: { rear: [-25.2, 102.3, 126], post: [-25.2, 102.3, -458.6], eye: 190 },
  vz58a: { rear: [0, 60.6, -139.6], post: [0, 61.3, -496.6], eye: 298 },
  vz58b: { rear: [0, 69.1, -106.7], post: [0, 73.1, -459.2], eye: 400 },
  ia2: { rear: [0, 79.3, 141.5], post: [0, 78.6, -356.6], eye: 226 },
  m4a1lp: { rear: [0, 102.7, 15.6], post: [0, 96.7, -356.6], eye: 240 },
  g3m: { rear: [0, 106, 53.5], post: [0, 98.1, -463.2], eye: 240 },
  bren805: { rear: [0.35, 117.4, 113.3], post: [0, 118.4, -269.2], eye: 234 },
  qhb: { rear: [0, 105.7, 53.9], post: [0, 105.7, -351.3], eye: 248 },
  pp19: { rear: [-0.35, 100.5, -57.7], post: [-0.35, 98.1, -274.2], eye: 307 }, // its file is sealed: check with it in assets/fppack/
  usp: { rear: [0, 48.8, 21], post: [0, 48.9, -129.5], eye: 410 },
  glock18: { rear: [0, 47.9, 23], post: [0, 47.9, -139], eye: 410 },
  revolver: { rear: [0, 57.5, 13], post: [0, 57.5, -212], eye: 410 },
  rpg: { rear: [-56, 125, -20], post: [-56, 125, -290], eye: 190 }, // irons on the left of the tube (97b-efc-loya-rpg.js)
  rem870: { rear: [0, 56.8, -20], post: [0, 56.8, -641], eye: 145, bead: true }, // a bead and no rear sight: along the receiver's top
  spas12: { rear: [0, 56.8, -20], post: [0, 56.8, -641], eye: 105, bead: true }, // (closer than the 870: further back the thumb and forearm lie across the view)
};
/* The eye point and aim rotation that lay the rear-to-post line down the view (as in sight-calibrate.mjs) */
function efcSightSolve({ rear: r, post: p, eye, bead }) {
  const R = new THREE.Vector3(...r).multiplyScalar(0.001), F = new THREE.Vector3(...p).multiplyScalar(0.001), d = F.clone().sub(R).normalize();
  const ry = Math.atan(-d.x / d.z), rx = Math.atan(d.y / (-Math.sin(ry) * d.x + Math.cos(ry) * d.z));
  const e = R.clone().applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'XYZ')));
  return { x: e.x, y: e.y, z: e.z + eye * 0.001, rx, ry, rear: R.toArray(), post: F.toArray(), bead: !!bead };
}
for (const k in EFC_SIGHT_READ) EFC_SIGHT_CAL[k] = efcSightSolve(EFC_SIGHT_READ[k]);
/* A gun with other parts or a camo has its own key (model~parts~camo): the same irons unless an optic is fitted */
function efcSightCalOf(key) {
  if (EFC_SIGHT_CAL[key]) return EFC_SIGHT_CAL[key];
  const s = gunSpec(key), c = s.key !== s.model && !s.A.optic ? EFC_SIGHT_CAL[s.model] : undefined;
  const shift = c && s.model === 'ak47' ? efcLoyaAkBarrelShift(s.A) : c ? efcGunsPostShift(s) : 0; // the front sight goes with the barrel (18ga, 18i)
  return shift ? { ...c, post: [c.post[0], c.post[1], c.post[2] + shift] } : c;
}
const _efcScA = new THREE.Vector3(), _efcScB = new THREE.Vector3();

/* Called once per built viewmodel (vmEquip): a gun fitted with an optic keeps the optic's own line */
function efcSightCalApply(m, key) {
  const c = !EFC_SIGHTCAL.off && efcSightCalOf(key);
  if (!c || !m || m.efcCal) return false;
  m.efcCal0 = { x: m.sightX || 0, y: m.sightY, z: m.adsZ };
  m.sightX = c.x; m.sightY = c.y; m.adsZ = c.z;
  m.efcCal = { rx: c.rx, ry: c.ry, rear: new THREE.Vector3(...c.rear), post: new THREE.Vector3(...c.post), bead: !!c.bead };
  return true;
}

/* In aim, turn the shot direction f toward the drawn front post tip (blended by the aim amount) */
function efcAimDir(f, ads) {
  if (!(ads > 0) || !EFC_SIGHTCAL.follow || typeof efcVmShown !== 'function' || !efcVmShown()) return f;
  const m = VM.cur; if (!m.efcCal) return f;
  m.group.updateWorldMatrix(true, false);
  const p = efcVmToWorld(m.group.localToWorld(_efcScA.copy(m.efcCal.post)), _efcScB);
  if (!p) return f;
  const d = p.sub(camera.position).normalize();
  f.lerp(d, Math.min(1, ads) * EFC_SIGHTCAL.follow).normalize();
  EFC_SIGHTCAL.used++;
  return f;
}
