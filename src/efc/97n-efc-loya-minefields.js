/* LoYa: the Occupier's minefields (GREATEST.md W95; Vincent, 22 Dec 2026: "Occupier Lays mines, yes, but telegraph them well"). The mines are
   Partisan's, on the code of 97i: a row 2.2 m apart, 1.3 m sets one off, 3.5 m of blast. Partisan's army lays none, so the rest is ours:
   - From an active search on (op.response, 99b) one field, at containment two, at suppression three, on the ways to the guarded posts. A place has
     its fields in the same spots every time, so a walk unarmed (99d) shows them too. None in Quick raids, on the convoy roads, against the
     patrol, in a defence, a prepared ambush or the opening.
   - A field never closes a way: a free strip runs all round it. It keeps off starts, ways out, crates, posts and the streets of 97l.
   - What tells you, from far to near: red and white tape on stakes with a red sign on every side; each mine lies on dug earth with
     a red light that blinks (as Partisan draws them); one line on the screen, and an ally says it; from 7 m a tick that quickens; a last warning at 3 m.
   - Standing, you set one off at 1.3 m; crouched, only when you put your weight on it (0.5 m). Hold the mine key in front of one to lift it: it goes
     into your pack. A sapper lifts a whole field (98o). A blast on the ground beside one sets it off.
   - It wounds badly but does not kill someone in full health, and the posts within earshot come to look.
   - Nobody else walks in: soldiers, allies and townspeople go round (EFC_NAV_ZONES, 03-nav.js), and neither they nor vehicles set one off.
   Event 'mine:lifted'(mine, who); service 'mines:fields'. Test: tools/dev/efc/test-loya-minefields.mjs. */
const EFC_MF = {
  count: [0, 1, 2, 3], dry: new Set(['embruns', 'meltem', 'givre', 'lotissement', 'sable']), // (dry: no room on these maps; island/loya/minefields.js has the same list)
   sizes: [[2, 3], [1, 3], [1, 2]], gap: 2.2, margin: 1.5, strip: 1, // fields by response tier; m between mines, from a mine to the tape, free ground outside the tape
  slow: 0.5, dmg: 100, blast: 1.8, lift: 3, reach: 1.9, // m that sets it off crouched; damage at its centre; m from another blast; s and m to lift
  hear: 7, near: 3, see: 18, alarm: 45, // m: the tick, the last warning, the first line; m within which posts react
  fields: [], cache: new Map(), geo: null, mats: null, tickT: 0, warnT: -99, ms: 0,
};

/* ---------- Where ---------- */
/* How many an operation meets; the island says the same before you go (minesAhead, island/loya/minefields.js) */
function efcMfFor(op) {
  return !op || op.quick || op.loadout || !Number.isInteger(op.response) || op.defend || op.prepared || op.patrol || op.camp || op.hill || op.op === 'column' || EFC_MF.dry.has(op.map) ? 0 : EFC_MF.count[clamp(op.response, 0, 3)];
}
function efcMfWant() { return efcRaidMode() && efcRespTier() !== null && !efcConvoyMap() && efcIsHost() && !EFC_MF.dry.has(MAPL.id) ? efcMfFor(EFC_LOYA_RAID.op) : 0; }
const efcMfCard0 = efcLoyaOpCardHtml;
efcLoyaOpCardHtml = function () {
  const h = efcMfCard0(); return efcMfFor(EFC_LOYA_OP.op) ? h.replace(/<dt>Map<\/dt><dd>[^<]*<\/dd>/, (q) => `${q}<dt>Mines</dt><dd>Mines are reported. Look for tape and red signs.</dd>`) : h;
};
/* Level, dry, open ground under the sky on the walkable net, everywhere inside the tape and on the strip round it */
function efcMfRoom(F) {
  const hw = F.hw + EFC_MF.strip, hd = F.hd + EFC_MF.strip, nu = Math.ceil(2 * hw / 0.8), nv = Math.ceil(2 * hd / 0.8); let last = null;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const [x, z] = efcMfXZ(F, (i / nu * 2 - 1) * hw, (j / nv * 2 - 1) * hd), y = groundHeight(x, z, F.y + 0.7, 0.1), ws = waterSurfaceAt(x, z);
    if (Math.abs(y - F.y) > 0.6 || (j && Math.abs(y - last) > 0.28) || (ws !== null && ws > y) || !botSpotFree(x, z, y, false)) return false;
    last = y;
    const cx = Math.floor(x - NAV.x0), cz = Math.floor(z - NAV.z0); if (cx < 0 || cz < 0 || cx >= NAV.W || cz >= NAV.H) return false;
    if (!NAV.cells[cz * NAV.W + cx].some((id) => NAV.comp[id] === NAV.mainComp && Math.abs(NAV.ny[id] - y) < 0.5)) return false;
  }
  return !roofAbove(F.x, F.y + 1.5, F.z, 30);
}
function efcMfXZ(F, u, v) { return [F.x + u * F.c + v * F.s, F.z - u * F.s + v * F.c]; }
/* The fields of this map and place, the same ones every time: up to three are laid, two more stand by for one whose ground is taken */
function efcMfFind() {
  const op = EFC_LOYA_RAID.op, S = EFC_MF, key = MAPL.id + '|' + (op.region || ''), have = S.cache.get(key); if (have) return have;
  const md = efcCall('map:data') || {}, G = (md.guards || []).slice(), I = (md.inserts || []).slice(), rng = efcRng(efcStrHash(key)), out = [], R = EFC_ARM_MAPS[MAPL.id];
  const mix = (L) => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } }; mix(G); mix(I);
  const keep = (md.extracts || []).map((q) => [q.x, q.z, q.r + 5]).concat(I.map((q) => [q.x, q.z, 14]), G.map((q) => [q.x, q.z, 6]), (md.containers || []).map((q) => [q.x, q.z, 2]), R ? [[R.crate.x, R.crate.z, 3]] : [],
    Object.entries(EFC_TOWN.places).filter(([k]) => k === MAPL.id || (EFC_SCT_TOWNS[k] || {}).map === MAPL.id).flatMap(([, q]) => q.stand.concat(...q.walk)).map((q) => [q[0], q[1], 1.5])); // and off the places its people use (99e)
  const free = (F) => { const r = F.hw + 1; // from the tape's farthest corner, near enough
    return keep.every((k) => hyp(k[0] - F.x, k[1] - F.z) > k[2] + r) && out.every((o) => hyp(o.x - F.x, o.z - F.z) > 26) && !(R && Math.abs((R.axis === 'x' ? F.z : F.x) - R.line) < r + 3); };
  const V = (q) => new V3(q.x, q.y === undefined ? gy0(q.x, q.z) : q.y, q.z);
  for (let k = 0; k < Math.min(16, G.length * 3) && out.length < 5 && I.length; k++) {
    const g = V(G[k % G.length]), road = findPath(V(I[k % I.length]), g); if (!road) continue; const at = [];
    for (let i = 1; i < road.length; i++) { const a = road[i - 1], b = road[i], l = hyp(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / (l || 1), dz = (b.z - a.z) / (l || 1);
      for (let s = 0; s < l; s += 1.5) { const q = { x: a.x + dx * s, y: lerp(a.y, b.y, s / (l || 1)), z: a.z + dz * s, dx, dz }, d = hyp(q.x - g.x, q.z - g.z); if (d > 10 && d < 45) at.push(q); } }
    let best = null, bs = -1e9;
    for (const q of at) for (const [rows, n] of S.sizes) for (const o of [0, 2.5, -2.5, 5, -5, 8, -8]) { // across his way, or just beside it
      const x = q.x - q.dz * o, z = q.z + q.dx * o, F = { x, y: groundHeight(x, z, q.y + 0.7, 0.1), z, yaw: Math.atan2(q.dx, q.dz), rows, n, hw: (n - 1) * S.gap / 2 + S.margin, hd: (rows - 1) * S.gap / 2 + S.margin };
      const s = rows + n - Math.abs(o) * 0.4 + (nadeSoftAt(new V3(F.x, F.y, F.z)) ? 4 : 0) + rng(); if (s <= bs) continue;
      F.c = Math.cos(F.yaw); F.s = Math.sin(F.yaw); if (free(F) && efcMfRoom(F)) { best = F; bs = s; }
    }
    if (best) out.push(best);
  }
  S.cache.set(key, out); return out;
}
function efcMfZones() { efcNavZonesSet(EFC_MF.fields.filter((F) => !F.placed || F.mines.length)); }
function efcMfClear() { for (const F of EFC_MF.fields) { if (F.group) scene.remove(F.group); if (F.tape) F.tape.dispose(); } EFC_MF.fields = []; efcMfZones(); }
/* Before the soldiers are put in their places, so none of them starts in one */
const efcMfStart0 = efcRaidModeStart;
efcRaidModeStart = function () {
  efcMfClear(); const n = efcMfWant(), t = performance.now();
  if (n) { EFC_MF.fields = efcMfFind().map((F, i) => ({ ...F, i, mines: [], placed: false, told: false })); efcMfZones(); EFC_MF.ms = performance.now() - t; }
  efcMfStart0();
};

/* ---------- What it looks like ---------- */
function efcMfMats() {
  if (EFC_MF.mats) return EFC_MF.mats;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#b3261c'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#efe9da'; g.beginPath(); g.arc(64, 42, 27, 0, 7); g.fill(); g.fillRect(49, 60, 30, 20); // a skull, and the word
  g.fillStyle = '#b3261c'; for (const x of [53, 75]) { g.beginPath(); g.arc(x, 44, 7.5, 0, 7); g.fill(); } g.beginPath(); g.moveTo(64, 52); g.lineTo(59, 61); g.lineTo(69, 61); g.fill(); for (const x of [56, 63, 70]) g.fillRect(x, 70, 2.5, 10);
  g.fillStyle = '#efe9da'; g.font = '700 32px "Barlow Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.fillText('MINES', 64, 116);
  const map = new THREE.CanvasTexture(c); map.encoding = THREE.sRGBEncoding; map.anisotropy = 4;
  return (EFC_MF.mats = { sign: new THREE.MeshStandardMaterial({ map, roughness: 0.7, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.12 }), lamp: new THREE.MeshBasicMaterial({ color: 0xff3a28 }) });
}
function efcMfGeo() {
  if (EFC_MF.geo) return EFC_MF.geo;
  const earth = new THREE.CylinderGeometry(0.34, 0.5, 0.05, 11), p = earth.attributes.position, rng = efcRng(5);
  for (let i = 0; i < p.count; i++) { const k = 0.85 + rng() * 0.3; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  return (EFC_MF.geo = { earth: efcWmMerge([[earth, 0x2b1f15, efcWmM(0, 0.005, 0)]]), lamp: new THREE.SphereGeometry(0.032, 8, 6), sign: new THREE.PlaneGeometry(0.42, 0.42) });
}
/* Stakes and tape: one mesh, on the ground as it lies */
function efcMfTape(F) {
  const P = [], wood = 0x6b5638, red = 0xb3261c, white = 0xd8d2c2, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * F.hw, b * F.hd]), y = (x, z) => groundHeight(x, z, F.y + 0.8, 0.05) - F.y;
  const at = (u, v) => { const [x, z] = efcMfXZ(F, u, v); return new V3(x - F.x, y(x, z), z - F.z); };
  C.forEach((a, i) => {
    const b = C[(i + 1) % 4], A = at(...a), M = at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), B = at(...b);
    for (const q of [A, M]) P.push([efcWmBox(0.05, 1.25, 0.05), wood, efcWmM(q.x, q.y + 0.58, q.z)]);
    for (const [p, q] of [[A, M], [M, B]]) {
      const n = 6, l = p.distanceTo(q) / n, d = q.clone().sub(p), yaw = Math.atan2(d.x, d.z), pitch = -Math.asin(clamp(d.y / d.length(), -1, 1));
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, w = p.clone().lerp(q, t); // sagging a little between the stakes
        P.push([efcWmBox(0.012, 0.075, l), k % 2 ? white : red, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')).setPosition(w.x, w.y + 0.98 - 0.1 * Math.sin(t * Math.PI), w.z)]); }
    }
  });
  for (const [u, v] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { // the boards of the signs, plain at the back
    const q = at(u * (F.hw + 0.035), v * (F.hd + 0.035)); P.push([efcWmBox(0.42, 0.42, 0.015), wood, new THREE.Matrix4().makeRotationY(F.yaw + (u ? Math.PI / 2 : 0)).setPosition(q.x, q.y + 1.2, q.z)]);
  }
  return efcWmMerge(P);
}
function efcMfBuild(F) {
  const K = efcMfGeo(), M = efcMfMats(), g = F.group = new THREE.Group(); g.name = 'minefield'; g.position.set(F.x, F.y, F.z);
  F.tape = efcMfTape(F); const t = new THREE.Mesh(F.tape, efcLmMaterial()); t.castShadow = t.receiveShadow = true; g.add(t);
  for (const [u, v, a] of [[0, -F.hd, Math.PI], [0, F.hd, 0], [-F.hw, 0, -Math.PI / 2], [F.hw, 0, Math.PI / 2]]) { // one on every side, looking out
    const [x, z] = efcMfXZ(F, u * (1 + 0.05 / F.hw), v * (1 + 0.05 / F.hd)), s = new THREE.Mesh(K.sign, M.sign);
    s.position.set(x - F.x, groundHeight(x, z, F.y + 0.8, 0.05) - F.y + 1.2, z - F.z); s.rotation.y = F.yaw + a; s.receiveShadow = true; g.add(s);
  }
  scene.add(g);
}
/* Whatever this raid has put there since the place was picked: then the field is not laid */
function efcMfTaken(F) {
  const near = (q, r) => q && hyp(q.x - F.x, q.z - F.z) < r + F.hw;
  return !efcMfRoom(F) || (efcCall('world:list') || []).some((c) => near(c, 2));
}
efcOn('raid:begin', () => {
  const S = EFC_MF, own = efcWardenBots()[0]; S.tickT = 0; S.warnT = -99;
  S.fields = own ? S.fields.filter((F) => !efcMfTaken(F)).slice(0, efcMfWant()) : [];
  for (const F of S.fields) {
    efcMfBuild(F); F.placed = true;
    for (let r = 0; r < F.rows; r++) for (let i = 0; i < F.n - r; i++) { // three, and two behind the gaps; two in a narrow place
      const [x, z] = efcMfXZ(F, (i - (F.n - 1 - r) / 2) * S.gap, (r - (F.rows - 1) / 2) * S.gap), p = new V3(x, groundHeight(x, z, F.y + 0.7, 0.1), z), m = efcMineAdd(p, i * 2.1 + r, own, 0);
      m.foe = m.armed = true; m.field = F; m.mesh.position.y += EFC_MINE.sink * 0.8; F.mines.push(m); // dug in only a little: it is meant to be seen
      if (nadeSoftAt(p)) { const e = new THREE.Mesh(efcMfGeo().earth, efcLmMaterial()); e.receiveShadow = true; e.position.y = EFC_MINE.sink * 0.2; m.mesh.add(e); }
      const l = new THREE.Mesh(efcMfGeo().lamp, efcMfMats().lamp); l.position.set(0.07, 0.115, 0); m.mesh.add(l); m.lamp = l;
    }
  }
  efcMfZones();
});
for (const ev of ['raid:over', 'match:left']) efcOn(ev, efcMfClear);
efcRaidWarm((W) => { if (!efcMfWant()) return; const K = efcMfGeo(), M = efcMfMats(); W.mesh(K.earth, efcLmMaterial()); W.mesh(K.sign, M.sign); W.mesh(K.lamp, M.lamp); });

/* ---------- Setting one off ---------- */
function efcMfOn(m) {
  const e = PL.ent; if (!e.alive || e.off || e.out || efcDowned(e) || Math.abs(e.pos.y - m.p.y) > 0.9) return null;
  if (hyp(e.pos.x - m.p.x, e.pos.z - m.p.z) >= (e.crouch ? EFC_MF.slow : EFC_MINE.trip)) return null;
  return lineClear(_mineA.set(m.p.x, m.p.y + 0.25, m.p.z), _mineB.set(e.pos.x, e.pos.y + 0.5, e.pos.z)) ? { e } : null;
}
function efcMfBlow(m, on) {
  explode(new V3(m.p.x, m.p.y + 0.15, m.p.z), m.owner, 'Mine', EFC_MINE.r, EFC_MF.dmg, m.life); efcAllyHeat('mine');
  for (const b of efcWardenBots()) if (b.alive && !b.off && !b.efcHeld && b.pos.distanceTo(m.p) < EFC_MF.alarm) { b.warnT = Math.max(b.warnT || 0, MATCH.time + 30); if (!b.visible) botLookAt(b, m.p, MATCH.time, 1.2); }
  efcEmit('mine:blown', m, on.e || null);
}
/* Out of the ground, one way or another; the last one takes the field's lights and its ground back */
function efcMfGone(m) { const L = m.field.mines, i = L.indexOf(m); if (i >= 0) L.splice(i, 1); if (!L.length && m.field.placed) efcMfZones(); }
const efcMfExplode0 = explode;
explode = function (p, ...a) { // eslint-disable-line no-func-assign
  efcMfExplode0(p, ...a);
  for (const F of EFC_MF.fields) for (const m of F.mines) if (!m.lit && m.p.distanceTo(p) < EFC_MF.blast) m.lit = MATCH.time + 0.12; // a moment later, each on its own
};

/* ---------- Lifting one: the mine key, in front of it ---------- */
function efcMfReach(me) {
  if (EFC_SCT.on) return null; // a walk unarmed takes nothing
  let best = null, bd = EFC_MF.reach; const fx = -Math.sin(PL.yaw), fz = -Math.cos(PL.yaw);
  for (const F of EFC_MF.fields) for (const m of F.mines) { const dx = m.p.x - me.pos.x, dz = m.p.z - me.pos.z, d = hyp(dx, dz); if (d < bd && Math.abs(m.p.y - me.pos.y) < 1 && (d < 0.4 || (dx * fx + dz * fz) / d > 0.5)) { bd = d; best = m; } }
  return best;
}
function efcMfLiftTick(C, dt) {
  const m = C.lift; if (!EFC_MINE.list.includes(m)) { efcMineStop(); return; }
  const was = C.t / C.time; C.t += dt > 0 ? dt : 0; const p = C.t / C.time;
  for (const k of [0.08, 0.2, 0.32]) if (was < k && p >= k) efcMineDig('earth');
  if (was < 1 - EFC_MINE.set && p >= 1 - EFC_MINE.set) { m.mesh.visible = false; sfxClick(m.p, 600, 0.3); } // into your hands
  if (p < 1) return;
  if (!efcInvAdd(EFC.inv, { id: EFC_MINE.item, n: 1 })) { efcMineStop(); hudMsg('No room in your pack for the mine', 'none', 2.2); return; }
  efcMineStop(); efcMineDrop(m); efcEmit('inv:changed'); efcEmit('mine:lifted', m, PL.ent); hudMsg(`Mine lifted, ${efcMineCount()} in your pack`, 'ally', 2);
}
/* For the sappers (98o): the mine of the field that p lies in, and where to kneel for a mine at q, outside the tape on the side of from */
function efcMfAt(p) {
  const F = EFC_MF.fields.find((f) => f.mines.length && Math.abs(p.y - f.y) < 2.5 && efcMfIn(f, p.x, p.z, 0.8)); if (!F) return null;
  return F.mines.slice().sort((a, b) => hyp(a.p.x - p.x, a.p.z - p.z) - hyp(b.p.x - p.x, b.p.z - p.z))[0];
}
function efcMfIn(F, x, z, pad) { const dx = x - F.x, dz = z - F.z; return Math.abs(dx * F.c - dz * F.s) < F.hw + pad && Math.abs(dx * F.s + dz * F.c) < F.hd + pad; }
function efcMfEdge(q, from) {
  const l = hyp(from.x - q.x, from.z - q.z) || 1, dx = (from.x - q.x) / l, dz = (from.z - q.z) / l; let d = 0.4; while (d < 9 && efcNavZoneAt(q.x + dx * d, q.y, q.z + dz * d, 0.3)) d += 0.2;
  const x = q.x + dx * d, z = q.z + dz * d, id = navNode(x, groundHeight(x, z, q.y + 0.7, 0.1), z); // a place his path can really end
  return id >= 0 ? new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]) : new V3(x, groundHeight(x, z, q.y + 0.7, 0.1), z);
}

/* ---------- What tells you ---------- */
const _mfV = new V3();
/* The path net keeps them out; a side step or a dive in a fight does not ask it. For them the tape is a wall: they slide along it */
function efcMfFence(dt) {
  for (const e of entities) {
    if (e.isPlayer || !e.alive || e.off) continue;
    const F = efcNavZoneAt(e.pos.x, e.pos.y, e.pos.z); if (!F) continue;
    const dx = e.pos.x - F.x, dz = e.pos.z - F.z, u = dx * F.c - dz * F.s, v = dx * F.s + dz * F.c, du = F.hw - Math.abs(u), dv = F.hd - Math.abs(v), d = Math.min(du, dv), k = d < 0.4 ? d : Math.min(d, 6 * dt);
    const [x, z] = du < dv ? efcMfXZ(F, u + Math.sign(u || 1) * k, v) : efcMfXZ(F, u, v + Math.sign(v || 1) * k); e.pos.x = x; e.pos.z = z;
  }
}
function efcMfTick(dt) {
  const S = EFC_MF, me = PL.ent, now = MATCH.time; if (!S.fields.length || !efcRaidLive()) return;
  efcMfFence(dt);
  let near = null, nd = 1e9; const on = Math.sin(now * 5) > 0.2; // Partisan's blink
  for (const F of S.fields) {
    for (const m of F.mines.slice()) {
      m.lamp.visible = on; if (m.lit && now >= m.lit) { efcMineBlow(m, {}); continue; }
      const d = m.p.distanceTo(me.pos); if (d < nd) { nd = d; near = m; }
    }
    if (F.told || !F.mines.length || !me.alive || hyp(F.x - me.pos.x, F.z - me.pos.z) > S.see || !lineClear(_mfV.set(me.pos.x, me.pos.y + 1.5, me.pos.z), _mineB.set(F.x, F.y + 1, F.z))) continue;
    if (hyp(F.x - me.pos.x, F.z - me.pos.z) > 9 && Math.abs(angDiff(PL.yaw, Math.atan2(-(F.x - me.pos.x), -(F.z - me.pos.z)))) > 0.9) continue; // when you look that way, or are close
    F.told = true; hudMsg(EFC_SCT.on ? 'Minefield. Walk round it' : `Minefield. Go round it, or crouch and hold ${keyLabel(bindOf('mine'))} to lift a mine`, 'enemy', 5);
    const b = EFC_ALLY.on.filter((o) => o.alive && !o.off && o.pos.distanceTo(me.pos) < 25)[0]; if (b) efcBanterSay(b, efcAwEngineer(b) ? 'Mines. Send me in and I will lift them.' : 'Mines! Stay outside the tape.', 'minefield', 20, 3.5);
  }
  if (!near || !me.alive || nd > S.hear || EFC_MINE.cur) return;
  if (now >= S.tickT) { S.tickT = now + lerp(0.14, 0.9, clamp((nd - 1.3) / (S.hear - 1.3), 0, 1)); S.ticks = (S.ticks || 0) + 1; sfxClick(near.p, 1900, 0.35); }
  if (nd < S.near && !me.crouch && now - S.warnT > 4) { S.warnT = now; hudMsg('Mine at your feet. Crouch', 'enemy', 1.6); }
}
efcOn('tick', efcMfTick);
efcProvide('mines:fields', () => EFC_MF.fields.map((F) => ({ x: F.x, y: F.y, z: F.z, yaw: F.yaw, hw: F.hw, hd: F.hd, n: F.mines.length })));
EFC_HANDBOOK.push({ group: 'The Occupier', title: 'Minefields', campaign: true, text: 'Once they are looking for you, they mine the ways to their posts. Red and white tape and red signs stand round every field, each mine has a blinking light, and it ticks when you are close. Go round, or crouch, move slowly, face a mine and hold {mine} to lift it. It is yours then. The island tells you before a raid that mines are reported, and a field you saw on a walk unarmed is marked on your next raids there. Order a sapper into the field and they lift them all. A grenade clears them too, but everyone hears it.' });
