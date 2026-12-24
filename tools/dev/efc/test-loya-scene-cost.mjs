// LoYa: the same picture with less handed over (89i-efc-loya-scenelite.js). Compared with the old way (EFC_SCENE.off) in one raid: every thing
// that casts is in the shadow maps, alone or in a joined piece of the same triangles; the skins get the same matrices; the scene is whole again
// after each picture; opened and removed containers leave the joined piece; nothing of a map stays when it goes. Headless, muted.
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const { browser, page, errors } = await openGame({ noMap: true, browser: await launchEfcBrowser(['--mute-audio']), w: 320, h: 180, settings: { map: 'claudov', mode: 'raid', quality: 'high', dynres: false } });
try {
  const r = await page.evaluate(async () => {
    LOCK.fallback = true; await mapEnsure('claudov'); window.requestAnimationFrame = () => 1;
    const out = {}, S = EFC_SCENE, tri = (g) => (g.index || g.attributes.position).count / 3, sum = (l) => l.reduce((a, b) => a + b, 0);
    out.groups = S.map.length; out.mapTris = S.map.every((G) => tri(G.near.geometry) === sum(G.of.map((m) => tri(m.geometry))) && tri(G.far.geometry) <= tri(G.near.geometry) && G.of.every((m) => (m.layers.mask & 3) === G.near.layers.mask));
    startMatch({}); let T = performance.now(); const go = (n) => { for (let i = 0; i < n; i++) frame(T += 16.7); }; go(30);
    // twelve men round the player, some near, some far, walking
    const men = entities.filter((e) => !e.isPlayer && e.model).slice(0, 12), me = PL.ent;
    men.forEach((e, i) => { e.off = false; e.alive = true; e.model.root.visible = true; const a = i * TAU / 12, d = 6 + i * 6; e.pos.set(me.pos.x + Math.sin(a) * d, me.pos.y, me.pos.z + Math.cos(a) * d); for (let k = 0; k < 5; k++) animSoldier(e, 1 / 60); });
    const rb = renderer.renderBufferDirect, cams = csm.lights.map((l) => l.shadow.camera);
    const picture = (off) => {
      S.off = off; const sh = cams.map(() => new Set()), screen = new Set(), pre = new Set(); let calls = 0;
      renderer.renderBufferDirect = function (cam, sc, geo, mat, o) { calls++; const i = cams.indexOf(cam); if (mat.isMeshDepthMaterial && i >= 0) sh[i].add(o); else if (cam === camera) (scene.overrideMaterial ? pre : screen).add(o); return rb.apply(this, arguments); };
      updateSoldierLods(); updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true; renderer.info.reset(); renderFrame(0); renderer.renderBufferDirect = rb;
      return { sh, screen, pre, calls, skins: men.map((e) => Array.from(e.model.lod.lo.skeleton.boneMatrices)) };
    };
    const kids = () => { let n = 0; scene.traverse(() => n++); return n; };
    S.noCull = true; const old = picture(true), n0 = kids(), now = picture(false); S.off = false; S.noCull = false;
    out.calls = [old.calls, now.calls]; out.kids = [n0, kids() - (S.crates ? S.crates.screen.length : 0)]; out.auto = men.every((e) => e.model.root.matrixWorldAutoUpdate && e.model.root.children.length > 31);
    const small = EFC_SMALL.parts.flatMap((E) => E.parts), cloth = TOILES.filter((T) => T.efcAt !== undefined);
    const joined = new Set([...S.map.flatMap((G) => G.of), ...(S.crates ? S.crates.of : []), ...small, ...cloth.map((T) => T.mesh)]);
    // a gun's shadow is in his body's one piece (89n); a far man's magazine is in his gun's one piece: drawn through its neighbour
    const covered = (o, set) => set.has(o) || joined.has(o) || (o.userData.gunLod === 'sh' && men.some((e) => e.model.gun === o.parent && set.has(e.model.lod.lo))) || (o.userData.gunWhole === null && o.parent.children.some((x) => x.userData.gunWhole && set.has(x)));
    out.lost = old.sh.map((s, i) => [...s].filter((o) => !covered(o, now.sh[i])).map((o) => o.name || o.type)); out.lostScreen = [...old.screen].filter((o) => !now.screen.has(o) && !joined.has(o)).map((o) => o.name || o.type);
    out.proxies = cams.map((c, i) => S.map.filter((G) => now.sh[i].has(i ? G.far : G.near)).length); out.wrong = cams.some((c, i) => S.map.some((G) => G.far !== G.near && G.far.geometry !== G.near.geometry && now.sh[i].has(i ? G.near : G.far)));
    out.skins = Math.max(...men.flatMap((e, i) => old.skins[i].map((v, k) => Math.abs(v - now.skins[i][k]))));
    // a man who moves is drawn where he is, at once; one who did not is not computed again
    let ups = 0; const up = THREE.Matrix4.prototype.toArray, e = men.find((x) => x.model.root.scale.x === 1 && !x.efcShield), x0 = e.model.lod.lo.skeleton.boneMatrices[12]; e.pos.x += 1; animSoldier(e, 1 / 60); picture(false); out.moved = e.model.lod.lo.skeleton.boneMatrices[12] - x0;
    THREE.Matrix4.prototype.toArray = function (a) { if (a === e.model.lod.lo.skeleton.boneMatrices) ups++; return up.apply(this, arguments); }; picture(false); out.still = ups; e.pos.x += 1; animSoldier(e, 1 / 60); picture(false); out.once = ups; THREE.Matrix4.prototype.toArray = up;
    // small loose things and cloth (89j): the same triangles in the same places, also after one was hit; only its own points are sent again
    const P = EFC_SMALL.geo.position, N = EFC_SMALL.geo.normal, casts = small.filter((m) => m.castShadow), all = (l) => sum(l.map((m) => tri(m.geometry) * m.count));
    out.small = { parts: small.length, screen: EFC_SMALL.screen.length, cloth: cloth.length, tris: [all(small), sum(EFC_SMALL.screen.map((m) => tri(m.geometry)))], shade: [all(casts) + sum(cloth.map((T) => tri(T.mesh.geometry))), sum(EFC_SMALL.live.map((m) => tri(m.geometry)))],
      live: now.sh.map((s) => EFC_SMALL.live.filter((m) => s.has(m)).length), shown: EFC_SMALL.screen.every((m) => now.screen.has(m) && !old.screen.has(m)) && small.every((m) => !now.screen.has(m)) };
    const v = new V3(), n = new V3(), M4 = new THREE.Matrix4(), M3 = new THREE.Matrix3(), apart = () => { let d = 0; for (const E of EFC_SMALL.parts) for (const b of E.G.bodies) { let at = E.at + E.n * b.vi; for (const m of E.parts) { m.getMatrixAt(b.vi, M4); const g = m.geometry.attributes; M3.getNormalMatrix(M4); for (let i = 0; i < g.position.count; i++, at++) { v.fromBufferAttribute(g.position, i).applyMatrix4(M4); d = Math.max(d, Math.abs(v.x - P.getX(at)), Math.abs(v.y - P.getY(at)), Math.abs(v.z - P.getZ(at))); if (b.state) { n.fromBufferAttribute(g.normal, i).applyMatrix3(M3).normalize(); d = Math.max(d, Math.abs(n.x - N.getX(at)), Math.abs(n.y - N.getY(at)), Math.abs(n.z - N.getZ(at))); } } } } return d; };
    out.apart = [apart()]; const E = EFC_SMALL.parts.find((x) => x.G.bodies.some((b) => b.state === 1 && !b.d.fixed)), hit = E.G.bodies.find((b) => b.state === 1), p0 = hit.p.clone(), ver = P.version; go(1); out.idle = P.version - ver;
    propWake(hit, true); hit.vel.set(1, 4, 0); let sent = 0; const keep = efcSmallTouch; efcSmallTouch = (at, a, b) => { if (at === P) sent = Math.max(sent, b - a); keep(at, a, b); }; go(12); efcSmallTouch = keep;
    out.apart.push(apart()); out.hit = [hit.p.distanceTo(p0), sent === E.n, P.version > ver, P.updateRange.count]; propHide(hit); picture(false); out.apart.push(apart());
    const C1 = cloth[0], tp = C1.mesh.geometry.attributes.position; toilesBlast(C1.sph.center, 6); camera.updateMatrixWorld(); const tv = tp.version; go(6); let td = 0; for (let i = 0; i < C1.T.n * 3; i++) td = Math.max(td, Math.abs(C1.sim.p[i] - tp.array[C1.efcAt * 3 + i])); out.cloth = [td, tp.version > tv];
    // containers: one opens, one goes
    const C = () => ({ of: S.crates.of.length, tris: tri(S.crates.geometry), screen: sum(S.crates.screen.map((m) => tri(m.geometry))), all: EFC_WM.meshes.size, layers: S.crates.of.every((m) => m.layers.mask === 0) }); out.crates = [C()];
    const [a, b] = [...EFC_W.map.values()]; a.items.length = 0; efcWorldMeshSet(a); picture(false); out.crates.push({ ...C(), mats: S.crates.screen.length }); efcWorldMeshDel(b.id); picture(false); out.crates.push(C()); out.gone = S.crates.of.every((m) => m.name !== 'efc-container-' + b.id);
    picture(true); out.whole = !S.crates && [...EFC_WM.meshes.values()].every((m) => m.layers.mask & 1) && !scene.children.some((m) => m.name === 'containers'); picture(false);
    markPrepass(scene); out.marked = S.crates.of.every((m) => m.layers.mask === 0);
    // men whose shadow can't reach the picture are left out of the shadow maps: all round, on the ground and on a roof, the picture is the same to the pixel
    S.off = false; const W = 480, H = 270, rt = new THREE.WebGLRenderTarget(W, H), clear = renderer.autoClear; // (the scene alone: the finished picture has film grain)
    const shot = (no) => { S.noCull = no; picture(false); renderer.setRenderTarget(rt); renderer.autoClear = true; renderer.render(scene, camera); renderer.autoClear = clear; const p = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, p); renderer.setRenderTarget(null); return p; };
    // an open place: sky above, nothing within 14 m
    const open = (p) => { if (rayWorld(p.x, p.y + 1.5, p.z, 0.3, 0.9, 0.3, 60)) return 0; let n = 0; for (let i = 0; i < 12; i++) n += Math.min(25, (rayWorld(p.x, p.y + 1.5, p.z, Math.sin(i * TAU / 12), 0, Math.cos(i * TAU / 12), 25) || { t: 25 }).t); return n; };
    const spots = []; for (let i = 0; i < 3000; i++) { const x = me.pos.x + (Math.random() - 0.5) * 120, z = me.pos.z + (Math.random() - 0.5) * 120, h = rayWorld(x, 40, z, 0, -1, 0, 80); if (h && 40 - h.t < 3) spots.push(new V3(x, 40 - h.t, z)); } const at = spots.map((p) => [open(p), p]).sort((a, b) => b[0] - a[0])[0][1];
    const other = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 1) n++; return n; }; out.cull = { same: [], cull: [], uncast: [] };
    camera.position.copy(at).setY(at.y + 1.7);
    for (let k = 0; k < 8; k++) {
      men.forEach((m, i) => { const a = i * TAU / 12, d = 5 + (i * 5 + k * 3) % 20; m.pos.set(at.x + Math.sin(a) * d, at.y + (i % 4 === k % 4 ? 7 : 0), at.z + Math.cos(a) * d); animSoldier(m, 1 / 60); }); camera.rotation.set(k % 2 ? -0.35 : 0, k * TAU / 8, 0, 'YXZ'); camera.updateMatrixWorld(true);
      shot(true); const a = shot(true), b = shot(true), c = shot(false); out.cull.uncast.push(S.uncast); out.cull.same.push(other(a, b)); out.cull.cull.push(other(a, c)); 
      if (k === 0) { const s = men.map((m) => m.model.root.visible); men.forEach((m) => { m.model.root.visible = false; }); out.cull.men = other(a, shot(true)); out.cull.sum = a.reduce((x, y) => x + y, 0); men.forEach((m, i) => { m.model.root.visible = s[i]; }); }
    }
    S.noCull = false; mapUnload(); renderFrame(0); out.left = S.map.length + EFC_SMALL.live.length + EFC_SMALL.of.size + (EFC_SMALL.geo ? 1 : 0);
    return out;
  });
  console.log(JSON.stringify(r));
  assert.ok(r.groups > 0 && r.mapTris, 'the joined map pieces have the triangles of their parts'); assert.ok(r.calls[1] < r.calls[0] * 0.8, 'fewer draw calls');
  assert.equal(r.kids[0], r.kids[1]); assert.ok(r.auto, 'the scene is whole again'); assert.deepEqual(r.lost, [[], [], []]); assert.deepEqual(r.lostScreen, []);
  assert.ok(r.proxies.every((n) => n > 0) && !r.wrong); assert.ok(r.skins < 1e-6); assert.ok(Math.abs(r.moved) > 0.5); assert.equal(r.still, 0); assert.equal(r.once, 32);
  const [c0, c1, c2] = r.crates; assert.ok(c0.of === c0.all && c0.layers && c0.screen === c0.tris && c1.of === c1.all && c1.mats === 2 && c2.of === c2.all && c2.all === c0.all - 1 && r.gone && r.whole && r.marked, 'containers');
  const q = r.small; assert.ok(q.parts > 10 && q.screen < q.parts && q.cloth > 0 && q.shown && q.live.every((n) => n > 0), 'small things and cloth are joined'); assert.equal(q.tris[0], q.tris[1]); assert.equal(q.shade[0], q.shade[1]);
  assert.ok(r.apart.length === 3 && r.apart.every((d) => d < 1e-4), 'small things are drawn where they are'); assert.equal(r.idle, 0); assert.ok(r.hit[0] > 0.1 && r.hit[1] && r.hit[2] && r.hit[3] === -1, 'one thing moves alone'); assert.ok(r.cloth[0] < 1e-6 && r.cloth[1], 'cloth');
  assert.ok(r.cull.men > 0 && r.cull.uncast.every((n) => n > 0), 'men seen and left out'); assert.deepEqual(r.cull.cull, r.cull.same, 'the same picture without them');
  assert.equal(r.left, 0); assert.deepEqual(errors, []); console.log('scene cost: OK');
} finally { await browser.close(); }
