/* LoYa S50: compile, at deploy, the shader programs of objects the raid adds after the loading warm-up (loot containers, the S47 gunship
   wreck, the raid's shot sparks and smoke, built on first use), lit and unlit by the flash lights. Without it the first explosion of a raid compiled their lit
   variant on the spot (S50 report: 2 to 4 programs, 160 to 245 ms on the software GPU). Same method as the engine's gpuCompileScene
   (01a-gpu.js): one object per material and attribute set, renderer.compile told to visit only that object; already-built programs are
   found in three.js's cache and cost next to nothing. Shadow depth variants get each material's own depth material (depthOwn, 09-game.js). */
const EFC_LATEWARM = { last: null };

function efcLateWarmTargets() {
  const roots = [];
  // the raid's shot sparks and smoke (67-efc-shot-fx.js) are built on first use: the first kill or blast; build them now
  if (typeof efcShotFxOn === 'function' && efcShotFxOn()) { roots.push(efcStreakMesh()); roots.push(efcSmokePool().points); }
  if (typeof efcTracerMesh === 'function' && efcTracersOn()) roots.push(efcTracerMesh()); // the first tracer round (S50 part 3)
  if (typeof EFC_WM !== 'undefined' && EFC_WM.meshes) for (const m of EFC_WM.meshes.values()) roots.push(m);
  if (typeof EFC_GUNSHIP !== 'undefined' && EFC_GUNSHIP.wreckObj && EFC_GUNSHIP.wreckObj.group) roots.push(EFC_GUNSHIP.wreckObj.group);
  return roots;
}

/* Compiles the programs of roots (objects already in the scene). Returns { objs, ms } for tests and the perf log. */
function efcLateWarm(roots) {
  if (typeof renderer === 'undefined' || typeof scene === 'undefined' || typeof camera === 'undefined') return null;
  const t0 = performance.now(), seen = new Map();
  for (const r of roots || efcLateWarmTargets()) r.traverse((o) => {
    const m = o.material; if (!m || !(o.isMesh || o.isPoints)) return;
    if (o.castShadow && !Array.isArray(m) && !o.isSkinnedMesh && !o.customDepthMaterial && typeof depthOwn === 'function') o.customDepthMaterial = depthOwn(m);
    const g = o.geometry && o.geometry.attributes ? Object.keys(o.geometry.attributes).join() : '';
    for (const mm of Array.isArray(m) ? m : [m]) {
      const k = mm.uuid + '|' + o.type + (o.isInstancedMesh ? 'i' : '') + '|' + g;
      if (!seen.has(k)) seen.set(k, o);
    }
  });
  const objs = [...seen.values()];
  if (objs.length) {
    const lit0 = flashLights.map((f) => f.light.visible);
    // S50 #3: on desktop with KHR_parallel_shader_compile the driver compiles these in the background, as at loading (gpuCompileScene):
    // nothing is read back from a program here (gpuDefer), so deploy does not wait for each one; the first frame waits only for one still
    // unfinished. Most are compiled on the loading screen already (89f)
    const par = !COARSE && renderer.extensions.has('KHR_parallel_shader_compile');
    try {
      for (const lit of RQ.q.lights > 0 ? [true, false] : [false]) {
        setFlashLightsVisible(lit);
        for (const o of objs) { scene.traverse = (f) => f(o); if (par) gpuDefer(() => renderer.compile(scene, camera)); else renderer.compile(scene, camera); }
      }
    } finally {
      delete scene.traverse;
      if (par) gpuProgramsReady().catch((e) => console.warn('efcLateWarm', e));
      flashLights.forEach((f, i) => { f.light.visible = lit0[i]; });
    }
  }
  return (EFC_LATEWARM.last = { objs: objs.length, ms: +(performance.now() - t0).toFixed(1) });
}

efcOn('raid:begin', () => { try { efcLateWarm(); } catch (e) { console.warn('efcLateWarm', e); } });
