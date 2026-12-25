// An ordinary raid on the second processor core (99zx to 99zz, EFC_CORE2.all): both sides start the same, and what a raid is made of besides the shooting
// crosses: looting, a silent takedown, a shield bash, slow motion, a minefield, an execution, the result. node test-loya-core2-raid.mjs [map] [op as JSON]
import { openGame } from './harness.mjs';
const [map = 'roadblock', more = '{"op":"checkpoint","response":3}'] = process.argv.slice(2);
const { browser, page, errors } = await openGame({ noMap: true, w: 640, h: 360 });
let bad = 0; const ok = (c, t, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + t, c ? '' : JSON.stringify(x)); if (!c) bad++; };
await page.evaluate(([map, more]) => {
  EFC_CORE2.all = true; EFC_CORE2.wait = 120000; EFC.loya.test = true; LOCK.fallback = true;
  window.RUNON = async (secs) => { // your side at 60 steps a second, never ahead of the other by more than a step
    for (const end = MATCH.time + secs; MATCH.time < end && MATCH.state === 'playing' && !EFC_LOYA_RAID.result;) {
      matchTick(1 / 60, false); const P = EFC_C2P, w0 = performance.now();
      while (P.snaps.length && P.snaps[P.snaps.length - 1].t < MATCH.time + 0.02 && performance.now() - w0 < 1500) await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
    }
  };
  window.UNTIL = async (f, secs) => { const end = MATCH.time + secs; while (!f() && MATCH.time < end && MATCH.state === 'playing' && !EFC_LOYA_RAID.result) await RUNON(0.1); return !!f(); };
  window.THERE = (code) => new Promise((r) => { const w = EFC_C2P.w, id = 'q' + Math.random(), on = (e) => { if (e.data.id === id) { w.removeEventListener('message', on); r(e.data.v); } }; w.addEventListener('message', on); w.postMessage({ id, code }); });
  window.FOES = () => entities.filter((e) => e.alive && !e.off && !e.isPlayer && !e.efcAlly);
  window.SAME = async (code) => { let a, b; for (let i = 0; i < 8; i++) { a = JSON.stringify(window.eval(code)); b = JSON.stringify(await THERE(code)); if (a === b) return true; await RUNON(0.15); } return [a, b]; }; // (what happens this instant is on its way)
  const op = { ...efcLoyaQuickOp(map, { free: true }), id: 'c2', region: 'x', quick: false, seed: 42, allies: [], ...JSON.parse(more) };
  window.RAF = window.requestAnimationFrame; EFC.loya.op = op; efcCall('loya:start', { op, rebel: op.rebel });
}, [map, more]);
await page.waitForFunction(() => MATCH.state === 'playing' && (EFC_CORE2.live && MATCH.time < 5 || EFC_C2P.fail), null, { timeout: 90000, polling: 200 });
const s = await page.evaluate(() => (window.requestAnimationFrame = () => 1, { live: EFC_CORE2.live, fail: EFC_C2P.fail, diff: (EFC_C2P.diff || ['not compared']).slice(0, 5) }));
ok(s.live && !s.fail, 'the raid runs on the second core', s); ok(!s.diff.length, 'both sides start the same', s.diff);

const a = await page.evaluate(async () => {
  EFC_DEV.health = true; const r = {}, me = PL.ent; await RUNON(2);
  // from behind, unseen
  const active = pointerActive; pointerActive = () => true; // eslint-disable-line no-global-assign
  let v = null, t = null; await THERE('EFC_TAKEDOWN.log = []; 1');
  for (const b of FOES().filter((q) => !q.efcMarksman && !q.efcShw)) { v = b; for (let i = 0; i < 25 && !t && !b.target; i++) { const y = b.lookYaw !== undefined ? b.lookYaw : b.yaw; me.pos.set(b.pos.x + Math.sin(y) * 1.4, b.pos.y, b.pos.z + Math.cos(y) * 1.4); PL.yaw = me.yaw = y; PL.pitch = me.pitch = 0; await RUNON(0.05); t = efcTakedownPick(); } if (t) break; (r.why = r.why || []).push([b.name, b.alive, b.target ? b.target.name || 1 : 0, +me.pos.distanceTo(b.pos).toFixed(1), me.alive, MATCH.time.toFixed(1), 'can ' + efcTakedownCanAct(), 'aware ' + ((b.aw && b.aw.get(me)) || 0).toFixed(2), 'turn ' + ((b.lookYaw ?? b.yaw) - b.yaw).toFixed(2), 'clear ' + lineClear(camera.position, entChest(b, new V3())), 'cam ' + camera.position.distanceTo(me.pos).toFixed(1)]); }
  if (v) {
    r.pick = !!t && t.squad === "w" && t.pos.distanceTo(me.pos) < 3; // (hunters stand close together: a mate in reach will do)
    EFC_TAKEDOWN.log = []; r.start = !!t && efcTakedownStart(t); let slow = 1; r.dead = await UNTIL(() => { slow = Math.min(slow, EFC_TAKEDOWN.scale); return t && !t.alive; }, 2); r.slow = slow < 0.7;
    r.silent = await THERE('(EFC_TAKEDOWN.log.find((q) => q.k === "hit") || {}).silent'); r.heard = await THERE('(EFC_TAKEDOWN.log.find((q) => q.k === "hit") || {}).witness || ""'); EFC_LGORE.log = []; for (let i = 0; i < 60; i++) { await RUNON(0.1); updateFx(0.1); } r.pools = EFC_LGORE.log.filter((x) => x.k === 'pool').length; pointerActive = active; // eslint-disable-line no-global-assign
    const L = "efcCall('world:list').map((c) => [c.id, (c.items || []).length])", b = efcCall('world:list').find((c) => c.kind === 'body' && c.items && c.items.length); r.body = !!b; if (b) { const n = b.items.length; efcCall('world:take', b.id, 0); await RUNON(0.3); r.took = b.items.length === n - 1 || !efcCall('world:list').includes(b); } r.crates = await SAME(L);
  }
  // a friend goes down, and you help them up
  const pal = EFC_ALLY.on.find((b) => b.alive && !b.off);
  if (pal) { const i = entities.indexOf(pal); await THERE(`entities[${i}].protT = 0; applyDamage(entities[${i}], 9999, entities[${i}], 'test'); 1`); r.fell = await UNTIL(() => !pal.alive && efcLossDown(pal), 2); await RUNON(3); efcAcRise(pal, 25); r.rose = await UNTIL(() => pal.alive, 1) && await THERE(`entities[${i}].alive`); }
  // a shield in your face
  const d0 = EFC_SHWP.t; await THERE('efcShieldBashed({ x: 1, z: 0, d: 5 }, entities.find((e) => e.squad === "w" && e.alive)); 1'); r.bash = await UNTIL(() => EFC_SHWP.t > d0 && EFC_SHWP.daze > 0, 1);
  // slow motion, asked for and granted
  EFC_SLOWMO.allowed = true; await THERE('EFC_SLOWMO.allowed = true; 1'); efcSlowmoPress(); r.slowmo = await UNTIL(() => EFC_SLOWMO.on, 1); efcSlowmoPress(); r.fast = await UNTIL(() => !EFC_SLOWMO.on, 1);
  // a mine of theirs under your boot
  const F = EFC_MF.fields[0]; r.fields = await SAME('efcCall("mines:fields")');
  if (F) { const m = F.mines[0], n = EFC_MINE.list.length; me.crouch = false; for (let i = 0; i < 20 && EFC_MINE.list.length === n; i++) { me.pos.copy(m.p); await RUNON(0.1); } r.mine = EFC_MINE.list.length < n; await RUNON(1); r.after = await SAME('efcCall("mines:fields")'); }
  // down, and one of them comes to finish it
  const near = FOES().find((b) => !b.efcMarksman); if (near) { me.pos.copy(near.pos).add(new V3(4, 0, 0)); me.pos.y = groundHeight(me.pos.x, me.pos.z, me.pos.y + 1); EFC_DEV.health = false; me.protT = 0; if (!me.efcDowned) efcDownedStart(me, near); await RUNON(0.3); r.down = await THERE('!!PL.ent.efcDowned'); r.exec = await (async () => { for (let i = 0; i < 80 && me.alive; i++) { if (await THERE('EFC_EXEC.jobs.size')) return true; await RUNON(0.5); } return !me.alive; })(); }
  r.goal = await SAME('({ d: EFC_OBJ.done, g: EFC_OBJ.gone, l: EFC_OBJ.losses, h: EFC_OBJ.held })'); r.unknown = await THERE('EFC_C2W.unknown'); r.errs = EFC_C2P.errs || [];
  if (me.alive) { const R = 'JSON.stringify((() => { const q = efcLoyaResultOf({ result: "killed", kills: 0, items: [] }); delete q.at; delete q.pack; return q; })())'; r.result = await SAME(R); }
  return r;
});
console.log(JSON.stringify(a));
if ('pick' in a) { if (a.why) console.log('not taken from behind:', JSON.stringify(a.why)); ok(a.pick && a.start && a.dead, 'a takedown from behind', a); ok(a.silent === true || a.heard, 'and nobody hears it, unless a mate saw it', [a.silent, a.heard]); ok(a.slow, 'time slows for it'); ok(a.pools > 0, 'blood spreads under him', a.pools); ok(a.body && a.took, 'his body can be searched'); ok(a.crates === true, 'every crate holds the same on both sides', a.crates); }
if ('fell' in a) ok(a.fell && a.rose, 'a fallen friend is helped up', [a.fell, a.rose]); ok(a.bash, 'a shield bash dazes you'); ok(a.slowmo && a.fast, 'slow motion goes on and off', a); ok(a.fields === true, 'the minefields are the same', a.fields);
if ('mine' in a) { ok(a.mine, 'a mine under your boot goes off'); ok(a.after === true, 'and is gone on both sides', a.after); }
if ('down' in a) { ok(a.down, 'they know you are down'); ok(a.exec, 'one of them comes to finish it'); }
ok(a.goal === true, 'the goal stands the same', a.goal); if ('result' in a) ok(a.result === true, 'the same result', a.result);
ok(!Object.keys(a.unknown).length, 'nothing appears over there that your screen does not know', a.unknown); ok(!a.errs.length, 'no errors over there', a.errs.slice(0, 3)); ok(!errors.length, 'no errors on the page', errors.slice(0, 4));
const rec = await page.evaluate(async () => { // you fall, and go back in for your things: the squads round your body are the page's own
  const me = PL.ent; EFC_DEV.health = false; me.protT = 0; EFC.cfg.downedOff = true; for (let i = 0; i < 40 && me.alive; i++) applyDamage(me, 9999, FOES()[0] || null, 'test', false, new V3(0, 0, 1)); for (let i = 0; i < 40 && !efcCall('raid:recoverable'); i++) await RUNON(0.25).catch(() => {});
  if (!efcCall('raid:recoverable')) return null; EFC_LOYA_RAID.result = null; const ok = efcCall('raid:recover'); EFC_DEV.health = true; for (let i = 0; i < 60; i++) matchTick(1 / 30, false); const L = EFC_RECOVERY.squads.flat(); return { ok, live: EFC_CORE2.live, men: L.length, up: L.filter((b) => b.alive && b.model.root.visible).length };
});
if (rec) ok(rec.ok && !rec.live && rec.men === 6 && rec.up === 6, 'a recovery raid: the squads round your body are there', rec); else console.log('no recovery raid offered here');
await browser.close(); console.log(bad ? `${bad} FAILED` : 'all ok'); process.exit(bad ? 1 : 0);
