// The Occupier half-track (97h): the model loads and joins the column's APCs; tracks, wheels, ramp, turret and barrel move; its cannon
// finds and hurts the player; a rocket in the side kills it, one in the front does not; the convoy ambush can be won against it.
// Logic only, headless, muted.   node tools/dev/efc/test-loya-halftrack.mjs
import { openGame, startSolo } from './harness.mjs';

const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const MAP = process.argv[2] || 'convoy';
const { browser, page, errors } = await openGame({ settings: { map: MAP, mode: 'raid', difficulty: 2, minutes: 60 } });
try {
  await page.waitForFunction(() => EFC_HT.state === 'ready' || EFC_HT.state === 'failed', null, { timeout: 30000 });
  const load = await page.evaluate(() => {
    const G = efcHtGeo(), n = (k) => G.live[k].attributes.position.count / 3;
    let tris = 0; for (const k of Object.keys(G.live)) tris += n(k) * ({ ...EFC_HT_ROLLING, wheel: 2, hatch: 2 }[k] || 1);
    G.live.hull.computeBoundingBox(); const b = G.live.hull.boundingBox;
    return { state: EFC_HT.state, apcs: EFC_VEH_APCS.slice(), tris, len: b.max.z - b.min.z, low: b.min.y, nose: b.max.z, camo: !!(EFC_HT.mat.map && EFC_HT.mat.map.image),
      painted: G.live.turret.attributes.uv.array.some((v, i) => i % 2 && v < 0.9), burnt: G.burnt.turret.attributes.uv.array.every((v, i) => !(i % 2) || v > 0.97) };
  });
  console.log('load', JSON.stringify(load));
  ok(load.state === 'ready', 'model not loaded: ' + load.state);
  ok(load.apcs.filter((k) => k === 'halftrack').length === 1 && load.apcs.includes('apc'), 'not a variant of the APC: ' + load.apcs);
  ok(load.camo && load.painted && load.burnt, 'camouflage on the live paint only: ' + JSON.stringify(load));
  ok(load.tris < 22000, 'too many triangles: ' + load.tris);
  ok(load.len > 7 && load.len < 7.6 && load.low > 0, 'hull size or height off: ' + JSON.stringify(load));

  await startSolo(page);
  const r = await page.evaluate(() => {
    Math.random = efcRng(5);
    const me = PL.ent, out = {}, at = { x: 40, z: 40 };
    const run = (s, f) => { for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) { me.pos.set(at.x, gy0(at.x, at.z), at.z); matchTick(1 / 30, false); if (f && f()) return true; } return false; };
    const alone = () => { for (const e of entities) if (!e.isPlayer) { e.alive = false; e.off = true; e.respawnT = Infinity; } };
    const link = (V) => { const m = new THREE.Matrix4(); V.ht.M.link.getMatrixAt(5, m); return [m.elements[13], m.elements[14]]; };
    run(0.3); efcVehClear(); EFC_AMB.on = false; alone();
    // drives, stops, lets the ramp down
    let V = efcVehMake({ kind: 'halftrack', x: -30, z: 0, dir: 1, hold: true });
    const l0 = link(V); V.want = 7; run(3);
    out.drive = { x: V.x, wheel: V.ht.M.wheelL.rotation.x, rolled: V.rolled, link: Math.hypot(link(V)[0] - l0[0], link(V)[1] - l0[1]), ramp: V.ht.ramp };
    out.onTrack = Array.from({ length: 146 }, (_, i) => { const m = new THREE.Matrix4(); V.ht.M.link.getMatrixAt(i, m); return m.elements[13]; }).every((y) => y > 0 && y < 0.95);
    V.want = 0; run(2); V.hold = false; const foe = efcVehFoe; // eslint-disable-next-line no-global-assign
    efcVehFoe = () => false; run(2); efcVehFoe = foe; out.ramp = V.ht.ramp;
    // sees the player on open ground, turns, fires shells, the barrel recoils, he is hurt
    at.x = V.x + 6; at.z = 22; me.pos.set(at.x, gy0(at.x, at.z), at.z); me.protT = 0; me.health = 100;
    let rec = 0, hurt = 0; const t0 = MATCH.time;
    out.sees = efcVehLook(V, me);
    run(14, () => { rec = Math.min(rec, V.gun.children[0].position.z); if (me.health < 100) { hurt++; out.hurtAt = out.hurtAt || MATCH.time - t0; me.health = 100; } return hurt > 1; });
    out.fight = { shots: V.shots, rec, hurt, yaw: V.yaw };
    V.hold = true;
    // rockets: the front holds one, the side does not
    out.front = efcVehRocket(V, new V3(-1, 0, 0), me); out.front = { killed: out.front.killed, side: out.front.side, hp: V.hp };
    const W = efcVehMake({ kind: 'halftrack', x: 30, z: 0, dir: 1, hold: true });
    const k = efcVehRocket(W, new V3(0, 0, -1), me); out.side = { killed: k.killed, side: k.side };
    run(3);
    out.wreck = { hull: W.wreck.visible && !W.intact.visible, burnt: W.ht.M.link.geometry === EFC_HT.geo.burnt.link, ramp: W.ht.M.ramp.rotation.x < -1.5, finite: W.root.children.every((c) => isFinite(c.position.y)) };
    efcVehClear(); const Z = efcVehMake({ kind: 'halftrack', x: 0, z: 0, dir: 1, hold: true }); out.kept = EFC_HT.all.size; efcVehRemove(Z);
    return out;
  });
  console.log('alone', JSON.stringify(r));
  ok(r.drive.x > -26 && Math.abs(r.drive.wheel - r.drive.rolled / 0.62) < 0.01, 'does not drive, or its wheels slip: ' + JSON.stringify(r.drive));
  ok(r.drive.link > 0.05 && r.onTrack, 'the track does not run round its wheels');
  ok(r.drive.ramp === 0 && r.ramp === 1, `ramp: ${r.drive.ramp} driving, ${r.ramp} stopped`);
  ok(r.sees, 'does not see a player on open ground');
  ok(r.fight.shots >= 2 && r.fight.rec < -0.05 && r.fight.hurt > 0, 'its cannon does not fight: ' + JSON.stringify(r.fight));
  ok(r.hurtAt > 1.5, 'no warning before the first hit: ' + r.hurtAt);
  ok(!r.front.killed && r.front.side === 'front' && r.side.killed && r.side.side === 'side', 'rocket damage off: ' + JSON.stringify([r.front, r.side]));
  ok(r.wreck.hull && r.wreck.burnt && r.wreck.ramp && r.wreck.finite, 'wreck off: ' + JSON.stringify(r.wreck));
  ok(r.kept === 1, 'half-tracks of earlier raids are kept: ' + r.kept);

  // the ambush with a half-track as the column's APC
  const a = await page.evaluate(() => {
    const me = PL.ent, step = (s, f) => { for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) { me.pos.set(60, gy0(60, 40), 40); me.health = 100; matchTick(1 / 30, false); if (f && f()) return true; } return false; };
    const kinds = EFC_VEH_APCS.splice(0); EFC_VEH_APCS.push('halftrack'); efcAmbBegin(); EFC_VEH_APCS.splice(0, 1, ...kinds);
    const A = EFC_AMB, out = { kind: A.veh.apc.kind, list: efcAmbList().map((q) => q[0]) }; let clear = false; efcOn('convoy:clear', () => { clear = true; });
    A.goAt = MATCH.time; out.sprung = step(40, () => A.sprung); step(8);
    out.ramp = A.veh.apc.ht.ramp; out.stood = A.veh.apc.v;
    efcVehRocket(A.veh.apc, new V3(0, 0, -1), me); efcVehHit(A.veh.mrap, 999, me, 'side'); step(0.2);
    out.done = efcAmbList().filter((q) => q[1]).map((q) => q[0]); out.clear = clear;
    return out;
  });
  console.log('ambush', JSON.stringify(a));
  ok(a.kind === 'halftrack' && a.sprung && a.clear, 'the ambush does not run to its end: ' + JSON.stringify(a));
  ok(a.ramp === 1 && a.stood === 0, 'it does not stop and open in the ambush: ' + JSON.stringify(a));
  ok(a.done.some((t) => /^Destroy the (APC|half-track)$/.test(t)), 'killing it does not count');
} catch (e) { fails.push(String(e).slice(0, 600)); } finally { await browser.close(); }
if (errors.length) fails.push('page errors: ' + errors.slice(0, 3).join(' | '));
if (fails.length) { console.error('FAIL\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('ok');
