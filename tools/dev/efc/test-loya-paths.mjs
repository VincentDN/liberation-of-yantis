// LoYa: soldiers get where they are going (docs/loya/PATHFINDING.md). On Yantov Centre and in the Suburbs:
//  1. every third walking link of the path network, and 250 whole routes, are walked by a soldier's body without being held
//  2. a goal closed off by the raid's own objects: he goes as near as he can, and does not search again at once when there is no way at all
//  3. told to hold where he stands, he holds, instead of asking for a new way every frame; sent to a post, he walks there and holds it
//  4. on top of a crate he finds the way down, and out of a corner with no node in sight
//  5. where men were held, the next route goes round; something put down across a route gives a new route
//  6. nobody starts shut in, and a box in the only doorway of a room is known to shut it
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 320, h: 180, noMap: true });
try {
  for (const map of ['floreal', 'lotissement']) {
    const r = await page.evaluate(async (map) => {
      window.requestAnimationFrame = () => 0; LOCK.fallback = true; EFC.loya.test = true; Settings.map = map; await mapEnsure(map); Math.random = efcRng(7);
      const p = new V3(), N = NAV.count, main = [], out = { links: 0, held: [], tried: 0, stop: [] };
      const step = (x, z) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1, s = Math.min(d, 0.13); p.x += dx / d * s; p.z += dz / d * s; collideCircle(p, 0.34, 1.75); const g = groundHeight(p.x, p.z, p.y, 0.3); p.y = g < p.y - 0.5 ? Math.max(g, p.y - 0.3) : g; };
      const at = (i) => new V3(NAV.nx[i], NAV.ny[i], NAV.nz[i]);
      for (let i = 0; i < N; i++) { if (NAV.comp[i] !== NAV.mainComp) continue; main.push(i);
        for (let j = NAV.adjStart[i]; j < NAV.adjStart[i + 1]; j++) { if (NAV.adjKind[j] || j % 3) continue; out.links++; const b = at(NAV.adj[j]); p.copy(at(i)); let ok = false; for (let k = 0; k < 40 && !ok; k++) { ok = Math.hypot(b.x - p.x, b.z - p.z) < 0.3 && Math.abs(b.y - p.y) < 1; if (!ok) step(b.x, b.z); } if (!ok) out.held.push([at(i), b].map((v) => v.toArray().map((n) => +n.toFixed(1)).join())); } }
      while (out.tried < 250) {
        const a = at(pick(main)), way = findPath(a, at(pick(main))); if (!way) continue; out.tried++; p.copy(a);
        const f = { pos: p, path: way, pathI: 1 }; let best = 1e9, held = 0, n = 1;
        for (let i = 0; i < 1500; i++) { if (!pathDir(f)) break; const q = way[f.pathI]; if (q.jump || q.drop) { p.copy(q); f.pathI++; continue; } if (f.pathI !== n) { n = f.pathI; best = 1e9; held = 0; } const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < best - 0.02) { best = d; held = 0; } else if (++held > 15) { out.stop.push(p.toArray().map((v) => +v.toFixed(1)).join()); break; } step(q.x, q.z); }
      }
      return out;
    }, map);
    console.log(`${map}: ${r.links} links, held on ${r.held.length}; ${r.tried} routes, held on ${r.stop.length}`);
    assert.ok(r.held.length <= 1, `${map}: links a body cannot walk: ${r.held.slice(0, 4).join(' | ')}`);
    assert.ok(r.stop.length <= 2, `${map}: routes that hold a body at ${r.stop.slice(0, 4).join(' | ')}`);
  }

  await page.evaluate(async () => { Settings.map = 'simoun'; await mapEnsure('simoun'); });
  await startSolo(page);
  await simRun(page, 0.5);
  const s = await page.evaluate(() => {
    const out = {}, b = entities.find((e) => !e.isPlayer && e.alive && !e.off && e.squad === 'w' && !e.efcMarksman), open = [];
    for (const e of entities) if (e !== b && !e.isPlayer && e.alive) { e.pos.set(9999, 0, 9999); e.target = null; }
    const at = (i) => new V3(NAV.nx[i], NAV.ny[i], NAV.nz[i]), put = (v) => { b.pos.copy(v); b.vel.set(0, 0, 0); b.vy = 0; b.onGround = true; b.path = b.goal = b.noWay = null; b.target = null; b.holdT = 0; };
    // open ground: every cell round it on the network at one height, and one straight way of 10 m through it
    for (let i = 0; i < NAV.count && !open.length; i++) {
      if (NAV.comp[i] !== NAV.mainComp) continue; const v = at(i), e = new V3(v.x + 10, v.y, v.z); let ok = true;
      for (let dx = -3; dx <= 13 && ok; dx++) for (let dz = -3; dz <= 3 && ok; dz++) { const L = NAV.cells[Math.floor(v.z + dz - NAV.z0) * NAV.W + Math.floor(v.x + dx - NAV.x0)] || []; ok = L.length === 1 && Math.abs(NAV.ny[L[0]] - v.y) < 0.3 && efcNavRuntimeClear(NAV.nx[L[0]], NAV.ny[L[0]], NAV.nz[L[0]]); }
      if (ok && navWalkable(v, e)) open.push(v, e);
    }
    if (!open.length) return { map: CURMAP.id, nodes: NAV.count, boxes: EFC_RUNTIME_BOXES.size, state: MATCH.state };
    const [A, B] = open, box = (id, x0, x1, z0, z1, h = 2) => efcRuntimeBoxAdd(id, { x0, x1, y0: A.y - 0.5, y1: A.y + h, z0, z1, m: 'concrete' }), clear = () => { for (const k of [...EFC_RUNTIME_BOXES.keys()]) if (String(k).startsWith('t:')) efcRuntimeBoxRemove(k); };
    const pen = (c) => { box('t:n', c.x - 2, c.x + 2, c.z - 2, c.z - 1.7); box('t:s', c.x - 2, c.x + 2, c.z + 1.7, c.z + 2); box('t:w', c.x - 2, c.x - 1.7, c.z - 2, c.z + 2); box('t:e', c.x + 1.7, c.x + 2, c.z - 2, c.z + 2); };
    // 2. the goal in a pen, then the man in one
    pen(B); put(A); const g = B.clone(); g.hold = true; setPath(b, g); const e = b.path && b.path[b.path.length - 1];
    out.near = e ? Math.hypot(e.x - B.x, e.z - B.z) : null; out.holdsAtEnd = !!(e && b.goal && b.goal.distanceTo(e) < 0.1);
    const real = findPath; let asked = 0; findPath = function (...a) { asked++; return real.apply(this, a); };
    clear(); pen(A); put(A); setPath(b, B); asked = 0; for (let i = 0; i < 5; i++) setPath(b, B); out.askedShut = asked;
    clear(); setPath(b, B); out.freed = !!b.path;
    // 3. hold where he stands
    put(A); b.tactic = 'roam'; b.decideT = 99; b.forceDecide = false; asked = 0; const goal = efcWardenGoal; efcWardenGoal = () => { const h = b.pos.clone(); h.hold = true; h.holdFor = 4; return h; };
    for (let i = 0; i < 20; i++) { b.decideT = 99; updateBot(b, 1 / 30, MATCH.time); } out.askedHold = asked; out.hold = b.holdT; findPath = real;
    // and sent to a post 10 m away he walks there, stops and holds it
    put(A); efcWardenGoal = () => { const h = B.clone(); h.hold = true; h.holdFor = 4; return h; }; out.arrive = 0;
    for (let i = 0; i < 360 && !out.arrive; i++) { b.target = null; b.visible = false; b.tactic = 'roam'; b.decideT = 99; updateBot(b, 1 / 30, MATCH.time); if (b.holdT > 0) out.arrive = b.holdT; } out.arriveAt = hyp(b.pos.x - B.x, b.pos.z - B.z); efcWardenGoal = goal;
    // 4. down from a crate
    box('t:c', A.x - 1, A.x + 1, A.z - 1, A.z + 1, 1.2); put(new V3(A.x, A.y + 1.2, A.z)); const id = botNearNode(b); out.down = id >= 0 && NAV.ny[id] < A.y + 0.5; clear();
    // and wedged in a narrow slot with no node in a straight line, he feels his way out
    box('t:a', A.x - 1, A.x + 3.4, A.z - 0.2, A.z + 0.1); box('t:b', A.x - 1, A.x + 3.4, A.z + 0.9, A.z + 1.2); box('t:d', A.x - 1, A.x - 0.6, A.z - 0.2, A.z + 1.2);
    put(new V3(A.x, A.y, A.z + 0.5)); out.wedged = botNearNode(b); setPath(b, B); b.tactic = 'roam';
    for (let i = 0; i < 150 && b.pos.x < A.x + 4; i++) { b.decideT = 99; b.target = null; b.visible = false; b.tactic = 'roam'; if (!b.path || !b.goal) setPath(b, B); updateBot(b, 1 / 30, MATCH.time); } out.out = b.pos.x - A.x; clear();
    // 5. round a place where men were held, and round something put down on the way
    const mid = new V3((A.x + B.x) / 2, A.y, A.z), off = (w) => { let m = 1e9; for (let i = 1; i < w.length; i++) for (let t = 0; t <= 1; t += 0.05) m = Math.min(m, Math.hypot(lerp(w[i - 1].x, w[i].x, t) - mid.x, lerp(w[i - 1].z, w[i].z, t) - mid.z)); return m; };
    out.straight = off(findPath(A, B)); efcNavJamAt(mid.x, mid.y, mid.z); out.round = off(findPath(A, B)); efcNavJamClear(); out.again = off(findPath(A, B));
    put(A); setPath(b, B); out.open = efcNavPathShut(b.pos, b.path, b.pathI); box('t:v', mid.x - 1, mid.x + 1, mid.z - 1, mid.z + 1); out.shut = efcNavPathShut(b.pos, b.path, b.pathI);
    b.tactic = 'roam'; b.decideT = 99; updateBot(b, 1 / 30, MATCH.time); out.newWay = b.path ? off([b.pos, ...b.path.slice(b.pathI)]) : null; clear();
    // 6. a man shut in at the start is put outside; a box that would shut a doorway is known as one
    pen(B); put(B); efcFreeStart(); out.putOut = Math.max(Math.abs(b.pos.x - B.x), Math.abs(b.pos.z - B.z)); clear();
    pen(B); efcRuntimeBoxRemove('t:w'); box('t:w', B.x - 2, B.x - 1.7, B.z - 2, B.z - 0.6); box('t:w2', B.x - 2, B.x - 1.7, B.z + 0.6, B.z + 2);
    const door = (x) => ({ x0: x, x1: x + 0.4, y0: B.y, y1: B.y + 0.8, z0: B.z - 0.5, z1: B.z + 0.5, m: 'wood' }); out.shuts = efcBoxShuts(door(B.x - 2.05)); out.inside = efcBoxShuts(door(B.x + 1.2)); clear();
    return out;
  });
  console.log(JSON.stringify(s));
  assert.ok(s, 'no open ground found for the test');
  assert.ok(s.near !== null && s.near < 4.5, 'a closed-off goal: he goes as near as he can');
  assert.ok(s.holdsAtEnd, 'and holds there');
  assert.equal(s.askedShut, 0, 'no way at all: no new search at once');
  assert.ok(s.freed, 'the way is open again: he goes at once');
  assert.ok(s.hold > 0 && s.askedHold <= 2, 'told to hold where he stands, he holds');
  assert.ok(s.arrive > 2 && s.arriveAt < 2.2, 'sent to a post he walks there and holds it');
  assert.ok(s.down, 'on a crate he finds the way down');
  assert.ok(s.wedged < 0 && s.out > 3.9, 'wedged between two walls he feels his way out');
  assert.ok(s.straight < 0.3 && s.round > 0.5 && s.again < 0.3, 'the next man goes round the place where one was held');
  assert.ok(!s.open && s.shut && s.newWay > 1.2, 'something put down across his way: a new way');
  assert.ok(s.putOut > 1.9, 'shut in at the start: put outside');
  assert.ok(s.shuts && !s.inside, 'a box in the only doorway shuts the room, one inside does not');
  assert.deepEqual(errors, []);
  console.log('paths ok');
} finally { await browser.close(); }
