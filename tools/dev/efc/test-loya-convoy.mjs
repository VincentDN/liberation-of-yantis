// LoYa mission maps: a 'column' operation is fought on the convoy map and an 'outpost' one on the outpost map ('loya:op' points op.map
// at them, 94c); the column operation inserts at the hut nearest the lead group; the charges under the lead APC go off after
// EFC_CV_BLOW.delay s (or as soon as the player leaves the hut), the APC shows its wreck, the column's Wardens are warned. Headless, muted.
// node tools/dev/efc/test-loya-convoy.mjs
import { openGame } from './harness.mjs';

const fails = [];
const { browser, page, errors } = await openGame({ settings: { map: 'convoy', mode: 'raid', difficulty: 2 } });
const op = { id: 'op-column', region: 'vrisi', op: 'column', map: 'simoun', night: false, seed: 7, rebel: { id: 'r1', name: 'Mira', perks: { slowmo: 0 } } };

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
  // stand still: the charges go off on the timer
  const t0 = MATCH.time; let tBlow = -1;
  for (let i = 0; i < 30 * 15 && MATCH.state === 'playing'; i++) { PL.ent.pos.set(p.x, p.y, p.z); matchTick(1 / 30, false); if (tBlow < 0 && efcCall('convoy:state').blown) tBlow = MATCH.time - t0; }
  out.tBlow = +tBlow.toFixed(2);
  out.wreck = EFC_CV.apc.wreck.visible && !EFC_CV.apc.intact.visible;
  const now = MATCH.time, col = entities.filter((e) => e.alive && e.squad === 'w' && e.efcPost >= 0 && e.efcPost <= 2);
  out.column = col.length; out.warned = col.filter((e) => e.warnT > now).length;
  out.dead = entities.filter((e) => e.squad === 'w' && !e.alive && !e.efcOff).length;
  out.kills = PL.ent.kills;
  return out;
}, op);
console.log('timer', JSON.stringify(r));
if (r.outpostMap !== 'outpost') fails.push("'outpost' op not sent to the outpost map: " + r.outpostMap);
if (r.depotMap !== 'claudov') fails.push('a depot op lost its own map: ' + r.depotMap);
if (r.columnMap !== 'convoy' || r.map !== 'convoy') fails.push("'column' op not on the convoy map: " + r.columnMap + ' / ' + r.map);
if (!r.started) fails.push('loya:start did not start');
if (r.insert[0] !== r.want || r.insert[1] > 4) fails.push(`not at the lead group's insert (${r.insert}, want ${r.want})`);
if (!r.armed || !r.armed.armed || r.armed.blown) fails.push('charges not armed at raid start: ' + JSON.stringify(r.armed));
if (!(r.tBlow >= 11 && r.tBlow <= 13.5)) fails.push('charges did not go off on the timer: ' + r.tBlow);
if (!r.wreck) fails.push('the lead APC does not show its wreck');
if (r.column && r.warned < r.column) fails.push(`column Wardens not warned: ${r.warned}/${r.column}`);

// second raid: leaving the hut sets them off at once
const m = await page.evaluate(async (op) => {
  efcRaidExtract(efcCall('map:data').extracts[0]);
  for (let i = 0; i < 90; i++) matchTick(1 / 30, false);
  efcSumLeave('hideout'); await new Promise((r) => setTimeout(r, 50));
  LOCK.fallback = true; startMatch({});
  for (let i = 0; i < 10; i++) matchTick(1 / 30, false);
  const before = { ...efcCall('convoy:state'), intact: EFC_CV.apc.intact.visible };
  const p = PL.ent.pos.clone(), ins = efcCall('map:data').inserts.reduce((a, q) => (Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? q : a));
  PL.ent.pos.set(p.x - ins.line[0] * 6, p.y, p.z - ins.line[1] * 6); // out of the door
  matchTick(1 / 30, false); matchTick(1 / 30, false);
  return { before, after: efcCall('convoy:state'), t: +(MATCH.time).toFixed(2) };
}, op);
console.log('move', JSON.stringify(m));
if (!m.before.armed || m.before.blown || !m.before.intact) fails.push('second raid did not re-arm the charges with the APC whole: ' + JSON.stringify(m.before));
if (!m.after.blown) fails.push('leaving the hut did not set the charges off');

// third raid: player right inside blast radius (5 m from lead APC) stays unhurt, nearby Warden dies and counts as player's kill
const b = await page.evaluate(async (op) => {
  efcRaidExtract(efcCall('map:data').extracts[0]);
  for (let i = 0; i < 90; i++) matchTick(1 / 30, false);
  efcSumLeave('hideout'); await new Promise((r) => setTimeout(r, 50));
  LOCK.fallback = true; startMatch({});
  for (let i = 0; i < 10; i++) matchTick(1 / 30, false);
  const [ax, az] = EFC_CV.lead;
  const px = ax + 5, pz = az;
  PL.ent.pos.set(px, gy0(px, pz), pz); PL.ent.health = 100; PL.ent.protT = 0;
  FinalShader.uniforms.uDamage.value = 0;
  const w = entities.find((e) => e.alive && !e.isPlayer && !e.isRemote && e.squad === 'w' && !e.efcOff);
  if (w) {
    const wx = ax - 4, wz = az + 4;
    w.pos.set(wx, gy0(wx, wz), wz); w.health = 100;
    const arm = EFC_CV_BLOW.armed; EFC_CV_BLOW.armed = false;
    matchTick(1 / 30, false); // sync w.model.J (entChest/entHead read skeleton joints for bots)
    w.pos.set(wx, gy0(wx, wz), wz); w.health = 100;
    PL.ent.pos.set(px, gy0(px, pz), pz); PL.ent.health = 100; PL.ent.protT = 0;
    FinalShader.uniforms.uDamage.value = 0;
    EFC_CV_BLOW.armed = arm;
  }
  const hp0 = PL.ent.health, kills0 = PL.ent.kills, dmg0 = FinalShader.uniforms.uDamage.value;
  const clearW = w ? (lineClear(new V3(ax, 1.25, az), entChest(w, new V3())) || lineClear(new V3(ax, 1.25, az), entHead(w, new V3()))) : false;
  efcCvBlow();
  return {
    dist: +Math.hypot(PL.ent.pos.x - ax, PL.ent.pos.z - az).toFixed(1),
    alive: PL.ent.alive, hp0, hp1: PL.ent.health, protAfter: PL.ent.protT,
    dmg0, dmg1: FinalShader.uniforms.uDamage.value,
    hasWarden: !!w, clearW, wardenAlive: w ? w.alive : null,
    kills0, kills1: PL.ent.kills,
  };
}, op);
console.log('blast', JSON.stringify(b));
if (!b.alive || b.hp1 !== b.hp0) fails.push('player hurt by charges near APC: ' + JSON.stringify(b));
if (b.protAfter !== 0) fails.push('protT not restored after charges: ' + b.protAfter);
if (b.dmg1 !== b.dmg0) fails.push('damage flash triggered by charges near APC: ' + b.dmg1);
if (!b.hasWarden || b.wardenAlive !== false || !(b.kills1 > b.kills0)) fails.push('Warden killed by charges not credited to player: ' + JSON.stringify(b));

// fourth raid: player standing at the Culvert extract (inside 42 m radius) is safe when charges blow
const c = await page.evaluate(async (op) => {
  efcRaidExtract(efcCall('map:data').extracts[0]);
  for (let i = 0; i < 90; i++) matchTick(1 / 30, false);
  efcSumLeave('hideout'); await new Promise((r) => setTimeout(r, 50));
  LOCK.fallback = true; startMatch({});
  for (let i = 0; i < 10; i++) matchTick(1 / 30, false);
  const cul = efcCall('map:data').extracts.find((e) => e.id === 'x1');
  const [ax, az] = EFC_CV.lead;
  PL.ent.pos.set(cul.x, gy0(cul.x, cul.z), cul.z); PL.ent.health = 100; PL.ent.protT = 0;
  FinalShader.uniforms.uDamage.value = 0;
  const hp0 = PL.ent.health, dmg0 = FinalShader.uniforms.uDamage.value;
  efcCvBlow();
  return { culDist: +Math.hypot(cul.x - ax, cul.z - az).toFixed(1), radius: EFC_CV_BLOW.radius, alive: PL.ent.alive, hp0, hp1: PL.ent.health, dmg0, dmg1: FinalShader.uniforms.uDamage.value };
}, op);
console.log('culvert', JSON.stringify(c));
if (!c.alive || c.hp1 !== c.hp0 || c.dmg1 !== c.dmg0) fails.push('player hurt by charges at Culvert extract: ' + JSON.stringify(c));

await browser.close();
if (errors.length) fails.push(...errors.slice(0, 10));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-convoy ok');
