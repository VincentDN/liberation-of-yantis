// Armour in town raids (97l, GREATEST.md W20): off for players and off without developer mode; on each of its streets it stands or
// drives its beat without touching a wall, shoots who it sees, waits, drives on, and gives way to its own men; nobody is seen from where
// the squads come in; the crate is out of its sight and can be walked to; smoke hides, a Molotov blinds and three burn it out, a rocket in
// the side destroys it; the XP is paid; the next raid has none left over.
// Headless, muted. node tools/dev/efc/test-loya-armour.mjs   (MAPS=sable for one street; the seven take about 5 minutes)
import { openGame, launchEfcBrowser } from './harness.mjs';

const fails = [], want = (ok, what, got) => { if (!ok) fails.push(`${what}: ${JSON.stringify(got)}`); };
const maps = (process.env.MAPS || 'lotissement,sable,roadblock,claudov,embruns,floreal,givre').split(',');
const { browser, page, errors } = await openGame({ noMap: true, browser: await launchEfcBrowser(['--mute-audio']), w: 320, h: 180, settings: { map: maps[0], difficulty: 1, efcAiPreset: '2' } });
await page.waitForFunction(() => EFC_HT.state === 'ready' || EFC_HT.state === 'failed', null, { timeout: 60000 });
await page.evaluate(() => {
  EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; EFC_ESC.off = true;
  window.hurt = 0; efcOn('damage', (d, v) => { if (v !== PL.ent) return undefined; window.hurt += d; return 0; });
  window.step = (s, until) => { let i = 0; for (; i < 30 * s && !(until && until()); i++) matchTick(1 / 30, false); return i / 30; };
  window.begin = async (map, how, kind) => {
    efcSumHide(); if (MATCH.state !== 'menu') toMenu();
    EFC_DEV.on = how !== 'player'; Settings.efcArmour = how === 'player' ? 'drive' : how; EFC_ARM.kind = kind || null; EFC_ARM.log = []; Settings.map = map; window.hurt = 0;
    await mapEnsure(map); startMatch({}); step(0.1); PL.ent.protT = 0; return EFC_ARM.V;
  };
  window.put = (x, z) => { PL.ent.pos.set(x, groundHeight(x, z, gy0(x, z) + 0.5), z); PL.ent.vel.set(0, 0, 0); };
  window.away = () => { const m = efcCall('raid:inserts').used[0]; put(m.x, m.z); };
  window.quiet = () => { for (const b of entities) if (b.squad === 'w') { b.alive = false; b.off = true; b.respawnT = Infinity; b.efcStayDead = true; } };
  // walls and wrecks the hull is in now
  window.walls = () => { const b = EFC_ARM.V.box; return COL.concat([...EFC_RUNTIME_BOXES.values()].map((e) => e.box).filter((c) => c !== b)).filter((c) => c.x1 > b.x0 && c.x0 < b.x1 && c.z1 > b.z0 && c.z0 < b.z1 && c.y1 > b.y0 + 0.35 && c.y0 < b.y1 - 0.1).map((c) => [c.x0, c.x1, c.y0, c.y1, c.z0, c.z1].map((v) => +v.toFixed(1))); };
});

for (const map of maps) {
  const kind = ['sable', 'embruns', 'givre'].includes(map) ? 'halftrack' : 'apc';
  const a = await page.evaluate(async ([map, kind]) => {
    const o = {}; const p = await begin(map, 'player'); o.player = [p, efcObjLines().length, EFC_RPG.crates.length, efcRaidVehicles(map)];
    const V = await begin(map, 'drive', kind), A = EFC_ARM, R = A.R, ax = R.axis; o.wreck = !!EFC_GUNSHIP.wreckObj; o.warm = efcRaidVehicles(map); o.kind = V.kind;
    // from where you come in, nothing sees you
    o.start = [efcVehLook(V, PL.ent), A.told];
    o.crate = (R.stops || []).concat(R.stand).some((s) => { V[ax] = s; efcVehPlace(V, false); return efcVehSees(V, new V3(A.crate.x, A.crate.y + 1.2, A.crate.z)); });
    const id = navNode(A.crate.x + 1.2, A.crate.y, A.crate.z); o.walk = id >= 0 && NAV.comp[id] === NAV.mainComp;
    const box = V.box; o.onCrate = efcVehGap(V, A.crate) < 5;
    // the beat, with its own men about: both ends, walls never touched, nobody left inside the hull
    if (!R.stops) { o.still = !V.drive && V[ax] === R.stand; o.walls = walls(); return o; }
    V[ax] = R.from ?? R.stops[0]; V.v = 0; V.gear = 1; A.i = 0; A.waitTo = MATCH.time; efcVehPlace(V, true); o.walls = []; o.inside = 0; o.max = 0;
    const seen = new Set(); A.wait = [1, 1.5]; const t = step(150, () => {
      away(); o.max = Math.max(o.max, V.v); if (Math.abs(V[ax]) < 60) { const w = walls(); if (w.length && !o.walls.length) o.walls = w; }
      if (entities.some((e) => e.alive && !e.off && !e.isPlayer && Math.abs(e.pos.y - V.y) < 1 && e.pos.x > V.box.x0 + 0.4 && e.pos.x < V.box.x1 - 0.4 && e.pos.z > V.box.z0 + 0.4 && e.pos.z < V.box.z1 - 0.4)) o.inside++;
      for (const l of A.log) if (l.k === 'stop') seen.add(l.i); return seen.size === 2 && A.log.filter((l) => l.k === 'stop').length > 3;
    }); o.beat = [seen.size, Math.round(t)]; o.dead = entities.filter((e) => e.squad === 'w' && !e.alive && !e.off).length;
    return o;
  }, [map, kind]);
  console.log(map, JSON.stringify(a));
  want(!a.player[0] && !a.player[1] && !a.player[2] && !a.player[3], map + ' without developer mode', a.player);
  want(a.warm && a.kind === kind, map + ' prepared, the kind', [a.warm, a.kind]);
  want(a.wreck, map + ' the crashed gunship is still somewhere', a.wreck);
  want(!a.start[0] && !a.start[1], map + ' the start is out of its sight', a.start);
  want(!a.crate && a.walk && !a.onCrate, map + ' the crate is out of its sight and on foot', [a.crate, a.walk]);
  want(!a.walls.length, map + ' in a wall', a.walls); want(a.still !== undefined || a.inside < 15, map + ' its own men in the hull', a.inside);
  if (a.still === undefined) want(a.beat[0] === 2, map + ' both ends of its beat', a.beat); if (a.still === undefined) want(a.dead === 0, map + ' it ran over its own men', a.dead);

  const b = await page.evaluate(async ([map, kind]) => {
    const o = {}, V = await begin(map, 'stand', kind), A = EFC_ARM, R = A.R, ax = R.axis; quiet(); const nose = 14 * R.dir, at = (d, s = 0) => (ax === 'x' ? put(V.x + d, V.z + s) : put(V.x + s, V.z + d));
    o.stand = walls(); const x0 = V[ax]; const said = [], h0 = hudMsg; hudMsg = (t, ...r) => { said.push(t); return h0(t, ...r); };
    step(1.5); at(nose); o.first = step(10, () => { at(nose); return V.shots > 0; }); step(4, () => { at(nose); return false; }); o.hurt = Math.round(window.hurt); o.said = said.slice(); o.line = efcObjLines().map((l) => l[0]); o.moved = V[ax] - x0;
    // smoke between you
    V.tgt = null; V.seen = 0; const real = smokeBlocks; smokeBlocks = () => true; o.smoke = efcVehLook(V, PL.ent); smokeBlocks = real; o.clear = efcVehLook(V, PL.ent);
    // a rifle does nothing, then fire
    const hp = V.hp; A.told = true; const burn = () => efcMolotovBurst(new V3(V.x, V.y + V.K.h + 0.1, V.z), PL.ent, PL.ent.spawnAt); burn(); const s0 = V.shots; step(8, () => { at(nose); return false; }); o.blind = V.shots - s0; o.hp = [hp, Math.round(V.hp)];
    step(2); burn(); step(9.5); o.two = V.alive; burn(); step(9.5); o.three = V.alive; hudMsg = h0; return o;
  }, [map, kind]);
  console.log(map, JSON.stringify(b));
  want(!b.stand.length, map + ' parked in a wall', b.stand); want(b.first > 1 && b.first < 6 && b.hurt > 0, map + ' it notices, waits, shoots', [b.first, b.hurt]);
  want(b.said.some((t) => /Rifles do nothing/.test(t)) && b.line.length === 1 && !/undefined/.test(b.said + b.line), map + ' it is announced once', [b.said, b.line]);
  want(b.moved === 0, map + ' parked means parked', b.moved); want(!b.smoke && b.clear, map + ' smoke hides', [b.smoke, b.clear]);
  want(b.blind === 0 && b.hp[1] < b.hp[0] - 60, map + ' fire blinds it', [b.blind, b.hp]); want(b.two && !b.three, map + ' three bottles', [b.two, b.three]);

  if (a.still !== undefined) { want(a.still, map + ' only ever parked', a.still); continue; }
  const c = await page.evaluate(async ([map, kind]) => {
    const o = {}, V = await begin(map, 'drive', kind), A = EFC_ARM, R = A.R, ax = R.axis; quiet(); A.wait = [0.5, 1];
    const at = (d) => (ax === 'x' ? put(V.x + d, V.z) : put(V.x, V.z + d)); V[ax] = R.stops[0]; efcVehPlace(V, true); step(8, () => V.v > 3); const p = V[ax]; let hide = false;
    step(5, () => { at(12 * R.dir); return V.shots > 2; }); o.halt = [V.v, V.shots > 2]; away(); const t = step(20, () => { away(); return V.v > 1; }); o.on = Math.round(t);
    // a mine on this axis, and a rocket's side
    const u = new V3(V.ux, 0, V.uz), s = new V3(V.uz, 0, V.ux); o.sides = [u.clone().negate(), s, u].map((d) => { V.hp = 9999; return efcVehRocket(V, d, PL.ent).side; }); V.hp = V.K.hp;
    const q = new V3(V.x + V.ux * (V.K.half[0] + 1.5), V.y, V.z + V.uz * (V.K.half[0] + 1.5)); efcCall('mines:lay', { x: q.x, z: q.z, y: q.y, owner: PL.ent });
    step(25, () => { away(); return !V.alive; }); o.mined = !V.alive; o.paid = A.paid; step(1); o.line = efcObjLines();
    efcRaidExtract({ name: 'x' }); step(0.5); o.state = EFC_RAID.state;
    Settings.efcArmour = 'off'; await begin(map, 'off'); o.left = [EFC_VEH.list.length, EFC_ARM.V, EFC_RPG.crates.length, efcObjLines().length]; return o;
  }, [map, kind]);
  console.log(map, JSON.stringify(c));
  want(c.halt[0] < 0.5 && c.halt[1], map + ' it stops to shoot', c.halt); want(c.on > 3 && c.on < 15, map + ' and drives on', c.on);
  want(c.sides.join() === 'front,side,rear', map + ' sides', c.sides); want(c.mined && c.paid === 1, map + ' a mine under it', [c.mined, c.paid]);
  want(c.line.length === 1 && c.line[0][1], map + ' its line is done', c.line); want(!c.left[0] && !c.left[1] && !c.left[2] && !c.left[3], map + ' nothing left over', c.left);
}
// by the island's response: nothing early, parked in every other raid at 2, driving at 3; never in a Quick raid, a defence or a prepared ambush
const r = await page.evaluate(async (map) => {
  const o = {}, op = (more) => Object.assign({ id: 'op-w20', region: 'x', op: 'checkpoint', map, night: false, seed: 4, rebel: { id: 'player', name: 'Ana', perks: {} }, response: 3 }, more);
  o.rule = [null, 0, 1, 2, 3].map((response) => efcArmFor(op({ response }))); o.odd = [2, 3].map((response) => efcArmFor(op({ response, seed: 5 })));
  o.never = [efcArmFor(op({ quick: true })), efcArmFor(op({ defend: 'Marezha' })), efcArmFor(op({ prepared: true })), efcArmFor(op({ map: 'simoun' })), efcArmFor(null)];
  EFC_DEV.on = false; Settings.efcArmour = 'off'; const S = EFC_LOYA_OP, was = [S.op, S.rebel]; S.rebel = { name: 'Ana', level: 1 };
  o.card = [1, 2, 3].map((response) => { EFC_LOYA_OP.op = op({ response }); return (/<dt>Armour<\/dt><dd>([^<]*)/.exec(efcLoyaOpCardHtml()) || [])[1] || ''; }); [S.op, S.rebel] = was;
  o.raid = []; for (const response of [1, 3]) {
    efcSumHide(); if (MATCH.state !== 'menu') toMenu(); const q = op({ response }); efcEmit('loya:op', q); efcCall('loya:start', { op: q, rebel: q.rebel }); Settings.map = map; await mapEnsure(map); startMatch({}); step(0.5);
    const V = EFC_ARM.V; o.raid.push([!!V, !!(V && V.drive), EFC_RPG.crates.length]); if (!V) continue;
    efcVehKill(V, PL.ent); step(0.2); efcRaidExtract({ name: 'x' }); step(0.5); o.xp = [EFC_LOYA_RAID.result.xp, EFC_ARM.paid];
  }
  return o;
}, maps[0]);
const still = maps[0] === 'givre', late = still ? 'stand' : 'drive'; // Station street: parked at 3 too
console.log('response', JSON.stringify(r));
want(JSON.stringify(r.rule) === `[null,null,null,"stand","${late}"]` && JSON.stringify(r.odd) === `[null,"${late}"]` && r.never.every((v) => v === null), 'when it comes', r);
want(!r.card[0] && /is parked on/.test(r.card[1]) && (still ? /is parked on/ : /patrols/).test(r.card[2]), 'the card', r.card);
want(JSON.stringify(r.raid) === `[[false,false,0],[true,${!still},1]]` && r.xp[0] >= 60 && r.xp[1] === 1, 'the raids', [r.raid, r.xp]);
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 10));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-armour ok');
