/* LoYa: the people of the island who are no fighters (GREATEST.md W44): women and men, young and old, for the towns (99e). The women have heads
   and a build of their own (93m). For the men the pieces of the militia's body and wardrobe (93g, 93h) are reshaped while they are put
   together, on the same skeleton. A person is a number behind the plain skin id (93k): 'loya~0002p3' wears look 2 as person 3. All of it is
   in the soldier's rest pose: metres, facing -z. */
const EFC_PEOPLE = [ // size: the whole figure; tint: hair. Women: head, body = pieces of 93m; skin: darker or lighter than the model.
  // Men: torso, arm, leg: how wide; belly: m to the front; jaw, nose: of the face; beard: colour or null for none
  null, // 0: as the militia is
  { id: 'woman', size: 0.93, head: 'wbun', body: 'wcoat', tint: '#2a1a10' },
  { id: 'scarf-woman', size: 0.92, head: 'wscarf', body: 'wskirt', tint: '#1d120c' },
  { id: 'old-woman', size: 0.875, head: 'wold', body: 'wskirt', stoop: true, tint: '#5f5d59', skin: 0.94 },
  { id: 'young-woman', size: 0.945, head: 'wbob', body: 'wcoat', tint: '#5a2c18' },
  { id: 'old-man', size: 0.95, torso: 0.92, arm: 0.88, leg: 0.92, belly: 0.03, jaw: 0.97, nose: 1.2, beard: '#a8a49c', tint: '#a8a49c', stoop: true },
  { id: 'heavy-man', size: 0.99, torso: 1.1, arm: 1.08, leg: 1.08, belly: 0.075, jaw: 1.12, nose: 1.1, beard: null, tint: '#1f1510' },
  { id: 'young-man', size: 0.97, torso: 0.84, arm: 0.84, leg: 0.88, jaw: 0.9, nose: 0.85, beard: null, tint: '#3b2413' },
  { id: 'bun-woman', size: 0.915, head: 'wbun', body: 'wskirt', tint: '#15100d', skin: 0.86 },
  { id: 'bob-woman', size: 0.93, head: 'wbob', body: 'wskirt', tint: '#2b1b12', skin: 0.92 },
  // the band's women (93n): the militia's own clothes, cut to a woman's build; face: the head of 93m, bare: the one worn without a hat; wear: what she puts on until the player dresses her
  { id: 'mila', torso: 0.8, arm: 0.75, leg: 0.86, face: 'wbun', tint: '#2a1a10' },
  { id: 'ivana', torso: 0.82, arm: 0.78, leg: 0.87, face: 'wbob', tint: '#1b120d', skin: 0.95 },
  { id: 'lena', torso: 0.78, arm: 0.73, leg: 0.84, face: 'wbob', bare: 'wscarf', wear: { hat: 'none' }, tint: '#3a1e11' },
  { id: 'sara', torso: 0.8, arm: 0.76, leg: 0.86, face: 'wbun', tint: '#15100d', skin: 0.84 },
];
/* p: plain clothes (93k); w: a woman of the band in her kit (93n), with an h behind it at home (98j) */
const efcPersonOf = (skin) => { const m = /^loya~\d+[pw](\d+)[hbn]?$/.exec(skin); return (m && EFC_PEOPLE[+m[1]]) || null; };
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
  const x0 = p.x, z0 = p.z, slim = lerp(1, W.torso, core);
  if (arm > 0) { const s = L ? 3 : 6, low = y < J[s + 1].y + 0.02 && Math.abs(p.z) > 0.1; efcPeopleThin(p, J[low ? s + 1 : s], J[low ? s + 2 : s + 1], lerp(1, W.arm, arm)); p.x -= (L ? -1 : 1) * 0.16 * (1 - W.torso) * arm * smoothstep(J[s].y - 0.3, J[s].y, y) * 0.8; }
  if (leg > 0) { const s = L ? 9 : 12, low = y < J[s + 1].y; efcPeopleThin(p, J[low ? s + 1 : s], J[low ? s + 2 : s + 1], lerp(1, W.leg, leg)); }
  p.x = p.x + x0 * (slim - 1); p.z = p.z + z0 * (lerp(1, slim, 0.6) - 1);
  if (W.belly && z0 < 0) p.z -= W.belly * bell(1.1, 0.24) * core * clamp(-z0 / 0.12, 0, 1);
  B.p[i * 3] = p.x; B.p[i * 3 + 1] = p.y; B.p[i * 3 + 2] = p.z;
}
/* One vertex of the head: jaw and nose */
function efcPeopleHead(B, i, W) {
  const k = i * 3, y = B.p[k + 1], z = B.p[k + 2], low = smoothstep(1.645, 1.575, y), neck = smoothstep(1.53, 1.47, y);
  B.p[k] *= lerp(1, W.jaw, low * (1 - neck)) * lerp(1, lerp(1, W.torso, 0.8), neck);
  const nose = smoothstep(0.028, 0.012, Math.abs(B.p[k])) * smoothstep(1.592, 1.602, y) * smoothstep(1.655, 1.635, y) * smoothstep(-0.128, -0.14, z);
  B.p[k + 2] = z + nose * (-0.13 - z) * (1 - W.nose);
}

const efcPeopleAdd0 = efcLoyaPartAdd;
efcLoyaPartAdd = function (B, skin, hi, name, o = {}) {
  const W = efcPersonOf(skin); if (!W || W.head) { efcPeopleAdd0(B, skin, hi, name, o); return; }
  const v0 = B.count, C = EFC_LOYA_PART.g[name + (hi ? '-hi' : '-lo')].userData.region; efcPeopleAdd0(B, skin, hi, name, o);
  const head = name === 'face' || name === 'jaw', body = /^(legs|body|jacket)/.test(name), hair = new THREE.Color(W.tint || '#1c130d'), beard = W.beard ? new THREE.Color(W.beard) : null;
  for (let i = v0; i < B.count; i++) {
    if (body) efcPeopleBody(B, i, W); else if (head) efcPeopleHead(B, i, W);
    if (C[i - v0] !== 11) continue; // painted hair: the scalp, the brows, the beard
    const k = i * 3, up = B.p[k + 1] > 1.625 || B.p[k + 2] > -0.04, c = name === 'scalp' || up ? hair : beard;
    if (c) { B.c[k] = c.r; B.c[k + 1] = c.g; B.c[k + 2] = c.b; } else { B.c[k] = 0.3; B.c[k + 1] = 0.161; B.c[k + 2] = 0.102; } // shaved: skin
  }
};
