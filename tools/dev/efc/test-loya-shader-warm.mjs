// LoYa loading plan step 4: shader programs compile in the background on the loading screen, never while something is drawn.
// Headless Chromium has no KHR_parallel_shader_compile: the extension is faked here (a program counts as ready 300 ms after its link), so the
// real desktop path runs, and any read that would make a PC wait for an unfinished program is caught. Counted, with who asked (call stack):
// programs linked by the satellite picture, water probes, warm-up picture, shadow warm-up, startMatch, the first 10 s of the raid and a picture with everything in it: none.
// The generated textures' programs (02b-texlab.js) are made once each, in the background while the photos download.
// Not covered, still compiled on the spot: the sky's reflection cube (buildEnvCubes, 1 program), Simoun's water simulation (waterReady, 1), the item pictures (efcThumbRender, 2 and since the gun parts have their own pictures 2 more, all at loading), the loot panel's operator (efcGunWarmOperator, 89d).
// MAP and QUALITY choose another map or preset; MINES=1 an operation with the Occupier's minefields (97n).
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';

const { browser, page, errors } = await openGame({
  noMap: true, browser: await launchEfcBrowser(['--mute-audio']), w: 320, h: 180,
  settings: { map: process.env.MAP || 'simoun', quality: process.env.QUALITY || 'high', dynres: false, fpsMax: '60', efcAiPreset: '0' },
});
try {
  const r = await page.evaluate(async (mines) => {
    Error.stackTraceLimit = 60;
    const gl = renderer.getContext(), DONE = 0x91B1, born = new Map(), links = {}, waits = {};
    const NAMES = ['texLabWarm', 'buildTextures', 'waterReady', 'buildEnvCubes', 'buildEnvironment', 'efcThumbRender', 'gpuDryWarm', 'gpuDryRun', 'buildSatelliteMap', 'waterProbes', 'ripplePrime', 'warmupRender', 'shadowWarm', 'efcGunWarmOperator', 'efcLateWarm', 'startMatch', 'gpuCompileScene', 'gpuDefer', 'gpuProgramsReady'];
    let raid = false;
    Error.stackTraceLimit = 30; const who = () => { const s = new Error().stack; return NAMES.find((n) => new RegExp('\\b' + n + '\\b').test(s)) || (raid ? 'raid' : 'other'); };
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer', 'generateMipmap']) gl[n] = () => {};
    const link = gl.linkProgram.bind(gl); gl.linkProgram = (p) => { born.set(p, performance.now()); const w = who(); links[w] = (links[w] || 0) + 1; link(p); };
    const has = renderer.extensions.has, get = renderer.extensions.get, K = 'KHR_parallel_shader_compile';
    renderer.extensions.has = (n) => n === K || has(n); renderer.extensions.get = (n) => (n === K ? { COMPLETION_STATUS_KHR: DONE } : get(n));
    const ready = (p) => !born.has(p) || performance.now() - born.get(p) > 300;
    const read = (p) => { if (p && !ready(p)) { born.delete(p); const w = who(); waits[w] = (waits[w] || 0) + 1; } };
    const param = gl.getProgramParameter.bind(gl); gl.getProgramParameter = (p, k) => { if (k === DONE) return ready(p); read(p); return param(p, k); };
    for (const n of ['useProgram', 'getProgramInfoLog', 'getActiveUniform', 'getActiveAttrib', 'getUniformLocation', 'getAttribLocation']) { const o = gl[n].bind(gl); gl[n] = (p, ...a) => { read(p); return o(p, ...a); }; }

    if (mines) { const op = { id: 'w', region: 'x', op: 'checkpoint', map: Settings.map, night: false, seed: 42, response: 3, rebel: { id: 'player', name: 'L', perks: {} }, allies: [] }; EFC.loya.test = true; EFC_LOYA_RAID.test = true; efcCall('loya:start', { op, rebel: op.rebel }); }
    await mapEnsure(Settings.map);
    const loaded = { ...links }, bad = gpuCheckPrograms(), late = GPUD.late.size, kit = efcStartWarmArms().length;
    LOCK.fallback = true; startMatch({}); raid = true;
    const f0 = renderer.info.render.frame;
    await new Promise((ok) => setTimeout(ok, 10000));
    // everything the raid put in the scene, in sight or not, lit by the flash lights and unlit: a thing first seen after a minute must be ready too
    const b = entities.find((e) => !e.isPlayer && e.model); efcWardenSpotMark(b, 1); efcMkGlintSprite(b).visible = true;
    scene.add(efcRtoSet()); efcRtoSet().visible = true; NADE_RIG.g.visible = true; for (const m of Object.values(NADE_RIG.models)) { m.visible = true; if (m.userData.ragFlame) m.userData.ragFlame.visible = true; } // the radio operator's call, a lit bottle in the hand
    NADE_RIG.g.traverse((o) => { o.frustumCulled = false; });
    const culled = []; scene.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
    for (const lit of [true, false]) { setFlashLightsVisible(lit); renderer.shadowMap.needsUpdate = true; renderFrame(0); }
    for (const o of culled) o.frustumCulled = true;
    const radio = !!EFC_CUT.set;
    // the queue is not only empty: materials got their real uniform lists back
    let blank = 0; scene.traverse((o) => { for (const m of [].concat(o.material || [])) { const q = renderer.properties.get(m); if (q.currentProgram && !m.isShaderMaterial && !(q.uniformsList && q.uniformsList.length)) blank++; } });
    return { state: MATCH.state, fields: EFC_MF.fields.length, loaded, links, waits, bad, late, kit, blank, frames: renderer.info.render.frame - f0, warm: EFC_SHADERWARM.last, containers: EFC_WM.meshes.size, wreck: !!EFC_GUNSHIP.wreckObj, lens: !!(EFC_LENS.pass && EFC_LENS.pass.enabled), tracers: !!EFC_TRACER.mesh, radio };
  }, !!process.env.MINES);
  console.log(JSON.stringify(r));
  if (process.env.MINES) assert.ok(r.fields > 0, 'minefields in the raid');
  assert.equal(r.state, 'playing'); assert.ok(r.frames > 30, 'the raid was drawn');
  assert.ok(r.warm && r.kit > 0 && r.containers > 0 && r.lens && r.tracers && r.radio, 'the raid has the things warmed at loading');
  assert.ok(r.loaded.gpuCompileScene > 50 && r.loaded.gpuDryWarm + r.loaded.gpuDryRun > 10, 'the background compiles did the work');
  assert.ok(r.loaded.texLabWarm > 40 && r.loaded.texLabWarm < 90, 'the textures\' programs are made once each, ahead');
  for (const n of ['buildTextures', 'buildSatelliteMap', 'waterProbes', 'ripplePrime', 'warmupRender', 'shadowWarm', 'efcLateWarm', 'startMatch', 'raid']) assert.equal(r.links[n] || 0, 0, `${n} compiled ${r.links[n]} programs on the spot`);
  assert.ok((r.waits.waterReady || 0) <= 1 && (r.waits.buildEnvCubes || 0) <= 1 && (r.waits.efcThumbRender || 0) <= 4, 'no more programs than the known six are made on the spot');
  assert.equal(r.links.efcThumbRender || 0, r.loaded.efcThumbRender || 0, 'the item pictures make theirs behind the loading screen, none in the raid');
  for (const n of ['texLabWarm', 'buildTextures', 'buildEnvironment', 'other', 'gpuDryWarm', 'gpuCompileScene', 'gpuDefer', 'gpuProgramsReady', 'warmupRender', 'shadowWarm', 'buildSatelliteMap', 'startMatch', 'raid']) assert.equal(r.waits[n] || 0, 0, `${n} waited for ${r.waits[n]} unfinished programs`);
  assert.deepEqual(r.bad, []); assert.equal(r.late, 0); assert.equal(r.blank, 0);
  assert.deepEqual(errors, []);
  console.log('shader warm-up: OK');
} finally { await browser.close(); }
