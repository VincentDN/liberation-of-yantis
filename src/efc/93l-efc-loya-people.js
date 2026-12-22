/* LoYa: the people of the island who are no fighters (GREATEST.md W44): women and men, young and old, for the towns (99e). No new model:
   the pieces of the militia's own body and wardrobe (93g, 93h) are reshaped while they are put together, and what a townsperson needs
   besides (hair, a bun, a headscarf, a skirt) is built here in the same low-poly way, on the same skeleton. A person is a number behind the
   plain skin id (93k): 'loya~0002p3' wears look 2 as person 3. All of it is in the soldier's rest pose: metres, facing -z. */
const EFC_PEOPLE = [ // size: the whole figure; torso, arm, leg: how wide; hip: added at the hips; belly: m to the front; jaw, nose: of the face; beard: colour or null for none; soft: a woman's brows, eyes and cheeks
  null, // 0: as the militia is
  { id: 'woman', soft: true, size: 0.93, torso: 0.83, arm: 0.82, leg: 0.9, hip: 0.06, jaw: 0.84, nose: 0.3, beard: null, hair: 'bun', tint: '#2a1a10' },
  { id: 'scarf-woman', soft: true, size: 0.91, torso: 0.87, arm: 0.85, leg: 0.95, hip: 0.1, jaw: 0.87, nose: 0.45, beard: null, hair: 'headscarf', skirt: 0.36 },
  { id: 'old-woman', soft: true, size: 0.87, torso: 0.93, arm: 0.86, leg: 0.95, hip: 0.12, belly: 0.03, jaw: 0.88, nose: 0.95, beard: null, hair: 'headscarf', skirt: 0.26, stoop: true, tint: '#8d8a84' },
  { id: 'young-woman', soft: true, size: 0.945, torso: 0.8, arm: 0.78, leg: 0.86, hip: 0.05, jaw: 0.82, nose: 0.25, beard: null, hair: 'bob', tint: '#4a2a14' },
  { id: 'old-man', size: 0.95, torso: 0.92, arm: 0.88, leg: 0.92, belly: 0.03, jaw: 0.97, nose: 1.2, beard: '#a8a49c', tint: '#a8a49c', stoop: true },
  { id: 'heavy-man', size: 0.99, torso: 1.1, arm: 1.08, leg: 1.08, belly: 0.075, jaw: 1.12, nose: 1.1, beard: null, tint: '#1f1510' },
  { id: 'young-man', size: 0.97, torso: 0.84, arm: 0.84, leg: 0.88, jaw: 0.9, nose: 0.85, beard: null, tint: '#3b2413' },
];
const efcPersonOf = (skin) => { const m = /^loya~\d+p(\d+)$/.exec(skin); return (m && EFC_PEOPLE[+m[1]]) || null; };
function efcPersonSkin(look, n) { const id = efcPlainSkin(look, 'r1') + (n || ''); efcLoyaRegister(id); return id; }

const EFC_PEOPLE_ARM = new Set([SB.UAL, SB.ELL, SB.FAL, SB.TWL, SB.HAL, SB.UAR, SB.ELR, SB.FAR, SB.TWR, SB.HAR]), EFC_PEOPLE_LEG = new Set([SB.THL, SB.KNL, SB.SHL, SB.THR, SB.KNR, SB.SHR, SB.SHHL, SB.SHHR]);
const _ppl = { a: new V3(), b: new V3(), p: new V3(), q: new V3() };
/* p moved towards the line a-b, so what is left of the distance is k */
function efcPeopleThin(p, a, b, k) {
  const { q } = _ppl; q.copy(b).sub(a); const t = clamp(((p.x - a.x) * q.x + (p.y - a.y) * q.y + (p.z - a.z) * q.z) / q.lengthSq(), 0, 1);
  q.multiplyScalar(t).add(a); p.sub(q).multiplyScalar(k).add(q);
}
/* One vertex of a body piece: chest, belly and hips by what the spine carries of it, arms and legs towards their own bones */
function efcPeopleBody(B, i, W) {
  const J = soldierRest().J, p = _ppl.p.set(B.p[i * 3], B.p[i * 3 + 1], B.p[i * 3 + 2]); let arm = 0, leg = 0;
  for (let q = 0; q < 4; q++) { const s = B.si[i * 4 + q], w = B.sw[i * 4 + q]; if (EFC_PEOPLE_ARM.has(s)) arm += w; else if (EFC_PEOPLE_LEG.has(s)) leg += w; }
  const L = p.x < 0, core = Math.max(0, 1 - arm - leg), y = p.y, bell = (c, r) => Math.max(0, 1 - ((y - c) / r) ** 2);
  const x0 = p.x, z0 = p.z, slim = lerp(1, W.torso, core), hip = 1 + (W.hip || 0) * bell(0.95, 0.17) * (core + leg);
  if (arm > 0) { const s = L ? 3 : 6, low = y < J[s + 1].y + 0.02 && Math.abs(p.z) > 0.1; efcPeopleThin(p, J[low ? s + 1 : s], J[low ? s + 2 : s + 1], lerp(1, W.arm, arm)); p.x -= (L ? -1 : 1) * 0.16 * (1 - W.torso) * arm * smoothstep(J[s].y - 0.3, J[s].y, y) * 0.8; }
  if (leg > 0) { const s = L ? 9 : 12, low = y < J[s + 1].y; efcPeopleThin(p, J[low ? s + 1 : s], J[low ? s + 2 : s + 1], lerp(1, W.leg, leg)); }
  p.x = p.x + x0 * (slim - 1) + x0 * (hip - 1); p.z = p.z + z0 * (lerp(1, slim, 0.6) - 1) + z0 * (hip - 1) * 0.7;
  if (W.belly && z0 < 0) p.z -= W.belly * bell(1.1, 0.24) * core * clamp(-z0 / 0.12, 0, 1);
  B.p[i * 3] = p.x; B.p[i * 3 + 1] = p.y; B.p[i * 3 + 2] = p.z;
}
/* One vertex of the head: jaw and nose */
function efcPeopleHead(B, i, W, region) {
  const k = i * 3, y = B.p[k + 1], z = B.p[k + 2], low = smoothstep(1.645, 1.575, y), neck = smoothstep(1.53, 1.47, y);
  B.p[k] *= lerp(1, W.jaw, low * (1 - neck)) * lerp(1, lerp(1, W.torso, 0.8), neck);
  const nose = smoothstep(0.028, 0.012, Math.abs(B.p[k])) * smoothstep(1.592, 1.602, y) * smoothstep(1.655, 1.635, y) * smoothstep(-0.128, -0.14, z);
  B.p[k + 2] = z + nose * (-0.13 - z) * (1 - W.nose);
  if (!W.soft || z > -0.06) return;
  const x = Math.abs(B.p[k]);
  if (region === 9 && y < 1.66) { // rounder cheeks: the light takes them as one curve
    const n = _ppl.p.set(B.p[k], (y - 1.62) * 0.6, z + 0.03).normalize(), m = _ppl.q.set(B.n[k], B.n[k + 1], B.n[k + 2]).lerp(n, x > 0.018 ? 0.75 : 0.35).normalize(); B.n[k] = m.x; B.n[k + 1] = m.y; B.n[k + 2] = m.z;
  }
  if (region === 11 && y > 1.632 && y < 1.668 && x < 0.056) { // brows: thin, a little higher, the inner ends up instead of down
    B.p[k + 1] = 1.6475 + (y - 1.6475) * 0.5 + 0.001 + 0.004 * smoothstep(0.045, 0.01, x);
  } else if (region === 10) B.p[k + 1] = 1.623 + (y - 1.623) * 1.12;
}

const efcPeopleAdd0 = efcLoyaPartAdd;
efcLoyaPartAdd = function (B, skin, hi, name, o = {}) {
  const W = efcPersonOf(skin); if (!W) { efcPeopleAdd0(B, skin, hi, name, o); return; }
  const scarf = W.hair === 'headscarf';
  if (name === 'scalp' && W.hair) { efcPeopleHair(B, skin, hi, W); if (scarf) return; }
  if (scarf && (name === 'scarf' || name === 'gaiter')) return; // (the headscarf is tied under the chin)
  const v0 = B.count, C = EFC_LOYA_PART.g[name + (hi ? '-hi' : '-lo')].userData.region; efcPeopleAdd0(B, skin, hi, name, o);
  const head = name === 'face' || name === 'jaw', body = /^(legs|body|jacket)/.test(name), hair = new THREE.Color(W.tint || '#1c130d'), beard = W.beard ? new THREE.Color(W.beard) : null;
  for (let i = v0; i < B.count; i++) {
    if (body) efcPeopleBody(B, i, W); else if (head) efcPeopleHead(B, i, W, C[i - v0]);
    if (C[i - v0] !== 11) continue; // painted hair: the scalp, the brows, the beard
    const k = i * 3, up = B.p[k + 1] > 1.625 || B.p[k + 2] > -0.04, c = name === 'scalp' || up ? hair : beard;
    if (c) { B.c[k] = c.r; B.c[k + 1] = c.g; B.c[k + 2] = c.b; } else { B.c[k] = 0.3; B.c[k + 1] = 0.161; B.c[k + 2] = 0.102; } // shaved: skin
  }
  if (name === 'legs' && W.skirt) efcPeopleSkirt(B, skin, hi, W);
};

/* A sheet of rows x cols points, f(row, col) -> [x, y, z], with the skin weights w(x, y) -> [[bone, weight]..] */
function efcPeopleSheet(B, rows, cols, f, tile, col, w) {
  const v0 = B.count, P = [], N = [], uv = GEAR_TILE[tile];
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) P.push(f(r / rows, c / cols));
  const at = (r, c) => P[clamp(r, 0, rows) * (cols + 1) + clamp(c, 0, cols)], u = new V3(), v = new V3();
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
    const a = at(r, c - 1), b = at(r, c + 1), d = at(r - 1, c), e = at(r + 1, c); u.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); v.set(e[0] - d[0], e[1] - d[1], e[2] - d[2]);
    const n = v.cross(u); if (n.lengthSq() < 1e-12) n.set(0, 1, 0); N.push(n.normalize().toArray());
  }
  P.forEach((p, i) => {
    B.p.push(...p); B.n.push(...N[i]); B.uv.push(uv[0], uv[1]); B.c.push(col.r, col.g, col.b);
    const W = w(p[0], p[1]); for (let q = 0; q < 4; q++) B.si.push(W[q] ? W[q][0] : 0); for (let q = 0; q < 4; q++) B.sw.push(W[q] ? W[q][1] : 0);
  });
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = v0 + r * (cols + 1) + c, b = a + 1, d = a + cols + 1, e = d + 1; B.idx.push(a, b, d, b, e, d); }
  EFC_LOYA_PART.ranges.push([v0, B.count]);
}
const efcPeopleOnHead = (x, y) => { const n = smoothstep(1.54, 1.45, y); return n > 0 ? [[SB.HEA, 1 - n], [SB.CHE, n]] : [[SB.HEA, 1]]; };
/* Hair or a headscarf: a cap over the skull that hangs down behind and beside the face. The angle runs round the head from the front edge on one side to the other */
function efcPeopleHair(B, skin, hi, W) {
  const scarf = W.hair === 'headscarf', G = skinGear(skin), col = scarf ? G.neck.clone() : new THREE.Color(W.tint), rows = hi ? 12 : 7, cols = hi ? 20 : 10;
  const top = 1.752 + (scarf ? 0.008 : 0.006), hem = scarf ? 1.475 : W.hair === 'bob' ? 1.525 : 1.6, grow = scarf ? 0.006 : 0.003;
  const f = (r, c) => {
    const y = r < 0.5 ? lerp(top, 1.655, 1 - Math.cos(r * Math.PI)) : lerp(1.655, hem, (r - 0.5) * 2), k = y > 1.655 ? Math.sqrt(Math.max(0, 1 - ((y - 1.655) / (top - 1.655)) ** 2)) : 1;
    const down = smoothstep(1.655, hem, y), rx = (0.097 + grow) * (scarf ? 1 - 0.16 * down : 1 + 0.03 * down), rz = (0.108 + grow) * (scarf ? 1 - 0.2 * down : 1 - 0.08 * down);
    // how far round from the front the face is left open
    const face = smoothstep(1.7, 1.672, y) * (scarf ? 1.02 : W.hair === 'bun' ? lerp(1.2, 2.5, down) : 1.35), chin = scarf ? smoothstep(1.53, 1.56, y) : 1, open = face * chin;
    const a = lerp(open, TAU - open, c); // 0: straight ahead
    const edge = open > 0.05 ? 1 - 0.16 * Math.max(0, 1 - Math.min(c, 1 - c) * cols * 0.7) : 1; // the front edge turns in to the face
    const under = scarf && y < 1.56 ? smoothstep(1.56, 1.5, y) : 0, front = Math.max(0, Math.cos(a));
    return [Math.sin(a) * rx * k * edge, y, -0.03 - Math.cos(a) * rz * k * edge + under * front * 0.012];
  };
  efcPeopleSheet(B, rows, cols, f, 'fab', col, efcPeopleOnHead);
  const ball = (x, y, z, s, m) => efcPeopleSheet(B, hi ? 6 : 3, hi ? 10 : 6, (r, c) => { const t = r * Math.PI, a = c * TAU; return [x - Math.sin(t) * Math.cos(a) * s, y + Math.cos(t) * s * m, z + Math.sin(t) * Math.sin(a) * s]; }, 'fab', col, efcPeopleOnHead);
  if (W.hair === 'bun') ball(0, 1.69, 0.098, 0.036, 0.9);
  if (scarf) ball(0, 1.522, -0.128, 0.015, 0.8); // the knot
}
/* A skirt from under the jacket to y = W.skirt; each half goes with its own leg */
function efcPeopleSkirt(B, skin, hi, W) {
  const G = skinGear(skin), col = G.pants.clone().multiplyScalar(0.9), top = 1.0, n = hi ? 22 : 12;
  const w = (x, y) => { const d = smoothstep(0.98, 0.78, y), r = smoothstep(-0.11, 0.11, x); return d < 0.01 ? [[SB.PEL, 1]] : [[SB.PEL, 1 - d], [SB.THL, d * (1 - r)], [SB.THR, d * r]]; };
  const f = (r, c) => { const a = c * TAU, y = lerp(top, W.skirt, r), k = smoothstep(0, 0.35, r), fold = 1 + 0.035 * Math.sin(a * 7) * r; return [Math.sin(a) * lerp(0.165, 0.235, k) * fold * (1 + 0.12 * r), y, -Math.cos(a) * lerp(0.125, 0.185, k) * fold * (1 + 0.22 * r) - 0.005]; };
  efcPeopleSheet(B, hi ? 8 : 5, n, f, 'fab', col, w);
}
