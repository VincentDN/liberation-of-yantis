/* The band's women (GREATEST.md W80, W104): Mila, Ivana, Lena and Sara, and the women among the volunteers (by name, EFC_BAND_NEW), with a
   woman's head and build in raids, at the camp and in the operator screen. On for everyone, faces showing (Vincent, 22 Dec 2026). Settings > Game >
   "Women's bodies in the band (developer)" turns it off: localStorage 'loya-women' = 'off', which the island page reads too (island/loya/rebel-looks.js, bodies baked by tools/dev/island/bake-soldiers.mjs).
   They wear the militia's own wardrobe (93g, 93h), so whatever the player dresses them in is what they wear, and hold the rifle with the
   engine's hands. Jacket, trousers, rig and pack are cut to their build while the soldier is put together (EFC_PEOPLE, 93l); the head is one of
   the townswomen's (93m), under the same hats. A cover over nose and mouth is worn down round the neck, or nobody would see it is them.
   The skin id is the look's own with 'w' and the person's number behind it, 'p' and that number in plain clothes (93k). */
const EFC_BAND_KEY = 'loya-women', EFC_BAND_HEAD = { size: 0.94, y: 1.5, z: -0.02, hat: 0.014 }; // the townswomen's heads were made for a shorter figure
let efcBandOn = () => { try { return localStorage.getItem(EFC_BAND_KEY) !== 'off'; } catch { return true; } };
/* The women among the names of those who join: the first of NEWCOMER_WOMEN in island/loya/people.js, in that order (test-loya-band-women.mjs compares them).
   Name, head, hair, skin. Until the player gives her a hat, one with a bun goes bareheaded (under a brim none of her hair shows) and 'scarf'
   wears a headscarf */
const EFC_BAND_NEW = [
  ['Ana', 'wbob', '#2b1b12'], ['Vesna', 'wbun', '#301d0e'], ['Zhana', 'wbob', '#15100d', 0.9, 'scarf'], ['Nadia', 'wbun', '#1b120d', 0.86], ['Milena', 'wbob', '#382411'], ['Tamar', 'wbun', '#120d0b', 0.88, 'scarf'],
  ['Elira', 'wbob', '#3a1e11'], ['Irina', 'wbun', '#3f2d19'], ['Lyuba', 'wbun', '#3a3937', 0.94, 'scarf'], ['Sofi', 'wbob', '#1d120c', 0.92], ['Daria', 'wbun', '#3a1e11'], ['Nino', 'wbob', '#120d0b', 0.86],
];
EFC_BAND_NEW.forEach(([id, face, tint, skin = 1, scarf], i) => EFC_PEOPLE.push({ id, torso: 0.79 + (i % 4) * 0.012, arm: 0.76, leg: 0.86, face, tint, skin, ...(scarf ? { bare: 'wscarf' } : {}), ...(scarf || face === 'wbun' ? { wear: { hat: 'none', bandana: 'none' } } : {}) }));
/* The other women's names, in the order of NEWCOMER_WOMEN: each has the head and build of one of the twelve above, so a large battle has no more bodies
   to make. The threes keep the women of one place apart, whose names are eight on from each other */
const EFC_BAND_MORE = `
  Zornitsa Zinaida Smilja Albena Paraskeva Ornela Lada Yulia Blaga Dobra Dunya Zlata Teuta Olga Martina Violeta Danica Bojana Darina Plamena Krasimira Antonina Rusudan Salome Marika Tanya Jana Vera
  Kosara Biljana Rumyana Mirjana Stana Malina Hana Ksenia Grozda Sanja Aneta Galina Nevena Manana Natela Kalina Teodora Neda Veselina Evdokia Ruzha Magda Vasilka Ilinka Jasna Raisa Vanya Katya Raina
  Maia Aurela Tinatin Mara Ekaterina Rozalia Ketevan Nela Medea Valeria Polina Dafina Simona Senka Iskra Bisera Zhenya Oksana Liliana Zdravka Lora Hristina Flora Ljubica Zoya Eteri Desislava Svetla
  Lidia Asya Gordana Gergana Drita Desanka Snezhana Kamelia Mirela Vida Rositsa Liri Silvana Tsveta Doina Besa Zora Rada Mira Nana Zaira Yordanka Arta`.trim().split(/\s+/);
const EFC_BAND_LIKE = Object.fromEntries(EFC_BAND_MORE.map((n, i) => [n, EFC_BAND_NEW[(i + 3 * Math.floor(i / 8)) % EFC_BAND_NEW.length][0]]));
/* Her number in EFC_PEOPLE, -1 for everybody else. A founder goes by her id, a volunteer by her name ("Ana 2" is an Ana too) */
const efcBandNo = (id, name) => { const own = String(name || id || '').replace(/ \d+$/, ''), n = EFC_BAND_LIKE[own] || own; return EFC_PEOPLE.findIndex((W) => W && W.face && (W.id === id || W.id === n)); };
Settings.efcWomen = efcBandOn() ? 'on' : 'off';
for (const [, rows] of typeof OPT_TABS !== 'undefined' ? OPT_TABS : []) { // with the other developer rows (56c, 97l)
  const i = rows ? rows.findIndex((r) => r[1] === 'efcGore') : -1; if (i < 0) continue;
  const n = rows.findIndex((r, k) => k > i && r[0] === 'head');
  rows.splice(n < 0 ? rows.length : n, 0, ['select', 'efcWomen', "Women's bodies in the band (developer)", [['off', 'Off'], ['on', 'On']], () => efcBandSet(Settings.efcWomen === 'on'), 'dev']); break;
}
/* Seen from the next raid, visit to the camp or island page on; the operator screen at once */
function efcBandSet(on) {
  try { if (on) localStorage.removeItem(EFC_BAND_KEY); else localStorage.setItem(EFC_BAND_KEY, 'off'); } catch { /* private mode: on */ }
  const S = EFC_LOYA_OP; if (S.rebel && S.look) { S.look = efcLoyaLookFor(S.rebel); efcLoyaOpWear(); }
}

/* ---------- Who it is stays with the look, from there with the skin ---------- */
const efcBandLook0 = efcLoyaLookFor, efcBandSave0 = efcLoyaLookSave, efcBandSkin0 = efcLoyaSkinId, efcBandPlain0 = efcPlainSkin, efcBandRegister0 = efcLoyaRegister;
efcLoyaLookFor = function (rebel) {
  const look = efcBandLook0(rebel), id = rebel && rebel.id, n = efcBandOn() ? efcBandNo(id, rebel && rebel.name) : -1; if (n < 0) return look;
  if (!efcLoyaLookSaved()[id] && !rebel.cosmetics) Object.assign(look, EFC_PEOPLE[n].wear);
  look.who = n; return look;
};
efcLoyaLookSave = function (rebelId, look) { const out = efcBandSave0(rebelId, look); return look && look.who ? { ...out, who: look.who } : out; };
efcLoyaSkinId = function (look) {
  const id = efcBandSkin0(look); if (!look.who) return id;
  efcLoyaRegister(id + 'w' + look.who); return id + 'w' + look.who;
};
efcPlainSkin = function (look, rebelId) {
  const id = efcBandPlain0(look, rebelId), own = look && EFC_PEOPLE[look.who], n = own && own.face ? look.who : efcBandOn() ? efcBandNo(rebelId) : -1; if (n < 0) return id; // (a townsperson's look has a who too, 99e)
  efcLoyaRegister(id + n); return id + n;
};
efcLoyaRegister = function (id) {
  const m = /^(loya~\d+)w\d+$/.exec(id); if (!m) return efcBandRegister0(id);
  if (SKINS[id]) return true;
  if (!efcPersonOf(id) || !efcBandRegister0(m[1])) return false;
  SKINS[id] = Object.assign({}, SKINS[m[1]]); return true;
};
if (/^loya~\d+w\d+$/.test(Settings.skin)) { if (efcBandOn()) efcLoyaRegister(Settings.skin); else Settings.skin = Settings.skin.replace(/w\d+$/, ''); }

/* ---------- The build ---------- */
const efcBandOf = (skin) => { const W = efcPersonOf(skin); return W && W.face ? W : null; };
/* Waist, hips and chest at height y, on top of the narrower trunk: the same for jacket, rig and trousers, so they stay on each other */
function efcBandCut(B, v0, W, name) {
  const bell = (y, c, r) => Math.max(0, 1 - ((y - c) / r) ** 2), kit = !/^(legs|body|jacket)/.test(name);
  for (let i = v0; i < B.count; i++) {
    const k = i * 3, y = B.p[k + 1]; let arm = 0; for (let q = 0; q < 4; q++) if (EFC_PEOPLE_ARM.has(B.si[i * 4 + q])) arm += B.sw[i * 4 + q];
    if (kit) { B.p[k] *= W.torso; B.p[k + 2] *= lerp(1, W.torso, 0.6); }
    const c = 1 - arm, waist = 0.13 * bell(y, 1.13, 0.13) * c, hip = 0.09 * bell(y, 0.93, 0.15) * c;
    B.p[k] *= 1 - waist + hip; B.p[k + 2] *= 1 - waist * 0.6 + hip * 0.5;
    if (B.p[k + 2] < -0.05) B.p[k + 2] -= 0.016 * bell(y, 1.29, 0.09) * bell(Math.abs(B.p[k]), 0.07, 0.07) * c;
  }
}
const efcBandAdd0 = efcLoyaPartAdd;
efcLoyaPartAdd = function (B, skin, hi, name, o = {}) {
  const v0 = B.count; efcBandAdd0(B, skin, hi, name, o); const W = efcBandOf(skin);
  if (W && /^(legs|body|jacket|rig|pack)/.test(name)) efcBandCut(B, v0, W, name);
};

/* ---------- The head ---------- */
const efcBandHead = (skin) => { const W = EFC_TWOMEN.ready && efcLoyaWardOn(skin) && efcBandOf(skin); return W && SKINS[skin].loya.face.id === 'tripo-remodel' ? W : null; };
const efcBandClassic0 = efcLoyaPartClassic, efcBandFace0 = efcLoyaWardFace;
efcLoyaPartClassic = function (skin) { return !efcBandHead(skin) && efcBandClassic0(skin); };
/* What was added since v0, wider by k round the head's axis and higher by dy */
function efcBandFit(B, v0, k, dy) { for (let i = v0 * 3; i < B.count * 3; i += 3) { B.p[i] *= k; B.p[i + 1] += dy; B.p[i + 2] = (B.p[i + 2] + 0.03) * k - 0.03; } }
efcLoyaWardFace = function (B, skin, hi) {
  const W = efcBandHead(skin); if (!W) return efcBandFace0(B, skin, hi);
  const L = SKINS[skin].loya, hat = L.hat.shape, hood = hat === 'hood', top = hat || (L.bandana.shape === 'wrap' ? 'wrap' : L.bandana.shape === 'headband' ? 'band' : ''), H = EFC_BAND_HEAD, v0 = B.count;
  efcTwomanAdd(B, skin, hi, 'head-' + (!top && W.bare ? W.bare : W.face), W);
  for (let i = v0; i < B.count; i++) {
    const k = i * 3; B.p[k] *= H.size; B.p[k + 1] = H.y + (B.p[k + 1] - H.y) * (B.p[k + 1] < H.y ? 2 : H.size); B.p[k + 2] = H.z + (B.p[k + 2] - H.z) * H.size;
    if (!top || top === 'band') continue; // (the neck runs on down into the jacket)
    // hair and brow under the hat: pressed down to what fits in it
    const y = B.p[k + 1], on = smoothstep(1.655, 1.675, y), up = smoothstep(1.66, 1.74, y), x = B.p[k], z = B.p[k + 2] + 0.035, r = Math.hypot(x / lerp(0.078, 0.05, up), z / lerp(0.1, 0.06, up)), f = r > 1 ? lerp(1, 1 / r, on) : 1;
    B.p[k] = x * f; B.p[k + 2] = z * f - 0.035; if (y > 1.69) B.p[k + 1] = 1.69 + (y - 1.69) * 0.4;
  }
  const h0 = B.count;
  if (hood) efcLoyaPartAdd(B, skin, hi, 'hood', { fit: EFC_LOYA_WARD.jackets.indexOf(efcLoyaWardJacket(skin)) });
  else if (top) { efcLoyaPartAdd(B, skin, hi, top, hat ? {} : { hat: 'band' }); efcBandFit(B, h0, top === 'band' ? 1.1 : 1.02, H.hat); }
  if (!top && W.bare && L.neck.shape === 'gaiter') return; // (her headscarf is that cloth)
  const n0 = B.count, neck = hood ? 'gaiter' : L.neck.shape === 'gaiter' ? 'scarf' : L.neck.shape; efcLoyaPartAdd(B, skin, hi, neck); if (neck === 'scarf') efcBandFit(B, n0, 0.93, -0.01);
};
