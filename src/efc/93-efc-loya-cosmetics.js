/* LoYa militia cosmetics (P0-1): per-rebel bandana, shirt, trousers and hat as outfit layers on Claudov's own soldier (heavy build).
   Built like the Warden outfits (81-efc-warden-outfits.js) and plan C31 (docs/plans/2026-12-06-militia-looks.md): no plate carrier
   (parts.carrier false keeps the belt, thigh rig and knee pads), plain fabric instead of camo, low-poly with minimal texture.
   - A look is { bandana, shirt, pants, hat } (ids from EFC_LOYA_COSMETICS, the v1 list from archive/loya-v1-loya-operator).
   - Each look is an outfit id 'loya~<b><s><p><h>' (one digit per slot), all registered in SKINS at load, so the engine's own paths
     (soldierLook, Settings.skin, skinMine, the viewmodel, net sk) wear it with no engine change.
   - Every militia look shares one plain-fabric atlas ('loyamil'); the shirt and trouser colours are vertex colours on the fabric.
   - First-person sleeves take the shirt colour (vmSetLook wrapper).
   - Edits are saved to localStorage 'loya-rebel-look' as { rebelId: look } (docs/loya/BRIDGE.md). */
const EFC_LOYA_COSMETICS = {
  slots: ['neck', 'bandana', 'shirt', 'pants', 'hat', 'face'],
  names: { neck: 'Neck', bandana: 'Bandana', shirt: 'Shirt', pants: 'Trousers', hat: 'Hat', face: 'Face' },
  neck: [
    { id: 'scarf-olive', name: 'Olive shemagh scarf', shape: 'scarf', colour: '#5d6038' },
    { id: 'scarf-charcoal', name: 'Charcoal knit scarf', shape: 'scarf', colour: '#2b2d2a' },
    { id: 'scarf-red', name: 'Crimson resistance scarf', shape: 'scarf', colour: '#8e2a22' },
    { id: 'scarf-sand', name: 'Sand desert shemagh', shape: 'scarf', colour: '#8c7e5e' },
    { id: 'gaiter-olive', name: 'Olive neck gaiter', shape: 'gaiter', colour: '#484d34' },
    { id: 'gaiter-black', name: 'Black neck gaiter', shape: 'gaiter', colour: '#222423' },
  ],
  face: [
    { id: 'tripo-remodel', name: 'Gemini 4 Neon: Tripo P2 Remodel (Approved)' },
    { id: 'tripo-raw', name: 'Gemini 4 Neon: Tripo P2 Raw (5k)' },
    { id: 'parametric', name: 'Gemini 4 Neon: Parametric Model (Engine)' },
  ],
  bandana: [
    { id: 'none', name: 'No bandana' },
    { id: 'face-red', name: 'Red face bandana', shape: 'face', colour: '#8e2a22' },
    { id: 'neck-olive', name: 'Olive neck scarf', shape: 'neck', colour: '#5d6038' },
    { id: 'wrap-black', name: 'Black head wrap', shape: 'wrap', colour: '#1e1f1d' },
  ],
  shirt: [
    { id: 'work-olive', name: 'Faded olive work shirt', colour: '#5f6446' },
    { id: 'denim', name: 'Washed denim shirt', colour: '#4a5a70' },
    { id: 'hunting-brown', name: 'Brown hunting jacket', colour: '#6b4a32' },
  ],
  pants: [
    { id: 'jeans-black', name: 'Black jeans', colour: '#26272a' },
    { id: 'khaki', name: 'Khaki work trousers', colour: '#8a7b5a' },
    { id: 'surplus-green', name: 'Surplus green trousers', colour: '#3f4632' },
  ],
  hat: [
    { id: 'none', name: 'Bare head' },
    { id: 'beanie', name: 'Knit beanie', shape: 'beanie', colour: '#4b5560' },
    { id: 'boonie', name: 'Boonie hat', shape: 'boonie', colour: '#6a6648' },
  ],
  defaults: {
    r1: { neck: 'scarf-olive', face: 'tripo-remodel', bandana: 'face-red', shirt: 'work-olive', pants: 'jeans-black', hat: 'none' },
    r2: { neck: 'scarf-olive', face: 'tripo-remodel', bandana: 'neck-olive', shirt: 'denim', pants: 'khaki', hat: 'beanie' },
    r3: { neck: 'scarf-olive', face: 'tripo-remodel', bandana: 'wrap-black', shirt: 'hunting-brown', pants: 'surplus-green', hat: 'none' },
    r4: { neck: 'scarf-olive', face: 'tripo-remodel', bandana: 'none', shirt: 'work-olive', pants: 'khaki', hat: 'boonie' },
  },
};
const EFC_LOYA_LOOK_KEY = 'loya-rebel-look';

/* Index of an entry in a slot (accepts an id or an index, as the campaign's starting looks may use either); unknown = 0 */
function efcLoyaIndex(slot, v) {
  const list = EFC_LOYA_COSMETICS[slot];
  if (Number.isInteger(v) && v >= 0 && v < list.length) return v;
  return Math.max(0, list.findIndex((e) => e.id === v));
}
/* A clean look (ids) from anything: saved edits win over the starting look from loya-op, then the rebel's default */
function efcLoyaLookClean(look, rebelId) {
  const base = EFC_LOYA_COSMETICS.defaults[rebelId] || EFC_LOYA_COSMETICS.defaults.r1, out = {};
  for (const s of EFC_LOYA_COSMETICS.slots) out[s] = EFC_LOYA_COSMETICS[s][efcLoyaIndex(s, look && look[s] != null ? look[s] : base[s])].id;
  return out;
}
function efcLoyaLookSaved() {
  try { const v = JSON.parse(localStorage.getItem(EFC_LOYA_LOOK_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
function efcLoyaLookFor(rebel) {
  const id = (rebel && rebel.id) || 'r1', saved = efcLoyaLookSaved()[id];
  return efcLoyaLookClean(saved || (rebel && rebel.cosmetics), id);
}
function efcLoyaLookSave(rebelId, look) {
  const all = efcLoyaLookSaved();
  all[rebelId || 'r1'] = efcLoyaLookClean(look, rebelId);
  try { localStorage.setItem(EFC_LOYA_LOOK_KEY, JSON.stringify(all)); } catch { /* private mode: the look still applies this session */ }
  return all[rebelId || 'r1'];
}

/* ---------- Outfit ids ---------- */
const efcLoyaIsMil = (s) => typeof s === 'string' && s.startsWith('loya~');
function efcLoyaSkinId(look) {
  const n = efcLoyaIndex('neck', look.neck), f = efcLoyaIndex('face', look.face);
  const tail = (n || f) ? `${n}${f}` : '';
  const id = 'loya~' + ['bandana', 'shirt', 'pants', 'hat'].map((s) => efcLoyaIndex(s, look[s])).join('') + tail;
  efcLoyaRegister(id);
  return id;
}
/* Plain fabric shared by every militia look: near-white cloth with a faint weave, coloured by the vertices */
const EFC_LOYA_FABRIC = { style: 'poly', base: '#e4e2dc', soft: ['#eceae4', '#dad8d2', '#e2e0da'], mid: [], n: [], branch: [], hi: '#f0eee8' };
/* Rebel armband and hat-band cloth tint: desaturated dyed cloth in the #1a6b5e flag green family (replaces Claudov's bright 0x8fd16a) */
const EFC_LOYA_TAG_GREEN = 0x265d53;
if (typeof SKIN_REL !== 'undefined') SKIN_REL[0] = EFC_LOYA_TAG_GREEN;
const EFC_LOYA_GEAR = {
  vest: '#4a4436', pouch: '#574f3d', glove: '#3b3a33', boot: '#3f352a', sole: '#1d1b19', belt: '#3a3428', poly: '#2a2a27', cup: '#3a3a33',
  knee: '#4a4436', knit: '#3a3a31', lens: '#141719', patch: '#3a3428', symc: '#d2cdb4', helm: '#575c3d',
};
function efcLoyaRegister(id) {
  if (SKINS[id] || !/^loya~\d{4}(\d{2})?$/.test(id)) return !!SKINS[id];
  const [b, s, p, h] = id.slice(5, 9).split('').map(Number);
  const n = id.length > 9 ? Number(id[9]) : 0, f = id.length > 10 ? Number(id[10]) : 0, C = EFC_LOYA_COSMETICS;
  const look = { neck: C.neck[n], face: C.face[f], bandana: C.bandana[b], shirt: C.shirt[s], pants: C.pants[p], hat: C.hat[h] };
  if (Object.values(look).some((e) => !e)) return false;
  SKINS[id] = {
    name: 'Rebel', role: 'Yantis militia', seed: 1412, sym: 'L', loya: look,
    camo: EFC_LOYA_FABRIC,
    gear: Object.assign({}, EFC_LOYA_GEAR, {
      shirt: look.shirt.colour, pants: look.pants.colour, neck: look.neck.colour,
      mask: look.bandana.colour || '#000000', beanie: look.hat.colour || '#000000',
    }),
    parts: { face: true, carrier: false, glasses: false, patch: false, mask: look.bandana.shape === 'face' ? 'fab' : undefined },
    tone: [[1.04, 1.04, 1.02], [0.47, 0.47, 0.47]], model: efcLoyaMilModel, tagHead: efcLoyaTagHead, bulk: EFC_BULK_HEAVY,
  };
  return true;
}
SKINS.loyamil = { name: 'Rebel', role: 'Yantis militia', seed: 1412, sym: 'L', camo: EFC_LOYA_FABRIC, gear: EFC_LOYA_GEAR, parts: {}, tone: [[1, 1, 1], [0.47, 0.47, 0.47]], efcBot: true };

/* Every look is registered up front (108 small data entries; geometry and materials are built only when a look is worn), so a saved
   Settings.skin or a net sk passes skinId (hasKey) from the first frame. Nothing lists SKINS by key, so they stay out of the Outfits menu. */
for (let b = 0; b < EFC_LOYA_COSMETICS.bandana.length; b++) for (let s = 0; s < EFC_LOYA_COSMETICS.shirt.length; s++)
  for (let p = 0; p < EFC_LOYA_COSMETICS.pants.length; p++) for (let h = 0; h < EFC_LOYA_COSMETICS.hat.length; h++)
    for (let n = 0; n < EFC_LOYA_COSMETICS.neck.length; n++) for (let f = 0; f < EFC_LOYA_COSMETICS.face.length; f++)
      efcLoyaRegister(`loya~${b}${s}${p}${h}${(n || f) ? `${n}${f}` : ''}`);

/* One fabric atlas for every militia look (the colours are on the vertices) */
const efcLoyaGearTexturesBase = gearTextures;
// eslint-disable-next-line no-global-assign
gearTextures = (skin, fp) => efcLoyaGearTexturesBase(efcLoyaIsMil(skin) ? 'loyamil' : skin, fp);

/* Shirt and trouser colours: the body's own fabric (camo atlas region) is tinted per garment. The base body builds the legs and the
   trouser seat first (up to its 'pantalon' mark), then the torso, collar and sleeves. */
const EFC_LOYA_CAMO_UV = [0, 0.75, 0.25, 1]; // u0, u1, v0, v1 of ATLAS_R.camo
const efcLoyaSoldierBaseBase = soldierBase;
// eslint-disable-next-line no-global-assign
soldierBase = function (B, skin, hi, mark = () => {}) {
  if (!efcLoyaIsMil(skin)) return efcLoyaSoldierBaseBase(B, skin, hi, mark);
  const v0 = B.count; let seat = -1;
  efcLoyaSoldierBaseBase(B, skin, hi, (n, fp) => { if (n === 'pantalon') seat = B.count; mark(n, fp); });
  const G = skinGear(skin), [u0, u1, w0, w1] = EFC_LOYA_CAMO_UV;
  for (let i = v0; i < B.count; i++) {
    const u = B.uv[i * 2], v = B.uv[i * 2 + 1];
    if (u < u0 || u > u1 || v < w0 || v > w1) continue;
    const c = i < seat ? G.pants : G.shirt;
    B.c[i * 3] *= c.r; B.c[i * 3 + 1] *= c.g; B.c[i * 3 + 2] *= c.b;
  }
};

/* First-person sleeves: the arm takes the shirt colour on top of the tone */
const efcLoyaVmSetLookBase = vmSetLook;
// eslint-disable-next-line no-global-assign
vmSetLook = function (skin, rel) {
  const before = VM_LOOK.key;
  efcLoyaVmSetLookBase(skin, rel);
  if (VM_LOOK.key !== before && efcLoyaIsMil(skin) && VM_LOOK.arm) VM_LOOK.arm.color.multiply(skinGear(skin).shirt);
};
