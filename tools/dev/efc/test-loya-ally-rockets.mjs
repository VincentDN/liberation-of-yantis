// LoYa W35: allies scout and fire rockets (98g-efc-loya-ally-rockets.js, on the tables of 98e). A rocket goes at a vehicle before soldiers, at
// soldiers only when they stand together, never while it is quiet, never when you could be in the blast or in the way, never at a truck; a scout
// reports only somebody new, the mark shows and the group knows where he is.
// Headless and muted: node tools/dev/efc/test-loya-ally-rockets.mjs [rules rocket safe group scout street: only these]; SEED=n for other dice
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openGame, launchEfcBrowser, REPO } from './harness.mjs';

registerHooks({ resolve: (s, c, next) => next(s.startsWith('pp/') ? pathToFileURL(path.join(REPO, 'island', s.slice(3))).href : s, c) });
const { ACTIVES, PASSIVES } = await import('pp/convoy/abilities.js');
const { ORDNANCE, WEAPONS } = await import('pp/convoy/weapons.js');
const munition = (id) => ORDNANCE[id] || WEAPONS[id]; // (the other way round, as weapons.js has it, 'atgm' is the plain RPG round it lends the class as a gun)

const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 320, h: 180, settings: { map: process.argv[2] === 'street' ? 'sable' : 'convoy' } });
const ev = (f, a) => page.evaluate(f, a), only = process.argv.slice(2), want = (n) => !only.length || only.includes(n);
try {
  if (want('rules')) { // Partisan's circles, times and rounds, by running its own abilities
    const R = await ev(() => ({ act: EFC_AC.act, pass: EFC_AC.pass, load: EFC_AR.load }));
    for (const [n, p] of Object.entries(PASSIVES)) assert.equal(R.pass[n]?.veh, p.vehicleDamage, n);
    const rpg = munition('rpg'); let rockets = 0, scouts = 0;
    for (const [n, a] of Object.entries(R.act)) {
      if (a.works || a.lob || a.drones || a.jam || a.dash || a.rally || a.haul || a.hide || a.kill || a.back || a.hear || a.cut) continue; // test-loya-ally-works.mjs, test-loya-ally-blasts.mjs, test-loya-ally-moves.mjs
      const shots = [], u = { side: 'partisan', x: 0, z: 0, alive: true, belief: new Map(), beliefs: [], id: 'u' }, cx = a.range ? 50 : 0;
      const army = [-0.1, 0.1].map((k) => ({ side: 'army', x: cx + (a.spot || 0) + k, z: 0, alive: true, supp: 0 }));
      const sim = { units: [...army], reveals: [], smokes: [], time: 0, explode() {}, launch: (_, w) => shots.push(w) }; ACTIVES[n].run(sim, u, { x: 50, z: 0 });
      assert.deepEqual(shots, a.load ? [a.load] : [], n);
      if (a.load) { const W = munition(a.load), L = R.load[a.load]; rockets++; assert.deepEqual([L.r, L.dmg, L.veh], [W.splash.r / rpg.splash.r, W.splash.damage / rpg.splash.damage, W.vehicle / rpg.vehicle], n); }
      if (a.spot) { scouts++; assert.deepEqual(army.map((o) => o.revealedUntil), [a.mark, undefined], n); assert.equal(u.stealthUntil, a.unseen, n); }
    }
    assert.deepEqual([rockets, scouts], [3, 6]); console.log('rules ok');
  }

  await ev((seed) => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; window.TA = { foes: [] }; EFC.cfg.wDodge = false;
    TA.run = (s, f) => { let i = 0; for (; i < s * 30 && MATCH.state === 'playing'; i++) { TA.hold(); if (f && f(i / 30)) break; matchTick(1 / 30, false); } return i / 30; };
    // an open stretch of the convoy road; the hostiles are pinned where the test puts them and do nothing
    TA.hold = () => {
      for (const e of entities) if (!e.isPlayer && !e.efcAlly && !TA.foes.some((f) => f.e === e) && !e.off) { e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
      for (const { e, x, z } of TA.foes) if (e.alive) { e.pos.set(x, gy0(x, z), z); e.vel.set(0, 0, 0); e.visible = false; e.target = null; e.aw.clear(); e.blindT = MATCH.time + 1; e.tactic = 'roam'; e.holdT = 1; e.input.fire = false; }
      for (const [e, x, z] of TA.pin || []) { e.pos.set(x, gy0(x, z), z); e.vel.set(0, 0, 0); }
    };
    TA.foe = (x, z) => { const e = entities.filter((b) => b.squad === 'w' && !b.efcAlly && !TA.foes.some((f) => f.e === b))[0]; e.off = e.efcOff = false; spawnEntity(e); TA.foes.push({ e, x, z }); return e; };
    TA.start = (classes, map = 'convoy') => {
      Math.random = efcRng(seed); TA.foes = []; TA.pin = null; efcSumHide(); EFC_LOYA_RAID.result = null; EFC_ALLY.log = []; EFC_RPG.log = []; EFC_BANTER.log = [];
      const op = { id: 'r' + Math.random(), region: 'lykos', op: map === 'convoy' ? 'convoy' : 'checkpoint', map, night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies: classes.map((c, i) => ({ id: 'a' + i, name: 'N' + i, class: c, level: 2 })) };
      efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({}); TA.run(0.5); efcAmbClear(); EFC_ALLY.sprung = true; // (without the convoy itself)
      return EFC_ALLY.on;
    };
    TA.did = (name) => EFC_ALLY.log.filter((l) => l.k === 'ability' && l.name === name).length;
    TA.all = () => EFC_ALLY.log.filter((l) => l.k === 'rocket');
  }, +(process.env.SEED || 7));

  if (want('rocket')) { // quiet: nothing. In the fight: the MRAP before the two soldiers, from the side, until it burns; then the soldiers; the truck is left alone
    const r = await ev(() => {
      const [a] = TA.start(['antiarmour']), me = PL.ent, out = {};
      TA.pin = [[a, -30, 0], [me, -36, 3]]; const V = efcVehMake({ kind: 'mrap', x: 12, z: 0, dir: 1, hold: true }), T = efcVehMake({ kind: 'truck', x: 40, z: 0, dir: 1, hold: true });
      TA.foe(0, 4.5); TA.foe(1.5, 5); TA.run(4); out.quiet = TA.all().length; const gun = a.model.gunKey; let up = false;
      TA.run(40, () => { efcAllyHeat('test'); up = up || a.model.gunKey === 'rpg'; return !V.alive; }); out.killed = !V.alive; out.shots = TA.all().map((l) => l.veh); out.gap = out.shots.length > 1 ? +(TA.all()[1].t - TA.all()[0].t).toFixed(1) : 0;
      out.hits = EFC_RPG.log.filter((l) => l.k === 'hit').map((l) => l.veh + ' ' + l.side); out.soldiers = TA.foes.filter((f) => f.e.alive).length; out.up = up;
      TA.run(30, () => { efcAllyHeat('test'); a.visible = false; a.input.fire = false; armsW(a).mag = 0; for (const f of TA.foes) if (f.e.alive) EFC_AR.marks.set(f.e, MATCH.time + 1); return TA.all().length > out.shots.length; });
      TA.run(3); out.then = TA.all().slice(out.shots.length).map((l) => l.veh); out.truck = T.hp === T.K.hp; out.back = a.model.gunKey === gun; out.me = me.health; // the blast does to them what your own rocket's does
      const lost = () => TA.foes.map((f) => Math.round(100 - (f.e.alive ? f.e.health : 0))); out.his = lost(); for (const f of TA.foes) { if (!f.e.alive) spawnEntity(f.e); f.e.health = 100; f.e.protT = 0; } TA.run(0.5); /* his body follows him from where he came back */ for (const f of TA.foes) f.e.health = 100; const p = EFC_RPG.log.filter((l) => l.k === 'hit').pop().p;
      matchTick(1 / 30, false); efcRpgBurst({ who: me }, { p: new V3(...p), w: null }, new V3(1, 0, 0)); out.mine = lost(); return out;
    });
    console.log('rocket', JSON.stringify(r));
    assert.equal(r.quiet, 0); assert.ok(r.killed && r.up && r.back && r.truck); assert.ok(r.shots.length && r.shots.every((v) => v === 'mrap')); assert.ok(r.shots.length < 2 || r.gap >= 12);
    assert.ok(r.hits.every((h) => h === 'mrap rear')); assert.deepEqual(r.then, [null]); assert.equal(r.me, 100);
    assert.ok(r.his.every((h, i) => h > 50 && Math.abs(h - r.mine[i]) < 20), 'the blast of your own rocket');
  }

  if (want('safe')) { // you beside the vehicle, in the way, beside the soldiers, running in at the last moment; and it fires once you are clear
    const s = await ev(() => {
      const [a] = TA.start(['atgmteam']), me = PL.ent, out = {}; TA.pin = [[a, -30, 0], [me, 2, 3]]; let V = efcVehMake({ kind: 'mrap', x: 4, z: 0, dir: -1, hold: true });
      const fight = (sec, f) => TA.run(sec, (t) => { efcAllyHeat('test'); return f && f(t); }), n = () => TA.all().length;
      fight(8); out.beside = n(); TA.pin[1] = [me, -10, 0.3]; fight(8); out.way = n();
      TA.pin[1] = [me, -34, 3]; fight(6, () => efcAcOf(a).tube); out.raised = !!efcAcOf(a).tube; TA.pin[1] = [me, 4, 6]; fight(5); out.late = n(); out.down = a.model.gunKey !== 'rpg';
      TA.pin[1] = [me, -34, 3]; fight(20, () => !V.alive); out.first = TA.all().map((l) => l.name); out.dead = !V.alive;
      efcVehClear(); TA.foe(0, 1); TA.foe(1, -1); TA.pin[1] = [me, 5, 0]; EFC_ALLY.log = []; efcAcOf(a).cd = {};
      fight(8, () => { a.visible = false; for (const f of TA.foes) EFC_AR.marks.set(f.e, MATCH.time + 1); }); out.men = n(); out.hp = me.health; return out;
    });
    console.log('safe', JSON.stringify(s));
    assert.deepEqual([s.beside, s.way, s.raised, s.late, s.down], [0, 0, true, 0, true]); assert.ok(s.dead); assert.equal(s.first[0], 'Guided missile'); assert.equal(s.men, 0); assert.equal(s.hp, 100);
  }

  if (want('group')) { // one man alone is not worth a rocket; a class without it never fires one; tandem and Weak spots hit harder than the plain round
    const g = await ev(() => {
      const [a, b] = TA.start(['tankhunter', 'insurgent']), me = PL.ent, out = {}; TA.pin = [[a, -30, 0], [b, -31, 4], [me, -36, 3]]; TA.foe(0, 1);
      TA.run(8, () => { efcAllyHeat('test'); a.visible = false; TA.foes[0].e.health = 100; EFC_AR.marks.set(TA.foes[0].e, MATCH.time + 1); }); out.alone = TA.all().length; out.has = [efcAcOf(a).has.has('Rocket'), efcAcOf(b).has.has('Rocket')];
      const V = efcVehMake({ kind: 'mrap', x: 0, z: 0, dir: 1, hold: true }), hit = (who, dir, k) => { V.hp = 9999; efcVehRocket(V, new V3(...dir), who, k); return Math.round(9999 - V.hp); };
      out.dmg = [hit(me, [0, 0, 1]), hit(a, [0, 0, 1]), hit(a, [-1, 0, 0]), hit(a, [0, 0, 1], EFC_AR.load.tandem.veh)]; efcVehClear();
      // a vehicle that drives across: he leads it
      EFC_ALLY.log = []; EFC_RPG.log = []; efcAcOf(a).cd = {}; TA.foes[0].x = 60; const W = efcVehMake({ kind: 'apc', x: -5, z: 0, dir: 1, hold: true }); TA.pin[0] = [a, -20, 0]; W.want = 7; W.v = 7; W.hp = 9999;
      TA.run(6, () => { efcAllyHeat('test'); return EFC_RPG.log.some((l) => l.k === 'hit'); }); out.moving = EFC_RPG.log.filter((l) => l.k === 'hit').map((l) => l.veh); return out;
    });
    console.log('group', JSON.stringify(g));
    assert.equal(g.alone, 0); assert.deepEqual(g.has, [true, false]); assert.deepEqual(g.dmg, [330, 495, 200, Math.round(330 * 1.5 * 380 / 230)]); assert.deepEqual(g.moving, ['apc']);
  }

  if (want('scout')) { // nobody there: no word. Somebody behind a wall or far off: marked, known to all, gone after its time; the scout himself unseen
    const c = await ev(() => {
      const [s, r] = TA.start(['scout', 'insurgent']), me = PL.ent, out = {}, shown = () => EFC_AR.marks.size;
      TA.pin = [[s, -30, 0], [r, -31, 4], [me, -34, 3]]; PL.yaw = -Math.PI / 2; TA.run(8); out.nobody = TA.did('Scout ahead');
      const e = TA.foe(10, 3); TA.run(2, () => { s.visible = r.visible = false; return shown(); }); out.used = TA.did('Scout ahead'); out.said = EFC_BANTER.log.some((l) => l.text === 'Scout ahead!'); out.shown = shown(); camera.position.set(-34, 2, 3); camera.rotation.set(0, -Math.PI / 2, 0); allyMarksUpdate(); const el = EFC_AR.els[0]; out.over = [EFC_AR.shown, !!el && el.style.opacity];
      out.known = r.lastKnown.distanceTo(e.pos) < 1 && r.target === e; out.shots = s.arms.shots + r.arms.shots; const t0 = MATCH.time; TA.run(20, () => { s.visible = r.visible = false; return !shown(); }); out.lasted = +(MATCH.time - t0).toFixed(0);
      const kit = {}; for (const [cls, name] of [['recon', 'Mark route'], ['droneop', 'Recon drone'], ['overwatchop', 'Overwatch'], ['signaller', 'Listen in']]) {
        const [q] = TA.start([cls]); TA.pin = [[q, -30, 0], [me, -34, 3]]; PL.yaw = -Math.PI / 2; TA.foe(-8, 3); TA.foe(-6, 3);
        TA.run(6, () => { q.visible = false; return shown(); }); kit[name] = [TA.did(name), shown()]; if (cls === 'recon') { out.unseen = efcWardenGrace(q); q.efcAlly.ac.unseen = 0; } 
        if (cls === 'overwatchop') { TA.foe(0, -3); TA.run(6, () => { efcAllyHeat('test'); EFC_AR.marks.clear(); q.arms.shots = 0; return TA.did('Laser mark'); }); out.laser = TA.did('Laser mark'); }
      }
      out.kit = kit; efcEmit('match:left'); allyMarksUpdate(); out.gone = EFC_AR.shown + EFC_AR.marks.size; return out;
    });
    console.log('scout', JSON.stringify(c));
    assert.equal(c.nobody, 0); assert.equal(c.used, 1); assert.ok(c.said && c.known); assert.equal(c.shown, 1); assert.deepEqual(c.over, [1, '0.9']); assert.equal(c.shots, 0, 'still quiet'); assert.ok(c.lasted >= 14 && c.lasted <= 15);
    for (const [n, [used, seen]] of Object.entries(c.kit)) assert.ok(used === 1 && seen === 2, n); assert.equal(c.unseen, true); assert.equal(c.laser, 1); assert.equal(c.gone, 0);
  }
  if (want('street')) { // a street that runs north to south: the Outskirts' Main street, 97l's beat. He hits it parked and on the move, forwards and backing up, from ahead and from behind
    const z = await ev(async () => {
      if (MATCH.state !== 'menu') toMenu(); Settings.map = 'sable'; await mapEnsure('sable'); const R = EFC_ARM_MAPS.sable, out = {};
      TA.start(['antiarmour'], 'sable'); const [a] = EFC_ALLY.on, me = PL.ent; efcArmClear();
      const x = R.line, at = 5, go = (name, dir, gear, v) => {
        efcVehClear(); EFC_ALLY.log = []; EFC_RPG.log = []; efcAcOf(a).cd = {}; if (efcAcOf(a).tube) efcArStow(a);
        const V = efcVehMake({ kind: 'apc', x: R.line, z: 24, axis: 'z', dir, hold: true }); V.hp = 9999; V.gear = gear; TA.pin = [[a, x, at], [me, x + 1, at - 3.5]];
        TA.run(12, () => { efcAllyHeat('test'); V.v = V.want = efcAcOf(a).tube && Math.abs(V.z - 24) < 9 ? v : 0; return EFC_RPG.log.some((l) => l.k === 'hit'); });
        out[name] = [TA.all().length, ...EFC_RPG.log.filter((l) => l.k === 'hit').map((l) => l.veh + ' ' + l.side), +Math.abs(V.z - 24).toFixed(1)];
      };
      go('ahead', -1, 1, 0); go('behind', 1, 1, 0); go('drives', 1, 1, 3.6); go('backs', -1, -1, 3.6); return out;
    });
    console.log('street', JSON.stringify(z));
    assert.deepEqual(Object.values(z).map((v) => v.slice(0, 2)), [[1, 'apc front'], [1, 'apc rear'], [1, 'apc rear'], [1, 'apc front']]); assert.ok(z.drives[2] > 1 && z.backs[2] > 1);
  }
  assert.deepEqual(errors, []);
  console.log('test-loya-ally-rockets ok');
} finally { await browser.close(); }
