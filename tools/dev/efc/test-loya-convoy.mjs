// LoYa mission maps: a 'column' operation is fought on the convoy map and an 'outpost' one on the outpost map ('loya:op' points op.map
// at them, 94c); the column operation inserts at the hut nearest the lead group. The ambush (97, 97b, 97c): the column drives in, the
// charges take the lead truck, crews and loot appear where it stops; the crate gives the RPG; rockets kill by side, rifles do nothing;
// objectives and XP; the 30 mm warns, then hits; smoke and Molotovs (W36). Headless, muted.
// node tools/dev/efc/test-loya-convoy.mjs [convoy|forest]: Lykos pass, or the forest road (op.level 'forest-road')
import { openGame } from './harness.mjs';

const MAP = process.argv[2] || 'convoy', fails = [];
const { browser, page, errors } = await openGame({ settings: { map: MAP, mode: 'raid', difficulty: 2 } });
const op = { id: 'op-column', region: 'vrisi', op: 'column', level: MAP === 'forest' ? 'forest-road' : 'convoy', map: 'simoun', night: false, seed: 7, rebel: { id: 'r1', name: 'Mira', perks: { slowmo: 0 } } };

const r = await page.evaluate(async (op) => {
  const out = {};
  const o2 = { ...op, op: 'outpost', map: 'sable' }, o3 = { ...op, op: 'depot', map: 'claudov' };
  efcEmit('loya:op', o2); efcEmit('loya:op', o3);
  out.outpostMap = o2.map; out.depotMap = o3.map;
  efcEmit('loya:op', op); out.columnMap = op.map;
  EFC.loya.test = true; EFC_LOYA_RAID.test = true;
  out.started = efcCall('loya:start', { op, rebel: op.rebel });
  LOCK.fallback = true; startMatch({});
  for (let i = 0; i < 30 && MATCH.state === 'playing'; i++) matchTick(1 / 30, false);
  const md = efcCall('map:data'), p = PL.ent.pos, g = md.guards[1];
  out.map = MAPL.id;
  out.insert = md.inserts.map((q, i) => [i, Math.hypot(q.x - p.x, q.z - p.z)]).sort((a, b) => a[1] - b[1])[0];
  out.want = md.inserts.map((q, i) => [i, Math.hypot(q.x - g.x, q.z - g.z)]).sort((a, b) => a[1] - b[1])[0][0];
  out.armed = efcCall('convoy:state');
  // nobody takes the RPG: the column comes by itself, the lead truck dies at the trees, the crews get out behind it
  EFC_AMB.goAt = MATCH.time + 1; EFC_VEH_APCS.length = 1; const box = p.clone();
  out.held = EFC_AMB.held.length; out.left = EFC_AMB.left.length;
  const kills0 = PL.ent.kills, hp0 = PL.ent.health; let hpBlow = -1;
  for (let i = 0; i < 30 * 45 && !EFC_AMB.blown; i++) { PL.ent.pos.copy(box); matchTick(1 / 30, false); if (EFC_AMB.blown) hpBlow = PL.ent.health; }
  out.blown = efcCall('convoy:state'); out.hurt = hp0 - hpBlow; out.leadAlive = EFC_AMB.veh.lead.alive;
  for (let i = 0; i < 30 * 8 && EFC_AMB.left.length; i++) { PL.ent.pos.copy(box); PL.ent.health = 100; matchTick(1 / 30, false); }
  out.heldAfter = EFC_AMB.held.length; out.leftAfter = EFC_AMB.left.length;
  out.stops = ['apc', 'guns', 'mrap', 'rear'].map((k) => [k, +EFC_AMB.veh[k].x.toFixed(1), EFC_AMB.slots[k], EFC_AMB.veh[k].v]);
  return out;
}, op);
console.log('timer', JSON.stringify(r));
if (r.outpostMap !== 'outpost') fails.push("'outpost' op not sent to the outpost map: " + r.outpostMap);
if (r.depotMap !== 'claudov') fails.push('a depot op lost its own map: ' + r.depotMap);
if (r.columnMap !== MAP || r.map !== MAP) fails.push(`'column' op not on ${MAP}: ` + r.columnMap + ' / ' + r.map);
if (!r.started) fails.push('loya:start did not start');
if (r.insert[0] !== r.want || r.insert[1] > 4) fails.push(`not at the lead group's insert (${r.insert}, want ${r.want})`);
if (!r.armed || !r.armed.armed || r.armed.blown) fails.push('charges not armed at raid start: ' + JSON.stringify(r.armed));
if (!r.held || !r.left) fails.push(`the column's crews and loot are not kept back: ${r.held}, ${r.left}`);
if (!r.blown.blown || !r.blown.sprung || r.leadAlive) fails.push('the charges did not take the lead truck: ' + JSON.stringify(r.blown));
if (r.hurt > 0) fails.push('the charges hurt the player: ' + r.hurt);
if (r.heldAfter || r.leftAfter) fails.push(`crews or loot still held after the halt: ${r.heldAfter}, ${r.leftAfter}`);
for (const [k, x, want, v] of r.stops) if (v !== 0 || Math.abs(x - want) > 0.5) fails.push(`${k} did not stop at its place: ${x}, want ${want}`);

// second raid: the crate, the rocket, the vehicles' health, the 30 mm, the objectives, and everything gone with the raid
const m = await page.evaluate(async (op) => {
  const out = {}; efcRaidExtract(efcCall('map:data').extracts[0]);
  for (let i = 0; i < 90; i++) matchTick(1 / 30, false);
  efcSumLeave('hideout'); await new Promise((r) => setTimeout(r, 50));
  out.after = [EFC_VEH.list.length, EFC_RPG.crates.length];
  LOCK.fallback = true; startMatch({});
  const step = (n, f) => { for (let i = 0; i < n && MATCH.state === 'playing'; i++) { if (f) f(); PL.ent.health = 100; matchTick(1 / 30, false); } };
  step(5); out.again = efcCall('convoy:state');
  const C = EFC_AMB.crates[0], near = () => PL.ent.pos.set(C.x + 1.1, gy0(C.x + 1.1, C.z + 1), C.z + 1), F = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', bubbles: true }));
  step(3, near); out.near = !!EFC_RPG.near; F(); out.open = C.open; step(20, near); F(); step(40, near);
  out.gun = curW().def.id; out.ammo = [curW().mag, curW().reserve]; out.obj = efcAmbList().map((x) => x[1]);
  dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit1', bubbles: true })); step(1, near); dispatchEvent(new KeyboardEvent('keyup', { code: 'Digit1', bubbles: true })); step(40, near); out.key1 = curW().def.id;
  dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit3', bubbles: true })); step(30, near); out.key3 = curW().def.id;
  EFC_VEH_APCS.length = 1;
  // the column on its stops, crews still aboard: rockets on known sides
  const A = EFC_AMB, me = PL.ent; for (const V of Object.values(A.veh)) { V.root.visible = true; V.x = A.slots[V.role]; V.v = V.want = 0; efcVehPlace(V, true); }
  EFC_RPG.log = []; EFC_VEH.log = [];
  const from = (V, dx, dz) => { me.pos.set(V.x + dx, 0, V.z + dz); const o = new V3(V.x + dx, 1.6, V.z + dz), d = new V3(V.x, 1.4, V.z).sub(o).normalize(); fireRay(me, o, d, WEAPONS.rpg, o.clone()); step(25, () => me.pos.set(V.x + dx, 0, V.z + dz)); };
  const M = A.veh.mrap, P = A.veh.apc; for (const V of [M, P]) V.hold = true;
  const mh = M.hp; efcRpgFireBase(me, new V3(M.x, 1.6, 7), new V3(0, -0.05, -1).normalize(), WEAPONS.ak47, new V3(M.x, 1.6, 7)); out.rifle = mh - M.hp;
  from(M, 5.2, 0); out.front = [M.hp, M.alive]; from(M, 0, 9); out.side = [M.hp, M.alive];
  out.sprung = A.sprung;
  from(P, 0, 9); out.apc = P.hp; from(P, 0, 9); out.apcDead = !P.alive; out.objEnd = efcAmbList().map((x) => x[0] + ':' + x[1]); out.paid = A.paid; out.xp = efcLoyaResultOf({ result: 'dead', kills: 0 }).xp;
  return out;
}, op);
console.log('rpg', JSON.stringify(m));
if (m.after[0] || m.after[1]) fails.push('vehicles or crates left behind after the raid: ' + m.after);
if (!m.again.armed || m.again.blown) fails.push('second raid did not re-arm: ' + JSON.stringify(m.again));
if (!m.near || !m.open || m.gun !== 'rpg' || m.ammo[0] !== 1 || m.ammo[1] < 3) fails.push('F did not open the crate and hand over the RPG: ' + JSON.stringify(m));
if (m.key1 === 'rpg' || m.key3 !== 'rpg') fails.push(`keys 1 and 3 do not change guns: ${m.key1}, ${m.key3}`);
if (m.rifle !== 0) fails.push('a rifle hurts the MRAP: ' + m.rifle);
if (!m.front[1] || !(m.front[0] < 360) || m.side[1]) fails.push('MRAP: a front hit must hurt, the next side hit kill: ' + JSON.stringify([m.front, m.side]));
if (!m.sprung || !m.apcDead) fails.push('the APC did not die to side hits, or the trap was not sprung');
if (!m.objEnd.includes('Destroy the APC:true') || !m.objEnd.includes('Destroy the MRAP:true')) fails.push('objectives not ticked: ' + m.objEnd);
if (m.paid !== 2 || m.xp < 120) fails.push(`destroyed vehicles not paid: ${m.paid}, ${m.xp}`);

// third raid: the 30 mm finds a player in the open and hits hard; a wall between them stops it
const c = await page.evaluate(async (op) => {
  efcRaidExtract(efcCall('map:data').extracts[0]);
  for (let i = 0; i < 90; i++) matchTick(1 / 30, false);
  efcSumLeave('hideout'); await new Promise((r) => setTimeout(r, 50));
  LOCK.fallback = true; startMatch({});
  for (let i = 0; i < 5; i++) matchTick(1 / 30, false);
  for (const e of entities) if (!e.isPlayer) { e.off = true; e.alive = false; }
  const V = efcVehMake({ kind: 'mrap', x: -6, z: 0, dir: 1 }), me = PL.ent, out = {}; let hits = 0, first = -1; EFC_AMB.on = false;
  for (const W of EFC_VEH.list) if (W !== V) { W.x = -200; efcVehPlace(W, true); }
  EFC_VEH.log = []; const t0 = MATCH.time;
  for (let i = 0; i < 30 * 9; i++) { me.pos.set(20, 0, 3); me.alive = true; const h = me.health = 100; matchTick(1 / 30, false); if (me.health < h || !me.alive) { hits++; if (first < 0) first = MATCH.time - t0; } if (MATCH.state !== 'playing') break; if (hits > 2) break; }
  out.hits = hits; out.first = +first.toFixed(2); out.state = MATCH.state;
  return out;
}, op);
console.log('30 mm', JSON.stringify(c));
if (!c.hits || !(c.first > 1.2 && c.first < 8)) fails.push('the 30 mm gives no warning, or never hits a player in the open: ' + JSON.stringify(c));

// W36: smoke between them hides you from both turrets, a Molotov blinds the one it burns on, the two you can carry destroy neither, a third
// does; and it stays an ambush: with both on the MRAP, somebody standing in the open is still shot dead many times over
const w = await page.evaluate(async (op) => {
  if (MATCH.state === 'playing') efcRaidExtract(efcCall('map:data').extracts[0]);
  for (let i = 0; i < 90; i++) matchTick(1 / 30, false);
  efcSumLeave('hideout'); await new Promise((r) => setTimeout(r, 50));
  let hurt = 0; efcOn('damage', (d, v) => { if (v !== PL.ent) return undefined; hurt += d; return 0; });
  LOCK.fallback = true; startMatch({}); const out = {}, A = EFC_AMB, me = PL.ent, x = 14, z = -28, burn = (V) => efcMolotovBurst(new V3(V.x, V.y + V.K.h, V.z), me, me.spawnAt);
  const step = (s, f) => { for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) { me.pos.set(x, groundHeight(x, z, gy0(x, z) + 0.5), z); me.vel.set(0, 0, 0); if (f) f(); matchTick(1 / 30, false); } };
  step(0.2); me.protT = 0; for (const e of entities) if (!e.isPlayer) { e.off = true; e.alive = false; e.respawnT = Infinity; }
  // on the drive in: it gives you away, and the flames ride along
  A.goAt = MATCH.time; for (let i = 0; i < 300 && !(A.veh.apc.v > 5); i++) step(1 / 30); const T = A.veh.apc, x0 = T.x; burn(T); const f = EFC_MOLOTOV.fires.at(-1); step(0.7); out.ride = [+(T.x - x0).toFixed(1), +(f.p.x - x0).toFixed(1)]; out.sprung = A.sprung;
  efcMolotovClear(); A.on = false; const M = A.veh.mrap;
  for (const V of Object.values(A.veh)) { V.root.visible = true; V.x = A.slots[V.role]; V.v = V.want = 0; V.stopAt = null; V.hold = false; V.hp = V.K.hp; V.fires = []; efcVehPlace(V, true); }
  const p = me.pos; step(0.1); out.clear = [M, T].map((V) => efcVehLook(V, me)); nadeBurst('smoke', new V3(x, p.y + 0.1, z + 4), me, me.spawnAt); step(3); out.smoke = [M, T].map((V) => efcVehLook(V, me)); SMOKES.length = 0;
  step(6); hurt = 0; const s0 = M.shots, t0 = T.shots; burn(M); step(9); out.blind = [M.shots - s0, T.shots - t0]; step(1); burn(M); step(9.5); out.two = [M.alive, Math.round(M.hp)]; out.hurt = Math.round(hurt);
  step(6); out.back = M.shots > s0; burn(M); step(9.5); out.three = M.alive; out.apc = T.hp; return out;
}, op);
console.log('smoke, fire', JSON.stringify(w));
if (!w.sprung || w.ride[0] < 2 || Math.abs(w.ride[0] - w.ride[1]) > 0.5) fails.push('a Molotov on the moving column: ' + JSON.stringify([w.sprung, w.ride]));
if (w.clear.join() !== 'true,true' || w.smoke.join() !== 'false,false') fails.push('smoke does not hide you from the column: ' + JSON.stringify([w.clear, w.smoke]));
if (w.blind[0] || !w.blind[1] || !w.back) fails.push('fire must blind the MRAP only, and only while it burns: ' + JSON.stringify([w.blind, w.back]));
if (!w.two[0] || w.two[1] > 100 || w.three || w.apc !== 300) fails.push('three Molotovs, not two, burn out the MRAP: ' + JSON.stringify(w));
if (w.hurt < 400) /* 468 to 794 in nine runs: the APC's aim is a dice roll */ fails.push('two Molotovs make the ambush too easy: ' + w.hurt);

await browser.close();
if (errors.length) fails.push(...errors.slice(0, 10));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-convoy ok');
