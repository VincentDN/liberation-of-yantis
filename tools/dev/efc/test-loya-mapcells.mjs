/* Only the part of the map in view is drawn (89x): the picture is the same to the last point as with everything drawn, for the screen and the shadows,
   with one call per run too; far fewer triangles are handed over; a loose thing thrown elsewhere is still drawn there; a map that is let go leaves
   nothing behind.  node tools/dev/efc/test-loya-mapcells.mjs [map] */
import { openGame } from './harness.mjs';
const map = process.argv[2] || 'lotissement';
const { browser, page, errors } = await openGame({ noMap: true, w: 320, h: 180, settings: { map, mode: 'raid', quality: 'high', dynres: false, eco: false } });
const r = await page.evaluate(async (map) => {
  window.requestAnimationFrame = () => 1; LOCK.fallback = true; Math.random = efcRng(12345); await mapEnsure(map); startMatch({}); for (let i = 0; i < 3; i++) matchTick(1 / 30, false);
  for (const e of entities) { e.off = true; if (e.model) e.model.root.visible = false; } vmScene.visible = false;
  const E = EFC_CELLS, W = 320, H = 180, rt = new THREE.WebGLRenderTarget(W, H), info = renderer.info, p = new V3(); info.autoReset = false;
  { let best = 0; const b = (MAPL.def || MAP_DEFS[map]).bounds; for (let i = 0; i < 60; i++) { const id = navNode(lerp(b.x0, b.x1, 0.1 + 0.8 * Math.random()), 0, lerp(b.z0, b.z1, 0.1 + 0.8 * Math.random())); if (id < 0) continue; let n = 0; for (let k = 0; k < 6; k++) n += Math.min(40, (rayWorld(NAV.nx[id], NAV.ny[id] + 1.65, NAV.nz[id], -Math.sin(k * 1.05), 0, -Math.cos(k * 1.05), 40) || { t: 40 }).t); if (n > best) { best = n; p.set(NAV.nx[id], NAV.ny[id], NAV.nz[id]); } } } // an open place
  const look = (x, y, z, yaw, pitch) => { camera.position.set(x, y, z); camera.rotation.set(pitch, yaw, 0, 'YXZ'); camera.updateMatrixWorld(); updateMapDetail(); updateShadows(); updatePostFx(); };
  const shot = (old) => { // every shadow map new, then the world as it is, without the finishing effects
    if (!old) { csm.lights.forEach((l) => { l.shadow.needsUpdate = true; }); renderer.shadowMap.needsUpdate = true; } info.reset(); renderFrame(0); const n = [info.render.calls, info.render.triangles]; info.reset(); // (three.js sends changed points once per reset)
   
    const ac = renderer.autoClear; renderer.setRenderTarget(rt); renderer.autoClear = true; renderer.render(scene, camera); renderer.autoClear = ac; const px = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); renderer.setRenderTarget(null); return { px, n };
  };
  const diff = (a, b) => { let n = 0; for (let i = 0; i < a.px.length; i += 4) if (Math.max(Math.abs(a.px[i] - b.px[i]), Math.abs(a.px[i + 1] - b.px[i + 1]), Math.abs(a.px[i + 2] - b.px[i + 2])) > 8) n++; return n; };
  const whole = () => { E.off = true; const s = shot(); E.off = false; return s; }, out = { multi: !!renderer.getContext().getExtension('WEBGL_multi_draw'), same: [], single: [], tri: [0, 0] };
  for (let d = 0; d < 6; d++) {
    look(p.x, p.y + 1.65, p.z, d * 1.05, d === 5 ? -0.5 : 0); shot(); const a = whole(), b = shot(); E.single = true; const c = shot(); E.single = false;
    out.same.push(diff(a, b)); out.single.push(diff(b, c)); out.tri[0] += a.n[1]; out.tri[1] += b.n[1];
  }
  // the shadow maps may be some pictures old when the game eases off (89n): the view turned and moved as far as it allows, on shadows drawn before that
  const late = (off, turn, move) => { E.off = off; look(p.x, p.y + 1.65, p.z, 1, 0); shot(); camera.position.x += move * 0.95; camera.rotation.y += turn * 0.95; camera.updateMatrixWorld(); renderer.shadowMap.needsUpdate = false; const s = shot(true); E.off = false; return s; };
  out.late = []; for (const st of EFC_EASE.steps) { EFC_EASE.now = st; for (const k of [1, -1]) { const t = (st.turn || 0.026) * k, m = (st.move || 0.3) * k; out.late.push(diff(late(true, t, m), late(false, t, m))); } } EFC_EASE.now = EFC_EASE.steps[EFC_EASE.step];
  // the check sees a square that is missing
  const vis = efcCellsIn, box = efcCellsTestBox; efcCellsIn = efcCellsTestBox = () => false; E.views.length = 0; const hole = shot(); efcCellsIn = vis; efcCellsTestBox = box; E.views.length = 0; out.hole = diff(whole(), hole); // eslint-disable-line no-func-assign
  // a loose thing from the far side of the map, put down in front of the camera
  const joined = new Set(); for (const V of PHYS.variants.values()) for (const G of V.groups.values()) if (EFC_SMALL.of.has(G)) joined.add(G);
  const l = PHYS.bodies.filter((b) => b.state && b.G && joined.has(b.G) && b.p.distanceTo(p) > 20).sort((x, y) => y.G.efcReach - x.G.efcReach); out.loose = l.length;
  if (l.length) {
    let yaw = 0, far = 0; for (let k = 0; k < 12; k++) { const a = k * TAU / 12, h = rayWorld(p.x, p.y + 1.3, p.z, -Math.sin(a), 0, -Math.cos(a), 30), t = h ? h.t : 30; if (t > far) { far = t; yaw = a; } }
    look(p.x, p.y + 1.65, p.z, yaw, -0.3); const a = shot(), at = new V3(0, 0, -1.6).applyMatrix4(camera.matrixWorld), t = l[0];
    const was = t.p.clone(); t.p.copy(at); propWrite(t);
    look(p.x + 1e-4, p.y + 1.65, p.z, yaw, -0.3); const b = shot(), c = whole(); out.moved = [diff(a, b), diff(b, c), t.G.efcReach]; t.p.copy(was); propWrite(t);
  }
  out.pieces = E.pre.length; mapUnload(); out.left = [E.grid, E.pre.length, E.loose.length, E.views.length]; return out;
}, map);
await browser.close();
console.log(map, JSON.stringify(r), errors.slice(0, 3));
const ok = !errors.length && r.same.every((n) => n <= 2) && r.single.every((n) => n === 0) && r.late.every((n) => n <= 2) && r.tri[1] < r.tri[0] * 0.75 && r.hole > 1000 && r.pieces > 0 && (!r.loose || (r.moved[0] > 500 && r.moved[1] <= 2)) && r.left.every((x) => !x);
console.log(ok ? 'ok' : 'FAILED'); process.exit(ok ? 0 : 1);
