// S83 in-house sounds (97-efc-loya-sounds.js): the pack holds every bank, the suppressed AK, cars, sandbags and blasts pick their own takes and
// everything else keeps the engine's, Wardens' plates are heard close by only, a change of stance rustles, distant fighting plays on its own
// clock without telling the soldiers, its setting switches it off, and nothing breaks before the pack is there.
// Run: node tools/dev/efc/test-loya-field-sounds.mjs
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 320, h: 180, settings: { map: 'claudov', mode: 'raid' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const before = await page.evaluate(() => {
    initAudio();
    const had = sfxHas('lx_sup_ak'), p = camera.position.clone();
    const none = [efcSupBank(gunSndOf('ak_s')), efcImpactBank(p, 'metal'), efcBlastBank(p, 60)];
    if (!had) { sfxSmokePop(p); sfxImpact(p, 'metal'); sfxExplosion(p); sfxStep(null); } // the engine's own sounds, no error
    return { had, none };
  });
  if (!before.had) assert.deepEqual(before.none, [null, null, null], 'no pack: the engine keeps its sounds');
  const r = await page.evaluate(async () => {
    await sfxLoad('armes'); await sfxLoad('foley'); await sfxLoad('impacts'); await sfxLoad('realism_space'); await sfxLoad('loya_field');
    await sfxWakeAll('loya_field');
    const out = {}, me = PL.ent, L = () => EFC_FIELD.log.splice(0), cam = camera.position;
    const banks = { sup_ak: 4, fire_loop: 1, fire_burst: 2, smoke: 1, car: 4, sand: 4, plate: 4, cloth: 4, blast_in: 2, blast_mid: 2, war_burst: 4, war_boom: 2 };
    out.takes = Object.entries(banks).filter(([k, n]) => (SFX.bank.get('lx_' + k) || []).filter((e) => e.b).length !== n).map(([k]) => k);
    L();
    // suppressed AK only
    out.sup = ['ak_s', 'ak', 'm4_s', 'glock_s'].map((k) => { const S = gunSndOf(k); return S ? (efcSupBank(S) || {}).id || null : null; }); L();
    sfxGun('ak_s', null, me); out.gun = L();
    // a car of the map, and a point in the open
    const car = COL.find((c) => c.efcCar && c.m === 'metal'); out.cars = COL.filter((c) => c.efcCar).length; out.cols = COL.length;
    const on = new V3(car.x0, (car.y0 + car.y1) / 2, (car.z0 + car.z1) / 2);
    const other = COL.find((c) => !c.efcCar && c.m === 'metal' && !efcFieldInCar(new V3(c.x0, (c.y0 + c.y1) / 2, (c.z0 + c.z1) / 2)));
    out.car = [(efcImpactBank(on, 'metal') || {}).id, efcImpactBank(on, 'concrete'), other ? efcImpactBank(new V3(other.x0, (other.y0 + other.y1) / 2, (other.z0 + other.z1) / 2), 'metal') : null]; L();
    const g = groundHeight(me.pos.x, me.pos.z, me.pos.y + 1);
    out.sand = [(efcImpactBank(new V3(me.pos.x, g + 0.7, me.pos.z), 'dirt') || {}).id, efcImpactBank(new V3(me.pos.x, g + 0.02, me.pos.z), 'dirt')]; L();
    const t0 = performance.now(); for (let i = 0; i < 300; i++) efcFieldInCar(on.clone().setY(-50)); out.ms = (performance.now() - t0) / 300;
    // blasts: under a roof close by, open and close, middle, far
    const roof = new V3(), ceil = ceilingAbove, inside = AU.inside;
    ceilingAbove = () => 3; AU.inside = 1; out.blast = [efcBlastBank(roof, 10)]; ceilingAbove = ceil; AU.inside = 0; // eslint-disable-line no-global-assign
    out.blast.push(efcBlastBank(roof, 10), efcBlastBank(roof, 60), efcBlastBank(roof, 200)); AU.inside = inside; L();
    sfxSmokePop(cam.clone()); out.smoke = L();
    // plates: a Warden at 6 m, at 25 m, crouched, and a scavenger
    const b = entities.find((e) => !e.isPlayer && e.team !== me.team), was = b.pos.clone(), scav = b.efcScav, crouch = b.crouch;
    b.efcScav = null; b.crouch = false;
    const step = (d) => { b.pos.set(cam.x + d, cam.y - 1.6, cam.z); sfxStep(b.pos, 0.26, 'concrete'); return L().includes('lx_plate'); };
    out.plate = [step(6), step(25)]; b.crouch = true; out.plate.push(step(6)); b.crouch = false; b.efcScav = {}; out.plate.push(step(6));
    b.efcScav = scav; b.crouch = crouch; b.pos.copy(was);
    // stance
    me.crouch = false; efcFieldStance(1); L(); me.crouch = true; efcFieldStance(1); out.cloth = L(); efcFieldStance(1); out.still = L(); me.crouch = false; efcFieldStance(1); L();
    // distant fighting: on its clock, no sound event, off with its setting
    const n = soundEvents.length, war = () => { let k = 0; for (let i = 0; i < 1200; i++) { efcEmit('tick', 0.1); k += L().filter((x) => x.startsWith('lx_war')).length; } return k; };
    MATCH.state = 'playing'; EFC_FIELD.farT = 5; out.war = war(); out.events = soundEvents.length - n; Settings.efcFarWar = false; out.off = war(); Settings.efcFarWar = true;
    // echoes of the open ground
    const id = MAPL.id; out.place = {}; for (const m of ['tephra', 'embruns', 'simoun']) { MAPL.id = m; out.place[m] = efcSpacePlace('open') + ' ' + efcSpacePlace('urban'); } MAPL.id = id;
    // the Molotov's fire is the looped take
    const snd = efcMolotovLoopStart(cam.clone(), false); out.loop = snd.src.buffer === SFX.bank.get('lx_fire_loop')[0].b && snd.src.loopEnd > 5; efcMolotovLoopStop(snd);
    return out;
  });
  assert.deepEqual(r.takes, [], 'every take is there and decodes');
  assert.deepEqual(r.sup, ['lx_sup_ak', null, null, null]);
  assert.deepEqual(r.gun, ['lx_sup_ak']);
  assert.ok(r.cars > 0 && r.cars < r.cols, 'vehicles are marked, the rest is not');
  assert.deepEqual(r.car, ['lx_car', null, null]);
  assert.deepEqual(r.sand, ['lx_sand', null]);
  assert.ok(r.ms < 0.5, `looking for a car takes ${r.ms} ms`);
  assert.deepEqual(r.blast, ['lx_blast_in', null, 'lx_blast_mid', null]);
  assert.deepEqual(r.smoke, ['lx_smoke']);
  assert.deepEqual(r.plate, [true, false, false, false]);
  assert.deepEqual([r.cloth, r.still], [['lx_cloth'], []]);
  assert.ok(r.war >= 2 && r.war <= 5, `distant fighting in two minutes: ${r.war}`);
  assert.deepEqual([r.events, r.off], [0, 0]);
  assert.deepEqual(r.place, { tephra: 'quarry urban', embruns: 'harbour urban', simoun: 'open urban' });
  assert.ok(r.loop, 'the fire loop plays the take');
  assert.deepEqual(errors, []);
  console.log('field sounds ok', JSON.stringify({ cars: r.cars, ms: +r.ms.toFixed(3), war: r.war }));
} finally { await browser.close(); }
