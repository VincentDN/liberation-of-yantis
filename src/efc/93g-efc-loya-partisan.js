/* The island partisan (Vincent, 21 Dec 2026: option 4 of the militia redesign): the militia's low-poly body, head, hat and rucksack.
   One GLB of vertex-coloured pieces already in the soldier's rest pose with the engine's bone weights
   (assets/characters/loya-partisan.glb, baked by tools/dev/loya/build-partisan.py), merged into the soldier's own geometry like every
   built piece: same skeleton, poses, material, levels of detail and baked shade; no texture of its own. The rifle hands stay the engine's.
   Cosmetics tint it: shirt = field jacket, trousers, face cover, hat, and the backpack entry's colours for rucksack and rig.
   The sculpted head wears the face cover and the boonie; any other hat or neck piece keeps the earlier Tripo head and its fitted
   pieces (93b, 93c, 93e) on the new body. Until the file is loaded, or if it fails, the militia keeps its earlier body. */
const EFC_LOYA_PART = { state: '', ready: false, g: {}, ranges: [], onReady: null };
/* Region id (vertex colour alpha) -> cosmetic colour (skinGear key, null = its own colour) and gear tile (surface) */
const EFC_LOYA_PART_REGIONS = [
  ['shirt', 'fab'], ['pants', 'nyl'], ['neck', 'fab'], ['beanie', 'fab'], ['rig', 'fab'], ['packBody', 'fab'],
  [null, 'leat'], [null, 'metD'], [null, 'leat'], [null, 'paint'], [null, 'eye'], [null, 'paint'], [null, 'fab'], [null, 'tag'],
];
const efcLoyaPartOn = (skin) => EFC_LOYA_PART.ready && efcLoyaIsMil(skin) && !!SKINS[skin].loya;
/* The sculpted head: face cover and boonie, as designed */
function efcLoyaPartHead(skin) {
  const L = efcLoyaPartOn(skin) && SKINS[skin].loya;
  return !!(L && L.neck.face && L.hat.shape === 'boonie' && L.face.id !== 'parametric');
}

/* Adds piece 'name' in the wanted level of detail to B, coloured for the outfit */
function efcLoyaPartAdd(B, skin, hi, name) {
  const g = EFC_LOYA_PART.g[name + (hi ? '-hi' : '-lo')], G = skinGear(skin), A = g.attributes, v0 = B.count, n = A.position.count;
  const P = A.position, N = A.normal, C = A.color, J = A.skinIndex, W = A.skinWeight, col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const [key, tile] = EFC_LOYA_PART_REGIONS[g.userData.region[i]], uv = GEAR_TILE[tile], k = i * 3;
    col.setRGB(C[k], C[k + 1], C[k + 2]);
    if (key) col.multiply(G[key]);
    B.p.push(P.getX(i), P.getY(i), P.getZ(i)); B.n.push(N[k], N[k + 1], N[k + 2]);
    B.uv.push(uv[0], uv[1]); B.c.push(col.r, col.g, col.b);
    for (let q = 0; q < 4; q++) { B.si.push(J[i * 4 + q]); B.sw.push(W[i * 4 + q]); }
  }
  const I = g.index.array;
  for (let i = 0; i < I.length; i++) B.idx.push(I[i] + v0);
  EFC_LOYA_PART.ranges.push([v0, B.count]);
}
/* Copies the triangles of builder T from index i0 on whose first vertex passes 'keep' into B */
function efcLoyaPartCopy(B, T, i0, i1, keep) {
  const map = new Map();
  for (let t = i0; t < i1; t += 3) {
    if (!keep(T.idx[t])) continue;
    for (let q = 0; q < 3; q++) {
      const v = T.idx[t + q];
      let m = map.get(v);
      if (m === undefined) {
        m = B.count; map.set(v, m);
        for (const [a, w] of [['p', 3], ['n', 3], ['uv', 2], ['c', 3], ['si', 4], ['sw', 4]]) for (let e = 0; e < w; e++) B[a].push(T[a][v * w + e]);
      }
      B.idx.push(m);
    }
  }
}

/* Body: the sculpted legs and jacket; from the engine's own base only the hands on the rifle, and its head where the look has one */
const efcLoyaPartBaseBase = soldierBase;
// eslint-disable-next-line no-global-assign
soldierBase = function (B, skin, hi, mark = () => {}) {
  EFC_LOYA_PART.ranges = [];
  if (!efcLoyaPartOn(skin)) return efcLoyaPartBaseBase(B, skin, hi, mark);
  const T = new SkinBuilder(), at = {};
  efcLoyaPartBaseBase(T, skin, hi, (n) => { at[n] = T.idx.length; });
  efcLoyaPartAdd(B, skin, hi, 'legs'); mark('jambes', true);
  efcLoyaPartAdd(B, skin, hi, 'body'); mark('torse');
  const hand = new Set([SB.HAR, SB.HLS, SB.HLG]);
  efcLoyaPartCopy(B, T, at.torse, at['bras-mains'], (v) => T.sw[v * 4] === 1 && hand.has(T.si[v * 4])); mark('bras-mains');
  if (efcLoyaPartHead(skin)) efcLoyaPartAdd(B, skin, hi, 'head');
  else efcLoyaPartCopy(B, T, at['bras-mains'], T.idx.length, () => true);
};
const efcLoyaPartBootsBase = soldierBoots;
// eslint-disable-next-line no-global-assign
soldierBoots = function (B, skin, hi) { if (!efcLoyaPartOn(skin)) efcLoyaPartBootsBase(B, skin, hi); };
const efcLoyaPartVestBase = soldierVest;
// eslint-disable-next-line no-global-assign
soldierVest = function (B, skin, hi) { if (!efcLoyaPartOn(skin)) efcLoyaPartVestBase(B, skin, hi); };
/* Recognition bands: the armband and the sculpted hat's band are part of the pieces; earlier hats keep theirs */
const efcLoyaPartTagsBase = skinTags;
// eslint-disable-next-line no-global-assign
skinTags = function (B, skin, hi) {
  if (!efcLoyaPartOn(skin)) efcLoyaPartTagsBase(B, skin, hi);
  else if (!efcLoyaPartHead(skin)) efcLoyaTagHead(B, skin, hi);
};
/* Hat and rucksack; called first by efcLoyaMilModel (93b). True: the head is complete, nothing else to fit on it */
function efcLoyaPartModel(B, skin, hi) {
  if (!efcLoyaPartOn(skin)) return false;
  efcLoyaPartAdd(B, skin, hi, 'pack');
  if (!efcLoyaPartHead(skin)) return false;
  efcLoyaPartAdd(B, skin, hi, 'hat');
  return true;
}
/* Operator views: the armour item's prop would stick out of the sculpted chest rig; the plates sit under the jacket (as the item
   pack already gives way to the rucksack) */
const efcLoyaPartGearBase = efcOperatorGear;
// eslint-disable-next-line no-global-assign
efcOperatorGear = function (view) {
  const inv = view.inv;
  if (!efcLoyaPartOn(view.skin) || !(inv && inv.slots.armor)) return efcLoyaPartGearBase(view);
  view.inv = { ...inv, slots: { ...inv.slots, armor: null } };
  try { return efcLoyaPartGearBase(view); } finally { view.inv = inv; }
};
/* The pieces are sculpted heavy already: the heavy build (76-efc-bulk-body.js) only touches what the engine built */
const efcLoyaPartBulkBase = efcBulkInflate;
// eslint-disable-next-line no-global-assign
efcBulkInflate = function (geo, bulk) {
  const A = geo.attributes.position.array, keep = EFC_LOYA_PART.ranges.map(([a, b]) => [a * 3, A.slice(a * 3, b * 3)]);
  EFC_LOYA_PART.ranges = [];
  efcLoyaPartBulkBase(geo, bulk);
  for (const [at, P] of keep) A.set(P, at);
};

/* Cloth stretched by a pose (armpit, crotch) can turn its smoothed normal away from the camera while the facet still faces it, and
   grazing light then paints the facet white: a facet whose smoothed normal faces away, or is far off its own, takes its flat normal (every soldier shares this shader) */
const efcLoyaPartSheenBase = gearSheenPatch;
// eslint-disable-next-line no-global-assign
gearSheenPatch = function (s) {
  efcLoyaPartSheenBase(s);
  s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec3 lyF = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
  normal = normalize(mix(lyF, normal, smoothstep(-0.05, 0.03, dot(normal, normalize(vViewPosition))) * smoothstep(0.35, 0.65, dot(normal, lyF))));
}`);
};

/* ---------- Loading ---------- */
/* Plain arrays from the file's packed attributes: colours decoded (square-rooted; cosmetic regions as shade / 4), region ids apart */
function efcLoyaPartRead(geo) {
  const A = geo.attributes, n = A.position.count, num = (a, k, i) => a.array[(a.isInterleavedBufferAttribute ? i * a.data.stride + a.offset : i * a.itemSize) + k];
  const raw = (a) => ({ array: a.isInterleavedBufferAttribute ? a.data.array : a.array, isInterleavedBufferAttribute: a.isInterleavedBufferAttribute, data: a.data, offset: a.offset, itemSize: a.itemSize });
  const Na = raw(A.normal), Ca = raw(A.color), Ja = raw(A.skinIndex), Wa = raw(A.skinWeight);
  const N = new Float32Array(n * 3), C = new Float32Array(n * 3), J = new Uint8Array(n * 4), W = new Float32Array(n * 4), region = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const r = (region[i] = num(Ca, 3, i)), tint = !!EFC_LOYA_PART_REGIONS[r][0], l = Math.hypot(num(Na, 0, i), num(Na, 1, i), num(Na, 2, i)) || 1;
    for (let k = 0; k < 3; k++) { N[i * 3 + k] = num(Na, k, i) / l; const c = (num(Ca, k, i) / 255) ** 2; C[i * 3 + k] = tint ? c * 4 : c ** (EFC_LOYA_PART_REGIONS[r][1] === 'leat' || r === 7 || r >= 11 ? 1.7 : 1); } // (skinGear colours are darker than their hex: own colours follow)
    for (let k = 0; k < 4; k++) { J[i * 4 + k] = num(Ja, k, i); W[i * 4 + k] = num(Wa, k, i) / 255; }
  }
  return { attributes: { position: A.position, normal: N, color: C, skinIndex: J, skinWeight: W }, index: geo.index, userData: { region } };
}
/* The file is in: every militia soldier and preview already built takes the new body */
function efcLoyaPartReady() {
  for (const k of Object.keys(SOLDIER_GEOS)) if (efcLoyaIsMil(k.replace(/^stats/, ''))) delete SOLDIER_GEOS[k];
  for (const S of EFC_LOYA_HEAD.soldiers) {
    const L = S && S.lod;
    if (!L || !efcLoyaIsMil(L.skin)) continue;
    for (const k of ['hi', 'lo']) if (L[k]) L[k].geometry = soldierGeometry(L.skin, k);
    efcLoyaHeadSync(S, L.skin, L.rel, false);
  }
  for (const M of EFC_LOYA_HEAD.previews) {
    if (!M || !M.loyaSkin || !M.bones) continue;
    for (const ch of M.bones[SB.PEL].children) if (ch.isSkinnedMesh && ch !== M.loyaHead) ch.geometry = soldierGeometry(M.loyaSkin, 'hi');
    efcLoyaHeadSync(M, M.loyaSkin, 0, true);
  }
  EFC_LOYA_OP.drawn = ''; efcLoyaOpDraw();
  efcEmit('loyahead:ready', 'partisan');
}
function efcLoyaPartLoad() {
  const url = efcGlbGunUrls()['loya-partisan'], S = EFC_LOYA_PART;
  if (S.state || !url || typeof THREE.GLTFLoader !== 'function') return;
  S.state = 'loading';
  new THREE.GLTFLoader().load(url, (f) => {
    try {
      f.scene.traverse((o) => { if (o.isMesh) S.g[o.name] = efcLoyaPartRead(o.geometry); });
      for (const p of ['legs', 'body', 'head', 'hat', 'pack']) for (const l of ['-hi', '-lo']) if (!S.g[p + l]) throw new Error('no ' + p + l);
      S.ready = true; S.state = 'ready';
      efcLoyaPartReady();
    } catch (e) { S.ready = false; S.state = 'failed'; console.error('[efc] loya-partisan: could not read the militia body', e); }
  }, undefined, (e) => { S.state = 'failed'; console.warn('[efc] loya-partisan: ' + (e && e.message)); });
}
efcLoyaPartLoad();
