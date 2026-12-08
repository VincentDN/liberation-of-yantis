// Workbench turntable: its own small renderer showing the AK-47 with its mods; drag to turn, eases toward the chosen slot.
import * as THREE from 'three';
import { buildAk47 } from './model-ak47.js';
import { applyMods } from './attachments-model.js';

/** Where the camera looks for each slot, in AK model units. */
const FOCUS = { muzzle: [5.4, 0.2], optic: [0.1, 0.9], handguard: [2.2, 0.3], foregrip: [2.4, -0.4], grip: [-0.8, -0.6], stock: [-2.6, 0], mag: [0.7, -1] };
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Mount the turntable in `canvas`. Returns { setMods(mods) -> Promise, focus(slot|null), dispose() }. */
export function makeTurntable(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMappingExposure = 1.25;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x30302a, 2.2));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(3, 6, 8);
  const rim = new THREE.DirectionalLight(0x9fb7ff, 1.2);
  rim.position.set(-6, 3, -6);
  scene.add(key, rim);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  const pivot = new THREE.Group(); // turns with the mouse
  scene.add(pivot);
  let ak = null;
  let yaw = -0.45, pitch = 0.12, spin = !reduced();
  const look = new THREE.Vector3(0.4, 0, 0), want = look.clone();
  let dist = 17, wantDist = 17;
  const ready = buildAk47().then((g) => { ak = g; ak.position.set(-0.4, 0.2, 0); pivot.add(ak); return g; });

  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; spin = false; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    yaw += (e.clientX - drag.x) * 0.008;
    pitch = Math.max(-0.9, Math.min(0.9, pitch + (e.clientY - drag.y) * 0.006));
    drag = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointerup', () => { drag = null; });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); wantDist = Math.max(5, Math.min(24, wantDist * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });

  function size() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio())) renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  let last = performance.now(), raf = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    size();
    if (spin) yaw += dt * 0.25;
    const k = reduced() ? 1 : 1 - Math.exp(-dt * 5);
    look.lerp(want, k);
    dist += (wantDist - dist) * k;
    pivot.rotation.set(0, yaw, 0);
    const at = look.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    camera.position.set(at.x, at.y + Math.sin(pitch) * dist, at.z + Math.cos(pitch) * dist);
    camera.lookAt(at);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    ready,
    async setMods(mods) { await ready; await applyMods(ak, mods); },
    focus(slot) {
      const f = FOCUS[slot];
      if (f) { want.set(f[0] - 0.4, f[1] + 0.2, 0); wantDist = 11; } else { want.set(0.4, 0, 0); wantDist = 17; }
    },
    dispose() { cancelAnimationFrame(raf); renderer.dispose(); },
  };
}
