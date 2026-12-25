// LoYa: big fights stay cheap to draw (89g-efc-loya-shadowlite.js, 89h-efc-loya-animlite.js). Every imported gun has a light version for distance,
// one shadow piece plus the magazine; the map has one for the two far shadow maps; bodies are swapped for a thinned one only while the shadow maps are drawn; a shield and a wreck cast one
// piece; a soldier out of sight is posed every other step with the time of both, one in sight at every step. Headless, muted.
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const { browser, page, errors } = await openGame({ noMap: true, browser: await launchEfcBrowser(['--mute-audio']), w: 320, h: 180, settings: { map: 'simoun', quality: 'high', dynres: false } });
try {
  const r = await page.evaluate(async () => {
    LOCK.fallback = true; await mapEnsure('simoun'); window.requestAnimationFrame = () => 1;
    const tri = (g) => (g.index || g.attributes.position).count / 3, out = { guns: {} };
    out.ready = entities.filter((e) => !e.isPlayer && !Object.values(worldGunGeometry(e.weapon.key).lo).some((g) => g && EFC_LITE.guns.has(g))).length;
    startMatch({}); out.cold = entities.filter((e) => e.model && !EFC_LITE.bodies.has(e.model.lod.lo.geometry)).map((e) => e.model.lod.skin);
    for (const k of ['ak74m', 'qhb', 'spear', 'rpk', 'm9']) {
      const W = worldGunGeometry(k), raw = [W.lo, W.mag.lo].flatMap((p) => Object.values(p)).filter(Boolean).reduce((a, g) => a + tri(g), 0), M = buildWorldGun(k).group.children, of = (l) => M.filter((m) => m.userData.gunLod === l);
      const sum = (l, f) => of(l).reduce((a, m) => a + tri(m.userData.lite[f]), 0);
      out.guns[k] = { raw, near: sum('lo', 0), far: sum('lo', 1), shadow: sum('sh', 0), shadowFar: sum('sh', 1), pieces: M.filter((m) => m.castShadow).length, screen: of('sh').every((m) => m.layers.mask === MASK_SHADOW), nan: M.some((m) => (m.userData.lite || []).some((g) => g.attributes.position.array.some((v) => !isFinite(v)))) };
    }
    // bodies: the shadow maps see the thinned one, the screen never does
    const e = entities.find((x) => !x.isPlayer && x.alive), lo = e.model.lod.lo, full = lo.geometry, seen = new Set(), rb = renderer.renderBufferDirect;
    renderer.renderBufferDirect = function (cam, sc, geo, mat, o) { if (o === lo) seen.add((mat.isMeshDepthMaterial ? 'shadow ' : 'screen ') + (geo === full ? 'full' : 'thin')); return rb.apply(this, arguments); };
    const cam0 = [camera.position.clone(), camera.quaternion.clone()]; camera.position.copy(PL.ent.pos).setY(PL.ent.pos.y + 1.7); camera.rotation.set(0, PL.yaw, 0, 'YXZ'); camera.updateMatrixWorld(true); // (he must be in the picture)
    const f = (n) => new V3(-Math.sin(PL.yaw), 0, -Math.cos(PL.yaw)).multiplyScalar(n).add(PL.ent.pos);
    e.pos.copy(f(9)); for (let i = 0; i < 3; i++) { animSoldier(e, 0.016); updateSoldierLods(); updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true; renderFrame(0); }
    renderer.renderBufferDirect = rb; out.body = [...seen].sort(); out.back = lo.geometry === full; out.thin = [tri(full), tri(efcBodyShadowGeo(full)), tri(efcBodyShadowGeo(full, true))];
    out.shield = (() => { let n = 0; efcShwBuild().traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; })();
    camera.position.copy(cam0[0]); camera.quaternion.copy(cam0[1]); camera.updateMatrixWorld(true);
    // the map: the thinned pieces (since 89x joined ones) reach the two far shadow maps only, never the near one or the screen
    const lite = WORLD.meshes.filter((m) => m.userData.lite), joined = EFC_SCENE.map.filter((J) => J.far.geometry !== J.near.geometry), full0 = new Map([...lite.map((m) => [m, m.geometry]), ...joined.flatMap((J) => [[J.near, J.near.geometry], [J.far, J.near.geometry]])]), map = new Set(), size = csm.lights.map((l) => l.shadow.camera);
    renderer.renderBufferDirect = function (cam, sc, geo, mat, o) { if (full0.has(o)) map.add((mat.isMeshDepthMaterial ? 'shadow ' + size.indexOf(cam) : 'screen') + (geo === full0.get(o) ? ' full' : ' thin')); return rb.apply(this, arguments); };
    updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true; renderFrame(0); renderer.renderBufferDirect = rb;
    out.map = [...map].sort(); out.lite = lite.length + joined.length; out.mapBack = lite.every((m) => m.geometry === full0.get(m));
    // a real frame after a sharp turn: all three maps are drawn again
    const drawn = new Set(); renderer.renderBufferDirect = function (cam, sc, geo, mat) { if (mat.isMeshDepthMaterial && size.includes(cam)) drawn.add(size.indexOf(cam)); return rb.apply(this, arguments); };
    PL.yaw = PL.ent.yaw += 0.5; frame(performance.now() + 50); PL.yaw = PL.ent.yaw += 0.5; drawn.clear(); frame(performance.now() + 100); renderer.renderBufferDirect = rb; out.maps = [...drawn].sort();
    // posing: what reaches the engine for one man behind the player and one before him
    const pose = (where, dt) => { const got = [], S0 = e.model.phase, base = poseSoldier; poseSoldier = function (x, d) { if (x === e) got.push(d); return base.apply(this, arguments); }; const t = MATCH.time; for (let i = 0; i < 8; i++) { e.pos.copy(where); updateB(dt, t); } poseSoldier = base; return { n: got.length, S0, sum: +got.reduce((a, b) => a + b, 0).toFixed(3), most: Math.max(...got) }; };
    const updateB = (dt, t) => { const k = entities.slice(); for (const x of k) if (x !== e && !x.isPlayer) entities.splice(entities.indexOf(x), 1); botsTick(dt, t); entities.length = 0; entities.push(...k); };
    camera.position.copy(PL.ent.pos).setY(PL.ent.pos.y + 1.7); camera.rotation.set(0, PL.yaw, 0, 'YXZ'); camera.updateMatrixWorld(true);
    out.behind = pose(f(-20), 1 / 60); out.at30 = pose(f(-20), 1 / 30); const s1 = EFC_ANIML.skipped; pose(f(20), 1 / 60); out.before = EFC_ANIML.skipped - s1; const s2 = EFC_ANIML.skipped; pose(f(-20), 1 / 15); pose(f(-6), 1 / 60); out.slowOrNear = EFC_ANIML.skipped - s2;
    e.efcAnimOwed = 0; EFC_ANIML.on = true; EFC_ANIML.frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); e.pos.copy(f(-20)); animSoldier(e, 0.01); out.owed = e.efcAnimOwed; animSoldier(e, 0.01); out.paid = e.efcAnimOwed; EFC_ANIML.on = false;
    return out;
  });
  console.log(JSON.stringify(r));
  assert.equal(r.ready, 0, 'guns thinned on the loading screen'); assert.deepEqual(r.cold, [], 'bodies thinned on the loading screen');
  for (const [k, g] of Object.entries(r.guns)) { assert.ok(g.pieces <= 2 && g.screen && !g.nan, k + ' shadow'); if (g.raw > 3000) assert.ok(g.near < g.raw * 0.65 && g.far < g.raw * 0.3 && g.shadow < g.raw * 0.35 && g.shadowFar < g.raw * 0.12, k + ' is not light: ' + JSON.stringify(g)); }
  assert.deepEqual(r.body.filter((x) => x === 'shadow full' || x === 'screen thin'), []); assert.ok(r.body.includes('shadow thin')); assert.ok(r.back); assert.ok(r.thin[1] < r.thin[0] * 0.75 && r.thin[2] < r.thin[0] * 0.5);
  assert.ok(r.lite > 0 && r.mapBack, 'map pieces'); assert.deepEqual(r.map.filter((x) => ['shadow 0 thin', 'shadow 1 full', 'shadow 2 full', 'screen thin'].includes(x)), []); for (const x of ['shadow 0 full', 'shadow 2 thin']) assert.ok(r.map.includes(x), x + ' is not drawn');
  assert.deepEqual(r.maps, [0, 1, 2], 'one frame redraws all three shadow maps');
  assert.equal(r.shield, 1); for (const [q, n] of [[r.behind, 60], [r.at30, 30]]) assert.ok(q.n === 4 && Math.abs(q.sum - 8 / n) < 1.5 / n && q.most < 2.01 / n, 'behind the player: every other step, with the time of both'); assert.equal(r.before, 0); assert.equal(r.slowOrNear, 0); assert.equal(r.owed, 0.01); assert.equal(r.paid, 0);
  assert.deepEqual(errors, []); console.log('crowd cost: OK');
} finally { await browser.close(); }
