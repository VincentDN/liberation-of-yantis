/* LoYa: the camp shows the day (GREATEST.md W73), all of it from the campaign save and nothing announced:
   - the weather: the island says it in the address (&wx=, island/loya/day.js): the rain or fog of the last fight, else the day's own. The
     raids' weather (96c) at dusk; in the rain a tarpaulin hangs over the fire and the ground under a roof stays dry;
   - who came home hurt in a fight of the last EFC_DAY.hurt hours has a white bandage round the head, and somebody who is fit stands by the bed, one of
     those who were there if there is one;
   - who joined today or yesterday sits by the fire with the rucksack still on. They say so when you ask, and so does the one beside them. */
const EFC_DAY = {
  hurt: 24, fresh: 1, // campaign hours; days after the one they joined on
  bandage: ['wrap-black', '#d8d2c4'], // the head wrap it is cut like, and its white
  pack: 'rucksack-brown', // for a newcomer whose clothes have none
  tarp: { w: 6.2, d: 5.4, h0: 2.75, h1: 3.15 }, // over the fire and its seats, high enough to walk under
  now: null, // { fit, fresh, hurt, friend, bed, place }
};
Object.assign(EFC_FOLK_POSE, { bedside: { ...EFC_FOLK_STAND, elbow: { L: [-0.25, 1.14, -0.13], R: [0.25, 1.13, -0.13] }, hand: { L: [0.06, 1.0, -0.25], R: [-0.06, 0.97, -0.27] }, pitch: -0.5, turn: 0.8 } }); // hands folded, looking down at the bed

/* ---------- The weather ---------- */
const efcDayAtmo0 = efcWxAtmo, efcDayTarp0 = smTarp;
efcWxAtmo = function (A, kind, time) { return efcDayAtmo0(A, kind, EFC_HOME.built ? 'dusk' : time); }; // it is always evening here
const efcDayWet = () => EFC_HOME.built && EFC_HOME.wx === 'rain';
/* Cloth keeps the rain off: 96c looks for a roof among the solid boxes */
smTarp = function (x, y, z, rot, w, d, h0, h1, col) {
  efcDayTarp0(x, y, z, rot, w, d, h0, h1, col); if (!efcDayWet()) return;
  const M = DECOR, h = Math.max(h0, h1); M.save().move(x, y, z).rotY(rot); M.col(-w / 2, w / 2, h, h + 0.05, -d / 2, d / 2, 'dirt'); M.restore();
};
function efcDayTarp(y) {
  const F = EFC_FOLK.fire, T = EFC_DAY.tarp, B = EFC_FOLK.beds[0]; if (B && EFC_HOME.wx !== 'clear') DECOR.lamp(B[0] - B[2] * 0.8, y + 1.9, B[1], [1, 0.74, 0.45], 0.8, 5); // no evening sun on the beds: a lamp more
  if (efcDayWet()) smTarp(F.x, y, F.z, 0, T.w, T.d, T.h0, T.h1, [0.36, 0.38, 0.3]);
}

/* ---------- Who ---------- */
/* What the save says about the day, and the fit in the order they take their seats: the guitar, the newcomers, the others; a friend by a bed takes none */
function efcDayRead(c, fit, hurt) {
  const D = EFC_DAY.now = { fit, fresh: [], hurt: [], squad: [], friend: null, patient: null, place: '' }, k = c && c.world && c.world.clock; if (!k) return D;
  const last = (Array.isArray(c.log) ? c.log : []).filter((x) => x && x.kind === 'result').at(-1), ids = last && Array.isArray(last.wounded) ? last.wounded : [];
  if (last && (k.day - last.day) * 24 + k.hour - last.hour < EFC_DAY.hurt) {
    D.hurt = hurt.filter((p) => ids.includes(p.id)); for (const p of D.hurt) p.bandage = true; D.squad = Array.isArray(last.squad) ? last.squad : []; D.place = (EFC_YARD.places[last.source] || [''])[0];
  }
  D.fresh = fit.filter((p) => p.joined > 0 && k.day - p.joined <= EFC_DAY.fresh); for (const p of D.fresh) p.fresh = k.day - p.joined + 1;
  const old = fit.filter((p) => !p.fresh); D.fit = [...old.slice(0, 1), ...D.fresh, ...old.slice(1)];
  if (D.hurt.length && old.length > 3) { D.friend = old.slice(1).find((p) => D.squad.includes(p.id)) || old.at(-1); D.fit = D.fit.filter((p) => p !== D.friend); }
  return D;
}
/* The look of somebody just hurt: no hat, no pack, a white cloth round the head. Of a newcomer: the same as ever, with a rucksack on (everybody else has put theirs away, 98j) */
function efcDaySkin(id, p) {
  if (!p.fresh) {
    const own = id + 'b', C = EFC_LOYA_COSMETICS, S = SKINS[id], L = S.loya, [cut, white] = EFC_DAY.bandage, of = (k, v) => C[k].find((b) => b.id === v);
    if (!SKINS[own]) SKINS[own] = Object.assign({}, S, { gear: Object.assign({}, S.gear, { band: white }), loya: Object.assign({}, L, { hat: of('hat', 'none'), bandana: of('bandana', cut), backpack: Object.assign({}, L.backpack, { shape: 'none' }) }) });
    return own;
  }
  const own = id + 'n', L = SKINS[id].loya, none = !L.backpack || L.backpack.shape === 'none';
  if (!SKINS[own]) SKINS[own] = Object.assign({}, SKINS[id], { loya: none ? Object.assign({}, L, { backpack: EFC_LOYA_COSMETICS.backpack.find((b) => b.id === EFC_DAY.pack) }) : L });
  return own;
}
/* Beside a bed, where there is room: at its foot, else along it, else close to it between two beds (the outpost's bunk room) */
function efcDayBeside(e) {
  const h = Math.sign(Math.sin(e.yaw)) || 1, { x, z } = e.pos, y = e.pos.y;
  return [[x - h * 1.3, z], [x - h * 0.35, z - 0.85], [x - h * 0.35, z + 0.85], [x - h * 0.35, z - 0.7], [x - h * 0.35, z + 0.7]].find(([a, b]) => Math.abs(gy0(a, b) - y) < 0.1 && botSpotFree(a, b, y, false)) || null;
}
function efcDayPlace(D) {
  const L = EFC_FOLK.list; let spot = null;
  for (const p of D.hurt) {
    const e = L.find((q) => q.p === p); if (!e) continue;
    if (D.friend && !spot && (spot = efcDayBeside(e))) { D.patient = p; efcFolkAdd(D.friend, 'bedside', spot[0], spot[1], Math.atan2(-(e.pos.x + Math.sign(Math.sin(e.yaw)) * 0.4 - spot[0]), -(e.pos.z - spot[1]))); }
  }
  if (D.friend && !spot) { const s = EFC_FOLK.seats.find((q) => !EFC_FOLK.empty.includes(q) && !L.some((e) => Math.hypot(e.pos.x - q.x, e.pos.z - q.z) < 0.3)); if (s) efcFolkAdd(D.friend, s.pose, s.x, s.z, s.at === 'fire' ? Math.atan2(-(EFC_FOLK.fire.x - s.x), -(EFC_FOLK.fire.z - s.z)) : s.yaw, { by: !!s.by }); D.friend = null; } // no room there: a seat like the others
}
/* ---------- What they say about it ---------- */
function efcDayLines(e) {
  const D = EFC_DAY.now, p = e.p, out = []; if (!D) return out;
  if (D.hurt.includes(p)) out.push(D.place ? `They carried me home from ${D.place}.` : 'They carried me home.');
  else if (p === D.friend && D.patient) out.push(D.squad.includes(p.id) ? `${D.patient.name} was hit right beside me. I am staying tonight.` : `Nobody should wake up alone. I am staying with ${D.patient.name}.`);
  else if (p.fresh) out.push(p.fresh > 1 ? 'My second night here.' : 'My first night here.');
  else if (D.fresh.length && e.by && e.pose !== 'guitar' && EFC_FOLK.list.find((q) => q.by && q.pose !== 'guitar' && !q.p.fresh) === e) out.push(`${D.fresh[0].name} is new. Make some room.`);
  if (e.pose === 'watch' && EFC_HOME.wx !== 'clear' && !efcFolkWatch(EFC_FOLK.c)) out.push(EFC_HOME.wx === 'fog' ? 'I cannot see the road. Nor can they.' : 'Good rain. Nobody hears us, nobody comes.');
  return out;
}
