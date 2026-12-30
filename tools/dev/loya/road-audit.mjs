// Do the Occupier's vehicles do what their road asks of them? Whole raids, headless and muted, no fight by the player except what the scenario says.
// Usage: node tools/dev/loya/road-audit.mjs <map> [runs=20] [scenario,scenario] ; ONLY=n one run, PART=0/4 every fourth run (four at a time on four cores), V=1 every run in full, LIGHT=1 the light column only
//   convoy, forest: plain (nobody touches it), mine (one on the road, anywhere on the map), seen (you stand by the road), rocket (one at the lead truck, anywhere), two (the same, and the next vehicle burnt out up to 2 s later), ally (four fighters dug in or loose)
//   forest patrol: the patrol on foot (99g), undisturbed for five minutes: does everybody get to the end and back?
//   a town of 97l (lotissement, sable, roadblock, claudov, embruns, floreal, givre): beat (three minutes nobody disturbs), men (Wardens cross its way), fight (it meets you and loses you)
// Faults: off (a turret that stands where the map has ended), short (stands before its place without a reason), overlap (through another hull or a wall), flip (turns its gear twice in 3 s), idle (never moved)
import { openGame } from '../efc/harness.mjs';
const map = process.argv[2] || 'convoy', N = +(process.argv[3] || 20), env = process.env, road = map === 'convoy' || map === 'forest';
const all = road ? ['plain', 'mine', 'seen', 'rocket', 'two', 'ally'] : ['beat', 'men', 'fight'], S = process.argv[4] ? process.argv[4].split(',') : all;
const { browser, page, errors } = await openGame({ settings: { map, mode: 'raid', difficulty: 2 } });
await page.waitForFunction(() => EFC_ARMOUR.state !== 'loading' && EFC_HT.state !== 'loading', null, { timeout: 120000 });
const sum = {}; let bad = 0;
for (let i = 0; i < N; i++) {
  if ((env.ONLY && i !== +env.ONLY) || (env.PART && i % +env.PART.split('/')[1] !== +env.PART.split('/')[0])) continue;
  const sc = S[i % S.length], light = !!env.LIGHT || (i / S.length | 0) % 3 === 2;
  const r = await page.evaluate(async ([i, sc, light, map, road]) => {
    const op = road ? { id: 'road-' + i, region: 'vrisi', op: 'column', level: map === 'forest' ? 'forest-road' : 'convoy', map, seed: 7 + i * 97, column: { vehicles: light ? 2 : 4, armour: !light }, response: light ? 1 : 2, men: 14, rebel: { id: 'r1', name: 'Mira', perks: {} } }
      : { id: 'road-' + i, op: 'raid', level: 'town', map, seed: 7 + i * 97, response: 3, men: 10, rebel: { id: 'r1', name: 'Mira', perks: {} } };
    if (sc === 'patrol') { Object.assign(op, { patrol: true, op: 'ambush', level: 'checkpoint', region: 'fort-orion', men: 24 }); delete op.column; }
    if (sc === 'ally') op.allies = [['mila', 'marksman'], ['dragan', 'engineer'], ['ivana', 'grenadier'], ['petar', 'saboteur']].map(([id, cls]) => ({ id, name: id, cls, perks: {} }));
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; if (!road) { EFC_DEV.on = true; Settings.efcArmour = 'drive'; }
    window.requestAnimationFrame = () => 0; efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({}); matchTick(1 / 30, false);
    const R = (a, b) => a + (b - a) * (((Math.sin(i * 12.9898 + a) * 43758.5453) % 1 + 1) % 1), me = PL.ent, home = me.pos.clone(), dt = 1 / 30, f = [], note = {}, T = {}; let at = home;
    const add = (k, V, o) => { const id = k + ':' + (V.role || V.kind); if (!note[id]) { note[id] = 1; f.push([k, V.role || V.kind, +V.x.toFixed(1), +V.z.toFixed(1), Math.round(MATCH.time), o || '']); } };
    const solid = (V) => { const b = V.box, hit = (q) => q !== b && q.x0 < b.x1 - 0.12 && q.x1 > b.x0 + 0.12 && q.z0 < b.z1 - 0.12 && q.z1 > b.z0 + 0.12 && q.y0 < b.y1 - 0.1 && q.y1 > V.y + 0.35; const L = COL.concat([...EFC_RUNTIME_BOXES.values()].map((e) => e.box)); return L.find(hit); };
    const tick = (V) => {
      const m = T[V.id] || (T[V.id] = { role: V.role || V.kind, flips: [], gear: V.gear, still: 0, x0: V[V.axis], far: 0, first: null }); if (V.shots && m.first === null) m.first = +(MATCH.time).toFixed(1);
      m.far = Math.max(m.far, Math.abs(V[V.axis] - m.x0)); if (V.gear !== m.gear) { m.gear = V.gear; m.flips.push(MATCH.time); const k = m.flips.length; if (k > 2 && m.flips[k - 1] - m.flips[k - 3] < 3) add('flip', V); }
      if (!V.alive && m.dead === undefined) m.dead = { t: Math.round(MATCH.time), x: +V.x.toFixed(1), shots: V.shots };
      if (V.root.visible && V.v > 0.05) { const q = solid(V); if (q) add('overlap', V, q.efcVeh ? (q.efcVeh.role || q.efcVeh.kind) + (q.efcVeh.alive ? '' : ' wreck') : [q.x0, q.x1, q.y0, q.y1, q.z0, q.z1].map((n) => +n.toFixed(1)).join(' ') + ' ' + q.m); }
    };
    const step = (s, each) => { for (let k = 0; k < s * 30 && MATCH.state === 'playing' && EFC_RAID.state === 'live'; k++) { me.pos.copy(at); me.vel.set(0, 0, 0); me.health = 100; if (each && each(k) === true) return true; matchTick(dt, false); for (const V of EFC_VEH.list) tick(V); } return false; };
    let arg = '';
    if (sc === 'patrol') {
      EFC.services['dev:ignorePlayer'] = () => true; const P = EFC_PAT, hold = new Map(); let d0 = P.dir, turns = 0; if (!P.on) f.push(['no patrol']);
      step(300, (k) => {
        if (P.dir !== d0) { d0 = P.dir; turns++; } if (k % 30) return;
        for (const b of P.men) { if (!b.alive || b.off) continue; const h = hold.get(b) || { x: b.pos.x, z: b.pos.z, n: 0 }; if (b.efcBeat !== 1 || hyp(b.pos.x - h.x, b.pos.z - h.z) > 0.5) Object.assign(h, { x: b.pos.x, z: b.pos.z, n: 0 }); else if (++h.n === 8) f.push(['held', b.id, +h.x.toFixed(1), +h.z.toFixed(1), Math.round(MATCH.time)]); hold.set(b, h); }
      });
      arg = turns + ' turns, ' + P.phase + ', ' + P.men.length + ' men'; if (turns < 2) f.push(['slow']);
    } else if (road) {
      EFC.services['dev:ignorePlayer'] = () => true;
      const A = EFC_AMB; if (sc !== 'ally') A.goAt = MATCH.time + 1; else A.goAt = MATCH.time + 30;
      if (sc === 'mine') { arg = R(-60, 20); step(0.1); efcCall('mines:lay', { x: arg, z: 0.9, owner: me }); }
      if (sc === 'seen') { arg = R(-55, 20); const id = navNode(arg, 0, 9); at = new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]); }
      let shot = false; if (sc === 'rocket' || sc === 'two') arg = R(-55, 20); const later = R(0.2, 2); let t2 = 0;
      step(sc === 'ally' ? 75 : 45, () => { if (t2 && MATCH.time > t2) { t2 = 0; const W = A.veh.apc || A.veh.guns; efcVehHit(W, 999, me, 'side'); } if ((sc === 'rocket' || sc === 'two') && !shot && A.veh.lead.x > arg) { shot = true; if (sc === 'two') t2 = MATCH.time + later; efcVehRocket(A.veh.lead, new V3(0, 0, 1), me); } });
      for (const V of EFC_VEH.list) { if (V.K.gun && V.alive && V.x < A.heard - 1) add('off', V, 'wrecks at ' + EFC_VEH.list.filter((W) => !W.alive).map((W) => `${W.x.toFixed(0)},${W.z.toFixed(1)}`).join(' ')); else if (V.alive && A.blown && A.slots[V.role] - V.x > 1.5) add('short', V); if (V.v > 0) add('still moving', V); }
      if (A.phase !== 'fight') add('phase ' + A.phase, A.veh.lead); if (A.left.length || A.held.length) add('crew kept', A.veh.lead, A.held.length + ' ' + A.left.length);
    } else {
      const A = EFC_ARM, V = A.V; if (!V) return { sc, f: [['none', map]], T };
      if (sc !== 'fight') EFC.services['dev:ignorePlayer'] = () => true;
      let still = 0, ends = 0, was = A.i, jam = 0; const spot = () => { for (let k = 0; k < 60; k++) { const o = [R(k, k + 1) * 2 - 1, 8 + (k % 12)], x = V.axis === 'x' ? V.x + o[0] * 18 : V.x + (k % 2 ? 1 : -1) * o[1], z = V.axis === 'x' ? V.z + (k % 2 ? 1 : -1) * o[1] : V.z + o[0] * 18, id = navNode(x, 0, z); if (id >= 0) { const p = new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]); if (efcVehSees(V, new V3(p.x, p.y + 1.2, p.z))) return p; } } return home; };
      const W = entities.filter((e) => e.squad === 'w' && e.alive && !e.off);
      step(180, (k) => {
        if (sc === 'men' && k % 600 < 240 && k > 300 && W[0] && W[0].alive) { const b = W[0], c = V.axis === 'x' ? 'z' : 'x'; b.pos[V.axis] = V[V.axis] + V.dir * V.gear * 6; b.pos[c] = V[c] + (k % 600) / 120 - 1; b.pos.y = V.y; }
        if (sc === 'fight') at = k % 1800 > 900 && k % 1800 < 1200 ? (k % 1800 === 901 ? spot() : at) : home;
        if (A.i !== was) { was = A.i; ends++; }
        const why = MATCH.time < A.calmAt || A.waitTo > MATCH.time || A.jam > 0; if (V.alive && V.v < 0.02 && !why) { still += dt; if (still > 2) add('short', V, 'to ' + V.stopAt); } else still = 0;
      });
      arg = ends + ' ends'; if (V.alive && !ends) add('idle', V);
    }
    const shotsAt = Object.values(T).map((m) => `${m.role} ${m.far.toFixed(0)}m${m.first !== null ? ' fires ' + m.first : ''}${m.dead ? ` dies ${m.dead.t} at ${m.dead.x} after ${m.dead.shots}` : ''}`), place = EFC_VEH.list.map((V) => (V.role || V.kind) + ' ' + V.x.toFixed(0) + (V.alive ? '' : '+')).join(', ');
    delete EFC.services['dev:ignorePlayer']; const st = MATCH.state, rs = EFC_RAID.state;
    if (EFC_RAID.state === 'live') efcRaidExtract(efcCall('map:data').extracts[0]); for (let k = 0; k < 400 && !EFC_RAID.overSent; k++) matchTick(dt, false); efcSumLeave('hideout'); await new Promise((q) => setTimeout(q, 60));
    return { sc, light, arg: typeof arg === 'number' ? +arg.toFixed(1) : arg, f, place, shotsAt, st, rs };
  }, [i, sc, light, map, road]);
  const s = sum[sc] || (sum[sc] = { runs: 0, bad: 0 }); s.runs++; if (r.f.length) { s.bad++; bad++; }
  if (r.f.length || env.V) console.log(`${map} ${i} ${r.sc}${r.light ? ' light' : ''} ${r.arg}: ${r.f.map((q) => q.join(' ')).join(' | ') || 'good'}${env.V ? '\n   ' + r.place + '\n   ' + r.shotsAt.join('; ') + ' ' + r.st + ' ' + r.rs : ''}`);
}
await browser.close();
console.log(`${map}: ${bad} faulty of ${N}. ` + Object.entries(sum).map(([k, s]) => `${k} ${s.bad}/${s.runs}`).join(', ') + (errors.length ? '\npage errors ' + errors.join(' | ') : ''));
process.exit(bad || errors.length ? 1 : 0);
