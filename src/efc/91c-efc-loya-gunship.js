/* S47 Occupier gunship prop (LoYa, Vincent 11 Dec): the engine's attack helicopter (08d-heli.js) now and then flies over a raid, and a burnt-out wreck of one lies on every raid map as set dressing. No combat: it never shoots, never takes hits, has no hit points. */

/* Port, never reinvent: the model is the engine's own (makeHeliMesh, heliGeometry: low-poly Cobra-like hull, five draw calls), and the
   rotor sound its own (heliSoundStart). This file only adds a straight pass across the map and a wreck built from the same parts.
   chance: share of raids that get a fly-over; window: earliest raid second and latest share of the raid length; alt: height above
   the ground under the pass; clearY: least height over any hill on the way; speed m/s; far: half the path length; pass: most lateral offset from the player (it should be seen);
   force: tests and the dev menu ('now' flies at once, a number of raid seconds fixes the time, false never flies). Wreck: a fixed spot
   per map (EFC_GUNSHIP_WRECKS, chosen by eye), else the first clear, flat, out-of-the-way spot of a seeded search (clear: the open
   half-side round its middle; keep: metres from inserts and extracts, less on a small map). */
const EFC_GUNSHIP = {
  chance: 0.2, window: [90, 0.6], alt: 36, clearY: 15, speed: 46, far: 260, pass: 40, force: null,
  wreck: true, clear: 3.2, keep: 24,
  at: -1, fly: null, wreckObj: null, mats: null, props: null,
};
/* Hand-placed wrecks (x, z, yaw in radians); a map not listed searches its own spot */
const EFC_GUNSHIP_WRECKS = {
  claudov: null,
  simoun: null,
  // Yantov districts too tight for the search's margins: placed by eye; a flood fill from an insert showed no ground cut off (21 Dec)
  meltem: { x: -20, z: 1, yaw: Math.PI }, // Old Town: the middle of the quay, before the pier
  givre: { x: 5, z: -41, yaw: Math.PI / 4 }, // Central Station: the north yard
  lotissement: { x: -9, z: 0, yaw: 1.5 * Math.PI }, // Suburbs: across the main street
  sable: { x: -30, z: -21, yaw: 0 }, // Outskirts: along the north half of Long street, a way past on both sides
};

/* ---------- Fly-over ---------- */
function efcGunshipSchedule() {
  const G = EFC_GUNSHIP; G.at = -1;
  if (G.force === false) return;
  const len = Math.max(0, EFC_RAID.len || 0), lo = G.window[0], hi = Math.max(lo + 1, len * G.window[1]);
  if (G.force === 'now') G.at = 0;
  else if (typeof G.force === 'number') G.at = G.force;
  else if (Math.random() < G.chance) G.at = lo + Math.random() * (hi - lo);
}
function efcGunshipStart() {
  const G = EFC_GUNSHIP; G.at = -1;
  if (G.fly || typeof makeHeliMesh !== 'function' || !PL || !PL.ent) return null;
  const p = PL.ent.pos, a = Math.random() * TAU, dx = Math.sin(a), dz = Math.cos(a), off = (Math.random() * 2 - 1) * G.pass;
  const cx = p.x - dz * off, cz = p.z + dx * off; // the line passes `off` metres to one side of the player
  const g0 = RELIEF.on ? reliefAt(cx, cz) : 0;
  const h = { team: PL.ent.team ^ 1, state: 'fly', t: 0, len: (2 * G.far) / G.speed, mesh: makeHeliMesh(),
    from: new V3(cx - dx * G.far, g0 + G.alt, cz - dz * G.far), dir: new V3(dx, 0, dz), pos: new V3(), yaw: Math.atan2(-dx, -dz), sway: Math.random() * TAU };
  h.mesh.name = 'gunship fly-over';
  efcGunshipPose(h, 0);
  h.snd = typeof heliSoundStart === 'function' ? heliSoundStart(h) : null;
  G.fly = h;
  return h;
}
/* Metres to climb at each quarter second of the pass, so the hills below stay EFC_GUNSHIP.clearY m under it: the highest need within 1.5 s
   either way, smoothed over 1 s, which starts the climb early and never cuts a crest (the hills round a country map stand over the pass) */
function efcGunshipClimb(h) {
  const G = EFC_GUNSHIP, n = Math.ceil(h.len * 4) + 2, need = [], out = [];
  const ground = (x, z) => (RELIEF.on ? (RELIEF.fn && hyp(x, z) > 90 ? RELIEF.fn(x, z) : reliefAt(x, z)) : 0);
  for (let i = -10; i < n + 10; i++) { const d = (i / 4) * G.speed; need.push(Math.max(0, ground(h.from.x + h.dir.x * d, h.from.z + h.dir.z * d) + G.clearY - h.from.y)); }
  const top = need.map((_, i) => Math.max(...need.slice(Math.max(0, i - 6), i + 7)));
  for (let i = 0; i < n; i++) { let s = 0; for (let k = -4; k <= 4; k++) s += top[i + 10 + k]; out.push(s / 9); }
  return out;
}
function efcGunshipPose(h, dt) {
  h.t += dt;
  h.pos.copy(h.from).addScaledVector(h.dir, h.t * EFC_GUNSHIP.speed);
  const C = h.climb || (h.climb = efcGunshipClimb(h)), q = clamp(h.t * 4, 0, C.length - 1.001), i = Math.floor(q);
  h.pos.y += Math.sin(h.t * 0.7 + h.sway) * 0.6 + lerp(C[i], C[i + 1], q - i);
  // nose down in fast forward flight, a slow lazy roll
  h.mesh.position.copy(h.pos);
  h.mesh.rotation.set(-0.14 + Math.atan((C[i + 1] - C[i]) * 4 / EFC_GUNSHIP.speed) * 0.6, h.yaw, Math.sin(h.t * 0.45 + h.sway) * 0.06, 'YXZ');
  const U = h.mesh.userData;
  if (U.rotor) U.rotor.rotation.y += dt * 32;
  if (U.trot) U.trot.rotation.x += dt * 70;
}
function efcGunshipStop() {
  const G = EFC_GUNSHIP, h = G.fly; G.fly = null;
  if (!h) return;
  if (h.snd && typeof heliSoundStop === 'function') heliSoundStop(h);
  scene.remove(h.mesh); // the geometry and materials are the engine's shared ones (KS.hgeo): never disposed here
}
function efcGunshipTick(dt) {
  const G = EFC_GUNSHIP;
  if (G.at >= 0 && !G.fly && efcRaidTime() >= G.at) efcGunshipStart();
  const h = G.fly; if (!h) return;
  efcGunshipPose(h, dt);
  if (h.snd && typeof heliSoundUpdate === 'function') heliSoundUpdate(h);
  if (h.t >= h.len) efcGunshipStop();
}

/* ---------- Wreck ---------- */
function efcGunshipMats() {
  const G = EFC_GUNSHIP; if (G.mats) return G.mats;
  const H = heliGeometry();
  // the camo hull, burnt: soot-dark, matt (the model's own picture, 97o, is darker to begin with); the dark parts rustier; the canopy smoked and dull
  G.mats = {
    body: csmMaterial(new THREE.MeshStandardMaterial({ color: H.low ? 0xbdb29d : 0x6a6356, map: H.body.map, vertexColors: true, roughness: 0.9, metalness: 0.08 })),
    dark: csmMaterial(new THREE.MeshStandardMaterial({ color: 0x2b2622, roughness: 0.8, metalness: 0.3 })),
    glass: csmMaterial(new THREE.MeshStandardMaterial({ color: 0x15181a, roughness: 0.45, metalness: 0.5 })),
    soot: new THREE.MeshStandardMaterial({ color: 0x1a1715, roughness: 1, metalness: 0, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    box: new THREE.BoxGeometry(1, 1, 1), disc: new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2),
  };
  return G.mats;
}
function efcGunshipRng(seed) { let s = (seed >>> 0) || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0) / 4294967296; }
function efcGunshipGround(x, z) { return RELIEF.on ? reliefAt(x, z) : 0; }
/* Positions of every prop instance on the map, by 4 m cell (built once per wreck search) */
function efcGunshipProps() {
  const G = EFC_GUNSHIP; if (G.props) return G.props;
  const C = new Map(), m = new THREE.Matrix4(), v = new V3();
  scene.traverse((o) => {
    if (!o.isInstancedMesh || !/^prop:/.test(o.name || '')) return;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m); v.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
      const key = Math.floor(v.x / 4) * 1000 + Math.floor(v.z / 4); let L = C.get(key); if (!L) C.set(key, L = []); L.push(v.x, v.z);
    }
  });
  return (G.props = C);
}
/* Is the square of half-side r round (x, z) open ground: no wall, crate, prop or roof in it (floors and kerbs are fine), no water, pool or hole? */
function efcGunshipClear(x, z, r) {
  const g = efcGunshipGround(x, z), arr = queryBoxes(x - r, z - r, x + r, z + r);
  for (let k = 0; k < arr.length; k++) {
    const b = arr[k]; // the 4 m hash cells give boxes near the square too: only those inside it count
    if (b.ray || b.x1 < x - r || b.x0 > x + r || b.z1 < z - r || b.z0 > z + r) continue;
    if (b.y1 > g + 0.25 && b.y0 < g + 6) return false;
  }
  // props that move when hit (sandbags, chairs, stalls, barrels: 02k-dynprops.js) are not in the collision hash: their instances
  const C = efcGunshipProps();
  for (let cx = Math.floor((x - r) / 4); cx <= Math.floor((x + r) / 4); cx++) for (let cz = Math.floor((z - r) / 4); cz <= Math.floor((z + r) / 4); cz++) {
    const L = C.get(cx * 1000 + cz); if (!L) continue;
    for (let k = 0; k < L.length; k += 2) if (Math.abs(L[k] - x) < r + 0.4 && Math.abs(L[k + 1] - z) < r + 0.4) return false;
  }
  for (const [ox, oz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
    const px = x + ox, pz = z + oz;
    if ((WATER.on && waterAt(px, pz)) || (POOLS.length && poolAt(px, pz)) || (HOLES.length && holeAt(px, pz))) return false;
  }
  return true;
}
/* Is (x, z, yaw) a place for the wreck: the hull's length (nose -5 m to fin +7.5 m along yaw) on open, flat enough ground, the debris
   ring clear round the middle, away from inserts and extracts (less on a small map), loot and guard posts? */
function efcGunshipSpotOk(x, z, yaw, md, keep) {
  const G = EFC_GUNSHIP, dx = -Math.sin(yaw), dz = -Math.cos(yaw); // the nose's direction
  if (!efcGunshipClear(x, z, G.clear)) return false;
  for (let t = -7.5; t <= 5.01; t += 2.5) if (!efcGunshipClear(x + dx * t, z + dz * t, 2.4)) return false;
  if (RELIEF.on) {
    let lo = 1e9, hi = -1e9;
    for (let t = -7.5; t <= 5.01; t += 2.5) { const y = reliefAt(x + dx * t, z + dz * t); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    if (hi - lo > 1.6) return false;
  }
  const far = (L, d) => !Array.isArray(L) || L.every((q) => !q || typeof q.x !== 'number' || Math.hypot(q.x - x, q.z - z) >= d + (q.r || 0));
  return far(md && md.inserts, keep) && far(md && md.extracts, keep) && far(md && md.containers, 7) && far(md && md.guards, 6);
}
function efcGunshipFindSpot() {
  const id = MAPL.id, fixed = EFC_GUNSHIP_WRECKS[id];
  if (fixed) return fixed;
  const def = MAP_DEFS[id] || {}, B = def.bounds || { x0: -40, x1: 40, z0: -40, z1: 40 }, md = efcCall('map:data');
  const rnd = efcGunshipRng(efcStrHash('gunship|' + id)), m = 8, keep = Math.min(EFC_GUNSHIP.keep, 0.14 * Math.min(B.x1 - B.x0, B.z1 - B.z0));
  for (let k = 0; k < 1500; k++) {
    const x = B.x0 + m + rnd() * (B.x1 - B.x0 - 2 * m), z = B.z0 + m + rnd() * (B.z1 - B.z0 - 2 * m), yaw = rnd() * TAU;
    for (let j = 0; j < 4; j++) if (efcGunshipSpotOk(x, z, yaw + j * Math.PI / 4, md, keep)) return { x, z, yaw: yaw + j * Math.PI / 4 };
  }
  // a tight map (the Outskirts' alleys): every 1.5 m, eight headings
  for (let x = B.x0 + m; x < B.x1 - m; x += 1.5) for (let z = B.z0 + m; z < B.z1 - m; z += 1.5)
    for (let j = 0; j < 8; j++) if (efcGunshipSpotOk(x, z, j * Math.PI / 4, md, keep)) return { x, z, yaw: j * Math.PI / 4 };
  return null;
}
/* The wreck: the hull rolled onto its left side, nose dug in, rotor hub with one blade bent into the ground and one snapped, a thrown
   blade, panels and a soot scar round it. One group, a few collision boxes along the hull (you can take cover behind it and climb it). */
function efcGunshipWreck(spot) {
  const H = heliGeometry(), M = efcGunshipMats(), W = new THREE.Group(), hull = new THREE.Group(), rnd = efcGunshipRng(efcStrHash('wreck|' + MAPL.id));
  W.name = 'gunship wreck';
  const mesh = (geo, mat, parent, shadow = true) => { const o = new THREE.Mesh(geo, mat); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o; };
  mesh(H.gBody, M.body, hull); mesh(H.gDark, M.dark, hull); mesh(H.gGlass, M.glass, hull);
  // rotor: the hub, one blade drooping down past the hull side, one snapped short
  const rotor = new THREE.Group(); rotor.position.set(0, HELI_ROTOR.y, 0); rotor.rotation.y = 0.5; hull.add(rotor);
  const blade = (len, x, rz, ry = 0) => { const b = mesh(M.box, M.dark, rotor); b.scale.set(len, 0.035, 0.36); b.position.set(x, 0, 0); b.rotation.set(0, ry, rz); return b; };
  blade(0.6, 0, 0); blade(3.6, 1.75, 0.3, 0.05); blade(1.3, -0.75, -0.12, -0.2);
  // lying on its left side (roll), nose down (pitch), then lifted so the lowest point sits just under the ground
  hull.rotation.set(-0.16, 0, 1.25, 'YXZ');
  W.add(hull);
  W.position.set(spot.x, 0, spot.z); W.rotation.y = spot.yaw || 0;
  W.updateMatrixWorld(true);
  // the lowest point of the fuselage itself (engine meshes free their vertex arrays once drawn, so no bounding box from them): the skid
  // and stub wing on the low side are crushed into the ground
  const g0 = efcGunshipGround(spot.x, spot.z), q = new V3();
  let low = 1e9;
  for (const sx of [-1, 1]) for (const p of H.low || [[0.55, 0.05, -3.0], [0.55, 0.05, 0.9], [0.5, -0.5, -1.0], [0.49, 1.3, -1.0], [0.49, 1.3, 1.5],
    [0.33, 0.48, 3.85], [0.3, 0.5, 5.9], [0.05, 0.05, -4.45]]) {
    q.set(p[0] * sx, p[1], p[2]).applyMatrix4(hull.matrixWorld); low = Math.min(low, q.y);
  }
  W.position.y = g0 - low - 0.2;
  // a thrown blade and torn panels round the hull; a soot scar under it
  const c = Math.cos(W.rotation.y), s = Math.sin(W.rotation.y);
  const local = (lx, lz) => [spot.x + lx * c + lz * s, spot.z - lx * s + lz * c];
  const piece = (lx, lz, w, h, d, mat) => {
    const [x, z] = local(lx, lz), o = mesh(M.box, mat, W);
    o.scale.set(w, h, d); o.position.set(lx, efcGunshipGround(x, z) - W.position.y + h * 0.3, lz);
    o.rotation.set((rnd() - 0.5) * 0.5, rnd() * TAU, (rnd() - 0.5) * 0.5);
    return o;
  };
  piece(-5.2, 2.5, 4.3, 0.04, 0.36, M.dark);
  for (let k = 0; k < 7; k++) { const a = rnd() * TAU, d = 3.2 + rnd() * 3.5; piece(Math.cos(a) * d, Math.sin(a) * d, 0.3 + rnd() * 0.7, 0.04 + rnd() * 0.05, 0.25 + rnd() * 0.6, rnd() < 0.6 ? M.body : M.dark); }
  const scar = mesh(M.disc, M.soot, W, false); scar.castShadow = false; scar.scale.set(3.4, 1, 5.2); scar.position.set(0, g0 - W.position.y + 0.04, 0.6);
  scene.add(W);
  W.updateMatrixWorld(true);
  // collisions: boxes along the hull as it lies (x, z beside its middle, half width, from and to above the ground there), from the nose to the raised
  // tail: one sees, shoots and crawls under that. Turned with the wreck, never wider than what is drawn (U22: they stood up to a metre outside it)
  const boxes = [];
  for (const [x, z, r, a, b] of [[-0.2, -4.6, 0.5, 0, 1.2], [0, -3.7, 0.7, 0, 1.9], [0, -2.6, 0.85, 0, 2.4], [0.1, -1.5, 0.9, 0, 3.2], [0.1, -0.4, 0.9, 0, 3.4], [-0.1, 0.7, 0.9, 0, 3.4], [-0.1, 1.7, 0.8, 0.5, 2.9],
    [-0.3, 2.7, 0.5, 1, 2.8], [-0.45, 3.6, 0.4, 1.5, 2.8], [-0.5, 4.4, 0.4, 1.4, 2.9], [-0.6, 5.3, 0.35, 1.5, 3.1]]) {
    const [px, pz] = local(x, z), box = { x0: px - r, x1: px + r, y0: a ? g0 + a : Math.min(g0, efcGunshipGround(px, pz)) - 0.2, y1: g0 + b, z0: pz - r, z1: pz + r, m: 'metal' };
    efcRuntimeBoxAdd('gunship-wreck:' + boxes.length, box); boxes.push(box);
  }
  return { group: W, boxes, spot };
}
function efcGunshipWreckClear() {
  const G = EFC_GUNSHIP, w = G.wreckObj; G.wreckObj = null;
  if (!w) return;
  scene.remove(w.group);
  w.group.traverse((o) => { if (o.name === 'joined shadow') o.geometry.dispose(); }); // its one-piece shadow is this wreck's own (89g); the hull's shapes are shared
  w.boxes.forEach((_, i) => efcRuntimeBoxRemove('gunship-wreck:' + i));
}
function efcGunshipPlace() {
  efcGunshipWreckClear();
  if (!EFC_GUNSHIP.wreck || typeof heliGeometry !== 'function' || !MAPL.id) return;
  EFC_GUNSHIP.props = null;
  const spot = efcGunshipFindSpot();
  EFC_GUNSHIP.props = null;
  if (spot) EFC_GUNSHIP.wreckObj = efcGunshipWreck(spot);
}

/* ---------- Wiring ---------- */
function efcGunshipReset() { efcGunshipStop(); EFC_GUNSHIP.at = -1; }
efcOn('raid:placed', () => {
  efcGunshipReset();
  if (typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active) { efcGunshipWreckClear(); return; } // the range: no wreck, no random pass (its test button calls one)
  efcGunshipPlace(); efcGunshipSchedule();
});
efcOn('tick', efcGunshipTick);
efcOn('raid:over', efcGunshipReset);
efcOn('match:left', () => { efcGunshipReset(); efcGunshipWreckClear(); });
efcProvide('gunship:state', () => {
  const G = EFC_GUNSHIP, h = G.fly, w = G.wreckObj;
  return { at: G.at, flying: !!h, pos: h ? h.pos.toArray() : null, wreck: w ? { x: w.spot.x, z: w.spot.z, boxes: w.boxes.length } : null };
});

/* ---------- Range test button (Vincent 16 Dec, "just as a test") ----------
   A yellow plate with a dark button on the range side of the back wall, east of the east reset button: F calls a fly-over at once
   (one at a time). Added to the range's own list of things under the crosshair from here, so the range files stay as they are. */
const EFC_GUNSHIP_BTN = { x: 6.1, y: 1.05, z: -3.0 }; // between the reset button and the corner (the side wall stands at 6.5), under the red button's words
function efcGunshipBtnTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#1c1f1b'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#e8e3d4'; g.font = '700 34px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('GUNSHIP', 128, 46); g.font = '600 24px Inter, system-ui, sans-serif'; g.fillStyle = 'rgba(232,227,212,.6)'; g.fillText('FLY-OVER TEST', 128, 88);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
function efcGunshipBtnBuild(grp) {
  try {
    const B = EFC_GUNSHIP_BTN, z = B.z + 0.02;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.03), new THREE.MeshStandardMaterial({ color: 0xc7a332, roughness: 0.7 }));
    plate.position.set(B.x, B.y, z); grp.add(plate);
    const knob = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.08), new THREE.MeshStandardMaterial({ color: 0x2b2e2a, roughness: 0.5, metalness: 0.3 }));
    knob.position.set(B.x, B.y, z + 0.05); grp.add(knob);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshStandardMaterial({ map: efcGunshipBtnTex(), roughness: 0.95 }));
    label.position.set(B.x, B.y + 0.42, z); grp.add(label);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.3), new THREE.MeshBasicMaterial());
    hit.position.set(B.x, B.y + 0.15, z + 0.1); hit.visible = false; grp.add(hit);
    const it = { kind: 'gunship', wkey: 'gunship', name: 'Gunship fly-over (test)', pistol: false, obj: plate, hit, meshes: [plate, knob, label] };
    hit.userData.gun = it; EFC_RANGE.guns.push(it);
  } catch (e) { console.error('[efc] range: no gunship button', e); }
}
function efcGunshipRangeCall() {
  if (EFC_GUNSHIP.fly) { if (typeof hudMsg === 'function') hudMsg('The gunship is already in the air', 'none', 1.8); return true; }
  const p = EFC_GUNSHIP.pass; EFC_GUNSHIP.pass = 15; // close by, so it is seen and heard
  efcGunshipStart(); EFC_GUNSHIP.pass = p;
  if (typeof sfxUi === 'function') sfxUi('click');
  return true;
}
if (typeof efcRangeGunsBuild === 'function') {
  const base = efcRangeGunsBuild;
  // eslint-disable-next-line no-global-assign
  efcRangeGunsBuild = function () { base(); if (EFC_RANGE.group) efcGunshipBtnBuild(EFC_RANGE.group); };
}
if (typeof efcRangeTakeItem === 'function') {
  const base = efcRangeTakeItem;
  // eslint-disable-next-line no-global-assign
  efcRangeTakeItem = function (it) { return it && it.kind === 'gunship' ? efcGunshipRangeCall() : base(it); };
}
if (typeof efcRangeHoverSet === 'function') {
  const base = efcRangeHoverSet;
  // eslint-disable-next-line no-global-assign
  efcRangeHoverSet = function (gun) { base(gun); if (gun && gun.kind === 'gunship' && EFC_RANGE.prompt) EFC_RANGE.prompt.innerHTML = `<b>${esc(efcUseLabel())}</b><span>Press</span> ${esc(gun.name)}`; };
}
