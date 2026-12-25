/* The order of drawing (89p): the shadow maps are the same to the last point, with fewer changes of kind on the way, and the texture that bends
   the grass is sent less often at Low and never left behind; High sends it at every picture as before.  node tools/dev/efc/test-loya-order.mjs */
import { openGame } from './harness.mjs';
const { browser, page } = await openGame({ noMap: true, w: 320, h: 180, settings: { quality: 'low', dynres: false } });
await page.evaluate(() => { LOCK.fallback = true; EFC_BATTLE_FIGHT.wait = 5; efcBattleStart('suburbs', 'heavy'); });
await page.waitForFunction(() => MATCH.state === 'playing', null, { timeout: 300000, polling: 300 });
const r = await page.evaluate(() => { window.requestAnimationFrame = () => 1; while (MATCH.time < 8) matchTick(1 / 30, false);
  frame(performance.now()); const gl = renderer.getContext();
  const mat = new THREE.ShaderMaterial({ uniforms: { d: { value: null } }, vertexShader: 'void main(){gl_Position=vec4(position.xy*2.,0.,1.);}', fragmentShader: 'uniform sampler2D d; void main(){ float v=texelFetch(d,ivec2(gl_FragCoord.xy),0).r; vec3 e=fract(v*vec3(1.,255.,65025.)); e.xy-=e.yz/255.; gl_FragColor=vec4(e,1.);}', depthTest: false, depthWrite: false });
  const sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat), cam = new THREE.Camera(); q.frustumCulled = false; sc.add(q);
  const read = () => csm.lights.map((l) => { const s = l.shadow.map, w = s.width, rt = new THREE.WebGLRenderTarget(w, w), D = s.depthTexture, h = renderer.properties.get(D).__webglTexture, b = new Uint8Array(w * w * 4);
    renderer.state.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(gl.TEXTURE_2D, h); const cm = gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.NONE);
    const mf = [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].map((p) => { const v = gl.getTexParameter(gl.TEXTURE_2D, p); gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST); return [p, v]; });
    mat.uniforms.d.value = D; const o = renderer.getRenderTarget(), au = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, w, w, b); renderer.setRenderTarget(o); renderer.shadowMap.enabled = au;
    renderer.state.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(gl.TEXTURE_2D, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, cm); for (const [p, v] of mf) gl.texParameteri(gl.TEXTURE_2D, p, v); rt.dispose(); return new Uint32Array(b.buffer); });
  let mixed = 0;
  const go = (off, half) => { EFC_ORDER.off = off; const f0 = efcSceneShadow; mixed = 0;
    efcSceneShadow = function (x, y) { const g = f0(x, y), l = g.children; if (half) l.length >>= 1; for (let i = 1; i < l.length; i++) if (!!l[i].isSkinnedMesh !== !!l[i - 1].isSkinnedMesh) mixed++; return g; };
    csm.lights.forEach((l) => { l.shadow.needsUpdate = true; }); renderer.shadowMap.needsUpdate = true; renderFrame(0); efcSceneShadow = f0; return read(); };
  const diff = (x, y) => x.map((m, i) => { let k = 0; for (let p = 0; p < m.length; p++) if (m[p] !== y[i][p]) k++; return k; });
  go(true); const a = go(true), mOld = mixed, b = go(false), mNew = mixed, h = go(true, true); EFC_ORDER.off = false;
  // (eased: 89n then calls for it every other picture only, so each of its pictures is sent, and every other of them from the second step on)
  // the grass: how many of 12 pictures send something when a piece changes at each
  const sent = (tier, step) => { const t0 = RQ.tier, s0 = EFC_EASE.step; RQ.tier = tier; EFC_EASE.step = step; EFC_EASE.now = EFC_EASE.steps[step]; let n = 0; const ts = gl.texSubImage2D; let hit = false; gl.texSubImage2D = function () { hit = true; return ts.apply(gl, arguments); };
    for (let i = 0; i < 12; i++) { hit = false; BEND.tile[0] = 1; BEND.tiles.push(0); bendFlush(); if (hit) n++; } gl.texSubImage2D = ts; for (let i = 0; i < 3; i++) bendFlush(); RQ.tier = t0; EFC_EASE.step = s0; EFC_EASE.now = EFC_EASE.steps[s0]; return [n, BEND.tiles.length]; };
  return { order: diff(a, b), half: diff(a, h), mOld, mNew, high: sent('high', 0), low: sent('low', 0), eased: sent('low', 1), eased2: sent('low', 2) };
});
await browser.close();
console.log(JSON.stringify(r));
const ok = r.order.every((n) => n === 0) && r.half.every((n) => n > 100) && r.mNew < r.mOld && r.mNew <= 3 && r.high[0] === 12 && r.low[0] === 6 && r.eased[0] === 12 && r.eased2[0] === 6 && [r.high, r.low, r.eased, r.eased2].every((x) => x[1] === 0);
console.log(ok ? 'ok' : 'FAILED'); process.exit(ok ? 0 : 1);
