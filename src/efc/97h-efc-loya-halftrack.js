/* The Occupier half-track (Vincent, 22 Dec 2026): a variant of the wheeled APC, steered front wheels, tracked rear, 30 mm turret. */

/* Our own scripted model (November 2026), baked by tools/dev/loya/build-halftrack.py into assets/scenery/loya-halftrack.glb: parts around
   their own pivot, a palette number per vertex, and one small camouflage texture after Vincent's concept painting. Nose to +z, wheels on y = 0, like efcLmApcParts. This file holds the model and
   its moving parts; driving, turret aim, damage and wreck belong to the shared vehicle code (97-efc-loya-vehicles.js), which knows it as a kind. */
const EFC_HT = {
  file: 'loya-halftrack', state: '', data: null, geo: null, mat: null, all: new Set(),
  wheelR: 0.62, roadR: 0.34, trackR: 0.3, steerMax: 0.5, rampOpen: -2.12, rampTime: 0.9, hatchOpen: -1.75, dipBow: 0.12, dipSide: 0.35,
};
/* Palette of the file (PAL in build-halftrack.py): [live, burnt out]; the APC's colours. The first is painted: white under the camouflage */
const EFC_HT_PAL = [
  [0xffffff, EFC_LM_APC.burnt], [EFC_LM_APC.dark, EFC_LM_APC.char], [EFC_LM_APC.tyre, EFC_LM_APC.char], [EFC_LM_APC.red, EFC_LM_APC.redBurnt],
  [EFC_LM_APC.glass, EFC_LM_APC.char], [0x5a5746, EFC_LM_APC.burnt], [0xb9b6a4, EFC_LM_APC.char], [0x3a3b37, 0x2a1a12],
  [0x40322a, 0x2a1a12], [0x2f3322, EFC_LM_APC.char],
];
const EFC_HT_CAMO = { metres: 7.4, high: 3.7, white: 0.985 }; // size of the painted sheet, and the v of its white strip
const EFC_HT_ROLLING = { road: 8, sprocket: 2, idler: 2, roller: 4, link: 146 };

/* Where a point of a painted face lies on the camouflage sheet: seen from the side, from above or from ahead, whichever the face looks
   to most. at: the part's place on the vehicle, so the pattern runs on over ramp and hatches; the two sides are different stretches */
function efcHtUv(p, n, at, uv, i) {
  const C = EFC_HT_CAMO, ax = Math.abs(n[0]) * 1.15, ay = Math.abs(n[1]), az = Math.abs(n[2]), x = p[0] + at[0], y = p[1] + at[1], z = p[2] + at[2];
  const s = ax >= ay && ax >= az ? [z + (n[0] > 0 ? 0 : 3.1), 0.35 + y] : ay >= az ? [z + 1.7, 1.85 + x] : [x + (n[2] > 0 ? 1.2 : 5.2), 0.5 + y];
  uv[i * 2] = s[0] / C.metres; uv[i * 2 + 1] = clamp(s[1] / C.high, 0.01, 0.955);
}
/* One part as a flat-shaded, vertex-coloured geometry; burnt: the wreck's colours */
function efcHtGeometry(src, burnt, at) {
  const I = src.index, P = src.pos, K = src.pal, n = I.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const v = I[i];
    c.setHex((EFC_HT_PAL[K[v * 4]] || EFC_HT_PAL[0])[burnt ? 1 : 0]);
    for (let k = 0; k < 3; k++) pos[i * 3 + k] = P[v * 3 + k];
    const s = K[v * 4 + 1] / 128;
    col[i * 3] = c.r * s; col[i * 3 + 1] = c.g * s; col[i * 3 + 2] = c.b * s;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals(); g.computeBoundingSphere();
  const uv = new Float32Array(n * 2), N = g.attributes.normal.array;
  for (let i = 0; i < n; i++) {
    if (K[I[i] * 4] === 0 && !burnt) efcHtUv(pos.subarray(i * 3, i * 3 + 3), N.subarray(i * 3, i * 3 + 3), at, uv, i);
    else { uv[i * 2] = 0.5; uv[i * 2 + 1] = EFC_HT_CAMO.white; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
/* Both looks of every part, built once and shared by all half-tracks: { live: {part: geometry}, burnt: {...} }; null until the file is in */
function efcHtGeo() {
  const H = EFC_HT;
  if (H.geo || !H.data) return H.geo;
  H.geo = { live: {}, burnt: {} };
  const E = H.data.at, at = { ramp: E.ramp, hatch: E.hatches[0], turret: E.turret, sight: [1.3, 2.9, -0.4], gun: [0.4, 2.6, 0.6] };
  for (const k of Object.keys(H.data.parts)) for (const l of ['live', 'burnt']) {
    const g = (H.geo[l][k] = efcHtGeometry(H.data.parts[k], l === 'burnt', at[k] || [0, 0, 0]));
    g.userData.efcKeep = true;
    if (EFC_HT_ROLLING[k]) g.boundingSphere.set(new THREE.Vector3(0, 0.8, -1), 4); // instances spread along the whole running gear
  }
  return H.geo;
}
/* A point of the track loop at arc length s (m): writes y, z and the link's slope to o */
function efcHtTrackAt(s, o) {
  const L = EFC_HT.data.loop, n = L.pts.length, f = (((s / L.pitch) % n) + n) % n, i = Math.floor(f), t = f - i, a = L.pts[i], b = L.pts[(i + 1) % n];
  let d = L.ang[(i + 1) % n] - L.ang[i];
  d -= Math.round(d / TAU) * TAU;
  o.y = lerp(a[0], b[0], t); o.z = lerp(a[1], b[1], t); o.a = L.ang[i] + d * t;
  return o;
}

/* ---------- The kind, for the shared vehicle code (97-efc-loya-vehicles.js) ---------- */
/* The APC's armour and speed; its cannon sits between the APC's machine gun and the MRAP's 30 mm: slow short bursts of light shells */
EFC_VEH_KINDS.halftrack = {
  name: 'Half-track', hp: 300, half: [3.7, 1.5], h: 2.4, wheelR: EFC_HT.wheelR, wheelX: 1.1, turretAt: [0, 2.3, -0.95], barrel: 2.88, gunY: 0.5,
  gun: { name: 'Half-track cannon', sound: 'sniper50', range: 130, slew: 0.9, see: 1.3, settle: 0.65, rpm: 130, burst: [3, 5], pause: [1.8, 2.8], speed: 190, spread: 0.014, dmg: 34, blast: 1.6, splash: 20 },
  material: () => EFC_HT.mat,
  geo: () => { const G = efcHtGeo(); return { hull: G.live.hull, wreck: G.burnt.hull, base: G.live.turret, gun: G.live.barrel }; },
  onMake: efcHtMake, onTick: efcHtTick, onKill: efcHtKill,
};
/* Adds what the shared code does not know to a vehicle: tracks, wheels, ramp, hatches, sight and the gun's cradle. V.ht holds them.
   The suspension carries the hull's own parts (V.body); wheels and tracks stay on the ground (V.root). */
function efcHtMake(V) {
  const G = efcHtGeo(), E = EFC_HT.data.at, mat = EFC_HT.mat, M = {};
  for (const T of EFC_HT.all) if (!EFC_VEH.list.includes(T)) efcHtDispose(T); // instance buffers of earlier raids
  const add = (part, at, parent, key = part) => {
    const m = new THREE.Mesh(G.live[part], mat);
    m.position.set(at[0], at[1], at[2]); m.castShadow = true; m.receiveShadow = true; m.userData.htPart = part;
    parent.add(m); M[key] = m;
    return m;
  };
  add('ramp', E.ramp, V.body); E.hatches.forEach((p, i) => add('hatch', p, V.body, 'hatch' + i));
  add('sight', E.sight, V.turret); V.gun.position.set(...E.gun); add('gun', [0, 0, 0], V.gun, 'cradle'); // V.gun's first child, the barrel, recoils
  V.turret.children[0].userData.htPart = 'turret'; V.gun.children[0].userData.htPart = 'barrel';
  for (const s of [1, -1]) { // steered front wheels: the pivot turns, the wheel in it rolls
    const pivot = new THREE.Group(), side = s > 0 ? 'L' : 'R';
    pivot.position.set(E.axle[0] * s, E.axle[1], E.axle[2]); V.root.add(pivot);
    add('wheel', [(E.wheel[0] - E.axle[0]) * s, 0, 0], pivot, 'wheel' + side).rotation.y = s > 0 ? 0 : Math.PI;
    M['steer' + side] = pivot;
  }
  for (const [part, n] of Object.entries(EFC_HT_ROLLING)) {
    const m = new THREE.InstancedMesh(G.live[part], mat, n);
    m.castShadow = true; m.receiveShadow = true; m.userData.htPart = part; V.root.add(m); M[part] = m;
    m.userData.noPrepass = true; // the only repeated pieces in the depth pre-pass: it would need a shader of its own, built in mid-raid
  }
  V.ht = { M, ramp: 0, hatch: 0, steer: 0, rolled: 0, scan: 0 };
  EFC_HT.all.add(V);
  efcHtRoll(V, 0, 0);
}
function efcHtTick(V, dt) {
  const T = V.ht, H = EFC_HT; if (!T || !V.alive) return;
  const M = T.M;
  if (V.rolled !== T.rolled) { T.rolled = V.rolled; efcHtRoll(V, V.rolled, V.rolled); }
  // the driver's small corrections on a straight road, on top of any real steering
  T.steer = damp(T.steer, clamp(V.steer + (V.v > 1 ? Math.sin(V.rolled * 0.21 + V.id) * 0.035 : 0), -H.steerMax, H.steerMax), 6, dt);
  M.steerL.rotation.y = M.steerR.rotation.y = T.steer;
  // the ramp falls once it has stopped to let its soldiers out, and closes before it drives on
  const out = V.rolled > 5 && V.v < 0.2 && !V.hold && !V.town; // (one that patrols a street, 97l, has nobody to let out)
  T.ramp = clamp(T.ramp + (out ? dt / H.rampTime : -dt / H.rampTime), 0, 1);
  M.ramp.rotation.x = H.rampOpen * T.ramp * T.ramp; // falls, not lowered
  // the sight looks round by itself until the gunner has somebody
  if (V.tgt) T.scan = damp(T.scan, 0, 5, dt); else if (!V.hold) T.scan = damp(T.scan, Math.sin(MATCH.time * 0.7 + V.id) * 1.4, 2, dt);
  M.sight.rotation.y = T.scan;
  // over its own bow the barrel cannot dip into the roof
  if (V.pitch < 0) V.gun.rotation.x = Math.min(-V.pitch, lerp(H.dipBow, H.dipSide, smoothstep(0.5, 1.2, Math.abs(angDiff(0, V.yaw)))));
}
/* Burnt out: charred parts, ramp down, hatches blown open, the left track off its wheels. The shared code throws the turret. */
function efcHtKill(V) {
  const T = V.ht; if (!T) return;
  const M = T.M, G = efcHtGeo().burnt, E = EFC_HT.data.at, m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  V.root.traverse((c) => { if (c.userData.htPart) c.geometry = G[c.userData.htPart]; });
  T.ramp = 1; M.ramp.rotation.x = EFC_HT.rampOpen; M.hatch0.rotation.x = EFC_HT.hatchOpen; M.hatch1.rotation.x = EFC_HT.hatchOpen * 0.8;
  M.steerL.rotation.y = 0.4; M.steerR.rotation.y = 0.3;
  for (let i = 0; i < EFC_HT_ROLLING.link / 2; i++) { // lies in a slack line beside its wheels
    m.compose(p.set(E.trackX + 0.5 + Math.sin(i * 0.16) * 0.2, 0.05, 1.4 - i * EFC_HT.data.loop.pitch * 0.8), q.setFromEuler(e.set(0, Math.cos(i * 0.16) * 0.3, Math.sin(i * 1.7) * 0.06)), one);
    M.link.setMatrixAt(i, m);
  }
  M.link.instanceMatrix.needsUpdate = true;
}
function efcHtDispose(V) { EFC_HT.all.delete(V); for (const k of Object.keys(EFC_HT_ROLLING)) V.ht.M[k].dispose(); }
/* Running gear at the distance rolled (m); left and right tracks may differ in a turn */
function efcHtRoll(V, dl, dr) {
  const E = EFC_HT.data.at, M = V.ht.M, m = new THREE.Matrix4(), q = new THREE.Quaternion(), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  const X = new THREE.Vector3(1, 0, 0), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), o = { y: 0, z: 0, a: 0 }, n = { road: 0, sprocket: 0, idler: 0, roller: 0, link: 0 };
  const put = (part, x, y, z, a, flip) => {
    q.setFromAxisAngle(X, a); if (flip) q.multiply(turn);
    M[part].setMatrixAt(n[part]++, m.compose(p.set(x, y, z), q, one));
  };
  for (const s of [1, -1]) {
    const d = s > 0 ? dl : dr, f = s < 0;
    for (const r of E.road) put('road', r[0] * s, r[1], r[2], d / EFC_HT.roadR, f);
    put('sprocket', E.sprocket[0] * s, E.sprocket[1], E.sprocket[2], d / EFC_HT.trackR, f);
    put('idler', E.idler[0] * s, E.idler[1], E.idler[2], d / EFC_HT.trackR, f);
    for (const r of E.rollers) put('roller', r[0] * s, r[1], r[2], d / 0.1, f);
    for (let i = 0; i < EFC_HT_ROLLING.link / 2; i++) { efcHtTrackAt(i * EFC_HT.data.loop.pitch + d, o); put('link', E.trackX * s, o.y, o.z, o.a, false); }
  }
  for (const k of Object.keys(n)) M[k].instanceMatrix.needsUpdate = true;
  M.wheelL.rotation.x = dl / EFC_HT.wheelR; M.wheelR.rotation.x = dr / EFC_HT.wheelR;
}
/* ---------- Loading ---------- */
/* The column's APC can be a half-track as soon as the model is in; without it (offline, failed) it is always the wheeled one */
function efcHtRead(f) {
  const parts = {};
  let at = null, map = null;
  f.scene.traverse((o) => {
    if (!o.isMesh) return;
    const A = o.geometry.attributes;
    parts[o.name] = { pos: A.position.array, pal: A.color.array, index: o.geometry.index.array };
    if (o.userData.loop) at = o.userData;
    if (o.material.map) map = o.material.map;
  });
  if (!at || !map) throw new Error(at ? 'no camouflage' : 'no pivots');
  map.anisotropy = 4; map.userData.efcKeep = true;
  for (const k of ['hull', 'ramp', 'hatch', 'turret', 'sight', 'gun', 'barrel', 'wheel', ...Object.keys(EFC_HT_ROLLING)]) if (!parts[k]) throw new Error('no ' + k);
  const pts = at.loop, n = pts.length;
  let len = 0;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; len += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  const ang = pts.map((_, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n]; return -Math.atan2(b[0] - a[0], b[1] - a[1]); });
  EFC_HT.mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, map, roughness: 0.85, metalness: 0.08 });
  EFC_HT.mat.userData.efcKeep = true;
  return { parts, at, loop: { pts, ang, pitch: len / n } };
}
function efcHtLoad() {
  const H = EFC_HT, url = efcGlbGunUrls()[H.file];
  if (H.state || !url || typeof THREE.GLTFLoader !== 'function') return;
  H.state = 'loading';
  new THREE.GLTFLoader().load(url, (f) => {
    try { H.data = efcHtRead(f); H.state = 'ready'; EFC_VEH_APCS.push('halftrack'); efcHtGeo(); efcEmit('halftrack:ready'); }
    catch (e) { H.state = 'failed'; console.error('[efc] halftrack: could not read the model', e); }
  }, undefined, (e) => { H.state = 'failed'; console.warn('[efc] halftrack: ' + (e && e.message)); });
}
efcHtLoad();
/* Its own parts and rolling pieces, prepared on the loading screen like the shared ones (efcRaidWarm, 89f) */
efcRaidWarm((W) => {
  if (!W.vehicles || EFC_HT.state !== 'ready') return;
  const G = efcHtGeo();
  for (const L of [G.live, G.burnt]) for (const [part, g] of Object.entries(L)) if (g) EFC_HT_ROLLING[part] ? W.object(Object.assign(new THREE.InstancedMesh(g, EFC_HT.mat, 1), { castShadow: true, receiveShadow: true })) : W.mesh(g, EFC_HT.mat);
});
