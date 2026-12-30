/* The occupiers after Vincent's own concept art (22 Dec 2026: "I want the Occupiers to look like this", then "make sure they all have
   distinct Stahlmhelm variations and helmet attachments"). Every occupier outfit has a sculpted body and its own Stahlmhelm:
   - grenadier (Line Grenadier): cloth-covered olive helmet, round goggles, cloth scarf, soft Kevlar vest (no plates), tan pouches;
   - jumper (Night Jumper): charcoal helmet with rails, headset and a four-lens night goggle, plate carrier, a folded drone on the back;
   - assault: khaki helmet with a bolted brow plate and side lamp, half-mask, amber goggles, scarf;
   - sentry: netted helmet with a headset and stub antenna, long jacket, manpack radio;
   - operator (W61, 96e): the sentry's body, and on his manpack radio a whip antenna a metre taller than he is, with an orange tag;
   - gunner (W93, 96f): the greatcoat and steel helmet of the Imperial in dark brown, a big ammunition box on his back and two brass belts;
   - launcher (W93, 96f): the Assault's body in olive with a band of fat red-tipped rounds across chest and back;
   - smg (Commando): short slate helmet with rails, strobe and flipped-up night vision, slim carrier;
   - runner (S88, 43): a pale helmet with a white band and despatch rider goggles pushed up, a hooded pale smock without any vest, gaiters,
     an olive messenger bag with a white stripe: the lightest and palest of them all, to be picked out from afar;
   - harbour: glossy black helmet with a headlamp, gas mask, rubber jacket;
   - imperial: bare steel helmet with a comb and a hinged face plate, greatcoat, crossed ammunition belts;
   - marksman: blue-black helmet with a wind meter and four red lenses (his simulated cloak, a pea-dot shelter half, is in 82c);
   - riot (Shield Warden): his older body (83c) with only the new head, a gunmetal helmet with neck plates and a face shield (Vincent, 22 Dec);
   - sniper (Ghillie): burlap and leaves over the helmet, a camera, a short burlap cape.
   Same method as the militia's body (93g, whose reader and adder it uses): vertex-coloured pieces already in the soldier's rest pose
   with the engine's bone weights (assets/characters/loya-occupiers.glb, baked by tools/dev/loya/build-occupiers.py). The rifle hands
   stay the engine's. The red bands are the recognition bands. No real flag, badge or unit mark. Ids, armour, size and behaviour are
   the outfits' own (81, 81d, 82c, 83c). Until the file is loaded, or if it fails, the older outfits are worn as before.
   bare: the older pieces an outfit loses; light: how much brighter its painted colours are shown than its older tone; neon: lamps. */
const EFC_LOYA_RUNNER = 'own'; // 'commando': the Runner's first look (S88), the Commando's body and helmet in field brown
const EFC_HVY_TINT = { gunner: [1.12, 0.88, 0.66], launcher: [0.86, 1.02, 0.7] }; // dark brown, olive
const EFC_LOYA_OCC = {
  state: '', ready: false, parts: ['legs', 'body', 'head'], bare: { carrier: false, glasses: false, patch: false },
  ids: ['grenadier', 'jumper', 'assault', 'sentry', 'smg', 'harbour', 'imperial', 'marksman', 'riot', 'sniper', 'runner', 'operator', 'gunner', 'launcher'], same: EFC_LOYA_RUNNER === 'own' ? { operator: 'sentry', gunner: 'imperial', launcher: 'assault' } : { runner: 'smg', operator: 'sentry', gunner: 'imperial', launcher: 'assault' }, // (same: wears another one's pieces)
  light: { gunner: 2.5, launcher: 2.8, assault: 2.8, sentry: 2.8, operator: 2.8, smg: 2.2, harbour: 2.6, imperial: 2.9, marksman: 2.6, riot: 2.6, sniper: 2.6, runner: EFC_LOYA_RUNNER === 'own' ? 1 : 2.2 },
  tint: EFC_LOYA_RUNNER === 'own' ? { ...EFC_HVY_TINT } : { ...EFC_HVY_TINT, runner: [1.5, 1.08, 0.62] }, // (the Commando's slate turned to field brown)
  neon: { assault: 0.5, launcher: 0.5, harbour: 0.6 },
};
EFC_LOYA_PART_REGIONS[14] = [null, 'glow']; // lamps and night goggle lenses: lit a little (SKINS neon)
const EFC_LOYA_OCC_HEAD = ['riot']; // these keep their older body, whole, and only wear the new head
const efcLoyaOccOn = (skin) => EFC_LOYA_OCC.ready && EFC_LOYA_OCC.ids.includes(skin);

function efcLoyaOccAdd(B, skin, hi, part) {
  const v0 = B.count, R = EFC_LOYA_PART.g[`${skin}-${part}${hi ? '-hi' : '-lo'}`].userData.region, k = EFC_LOYA_OCC.light[skin] || 1, T = EFC_LOYA_OCC.tint[skin] || [1, 1, 1];
  efcLoyaPartAdd(B, skin, hi, skin + '-' + part);
  if (skin === 'runner' && part === 'body') efcRunBag(B, skin, hi);
  if (k !== 1) for (let i = v0; i < B.count; i++) if (R[i - v0] !== 14) for (let q = 0; q < 3; q++) B.c[i * 3 + q] *= k * T[q];
  if (skin === 'operator' && part === 'body') efcRtoAntenna(B, skin, hi);
  if (skin === 'gunner' && part === 'body') efcHvyBox(B, skin, hi);
  if (skin === 'launcher' && part === 'body') efcHvyRounds(B, skin, hi);
}
/* Draws with 'draw' and leaves out all that hangs on the head bone; the sections stay in their order */
function efcLoyaOccHeadless(B, draw, mark) {
  const T = new SkinBuilder(), cuts = [];
  draw(T, (n, self) => cuts.push([n, self, T.idx.length]));
  const onHead = (v) => { let w = 0; for (let q = 0; q < 4; q++) if (T.si[v * 4 + q] === SB.HEA) w += T.sw[v * 4 + q]; return w > 0.5; };
  let i0 = 0;
  for (const [n, self, i1] of [...cuts, ['', false, T.idx.length]]) {
    efcLoyaPartCopy(B, T, i0, i1, (v) => !onHead(v)); i0 = i1;
    if (n && mark) mark(n, self);
  }
}
const efcLoyaOccBase = soldierBase;
// eslint-disable-next-line no-global-assign
soldierBase = function (B, skin, hi, mark = () => {}) {
  if (!efcLoyaOccOn(skin)) return efcLoyaOccBase(B, skin, hi, mark);
  if (EFC_LOYA_OCC_HEAD.includes(skin)) {
    efcLoyaOccHeadless(B, (T, m) => efcLoyaOccBase(T, skin, hi, m), mark);
    EFC_LOYA_PART.ranges = [];
    return efcLoyaOccAdd(B, skin, hi, 'head');
  }
  const T = new SkinBuilder(), at = {}, hand = new Set([SB.HAR, SB.HLS, SB.HLG]);
  efcLoyaOccBase(T, skin, hi, (n) => { at[n] = T.idx.length; });
  EFC_LOYA_PART.ranges = [];
  efcLoyaOccAdd(B, skin, hi, 'legs'); mark('jambes', true);
  efcLoyaOccAdd(B, skin, hi, 'body'); mark('torse');
  efcLoyaPartCopy(B, T, at.torse, at['bras-mains'], (v) => T.sw[v * 4] === 1 && hand.has(T.si[v * 4])); mark('bras-mains');
  efcLoyaOccAdd(B, skin, hi, 'head');
};
const efcLoyaOccBoots = soldierBoots;
// eslint-disable-next-line no-global-assign
soldierBoots = function (B, skin, hi) { if (!efcLoyaOccOn(skin) || EFC_LOYA_OCC_HEAD.includes(skin)) efcLoyaOccBoots(B, skin, hi); };
const efcLoyaOccVest = soldierVest;
// eslint-disable-next-line no-global-assign
soldierVest = function (B, skin, hi) { 
  const on = efcLoyaOccOn(skin), v0 = B.count; if (on && !EFC_LOYA_OCC_HEAD.includes(skin)) return;
  efcLoyaOccVest(B, skin, hi); if (!on) return;
  // the drag handle on his back: placed for a backpack he does not wear, it floated in the air behind the plate
  for (let v = v0; v < B.count; v++) if (B.si[v * 4] === SB.CHE && Math.abs(B.p[v * 3]) < 0.045 && B.p[v * 3 + 1] > 1.385 && B.p[v * 3 + 1] < 1.425 && B.p[v * 3 + 2] > 0.14) B.p[v * 3 + 2] -= 0.026;
};
const efcLoyaOccTags = skinTags;
// eslint-disable-next-line no-global-assign
skinTags = function (B, skin, hi) {
  if (!efcLoyaOccOn(skin)) efcLoyaOccTags(B, skin, hi);
  else if (EFC_LOYA_OCC_HEAD.includes(skin)) efcLoyaOccHeadless(B, (T) => efcLoyaOccTags(T, skin, hi));
};

/* camo and gear only colour the engine's hands (glove) and a guest's stand-in body while the file is missing */
Object.assign(SKINS, {
  grenadier: {
    name: 'Line Grenadier', role: 'Line infantry, cloth-covered helmet and soft Kevlar vest', seed: 1511, sym: 'L', efcBot: true,
    camo: { style: 'poly', base: '#4b4d38', soft: ['#4f513b', '#474935', '#4d4f3a'], mid: ['#40422f', '#545640', '#3b3d2c'], n: [30, 24, 14], branch: ['#3a3c2b'], hi: '#6b6d52' },
    gear: { vest: '#4a4436', pouch: '#7a6c52', helm: '#4c5140', glove: '#2a2a27', boot: '#322d27', sole: '#1a1816', belt: '#3f3a2e', poly: '#1e1f1c', cup: '#2a2a27', knee: '#4a4c39',
      knit: '#2b2c2e', lens: '#141719', patch: '#40422f', symc: '#8c8a74' },
    parts: { carrier: false, glasses: false, patch: false, pouches: 'ar' },
    tone: [[1.6, 1.6, 1.55], [1.3, 1.3, 1.25]], bulk: EFC_BULK_HEAVY, plates: 4,
  },
  runner: {
    name: 'Runner', role: 'Carries the alarm from post to post', seed: 1613, sym: 'L', efcBot: true,
    camo: { style: 'poly', base: '#5a5140', soft: ['#5f5644', '#544b3b', '#5c5342'], mid: ['#4a4234', '#686050', '#443d30'], n: [30, 24, 14], branch: ['#3b352a'], hi: '#857a63' },
    gear: { vest: '#4b4334', pouch: '#7d7158', helm: '#5b5342', glove: '#2c2a26', boot: '#3a3229', sole: '#1b1917', belt: '#6e654e', poly: '#24221e', cup: '#2c2a26', knee: '#574e3e',
      knit: '#38342c', lens: '#0c0e10', patch: '#443d30', symc: '#a79c82', bag: '#6e654e', flap: '#5e553f', badge: '#a3231c',
      ...(EFC_LOYA_RUNNER === 'own' ? { glove: '#35373a', belt: '#666b48', bag: '#6d7250', flap: '#5b6042', badge: '#ddd9cc' } : {}) },
    parts: { carrier: false, glasses: false, patch: false, pouches: 'smg' },
    tone: [[1.5, 1.45, 1.35], [1.1, 1.06, 0.98]], bulk: EFC_BULK_HEAVY, plates: 2,
  },
  operator: {
    ...SKINS.sentry, name: 'Radio operator', role: 'Calls headquarters for more men', seed: 1657,
    gear: { ...SKINS.sentry.gear, badge: '#ffd21f' },
  },
  gunner: {
    ...SKINS.imperial, name: 'Machine gunner', role: 'Keeps your head down while the others come', seed: 1663,
    gear: { ...SKINS.imperial.gear, box: '#4d5138', lid: '#3f432e', brass: '#b98a35' },
  },
  launcher: {
    ...SKINS.assault, name: 'Grenadier', role: 'Drives you out of cover with a grenade launcher', seed: 1669,
    gear: { ...SKINS.assault.gear, strap: '#3b3a2c', shell: '#b9b08a', tip: '#ff7a1c' },
  },
  jumper: {
    name: 'Night Jumper', role: 'Night raider, four-lens goggles and a folded drone', seed: 1567, sym: 'X', efcBot: true,
    camo: { style: 'poly', base: '#3e4145', soft: ['#424549', '#3a3d41', '#404347'], mid: ['#34373a', '#4a4d52', '#2f3235'], n: [30, 24, 14], branch: ['#2c2f32'], hi: '#6b6f75' },
    gear: { vest: '#2e3033', pouch: '#36393d', helm: '#404449', glove: '#2f3236', boot: '#232527', sole: '#141517', belt: '#2b2d30', poly: '#1a1b1d', cup: '#2b2d30', knee: '#777c84',
      knit: '#232528', lens: '#0c0e10', patch: '#2e3033', symc: '#8d9196' },
    parts: { carrier: false, glasses: false, patch: false, pouches: 'smg' },
    tone: [[1.35, 1.35, 1.35], [1.05, 1.05, 1.07]], neon: 0.55, bulk: EFC_BULK_HEAVY, plates: 4,
  },
});

/* The two that are new join the normal Warden rotation; the others already have their place and role */
function efcLoyaOccReady() {
  for (const id of EFC_LOYA_OCC.ids) {
    const K = SKINS[id];
    for (const k of ['hi', 'lo']) { delete SOLDIER_GEOS[id + k]; delete SOLDIER_GEOS['stats' + id + k]; }
    if (EFC_LOYA_OCC_HEAD.includes(id)) {
      const model = K.model;
      K.parts = { ...K.parts, helmet: false, mask: false, glasses: false }; K.bulk = { ...K.bulk, head: 1, neck: 1 };
      if (model) K.model = (B, skin, hi) => efcLoyaOccHeadless(B, (T) => model(T, skin, hi));
      continue;
    }
    K.parts = { ...EFC_LOYA_OCC.bare, pouches: K.parts.pouches }; delete K.model; delete K.tagHead;
    // head and neck are modelled at their real size; the Commando is the narrowest and gets broader shoulders
    K.bulk = { ...EFC_BULK_HEAVY, head: 1, neck: 1, ...(id === 'smg' || (id === 'runner' && EFC_LOYA_RUNNER !== 'own') ? { torso: [1.32, 1.22] } : {}) };
    if (EFC_LOYA_OCC.neon[id]) {
      K.neon = EFC_LOYA_OCC.neon[id];
      for (const r of [0, 1]) { const m = SOLDIER_MATS[id + r]; if (m) m.userData.skU.neon.value = K.neon; }
    }
    if ((id === 'grenadier' || id === 'jumper') && !EFC_WARDEN_OUTFITS.includes(id)) EFC_WARDEN_OUTFITS.push(id);
  }
  for (const e of entities) { // (soldiers already on the field)
    const L = e.model && e.model.lod;
    if (L && efcLoyaOccOn(L.skin)) for (const k of ['hi', 'lo']) if (L[k]) L[k].geometry = soldierGeometry(L.skin, k);
  }
}
function efcLoyaOccLoad() {
  const url = efcGlbGunUrls()['loya-occupiers'], S = EFC_LOYA_OCC;
  if (S.state || !url || typeof THREE.GLTFLoader !== 'function') return;
  S.state = 'loading';
  new THREE.GLTFLoader().load(url, (f) => {
    try {
      const g = {};
      f.scene.traverse((o) => { if (o.isMesh) g[o.name] = efcLoyaPartRead(o.geometry); });
      for (const [id, of] of Object.entries(S.same)) for (const p of S.parts) for (const l of ['-hi', '-lo']) g[`${id}-${p}${l}`] = g[`${of}-${p}${l}`];
      for (const id of S.ids) for (const p of EFC_LOYA_OCC_HEAD.includes(id) ? ['head'] : S.parts) for (const l of ['-hi', '-lo']) if (!g[`${id}-${p}${l}`]) throw new Error(`no ${id}-${p}${l}`);
      Object.assign(EFC_LOYA_PART.g, g);
      S.ready = true; S.state = 'ready';
      efcLoyaOccReady();
    } catch (e) { S.ready = false; S.state = 'failed'; console.error('[efc] loya-occupiers: could not read the new occupiers', e); }
  }, undefined, (e) => { S.state = 'failed'; console.warn('[efc] loya-occupiers: ' + (e && e.message)); });
}
efcLoyaOccLoad();
