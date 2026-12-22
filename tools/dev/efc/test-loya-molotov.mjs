// S24a Molotov (45h-efc-loya-molotov.js): the free loadout carries one Molotov instead of two frag grenades, the player's own loadout
// keeps the class grenades; a thrown bottle breaks on its first impact and leaves a burning pool that hurts a Warden standing in it over
// time (not at once), burns out after EFC_MOLOTOV.life s, and nothing burns on water. The hand rig builds a bottle for it.
// Run: node tools/dev/efc/test-loya-molotov.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openGame, startSolo, simRun, launchEfcBrowser } from './harness.mjs';

const shotDir = process.env.SHOT_DIR || '';
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1280, h: 720, settings: { map: 'claudov', mode: 'raid' } });
try {
  await page.evaluate(() => { window.__origRaf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; efcCall('stash:setFreeKit', true); });
  await startSolo(page);
  await simRun(page, 0.5);

  // Render a frame before the first Molotov pull/throw to record baseline shader programs
  const progBefore = await page.evaluate(() => {
    if (typeof renderFrame === 'function') renderFrame(0.016);
    else renderer.render(scene, camera);
    return renderer.info.programs ? renderer.info.programs.length : -1;
  });

  const r = await page.evaluate(() => {
    if (typeof initAudio === 'function') initAudio();
    const me = PL.ent, step = (s, each) => { for (let i = 0; i < Math.round(s * 30); i++) { me.health = 1e6; if (each) each(); matchTick(1 / 30, false); } };
    const kit = { type: PL.nadeType, n: PL.nades, free: efcMolotovFreeKit() };
    // the hand rig: a bottle model with shared lit rag flame, held with the smoke grip
    initNadeRig(); const held = NADE_RIG.models.molotov; let meshes = 0; if (held) held.traverse((o) => { if (o.isMesh) meshes++; });
    const ragCones = held && held.userData.ragFlame ? held.userData.ragFlame.children.filter((c) => c.isMesh).length : 0;
    const rig = { meshes, ragCones, grip: !!NADE_GRIP.molotov, fingers: !!HAND_POSES.nmolotov, ids: NADE_IDS.includes('molotov') };
    // a Warden in the open, frozen in place; the bottle thrown down onto his feet
    const b = entities.find((e) => !e.isPlayer && e.alive && !e.off);
    const spot = b.pos.clone(), h0 = 100;
    const hold = () => { b.pos.copy(spot); b.vel && b.vel.set(0, 0, 0); };
    b.health = h0; b.maxHealth = Math.max(b.maxHealth || 100, h0);
    const audioBefore = efcCall('molotov:audio');
    spawnNade(me, spot.clone().add(new V3(0, 2.5, 0)), new V3(0, -6, 0), nadeFuse('molotov'), 'molotov');
    const fn = NADES[NADES.length - 1];
    const flying = !!(fn && fn.type === 'molotov');
    const flyingFlame = !!(fn && fn.mesh && fn.mesh.userData.ragFlame && fn.mesh.userData.ragFlame.visible && fn.mesh.userData.ragFlame.children.length >= 2);
    step(0.6, hold);
    if (typeof renderFrame === 'function') renderFrame(0.016);
    else renderer.render(scene, camera);
    const progAfter = renderer.info.programs ? renderer.info.programs.length : -1;
    const fire = efcCall('molotov:fires')[0] || null, burst = { flying, flyingFlame, fires: efcCall('molotov:fires').length, nades: NADES.filter((n) => n.type === 'molotov').length, dist: fire ? Math.hypot(fire.x - spot.x, fire.z - spot.z) : null };
    const audioLit = efcCall('molotov:audio');
    const hp1 = b.alive ? b.health : 0;
    step(1.5, hold);
    const hp2 = b.alive ? b.health : 0;
    step(EFC_MOLOTOV.life, hold);
    const left = efcCall('molotov:fires').length;
    const audioOut = efcCall('molotov:audio');
    // the player's own throw (G pressed and released): held rag flame & crackle start on pull/cook and stop on release, no spoon, one fire
    PL.nadeType = 'molotov'; PL.nades = 1; me.health = 1e6; let fires = 0; const s0 = VM.shells.filter((x) => x.mesh.visible).length;
    PL.pitch = me.pitch = -0.7; // down at the ground ahead: Claudov's starts face the quay since 22 Dec, and nothing burns on water
    cookNade(); step(0.6);
    const heldLit = !!(held && held.userData.ragFlame && held.userData.ragFlame.visible);
    const audioCook = efcCall('molotov:audio');
    releaseNade();
    for (let i = 0; i < 120 && !fires; i++) { step(1 / 30); fires = efcCall('molotov:fires').length; }
    const heldAfter = !!(held && held.userData.ragFlame && held.userData.ragFlame.visible);
    const audioReleased = efcCall('molotov:audio');
    const thrown = { n: PL.nades, state: PL.nadeState, fires, spoon: VM.shells.filter((x) => x.mesh.visible).length - s0, heldLit, heldAfter };
    // raid:over stops fire loop
    const audioRaidOn = efcCall('molotov:audio');
    efcEmit('raid:over', { result: 'extracted', kills: 0, value: 0, items: [] });
    const audioRaidOff = efcCall('molotov:audio');
    // player death stops both fire loop and rag crackle loop
    efcMolotovBurst(spot.clone(), me, me.spawnAt);
    PL.nadeType = 'molotov'; PL.nades = 1; PL.nadeState = 'cook'; PL.nadeThrown = false; step(0.1);
    const audioPreDie = efcCall('molotov:audio');
    efcEmit('died', me, null);
    const audioDie = efcCall('molotov:audio');
    PL.nadeState = null;
    return {
      kit, rig, burst, hp1, hp2, alive: b.alive, left, h0, thrown,
      auReady: typeof AU !== 'undefined' && AU.ready,
      progAfter, audioBefore, audioLit, audioOut, audioCook, audioReleased, audioRaidOn, audioRaidOff, audioPreDie, audioDie,
    };
  });
  assert.deepEqual(r.kit, { type: 'molotov', n: 1, free: true }, 'free loadout: one Molotov ' + JSON.stringify(r.kit));
  assert.ok(r.rig.meshes >= 4 && r.rig.ragCones >= 2 && r.rig.grip && r.rig.fingers && r.rig.ids, 'hand rig bottle + rag flame ' + JSON.stringify(r.rig));
  assert.ok(r.burst.flying && r.burst.flyingFlame && r.burst.fires === 1 && r.burst.nades === 0 && r.burst.dist < 1, 'breaks on impact with flying flame into one fire ' + JSON.stringify(r.burst));
  assert.ok(r.hp1 < r.h0 && r.hp1 > r.h0 - 40, 'burn starts, not an instant kill ' + JSON.stringify(r));
  assert.ok(r.hp2 < r.hp1, 'keeps burning ' + JSON.stringify(r));
  assert.ok(r.left === 0, 'the fire burns out');
  assert.ok(r.thrown.n === 0 && r.thrown.fires === 1 && r.thrown.spoon <= 0 && r.thrown.heldLit && !r.thrown.heldAfter, 'player throw + held rag flame ' + JSON.stringify(r.thrown));
  assert.ok(r.audioLit.whoosh > r.audioBefore.whoosh, 'whoosh played on ignition');
  if (r.auReady) {
    assert.equal(r.audioLit.fireLoops, 1, 'burn loop starts on ignition');
    assert.equal(r.audioOut.fireLoops, 0, 'burn loop stops when fire burns out');
    assert.equal(r.audioCook.ragLoop, true, 'rag crackle loop starts while cooking');
    assert.equal(r.audioReleased.ragLoop, false, 'rag crackle loop stops on release');
    assert.equal(r.audioRaidOn.fireLoops, 1, 'second fire starts loop');
    assert.equal(r.audioRaidOff.fireLoops, 0, 'raid:over stops fire loop');
    assert.equal(r.audioPreDie.fireLoops, 1, 'pre-death fire loop active');
    assert.equal(r.audioPreDie.ragLoop, true, 'pre-death rag loop active');
    assert.equal(r.audioDie.fireLoops, 0, 'player death stops fire loop');
    assert.equal(r.audioDie.ragLoop, false, 'player death stops rag loop');
  }
  assert.ok(progBefore >= 0 && r.progAfter <= progBefore, `shader program compiled on first throw: before=${progBefore}, after=${r.progAfter}`);
  console.log('PASS molotov: free kit, bottle rig + rag flame, sounds, burnout/raid:over/death stops, programs', JSON.stringify({ hp: [r.hp1, r.hp2], alive: r.alive, auReady: r.auReady, programs: [progBefore, r.progAfter] }));

  // Optional screenshots: held lit bottle + burning pool
  if (shotDir) {
    fs.mkdirSync(shotDir, { recursive: true });
    await page.evaluate(() => {
      if (window.__origRaf) window.requestAnimationFrame = window.__origRaf;
      PL.ent.alive = true; PL.ent.health = 1e6;
      if (typeof EFC_RAID !== 'undefined') EFC_RAID.state = 'live';
      MATCH.state = 'playing';
      PL.nadeType = 'molotov'; PL.nades = 1; PL.nadeState = null; PL.nadeThrown = false;
      cookNade();
      for (let i = 0; i < 16; i++) matchTick(1 / 30, false);
      if (typeof renderFrame === 'function') renderFrame(0.016);
      else renderer.render(scene, camera);
    });
    await page.screenshot({ path: path.join(shotDir, '2026-12-20_molotov-hand.png'), timeout: 60000 });
    await page.evaluate(() => {
      PL.nadeState = null;
      const fwd = new V3(-Math.sin(PL.yaw), 0, -Math.cos(PL.yaw));
      const p = PL.ent.pos.clone().addScaledVector(fwd, 5);
      p.y = gy0(p.x, p.z) + 0.1;
      efcMolotovBurst(p, PL.ent, PL.ent.spawnAt);
      for (let i = 0; i < 20; i++) matchTick(1 / 30, false);
      if (typeof renderFrame === 'function') renderFrame(0.016);
      else renderer.render(scene, camera);
    });
    await page.screenshot({ path: path.join(shotDir, '2026-12-20_molotov-fire.png'), timeout: 60000 });
  }

  // own loadout: the class grenades stay (2 frag); water: no fire
  const o = await page.evaluate(() => {
    const own = efcInvNew(); own.slots.primary = efcItemNorm({ id: 'w_ak47', n: 1 }); EFC.inv = own; giveLoadout();
    const k = { type: PL.nadeType, n: PL.nades };
    // a burst over water, wherever the map has some (Claudov's harbour), else skipped
    let wet = null;
    for (let x = -300; x <= 300 && !wet; x += 6) for (let z = -300; z <= 300 && !wet; z += 6) { const w = waterSurfaceAt(x, z); if (w !== null && groundHeight(x, z, w + 1) < w - 0.5) wet = new V3(x, w - 0.2, z); }
    const f = wet ? efcMolotovBurst(wet, PL.ent, PL.ent.spawnAt) : 'none';
    return { k, water: f === null ? 'no fire' : f === 'none' ? 'no water' : 'fire' };
  });
  assert.deepEqual(o.k, { type: 'frag', n: 2 }, 'own loadout keeps two frag grenades ' + JSON.stringify(o.k));
  assert.ok(o.water !== 'fire', 'no fire on water ' + o.water);
  console.log('PASS molotov: own loadout keeps 2 frag; water', o.water);
  const bad = errors.filter((e) => !/favicon|404/.test(e));
  assert.deepEqual(bad, [], 'page errors');
  console.log('ALL PASS');
} finally { await browser.close(); }
