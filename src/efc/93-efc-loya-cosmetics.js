/* LoYa militia cosmetics (P0-1): per-rebel bandana, shirt, trousers, hat and backpack as outfit layers on Claudov's own soldier (heavy build).
   Built like the Warden outfits (81-efc-warden-outfits.js) and plan C31 (docs/plans/2026-12-06-militia-looks.md): no plate carrier
   (parts.carrier false keeps the belt, thigh rig and knee pads), plain fabric instead of camo, low-poly with minimal texture.
   - Each item may carry origin: one line of where it came from, shown on the operator screen's Edit rebel panel (YANTIS.md hook 8).
   - A look is { neck, bandana, shirt, pants, hat, rig, backpack, face } (ids from EFC_LOYA_COSMETICS).
   - Each look is an outfit id 'loya~<b><s><p><h>[<n><f>[<k>[<r>]]]' (indices, so entries are only ever added at the end of a list), entered in
     SKINS the first time it is used, so the engine's own paths (soldierLook, Settings.skin, skinMine, the viewmodel, net sk) wear it
     with no engine change.
   - Every militia look shares one plain-fabric atlas ('loyamil'); the shirt and trouser colours are vertex colours on the fabric.
   - First-person sleeves take the shirt colour (vmSetLook wrapper).
   - Edits are saved to localStorage 'loya-rebel-look' as { rebelId: look } (docs/loya/BRIDGE.md). */
const EFC_LOYA_COSMETICS = {
  slots: ['neck', 'bandana', 'shirt', 'pants', 'hat', 'rig', 'backpack', 'face'],
  names: { neck: 'Neck and face', bandana: 'Head band', shirt: 'Jacket', pants: 'Trousers', hat: 'Hat', rig: 'Chest rig', backpack: 'Backpack', face: 'Face' },
  neck: [
    { id: 'scarf-olive', name: 'Olive shemagh scarf', origin: 'Bought at the Vrisi market, the week before the curfew.', shape: 'scarf', colour: '#5d6038' },
    { id: 'scarf-charcoal', name: 'Charcoal knit scarf', origin: 'Knitted by somebody’s grandmother. Nobody asks whose.', shape: 'scarf', colour: '#2b2d2a' },
    { id: 'scarf-red', name: 'Crimson resistance scarf', origin: 'Cut from a church banner in Myrtia.', shape: 'scarf', colour: '#8e2a22' },
    { id: 'scarf-sand', name: 'Sand desert shemagh', origin: 'Wound against the dust on the road to the coast.', shape: 'scarf', colour: '#8c7e5e' },
    { id: 'gaiter-olive', name: 'Olive neck gaiter', origin: 'Taken off a Warden at a checkpoint. He had no more use for it.', shape: 'gaiter', colour: '#484d34' },
    { id: 'gaiter-black', name: 'Black neck gaiter', origin: 'Worn for night work.', shape: 'gaiter', colour: '#222423' },
    // face covers: lower-face bandana and neck gaiter in one colour, one slot (Vincent, 11 Dec)
    { id: 'mask-charcoal', name: 'Charcoal face and neck cover', origin: 'So the patrols cannot put a face to a name.', shape: 'gaiter', face: true, colour: '#3c3d38' },
    { id: 'mask-olive', name: 'Olive face and neck cover', origin: 'Cut from an old army blanket.', shape: 'gaiter', face: true, colour: '#4f5438' },
    { id: 'mask-sand', name: 'Sand face and neck cover', origin: 'From the same bolt of cloth as half the band’s.', shape: 'gaiter', face: true, colour: '#7f6b4a' },
    { id: 'mask-black', name: 'Black face and neck cover', origin: 'For the nights the moon is out.', shape: 'gaiter', face: true, colour: '#232422' },
  ],
  face: [
    { id: 'tripo-remodel', name: 'Island partisan' },
    { id: 'tripo-raw', name: 'Hill partisan' },
    { id: 'parametric', name: 'Masked', hidden: true }, // no features of its own: Kaiser Cat's face under the mask (66), never offered to the player,
  ],
  bandana: [
    { id: 'none', name: 'No bandana' },
    { id: 'wrap-green', name: 'Green wrap headband', origin: 'Dyed in the river behind the Lithia mill.', shape: 'headband', colour: '#4e6338' },
    { id: 'wrap-black', name: 'Black head wrap', origin: 'A fisherman’s wrap, from the harbour.', shape: 'wrap', colour: '#1e1f1d' },
  ],
  shirt: [
    { id: 'work-olive', name: 'Faded olive work jacket', origin: 'Worn in the olive groves, before it was worn for this.', colour: '#6d6a48' },
    { id: 'denim', name: 'Washed denim jacket', origin: 'A dock worker’s jacket. The docks are theirs now.', colour: '#5a6b82' },
    { id: 'hunting-brown', name: 'Brown hunting jacket', origin: 'A hunting jacket. They took the hunting rifles first.', colour: '#7a5a40' },
    // other cuts (93h): shape = the jacket worn, sleeve = the first-person arm where it is not the jacket's colour
    { id: 'smock-navy', name: 'Navy hooded smock', origin: 'Off a fishing boat. It still smells of salt.', shape: 'smock', colour: '#46566a' },
    { id: 'smock-sand', name: 'Sand hooded smock', origin: 'Cut from an old sail.', shape: 'smock', colour: '#8f7f5c' },
    { id: 'waistcoat-brown', name: 'Brown waistcoat', origin: 'The good one, for weddings. Worn every day now.', shape: 'vest', colour: '#6b4d36', sleeve: '#bdb5a3' },
    { id: 'waistcoat-olive', name: 'Olive waistcoat', origin: 'Sleeves up. There is work to do.', shape: 'vest', colour: '#62663f', sleeve: '#bdb5a3' },
    { id: 'sheepskin-brown', name: 'Brown sheepskin coat', origin: 'A shepherd’s coat. The nights up there are long.', shape: 'coat', colour: '#75533a' },
    { id: 'sheepskin-grey', name: 'Grey sheepskin coat', origin: 'Handed down twice, and still warm.', shape: 'coat', colour: '#5f6060' },
  ],
  pants: [
    { id: 'jeans-black', name: 'Washed black jeans', origin: 'Washed so often the colour gave up.', colour: '#3d3f44' },
    { id: 'khaki', name: 'Khaki work trousers', origin: 'Work trousers from the Lithia mill.', colour: '#8a7b5a' },
    { id: 'surplus-green', name: 'Surplus green trousers', origin: 'Old army surplus. Older than the occupation.', colour: '#4d5439' },
  ],
  hat: [
    { id: 'none', name: 'Bare head' },
    { id: 'beanie', name: 'Knit beanie', origin: 'For the cold hours on watch.', shape: 'beanie', colour: '#4b5560' },
    { id: 'boonie', name: 'Boonie hat', origin: 'Shade for the hill paths.', shape: 'boonie', flat: true, colour: '#6a6648' },
    { id: 'hood-olive', name: 'Netted recon hood', origin: 'Netting from the harbour. It hides more than fish now.', shape: 'hood', colour: '#5f6444' },
  ],
  // the backpack entry colours the rig (one kit)
  rig: [
    { id: 'rig-field', name: 'Field chest rig', origin: 'Sewn at a kitchen table.', shape: 'vest' },
    { id: 'rig-bandoliers', name: 'Crossed bandoliers', origin: 'Found in an attic, wrapped in newspaper.', shape: 'bandolier' },
    { id: 'rig-canvas', name: 'Canvas magazine rig', origin: 'Cut from a tent. It has not leaked yet.', shape: 'chest' },
  ],
  backpack: [
    { id: 'rucksack-tan', name: 'Large tan rucksack', origin: 'It carried bread to the hills. Now it carries rounds.', shape: 'rucksack', body: '#8c7d5f', trim: '#544937', flap: '#75684f', strap: '#7e7158',
      rig: '#8a7b5b', rigDark: '#5e533f' },
    { id: 'rucksack-olive', name: 'Large olive rucksack', origin: 'A shepherd’s pack, patched twice.', shape: 'rucksack', body: '#5e6443', trim: '#3b3f2d', flap: '#4d5238', strap: '#52583c',
      rig: '#585d3f', rigDark: '#3b3f2b' },
    { id: 'rucksack-charcoal', name: 'Large dark rucksack', origin: 'Taken off one of their supply trucks.', shape: 'rucksack', body: '#45473f', trim: '#282926', flap: '#373933', strap: '#3b3d37',
      rig: '#34362f', rigDark: '#23241f' },
    { id: 'rucksack-brown', name: 'Large brown rucksack', origin: 'Canvas from the old ferry, sewn by the harbour women.', shape: 'rucksack', body: '#5f583f', trim: '#3a3126', flap: '#50482f', strap: '#5a4a35',
      rig: '#54473a', rigDark: '#382f26' },
    { id: 'frame-crate', name: 'Carrying frame with crate', origin: 'It used to carry olives to the press.', shape: 'crate', body: '#6a6247', trim: '#3a3126', flap: '#50482f', strap: '#5a4a35',
      rig: '#5a4c39', rigDark: '#382f26' },
    { id: 'daypack-olive', name: 'Olive day pack', origin: 'A school bag, once.', shape: 'day', body: '#5e6443', trim: '#3b3f2d', flap: '#4d5238', strap: '#52583c',
      rig: '#585d3f', rigDark: '#3b3f2b' },
    { id: 'daypack-charcoal', name: 'Dark day pack', origin: 'Light enough to run with.', shape: 'day', body: '#45473f', trim: '#282926', flap: '#373933', strap: '#3b3d37',
      rig: '#34362f', rigDark: '#23241f' },
    { id: 'duffel-tan', name: 'Tan duffel with rope', origin: 'The rope is for the cliffs.', shape: 'duffel', body: '#8c7d5f', trim: '#544937', flap: '#75684f', strap: '#7e7158',
      rig: '#8a7b5b', rigDark: '#5e533f' },
    { id: 'duffel-brown', name: 'Brown duffel with rope', origin: 'Everything left of a house fits in it.', shape: 'duffel', body: '#5f583f', trim: '#3a3126', flap: '#50482f', strap: '#5a4a35',
      rig: '#54473a', rigDark: '#382f26' },
  ],
  defaults: {
    // default: lower face and neck covered in one colour (Vincent, 11 Dec); hats, kit colour (rucksack and rig) differ per rebel.
    // r1 is also every campaign rebel's look until the player saves one (island ids such as 'player' or 'mila' have no entry here):
    // the island partisan, option 4 of Vincent's militia redesign (21 Dec): boonie, ochre face cover, olive work jacket, brown rig and rucksack
    r1: { neck: 'mask-sand', face: 'tripo-remodel', bandana: 'wrap-green', shirt: 'work-olive', pants: 'jeans-black', hat: 'boonie', rig: 'rig-field', backpack: 'rucksack-brown' },
    r2: { neck: 'mask-olive', face: 'tripo-remodel', bandana: 'none', shirt: 'denim', pants: 'khaki', hat: 'beanie', rig: 'rig-field', backpack: 'rucksack-olive' },
    r3: { neck: 'mask-black', face: 'tripo-remodel', bandana: 'wrap-black', shirt: 'hunting-brown', pants: 'surplus-green', hat: 'none', rig: 'rig-field', backpack: 'rucksack-tan' },
    r4: { neck: 'mask-charcoal', face: 'tripo-remodel', bandana: 'none', shirt: 'work-olive', pants: 'khaki', hat: 'boonie', rig: 'rig-field', backpack: 'rucksack-tan' },
    // the band's founders (island/loya/people.js), told apart when they go into a raid beside you (22 Dec, 98-efc-loya-allies.js)
    mila: { neck: 'mask-olive', face: 'tripo-remodel', bandana: 'none', shirt: 'smock-navy', pants: 'khaki', hat: 'beanie', rig: 'rig-canvas', backpack: 'daypack-olive' },
    dragan: { neck: 'mask-charcoal', face: 'tripo-remodel', bandana: 'none', shirt: 'sheepskin-brown', pants: 'surplus-green', hat: 'beanie', rig: 'rig-bandoliers', backpack: 'duffel-tan' },
    ivana: { neck: 'mask-olive', face: 'tripo-remodel', bandana: 'none', shirt: 'waistcoat-olive', pants: 'jeans-black', hat: 'boonie', rig: 'rig-canvas', backpack: 'daypack-charcoal' },
    petar: { neck: 'mask-sand', face: 'tripo-remodel', bandana: 'none', shirt: 'denim', pants: 'khaki', hat: 'boonie', rig: 'rig-field', backpack: 'rucksack-olive' },
    lena: { neck: 'mask-charcoal', face: 'tripo-remodel', bandana: 'none', shirt: 'smock-sand', pants: 'surplus-green', hat: 'beanie', rig: 'rig-field', backpack: 'daypack-olive' },
    niko: { neck: 'mask-black', face: 'tripo-remodel', bandana: 'none', shirt: 'waistcoat-brown', pants: 'khaki', hat: 'beanie', rig: 'rig-bandoliers', backpack: 'duffel-brown' },
    sara: { neck: 'mask-olive', face: 'tripo-remodel', bandana: 'none', shirt: 'hunting-brown', pants: 'jeans-black', hat: 'boonie', rig: 'rig-canvas', backpack: 'rucksack-charcoal' },
    // who comes from each freed place to fight for Yantov (W23, cityVolunteers in island/loya/allies.js)
    'from-korfos': { neck: 'mask-sand', face: 'tripo-remodel', bandana: 'none', shirt: 'waistcoat-brown', pants: 'surplus-green', hat: 'none', rig: 'rig-bandoliers', backpack: 'duffel-brown' },
    'from-pelekas': { neck: 'mask-olive', face: 'tripo-remodel', bandana: 'none', shirt: 'sheepskin-grey', pants: 'khaki', hat: 'beanie', rig: 'rig-field', backpack: 'frame-crate' },
    'from-agia-marina': { neck: 'mask-charcoal', face: 'tripo-remodel', bandana: 'wrap-black', shirt: 'smock-sand', pants: 'jeans-black', hat: 'none', rig: 'rig-canvas', backpack: 'duffel-tan' },
    'from-myrtia': { neck: 'scarf-red', face: 'tripo-remodel', bandana: 'none', shirt: 'hunting-brown', pants: 'khaki', hat: 'boonie', rig: 'rig-bandoliers', backpack: 'daypack-olive' },
    'from-fort-orion': { neck: 'mask-black', face: 'tripo-remodel', bandana: 'none', shirt: 'waistcoat-olive', pants: 'surplus-green', hat: 'beanie', rig: 'rig-canvas', backpack: 'rucksack-tan' },
  },
};
/* A rebel's look before anyone edits it: their own entry; the lead and nameless rebels r1; a volunteer one of the founders', by name */
function efcLoyaLookBase(id) {
  const D = EFC_LOYA_COSMETICS.defaults;
  if (Object.hasOwn(D, String(id))) return D[id];
  if (!id || /^(r\d+|player|quick|rebel|volunteer)$/.test(id)) return D.r1;
  const F = ['mila', 'dragan', 'ivana', 'petar', 'lena', 'niko', 'sara'];
  return D[F[efcStrHash(String(id)) % F.length]];
}
const EFC_LOYA_LOOK_KEY = 'loya-rebel-look';
/* Heavy build without the 1.15x head growth: the Tripo head is its own mesh (93c) and keeps its size, so everything fitted on the
   head bone (hats, bands, eyes, face cover) must keep it too or it floats above the head (the cause of the high hats). */
const EFC_LOYA_BULK = Object.assign({}, EFC_BULK_HEAVY, { head: 1 });

/* Index of an entry in a slot (accepts an id or an index, as the campaign's starting looks may use either); unknown = 0 */
function efcLoyaIndex(slot, v) {
  const list = EFC_LOYA_COSMETICS[slot];
  if (Number.isInteger(v) && v >= 0 && v < list.length) return v;
  return Math.max(0, list.findIndex((e) => e.id === v));
}
/* A clean look (ids) from anything: saved edits win over the starting look from loya-op, then the rebel's default */
function efcLoyaLookClean(look, rebelId) {
  const base = efcLoyaLookBase(rebelId), out = {};
  for (const s of EFC_LOYA_COSMETICS.slots) {
    const list = EFC_LOYA_COSMETICS[s], e = list[efcLoyaIndex(s, look && look[s] != null ? look[s] : base[s])];
    out[s] = (e.hidden ? list[0] : e).id; // a face that is no longer offered
  }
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
  const n = efcLoyaIndex('neck', look.neck), f = efcLoyaIndex('face', look.face), k = efcLoyaIndex('backpack', look.backpack), r = efcLoyaIndex('rig', look.rig);
  const tail = r ? `${n}${f}${k}${r}` : k ? `${n}${f}${k}` : (n || f) ? `${n}${f}` : '';
  const id = 'loya~' + ['bandana', 'shirt', 'pants', 'hat'].map((s) => efcLoyaIndex(s, look[s])).join('') + tail;
  efcLoyaRegister(id);
  return id;
}
/* Plain fabric shared by every militia look: near-white cloth with a faint weave, coloured by the vertices */
// (faint mottling and a few worn facets so a plain shirt reads as cloth, not rubber; kept low contrast so it never reads as camo)
const EFC_LOYA_FABRIC = { style: 'poly', base: '#e4e2dc', soft: ['#f3f1eb', '#cfccc5', '#e9e6df'], mid: ['#d3d0c8', '#ebe8e1'], n: [16, 14], branch: [], hi: '#f6f4ee' };
const EFC_LOYA_GEAR = {
  vest: '#4a4436', pouch: '#574f3d', glove: '#3b3a33', boot: '#3f352a', sole: '#1d1b19', belt: '#3a3428', poly: '#2a2a27', cup: '#3a3a33',
  knee: '#4a4436', knit: '#3a3a31', lens: '#141719', patch: '#3a3428', symc: '#d2cdb4', helm: '#575c3d',
};
function efcLoyaRegister(id) {
  if (SKINS[id] || !/^loya~\d{4}(\d{2,4})?$/.test(id)) return !!SKINS[id];
  const [b, s, p, h] = id.slice(5, 9).split('').map(Number);
  const n = id.length > 9 ? Number(id[9]) : 0, f = id.length > 10 ? Number(id[10]) : 0, k = id.length > 11 ? Number(id[11]) : 0, r = id.length > 12 ? Number(id[12]) : 0, C = EFC_LOYA_COSMETICS;
  const look = { neck: C.neck[n], face: C.face[f], bandana: C.bandana[b], shirt: C.shirt[s], pants: C.pants[p], hat: C.hat[h], rig: C.rig[r], backpack: C.backpack[k] };
  if (Object.values(look).some((e) => !e)) return false;
  SKINS[id] = {
    name: 'Rebel', role: 'Yantis militia', seed: 1412, sym: 'L', loya: look,
    camo: EFC_LOYA_FABRIC,
    gear: Object.assign({}, EFC_LOYA_GEAR, {
      shirt: look.shirt.colour, sleeve: look.shirt.sleeve || look.shirt.colour, pants: look.pants.colour, neck: look.neck.colour,
      mask: (look.neck.face ? look.neck.colour : look.bandana.colour) || '#000000', band: look.bandana.colour || '#000000', beanie: look.hat.colour || '#000000',
      packBody: look.backpack.body || '#000000', packTrim: look.backpack.trim || '#000000',
      packFlap: look.backpack.flap || '#000000', packStrap: look.backpack.strap || '#000000',
      rig: look.backpack.rig || '#585d3f', rigDark: look.backpack.rigDark || '#3b3f2b', belt: '#3e3024',
    }),
    parts: { face: true, carrier: false, glasses: false, patch: false },
    tone: [[1.1, 1.1, 1.08], [0.47, 0.47, 0.47]], model: efcLoyaMilModel, tagHead: efcLoyaTagHead, bulk: EFC_LOYA_BULK,
  };
  return true;
}
SKINS.loyamil = { name: 'Rebel', role: 'Yantis militia', seed: 1412, sym: 'L', camo: EFC_LOYA_FABRIC, gear: EFC_LOYA_GEAR, parts: {}, tone: [[1, 1, 1], [0.47, 0.47, 0.47]], efcBot: true };

/* A look is entered the first time it is worn (there are far too many to list up front). A saved Settings.skin and a net sk reach the
   engine as bare ids, so they are entered just before it looks them up. Nothing lists SKINS by key: they stay out of the Outfits menu. */
const efcLoyaSkinMineBase = skinMine;
// eslint-disable-next-line no-global-assign
skinMine = function () { if (efcLoyaIsMil(Settings.skin)) efcLoyaRegister(Settings.skin); return efcLoyaSkinMineBase(); };
const efcLoyaNetSkinBase = netSkin;
// eslint-disable-next-line no-global-assign
netSkin = function (P) { if (efcLoyaIsMil(P.sk)) efcLoyaRegister(P.sk); return efcLoyaNetSkinBase(P); };
efcLoyaRegister(String(Settings.skin));

/* One fabric atlas for every militia look (the colours are on the vertices) */
const efcLoyaGearTexturesBase = gearTextures;
// eslint-disable-next-line no-global-assign
gearTextures = (skin, fp) => efcLoyaGearTexturesBase(efcLoyaIsMil(skin) ? 'loyamil' : skin, fp);

/* Shirt and trouser colours: the body's own fabric (camo atlas region) is tinted per garment. The base body builds the legs and the
   trouser seat first (up to its 'pantalon' mark), then the torso, collar and sleeves. */
const EFC_LOYA_CAMO_UV = [0, 0.75, 0.25, 1]; // u0, u1, v0, v1 of ATLAS_R.camo
/* Wear on a plain garment (rest-pose position): faded knees and shoulders, darker hems, seat and armpits, and a soft mottle so a
   flat colour breaks up like used cloth. Multiplier around 1. */
function efcLoyaWear(x, y, z, legs) {
  const mottle = 0.05 * Math.sin(x * 31 + y * 17) * Math.sin(z * 23 - y * 11);
  if (legs) {
    const knee = Math.exp(-(((y - 0.5) / 0.07) ** 2)) * (z < 0 ? 0.14 : 0.04), hem = smoothstep(0.24, 0.1, y) * 0.16;
    const seat = z > 0 ? Math.exp(-(((y - 0.9) / 0.08) ** 2)) * 0.08 : 0;
    return 1 + knee - hem - seat + mottle;
  }
  const shoulder = smoothstep(1.33, 1.45, y) * smoothstep(0.08, 0.16, Math.abs(x)) * 0.1, hem = smoothstep(1.06, 0.98, y) * 0.1;
  const pit = Math.exp(-(((y - 1.3) / 0.06) ** 2)) * smoothstep(0.13, 0.19, Math.abs(x)) * smoothstep(0.26, 0.2, Math.abs(x)) * 0.1;
  return 1 + shoulder - hem - pit + mottle;
}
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
    const c = i < seat ? G.pants : G.shirt, w = efcLoyaWear(B.p[i * 3], B.p[i * 3 + 1], B.p[i * 3 + 2], i < seat);
    B.c[i * 3] *= c.r * w; B.c[i * 3 + 1] *= c.g * w; B.c[i * 3 + 2] *= c.b * w;
  }
};

/* First-person sleeves: the arm takes the jacket's (or rolled shirt's) sleeve colour on top of the tone */
const efcLoyaVmSetLookBase = vmSetLook;
// eslint-disable-next-line no-global-assign
vmSetLook = function (skin, rel) {
  const before = VM_LOOK.key;
  efcLoyaVmSetLookBase(skin, rel);
  if (VM_LOOK.key !== before && efcLoyaIsMil(skin) && VM_LOOK.arm) VM_LOOK.arm.color.multiply(skinGear(skin).sleeve);
};
