// The Bannerlord-style campaign camera, ported from Partisan's map/map-runtime.js: drag to pan, right-drag (or shift-drag)
// or Q/E to turn, scroll or +/- to zoom, WASD/arrows to move; it tilts toward the horizon as it comes down (HD-2D lens).
import * as T from 'three';
import {sample} from './geo.js';

const typing = e => e.target.closest?.('input, select, textarea, button, a, summary, [contenteditable]') || document.querySelector('dialog[open]');

/** {camera, field, stageEl, reducedMotion, onChange}. Returns the rig: {cam, place(dt), moving(), focus(x, z, d, instant), keyPan(dt), dispose()}. */
export function createCampaignCamera({camera, field, stageEl, reducedMotion, onChange = () => {}}) {
  const D0 = 820; // LoYa opens on the whole island (Partisan opened close on the band, at 95)
  const MAX = 1000;
  const cam = {x: 10, z: 20, d: D0, yaw: 0, tx: -10, tz: 30, td: D0, tyaw: 0};
  function place(dt) {
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 8);
    cam.x += (cam.tx - cam.x) * k;
    cam.z += (cam.tz - cam.z) * k;
    cam.d += (cam.td - cam.d) * k;
    cam.yaw += (cam.tyaw - cam.yaw) * k;
    // radians above the horizon: HD-2D keeps a steady, diorama-like tilt that lowers as the camera comes down
    const pitch = T.MathUtils.lerp(0.62, 1.05, T.MathUtils.smoothstep(cam.d, 40, 700));
    const gy = Math.max(0, sample(field, cam.x, cam.z));
    camera.position.set(
      cam.x + Math.sin(cam.yaw) * Math.cos(pitch) * cam.d,
      gy + Math.sin(pitch) * cam.d,
      cam.z + Math.cos(cam.yaw) * Math.cos(pitch) * cam.d,
    );
    camera.lookAt(cam.x, gy, cam.z);
    return gy;
  }
  const moving = () => Math.abs(cam.tx - cam.x) + Math.abs(cam.tz - cam.z) + Math.abs(cam.td - cam.d) + Math.abs(cam.tyaw - cam.yaw) > 0.001;
  const pan = (dx, dz) => {
    const c = Math.cos(cam.tyaw),
      s = Math.sin(cam.tyaw);
    cam.tx = T.MathUtils.clamp(cam.tx + dx * c + dz * s, -520, 520);
    cam.tz = T.MathUtils.clamp(cam.tz - dx * s + dz * c, -400, 400);
  };
  let drag = null;
  const down = e => {
    drag = {x: e.clientX, y: e.clientY, button: e.button};
    stageEl.setPointerCapture?.(e.pointerId);
  };
  const move = e => {
    if (!drag) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (drag.button === 2 || e.shiftKey) cam.tyaw -= dx * 0.005;
    else pan((-dx * cam.d) / 700, (-dy * cam.d) / 700);
    onChange();
  };
  const up = () => {
    drag = null;
    onChange();
  };
  const menu = e => e.preventDefault();
  const wheel = e => {
    e.preventDefault();
    cam.td = T.MathUtils.clamp(cam.td * Math.exp(e.deltaY * 0.0012), 28, MAX);
    onChange();
  };
  const keys = new Set();
  const keydown = e => {
    if (typing(e)) return;
    keys.add(e.key.toLowerCase());
    if (e.key === '+' || e.key === '=') cam.td = Math.max(28, cam.td * 0.85);
    if (e.key === '-') cam.td = Math.min(MAX, cam.td * 1.18);
    onChange();
  };
  const keyup = e => keys.delete(e.key.toLowerCase());
  const clear = () => keys.clear();
  stageEl.addEventListener('pointerdown', down);
  stageEl.addEventListener('pointermove', move);
  stageEl.addEventListener('pointerup', up);
  stageEl.addEventListener('contextmenu', menu);
  stageEl.addEventListener('wheel', wheel, {passive: false});
  addEventListener('keydown', keydown);
  addEventListener('keyup', keyup);
  addEventListener('blur', clear);
  function keyPan(dt) {
    if (document.querySelector('dialog[open]')) return keys.clear(); // a key held as a panel opens does not pan the map behind it
    const v = cam.d * dt * 0.9;
    if (keys.has('w') || keys.has('arrowup')) pan(0, -v);
    if (keys.has('s') || keys.has('arrowdown')) pan(0, v);
    if (keys.has('a') || keys.has('arrowleft')) pan(-v, 0);
    if (keys.has('d') || keys.has('arrowright')) pan(v, 0);
    if (keys.has('q')) cam.tyaw += dt * 1.2;
    if (keys.has('e')) cam.tyaw -= dt * 1.2;
  }
  /** Fly to (x, z), optionally to distance d; instant (or under reduced motion) jumps there. */
  function focus(x, z, d = null, instant = false) {
    cam.tx = x;
    cam.tz = z;
    if (d) cam.td = d;
    if (instant || reducedMotion) Object.assign(cam, {x: cam.tx, z: cam.tz, d: cam.td, yaw: cam.tyaw});
    onChange();
  }
  function dispose() {
    stageEl.removeEventListener('pointerdown', down);
    stageEl.removeEventListener('pointermove', move);
    stageEl.removeEventListener('pointerup', up);
    stageEl.removeEventListener('contextmenu', menu);
    stageEl.removeEventListener('wheel', wheel);
    removeEventListener('keydown', keydown);
    removeEventListener('keyup', keyup);
    removeEventListener('blur', clear);
  }
  return {cam, place, moving, focus, keyPan, dispose, dragging: () => !!drag};
}
