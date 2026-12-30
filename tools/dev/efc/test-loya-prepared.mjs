// A prepared ambush in the raid (99-efc-loya-prepared.js, W10): you and your allies start in a firing line behind sandbags that see the
// road, mines are laid, nobody is seen before it is sprung, a hunting party walks onto the mines, a convoy's crews get out beside them,
// everything is gone after the raid, and an operation that was not prepared starts as before. Headless and muted.
// node tools/dev/efc/test-loya-prepared.mjs [map...]
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const maps = process.argv.slice(2).length ? process.argv.slice(2) : ['elatos', 'claudov', 'simoun', 'convoy', 'forest', 'patrol']; // patrol: the Orion patrol (99g) on the forest road
const browser = await launchEfcBrowser(['--mute-audio']); let bad = 0;
for (const map of maps) {
  const { page, errors } = await openGame({ browser, settings: { map: map === 'patrol' ? 'forest' : map } });
  try {
    const r = await page.evaluate(async ([map, SEED]) => {
      EFC.loya.test = true; EFC_LOYA_RAID.test = true; Math.random = efcRng(+SEED);
      const allies = [['mila', 'Mila', 'marksman'], ['dragan', 'Dragan', 'machinegunner'], ['ivana', 'Ivana', 'insurgent']].map(([id, name, c]) => ({ id, name, class: c, level: 2 }));
      const start = (extra) => { efcSumHide(); EFC_LOYA_RAID.result = null;
        const op = { id: 'p' + Math.random(), region: 'vrisi', op: /convoy|forest/.test(map) ? 'column' : 'ambush', map: map === 'patrol' ? 'forest' : map, patrol: map === 'patrol', night: false, seed: 5, rebel: { id: 'player', name: 'Ana', perks: {} }, allies, ...extra };
        efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({}); };
      const step = (s, f) => { for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) { if (f && f()) return i / 30; matchTick(1 / 30, false); } return -1; };
      const out = {}, me = PL.ent, foes = () => entities.filter((e) => e.squad === 'w' && e.alive && !e.off);
      start({}); step(0.5); out.plain = [efcCall('prepared:state'), EFC_PREP.walls.length, EFC_MINE.list.length, EFC_ALLY.on.map((b) => b.efcAlly.order.type)];
      start({ prepared: true }); step(0.3);
      const S = out.state = efcCall('prepared:state'); if (!S) return out;
      const K = S.K, eye = new V3(), at = new V3(K.x, K.y + 1.1, K.z);
      PL.crouchToggle = true; step(1.2);
      out.brief = efcLoyaBrief(EFC_LOYA_RAID.op);
      out.men = [me, ...EFC_ALLY.on].map((e) => ({ d: +hyp(e.pos.x - K.x, e.pos.z - K.z).toFixed(1), y: +(e.pos.y - K.y).toFixed(1), eye: +(entEye(e, eye).y - e.pos.y).toFixed(2), sees: lineClear(entEye(e, eye), at), off: +Math.abs(angDiff(e.yaw, Math.atan2(-(K.x - e.pos.x), -(K.z - e.pos.z)))).toFixed(2), order: e.efcAlly ? e.efcAlly.order.type : null,
        // a bullet at his belly from the road stops in the bags
        shield: !lineClear(at, new V3(e.pos.x, e.pos.y + 0.45, e.pos.z)), wall: +Math.min(...EFC_PREP.walls.map((w) => hyp(w.x - e.pos.x, w.z - e.pos.z))).toFixed(1) }));
      out.near = +Math.min(...foes().map((b) => b.pos.distanceTo(me.pos))).toFixed(0);
      const p0 = EFC_ALLY.on.map((b) => b.pos.clone()), n0 = foes().length; let blown = 0, by = []; efcOn('mine:blown', (m, v) => { blown++; by.push(v.K ? v.kind : v.name); });
      out.pat = efcCall('patrol:state'); out.hud = ($('efcObj') || {}).textContent; out.spots = EFC_PREP.plan.spots.map((q) => [q.x, q.z].map(Math.round)); out.look = foes().filter((b) => lineClear(entEye(b, new V3()), entEye(me, new V3()))).map((b) => [b.efcPost, +b.pos.distanceTo(me.pos).toFixed(0), b.visible]);
      const safe = () => { me.health = 100; }; EFC_ALLY.log = [];
      if (/convoy|forest/.test(map)) EFC_AMB.goAt = MATCH.time + 25;
      const face = EFC_ALLY.on.map(() => 9); out.party0 = EFC_PREP.men.map((b) => +hyp(b.pos.x - K.x, b.pos.z - K.z).toFixed(0));
      out.quiet = step(20, () => { safe(); EFC_ALLY.on.forEach((b, i) => { face[i] = Math.min(face[i], +Math.abs(angDiff(b.yaw, EFC_PREP.plan.spots[i + 1].yaw)).toFixed(2)); }); return efcAllyHot(); }); // nothing gives it away while they wait
      out.stay = EFC_ALLY.on.map((b, i) => +b.pos.distanceTo(p0[i]).toFixed(1));
      out.sprungAt = step(170, () => { safe(); return efcAllyHot(); }); out.t = +MATCH.time.toFixed(0); out.first = blown; out.why = EFC_ALLY.log.filter((l) => l.k === 'hot').map((l) => l.why + '@' + l.t); out.saw = foes().filter((b) => b.visible).map((b) => [b.name, b.efcPost, +b.pos.distanceTo(me.pos).toFixed(0), b.target && b.target.name, b.efcMarksman]); out.party = EFC_PREP.men.map((b) => [+hyp(b.pos.x - K.x, b.pos.z - K.z).toFixed(0), b.efcMarch]); out.phase = EFC_PREP.phase; out.face = face;
      if (out.pat) out.met = efcCall('patrol:state'); const hit = new Set(), hp = new Map(); step(45, () => { safe(); for (const b of foes()) { if (b.health < hp.get(b)) hit.add(b); hp.set(b, b.health); } }); out.hit = hit.size; out.blown = blown; out.by = by; out.dead = n0 - foes().length; out.n0 = n0; out.allies = EFC_ALLY.on.filter((b) => b.alive).length; out.obj = efcCall('loya:objective'); out.pos = +hyp(me.pos.x - K.x, me.pos.z - K.z).toFixed(0);
      if (S.phase === 'wait') { // you open fire before they set out: nobody is announced as on his way
        const said = [], hud0 = hudMsg; toMenu(); start({ prepared: true }); hudMsg = (t, ...a) => { said.push(t); return hud0(t, ...a); };
        step(EFC_PREP.goAt - MATCH.time - 3, safe); EFC_ALLY.hotUntil = MATCH.time + 10; step(5, safe); hudMsg = hud0;
        out.early = { phase: EFC_PREP.phase, said: said.filter((t) => /on their way/.test(t)).length, march: EFC_PREP.men.filter((b) => b.efcMarch).length };
      }
      const boxes = EFC_RUNTIME_BOXES.size; toMenu(); out.left = [EFC_PREP.walls.length, [...EFC_RUNTIME_BOXES.keys()].filter((k) => /^bags/.test(k)).length, scene.children.filter((o) => o.name === 'sandbags').length, COVERS.filter((c) => c.low && EFC_PREP.walls.length).length, boxes];
      return out;
    }, [map, process.env.SEED || 11]);
    console.log(map, JSON.stringify(r));
    assert.deepEqual(r.plain, [null, 0, 0, ['follow', 'follow', 'follow']], 'an operation that was not prepared is as before');
    assert.ok(r.state, 'a place was found'); assert.equal(r.state.walls, 4, 'a wall for each'); assert.ok(r.state.mines >= 3, 'mines laid');
    for (const m of r.men) { assert.ok(m.sees, 'sees the road'); assert.ok(m.wall < 2 && m.shield, 'behind his bags'); assert.ok(m.d > (/convoy|forest/.test(map) ? 20 : 12) && m.d < 40); }
    assert.ok(r.men[0].off < 0.2 && r.face.every((a) => a < (/convoy|forest|patrol/.test(map) ? 1 : 0.6)), 'they watch the road, or a post across it'); assert.ok(r.men.slice(1).every((m) => m.order === 'cover')); assert.equal(r.quiet, -1, 'quiet while they wait'); assert.ok(r.stay.every((d) => d < 1), 'the allies hold their places');
    assert.ok(r.sprungAt >= 0, 'the ambush is sprung'); assert.ok(r.obj.losses + r.hit >= 1, 'and it hurts them'); // (nobody fires the RPG here, so the column's guns win: 0 to 6 men fall, by the dice)
    if (map === 'patrol') { assert.ok(r.first >= 1, 'by a mine'); assert.match(r.hud, /dug in above their road/); assert.ok(r.look.every((l) => !l[2]), 'nobody has made you out'); assert.equal(r.met.phase, 'fight', 'the patrol is on guard'); assert.ok(r.met.met && Math.abs(r.met.x - r.state.K.x) < 25, 'and fights at your mines'); }
    else if (!/convoy|forest/.test(map)) { assert.ok(r.first >= 1, 'by a mine'); assert.match(r.brief, /hunting party/); assert.ok(r.state.men >= 5, 'one party'); }
    if (r.state.phase === 'wait') assert.deepEqual(r.early, { phase: 'sprung', said: 0, march: 0 }, 'a fight begun early ends the wait');
    assert.deepEqual(r.left.slice(0, 3), [0, 0, 0], 'nothing left behind'); assert.deepEqual(errors, []);
    console.log('PASS', map);
  } catch (e) { bad++; console.error('FAIL', map, e.message, errors.slice(0, 3)); }
  await page.close();
}
await browser.close(); process.exit(bad ? 1 : 0);
