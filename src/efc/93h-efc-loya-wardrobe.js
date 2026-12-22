/* The partisan's wardrobe (Vincent, 21 Dec 2026: "every hat and scarf fitted to the new head, plus a few differently shaped jackets,
   rigs and packs"): pieces made to fit the sculpted body of 93g, same format and tinting, in assets/characters/loya-wardrobe.glb
   (baked by tools/dev/loya/build-wardrobe.py).
   - Head: face (always), jaw (unless a face cover), scalp (unless a hat or wrap hides it), then beanie, boonie, wrap or band, and
     scarf, gaiter or mask. The head band and the wrap are baked in the hat's region and take the band's colour.
   - Hood: a recon hood with its mantle over the shoulders, webbing netted over it and the seahorse patch (22 Dec); in the hat slot, with
     stored moves to the other jackets like the rigs. It is built by tools/dev/loya/wardrobe_hood.py.
   - Jackets: field, smock, vest, coat. The field jacket with its field rig stays the original sculpt (93g's 'body'); the clean field
     jacket is for the other rigs.
   - Rigs: vest, bandolier, chest; one mesh each on the field jacket, with stored moves to the other jackets (_FIT1.. in the file).
   - Packs: crate, day, duffel; the original rucksack is 93g's 'pack'. They sit against the back of the jacket worn.
   Until the file is loaded, or if it fails, looks fall back to what 93g and the older head can show. */
const EFC_LOYA_WARD = {
  state: '', ready: false,
  pieces: ['face', 'jaw', 'scalp', 'beanie', 'wrap', 'band', 'boonie', 'mask', 'scarf', 'gaiter', 'jacket-field', 'jacket-smock', 'jacket-vest', 'jacket-coat',
    'rig-vest', 'rig-bandolier', 'rig-chest', 'pack-crate', 'pack-day', 'pack-duffel', 'hood'],
  jackets: ['field', 'smock', 'vest', 'coat'],                 // order of the rigs' fits
  back: { field: 0, smock: 0.026, vest: 0.005, coat: 0.016 },  // how much further back each jacket's back lies (metres)
};
const efcLoyaWardOn = (skin) => EFC_LOYA_WARD.ready && efcLoyaPartOn(skin);
const efcLoyaWardHead = (skin) => efcLoyaWardOn(skin) && (SKINS[skin].loya.face.id === 'tripo-remodel' || SKINS[skin].loya.hat.shape === 'hood'); // (the older heads have no hood of their own)
const efcLoyaWardJacket = (skin) => (efcLoyaWardOn(skin) && SKINS[skin].loya.shirt.shape) || 'field';

/* Collars, the smock's own hood and the tops of the straps go when the recon hood covers them (the bake measures the same: under() in wardrobe_hood.py) */
const efcLoyaWardUnder = (skin) => (efcLoyaWardHead(skin) && SKINS[skin].loya.hat.shape === 'hood' ? (x, y, z) => y > (z > 0 ? 1.4 : 1.44) && Math.hypot(x, z + 0.035) < 0.215 : null);
/* Jacket and rig. False: the original sculpt covers it */
function efcLoyaWardBody(B, skin, hi) {
  if (!efcLoyaWardOn(skin)) return false;
  const j = efcLoyaWardJacket(skin), r = SKINS[skin].loya.rig.shape || 'vest';
  if (j === 'field' && r === 'vest') return false;
  const skip = efcLoyaWardUnder(skin);
  efcLoyaPartAdd(B, skin, hi, 'jacket-' + j, { skip });
  efcLoyaPartAdd(B, skin, hi, 'rig-' + r, { fit: EFC_LOYA_WARD.jackets.indexOf(j), skip });
  return true;
}
/* The bare head and everything worn on it */
function efcLoyaWardFace(B, skin, hi) {
  const L = SKINS[skin].loya, hat = L.hat.shape, top = hat || (L.bandana.shape === 'wrap' ? 'wrap' : L.bandana.shape === 'headband' ? 'band' : '');
  efcLoyaPartAdd(B, skin, hi, 'face');
  if (!L.neck.face) efcLoyaPartAdd(B, skin, hi, 'jaw');
  const hood = hat === 'hood';
  if (!top || top === 'band' || hood) efcLoyaPartAdd(B, skin, hi, 'scalp');
  if (hood) efcLoyaPartAdd(B, skin, hi, 'hood', { fit: EFC_LOYA_WARD.jackets.indexOf(efcLoyaWardJacket(skin)) });
  else if (top) efcLoyaPartAdd(B, skin, hi, top, hat ? {} : { hat: 'band' });
  efcLoyaPartAdd(B, skin, hi, L.neck.face ? 'mask' : hood ? 'gaiter' : L.neck.shape); // (a scarf is worn close under the hood)
}
/* The pack on the back of whichever jacket is worn */
function efcLoyaWardPack(B, skin, hi) {
  const s = SKINS[skin].loya.backpack.shape, own = efcLoyaWardOn(skin) && s !== 'rucksack';
  efcLoyaPartAdd(B, skin, hi, own ? 'pack-' + s : 'pack', { dz: EFC_LOYA_WARD.back[efcLoyaWardJacket(skin)] });
}

function efcLoyaWardLoad() {
  const url = efcGlbGunUrls()['loya-wardrobe'], S = EFC_LOYA_WARD;
  if (S.state || !url || typeof THREE.GLTFLoader !== 'function') return;
  S.state = 'loading';
  new THREE.GLTFLoader().load(url, (f) => {
    try {
      const g = {};
      f.scene.traverse((o) => { if (o.isMesh) g[o.name] = efcLoyaPartRead(o.geometry); });
      for (const p of S.pieces) for (const l of ['-hi', '-lo']) if (!g[p + l]) throw new Error('no ' + p + l);
      Object.assign(EFC_LOYA_PART.g, g);
      S.ready = true; S.state = 'ready';
      if (EFC_LOYA_PART.ready) efcLoyaPartReady(); // (otherwise the body's own arrival redraws everyone)
    } catch (e) { S.ready = false; S.state = 'failed'; console.error('[efc] loya-wardrobe: could not read the militia wardrobe', e); }
  }, undefined, (e) => { S.state = 'failed'; console.warn('[efc] loya-wardrobe: ' + (e && e.message)); });
}
efcLoyaWardLoad();
