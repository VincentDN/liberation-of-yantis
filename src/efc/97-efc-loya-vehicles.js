/* LoYa Occupier vehicles that move and fight (Vincent, 22 Dec 2026: "an APC and an MRAP vehicle with a very dangerous 30mm turret that you
   can take out with an RPG"). Low-poly vertex-coloured models in the map kit's look (94-efc-loya-mapkit.js, whose APC is reused), driven
   along a straight road, with a turret that turns, aims and fires. Used by the convoy ambush (97c), the intro (97d), the town defence
   (98d) and armour in the towns (97l).
   - A road runs along x (the default) or z (axis: 'z'). V.ux, V.uz: the nose as a unit vector. V.gear -1: it backs up instead.
   - The hull is one runtime collision box (02-map.js), so soldiers, rounds, sight and paths all meet it; it follows the vehicle while it
     drives, and the paths are only told once it has stopped (efcVehPlace).
   - Rifles do nothing to it. A rocket (97b) does EFC_VEH_ROCKET, more from the side and most from behind; other blasts a little.
   - The gunner needs time to see somebody, his turret turns at a limited speed, and he holds his fire for a moment once he is on target:
     that is the player's warning. The 30 mm fires bursts of explosive shells; walls and rocks stop them.
   - Smoke (Partisan's rule, convoy/sim.js, and the engine's for its own machines) and thick fog hide you from every one of them. A Molotov
     on the hull blinds the gunner while it burns and takes EFC_VEH_FIRE.share of the vehicle's health, so three burn it out (W20, W36).
   Figures: metres, seconds, radians. One entry per kind; level: per AI preset (efcAiBase: Easy, Casual, Gamer Dad, Skynet).
   Another file may add a kind (EFC_VEH_KINDS.x = {...}) with its own model and movement:
     geo()            its merged geometries, nose along +z, wheels on y 0: { hull, wreck, base, gun, axle, axleW } (base and gun only with
                      a gun, axle and axleW only with `wheels`); without it efcVehGeo builds one of the three below
     material()       its own material (default: the maps' vertex-colour one)
     onMake(V)        add own parts to V.body (moves with the suspension) or V.root (does not)
     onTick(V, dt)    every step, alive or not: V.v speed, V.rolled metres driven so far (less what it backed up), V.steer radians (0 on the straight road),
                      V.yaw and V.pitch turret aim against the hull, V.shots fired so far, V.rec recoil 1 to 0, V.alive
     onKill(V, who)   after the hull has changed to its wreck
   variant of the column's APC: put the kind's name in EFC_VEH_APCS. */
const EFC_VEH_APCS = ['apc'];
// mrap and apc: the measures of the box models below; 97o-efc-loya-armour-models.js replaces looks and measures once the real models are in
const EFC_VEH_KINDS = {
  mrap: { name: 'MRAP', hp: 360, half: [3.3, 1.45], h: 2.75, wheels: [-2.05, 1.95], wheelR: 0.66, wheelX: 1.2, turretAt: [0, 2.78, -0.35], barrel: 2.65, gunY: 0.42,
    gun: { name: '30 mm cannon', sound: 'sniper50', range: 150, slew: 0.75, see: 1.1, settle: 0.75, rpm: 190, burst: [4, 7], pause: [1.7, 2.6], speed: 190, spread: 0.011, dmg: 62, blast: 2.6, splash: 46 } },
  apc: { name: 'APC', hp: 300, half: [3.75, 1.5], h: 2.45, wheels: [-2.55, -1.35, 1.25, 2.45], wheelR: 0.55, wheelX: 1.25, turretAt: [0, 2.45, 0.6], barrel: 2.75, gunY: 0.3,
    gun: { name: 'APC machine gun', sound: 'battle', range: 120, slew: 1.1, see: 1.4, settle: 0.5, rpm: 480, burst: [7, 14], pause: [1.3, 2.4], speed: 0, spread: 0.02, dmg: 15, blast: 0, splash: 0 } },
  truck: { name: 'Truck', hp: 150, half: [3.6, 1.25], h: 2.7, wheels: [-2.3, -1.15, 2.2], wheelR: 0.55, wheelX: 1.0 },
};
const EFC_VEH_LEVEL = { see: [1.7, 1.3, 1, 0.7], spread: [1.6, 1.25, 1, 0.75], dmg: [0.7, 0.85, 1, 1.15] };
/* The player's AI preset; on routine patrols and in small convoys (99b, efcRespRoutine) the gunner is one preset easier, as his men are (99b, W39) */
function efcVehLv() { return clamp((typeof efcAiBase === 'function' ? efcAiBase() : 1) - (efcCall('raid:routine') ? 1 : 0), 0, 3); }
const EFC_VEH_ROCKET = { front: 200, side: 330, rear: 420 };
const EFC_VEH_FIRE = { share: 0.4, at: 0.4, tick: 0.5 }; // of a whole vehicle's health per Molotov, m from the hull a pool still counts, s between two losses
const EFC_VEH = { list: [], shells: [], geo: {}, next: 1, log: null };
const EFC_VEH_COL = { glass: 0x1a2328, canvas: 0x4c4a38, canvasDark: 0x3a3829, steel: 0x33352f };

/* ---------- Models: nose along +z, wheels on y 0 ---------- */
function efcVehTools(wreck, lo = 0) {
  const C = EFC_LM_APC, P = [];
  return { P, hull: wreck ? C.burnt : C.hull, dark: wreck ? C.char : C.dark, red: wreck ? C.redBurnt : C.red, tyre: wreck ? C.char : C.tyre, C,
    B: (w, h, d, hex, x, y, z, rx, ry, rz) => P.push([efcWmBox(w, h, d), hex, efcWmM(x, y + lo, z, rx, ry, rz)]),
    Y: (r, l, hex, x, y, z, rx, ry, rz, n) => P.push([efcWmCyl(r, l, n || 8), hex, efcWmM(x, y + lo, z, rx, ry, rz)]) };
}
/* MRAP: a tall slab-sided box on four big wheels, a V under it, small thick windows, slatted sides */
function efcVehMrapHull(wreck) {
  const T = efcVehTools(wreck, wreck ? -0.2 : 0), { B, C, hull, dark, red } = T;
  const glass = wreck ? C.char : EFC_VEH_COL.glass;
  B(1.7, 0.45, 5.6, dark, 0, 0.92, 0); // the V
  B(2.5, 0.35, 5.9, hull, 0, 1.25, -0.1);
  B(2.62, 1.25, 3.9, hull, 0, 2.02, -0.95); // crew box
  B(2.4, 0.12, 3.7, dark, 0, 2.7, -0.95);
  B(2.5, 0.72, 1.55, hull, 0, 1.68, 2.35); // bonnet
  B(2.4, 0.5, 0.5, dark, 0, 1.55, 3.05, -0.28); // grille
  B(2.5, 1.0, 0.16, hull, 0, 2.2, 1.12, -0.32); // windscreen frame
  for (const sx of [-1, 1]) {
    B(1.02, 0.52, 0.1, glass, sx * 0.58, 2.3, 1.2, -0.32);
    B(0.07, 0.42, 0.72, glass, sx * 1.33, 2.28, 0.5); // door window
    B(0.07, 0.24, 0.5, glass, sx * 1.33, 2.3, -0.9); B(0.07, 0.24, 0.5, glass, sx * 1.33, 2.3, -1.9);
    B(0.09, 0.32, 0.8, red, sx * 1.33, 1.75, 0.5); B(0.1, 0.32, 0.16, dark, sx * 1.335, 1.75, 0.5); // the Occupier's red door plate
    for (let i = 0; i < 4; i++) B(0.05, 0.07, 2.4, dark, sx * 1.46, 1.5 + i * 0.17, -1.55); // slats
    B(0.05, 0.75, 0.07, dark, sx * 1.46, 1.75, -0.4); B(0.05, 0.75, 0.07, dark, sx * 1.46, 1.75, -2.7);
    B(0.5, 0.16, 1.5, dark, sx * 1.12, 1.44, 2.1); B(0.5, 0.16, 1.6, dark, sx * 1.12, 1.44, -2.05); // mudguards
    B(0.24, 0.2, 0.1, wreck ? C.char : 0xb8b08c, sx * 0.95, 1.6, 3.28); // lamps
    B(0.08, 0.3, 0.2, dark, sx * 1.42, 2.3, 1.25); // mirrors
  }
  B(2.7, 0.3, 0.3, dark, 0, 1.0, 3.3); // bumper
  B(1.1, 1.0, 0.08, dark, 0, 1.95, -2.93); B(0.5, 0.5, 0.35, dark, 0.85, 1.5, -3.05); // rear door, jerrycan
  T.Y(0.02, 1.7, dark, -1.1, 3.5, -2.5, 0.08);
  if (wreck) { B(1.7, 0.08, 1.9, C.rust, 0.1, 2.78, -0.6); B(1.3, 0.1, 1.3, C.char, 0, 2.8, -0.35); for (const sx of [-1, 1]) B(0.06, 0.7, 1.6, C.rust, sx * 1.34, 2.0, -1.4); }
  return T.P;
}
/* The 30 mm turret, about its ring at the origin: base, then what tilts with the barrel */
function efcVehMrapTurret(part) {
  const T = efcVehTools(false), { B, Y, hull, dark, red } = T;
  if (part === 'base') {
    Y(0.62, 0.16, dark, 0, 0.08, 0, 0, 0, 0, 10); B(0.34, 0.5, 0.9, hull, -0.42, 0.4, -0.05); B(0.34, 0.5, 0.9, hull, 0.42, 0.4, -0.05); B(1.1, 0.12, 0.5, hull, 0, 0.68, -0.3);
    B(0.36, 0.09, 0.92, red, -0.42, 0.66, -0.05); B(0.5, 0.42, 0.62, dark, 0.74, 0.4, -0.15); // red cap, ammunition box
    B(0.26, 0.3, 0.32, dark, -0.42, 0.86, 0.1); B(0.2, 0.18, 0.02, 0x7a2018, -0.42, 0.87, 0.27); // the sight and its eye
  } else {
    B(0.42, 0.34, 0.95, dark, 0, 0, 0.1); Y(0.085, 1.0, hull, 0, 0, 0.95, Math.PI / 2); Y(0.05, 1.75, dark, 0, 0, 1.75, Math.PI / 2); // cradle, sleeve, barrel
    Y(0.09, 0.3, dark, 0, 0, 2.55, Math.PI / 2, 0, 0, 6); B(0.2, 0.05, 0.12, 0x0d0c0b, 0, 0, 2.55); // muzzle brake
  }
  return T.P;
}
/* The map kit's APC (efcLmApcParts), taken apart: eight wheels first, the five turret parts last, those about the turret ring */
function efcVehApcParts() {
  const all = efcLmApcParts(false), at = EFC_VEH_KINDS.apc.turretAt, back = efcWmM(-at[0], -at[1], -at[2]);
  const tur = all.slice(-5).map(([g, hex, m]) => [g, hex, m.premultiply(back)]);
  return { hull: all.slice(8, -5), base: [tur[0], tur[1], tur[4]], gun: [tur[2], tur[3]].map(([g, hex, m]) => [g, hex, m.premultiply(efcWmM(0, -EFC_VEH_KINDS.apc.gunY, 0))]) };
}
/* Army truck: cab, flat bed under a canvas tilt */
function efcVehTruckHull(wreck) {
  const T = efcVehTools(wreck, wreck ? -0.18 : 0), { B, C, hull, dark, red } = T, V = EFC_VEH_COL, cloth = wreck ? C.char : V.canvas;
  B(1.0, 0.26, 6.6, dark, 0, 0.9, -0.1);
  B(2.3, 1.15, 1.7, hull, 0, 1.72, 2.25); B(2.2, 0.62, 1.2, hull, 0, 2.4, 2.0); B(2.1, 0.5, 0.08, wreck ? C.char : V.glass, 0, 2.38, 2.64, -0.16); B(2.35, 0.4, 0.2, dark, 0, 1.05, 3.2);
  for (const sx of [-1, 1]) { B(0.06, 0.42, 0.62, wreck ? C.char : V.glass, sx * 1.13, 2.4, 2.05); B(0.06, 0.34, 0.6, red, sx * 1.17, 1.72, 2.1); B(0.2, 0.2, 0.08, wreck ? C.char : 0xb8b08c, sx * 0.9, 1.5, 3.12); }
  B(2.45, 0.5, 4.3, hull, 0, 1.42, -1.2);
  if (wreck) for (const z of [-3.2, -2.1, -0.9, 0.7]) { for (const sx of [-1, 1]) B(0.06, 1.1, 0.06, C.char, sx * 1.15, 2.2, z); B(2.3, 0.06, 0.06, C.rust, 0, 2.75, z); }
  else {
    B(2.42, 0.95, 4.2, cloth, 0, 2.12, -1.2); B(1.9, 0.3, 4.2, cloth, 0, 2.68, -1.2);
    for (const z of [-3.1, -2.0, -0.8, 0.5]) B(2.48, 1.0, 0.07, V.canvasDark, 0, 2.12, z);
    B(1.5, 0.8, 0.05, V.canvasDark, 0, 2.1, -3.32);
  }
  return T.P;
}
function efcVehAxle(K, wreck) {
  const C = EFC_LM_APC, P = [];
  for (const sx of [-1, 1]) {
    P.push([efcWmCyl(K.wheelR, 0.38, 10), wreck ? C.char : C.tyre, efcWmM(sx * K.wheelX, 0, 0, 0, 0, Math.PI / 2)]);
    P.push([efcWmCyl(K.wheelR * 0.45, 0.4, 6), wreck ? C.rust : EFC_VEH_COL.steel, efcWmM(sx * K.wheelX, 0, 0, 0, 0, Math.PI / 2)]);
  }
  return P;
}
/* Merged geometries, once per kind for the session (the vehicles come and go with the raids) */
function efcVehGeo(kind) {
  const G = EFC_VEH.geo; if (G[kind]) return G[kind];
  const K = EFC_VEH_KINDS[kind];
  if (K.geo) { const own = K.geo(); for (const g of Object.values(own)) g.userData.efcKeep = true; return (G[kind] = own); }
  const o = { axle: efcWmMerge(efcVehAxle(K, false)), axleW: efcWmMerge(efcVehAxle(K, true)) };
  if (kind === 'apc') { const A = efcVehApcParts(); o.hull = efcWmMerge(A.hull); o.base = efcWmMerge(A.base); o.gun = efcWmMerge(A.gun); o.wreck = efcWmMerge(efcLmApcParts(true).slice(8)); }
  else if (kind === 'mrap') { o.hull = efcWmMerge(efcVehMrapHull(false)); o.base = efcWmMerge(efcVehMrapTurret('base')); o.gun = efcWmMerge(efcVehMrapTurret('gun')); o.wreck = efcWmMerge(efcVehMrapHull(true)); }
  else { o.hull = efcWmMerge(efcVehTruckHull(false)); o.wreck = efcWmMerge(efcVehTruckHull(true)); }
  for (const g of Object.values(o)) g.userData.efcKeep = true;
  return (G[kind] = o);
}

/* ---------- A vehicle ---------- */
/* o: { kind, x, z, axis ('x' or 'z': the road's), dir (1: nose towards + on that axis, -1), hold (its gunner does not fire) } */
function efcVehMake(o) {
  const K = EFC_VEH_KINDS[o.kind], G = efcVehGeo(o.kind), root = new THREE.Group(), body = new THREE.Group(), mat = K.material ? K.material() : efcLmMaterial();
  const mk = (geo, parent) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  root.name = 'vehicle:' + o.kind; root.add(body);
  const V = { id: EFC_VEH.next++, kind: o.kind, K, x: o.x, z: o.z, y: 0, axis: o.axis || 'x', dir: o.dir || 1, ux: 0, uz: 0, gear: 1, v: 0, want: 0, stopAt: null, hp: K.hp, alive: true, root, body, hold: !!o.hold, lean: 0, roll: 0, dust: 0, burnT: 0,
    intact: mk(G.hull, body), wreck: mk(G.wreck, body), axles: (K.wheels || []).map((z) => { const a = mk(G.axle, root); a.position.set(0, K.wheelR, z); return a; }),
    turret: null, gun: null, yaw: 0, pitch: 0, tgt: null, seen: 0, lost: 99, onT: 0, burst: 0, fireAt: 0, aim: new V3(), rec: 0, box: null, snd: null, rolled: 0, steer: 0, shots: 0, dazed: 0, fires: [] };
  V[V.axis === 'z' ? 'uz' : 'ux'] = V.dir; V.wreck.visible = false;
  if (K.gun) {
    V.turret = new THREE.Group(); V.turret.position.set(...K.turretAt); body.add(V.turret); mk(G.base, V.turret);
    V.gun = new THREE.Group(); V.gun.position.set(0, K.gunY, 0); V.turret.add(V.gun); mk(G.gun, V.gun);
  }
  root.rotation.y = Math.atan2(V.ux, V.uz);
  scene.add(root); EFC_VEH.list.push(V);
  if (K.onMake) K.onMake(V);
  efcVehPlace(V, true);
  return V;
}
/* Its place in the world. The box follows it; paths are told only when it stands (told): a moving box would throw away every cached path */
function efcVehPlace(V, told) {
  V.y = gy0(clamp(V.x, MAP.x0, MAP.x1), V.z); V.root.position.set(V.x, V.y, V.z);
  const h = V.axis === 'z' ? [V.K.half[1], V.K.half[0]] : V.K.half, rev = efcRuntimeBoxRevision;
  V.box = { x0: V.x - h[0], x1: V.x + h[0], y0: V.y - 0.1, y1: V.y + (V.alive ? V.K.h : V.K.h - 0.35), z0: V.z - h[1], z1: V.z + h[1], m: 'metal', efcVeh: V };
  efcRuntimeBoxAdd('veh:' + V.id, V.box);
  if (!told) efcRuntimeBoxRevision = rev;
}
function efcVehRemove(V) {
  efcRuntimeBoxRemove('veh:' + V.id); efcVehSound(V, false); scene.remove(V.root);
  const i = EFC_VEH.list.indexOf(V); if (i >= 0) EFC_VEH.list.splice(i, 1);
}
function efcVehClear() { for (const V of EFC_VEH.list.slice()) efcVehRemove(V); for (const s of EFC_VEH.shells) scene.remove(s.mesh); EFC_VEH.shells.length = 0; }
/* Where the barrel ends and where it points */
function efcVehMuzzle(V, out, dir) {
  V.gun.updateWorldMatrix(true, false);
  out.set(0, 0, V.K.barrel).applyMatrix4(V.gun.matrixWorld);
  if (dir) dir.set(0, 0, 1).transformDirection(V.gun.matrixWorld);
  return out;
}

/* ---------- Driving ---------- */
/* Drives along its nose direction (backwards with gear -1) towards stopAt (a place on its axis), at most `want` m/s, slowing down in time */
function efcVehDrive(V, dt) {
  let goal = V.alive ? V.want : 0; const gx = V.ux * V.gear, gz = V.uz * V.gear; // the way it moves
  if (V.stopAt !== null) { const left = (V.stopAt - V[V.axis]) * V.dir * V.gear; goal = left <= 0.05 ? 0 : Math.min(goal, Math.sqrt(2 * 2.6 * left) + 0.15); }
  const was = V.v, rate = V.alive ? (goal < V.v ? 6 : 1.8) : 5;
  V.v += clamp(goal - V.v, -rate * dt, rate * dt);
  if (V.v < 0.03 && goal === 0) V.v = 0;
  const acc = dt > 0 ? (V.v - was) / dt : 0;
  V.lean = damp(V.lean, V.alive ? clamp(acc * V.gear * 0.012, -0.05, 0.03) : 0, 5, dt); // squats when it pulls away, dips when it brakes
  V.body.rotation.x = -V.lean + V.rec * 0.012; V.body.position.y = V.v > 0.5 && V.alive ? Math.sin(MATCH.time * 11 + V.id) * 0.012 * Math.min(1, V.v / 6) : 0;
  if (was <= 0 && V.v <= 0) return;
  V.x += V.v * gx * dt; V.z += V.v * gz * dt; V.rolled += V.v * V.gear * dt;
  for (const a of V.axles) a.rotation.x += (V.v * V.gear * dt) / V.K.wheelR;
  efcVehPlace(V, V.v === 0);
  if (V.v > 2 && (V.dust -= dt) <= 0) { // dust off the back wheels
    V.dust = 0.09; const s = (Math.random() < 0.5 ? -1 : 1) * V.K.wheelX, bx = V.x - gx * V.K.half[0] + gz * s, bz = V.z - gz * V.K.half[0] + gx * s, back = -rand(0.2, 1), side = rand(-0.4, 0.4);
    FX.smoke.spawn(bx, V.y + 0.25, bz, gx * back + gz * side, rand(0.3, 0.8), gz * back + gx * side, rand(1.2, 2.2), 0.5, rand(1.8, 2.8), 0.62, 0.55, 0.45, 0.22, 0, -0.05, 0.8, rand(-0.5, 0.5));
  }
  if (V.v > 1.5) for (const e of entities) { // run over
    const dx = e.pos.x - V.x, dz = e.pos.z - V.z;
    if (!e.alive || e.off || e.squad === 'w' || efcVehSpares(e) || Math.abs(dx * gz - dz * gx) > V.K.half[1] + 0.35 || Math.abs(e.pos.y - V.y) > 1.6) continue;
    const f = dx * gx + dz * gz; if (f < 0 || f > V.K.half[0] + 0.6) continue;
    applyDamage(e, 400 * dt * V.v, efcVehGunner(V), V.K.name, false, new V3(gx, 0.2, gz), new V3(V.x, V.y + 1, V.z));
  }
}

/* ---------- Gunner ---------- */
/* Whoever is blamed for its fire: a living Warden, else any (a soldier must own damage) */
function efcVehGunner() { return efcEscOwner() || entities.find((e) => !e.isPlayer) || PL.ent; }
function efcVehFoe(e) { return e.alive && !e.off && !e.out && e.squad !== 'w' && e.squad !== 's' && !efcCall('dev:ignorePlayer', e); }
/* A player it takes for one of the townspeople (99d) or a developer's ghost: neither shot at nor run over */
function efcVehSpares(e) { return e.isPlayer && e.alive && !e.off && !e.out && !efcVehFoe(e); }
const _vehA = new V3(), _vehB = new V3();
/* Runs a ray test as if this vehicle's own hull were not there */
function efcVehThrough(V, test) { const b = V && V.box, top = b && b.y1; if (b) b.y1 = b.y0; try { return test(); } finally { if (b) b.y1 = top; } }
/* Sight from the turret (the roof without one), past its own hull */
function efcVehSees(V, p) {
  const t = V.K.turretAt; if (t) _vehA.set(V.x + V.ux * t[2], V.y + t[1] + V.K.gunY + 0.35, V.z + V.uz * t[2]); else _vehA.set(V.x, V.y + V.K.h, V.z);
  return !smokeBlocks(_vehA, p) && efcVehThrough(V, () => lineClear(_vehA, p));
}
function efcVehLook(V, e) {
  if (hyp(e.pos.x - V.x, e.pos.z - V.z) > (V.range || V.K.gun.range)) return false;
  return efcVehSees(V, entChest(e, _vehB)) || efcVehSees(V, entHead(e, _vehB));
}
function efcVehTarget(V, dt) {
  const lv = efcVehLv();
  if (V.tgt && !efcVehFoe(V.tgt)) { V.tgt = null; V.seen = 0; V.lost = 99; }
  if (V.tgt && efcVehLook(V, V.tgt)) { V.lost = 0; V.seen += dt; entChest(V.tgt, V.aim); return; }
  V.lost += dt;
  if (V.tgt && V.lost < 3.5) return; // keeps its gun on the last place it saw him
  let best = null, bd = 1e9;
  for (const e of entities) { if (!efcVehFoe(e)) continue; const d = hyp(e.pos.x - V.x, e.pos.z - V.z) * (e.isPlayer ? 0.8 : 1); if (d < bd && efcVehLook(V, e)) { bd = d; best = e; } }
  if (best !== V.tgt) V.seen = -V.K.gun.see * (EFC_VEH_LEVEL.see[lv] - 1); // slower to notice on the easier presets
  V.tgt = best; if (best) { V.lost = 0; entChest(best, V.aim); }
}
function efcVehFight(V, dt) {
  const g = V.K.gun; if (!g) return;
  V.rec = damp(V.rec, 0, 9, dt); V.gun.children[0].position.z = -V.rec * 0.16;
  const now = MATCH.time; if (V.hold || now < V.dazed) return;
  if ((V.lookT = (V.lookT || 0) + dt) >= 0.12) { efcVehTarget(V, V.lookT); V.lookT = 0; }
  if (!V.tgt || V.seen < g.see * 0.5) { V.onT = 0; V.burst = 0; if (!V.tgt) efcVehTurn(V, 0, 0, g.slew * 0.35, dt); return; }
  // where the barrel should point, in the hull's frame
  _vehA.set(V.x + V.ux * V.K.turretAt[2], V.y + V.K.turretAt[1] + V.K.gunY, V.z + V.uz * V.K.turretAt[2]);
  const dx = V.aim.x - _vehA.x, dy = V.aim.y - _vehA.y, dz = V.aim.z - _vehA.z, yaw = Math.atan2(dx, dz) - V.root.rotation.y, pitch = clamp(Math.atan2(dy, hyp(dx, dz)), -0.35, 0.8);
  const off = efcVehTurn(V, yaw, pitch, g.slew, dt);
  if (V.seen < g.see || off > 0.03) { if (off > 0.12) { V.onT = 0; V.burst = 0; } return; }
  if (V.onT === 0) { V.fireAt = now + g.settle; sfxAt('m_servo', _vehA, 1.1, { ref: 14 }); } // on target: the short wait before the burst is the warning
  V.onT += dt;
  if (now < V.fireAt) return;
  if (V.lost > 0.6 && V.burst <= 0) return; // no new burst at a place nobody is seen in
  if (V.burst <= 0) V.burst = Math.round(rand(g.burst[0], g.burst[1]));
  efcVehShot(V); V.burst--;
  V.fireAt = V.burst > 0 ? now + 60 / g.rpm : now + rand(g.pause[0], g.pause[1]);
}
/* Turns the turret towards yaw and pitch at slew rad/s; returns how far off it still is */
function efcVehTurn(V, yaw, pitch, slew, dt) {
  const d = angDiff(V.yaw, yaw), s = slew * dt, p = pitch - V.pitch;
  V.yaw += clamp(d, -s, s); V.pitch += clamp(p, -s * 0.8, s * 0.8);
  V.turret.rotation.y = V.yaw; V.gun.rotation.x = -V.pitch;
  return Math.max(Math.abs(angDiff(V.yaw, yaw)), Math.abs(pitch - V.pitch));
}
function efcVehThump(m) { if (AU.ready) { const o = auOut(m, 0.5, 1.6, 0.8, 9, AU.wpn), t = AU.ctx.currentTime; tn(o, t, 0.22, 95, 34, 'sine', 0.9); nz(o, t, 0.1, 'lowpass', 1400, 200, 0.8, 0.7); } } // the 30 mm's thump under the recorded shot
function efcVehShot(V) {
  const g = V.K.gun, lv = efcVehLv(), m = efcVehMuzzle(V, new V3());
  const dir = V.aim.clone().sub(m).normalize(), sp = g.spread * EFC_VEH_LEVEL.spread[lv] * (V.lost > 0 ? 1.8 : 1);
  dir.copy(coneDir(dir, sp));
  V.rec = 1; V.shots++;
  muzzleWorldFx(m, dir, false, g.speed ? 2.6 : 1.2); flashLight(m, g.speed ? 9 : 3, g.speed ? 18 : 9, 0.06); sfxGun(g.sound, m);
  if (g.speed) efcVehThump(m);
  soundEvents.push({ pos: m.clone(), team: 1, squad: 'w', who: efcVehGunner(V), t: MATCH.time, loud: true }); if (soundEvents.length > 60) soundEvents.shift();
  if (EFC_VEH.log) EFC_VEH.log.push({ k: 'shot', kind: V.kind, t: +MATCH.time.toFixed(2) });
  if (g.speed) { efcVehShell(V, m, dir); return; }
  const hit = efcVehRay(V, m, dir, g.range); FX.tracers.add(m, hit.p, undefined, efcVehGunner(V));
  if (hit.e) { bloodFx(hit.p, dir, false); applyDamage(hit.e, g.dmg * EFC_VEH_LEVEL.dmg[lv], efcVehGunner(V), g.name, false, dir, m); }
  else if (hit.w) impactFx(hit.p, new V3(hit.w.nx || 0, hit.w.ny || 0, hit.w.nz || 0), hit.w.m);
}
/* First thing on a line: a soldier who is not the Occupier's (a body-sized cylinder), else the world. No V: a rocket, which meets anybody but `skip` */
function efcVehRay(V, o, d, max, skip) {
  const r = efcVehThrough(V, () => rayWorld(o.x, o.y, o.z, d.x, d.y, d.z, max)), w = r ? { t: r.t, nx: r.nx, ny: r.ny, nz: r.nz, m: r.m } : null;
  let t = w ? w.t : max, e = null;
  for (const q of entities) {
    if (!q.alive || q.off || q.out || q === skip || (V && !efcVehFoe(q))) continue;
    const c = entChest(q, _vehB), k = clamp((c.x - o.x) * d.x + (c.y - o.y) * d.y + (c.z - o.z) * d.z, 0, t);
    if (k >= t || k <= 0) continue;
    const ex = o.x + d.x * k - c.x, ey = o.y + d.y * k - c.y, ez = o.z + d.z * k - c.z;
    if (hyp(ex, ez) < 0.34 && ey > -0.95 && ey < 0.5) { t = k; e = q; }
  }
  return { t, e, w: e ? null : w, p: new V3(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t) };
}

/* ---------- 30 mm shells: seen in flight, they burst where they land ---------- */
let efcVehShellGeo = null, efcVehShellMat = null;
function efcVehShellKit() {
  if (!efcVehShellGeo) { efcVehShellGeo = new THREE.BoxGeometry(0.07, 0.07, 1.6); efcVehShellMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.5, 0.45) }); }
  return [efcVehShellGeo, efcVehShellMat];
}
function efcVehShell(V, p, dir) {
  efcVehShellKit();
  const mesh = new THREE.Mesh(efcVehShellGeo, efcVehShellMat); mesh.name = 'shell'; mesh.position.copy(p); mesh.lookAt(p.clone().add(dir)); scene.add(mesh);
  EFC_VEH.shells.push({ V, p: p.clone(), dir: dir.clone(), left: V.K.gun.range * 1.3, mesh });
}
function efcVehShellsTick(dt) {
  const L = EFC_VEH.shells;
  for (let i = L.length - 1; i >= 0; i--) {
    const s = L[i], step = Math.min(s.left, s.V.K.gun.speed * dt), h = efcVehRay(s.V, s.p, s.dir, step);
    s.left -= step;
    if (h.e || h.w) { efcVehBurst(s.V, h); scene.remove(s.mesh); L.splice(i, 1); continue; }
    s.p.copy(h.p); s.mesh.position.copy(s.p);
    if (s.left <= 0) { scene.remove(s.mesh); L.splice(i, 1); }
  }
}
function efcVehBurst(V, h) {
  const g = V.K.gun, lv = efcVehLv(), k = EFC_VEH_LEVEL.dmg[lv], who = efcVehGunner(V), from = new V3(V.x, V.y + 2, V.z), p = h.p;
  explosionFx(p, 0.34); sfxExplosion(p, 0.45);
  const dc = p.distanceTo(camera.position); PL.shake = Math.max(PL.shake, clamp(1 - dc / 14, 0, 1) * 0.7);
  if (EFC_VEH.log) EFC_VEH.log.push({ k: 'burst', hit: !!h.e, p: p.toArray().map((v) => +v.toFixed(1)), t: +MATCH.time.toFixed(2) });
  const c = h.w ? new V3(p.x + (h.w.nx || 0) * 0.15, p.y + (h.w.ny || 0) * 0.15 + 0.1, p.z + (h.w.nz || 0) * 0.15) : p;
  for (const e of entities) {
    if (!efcVehFoe(e)) continue;
    let dmg = e === h.e ? g.dmg : 0; const ch = entChest(e, new V3()), d = ch.distanceTo(c);
    if (!dmg) { if (d > g.blast || !lineClear(c, ch)) continue; dmg = g.splash * (1 - d / g.blast) + 8; }
    applyDamage(e, dmg * k, who, g.name, false, ch.clone().sub(from).normalize(), from);
  }
}

/* ---------- Damage ---------- */
/* A rocket at p flying along dir, or (no dir) damage from a blast. Returns { V, dmg, killed } */
function efcVehHit(V, dmg, who, side) {
  if (!V.alive || !(dmg > 0)) return { V, dmg: 0, killed: false };
  V.hp -= dmg; efcEmit('vehicle:hit', V, dmg, who, side || '');
  if (V.hp <= 0) { efcVehKill(V, who); return { V, dmg, killed: true }; }
  if (V.tgt === null && who && efcVehFoe(who)) { V.tgt = who; V.seen = V.K.gun ? V.K.gun.see * 0.6 : 0; V.lost = 0.1; entChest(who, V.aim); } // it knows where that came from
  return { V, dmg, killed: false };
}
function efcVehRocket(V, dir, who, k = 1) { // k: a stronger warhead than the RPG's (98g)
  const along = dir.x * V.ux + dir.z * V.uz, side = Math.abs(dir.x * V.uz - dir.z * V.ux) > Math.abs(along) ? 'side' : along < 0 ? 'front' : 'rear';
  return Object.assign(efcVehHit(V, EFC_VEH_ROCKET[side] * k, who, side), { side });
}
function efcVehKill(V, who) {
  if (!V.alive) return;
  V.alive = false; V.hp = 0; V.want = 0; V.tgt = null; V.burst = 0;
  V.intact.visible = false; V.wreck.visible = true;
  const G = efcVehGeo(V.kind); for (const a of V.axles) { a.geometry = G.axleW; a.position.y = V.K.wheelR - 0.14; }
  const p = new V3(V.x, V.y + 1.4, V.z); explosionFx(p, 2.2); sfxExplosion(p, 1.5);
  const dc = p.distanceTo(camera.position); PL.shake = Math.max(PL.shake, clamp(1 - dc / 70, 0, 1) * 1.8);
  if (V.turret) V.fly = { t: 0, v: new V3(rand(-1.2, 1.2), rand(7, 9), rand(-2.2, 2.2)), w: new V3(rand(-2.5, 2.5), rand(-2, 2), rand(-2.5, 2.5)) }; // the turret goes up
  V.cookAt = MATCH.time + rand(1.6, 2.6); V.burnT = 45; efcVehSound(V, false); efcVehPlace(V, true);
  for (const e of entities) { // whoever stood beside it
    if (!e.alive || e.off || (e.isPlayer && who === e)) continue;
    const d = hyp(e.pos.x - V.x, e.pos.z - V.z) - V.K.half[1]; if (d > 4.5) continue;
    const dir = new V3(e.pos.x - V.x, 1.2, e.pos.z - V.z).normalize(); e.lastForce = { dir, mag: 13, lift: 9, part: 'body', radial: true };
    applyDamage(e, 150 * (1 - Math.max(0, d) / 4.5) + 15, who || efcVehGunner(V), V.K.name, false, dir);
  }
  if (V.K.onKill) V.K.onKill(V, who);
  efcEmit('vehicle:dead', V, who);
}
/* Every other blast (grenades, mortars) hurts vehicles a little; the rocket (97b) and the charges (97c) do their own */
const EFC_VEH_BLAST = { skip: false, k: 0.3 };
const efcVehExplodeBase = explode;
// eslint-disable-next-line no-global-assign
explode = function (p, owner, weaponName, radius, maxDmg, life, roofK) {
  efcVehExplodeBase(p, owner, weaponName, radius, maxDmg, life, roofK);
  if (EFC_VEH_BLAST.skip || !EFC_VEH.list.length || (owner && owner.squad === 'w')) return;
  for (const V of EFC_VEH.list.slice()) {
    const d = efcVehGap(V, p); if (d < radius) efcVehHit(V, maxDmg * EFC_VEH_BLAST.k * (1 - d / radius), owner, 'blast');
  }
};
/* A Molotov that breaks on a hull, or right beside it: the flames ride along, and its gunner sees nothing until they are out */
efcOn('molotov:burst', (p, who) => {
  if (who && who.squad === 'w') return;
  for (const V of EFC_VEH.list) {
    if (!V.alive || !V.root.visible || efcVehGap(V, p) > EFC_VEH_FIRE.at || p.y > V.y + V.K.h + 1) continue;
    V.fires.push({ f: EFC_MOLOTOV.fires.at(-1), who, x: V.x, z: V.z, t: 0 });
    if (who === PL.ent && V.K.gun) hudMsg('Its gunner is blind while it burns', 'ally', 2.5);
  }
});
function efcVehFireTick(V, dt) {
  if (!V.fires.length) return;
  V.fires = V.fires.filter((q) => EFC_MOLOTOV.fires.includes(q.f));
  for (const q of V.fires) {
    if (V.x !== q.x || V.z !== q.z) { q.f.p.x += V.x - q.x; q.f.p.z += V.z - q.z; if (q.f.g) q.f.g.position.copy(q.f.p); q.x = V.x; q.z = V.z; }
    if ((q.t += dt) < EFC_VEH_FIRE.tick) continue;
    efcVehHit(V, V.K.hp * EFC_VEH_FIRE.share * q.t / EFC_MOLOTOV.life, q.who, 'fire'); q.t = 0; if (!V.alive) return;
  }
  if (V.fires.length) { V.tgt = null; V.seen = 0; V.lost = 99; V.burst = 0; V.lookT = 0; }
}
/* Level distance from a point to its hull */
function efcVehGap(V, p) { const b = V.box; return Math.hypot(Math.max(0, b.x0 - p.x, p.x - b.x1), Math.max(0, b.z0 - p.z, p.z - b.z1)); }
/* The vehicle whose box a point touches (a rocket's end) */
function efcVehAt(p, pad = 0.12) { return EFC_VEH.list.find((V) => { const b = V.box; return p.x > b.x0 - pad && p.x < b.x1 + pad && p.y > b.y0 - pad && p.y < b.y1 + pad && p.z > b.z0 - pad && p.z < b.z1 + pad; }) || null; }

/* ---------- Wreck: fire, smoke, the thrown turret, a second explosion ---------- */
function efcVehBurn(V, dt) {
  if (V.cookAt && MATCH.time >= V.cookAt) { V.cookAt = 0; const q = new V3(V.x - V.ux * 0.8, V.y + 2, V.z - V.uz * 0.8 + 0.3); explosionFx(q, 1.2); sfxExplosion(q, 0.9); }
  if (V.fly) {
    const F = V.fly, T = V.turret; F.v.y -= 9.8 * dt; T.position.addScaledVector(F.v, dt); T.rotation.x += F.w.x * dt; T.rotation.z += F.w.z * dt; T.rotation.y += F.w.y * dt;
    if (F.v.y < 0 && (Math.abs(T.position.x) > V.K.half[1] ? T.position.y < 0.35 : T.position.y < V.K.h - 0.1)) { V.fly = null; sfxAt('m_fall', new V3(V.x, V.y + 1, V.z), 0.8, { ref: 12 }); }
  }
  if ((V.burnT -= dt) <= 0) return;
  if ((V.dust -= dt) > 0) return; V.dust = 0.1;
  const a = rand(-1.6, 1.6), b = rand(-0.7, 0.7), x = V.x + a * V.ux + b * V.uz, z = V.z + a * V.uz + b * V.ux, y = V.y + V.K.h - 0.5;
  FX.add.spawn(x, y, z, rand(-0.2, 0.2), rand(1.2, 2.6), rand(-0.2, 0.2), rand(0.35, 0.7), rand(0.5, 0.9), 0.2, 1.7, 0.65, 0.14, 0.6, 0, -1.5, 1, rand(-2, 2));
  FX.smoke.spawn(x, y + 0.7, z, rand(0, 0.6), rand(1.6, 3), rand(-0.3, 0.3), rand(2.6, 4.2), 0.8, rand(2.8, 4.2), 0.07, 0.065, 0.06, 0.55, 0, -0.25, 0.5, rand(-0.6, 0.6));
}

/* ---------- Engine sound: a low diesel drone, no file ---------- */
function efcVehSound(V, on) {
  if (!on) { const S = V.snd; V.snd = null; if (S) { try { S.g.gain.setTargetAtTime(0.0001, AU.ctx.currentTime, 0.25); for (const o of S.o) o.stop(AU.ctx.currentTime + 1.5); } catch (e) { /* already stopped */ } } return; }
  if (!AU.ready || !AU.ctx) return;
  if (!V.snd) {
    const ctx = AU.ctx, g = ctx.createGain(), lp = ctx.createBiquadFilter(), pan = ctx.createPanner(), o = [ctx.createOscillator(), ctx.createOscillator()], am = ctx.createOscillator(), ag = ctx.createGain(), mix = ctx.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 260; pan.panningModel = 'equalpower'; pan.distanceModel = 'inverse'; pan.refDistance = 9; pan.rolloffFactor = 1.1; pan.maxDistance = 300;
    o[0].type = 'sawtooth'; o[1].type = 'square'; o[1].detune.value = 14; g.gain.value = 0.0001; mix.gain.value = 0.7; am.type = 'sine'; ag.gain.value = 0.3;
    for (const q of o) { q.connect(mix); q.start(); } am.connect(ag); ag.connect(mix.gain); am.start(); mix.connect(lp); lp.connect(g); g.connect(pan); pan.connect(AU.bus);
    V.snd = { g, pan, lp, o: o.concat(am) };
  }
  const S = V.snd, t = AU.ctx.currentTime, r = V.v / 8, hz = 34 + r * 26 + (V.id % 3) * 2;
  S.o[0].frequency.setTargetAtTime(hz, t, 0.15); S.o[1].frequency.setTargetAtTime(hz / 2, t, 0.15); S.o[2].frequency.setTargetAtTime(hz / 3, t, 0.15); S.lp.frequency.setTargetAtTime(220 + r * 240, t, 0.2);
  S.g.gain.setTargetAtTime(0.2 + 0.25 * r, t, 0.2);
  if (S.pan.positionX) { S.pan.positionX.value = V.x; S.pan.positionY.value = V.y + 1; S.pan.positionZ.value = V.z; } else S.pan.setPosition(V.x, V.y + 1, V.z);
}

/* ---------- Every logic step ---------- */
function efcVehTick(dt) {
  if (!EFC_VEH.list.length) return;
  for (const V of EFC_VEH.list) { efcVehDrive(V, dt); if (V.alive) { if (V.root.visible) efcVehSound(V, true); efcVehFireTick(V, dt); } if (V.alive) efcVehFight(V, dt); else efcVehBurn(V, dt); if (V.K.onTick) V.K.onTick(V, dt); }
  efcVehShellsTick(dt);
}
efcOn('tick', efcVehTick);
for (const ev of ['match:left', 'raid:over']) efcOn(ev, () => { for (const V of EFC_VEH.list) efcVehSound(V, false); });

/* Everything a raid with vehicles brings in after the raid has begun, prepared on the loading screen (efcRaidWarm, 89f): both looks of every
   vehicle, the shell. The raid uses these same cached geometries and materials. */
if (typeof efcRaidWarm === 'function') efcRaidWarm((W) => {
  if (!W.vehicles) return;
  for (const kind of ['mrap', 'truck', ...EFC_VEH_APCS]) { const K = EFC_VEH_KINDS[kind], mat = K.material ? K.material() : efcLmMaterial(); if (mat) for (const g of Object.values(efcVehGeo(kind))) if (g) W.mesh(g, mat); }
  W.mesh(...efcVehShellKit());
});
