/* Plain clothes (W21, 22 Dec 2026): any militia look without the chest rig, the pack and the things that say militia (face cover, head band,
   recon hood). Worn by whoever walks into an occupied town (99d) and by the people who live there (99d). It is the same wardrobe (93h):
   the jacket alone, a scarf at the neck. The skin id is the look's own with a 'p' behind it (and a number for one of the
   townspeople, 93l), so the engine's paths wear it unchanged. */
const efcPlainIs = (id) => typeof id === 'string' && /^loya~\d+p\d*$/.test(id);
/* The look somebody keeps when they leave the militia things at home */
function efcPlainLook(look, rebelId) {
  const L = efcLoyaLookClean(look, rebelId), dark = /charcoal|black/.test(L.neck);
  if (/^(mask|gaiter)-/.test(L.neck)) L.neck = dark ? 'scarf-charcoal' : 'scarf-olive';
  L.bandana = 'none'; if (/^hood/.test(L.hat)) L.hat = 'none';
  L.rig = EFC_LOYA_COSMETICS.rig[0].id; L.backpack = EFC_LOYA_COSMETICS.backpack[0].id;
  return L;
}
function efcPlainSkin(look, rebelId) { const id = efcLoyaSkinId(efcPlainLook(look, rebelId)) + 'p'; efcLoyaRegister(id); return id; }
const efcPlainRegister0 = efcLoyaRegister;
efcLoyaRegister = function (id) {
  if (!efcPlainIs(id)) return efcPlainRegister0(id);
  if (SKINS[id]) return true;
  const own = id.replace(/p\d*$/, ''); if (!efcPlainRegister0(own)) return false;
  const S = SKINS[own]; SKINS[id] = Object.assign({}, S, { loya: Object.assign({}, S.loya, { plain: true }) });
  return true;
};
efcLoyaRegister(String(Settings.skin)); // a page closed on the way into a town comes back in plain clothes
const efcPlainOf = (skin) => !!(SKINS[skin] && SKINS[skin].loya && SKINS[skin].loya.plain);
const efcPlainBody0 = efcLoyaWardBody, efcPlainPack0 = efcLoyaWardPack, efcPlainRuck0 = efcLoyaRucksack;
efcLoyaWardBody = function (B, skin, hi) {
  if (!efcPlainOf(skin) || !efcLoyaWardOn(skin)) return efcPlainBody0(B, skin, hi);
  efcLoyaPartAdd(B, skin, hi, 'jacket-' + efcLoyaWardJacket(skin));
  return true;
};
efcLoyaWardPack = function (B, skin, hi) { if (!efcPlainOf(skin)) efcPlainPack0(B, skin, hi); };
efcLoyaRucksack = function (B, skin, hi) { if (!efcPlainOf(skin)) efcPlainRuck0(B, skin, hi); };
/* No recognition band on the arm or the hat: the cloth of the piece goes over it */
const efcPlainAdd0 = efcLoyaPartAdd;
efcLoyaPartAdd = function (B, skin, hi, name, o = {}) {
  const v0 = B.count; efcPlainAdd0(B, skin, hi, name, o); if (!efcPlainOf(skin)) return;
  const G = skinGear(skin), c = /^jacket|^body/.test(name) ? G.sleeve : G.beanie, T = GEAR_TILE.tag, F = GEAR_TILE.fab;
  for (let i = v0; i < B.count; i++) if (B.uv[i * 2] === T[0] && B.uv[i * 2 + 1] === T[1]) { B.uv[i * 2] = F[0]; B.uv[i * 2 + 1] = F[1]; B.c[i * 3] = c.r * 0.8; B.c[i * 3 + 1] = c.g * 0.8; B.c[i * 3 + 2] = c.b * 0.8; }
};
const efcPlainTags0 = skinTags;
skinTags = function (B, skin, hi) { if (!efcPlainOf(skin)) efcPlainTags0(B, skin, hi); };
