// LoYa W88 (97m-efc-loya-new-sounds.js): the radio operator, the supply cache, engineers, medics, rockets and the patrol are heard when they do
// their thing, close by only, from recordings that are all in the packs, and no sound is one a soldier reacts to.
// Headless and muted: node tools/dev/efc/test-loya-new-sounds.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';

const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 320, h: 180, settings: { map: 'claudov' } });
const ev = (f, a) => page.evaluate(f, a);
try {
  await ev(async () => {
    window.requestAnimationFrame = () => 0; EFC.loya.test = true; EFC_LOYA_RAID.test = true; initAudio();
    for (const p of ['foley', 'handling', 'impacts', 'loya_field', 'inventory_foley']) { await sfxLoad(p); await sfxWakeAll(p); }
    efcOn('damage', (d, v) => (v === PL.ent || v.efcAlly ? 0 : undefined));
    window.TS = {
      played: [], quiet: true,
      clear() { for (const e of entities) if (!e.off && e.alive && !allied(e, PL.ent)) { e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; } },
      run(s, f) { let i = 0; for (; i < s * 30 && MATCH.state === 'playing'; i++) { if (TS.quiet) TS.clear(); if (TS.cam) camera.position.copy(TS.cam()); if (f && f()) break; matchTick(1 / 30, false); } if (TS.cam) camera.position.copy(TS.cam()); return i / 30; }, // (a step puts the camera back on you)
      async start(map, classes, more) {
        if (MATCH.state !== 'menu') toMenu(); Settings.map = map; await mapEnsure(map); Math.random = efcRng(7); efcSumHide(); EFC_LOYA_RAID.result = null; EFC_ALLY.log = []; EFC_MINE.told = true; TS.cam = null;
        const op = Object.assign({ id: 's-' + map, region: 'oros', op: 'checkpoint', map, night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies: classes.map((c, i) => ({ id: 'a' + i, name: 'N' + i, class: c, level: 2 })) }, more);
        efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({}); TS.run(1); EFC_HEAR.log.length = TS.played.length = 0; TS.events = soundEvents.length; return EFC_ALLY.on;
      },
      took() { const L = EFC_HEAR.log.splice(0), n = {}; for (const k of L) n[k] = (n[k] || 0) + 1; return n; },
    };
    const play = sfxPlay; sfxPlay = function (id, ...a) { const v = play(id, ...a); if (v) TS.played.push(id); return v; }; // eslint-disable-line no-global-assign
  });

  const banks = await ev(() => Object.values(EFC_HEAR.set).flatMap((S) => (S.any || S.play).map((p) => p[0])).filter((id) => !(SFX.bank.get(id) || []).some((e) => e.b)));
  assert.deepEqual(banks, [], 'every recording is there');

  const med = await ev(async () => {
    const [m] = await TS.start('claudov', ['medic']), out = {}; TS.cam = () => PL.ent.pos.clone().setY(PL.ent.pos.y + 1.6); TS.run(2); out.idle = TS.took();
    PL.ent.health = 40; TS.run(15, () => PL.ent.health > 40); TS.run(0.2); out.work = TS.took(); out.played = TS.played.filter((p) => p.startsWith('invf')).length;
    efcArRaise(m, efcAcOf(m), { name: 'Rocket', V: null, e: null, p: null }); efcHearAlly(m, MATCH.time); out.tube = TS.took(); efcArStow(m);
    TS.cam = () => new V3(m.pos.x + 200, 2, m.pos.z); camera.position.copy(TS.cam()); efcHear('care', m.pos); out.far = TS.took(); return out;
  });
  console.log('medic', JSON.stringify(med));
  assert.deepEqual(med.idle, {}); assert.ok(med.work.care >= 3 && med.work.care <= 5 && med.work.careDone === 1 && med.played >= 4); assert.deepEqual(med.tube, { tube: 1 }); assert.deepEqual(med.far, {});

  const eng = await ev(async () => {
    const [b] = await TS.start('convoy', ['sapper']), me = PL.ent, out = {}; efcAmbClear(); TS.quiet = true;
    for (const [e, z] of [[b, 0], [me, 3]]) { e.pos.set(-50, gy0(-50, z), z); e.vel.set(0, 0, 0); e.path = e.goal = null; } PL.yaw = b.yaw = -Math.PI / 2; TS.cam = () => new V3(b.pos.x, b.pos.y + 1.6, b.pos.z + 2); camera.position.copy(TS.cam());
    efcAllyOrder({ type: 'cover', yaw: -Math.PI / 2 }, [b]); TS.run(30, () => EFC_PREP.walls.some((w) => w.up >= 1)); TS.run(0.2); out.wall = TS.took(); TS.run(40, () => EFC_MINE.list.length > 1); TS.run(8); out.mines = EFC_MINE.list.length; out.set = TS.took();
    efcAllyOrder({ type: 'follow' }, [b]); TS.run(40, () => !EFC_MINE.list.length); TS.run(0.5); out.left = EFC_MINE.list.length; out.up = TS.took(); out.events = soundEvents.length - TS.events; return out;
  });
  console.log('engineer', JSON.stringify(eng));
  assert.ok(eng.wall.bag >= 8 && eng.wall.bag <= 13, 'the bags of one wall'); assert.ok(eng.mines >= 2); assert.equal(eng.set.mineSet, eng.mines); assert.equal(eng.left, 0); assert.equal(eng.up.mineUp, eng.mines); assert.equal(eng.events, 0, 'no soldier hears it');

  const rto = await ev(async () => {
    TS.quiet = false; await TS.start('claudov', []); const b = entities.find((e) => e.efcRto), out = {}, me = PL.ent; me.pos.set(290, 0, 290); TS.cam = () => new V3(b.pos.x + 6, b.pos.y + 1.6, b.pos.z);
    for (const e of entities) if (e.efcRunner) e.efcRunner.ph = 'done'; TS.run(0.1); TS.took();
    efcRtoStart(b, efcWardenPost(b) || null, null, true); TS.run(0.5); out.call = TS.took(); TS.run(5, () => !EFC_RTO.job); out.sent = TS.took();
    efcRtoStart(b, efcWardenPost(b) || null, null, true); TS.run(0.5); TS.took(); killEnt(b, me, WEAPONS.ak47, false, new V3(0, 0, 1)); TS.run(0.1); out.dead = TS.took(); return out;
  });
  console.log('operator', JSON.stringify(rto));
  assert.deepEqual(rto, { call: { handset: 1, 'radio in': 1 }, sent: { handset: 1, 'radio out': 1 }, dead: { handset: 1, 'radio open': 1 } });

  const cache = await ev(async () => {
    await TS.start('claudov', [], { op: 'depot', intent: 'raid', target: 'X', men: 40, force: 1 }); TS.quiet = true; TS.run(0.1); const w = efcCacheWorld(), out = { on: EFC_CACHE.on }; TS.took();
    const it = w.items.find((i) => i.id === EFC_CACHE.item); w.items.splice(w.items.indexOf(it), 1); EFC.inv.bag.length = 0; out.fits = !!efcInvAdd(EFC.inv, efcItemNorm({ id: it.id, n: 1 })); efcEmit('inv:changed'); efcEmit('inv:changed'); out.up = TS.took();
    TS.cam = () => PL.ent.pos.clone().setY(PL.ent.pos.y + 1.6); camera.position.copy(TS.cam());
    const i = EFC.inv.bag.findIndex((x) => x.id === it.id); efcCall('world:put', null, efcCall('inv:remove', EFC.inv, i)); efcEmit('inv:changed'); out.down = TS.took(); return out;
  });
  console.log('cache', JSON.stringify(cache));
  assert.deepEqual(cache, { on: true, fits: true, up: { cacheUp: 1 }, down: { cacheDown: 1 } });

  const pat = await ev(async () => {
    TS.quiet = false; await TS.start('forest', [], { region: 'fort-orion', op: 'ambush', level: 'checkpoint', patrol: true, men: 24, strength: 24, force: 1 });
    const S = EFC_PAT, out = { on: S.on }; TS.cam = () => new V3(S.men[0].pos.x, 2, S.men[0].pos.z + 20); TS.run(10); out.near = TS.took();
    TS.cam = () => new V3(S.men[0].pos.x, 2, S.men[0].pos.z + 120); TS.run(5); out.far = TS.took(); TS.cam = () => new V3(S.men[0].pos.x, 2, S.men[0].pos.z + 20); efcPatContact(MATCH.time); TS.run(3); out.fight = TS.took(); return out;
  });
  console.log('patrol', JSON.stringify(pat));
  assert.ok(pat.on && pat.near.march >= 8 && pat.near.march <= 20); assert.deepEqual([pat.far, pat.fight], [{}, {}]);
  assert.deepEqual(errors, []);
  console.log('test-loya-new-sounds ok');
} finally { await browser.close(); }
