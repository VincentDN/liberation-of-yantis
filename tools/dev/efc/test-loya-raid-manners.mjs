// LoYa: what the testers of 23 Dec 2026 ran into in raids. No gun left means empty hands, never the engine's loaded M4A1 (23c); the bag shows the
// rounds as they are; the clock is announced before it runs out; walking out alive is not shown as death; and allies: the last steps to a job, smoke before
// a charge, a breacher clear of his own blast, a tree is no wall, the order menu close by, a hostile in view after the quiet seconds.
// Headless and muted: node tools/dev/efc/test-loya-raid-manners.mjs [hands clock out words | jobs smoke breach order still: only these]
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';

const only = process.argv.slice(2), want = (n) => !only.length || only.includes(n);
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 640, h: 360, settings: { map: 'roadblock' } });
const ev = (f, a) => page.evaluate(f, a);
try {
  await ev(() => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; EFC.cfg.wDodge = false; window.RM = { said: [], foe: null, me: null };
    const msg = hudMsg; hudMsg = (t, ...a) => { RM.said.push(String(t)); return msg(t, ...a); }; // eslint-disable-line no-global-assign
    RM.run = (s, f) => { for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) {
      for (const e of entities) if (!e.isPlayer && !e.efcAlly && e !== (RM.foe && RM.foe.e) && !e.off) { e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
      if (RM.foe && RM.foe.e.alive) { const F = RM.foe, e = F.e; e.pos.set(F.x, groundHeight(F.x, F.z, 3, 0.1), F.z); e.vel.set(0, 0, 0); e.visible = false; e.target = null; e.aw.clear(); e.blindT = MATCH.time + 5; e.decideT = 5; }
      if (RM.me) { PL.ent.pos.set(RM.me[0], groundHeight(RM.me[0], RM.me[1], 3, 0.1), RM.me[1]); PL.ent.vel.set(0, 0, 0); }
      if (f && f(i / 30)) return true; matchTick(1 / 30, false); } return false; };
    RM.start = (classes) => {
      Math.random = efcRng(7); RM.foe = RM.me = null; efcSumHide(); EFC_LOYA_RAID.result = null; EFC_ALLY.log = [];
      const op = { id: 'm' + classes.join(), region: 'oros', op: 'checkpoint', map: 'roadblock', night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies: classes.map((c, i) => ({ id: 'a' + i, name: ['Ana', 'Bo'][i], class: c, level: 5, perks: {} })) };
      efcCall('loya:start', { op, rebel: op.rebel }); startMatch({}); RM.run(0.5); RM.said.length = 0; return EFC_ALLY.on; };
    RM.enemy = (x, z) => { const e = entities.find((b) => b.squad === 'w' && !b.efcAlly); e.off = e.efcOff = false; spawnEntity(e); e.efcArmor = null; e.protT = 0; RM.foe = { e, x, z }; return e; };
  });

  if (want('hands')) {
    const r = await ev(() => {
      RM.start([]); const o = {}, p = PL.ent, give = () => { EFC.inv.slots.primary = { id: 'w_ak47', n: 1, mag: 30 }; EFC.inv.slots.sidearm = null; efcEmit('inv:changed'); };
      give(); RM.run(0.6); const w = curW(); o.gun = [w.def.key, w.mag, w.reserve]; w.mag = 2; w.reserve = 7; RM.run(0.1);
      const it = EFC.inv.slots.primary; o.bag = [it.mag, it.res];
      EFC.inv.slots.primary = null; efcEmit('inv:changed'); RM.run(0.3);
      o.bare = efcBareHands(); o.slots = p.arms.slots.map((s) => [s.def.key, s.mag, s.reserve]); const shots = p.arms.shots || 0; RM.said.length = 0;
      PL.held = PL.queued = true; RM.run(0.5); PL.held = false; o.fired = (p.arms.shots || 0) - shots; o.said = RM.said.slice(); o.low = VM.lowerTarget; o.hud = $('hud').classList.contains('efc-bare'); o.check = efcRaidMagCheckReady();
      EFC.inv.slots.primary = it; efcEmit('inv:changed'); RM.run(1); o.back = [curW().def.key, curW().mag, curW().reserve, efcBareHands(), VM.lowerTarget, $('hud').classList.contains('efc-bare')];
      return o;
    });
    console.log('hands', JSON.stringify(r));
    assert.deepEqual(r.gun.slice(1), [30, 120]); assert.deepEqual(r.bag, [2, 7]); assert.equal(r.bare, true); assert.ok(r.slots.every(([k, m, s]) => k !== 'm4' && m + s === 0)); assert.equal(r.fired, 0);
    assert.ok(r.said.includes('You have no gun')); assert.equal(r.low, 1); assert.equal(r.hud, true); assert.equal(r.check, false); assert.deepEqual(r.back.slice(1), [2, 7, false, 0, false]);
  }

  if (want('clock')) {
    const r = await ev(() => {
      RM.start([]); const o = {}, at = (t) => { MATCH.timeLeft = t + 0.05; RM.said.length = 0; RM.run(0.2); return RM.said.join('|'); };
      o.five = at(300); o.none = at(200); o.two = at(120); o.one = at(60); RM.run(1); efcBhudUpdate(0.2); o.shown = $('efcOsdTR').classList.contains('show'); o.text = $('efcOsdTR').textContent; return o;
    });
    console.log('clock', JSON.stringify(r)); assert.match(r.five, /5 minutes left/); assert.equal(r.none, ''); assert.match(r.two, /2 minutes left/); assert.match(r.one, /1 minute left.*lost/); assert.equal(r.shown, true);
  }

  if (want('out')) {
    const r = await ev(() => {
      const see = () => { for (let i = 0; i < 40; i++) { updatePlayer(1 / 30); renderFrame(1 / 30); } return { y: camera.position.y, roll: +camera.rotation.z.toFixed(3), des: +(window.uDesatSeen || 0) }; };
      RM.start([]); RM.run(0.5); const a = PL.ent, y0 = PL.ent.pos.y; efcRaidExtract(EFC_RAID.ents ? a : a, { id: 'x', name: 'Out' }); const o = { out: a.out, alive: a.alive }; Object.assign(o, see()); o.dy = +(o.y - y0).toFixed(2); return o;
    });
    console.log('out', JSON.stringify(r)); assert.equal(r.out, true); assert.ok(r.dy > 0.9, 'the view does not fall'); assert.ok(Math.abs(r.roll) < 0.1);
  }

  if (want('words')) {
    const r = await ev(() => {
      RM.start([]); const o = {}; o.body = efcUirName({ kind: 'body', name: PL.ent.name }); o.other = efcUirName({ kind: 'body', name: 'Warden' });
      EFC.inv.bag.length = 0; RM.said.length = 0; const f = efcMedHoldAllowed; efcMedHoldAllowed = () => true; efcMedKey({ code: 'KeyH', preventDefault() {} }, true); efcMedHoldAllowed = f; o.heal = RM.said.join('|'); // eslint-disable-line no-global-assign
      const said = []; EFC_ESC.said = null; const L = efcOn('radio:intercept', (d) => said.push(d.text)); for (let i = 0; i < 12; i++) efcEscSay('elite'); o.twice = said.some((t, i) => i && t === said[i - 1]); void L; return o;
    });
    console.log('words', JSON.stringify(r)); assert.equal(r.body, 'your body'); assert.equal(r.other, 'Warden'); assert.equal(r.heal, 'Nothing to heal with'); assert.equal(r.twice, false);
  }

  if (want('jobs')) { // a path that ends 2 m short: he walks the rest
    const r = await ev(() => {
      const [a] = RM.start(['sapper']), b0 = a.pos.clone(), y = b0.y; let to = null;
      for (let i = 0; i < 16 && !to; i++) { const p = new V3(b0.x + Math.sin(i * 0.4) * 2.2, y, b0.z + Math.cos(i * 0.4) * 2.2); if (navWalkable(b0, p) && botSpotFree(p.x, p.z, y, false)) to = p; }
      a.vel.set(0, 0, 0); let n = 0; for (; n < 90; n++) { const d = hyp(a.pos.x - to.x, a.pos.z - to.z); if (d <= 0.6) break; efcAwShuffle(a, to, d, 1 / 30); } return { n, d: hyp(a.pos.x - to.x, a.pos.z - to.z) };
    });
    console.log('jobs', JSON.stringify(r)); assert.ok(r.d <= 0.6);
  }

  if (want('smoke')) { // busy with a charge while you bleed: smoke first, then back to it
    const r = await ev(() => {
      const [a] = RM.start(['infiltrator']), me = PL.ent, K = efcAcOf(a); a.pos.copy(me.pos); const o = { t: null };
      K.task = { name: 'Sabotage', jobs: [{ at: me.pos.clone(), stand: a.pos.clone(), dur: 6, set: () => {} }], work: 1, t: MATCH.time, e: { pos: me.pos } }; me.health = 20;
      const T = efcAcThreat, N = botNadeClear; efcAcThreat = (p) => ({ pos: p.clone().add(new V3(0, 0, 15)) }); botNadeClear = () => true; efcAllyHeat('test'); K.lookS = 0; // eslint-disable-line no-global-assign
      for (let i = 0; i < 60 && o.t === null; i++) { a.onGround = true; efcAcSmokeTick(a, K, MATCH.time); if (EFC_ALLY.log.some((l) => l.k === 'ability' && l.name === 'Smoke out')) o.t = i; MATCH.time += 1 / 30; }
      efcAcThreat = T; botNadeClear = N; o.task = !!K.task; return o; // eslint-disable-line no-global-assign
    });
    console.log('smoke', JSON.stringify(r)); assert.ok(r.t !== null && r.t < 5); assert.equal(r.task, false);
  }

  if (want('breach')) { // Oros crossroads, thin walls; a trunk is none
    const r = await ev(() => {
      const o = { runs: [] };
      for (const [x, z, fx, fz] of [[60.5, -59.5, 60.5, -63.8], [41.5, 56.5, 41.5, 60.2]]) {
        const [a] = RM.start(['breacher']); RM.enemy(fx, fz); a.pos.set(x, groundHeight(x, z, 3, 0.1), z); a.visible = false; a.target = null; EFC_AR.marks.set(RM.foe.e, MATCH.time + 99); const w = efcAbWall(a, MATCH.time); o.runs.push(!!w);
      }
      return o;
    });
    console.log('breach', JSON.stringify(r)); assert.deepEqual(r.runs, [false, false], 'the blast would be stopped behind the first, the second is a tree');
    const c = await ev(() => {
      const [a] = RM.start(['breacher']), at = a.pos.clone(); at.y += 1.1; const C = { on: null, at, out: at.clone().add(new V3(0.6, 0, 0)), who: a, name: 'Breach' }; const o = {}; o.near = efcAbInBlast(C); C.out = at.clone().add(new V3(60, 0, 0)); o.far = efcAbInBlast(C); return o;
    });
    assert.deepEqual(c, { near: true, far: false });
  }

  if (want('order')) {
    const r = await ev(() => {
      const [a] = RM.start(['medic']), p = PL.ent.pos, f = new V3(-Math.sin(PL.yaw), 0, -Math.cos(PL.yaw)); a.pos.set(p.x + f.x * 1.5, p.y, p.z + f.z * 1.5); const o = {}, aim = (h) => { camera.position.set(p.x, p.y + 1.62, p.z); camera.lookAt(a.pos.x, a.pos.y + h, a.pos.z); camera.updateMatrixWorld(); return efcOrdContext().one === a; };
      o.feet = aim(0.1); o.head = aim(1.7); o.chest = aim(1.2); camera.lookAt(p.x - f.x * 5, p.y + 1, p.z - f.z * 5); camera.updateMatrixWorld(); o.away = efcOrdContext().one === a; return o;
    });
    console.log('order', JSON.stringify(r)); assert.deepEqual(r, { feet: true, head: true, chest: true, away: false });
  }

  if (want('still')) {
    const r = await ev(() => {
      const [a] = RM.start(['medic']), e = RM.enemy(a.pos.x, a.pos.z + 20), o = {}, S = EFC_ALLY; a.target = e; a.visible = true; o.before = efcAllyFree(a); efcAllyHeat('test'); o.hot = efcAllyFree(a); S.hotUntil = MATCH.time - 1; o.quiet = efcAllyFree(a); a.visible = false; o.unseen = efcAllyFree(a); a.visible = true; S.stay = false; o.off = efcAllyFree(a); S.stay = true; return o;
    });
    console.log('still', JSON.stringify(r)); assert.deepEqual(r, { before: false, hot: true, quiet: true, unseen: false, off: false });
  }
  assert.deepEqual(errors, []); console.log('raid manners ok');
} finally { await browser.close(); }
