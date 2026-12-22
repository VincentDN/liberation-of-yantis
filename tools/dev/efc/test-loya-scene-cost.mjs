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
    const old = picture(true), n0 = kids(), now = picture(false); S.off = false;
    out.calls = [old.calls, now.calls]; out.kids = [n0, kids() - (S.crates ? S.crates.screen.length : 0)]; out.auto = men.every((e) => e.model.root.matrixWorldAutoUpdate && e.model.root.children.length > 31);
    const joined = new Set([...S.map.flatMap((G) => G.of), ...(S.crates ? S.crates.of : [])]);
    // a far man's magazine is in his gun's one piece: drawn through its neighbour
    const covered = (o, set) => set.has(o) || joined.has(o) || (o.userData.gunWhole === null && o.parent.children.some((x) => x.userData.gunWhole && set.has(x)));
    out.lost = old.sh.map((s, i) => [...s].filter((o) => !covered(o, now.sh[i])).map((o) => o.name || o.type)); out.lostScreen = [...old.screen].filter((o) => !now.screen.has(o) && !joined.has(o)).map((o) => o.name || o.type);
    out.proxies = cams.map((c, i) => S.map.filter((G) => now.sh[i].has(i ? G.far : G.near)).length); out.wrong = cams.some((c, i) => S.map.some((G) => G.far !== G.near && G.far.geometry !== G.near.geometry && now.sh[i].has(i ? G.near : G.far)));
    out.skins = Math.max(...men.flatMap((e, i) => old.skins[i].map((v, k) => Math.abs(v - now.skins[i][k]))));
    // a man who moves is drawn where he is, at once; one who did not is not computed again
    let ups = 0; const up = THREE.Matrix4.prototype.toArray, e = men.find((x) => x.model.root.scale.x === 1 && !x.efcShield), x0 = e.model.lod.lo.skeleton.boneMatrices[12]; e.pos.x += 1; animSoldier(e, 1 / 60); picture(false); out.moved = e.model.lod.lo.skeleton.boneMatrices[12] - x0;
    THREE.Matrix4.prototype.toArray = function (a) { if (a === e.model.lod.lo.skeleton.boneMatrices) ups++; return up.apply(this, arguments); }; picture(false); out.still = ups; e.pos.x += 1; animSoldier(e, 1 / 60); picture(false); out.once = ups; THREE.Matrix4.prototype.toArray = up;
    // containers: one opens, one goes
    const C = () => ({ of: S.crates.of.length, tris: tri(S.crates.geometry), screen: sum(S.crates.screen.map((m) => tri(m.geometry))), all: EFC_WM.meshes.size, layers: S.crates.of.every((m) => m.layers.mask === 0) }); out.crates = [C()];
    const [a, b] = [...EFC_W.map.values()]; a.items.length = 0; efcWorldMeshSet(a); picture(false); out.crates.push({ ...C(), mats: S.crates.screen.length }); efcWorldMeshDel(b.id); picture(false); out.crates.push(C()); out.gone = S.crates.of.every((m) => m.name !== 'efc-container-' + b.id);
    picture(true); out.apart = !S.crates && [...EFC_WM.meshes.values()].every((m) => m.layers.mask & 1) && !scene.children.some((m) => m.name === 'containers'); picture(false);
    markPrepass(scene); out.marked = S.crates.of.every((m) => m.layers.mask === 0);
    S.off = false; mapUnload(); renderFrame(0); out.left = S.map.length;
    return out;
  });
  console.log(JSON.stringify(r));
  assert.ok(r.groups > 0 && r.mapTris, 'the joined map pieces have the triangles of their parts'); assert.ok(r.calls[1] < r.calls[0] * 0.8, 'fewer draw calls');
  assert.equal(r.kids[0], r.kids[1]); assert.ok(r.auto, 'the scene is whole again'); assert.deepEqual(r.lost, [[], [], []]); assert.deepEqual(r.lostScreen, []);
  assert.ok(r.proxies.every((n) => n > 0) && !r.wrong); assert.ok(r.skins < 1e-6); assert.ok(Math.abs(r.moved) > 0.5); assert.equal(r.still, 0); assert.equal(r.once, 31);
  const [c0, c1, c2] = r.crates; assert.ok(c0.of === c0.all && c0.layers && c0.screen === c0.tris && c1.of === c1.all && c1.mats === 2 && c2.of === c2.all && c2.all === c0.all - 1 && r.gone && r.apart && r.marked, 'containers');
  assert.equal(r.left, 0); assert.deepEqual(errors, []); console.log('scene cost: OK');
} finally { await browser.close(); }
