/* The townswomen (22 Dec 2026): heads and a build of their own instead of the militia man's, reshaped. Four heads (bun, bob, headscarf, an old
   woman's kerchief) and two outfits (cardigan and long skirt, belted coat and trousers) in assets/characters/loya-townswomen.glb, baked by
   tools/dev/loya/build-townswomen.py in the format of the militia's pieces (93g): same skeleton, tinting and levels of detail. Who wears what
   is in EFC_PEOPLE (93l); shirt, trousers (or skirt) and scarf take the look's colours. Their hands are bare and hang from the forearm, as
   they carry nothing. Until the file is loaded, or if it fails, they are drawn as the militia in plain clothes. */
const EFC_TWOMEN = { state: '', ready: false, pieces: ['head-wbun', 'head-wbob', 'head-wscarf', 'head-wold', 'body-wskirt', 'body-wcoat'] };
const efcTwomanOf = (skin) => { const W = efcLoyaPartOn(skin) && efcPersonOf(skin); return W && W.head && EFC_LOYA_PART.g[`head-${W.head}-hi`] ? W : null; }; // (the townsmen of 93o too)
/* One piece, with this woman's hair and skin */
function efcTwomanAdd(B, skin, hi, name, W, o) {
  const v0 = B.count, C = EFC_LOYA_PART.g[name + (hi ? '-hi' : '-lo')].userData.region; efcLoyaPartAdd(B, skin, hi, name, o);
  const hair = new THREE.Color(W.tint), s = W.skin || 1;
  for (let i = v0; i < B.count; i++) {
    const r = C[i - v0], k = i * 3;
    if (r === 11) { const f = B.c[k] / 0.02; B.c[k] = hair.r * f; B.c[k + 1] = hair.g * f; B.c[k + 2] = hair.b * f; } // (the file keeps hair as a shade around 0.02)
    else if (r === 9) for (let q = 0; q < 3; q++) B.c[k + q] *= s ** (1 + q * 0.35);
    if (W.cut && name === 'body-' + W.body) efcPeopleBody(B, i, W.cut); // a build of his own (93l)
  }
}
const efcTwomanBase0 = soldierBase;
// eslint-disable-next-line no-global-assign
soldierBase = function (B, skin, hi, mark = () => {}) {
  const W = efcTwomanOf(skin); if (!W) return efcTwomanBase0(B, skin, hi, mark);
  EFC_LOYA_PART.ranges = []; mark('jambes', true);
  efcTwomanAdd(B, skin, hi, 'body-' + W.body, W); mark('torse'); mark('bras-mains');
  efcTwomanAdd(B, skin, hi, 'head-' + W.head, W);
};
/* A file of such pieces: read, checked, and everybody who wears one drawn again */
function efcTwomanLoad(file, S, then = () => {}) {
  const url = efcGlbGunUrls()[file]; if (!url || typeof THREE.GLTFLoader !== 'function') return;
  S.state = 'loading';
  new THREE.GLTFLoader().load(url, (f) => {
    try {
      const g = {}; f.scene.traverse((o) => { if (o.isMesh) g[o.name] = efcLoyaPartRead(o.geometry); });
      for (const p of S.pieces) for (const l of ['-hi', '-lo']) if (!g[p + l]) throw new Error('no ' + p + l);
      Object.assign(EFC_LOYA_PART.g, g); then(); S.ready = true; S.state = 'ready';
      if (EFC_LOYA_PART.ready) efcLoyaPartReady();
    } catch (e) { S.state = 'failed'; console.error(`[efc] ${file}: could not read the file`, e); }
  }, undefined, (e) => { S.state = 'failed'; console.warn(`[efc] ${file}: ` + (e && e.message)); });
}
efcTwomanLoad('loya-townswomen', EFC_TWOMEN);
