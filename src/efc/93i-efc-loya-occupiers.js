/* The occupiers after Vincent's own concept art (22 Dec 2026: "I want the Occupiers to look like this. Start with a pilot for two
   distinct characters"). Two sculpted Warden outfits that join the normal rotation (81-efc-warden-outfits.js):
   - grenadier: olive field uniform, wide helmet, big round goggles over a charcoal scarf, tall collar, shoulder plates, binoculars and
     slanted tan pouches;
   - jumper: charcoal grey, high-cut helmet with a four-lens night goggle, plate carrier, a folded drone on the back, pale knee pads.
   Same method as the militia's body (93g, whose reader and adder it uses): vertex-coloured pieces already in the soldier's rest pose
   with the engine's bone weights (assets/characters/loya-occupiers.glb, baked by tools/dev/loya/build-occupiers.py). The rifle hands
   stay the engine's. The red bands are the recognition bands. No real flag, badge or unit mark. The other outfits are unchanged.
   They enter the rotation once the file is loaded; if it fails nobody wears them. */
const EFC_LOYA_OCC = { state: '', ready: false, ids: ['grenadier', 'jumper'], parts: ['legs', 'body', 'head'] };
EFC_LOYA_PART_REGIONS[14] = [null, 'glow']; // night goggle lenses: lit a little (SKINS neon)
const efcLoyaOccOn = (skin) => EFC_LOYA_OCC.ready && EFC_LOYA_OCC.ids.includes(skin);

const efcLoyaOccBase = soldierBase;
// eslint-disable-next-line no-global-assign
soldierBase = function (B, skin, hi, mark = () => {}) {
  if (!efcLoyaOccOn(skin)) return efcLoyaOccBase(B, skin, hi, mark);
  const T = new SkinBuilder(), at = {}, hand = new Set([SB.HAR, SB.HLS, SB.HLG]);
  efcLoyaOccBase(T, skin, hi, (n) => { at[n] = T.idx.length; });
  EFC_LOYA_PART.ranges = [];
  efcLoyaPartAdd(B, skin, hi, skin + '-legs'); mark('jambes', true);
  efcLoyaPartAdd(B, skin, hi, skin + '-body'); mark('torse');
  efcLoyaPartCopy(B, T, at.torse, at['bras-mains'], (v) => T.sw[v * 4] === 1 && hand.has(T.si[v * 4])); mark('bras-mains');
  efcLoyaPartAdd(B, skin, hi, skin + '-head');
};
const efcLoyaOccBoots = soldierBoots;
// eslint-disable-next-line no-global-assign
soldierBoots = function (B, skin, hi) { if (!efcLoyaOccOn(skin)) efcLoyaOccBoots(B, skin, hi); };
const efcLoyaOccVest = soldierVest;
// eslint-disable-next-line no-global-assign
soldierVest = function (B, skin, hi) { if (!efcLoyaOccOn(skin)) efcLoyaOccVest(B, skin, hi); };
const efcLoyaOccTags = skinTags;
// eslint-disable-next-line no-global-assign
skinTags = function (B, skin, hi) { if (!efcLoyaOccOn(skin)) efcLoyaOccTags(B, skin, hi); };

/* camo and gear only colour the engine's hands (glove) and a guest's stand-in body while the file is missing */
Object.assign(SKINS, {
  grenadier: {
    name: 'Line Grenadier', role: 'Line infantry, goggles and shoulder plates', seed: 1511, sym: 'L', efcBot: true,
    camo: { style: 'poly', base: '#4b4d38', soft: ['#4f513b', '#474935', '#4d4f3a'], mid: ['#40422f', '#545640', '#3b3d2c'], n: [30, 24, 14], branch: ['#3a3c2b'], hi: '#6b6d52' },
    gear: { vest: '#4a4436', pouch: '#7a6c52', helm: '#4c5140', glove: '#2a2a27', boot: '#322d27', sole: '#1a1816', belt: '#3f3a2e', poly: '#1e1f1c', cup: '#2a2a27', knee: '#4a4c39',
      knit: '#2b2c2e', lens: '#141719', patch: '#40422f', symc: '#8c8a74' },
    parts: { carrier: false, glasses: false, patch: false, pouches: 'ar' },
    tone: [[1.6, 1.6, 1.55], [1.3, 1.3, 1.25]], bulk: EFC_BULK_HEAVY, plates: 4,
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

/* While they are pilots, every raid with three or more normal Wardens has one of each to look at: after the outfits are dealt (81) and
   the Marksman is picked (82), a pilot nobody drew goes to a Warden in another outfit. False: the plain rotation. */
EFC.cfg.occPilots = true;
function efcLoyaOccDeal() {
  if (!EFC.cfg.occPilots || !EFC_LOYA_OCC.ready || !efcRaidMode() || !efcIsHost()) return;
  const W = entities.filter((b) => efcWardenOutfitFor(b, 0)), pilots = EFC_LOYA_OCC.ids;
  if (W.length < 3) return;
  for (const id of pilots) {
    if (W.some((b) => b.skin === id)) continue;
    const b = W.find((x) => !pilots.includes(x.skin)) || W.find((x) => W.some((y) => y !== x && y.skin === x.skin));
    if (!b) continue;
    b.skin = id; if (b.model) soldierLook(b.model, id, skinRel(b));
  }
}
efcOn('scav:assign', efcLoyaOccDeal);

function efcLoyaOccReady() {
  for (const id of EFC_LOYA_OCC.ids) {
    for (const k of ['hi', 'lo']) { delete SOLDIER_GEOS[id + k]; delete SOLDIER_GEOS['stats' + id + k]; }
    if (!EFC_WARDEN_OUTFITS.includes(id)) EFC_WARDEN_OUTFITS.push(id);
  }
  for (const e of entities) { // (a guest that already shows one)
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
      for (const id of S.ids) for (const p of S.parts) for (const l of ['-hi', '-lo']) if (!g[`${id}-${p}${l}`]) throw new Error(`no ${id}-${p}${l}`);
      Object.assign(EFC_LOYA_PART.g, g);
      S.ready = true; S.state = 'ready';
      efcLoyaOccReady();
    } catch (e) { S.ready = false; S.state = 'failed'; console.error('[efc] loya-occupiers: could not read the new occupiers', e); }
  }, undefined, (e) => { S.state = 'failed'; console.warn('[efc] loya-occupiers: ' + (e && e.message)); });
}
efcLoyaOccLoad();
