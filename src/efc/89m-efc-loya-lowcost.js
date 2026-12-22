/* LoYa: what Low and Medium save on top of the engine's own profiles (GREATEST.md W97). Counted on every map with
   tools/dev/loya/low-cost.mjs, a heavy raid drew as many triangles at Low as at High: the profiles lower the resolution, the lights and the
   textures of the map, and none of what the island's raids added. About half of it was the sun's or moon's shadow. Per step (EFC_LOW.steps):
   - turn, move: how far the view may turn (radians) or walk (metres) before the two far shadow maps are both drawn again. Until then they take
     turns, each every other picture. The engine's own 0.026 and 0.3 are passed at every picture of a brisk turn on a slow computer.
   - ground: the ground itself draws no shadow. Its slopes are dark by themselves; Elatos ridge (94e3) has been so from the start.
   - far: how tall in pixels a man stands on screen when his gun and shadow take their second, lighter step (55 at High, 89g).
   - coarse: the near shadow map too takes the lighter shapes of the far ones, men, guns and map (its dots are 3 to 4 cm wide at Low).
   - cell: those shapes of the map are thinned to this many metres (0.05 at High), from 300 triangles up. Made while the map loads, so it
     follows the quality of that moment.
   - skins: a soldier's outfit is painted at half size, a quarter of the memory: every man in a raid can wear another one.
   - rest: soldiers nobody sees are posed at half rate from this many seconds a picture down (89h: 1/45 at High, which a slow computer never reaches).
   The step follows the quality at once, automatic quality included; the outfits and the map's far shadow shapes stay as they were made, as the map's textures do. */
const EFC_LOW = {
  off: false, now: null, lights: null, // off: for comparing; lights: how many flash lights the map was compiled with
  steps: {
    medium: { turn: 0.08, move: 0.6, ground: true, far: 75, rest: 1 / 25 },
    medium2: { turn: 0.1, move: 1, ground: true, far: 90, rest: 1 / 25 },
    low: { turn: 0.12, move: 1.2, ground: true, far: 110, rest: 1 / 25, coarse: true, cell: 0.08, skins: 0.5 },
    ultra: { turn: 0.12, move: 1.2, ground: true, far: 140, rest: 1 / 25, coarse: true, cell: 0.08, skins: 0.5 },
  },
  high: { turn: 0.026, move: SHADOW_STAGGER.maxMove, far: EFC_LITE.farPx, rest: EFC_ANIML.minDt, cell: EFC_LITE.map, least: EFC_LITE.mapMin },
};
function efcLowStep() { return (!EFC_LOW.off && EFC_LOW.steps[RQ.tier]) || EFC_LOW.high; }
function efcLowApply() {
  const L = (EFC_LOW.now = efcLowStep()), S = SHADOW_STAGGER;
  S.maxTurn = Math.cos(L.turn / 2); S.maxMove = L.move; EFC_LITE.farPx = L.far; EFC_ANIML.minDt = L.rest;
  EFC_LITE.map = L.cell || EFC_LOW.high.cell; EFC_LITE.mapMin = L.cell && L !== EFC_LOW.high ? 300 : EFC_LOW.high.least;
}
const efcLowQuality0 = applyQuality;
applyQuality = function () { const r = efcLowQuality0(); efcLowApply(); return r; }; // eslint-disable-line no-func-assign
efcLowApply();

/* ---------- A change of quality in mid-raid ---------- */
/* Automatic quality steps down while you play, and each profile has its own number of flash lights: every shader of the map would be built again
   at the next shot. The number the map was compiled with stays until the next map is compiled */
const efcLowResolve0 = resolveQuality;
resolveQuality = function () { // eslint-disable-line no-func-assign
  const q = efcLowResolve0(), n = EFC_LOW.lights;
  if (n === null || n === q.lights || EFC_LOW.off) return q;
  return (RQ.q = { ...q, lights: n });
};
const efcLowCompile0 = mapCompile;
mapCompile = async function (...a) { // eslint-disable-line no-func-assign
  EFC_LOW.lights = null; resolveQuality();
  try { return await efcLowCompile0(...a); } finally { EFC_LOW.lights = RQ.q.lights; }
};

/* ---------- The shadow maps ---------- */
const efcLowBody0 = efcBodyShadowGeo;
efcBodyShadowGeo = function (geo, far) { return efcLowBody0(geo, far || !!EFC_LOW.now.coarse); }; // eslint-disable-line no-func-assign
const efcLowShadow0 = efcSceneShadow;
efcSceneShadow = function (far, put) { // eslint-disable-line no-func-assign
  const L = EFC_LOW.now, bag = efcLowShadow0(far || !!L.coarse, put), list = bag.children;
  if (L.coarse && !far) for (const m of WORLD.meshes) if (m.userData.lite) put(m, m.userData.lite); // put() lends a mesh another shape until the pass is over (89g)
  if (L.ground) { let n = 0; for (const m of list) if (!efcLowGround(m)) list[n++] = m; list.length = n; }
  return bag;
};
function efcLowGround(m) { const d = m.userData; return d.efcGround === undefined ? (d.efcGround = /^map:ground:/.test(m.name)) : d.efcGround; }

/* ---------- The outfits ---------- */
const efcLowGear0 = gearTextures;
gearTextures = function (skin, fp) { // eslint-disable-line no-func-assign
  const had = GEAR.maps[skin + (fp ? 'fp' : 'tp')], T = efcLowGear0(skin, fp), k = efcLowStep().skins;
  if (!had && !fp && k) efcLowHalf(T.map, k);
  return T;
};
function efcLowHalf(t, k) {
  const a = t.image, c = document.createElement('canvas'); c.width = Math.round(a.width * k); c.height = Math.round(a.height * k);
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, c.width, c.height); a.width = a.height = 0; t.image = c;
}
