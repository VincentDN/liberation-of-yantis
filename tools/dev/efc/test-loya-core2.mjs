// A large battle on the second processor core (99zx to 99zz): both sides start the same, what you do reaches the soldiers over there, and what they do
// reaches your screen. node test-loya-core2.mjs [battle] [size]
import { openGame } from './harness.mjs';
const [id = 'suburbs', size = 'heavy'] = process.argv.slice(2);
const { browser, page, errors } = await openGame({ noMap: true, w: 640, h: 360 });
let bad = 0; const ok = (c, t, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + t, c ? '' : JSON.stringify(x)); if (!c) bad++; };
await page.evaluate(([id, size]) => {
  EFC_CORE2.on = true; EFC_CORE2.wait = 120000; LOCK.fallback = true; EFC_BATTLE_FIGHT.wait = 6; EFC.cfg.downedOff = true;
  window.RUNON = async (secs) => { // your side at 60 steps a second, never ahead of the other by more than a step
    for (const end = MATCH.time + secs; MATCH.time < end && MATCH.state === 'playing' && !EFC_LOYA_RAID.result;) {
      matchTick(1 / 60, false); const P = EFC_C2P, w0 = performance.now();
      while (P.snaps.length && P.snaps[P.snaps.length - 1].t < MATCH.time + 0.02 && performance.now() - w0 < 1500) await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
    }
  };
  window.UNTIL = async (f, secs) => { const end = MATCH.time + secs; while (!f() && MATCH.time < end && MATCH.state === 'playing' && !EFC_LOYA_RAID.result) await RUNON(0.1); return !!f(); };
  window.THERE = (code) => new Promise((r) => { const w = EFC_C2P.w, id = 'q' + Math.random(), on = (e) => { if (e.data.id === id) { w.removeEventListener('message', on); r(e.data.v); } }; w.addEventListener('message', on); w.postMessage({ id, code }); });
  const st = window.setTimeout, ct = window.clearTimeout; window.WAITS = new Set(); // the loading screen's clock (EFC_CORE2.wait)
  window.setTimeout = (f, ms, ...a) => { const t = st(f, ms, ...a); if (ms === 120000) WAITS.add(t); return t; }; window.clearTimeout = (t) => { WAITS.delete(t); ct(t); };
  window.RAF = window.requestAnimationFrame; efcBattleStart(id, size);
}, [id, size]);
const up = async () => { await page.evaluate(() => { window.requestAnimationFrame = RAF; }); await page.waitForFunction(() => MATCH.state === 'playing' && !EFC_SUM.s && (EFC_CORE2.live && MATCH.time < 5 || EFC_C2P.fail), null, { timeout: 90000, polling: 200 }); return page.evaluate(() => (window.requestAnimationFrame = () => 1, { live: EFC_CORE2.live, fail: EFC_C2P.fail, diff: (EFC_C2P.diff || ['not compared']).slice(0, 5), ms: EFC_C2P.info && EFC_C2P.info.ms })); };
const s = await up(); ok(s.live && !s.fail, 'the battle runs on the second core', s); ok(s.live && !s.diff.length, 'both sides start the same', s.diff); console.log('ready after', s.ms, 'ms');

const a = await page.evaluate(async (id) => {
  EFC_DEV.health = true; const r = {}, me = PL.ent, foes = () => entities.filter((e) => e.alive && !e.off && e.squad === 'w');
  r.order = efcAllyOrder({ type: 'hold' }, null) ? await UNTIL(() => EFC_ALLY.on.filter((b) => !b.efcAlly.from).every((b) => b.efcAlly.order.type === 'hold'), 3) : false;
  await UNTIL(() => foes().length > 3, 60); const k0 = me.kills; let f; r.shots = [];
  for (const q of foes().filter((b) => !b.efcShw && !b.efcMarksman).slice(0, 3)) { f = q; me.pos.copy(f.pos).add(new V3(Math.sin(f.yaw) * 3, 0, Math.cos(f.yaw) * 3));
  for (let i = 0; i < 25 && f.alive; i++) { const o = new V3(me.pos.x, me.pos.y + 1.6, me.pos.z); fireRay(me, o, entChest(f, new V3()).sub(o).normalize(), curW().def, o.clone(), true, 1); me.lastShotT = MATCH.time; await RUNON(0.1); }
    r.shots.push([f.name, f.alive, Math.round(f.health), +me.pos.distanceTo(f.pos).toFixed(1)]); if (!f.alive) break; } // up to three: one may step behind a wall
  await RUNON(0.4); r.shot = [!f.alive, me.kills - k0];
  const g = foes()[0]; spawnNade(me, entChest(g, new V3()), new V3(0, 0.5, 0), 0.4, 'frag'); r.nade = await UNTIL(() => NADES.length > 0, 1);
  const m0 = EFC_MINE.list.length; efcMineAdd(me.pos.clone(), 0, me, 1); r.mine = await UNTIL(() => EFC_MINE.list.length > m0, 1) && await THERE('EFC_MINE.list.length') === EFC_MINE.list.length;
  if (EFC_CUT.set) { efcCutDown(me, false); r.cut = await UNTIL(() => EFC_CUT.down && EFC_CUT.set.dead.visible, 1) && await THERE('EFC_CUT.down'); }
  const V = EFC_VEH.list.find((v) => v.alive && v.root.visible);
  if (V) {
    const hp = V.hp; r.veh = false;
    for (let i = 0; i < 3 && V.alive; i++) { const o = new V3(V.x - V.uz * 7, V.y + 1.2, V.z + V.ux * 7), d = new V3(V.uz, 0, -V.ux); fireRay(me, o, d, WEAPONS.rpg, o.clone(), true, 1); const seen = await UNTIL(() => EFC_C2_HERE.size > 0, 0.5); r.rocket = r.rocket || seen; await RUNON(1.2); }
    r.veh = [Math.round(hp), Math.round(V.hp), V.alive, V.wreck.visible];
  }
  { // a man of the tall kind (the shield Warden, 83c) is drawn larger about his feet here too, and an ordinary one is not
    const b = foes()[0], skin = b.skin, far = (k) => Math.hypot(...['x', 'y', 'z'].map((c) => b.model.root.position[c] - b.pos[c] * (1 - k))); b.skin = 'riot'; await RUNON(0.1); r.tall = [b.model.root.scale.x, far(1.1)]; b.skin = skin; await RUNON(0.1); r.tall.push(b.model.root.scale.x, far(1));
  }
  await RUNON(8);
  const SEE = '({ line: EFC_BATTLE_FIGHT.line, go: EFC_BATTLE_FIGHT.go, box: COL.length, alive: entities.filter((e) => e.alive && !e.off).length, mines: EFC_MINE.list.length, walls: EFC_PREP.walls.length })';
  for (let i = 0; i < 6; i++) { r.here = window.eval(SEE); r.there = await THERE(SEE); if (JSON.stringify(r.here) === JSON.stringify(r.there)) break; await RUNON(0.15); } // (a man who falls this instant is on his way)
  r.unknown = await THERE('EFC_C2W.unknown'); r.text = [...document.querySelectorAll('#efcObj, #efcAmbObj')].map((e) => e.textContent).join(' '); r.errs = EFC_C2P.errs || [];
  if (id === 'column') { // you have the launcher: the column sets off, you see it come in, the trap is sprung
    const x0 = EFC_VEH.list.map((v) => v.x); const C = EFC_RPG.crates[0]; efcRpgCrateUse(C); C.t = 1; efcRpgCrateUse(C); EFC_DEV.health = true; r.column = [await UNTIL(() => EFC_AMB.sprung, 60), EFC_VEH.list.every((v, i) => v.root.visible && v.x - x0[i] > 50), await UNTIL(() => foes().length > 5, 10)];
  }
  EFC_DEV.health = false; const t0 = MATCH.time; const h = me.health; for (let k = 0; k < 4 && !r.hurt; k++) { const L = foes(), b = L[k % Math.max(1, L.length)]; if (b) me.pos.copy(b.pos).add(new V3(5, 0, 0)); r.hurt = await UNTIL(() => me.health < h || !me.alive, 12); } // (a wall may stand between you and the first of them)
  r.hurtT = +(MATCH.time - t0).toFixed(1); EFC_DEV.health = true;
  return r;
}, id);
console.log(JSON.stringify(a));
ok(a.order, 'your order reaches them'); ok(a.shot[0] && a.shot[1] >= 1, 'your bullets kill, and the kill is yours', a.shot); ok(a.tall[0] === 1.1 && a.tall[2] === 1 && a.tall[1] < 1e-6 && a.tall[3] < 1e-6, 'a shield Warden stands on the ground at his full size', a.tall); ok(a.nade, 'your grenade flies'); ok(a.mine, 'your mine lies on both sides');
if ('cut' in a) ok(a.cut, 'cutting their radio silences HQ'); if (a.veh) { ok(a.rocket, 'your rocket is seen in flight'); ok(!a.veh[2] && a.veh[3], 'your rockets burn a vehicle', a.veh); }
ok(JSON.stringify(a.here) === JSON.stringify(a.there), 'after the fight both sides still agree', [a.here, a.there]); ok(/Occupiers: \d+/.test(a.text) || id === 'marezha' || id === 'ridge', 'the goals on screen follow', a.text);
ok(!Object.keys(a.unknown).length, 'nothing appears over there that your screen does not know', a.unknown); ok(!a.errs.length, 'no errors over there', a.errs.slice(0, 3)); ok(a.hurt, 'they hurt you'); if (a.column) ok(a.column.every((x) => x), 'the column drives in and stops in the trap, and its men get out', a.column);

const won = !/marezha|ridge|column/.test(id), e = await page.evaluate(async (won) => { // they are all gone, and the field is yours; or you fall
  if (won) { await THERE("for (const b of entities) if (b.squad === 'w' && b.alive && !b.off) killEnt(b, PL.ent, 'test', false, new V3(0, 0, 1)); efcObjReserve = () => 0; efcEscOn = () => false; EFC_BATTLE_FIGHT.go = true; 1"); await UNTIL(() => false, 14); }
  else { EFC_DEV.health = false; PL.ent.protT = 0; for (let i = 0; i < 40 && PL.ent.alive; i++) applyDamage(PL.ent, 9999, entities.find((b) => b.squad === 'w'), 'test', false, new V3(0, 0, 1)); await UNTIL(() => false, 14); }
  const out = PL.ent.out; for (let i = 0; i < 900 && !EFC_SUM.s; i++) { matchTick(1 / 30, false); if (i % 30 === 0) await new Promise((go) => setTimeout(go, 0)); }
  return { out: !!out, sum: !!EFC_SUM.s, won: !!EFC_BATTLE.won, state: MATCH.state, line: EFC_BATTLE_FIGHT.line };
}, won);
ok(e.sum && e.out === won && e.won === won, won ? 'the last one down ends the battle, won' : 'you fall, and the battle ends', e);
await page.waitForTimeout(300); await page.evaluate(() => { window.requestAnimationFrame = RAF; $('efcSumAgain') && $('efcSumAgain').click(); }); const s2 = await up(); ok(s2.live && !s2.diff.length, 'the same battle again, again the same on both sides', s2);
ok(!await page.evaluate(() => WAITS.size), 'the clock of the loading screen has stopped: it would end the second core in the middle of the battle');
const apart = await page.evaluate(() => { // two snapshots, the same man 9 m higher in the second, or not yet drawn in the first: he is never shown in between
  const e = entities.find((b) => !b.isPlayer && b.alive && !b.off), n = entities.indexOf(e), f = EFC_C2_F, go = (y0, y1, seen0) => { const A = new Float32Array(EFC_C2_MAN), B = new Float32Array(EFC_C2_MAN); A[0] = B[0] = n; A[1] = f.alive | (seen0 ? f.seen : 0); B[1] = f.alive | f.seen; A[3] = y0; B[3] = y1; efcC2Men({ F: A }, { F: B, n: entities.length }, 0.5, 0); return e.pos.y; };
  return [go(0, 9, true), go(0, 2, false), go(0, 2, true)]; });
ok(apart[0] === 9 && apart[1] === 2 && apart[2] === 1, 'a man set down on another height is not drawn halfway', apart);
const lost = await page.evaluate(async () => { // the second core dies in the middle of it: the page goes on by itself
  await THERE('if (EFC_DEF.on) EFC_DEF.waves[0].at = 0; 1'); await RUNON(4); const MARK = "JSON.stringify(entities.map((b) => (b.isPlayer ? 0 : [!!b.efcStayDead, !!b.efcStarted, !!b.efcEsc, b.efcDefWay ?? -1])))", marks = [(0, eval)(MARK), await THERE(MARK)];
  await THERE("for (const b of EFC_ALLY.on) if (b.efcAlly.from) killEnt(b, entities.find((e) => e.squad === 'w'), 'test', false, new V3(0, 0, 1)); 1"); await RUNON(0.5); const fresh = EFC_BATTLE_FIGHT.fresh; EFC_CORE2.lost = 200; EFC_DEV.health = true; const n = entities.filter((e) => e.alive && !e.off).length, w = console.warn; console.warn = () => {}; EFC_C2P.w.terminate(); matchTick(1 / 30, false); await new Promise((r) => setTimeout(r, 400)); matchTick(1 / 30, false); console.warn = w;
  const laid = EFC_ALLY.on.filter((b) => b.efcAlly.from && !b.alive); // they are replaced, though only the second core knew since when they lie there
  const at = entities.map((e) => e.pos.clone()); for (let i = 0; i < 450; i++) matchTick(1 / 30, false); const m = entities.filter((e) => e.alive && !e.off);
  for (let i = 0; fresh && i < 1200 && EFC_BATTLE_FIGHT.fresh === fresh; i++) { EFC_BATTLE_FIGHT.go = true; matchTick(1 / 30, false); }
  return { marks: marks[0] === marks[1], sent: !EFC_DEF.on || (EFC_DEF.waves[0].out && EFC_DEF.waves[0].men.every((b) => b.efcStayDead)), live: EFC_CORE2.live, n, laid: laid.length, came: !fresh || EFC_BATTLE_FIGHT.fresh < fresh, left: m.length, walk: m.filter((e) => e.pos.distanceTo(at[entities.indexOf(e)]) > 1).length, state: MATCH.state };
});
ok(!lost.live && lost.left > lost.n / 2 && lost.walk > 1 && lost.state === 'playing', 'when the second core dies, the battle goes on without it', lost); ok(lost.marks && lost.sent, 'the page knows who came in during the battle and must stay dead', lost); ok(lost.came, 'and those who fell before are replaced', lost);
await page.evaluate(async () => { pauseGame(); efcQuitAsk(); $('efcQuitGo').click(); }); await page.waitForTimeout(600);
const out = await page.evaluate(() => ({ state: MATCH.state, live: EFC_CORE2.live, w: !!EFC_C2P.w, things: EFC_C2_HERE.size, heads: EFC_LOYA_HEAD.soldiers.size, men: entities.length })); ok(out.state === 'menu' && !out.live && !out.w && !out.things, 'leaving stops the second core', out); ok(out.heads <= out.men, 'and lets go of the men the battle added', out);
ok(!errors.length, 'no errors on the page', errors.slice(0, 4)); await browser.close(); console.log(bad ? `${bad} FAILED` : 'all ok'); process.exit(bad ? 1 : 0);
