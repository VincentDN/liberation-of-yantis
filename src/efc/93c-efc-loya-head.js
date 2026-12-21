/* LoYa militia head proposals (Tripo P2 raw 5k & Blender-remodeled 2k GLBs, plus engine parametric fallback):
   - 'tripo-raw'     -> assets/characters/loya-rebel-head-raw.glb (default Rebel operator face, unreduced 4.7k tris, 1024px texture)
   - 'tripo-remodel' -> assets/characters/loya-rebel-head.glb     (Blender-decimated 2.1k tris, 512px nearest-filtered retro texture)
   - 'parametric'    -> engine's built-in procedural head (headPt / skinLoft in 06g-body.js)
   Each GLB is loaded once via THREE.GLTFLoader (<meta name="efc-fppack">), baked into the soldier's rest-pose space on SB.HEA
   with smooth SB.HEA -> SB.NEC -> SB.CHE skinning down into the shirt collar, and mounted as a SkinnedMesh on militia soldiers. */
const EFC_LOYA_HEAD_DEFS = {
  'tripo-raw': { file: 'loya-rebel-head-raw', nearest: false, roughness: 0.85, scale: 1, flat: 0.35, smooth: true },
  'tripo-remodel': { file: 'loya-rebel-head', nearest: false, roughness: 0.88, scale: 1, flat: 0.35, smooth: true },
};
const EFC_LOYA_HEAD = {
  variants: {
    'tripo-raw': { state: '', ready: false, geo: null, tex: null, mats: {} },
    'tripo-remodel': { state: '', ready: false, geo: null, tex: null, mats: {} },
  },
  soldiers: new Set(),
  previews: new Set(),
  get ready() { return this.variants['tripo-remodel'].ready; },
  get state() { return this.variants['tripo-remodel'].state; },
  get geo() { return this.variants['tripo-remodel'].geo; },
  get tex() { return this.variants['tripo-remodel'].tex; },
};

function efcLoyaHeadFaceId(skin) {
  if (!efcLoyaIsMil(skin) || efcLoyaPartHead(skin)) return null; // the partisan's sculpted head (93g) is in the body mesh
  const look = SKINS[skin] && SKINS[skin].loya;
  const fid = look && look.face ? look.face.id : 'tripo-remodel';
  return EFC_LOYA_HEAD_DEFS[fid] ? fid : null;
}
function efcLoyaHeadReadyFor(skin) {
  const fid = efcLoyaHeadFaceId(skin);
  return !!(fid && EFC_LOYA_HEAD.variants[fid] && EFC_LOYA_HEAD.variants[fid].ready);
}

/* Smooth the Tripo head's faceted normals: vertices that share a position (split per face or per UV island) take their average
   normal, so the face shades softly like the procedural body instead of showing every low-poly facet under the key light */
function efcLoyaHeadSmooth(P, N, n) {
  const acc = new Map(), key = (i) => `${Math.round(P[i * 3] * 2e4)},${Math.round(P[i * 3 + 1] * 2e4)},${Math.round(P[i * 3 + 2] * 2e4)}`;
  for (let i = 0; i < n; i++) {
    const k = key(i), a = acc.get(k) || [0, 0, 0];
    a[0] += N[i * 3]; a[1] += N[i * 3 + 1]; a[2] += N[i * 3 + 2]; acc.set(k, a);
  }
  for (let i = 0; i < n; i++) {
    const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1;
    N[i * 3] = a[0] / l; N[i * 3 + 1] = a[1] / l; N[i * 3 + 2] = a[2] / l;
  }
}
function efcLoyaHeadBake(g, def) {
  const root = g.scene;
  root.updateMatrixWorld(true);
  let src = null;
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (!src || /^head\b/i.test(o.name)) src = o;
  });
  if (!src) throw new Error(def.file + ': no Head mesh in GLB');
  const hm = soldierRest().mats[SB.HEA];
  const world = new THREE.Matrix4().multiplyMatrices(hm, new THREE.Matrix4().makeScale(def.scale || 1, def.scale || 1, def.scale || 1)).multiply(src.matrixWorld);
  const nMat = new THREE.Matrix3().getNormalMatrix(world);
  const g0 = src.geometry, pos = g0.attributes.position, nrm = g0.attributes.normal, uv = g0.attributes.uv, idx = g0.index;
  const n = pos.count;
  const P = new Float32Array(n * 3), PF = new Float32Array(n * 3), N = new Float32Array(n * 3), UV = new Float32Array(n * 2);
  const WI = new Uint16Array(n * 4), WW = new Float32Array(n * 4);
  const v = new V3(), lv = new V3(), vn = new V3(), fv = new V3();
  for (let i = 0; i < n; i++) {
    lv.fromBufferAttribute(pos, i).applyMatrix4(src.matrixWorld);
    v.fromBufferAttribute(pos, i).applyMatrix4(world);
    P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
    // flattened crown for flat-topped hats (EFC_LOYA_FLAT_CROWN, head frame): the skull never pokes through the lid
    fv.copy(lv); if (fv.y > EFC_LOYA_FLAT_CROWN.skull) fv.y = EFC_LOYA_FLAT_CROWN.skull;
    fv.applyMatrix4(hm);
    PF[i * 3] = fv.x; PF[i * 3 + 1] = fv.y; PF[i * 3 + 2] = fv.z;
    if (nrm) {
      vn.fromBufferAttribute(nrm, i).applyMatrix3(nMat).normalize();
      N[i * 3] = vn.x; N[i * 3 + 1] = vn.y; N[i * 3 + 2] = vn.z;
    }
    if (uv) { UV[i * 2] = uv.getX(i); UV[i * 2 + 1] = uv.getY(i); }
    // Rigid skull/face/jaw on SB.HEA; smooth neck blend SB.HEA -> SB.NEC -> SB.CHE down into the shirt collar
    if (lv.y >= -0.095) {
      WI[i * 4] = SB.HEA; WW[i * 4] = 1;
    } else if (lv.y >= -0.175) {
      const t = smoothstep(-0.095, -0.175, lv.y);
      WI[i * 4] = SB.HEA; WI[i * 4 + 1] = SB.NEC;
      WW[i * 4] = 1 - t; WW[i * 4 + 1] = t;
    } else {
      const t = smoothstep(-0.175, -0.230, lv.y);
      WI[i * 4] = SB.NEC; WI[i * 4 + 1] = SB.CHE;
      WW[i * 4] = 1 - t; WW[i * 4 + 1] = t;
    }
  }
  if (nrm && def.smooth) efcLoyaHeadSmooth(P, N, n);
  const restP = P.slice(); // head frame positions (93e hull)
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  if (nrm) geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(WI, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(WW, 4));
  if (idx) geo.setIndex(idx.clone());
  if (!nrm) geo.computeVertexNormals();
  geo.boundingSphere = new THREE.Sphere(new V3(0, 0.1, 0), 1.35);
  geo.userData.shared = true;
  geo.userData.restP = restP;
  const geoFlat = geo.clone();
  geoFlat.setAttribute('position', new THREE.BufferAttribute(PF, 3));
  geoFlat.boundingSphere = geo.boundingSphere.clone();
  geoFlat.userData.shared = true;

  const srcMat = Array.isArray(src.material) ? src.material[0] : src.material;
  const tex = srcMat && srcMat.map ? srcMat.map : null;
  if (tex) {
    if (def.nearest) {
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.anisotropy = 1;
    } else {
      tex.magFilter = THREE.LinearFilter;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
    }
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
  }
  return { geo, geoFlat, tex };
}

function efcLoyaHeadMat(fid, rel, pv = false) {
  const V = EFC_LOYA_HEAD.variants[fid], def = EFC_LOYA_HEAD_DEFS[fid];
  const k = (pv ? 'pv' : 'tp') + (rel ? 1 : 0);
  if (V.mats[k]) return V.mats[k];
  const m = new THREE.MeshStandardMaterial({
    map: V.tex,
    roughness: def.roughness,
    metalness: 0.0,
    envMapIntensity: pv ? 0.65 : 0.45,
  });
  // pushed back a hair in depth: the mesh eyes, brows and face cover sit 2 to 4 mm off the skin, closer than a 16-bit depth
  // buffer (the operator preview's render target) can separate at 1.5 m
  m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 4;
  if (rel) m.color.setRGB(0.62, 0.62, 0.62);
  else m.color.setRGB(1.02, 1.02, 1.0);
  // flatten the painted-in shading of the Tripo texture towards a mid skin tone, so the face takes the scene's light like the
  // vertex-coloured body does instead of carrying its own baked shadows (def.flat: 0 = texture as is)
  if (def.flat) m.userData.patch = m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  { vec3 skMid = vec3(0.36, 0.22, 0.16); float l = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
    diffuseColor.rgb = mix(diffuseColor.rgb, skMid * (0.85 + 0.3 * l / 0.35), ${def.flat.toFixed(2)} * smoothstep(0.12, 0.3, l)); }`); // (skin only: dark hair keeps its colour)
  };
  return (V.mats[k] = pv ? m : csmMaterial(m));
}

function efcLoyaHeadSync(S, skin, rel, pv = false) {
  if (!S || S.shadowOnly || !S.bones) return;
  const fid = efcLoyaHeadFaceId(skin);
  const V = fid ? EFC_LOYA_HEAD.variants[fid] : null;
  if (!V || !V.ready) {
    if (S.loyaHead) S.loyaHead.visible = false;
    return;
  }
  const skel = S.skel || (S.lod && ((S.lod.hi && S.lod.hi.skeleton) || (S.lod.lo && S.lod.lo.skeleton)));
  if (!skel) return;
  const look = SKINS[skin].loya, geo = look && look.hat.flat && V.geoFlat ? V.geoFlat : V.geo;
  if (!S.loyaHead) {
    const m = new THREE.SkinnedMesh(geo, efcLoyaHeadMat(fid, rel, pv));
    m.bind(skel, _RIG_ID);
    if (!pv) {
      m.customDepthMaterial = SKIN_DEPTH_MAT;
      m.userData.noPrepass = true;
      m.castShadow = true;
      m.receiveShadow = true;
    }
    m.frustumCulled = false;
    S.bones[SB.PEL].add(m);
    S.loyaHead = m;
  } else {
    if (S.loyaHead.geometry !== geo) S.loyaHead.geometry = geo;
    S.loyaHead.material = efcLoyaHeadMat(fid, rel, pv);
  }
  S.loyaHead.visible = true;
}

function efcLoyaHeadOnReady(fid) {
  for (const k of Object.keys(SOLDIER_GEOS)) {
    const raw = k.startsWith('stats') ? k.slice(5) : k;
    const skin = raw.replace(/(hi|lo)$/, '');
    if (efcLoyaHeadFaceId(skin) === fid) delete SOLDIER_GEOS[k];
  }
  for (const S of EFC_LOYA_HEAD.soldiers) {
    const L = S && S.lod;
    if (!L || efcLoyaHeadFaceId(L.skin) !== fid) continue;
    for (const k of ['hi', 'lo']) if (L[k]) L[k].geometry = soldierGeometry(L.skin, k);
    efcLoyaHeadSync(S, L.skin, L.rel, false);
  }
  for (const M of EFC_LOYA_HEAD.previews) {
    const skin = M && M.loyaSkin;
    if (!skin || efcLoyaHeadFaceId(skin) !== fid) continue;
    const pel = M.bones && M.bones[SB.PEL];
    if (pel) {
      for (const ch of pel.children) {
        if (ch.isSkinnedMesh && ch !== M.loyaHead) ch.geometry = soldierGeometry(skin, 'hi');
      }
    }
    efcLoyaHeadSync(M, skin, 0, true);
  }
  if (typeof EFC_LOYA_OP !== 'undefined' && EFC_LOYA_OP) {
    EFC_LOYA_OP.drawn = '';
    if (typeof efcLoyaOpDraw === 'function') efcLoyaOpDraw();
  }
  if (typeof efcEmit === 'function') efcEmit('loyahead:ready', fid);
}

function efcLoyaHeadLoad() {
  if (typeof efcGlbGunUrls !== 'function' || typeof THREE.GLTFLoader !== 'function') return;
  const urls = efcGlbGunUrls();
  for (const [fid, def] of Object.entries(EFC_LOYA_HEAD_DEFS)) {
    const V = EFC_LOYA_HEAD.variants[fid], url = urls[def.file];
    if (V.state || !url) continue;
    V.state = 'loading';
    new THREE.GLTFLoader().load(url, (g) => {
      try {
        const baked = efcLoyaHeadBake(g, def);
        V.geo = baked.geo; V.geoFlat = baked.geoFlat; V.tex = baked.tex; V.ready = true; V.state = 'ready';
        efcLoyaHeadOnReady(fid);
      } catch (e) {
        V.state = 'failed';
        console.error('[efc] ' + def.file + ': could not bake head', e);
      }
    }, undefined, (e) => {
      V.state = 'failed';
      console.warn('[efc] ' + def.file + ': ' + (e && e.message));
    });
  }
}

/* Strip the procedural neck loft + head skull (everything after 'bras-mains') on militia skins using a ready GLB head;
   'parametric' keeps the original procedural head & neck intact. */
const efcLoyaHeadSoldierBase = soldierBase;
// eslint-disable-next-line no-global-assign
soldierBase = function (B, skin, hi, mark = () => {}) {
  if (!efcLoyaHeadReadyFor(skin)) return efcLoyaHeadSoldierBase(B, skin, hi, mark);
  let idxBras = -1;
  efcLoyaHeadSoldierBase(B, skin, hi, (n, fp) => {
    if (n === 'bras-mains') idxBras = B.idx.length;
    mark(n, fp);
  });
  if (idxBras >= 0 && idxBras <= B.idx.length) B.idx.length = idxBras;
};

const efcLoyaHeadMakeSoldier = makeSoldier;
// eslint-disable-next-line no-global-assign
makeSoldier = function (skin, rel, weaponKey, opts = {}) {
  const model = efcLoyaHeadMakeSoldier(skin, rel, weaponKey, opts);
  if (!opts.shadowOnly) {
    EFC_LOYA_HEAD.soldiers.add(model);
    efcLoyaHeadSync(model, skin, rel);
  }
  return model;
};

const efcLoyaHeadSoldierLook = soldierLook;
// eslint-disable-next-line no-global-assign
soldierLook = function (S, skin, rel) {
  efcLoyaHeadSoldierLook(S, skin, rel);
  efcLoyaHeadSync(S, skin, rel);
};

const efcLoyaHeadSkinPvBuild = skinPvBuild;
// eslint-disable-next-line no-global-assign
skinPvBuild = function (skin) {
  const M = efcLoyaHeadSkinPvBuild(skin);
  if (efcLoyaIsMil(skin)) {
    M.loyaSkin = skin;
    EFC_LOYA_HEAD.previews.add(M);
    efcLoyaHeadSync(M, skin, 0, true);
  }
  return M;
};

const efcLoyaHeadMatsCsm = soldierMatsCsm;
// eslint-disable-next-line no-global-assign
soldierMatsCsm = function () {
  efcLoyaHeadMatsCsm();
  for (const V of Object.values(EFC_LOYA_HEAD.variants))
    for (const k in V.mats) if (k.startsWith('tp')) csmMaterial(V.mats[k]);
};

efcLoyaHeadLoad();
