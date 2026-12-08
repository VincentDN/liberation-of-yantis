// Bake-time only (never shipped code): reads a built Claudov map's ground layers, collision boxes, relief and raid data inside the page.
/* global EFC, POI, MAPS, MAPL, MAP, MAP_DEFS, COL, RAMPS, RELIEF, NAV, LAMPS, THREE, gy0, groundHeight, efcCall, efcMkRoofs, SPLAT, TEXSCALE, LOYA_BAKE,
   loyaBakeDraw, loyaBakeOut, loyaBakeTexture, loyaBakeSky, loyaBakeTex, loyaBakePlan, loyaBakeB64 */
/* The engine's ground is one splat shader (a base surface and three layers blended by a splat map). glTF has no such material, so the
   ground becomes a 1 m grid over the splat bounds: an opaque base layer (base surface, dirt from the splat alpha) and one alpha-blended
   overlay per layer (vertex alpha = its splat weight), each tiled with its own surface; the engine's own ground meshes stay beneath it. */
function loyaBakeGround() {
  const Gd = LOYA_BAKE.ground;
  if (!Gd) return [];
  const m = Gd.mat, u = m.userData.wmU, S = SPLAT, step = 1;
  const x0 = S.x0, z0 = S.z0, W = Math.round(S.w / step), H = Math.round(S.d / step), nv = (W + 1) * (H + 1);
  // splat weights at the grid vertices, read back from the splat texture on the GPU
  const px = loyaBakeDraw(W + 1, H + 1, `uniform sampler2D tS; uniform vec4 uB; uniform vec4 uG; varying vec2 vUv;
    void main() { vec2 xz = uG.xy + (floor(gl_FragCoord.xy)) * uG.z; gl_FragColor = texture2D(tS, (xz - uB.xy) * uB.zw); }`,
  { tS: u.tSplat, uB: u.uSplatB, uG: { value: new THREE.Vector4(x0, z0, step, 0) } });
  const gs = u.uGS.value, dirt = u.uGDirt.value, mul = u.uGMul.value;
  const texs = [m.map, u.tL1.value, u.tL2.value, u.tL3.value], norms = [m.normalMap, u.tN1 && u.tN1.value, u.tN2 && u.tN2.value, u.tN3 && u.tN3.value];
  const tile = [gs.x, gs.y, gs.z, gs.w], meanBase = loyaBakeTexture(loyaBakeTex(texs[0], 1024, false)).mean;
  // the engine's ground meshes carry a vertex tint (Claudov: 0.5 grey) that the splat shader multiplies in
  const vt = [0, 0, 0]; let vn = 0;
  for (const o of Gd.meshes) { const c = o.geometry.attributes.color; if (!c) continue; for (let q = 0; q < c.count; q++) { vt[0] += c.getX(q); vt[1] += c.getY(q); vt[2] += c.getZ(q); vn++; } }
  const vtint = vn ? vt.map((v) => v / vn) : [1, 1, 1];
  // flat maps: the grid only where the engine has ground (Claudov's sea has none); relief maps are ground everywhere
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3(), covered = new Uint8Array(nv).fill(1);
  if (!RELIEF.on) for (let k = 0; k < nv; k++) { from.set(x0 + (k % (W + 1)) * step, 60, z0 + Math.floor(k / (W + 1)) * step); ray.set(from, down); covered[k] = ray.intersectObjects(Gd.meshes, false).length ? 1 : 0; }
  const P = [], Nn = [], sky = new Float32Array(nv), wts = new Float32Array(nv * 4);
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
    const k = j * (W + 1) + i, x = x0 + i * step, z = z0 + j * step, y = gy0(x, z);
    const e = 0.5, gx = (gy0(x + e, z) - gy0(x - e, z)) / (2 * e), gz = (gy0(x, z + e) - gy0(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz);
    P.push(x, y, z); Nn.push(-gx / l, 1 / l, -gz / l);
    sky[k] = 0.42 + 0.58 * loyaBakeSky(x, y + 0.4, z);
    const r = px[k * 4] / 255, g = px[k * 4 + 1] / 255, b = px[k * 4 + 2] / 255, a = px[k * 4 + 3] / 255;
    wts[k * 4] = r; wts[k * 4 + 1] = g; wts[k * 4 + 2] = b; wts[k * 4 + 3] = a;
  }
  const out = [];
  for (let L = 0; L < 4; L++) {
    const mi = LOYA_BAKE.mats.length;
    LOYA_BAKE.mats.push({ key: 'ground' + L, name: L ? 'ground-layer' + L : 'ground-base', color: m.color.toArray(), opacity: 1, rough: 1, uvScale: 1,
      cut: 0, blend: L > 0, double: false, unlit: false, emissive: [0, 0, 0], map: loyaBakeTex(texs[L], 1024, false), normal: norms[L] ? loyaBakeTex(norms[L], 512, false) : -1, water: false, overlay: L });
    const C = [], U = [], I = [], lift = L * 0.012;
    const alpha = (k) => (L === 0 ? 1 : Math.min(1, Math.max(0, (wts[k * 4 + L - 1] - 0.08) / 0.5)));
    for (let k = 0; k < nv; k++) {
      const a = wts[k * 4 + 3], tint = L === 0 ? [1 + (dirt.x - 1) * a, 1 + (dirt.y - 1) * a, 1 + (dirt.z - 1) * a] : meanBase.map((c) => 1 + (c - 1) * mul);
      C.push(tint[0] * vtint[0] * sky[k], tint[1] * vtint[1] * sky[k], tint[2] * vtint[2] * sky[k], alpha(k));
      U.push(P[k * 3] / tile[L], -P[k * 3 + 2] / tile[L]);
    }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const a = j * (W + 1) + i, b = a + 1, c = a + W + 2, d = a + W + 1;
      if (!covered[a] || !covered[b] || !covered[c] || !covered[d]) continue;
      if (L > 0 && Math.max(alpha(a), alpha(b), alpha(c), alpha(d)) < 0.01) continue;
      I.push(a, d, c, a, c, b);
    }
    if (!I.length) { LOYA_BAKE.mats[mi].unused = true; continue; }
    const Pl = P.map((v, q) => (q % 3 === 1 ? v + lift : v));
    out.push(loyaBakeOut('ground:' + L, mi, Pl, Nn, U, C, I));
  }
  // the engine's own ground meshes (outside the splat bounds: backdrop) under the grid, 3 cm down, on the base layer's surface
  const clip = [x0 + 0.5, z0 + 0.5, x0 + S.w - 0.5, z0 + S.d - 0.5];
  for (const o of Gd.meshes) LOYA_BAKE.groups.push({ name: o.name + ':outer', mat: LOYA_BAKE.mats.findIndex((r) => r.key === 'ground0'), parts: [o], drop: 0.03, uvWorld: tile[0], clip });
  return out;
}

/* Collision boxes [x0, y0, z0, x1, y1, z1]: everything that stops a soldier (walls, invisible water edge, cabin glass) and the bullet-only
   steps of stairs (inside a ramp: LoYa climbs them as 0.2 m steps). Other bullet-only boxes (railings meant to be shot through) stay out. */
function loyaBakeBoxes() {
  const inRamp = (c) => RAMPS.some((r) => c.x0 >= r.x0 - 0.05 && c.x1 <= r.x1 + 0.05 && c.z0 >= r.z0 - 0.05 && c.z1 <= r.z1 + 0.05);
  const f = (v) => Math.round(v * 100) / 100, out = [];
  let rayOnly = 0;
  for (const c of COL) {
    if (c.ray && !inRamp(c)) { rayOnly++; continue; }
    if (c.x1 - c.x0 < 0.005 || c.z1 - c.z0 < 0.005 || c.y1 - c.y0 < 0.005) continue;
    out.push([f(c.x0), f(c.y0), f(c.z0), f(c.x1), f(c.y1), f(c.z1)]);
  }
  return { boxes: out, rayOnly, ramps: RAMPS.map((r) => ({ x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, axis: r.axis, h0: r.h0, h1: r.h1 })) };
}

/* Nav nodes on the ground floor of the main component inside a post's radius, spread out (deterministic) */
function loyaBakePostSpots(g, want) {
  const pool = [];
  for (let i = 0; i < NAV.count; i++) {
    const x = NAV.nx[i], z = NAV.nz[i], d = Math.hypot(x - g.x, z - g.z);
    if (d <= g.r && NAV.comp[i] === NAV.mainComp && Math.abs(NAV.ny[i] - gy0(x, z)) < 0.3) pool.push({ x, y: NAV.ny[i], z, d });
  }
  pool.sort((a, b) => a.d - b.d);
  const picked = [];
  for (const minGap of [4, 2.5, 1.2, 0]) for (const p of pool) {
    if (picked.length >= want) break;
    if (!picked.includes(p) && picked.every((q) => Math.hypot(q.x - p.x, q.z - p.z) >= minGap)) picked.push(p);
  }
  return { picked, pool };
}
/* Heading at a spawn: the insert's heading turned toward open ground, as the engine's spawnFace (facing -sin, -cos: the same convention
   as LoYa's player), else the direction with the longest clear view */
function loyaBakeFace(x, y, z, yaw) {
  const a = new THREE.Vector3(x, y + 1.5, z), b = new THREE.Vector3(), clear = (t, d) => window.lineClear(a, b.set(x - Math.sin(t) * d, y + 1.5, z - Math.cos(t) * d));
  for (const o of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) if (clear(yaw + o, 6)) return yaw + o;
  let best = yaw, bd = 0;
  for (let k = 0; k < 16; k++) { const t = yaw + (k * Math.PI) / 8; let d = 0; while (d < 30 && clear(t, d + 1)) d++; if (d > bd) { bd = d; best = t; } }
  return Math.atan2(Math.sin(best), Math.cos(best));
}
/* Raid data in LoYa's level shape (see assets/levels/bake/README in the bake script header) */
function loyaBakeRaid() {
  // a map without hand-made raid data (Khamsin) gets EFC's derived data (efcMapFallback), sized for a full four-squad raid
  const def = MAP_DEFS[MAPL.id];
  if (!def.efc) { const wn = window.efcWardenNumber; window.efcWardenNumber = (s, id) => wn(Math.max(s | 0, 4), id); EFC.mapData = null; }
  const md = efcCall('map:data'), r2 = (v) => Math.round(v * 100) / 100;
  const TABLE = { crate: 'crate', weapons: 'weapons', medical: 'medical', locker: 'ammo', bag: 'medical' };
  const inserts = md.inserts.map((p) => ({ x: r2(p.x), z: r2(p.z), y: r2(gy0(p.x, p.z)), yaw: r2(loyaBakeFace(p.x, gy0(p.x, p.z), p.z, p.yaw)) }));
  const extracts = md.extracts.map((e) => ({ name: e.name, x: r2(e.x), z: r2(e.z), y: r2(gy0(e.x, e.z)), r: e.r, openAt: e.openAt || 0 }));
  let containers = md.containers;
  if (!def.efc) {
    // EFC's derivation keeps every second free point of interest as a container; the bake keeps the others too (Khamsin had six)
    const used = [...md.extracts, ...md.guards], kinds = ['crate', 'locker', 'bag', 'crate'], tables = ['crate', 'locker', 'bag', 'weapons'];
    const free = POI.filter((p) => p[1] < gy0(p[0], p[2]) + 1 && !p[4]).map((p) => ({ x: p[0], z: p[2] }))
      .filter((p) => used.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > 1) && containers.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > 3));
    containers = containers.concat(free.slice(0, 24).map((p, i) => ({ kind: kinds[(i + 1) % 4], table: tables[(i + 1) % 4], x: p.x, z: p.z, yaw: i * 2.4 })));
  }
  const loot = containers.map((c) => {
    const y = typeof c.y === 'number' ? groundHeight(c.x, c.z, c.y + 0.3) : groundHeight(c.x, c.z, gy0(c.x, c.z) + 0.3);
    return { x: r2(c.x), z: r2(c.z), y: r2(y), yaw: r2(c.yaw || 0), kind: TABLE[c.table] || 'crate', efcTable: c.table, efcKind: c.kind };
  });
  const enemies = [];
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  md.guards.forEach((g, gi) => {
    const { picked, pool } = loyaBakePostSpots(g, g.n);
    picked.forEach((p, k) => {
      const patrol = [[r2(p.x), r2(p.z)]];
      for (let t = 0; t < 2 && pool.length; t++) { const q = pool[Math.floor(rnd() * pool.length)]; patrol.push([r2(q.x), r2(q.z)]); }
      enemies.push({ x: r2(p.x), z: r2(p.z), y: r2(p.y), yaw: r2(Math.atan2(p.x - g.x, p.z - g.z) + Math.PI), kind: g.elite && k === 0 ? 'officer' : 'rifleman', post: gi, patrol });
    });
  });
  // one shield bearer on the first ground post that is not the elite post
  const sp = md.guards.findIndex((g) => !g.elite), sg = md.guards[sp >= 0 ? sp : 0], ss = loyaBakePostSpots(sg, 8).picked.slice(-1)[0];
  if (ss) enemies.push({ x: r2(ss.x), z: r2(ss.z), y: r2(ss.y), yaw: 0, kind: 'shield', post: sp, patrol: [[r2(ss.x), r2(ss.z)], [r2(sg.x), r2(sg.z)]] });
  // the Marksman: EFC's rooftop perches (82-efc-marksman.js, derived from the nav grid), best roof first
  const roofs = typeof efcMkRoofs === 'function' ? efcMkRoofs().slice().sort((a, b) => b.score - a.score) : [];
  const roofOut = roofs.map((r) => ({ y: r2(r.perches[0].y), perches: r.perches.map((p) => [r2(p.x), r2(p.z)]), yaws: r.perches.map((p) => r2(p.yaw)) }));
  if (roofs.length) { const p = roofs[0].perches[0]; enemies.push({ x: r2(p.x), z: r2(p.z), y: r2(p.y), yaw: r2(p.yaw), kind: 'marksman', perches: roofOut[0].perches, patrol: [] }); }
  const posts = md.guards.map((g) => ({ x: g.x, z: g.z, r: g.r, n: g.n, elite: !!g.elite }));
  // lamps of the decor: one per post (nearest), for night raids
  const lamps = [];
  for (const g of md.guards) {
    let best = null, bd = 1e9;
    for (const l of LAMPS) { const d = Math.hypot(l.x - g.x, l.z - g.z); if (d < bd) { bd = d; best = [l.x, l.z, l.y]; } }
    lamps.push(best && bd < 25 ? best.map(r2) : [r2(g.x), r2(g.z), r2(gy0(g.x, g.z) + 3.2)]);
  }
  return { inserts, extracts, loot, enemies, posts, marksmanRoofs: roofOut, lamps };
}
function loyaBakeRelief() {
  const R = RELIEF;
  if (!R.on) return null;
  return { x0: R.x0, z0: R.z0, step: 1, w: R.W + 1, h: R.H + 1, diagonal: 'x0z0-x1z1', data: Array.from(R.h, (v) => Math.round(v * 100) / 100) };
}
function loyaBakeAtmo() {
  const A = MAP_DEFS[MAPL.id].atmo || {}, hex = (c) => (Array.isArray(c) ? new THREE.Color(c[0], c[1], c[2]).getHex() : c);
  const d = A.fogD || 0.006, s = A.sun || [0.4, 0.7, 0.5], l = Math.hypot(...s);
  return { fog: { colour: hex(A.fog || [0.6, 0.64, 0.68]), near: Math.round(0.15 / d), far: Math.round(1.6 / d), efcDensity: d },
    sky: { top: hex((A.sky && A.sky.zen) || A.fog), bottom: hex((A.sky && A.sky.hor) || A.fog), sun: s.map((v) => Math.round((v / l) * 100)) },
    sunColour: A.sunColor !== undefined ? A.sunColor : 0xffe8c0, sunIntensity: A.sunI || 1, hemi: A.hemi || [0xb6c2ce, 0x4c5156, 1] };
}
function loyaBakeInfo(opts) {
  const skipped = loyaBakePlan(opts);
  const def = MAP_DEFS[MAPL.id], b = def.bounds;
  return { id: MAPL.id, name: (MAPS.find((m) => m.id === MAPL.id) || { name: MAPL.id }).name, bounds: b, half: Math.max(-b.x0, b.x1, -b.z0, b.z1),
    skipped, hasGround: !!LOYA_BAKE.ground, splat: { ...SPLAT }, col: loyaBakeBoxes(), raid: loyaBakeRaid(), relief: loyaBakeRelief(), atmo: loyaBakeAtmo() };
}
