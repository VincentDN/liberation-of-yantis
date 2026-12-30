// The MRAP and APC models (97o): the file loads and dresses both kinds; turret, gun and muzzle sit where the model has them; both die into
// a burnt wreck, turret included; the helicopter's hull is in the engine's kit; the parked APC of the maps wears the model too; without the file the box models still work.
// Logic only, headless, muted.   node tools/dev/efc/test-loya-armour-models.mjs
import { openGame, startSolo } from './harness.mjs';

const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const { browser, page, errors } = await openGame({ settings: { map: 'convoy', mode: 'raid', difficulty: 2, minutes: 60 } });
try {
  await page.waitForFunction(() => ['ready', 'failed'].includes(EFC_ARMOUR.state), null, { timeout: 30000 });
  ok((await page.evaluate(() => EFC_ARMOUR.state)) === 'ready', 'model not loaded');
  await startSolo(page);
  const r = await page.evaluate(() => {
    const out = {}, me = PL.ent, step = (s) => { for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) { me.pos.set(60, gy0(60, 40), 40); me.health = 100; matchTick(1 / 30, false); } };
    const box = (o) => new THREE.Box3().setFromObject(o);
    EFC_AMB.on = false; efcVehClear();
    for (const kind of ['mrap', 'apc']) {
      const V = efcVehMake({ kind, x: -30, z: 0, dir: 1, hold: true }), K = V.K, q = (out[kind] = {});
      V.root.updateMatrixWorld(true);
      const hull = box(V.intact), wheels = V.axles.map(box), m = new THREE.Vector3(0, 0, K.barrel).applyMatrix4(V.gun.matrixWorld), gun = box(V.gun);
      q.tris = [V.intact, V.turret.children[0], V.gun.children[0], ...V.axles].reduce((n, c) => n + (c.geometry.index || c.geometry.attributes.position).count / 3, 0);
      q.fits = hull.max.x - hull.min.x < K.half[0] * 2 + 0.3 && hull.max.z - hull.min.z < K.half[1] * 2 + 0.3 && Math.abs(hull.max.y - V.y - K.h) < 0.3 && hull.min.y - V.y > 0.25;
      q.wheels = wheels.length === K.wheels.length && wheels.every((b) => Math.abs(b.min.y - V.y) < 0.05 && b.max.x < hull.max.x + 0.1 && b.min.x > hull.min.x - 0.1);
      q.muzzle = Math.abs(m.x - gun.max.x) < 0.05 && Math.abs(m.z) < 0.05 && m.y > hull.max.y;
      q.mat = V.intact.material === EFC_ARMOUR.mat;
      V.want = 6; step(3); q.rolled = V.x > -29 && V.axles.every((a) => Math.abs(a.rotation.x - V.rolled / K.wheelR) < 0.02); q.went = [V.x, V.rolled, V.axles[0].rotation.x].map((n) => +n.toFixed(2)) + '';
      efcVehHit(V, 999, me, 'side'); step(3);
      const G = efcArmourGeo(kind);
      q.wreck = V.wreck.visible && !V.intact.visible && V.turret.children[0].geometry === G.baseW && V.gun.children[0].geometry === G.gunW && V.axles.every((a) => a.geometry === G.axleW);
      q.dark = Math.max(...G.wreck.attributes.color.array) < 0.5;
      efcVehClear();
    }
    { // the driving truck wears the parked army truck's body (97p)
      const V = efcVehMake({ kind: 'truck', x: -30, z: 0, dir: 1, hold: true }), G = (V.root.updateMatrixWorld(true), efcVehGeo('truck')), b = box(V.intact), w = V.axles.map(box), n = (g) => g.attributes.position.count / 3, hi = Math.max(...PF.truck('army').vcols.map((c) => c[3]));
      out.truck = { tris: n(G.hull) + 3 * n(G.axle), size: [b.max.x - b.min.x, b.max.y - V.y - hi, b.max.z - b.min.z].map((q) => +q.toFixed(2)).join(), fits: b.max.x - b.min.x < 7.9 && b.max.z - b.min.z < 3.2 && Math.abs(b.max.y - V.y - hi) < 0.2, wheels: w.length === 3 && w.every((q) => Math.abs(q.min.y - V.y) < 0.06) };
      efcVehHit(V, 999, me, 'side'); out.truck.wreck = V.wreck.visible && !V.intact.visible; efcVehClear();
    }
    const P = efcLmApc(500, 500, 0);
    out.parked = P.intact.material === EFC_ARMOUR.mat && P.wreck.material === EFC_ARMOUR.mat && P.intact.visible && !P.wreck.visible && [P.intact, P.wreck].every((g) => { g.geometry.computeBoundingBox(); return g.geometry.boundingBox.min.y > -0.35; });
    P.root.parent.remove(P.root); COL.pop();
    { // the helicopter: its hull in the engine's kit, rotor on the mast, tail rotor at the fin, size of a helicopter
      const H = heliGeometry(), b = new THREE.Box3().setFromBufferAttribute(H.gBody.attributes.position), E = EFC_ARMOUR_HELI;
      out.heli = { tris: H.gBody.index.count / 3, map: H.body.map === EFC_ARMOUR.map, hubs: HELI_ROTOR.y === E.mast && Math.abs(b.max.y - E.mast) < 0.6, tail: b.max.z > E.tail[2] - 0.4 && b.min.z < -3, low: H.low.length > 50 };
    }
    out.own = P.intact.geometry !== EFC_ARMOUR.parked.whole; // a map frees its own geometries: the library must not be among them
    const was = EFC_ARMOUR.state; EFC_ARMOUR.state = 'failed'; out.fallback = efcArmourParked(false) === null; EFC_ARMOUR.state = was;
    return out;
  });
  console.log(JSON.stringify(r));
  for (const kind of ['mrap', 'apc', 'truck']) for (const [k, v] of Object.entries(r[kind])) if (k !== 'tris') ok(v, `${kind}: ${k} is off`);
  ok(r.mrap.tris < 9000 && r.apc.tris < 10000, `too many triangles: ${r.mrap.tris}, ${r.apc.tris}`);
  ok(r.truck.tris < 12000, `truck: ${r.truck.tris} triangles`);
  for (const k of ['map', 'hubs', 'tail', 'low']) ok(r.heli[k], `helicopter: ${k} is off`);
  ok(r.heli.tris < 8000, `helicopter: ${r.heli.tris} triangles`); ok(r.own, 'the parked APC draws the library\'s own geometry');
  ok(r.parked, 'the parked APC does not wear the model'); ok(r.fallback, 'no box APC without the file');
} catch (e) { fails.push(String(e).slice(0, 600)); } finally { await browser.close(); }
if (errors.length) fails.push('page errors: ' + errors.slice(0, 3).join(' | '));
if (fails.length) { console.error('FAIL\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('ok');
