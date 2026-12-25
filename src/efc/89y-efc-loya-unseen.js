/* LoYa: a soldier you cannot see is not drawn, and his picture is not worked out (Vincent, 25 Dec 2026: "heavily abstract anything the player does not
   see"). Before, only men outside the picture were left out; a man behind a wall in front of you was drawn in full, and every man's 31 bones were set at
   every step. Now, once a picture, for every man:
   - Hidden: one solid box of the map stands between your eyes and all of him (the eight corners of the room he takes up, gun and hat included). A box
     has no holes, so then no part of him can show. It is asked again at every picture, so he is there in the very picture in which he comes round the
     corner. One box, never two together: a man behind the joint of two walls is drawn.
   - In the shade: one box stands between all of him and the sun, so his shadow falls where there is shadow already, and he is left out of the shadow maps.
   - His bones are set only when he or his shadow is about to be drawn (animSoldier works out his joints as ever, layoutSoldier waits).
   What he thinks, hears, hits and where he can be hit come from his joints and place, which are untouched: the fight is the same to the last number,
   wherever you look. Off: EFC_UNSEEN.on = false. ?unseen=1 in the address turns it on. Report: docs/loya/PERF-S50.md, "Men behind walls". */
const EFC_UNSEEN = {
  on: typeof location !== 'undefined' && /[?&]unseen=1\b/.test(location.search || ''),
  lay: true, walls: true, shade: true, // its three parts, for measuring them apart
  wide: 0.95, high: 2.3, down: 1.5, // m: half the room a man takes up, gun included, and its height; the same for one who lies or falls
  cut: 0.05, sun: 160, // m: how much smaller a wall counts than it is; how far towards the sun is looked
  see: /glass|vitre|leaf|foliage|hedge|water|net|fence|grille/, // boxes that can be looked through
  now: null, off: [], cast: [], frame: 0, live: false, n: { men: 0, hidden: 0, shade: 0, idle: 0 },
  frustum: new THREE.Frustum(), m: new THREE.Matrix4(), ball: new THREE.Sphere(new V3(), 2.4), a: new V3(), b: new V3(), up: new V3(),
};
function efcUnseenOn() { const U = EFC_UNSEEN; return U.on && !EFC_CORE2.worker && !KC.active && !EFC_SCENE.off && !MATCH.online && (MATCH.state === 'playing' || MATCH.state === 'paused') && efcRaidMode(); }

/* ---------- One box in between ---------- */
/* Does the box c stand between the point (or, with far, the direction) and every corner of the room x-w..x+w, y0..y1, z-w..z+w */
function efcUnseenCovers(c, ex, ey, ez, x, y0, y1, z, w, far) {
  const sx = c.x1 - c.x0, sz = c.z1 - c.z0, m = sx < sz ? sx : sz, thick = m > 0.8, k = thick && m < 6 && (sx > sz ? sx : sz) < m * 2 ? m * 0.15 : EFC_UNSEEN.cut; // (a squarish block may stand for something round: only what lies inside its circle counts)
  if (c.y1 - c.y0 < 2.2 || (thick && m < (c.m === 'metal' ? 6 : 3)) || (sx < 2 && sz < 2) || (c.m === 'metal' && c.y0 > 3)) return false; // walls and houses only: racks of shelves, cranes, trunks, cars, ships' railings, sheds and heaps have holes or round sides their box says nothing about (unseen-walls.mjs)
  const bx0 = c.x0 + k, bx1 = c.x1 - k, by0 = c.y0, by1 = c.y1 - k, bz0 = c.z0 + k, bz1 = c.z1 - k; if (bx0 >= bx1 || by0 >= by1 || bz0 >= bz1) return false;
  for (let i = 0; i < 8; i++) {
    const px = i & 1 ? x + w : x - w, py = i & 2 ? y1 : y0, pz = i & 4 ? z + w : z - w, dx = far ? ex : ex - px, dy = far ? ey : ey - py, dz = far ? ez : ez - pz;
    let lo = 0, hi = 1;
    if (Math.abs(dx) < 1e-9) { if (px < bx0 || px > bx1) return false; } else { const a = (bx0 - px) / dx, b = (bx1 - px) / dx; if (a < b) { if (a > lo) lo = a; if (b < hi) hi = b; } else { if (b > lo) lo = b; if (a < hi) hi = a; } }
    if (Math.abs(dy) < 1e-9) { if (py < by0 || py > by1) return false; } else { const a = (by0 - py) / dy, b = (by1 - py) / dy; if (a < b) { if (a > lo) lo = a; if (b < hi) hi = b; } else { if (b > lo) lo = b; if (a < hi) hi = a; } }
    if (Math.abs(dz) < 1e-9) { if (pz < bz0 || pz > bz1) return false; } else { const a = (bz0 - pz) / dz, b = (bz1 - pz) / dz; if (a < b) { if (a > lo) lo = a; if (b < hi) hi = b; } else { if (b > lo) lo = b; if (a < hi) hi = a; } }
    if (lo >= hi || hi >= 1) return false; // (hi 1: your eyes are in the box)
  }
  return true;
}
function efcUnseenSolid(c) { return !c.noRay && !c.inv && !c.prop && !c.gone && !EFC_UNSEEN.see.test(c.m || ''); }
/* The box, looked for along one line from him to your eyes and one back: the first thing each of them meets */
function efcUnseenFind(ex, ey, ez, x, y0, y1, z, w, far) {
  const U = EFC_UNSEEN, my = (y0 + y1) / 2;
  for (let way = 0; way < (far ? 1 : 2); way++) {
    let ox = x, oy = my, oz = z, dx = far ? ex : ex - x, dy = far ? ey : ey - my, dz = far ? ez : ez - z; if (way) { ox = ex; oy = ey; oz = ez; dx = -dx; dy = -dy; dz = -dz; }
    const L = Math.sqrt(dx * dx + dy * dy + dz * dz); if (L < 0.5) return null; dx /= L; dy /= L; dz /= L;
    const h = rayWorld(ox, oy, oz, dx, dy, dz, L, 0); if (!h) return null; // nothing in between at all
    const t = h.t + U.cut * 2, qx = ox + dx * t, qy = oy + dy * t, qz = oz + dz * t, l = queryBoxes(qx, qz, qx, qz);
    for (let i = 0; i < l.length; i++) { const c = l[i]; if (qx >= c.x0 && qx <= c.x1 && qy >= c.y0 && qy <= c.y1 && qz >= c.z0 && qz <= c.z1 && efcUnseenSolid(c) && efcUnseenCovers(c, ex, ey, ez, x, y0, y1, z, w, far)) return c; }
  }
  return null;
}
/* Kept from picture to picture: the same wall hides him for seconds, and to ask it again costs next to nothing. Without one he is looked at every few pictures */
function efcUnseenAsk(M, key, id, ex, ey, ez, x, y0, y1, z, w, far) {
  const was = M[key]; if (was && efcUnseenSolid(was) && efcUnseenCovers(was, ex, ey, ez, x, y0, y1, z, w, far)) return true;
  if (!was && (EFC_UNSEEN.frame + id) % 6) return false;
  return !!(M[key] = efcUnseenFind(ex, ey, ez, x, y0, y1, z, w, far));
}

/* ---------- Once a picture, when the camera stands ---------- */
function efcUnseenLook() {
  const U = EFC_UNSEEN, N = U.n; U.off.length = U.cast.length = 0; N.men = N.hidden = N.shade = N.idle = 0;
  const on = U.live = efcUnseenOn(); if (!on) { efcUnseenAll(); return; }
  U.frame++; camera.updateMatrixWorld(); const c = camera.position, sun = csm && csm.lightDirection;
  U.frustum.setFromProjectionMatrix(U.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); efcUnseenShadows0();
  for (const e of entities) {
    const M = e.model; if (e.isPlayer || !M || !M.root || !M.P) continue; if (!M.root.visible) { M.efcShade = false; continue; } N.men++;
    const p = M.P.pelvis.position, low = !e.alive || e.efcDowned || e.efcProne, w = low ? U.down : U.wide, x = low ? p.x : e.pos.x, z = low ? p.z : e.pos.z, y0 = low ? p.y - 0.9 : e.pos.y + 0.02, y1 = low ? p.y + 1.5 : e.pos.y + U.high;
    U.ball.center.copy(p); const out = !U.frustum.intersectsSphere(U.ball), hid = !out && U.walls && efcUnseenAsk(M, 'efcWall', e.id, c.x, c.y, c.z, x, y0, y1, z, w, false);
    const shade = M.efcShade = U.shade && !!sun && !M.root.efcNoCast && efcUnseenAsk(M, 'efcSun', e.id, -sun.x * U.sun, -sun.y * U.sun, -sun.z * U.sun, x, y0, y1, z, w, true), dark = M.root.efcNoCast || shade;
    if (hid) N.hidden++; if (shade) N.shade++;
    const idle = M.efcIdle = (out || hid) && dark && M.root.scale.x === 1;
    if (idle) { N.idle++; U.off.push(M.root); if (M.gun) M.gun.updateWorldMatrix(true, false); } else { efcUnseenLay(M); if (hid) U.cast.push(M.root); } // (the gun's place: flashes and tracers start there)
  }
}
function efcUnseenBack() { const U = EFC_UNSEEN; for (const r of U.off) r.visible = true; U.off.length = U.cast.length = 0; if (U.live) for (const e of entities) if (e.model) e.model.efcIdle = false; }
const efcUnseenLods0 = updateSoldierLods, efcUnseenShadows0 = efcSceneUnseenShadows;
updateSoldierLods = function () { // eslint-disable-line no-func-assign
  efcUnseenLook(); efcUnseenLods0(); for (const r of EFC_UNSEEN.off) r.visible = false; // (after it: how far he is, which it works out, also says how often he thinks, 89o)
};
efcSceneUnseenShadows = function () { // eslint-disable-line no-func-assign
  efcUnseenShadows0(); if (!EFC_UNSEEN.live) return;
  for (const e of entities) { const M = e.model; if (M && M.root && M.efcShade && !e.isPlayer) M.root.efcNoCast = true; }
};

/* ---------- Drawn ---------- */
/* A hidden man whose shadow counts is there for the shadow maps only. (His root is taken out after 89s has made its groups, which leave him out by efcWall) */
const efcUnseenFrame0 = renderFrame;
renderFrame = function (dt) { // eslint-disable-line no-func-assign
  const U = EFC_UNSEEN; if (!U.live) return efcUnseenFrame0(dt);
  const own = Object.prototype.hasOwnProperty.call(composer, 'render') ? composer.render : null, draw = composer.render;
  composer.render = function (d) { for (const r of U.cast) r.visible = false; try { return draw.call(this, d); } finally { for (const r of U.cast) r.visible = true; } };
  try { return efcUnseenFrame0(dt); } finally { if (own) composer.render = own; else delete composer.render; efcUnseenBack(); }
};
{
  const sm = renderer.shadowMap, render = sm.render;
  sm.render = function (...a) {
    const L = EFC_UNSEEN.cast; if (!L.length || !(sm.needsUpdate || sm.autoUpdate)) return render.apply(this, a);
    const was = L.map((r) => r.visible); for (const r of L) r.visible = true;
    try { return render.apply(this, a); } finally { L.forEach((r, i) => { r.visible = was[i]; }); }
  };
}

/* ---------- The bones, when they are needed ---------- */
/* Which way each elbow and knee bends goes on from the step before (limbFrames, 06g), so it is kept up while the bones wait: a limb must not come back turned */
const EFC_UNSEEN_LIMB = [-1, 1].map((sx) => { const b = SIDE_B(sx); return [[b.jSh, b.jEl, b.jHa], [b.jHi, b.jKn, b.jFt]]; });
function efcUnseenTurn(S, k) {
  const U = EFC_UNSEEN, J = S.J, l = EFC_UNSEEN_LIMB[k & 1][k >> 1], was = S.lastN[k], n = U.up.crossVectors(U.a.subVectors(J[l[1]], J[l[0]]).normalize(), U.b.subVectors(J[l[2]], J[l[1]]).normalize());
  if (n.lengthSq() < 1e-6) n.copy(was); else n.normalize();
  if (n.dot(was) < -0.2) n.lerp(was, 0.5).normalize(); was.copy(n);
}
const efcUnseenLayout0 = layoutSoldier, efcUnseenAnim0 = animSoldier;
layoutSoldier = function (S, alive) { // eslint-disable-line no-func-assign
  const e = EFC_UNSEEN.now; if (!e || e.model !== S || !S.P) { S.efcLay = 0; return efcUnseenLayout0(S, alive); }
  const W = S.efcTurn || (S.efcTurn = [new V3(), new V3(), new V3(), new V3()]); for (let k = 0; k < 4; k++) { W[k].copy(S.lastN[k]); efcUnseenTurn(S, k); }
  S.efcLay = alive ? 1 : 2; S.P.pelvis.position.copy(S.J[J_PEL]); S.P.pelvis.position.y -= S.sink || 0; return undefined; // (where he is, for whoever asks how far)
};
animSoldier = function (e, dt) { // eslint-disable-line no-func-assign
  const U = EFC_UNSEEN; if (!U.lay || e.isPlayer || !U.on || !efcUnseenOn()) return efcUnseenAnim0(e, dt);
  U.now = e; try { return efcUnseenAnim0(e, dt); } finally { U.now = null; }
};
/* His bones now, from the joints he has: before he is drawn, or for whoever reads a bone */
function efcUnseenLay(M) { const k = M.efcLay; if (k) { M.efcLay = 0; M.efcLaid = EFC_UNSEEN.frame; for (let i = 0; i < 4; i++) M.lastN[i].copy(M.efcTurn[i]); efcUnseenLayout0(M, k === 1); } }
function efcUnseenAll() { for (const e of entities) if (e.model && e.model.efcLay) efcUnseenLay(e.model); }
efcOn('raid:begin', () => { for (const e of entities) if (e.model) { e.model.efcWall = e.model.efcSun = null; e.model.efcShade = false; } });
