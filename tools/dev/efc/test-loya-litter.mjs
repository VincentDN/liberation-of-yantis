/* Less throwaway memory a picture (U03, 89za): the picture is the same to the last point with and without it, also right after a material was changed; three.js no longer works
   out the same programs at every picture; soldiers' models are quick to read; the rewritten sums give what the old ones gave; an ally's pace leaves his gun as it was.
   node tools/dev/efc/test-loya-litter.mjs [map] */
import { openGame, launchEfcBrowser } from './harness.mjs';
const map = process.argv[2] || 'lotissement';
const { browser, page, errors } = await openGame({ noMap: true, browser: await launchEfcBrowser(['--mute-audio', '--js-flags=--allow-natives-syntax']), w: 320, h: 180, settings: { map, mode: 'raid', quality: 'high', dynres: false, eco: false } });
const r = await page.evaluate(async (map) => {
  window.requestAnimationFrame = () => 1; LOCK.fallback = true; Math.random = efcRng(12345); await mapEnsure(map); startMatch({}); for (let i = 0; i < 30; i++) matchTick(1 / 30, false);
  const W = 320, H = 180, L = EFC_LITTER, out = {}, rt = new THREE.WebGLRenderTarget(W, H), me = PL.ent, info = renderer.info; info.autoReset = false;
  const shot = (off) => { L.off = off; csm.lights.forEach((l) => { l.shadow.needsUpdate = true; }); renderer.shadowMap.needsUpdate = true; info.reset(); renderFrame(0); info.reset();
    const ac = renderer.autoClear; renderer.setRenderTarget(rt); renderer.autoClear = true; renderer.render(scene, camera); renderer.autoClear = ac; const px = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); renderer.setRenderTarget(null); L.off = false; return px; };
  const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 2) n++; return n; };
  // two see-through panes with two sides, in front of the camera, one of them curved: back and front both show
  const at = camera.position.clone().add(new V3(0, 0, -2).applyQuaternion(camera.quaternion)), mat = new THREE.MeshStandardMaterial({ color: 0x3070c0, transparent: true, opacity: 0.5, side: THREE.DoubleSide });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), mat); ball.position.copy(at); scene.add(ball);
  const many = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), mat, 2); many.setMatrixAt(0, new THREE.Matrix4().setPosition(at.x + 0.5, at.y, at.z)); many.setMatrixAt(1, new THREE.Matrix4().setPosition(at.x - 0.5, at.y, at.z)); scene.add(many);
  shot(false); shot(false); out.same = []; const yaw0 = camera.rotation.y;
  for (let i = 0; i < 5; i++) { camera.rotation.y = yaw0 + (i % 5) * 0.5; camera.updateMatrixWorld(); updateShadows(); const a = shot(true), b = shot(false), c = shot(false), d = shot(true); out.same.push(diff(a, b), diff(b, c), diff(c, d)); }
  camera.rotation.y = yaw0; camera.updateMatrixWorld(); updateShadows();
  const seen = shot(false); ball.visible = many.visible = false; out.shows = diff(seen, shot(false)); ball.visible = many.visible = true;
  // the material itself changes: nothing kept may outlive that
  shot(false); out.changed = [];
  const change = (f) => { const was = shot(false); f(); mat.needsUpdate = true; const now = shot(false), old = shot(true); out.changed.push([diff(was, now), diff(now, old)]); };
  change(() => { mat.flatShading = true; mat.color.set(0xd02020); }); change(() => { mat.emissive.set(0x00a000); mat.fog = false; mat.map = new THREE.DataTexture(new Uint8Array([255, 255, 0, 255]), 1, 1); mat.map.needsUpdate = true; });
  change(() => { mat.side = THREE.FrontSide; mat.opacity = 0.9; }); change(() => { mat.side = THREE.DoubleSide; mat.transparent = false; }); change(() => { mat.transparent = true; mat.opacity = 0.3; });
  // the programs: how often three.js starts from nothing (it calls customProgramCacheKey each time)
  { const P = THREE.Material.prototype, was = P.customProgramCacheKey; let n = 0; P.customProgramCacheKey = function () { n++; return was.call(this); }; shot(true); out.keysOld = n; shot(false); shot(false); n = 0; shot(false); out.keysNew = n; P.customProgramCacheKey = was; }
  scene.remove(ball); scene.remove(many);
  const quick = (0, eval)('(o) => %HasFastProperties(o)'), men = entities.filter((e) => !e.isPlayer && e.model); out.men = men.length; out.quick = men.filter((e) => quick(e.model) && quick(e)).length;
  // walls between two places, as it was written before
  const old = (x0, z0, h0, x1, z1, h1) => { const top = Math.max(h0, h1), low = Math.min(h0, h1), dx = x1 - x0, dz = z1 - z0;
    for (const c of queryBoxes(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1))) { if (c.ray || c.y1 <= top + 0.3 || c.y0 >= low + 1.7) continue; let t0 = 0, t1 = 1;
      for (const [o, d, lo, hi] of [[x0, dx, c.x0 + 0.005, c.x1 - 0.005], [z0, dz, c.z0 + 0.005, c.z1 - 0.005]]) { if (Math.abs(d) < 1e-9) { if (o <= lo || o >= hi) { t0 = 2; break; } continue; } const u = (lo - o) / d, v = (hi - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
      if (t0 < t1) return false; } return true; };
  out.links = [0, 0, 0]; for (let i = 0; i < 20000; i++) { const id = Math.floor(Math.random() * NAV.count), x = NAV.nx[id], y = NAV.ny[id], z = NAV.nz[id], k = i % 4, q = [x, z, y, x + (k === 1 ? 0 : 6 * Math.random() - 3), z + (k === 2 ? 0 : 6 * Math.random() - 3), y + Math.random() * 0.5], a = old(...q), b = navLinkClear(...q); out.links[a ? 0 : 1]++; if (a !== b) out.links[2]++; }
  { const E = EFC_CELLS, B = E.grid.box; out.boxes = [0, 0, 0]; for (const V of E.views) for (const T of [V.T, V.sun]) if (T) for (let q = 0, o = 0; q < E.grid.n; q++, o += 6) { if (B[o] > B[o + 3]) continue; const x = (B[o] + B[o + 3]) / 2, y = (B[o + 1] + B[o + 4]) / 2, z = (B[o + 2] + B[o + 5]) / 2, a = efcCellsTest(T, x, y, z, B[o + 3] - x, B[o + 4] - y, B[o + 5] - z); out.boxes[a ? 0 : 1]++; if (a !== efcCellsTestBox(T, B, o)) out.boxes[2]++; } }
  // a quick ally: faster by his number, and the gun is the same object with the same number after it
  { const ap = efcApOf, w = armsW(me), def = w.def, move = def.move, go = (k) => { efcApOf = (e) => (e === me ? { ...ap(e), speed: k } : ap(e)); me.vel.set(0, 0, 0); const at = me.pos.clone(); let v = 0; for (let i = 0; i < 20; i++) { me.input.mz = 1; me.input.mx = 0; ctlMove(me, 1 / 60); v = Math.max(v, hyp(me.vel.x, me.vel.z)); } me.pos.copy(at); me.vel.set(0, 0, 0); return v; }; // eslint-disable-line no-func-assign
    out.pace = [go(1), go(1.2)]; efcApOf = ap; out.gun = w.def === def && def.move === move; } // eslint-disable-line no-func-assign
  out.sides = L.sides; return out;
}, map);
await browser.close();
console.log(map, JSON.stringify(r), errors.slice(0, 3));
let bad = 0; const ok = (v, t) => { console.log(v ? 'ok  ' : 'FAIL', t); if (!v) bad++; };
ok(r.same.every((n) => n === 0), 'the same picture with and without'); ok(r.shows > 500, 'the see-through things are in it');
ok(r.changed.every((c) => c[0] > 300 && c[1] === 0), 'a changed material shows at once, as before');
ok(r.keysNew <= 2 && r.keysOld > 8, `programs worked out anew a picture: ${r.keysOld} before, ${r.keysNew} now`);
ok(r.men > 5 && r.quick === r.men, 'soldiers and their models are quick to read');
ok(r.links[0] > 500 && r.links[1] > 500 && !r.links[2], 'the same walls between places'); ok(r.boxes[0] > 50 && r.boxes[1] > 50 && !r.boxes[2], 'the same squares of the map in view');
ok(r.pace[1] > r.pace[0] * 1.1 && r.gun, 'a quick ally is quicker and his gun unchanged'); ok(!errors.length, 'no errors');
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
