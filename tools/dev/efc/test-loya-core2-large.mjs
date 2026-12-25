// A large battle of the campaign (SC7, 99ze) on the second processor core (99zx to 99zz): the island's own operation, the same size and men on both sides,
// the dead and those who come after them are the same people on both, and so is what the island hears. node test-loya-core2-large.mjs [city|fort|hold|column]
import { openGame } from './harness.mjs';
import { sendOff } from './large-ops.mjs';
const name = process.argv[2] || 'city', { op } = sendOff(name);
const { browser, page, errors } = await openGame({ noMap: true, w: 640, h: 360 });
let bad = 0; const ok = (c, t, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + t, c ? '' : JSON.stringify(x).slice(0, 900)); if (!c) bad++; };
await page.evaluate((op) => {
  EFC_CORE2.on = true; EFC_CORE2.wait = 120000; EFC.loya.test = true; LOCK.fallback = true; window.efcLargeWeak = () => false; efcLargeWeak = window.efcLargeWeak;
  window.RUNON = async (secs) => { // your side at 60 steps a second, never ahead of the other by more than a step
    for (const end = MATCH.time + secs; MATCH.time < end && MATCH.state === 'playing' && !EFC_LOYA_RAID.result;) {
      matchTick(1 / 60, false); const P = EFC_C2P, w0 = performance.now();
      while (P.snaps.length && P.snaps[P.snaps.length - 1].t < MATCH.time + 0.02 && performance.now() - w0 < 1500) await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
    }
  };
  window.UNTIL = async (f, secs) => { const end = MATCH.time + secs; while (!f() && MATCH.time < end && MATCH.state === 'playing' && !EFC_LOYA_RAID.result) await RUNON(0.1); return !!f(); };
  window.THERE = (code) => new Promise((r) => { const w = EFC_C2P.w, id = 'q' + Math.random(), on = (e) => { if (e.data.id === id) { w.removeEventListener('message', on); r(e.data.v); } }; w.addEventListener('message', on); w.postMessage({ id, code }); });
  window.FOES = () => entities.filter((e) => e.alive && !e.off && !e.isPlayer && !e.efcAlly);
  window.SAME = async (code) => { let a, b; for (let i = 0; i < 8; i++) { a = JSON.stringify(window.eval(code)); b = JSON.stringify(await THERE(code)); if (a === b) return true; await RUNON(0.15); } { const A = JSON.parse(a), B = JSON.parse(b); return Array.isArray(A) && Array.isArray(B) ? { n: [A.length, B.length], differ: A.map((x, i) => [i, x, B[i]]).filter(([, x, y]) => JSON.stringify(x) !== JSON.stringify(y)).slice(0, 5) } : [a, b]; } }; // (what happens this instant is on its way)
  op.map = efcLoyaMissionMap(op) || op.map; window.RAF = window.requestAnimationFrame; EFC.loya.op = op; efcCall('loya:start', { op, rebel: op.rebel });
}, op);
await page.waitForFunction(() => MATCH.state === 'playing' && (EFC_CORE2.live && MATCH.time < 5 || EFC_C2P.fail), null, { timeout: 120000, polling: 200 });
const s = await page.evaluate(async () => { window.requestAnimationFrame = () => 1; return { live: EFC_CORE2.live, fail: EFC_C2P.fail, diff: (EFC_C2P.diff || ['not compared']).slice(0, 5), size: await SAME('efcBattleSize()'), men: entities.filter((e) => e.alive && !e.off).length }; });
ok(s.live && !s.fail, 'the battle runs on the second core', s); ok(!s.diff.length, 'both sides start the same', s.diff); ok(s.size === true, 'the same size on both', s.size); console.log(s.men, 'on the field');
const a = await page.evaluate(async () => {
  EFC_DEV.health = true; const r = {}, PEOPLE = 'EFC_ALLY.on.map((b) => [b.efcAlly.id, b.efcAlly.name, b.efcAlly.from, b.alive, b.off])' /* (not b.name: that is the label over the one you look at, each side's own) */, LOST = 'EFC_LOSS.men.map((m) => m.id)', ids = () => EFC_ALLY.on.map((b) => b.efcAlly.id).join();
  await RUNON(15); if (!EFC_CORE2.live) return { gone: [EFC_C2P.fail, MATCH.state, MATCH.time, EFC_LOYA_RAID.result, EFC_DEF.phase] }; const was = ids(); r.people = await SAME(PEOPLE);
  await THERE('for (const b of EFC_ALLY.on.filter((q) => q.alive && q.efcAlly.from).slice(0, EFC_DEF.on ? 5 : 12)) { b.protT = 0; applyDamage(b, 99999, entities.find((e) => e.squad === "w" && e.alive) || b, "test"); } 1');
  await RUNON(1); if (!EFC_CORE2.live) return { gone: ['after the dead', EFC_C2P.fail, MATCH.state, MATCH.time, EFC_LOYA_RAID.result, EFC_DEF.phase] }; r.lost = EFC_LOSS.men.length; r.dead = await SAME(LOST);
  r.fresh = EFC_BATTLE_FIGHT.go ? EFC_BATTLE_FIGHT.fresh : 0; r.came = !r.fresh || await UNTIL(() => ids() !== was, 45); await RUNON(1); r.after = await SAME(PEOPLE);
  const R = '(() => { const q = efcLoyaResultOf({ result: "killed", kills: 0, items: [] }); delete q.at; return q; })()'; r.result = await SAME(R); r.goal = await SAME('({ d: EFC_OBJ.done, r: EFC_OBJ.rule, line: EFC_BATTLE_FIGHT.line })');
  r.unknown = await THERE('EFC_C2W.unknown'); r.errs = EFC_C2P.errs || []; return r;
});
if (a.gone) { console.log('FAIL the second core is gone', JSON.stringify(a.gone).slice(0, 900), errors.slice(0, 3)); process.exit(1); }
console.log(JSON.stringify({ ...a, people: a.people === true, after: a.after === true, result: a.result === true }).slice(0, 700));
ok(a.people === true, 'the same people stand beside you', a.people); ok(a.lost >= 5 && a.dead === true, 'the dead are the same on both sides', [a.lost, a.dead]);
if (a.fresh > 4) ok(a.came, 'the next on the list come', a.fresh); ok(a.after === true, 'and are the same people on both sides', a.after); ok(a.result === true, 'the island hears the same', a.result); ok(a.goal === true, 'the goal stands the same', a.goal);
ok(!Object.keys(a.unknown).length, 'nothing appears over there that your screen does not know', a.unknown); ok(!a.errs.length, 'no errors over there', a.errs.slice(0, 3)); ok(!errors.length, 'no errors on the page', errors.slice(0, 4));
await browser.close(); console.log(bad ? `${bad} FAILED` : 'all ok'); process.exit(bad ? 1 : 0);
