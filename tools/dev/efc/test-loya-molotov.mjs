// S24a Molotov (45h-efc-loya-molotov.js): the free loadout carries one Molotov instead of two frag grenades, the player's own loadout
// keeps the class grenades; a thrown bottle breaks on its first impact and leaves a burning pool that hurts a Warden standing in it over
// time (not at once), burns out after EFC_MOLOTOV.life s, and nothing burns on water. The hand rig builds a bottle for it.
// Run: node tools/dev/efc/test-loya-molotov.mjs
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

const { browser, page, errors } = await openGame({ settings: { map: 'claudov', mode: 'raid' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; efcCall('stash:setFreeKit', true); });
  await startSolo(page);
  await simRun(page, 0.5);
  const r = await page.evaluate(() => {
    const me = PL.ent, step = (s, each) => { for (let i = 0; i < Math.round(s * 30); i++) { me.health = 1e6; if (each) each(); matchTick(1 / 30, false); } };
    const kit = { type: PL.nadeType, n: PL.nades, free: efcMolotovFreeKit() };
    // the hand rig: a bottle model, held with the smoke grip
    initNadeRig(); const held = NADE_RIG.models.molotov; let meshes = 0; if (held) held.traverse((o) => { if (o.isMesh) meshes++; });
    const rig = { meshes, grip: !!NADE_GRIP.molotov, fingers: !!HAND_POSES.nmolotov, ids: NADE_IDS.includes('molotov') };
    // a Warden in the open, frozen in place; the bottle thrown down onto his feet
    const b = entities.find((e) => !e.isPlayer && e.alive && !e.off);
    const spot = b.pos.clone(), h0 = 100;
    const hold = () => { b.pos.copy(spot); b.vel && b.vel.set(0, 0, 0); };
    b.health = h0; b.maxHealth = Math.max(b.maxHealth || 100, h0);
    spawnNade(me, spot.clone().add(new V3(0, 2.5, 0)), new V3(0, -6, 0), nadeFuse('molotov'), 'molotov');
    const flying = NADES.length && NADES[NADES.length - 1].type === 'molotov';
    step(0.6, hold);
    const fire = efcCall('molotov:fires')[0] || null, burst = { flying, fires: efcCall('molotov:fires').length, nades: NADES.filter((n) => n.type === 'molotov').length, dist: fire ? Math.hypot(fire.x - spot.x, fire.z - spot.z) : null };
    const hp1 = b.alive ? b.health : 0;
    step(1.5, hold);
    const hp2 = b.alive ? b.health : 0;
    step(EFC_MOLOTOV.life, hold);
    const left = efcCall('molotov:fires').length;
    // the player's own throw (G pressed and released): the bottle leaves the hand, no spoon, and a fire starts where it lands
    PL.nadeType = 'molotov'; PL.nades = 1; me.health = 1e6; let fires = 0; const s0 = VM.shells.filter((x) => x.mesh.visible).length;
    cookNade(); step(0.6); releaseNade();
    for (let i = 0; i < 120 && !fires; i++) { step(1 / 30); fires = efcCall('molotov:fires').length; }
    const thrown = { n: PL.nades, state: PL.nadeState, fires, spoon: VM.shells.filter((x) => x.mesh.visible).length - s0 };
    return { kit, rig, burst, hp1, hp2, alive: b.alive, left, h0, thrown };
  });
  assert.deepEqual(r.kit, { type: 'molotov', n: 1, free: true }, 'free loadout: one Molotov ' + JSON.stringify(r.kit));
  assert.ok(r.rig.meshes >= 4 && r.rig.grip && r.rig.fingers && r.rig.ids, 'hand rig bottle ' + JSON.stringify(r.rig));
  assert.ok(r.burst.flying && r.burst.fires === 1 && r.burst.nades === 0 && r.burst.dist < 1, 'breaks on impact into one fire at his feet ' + JSON.stringify(r.burst));
  assert.ok(r.hp1 < r.h0 && r.hp1 > r.h0 - 40, 'burn starts, not an instant kill ' + JSON.stringify(r));
  assert.ok(r.hp2 < r.hp1, 'keeps burning ' + JSON.stringify(r));
  assert.ok(r.left === 0, 'the fire burns out');
  assert.ok(r.thrown.n === 0 && r.thrown.fires === 1 && r.thrown.spoon <= 0, 'player throw: bottle gone, one fire, no spoon ' + JSON.stringify(r.thrown));
  console.log('PASS molotov: free kit, bottle rig, breaks on impact, burns over time, burns out', JSON.stringify({ hp: [r.hp1, r.hp2], alive: r.alive }));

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
