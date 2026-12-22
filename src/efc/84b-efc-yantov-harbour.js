/* Kervénec re-dressed as the harbour of Yantov (ROADMAP S56 pilot, Vincent 16 Dec): Mediterranean palette, Yantis-script signs, the city skyline. */
/* The engine's Breton port (02u-embruns.js, 02l-port.js) keeps its layout, collisions, nav, spawns and props. Around its build this file
   swaps the house palette (limewash, warm limestone quoins, green and blue shutters), the roofs (terracotta, low pitch, no dormers),
   every painted text (signs, price slate, posters, boat names, graffiti: English words set in the Yantis script, no French or Breton
   left), the light (clear golden morning instead of sea mist), the water (Meltem's Aegean colours) and the backdrop (the shared Yantov
   skyline, 84-efc-yantov.js, instead of the slate-roofed town and its steeple). window.EFC_KERVENEC_BRETON = true keeps the old port. */
const EFC_YV_HARBOUR = {
  on: !(typeof window !== 'undefined' && window.EFC_KERVENEC_BRETON === true),
  // name assumed on 22 Dec (Vincent: "assume an answer"); easy to change here
  name: 'Yantov Harbour', tag: 'Harbour district', desc: 'The harbour of Yantov, the capital. Fishing boats, the fish market, and the Occupier on the quays.',
  // painted words: French or Breton on the left, what the sign says in Yantov on the right (drawn in the Yantis script)
  words: {
    'CRIÉE': 'FISH', 'DE KERVÉNEC': 'MARKET', 'CAFÉ DE LA MARINE': 'HARBOUR CAFE', 'FABRIQUE': 'ICE', 'DE GLACE': 'WORKS',
    'MAREYAGE': 'FISH TRADE', 'EXPÉDITIONS': 'SHIPPING', 'COOPÉRATIVE': 'FISHERS', 'MARITIME': 'CO-OP', 'CAPITAINERIE': 'HARBOUR MASTER',
    'POISSONNERIE': 'FISHMONGER', 'SALLE DES VENTES': 'AUCTION HALL', 'ACHETEURS AGRÉÉS': 'BUYERS ONLY',
    'AR MOR': '', 'STEREDENN': '', 'BUGALE MOR': '', 'GWENOLA': '', 'GV 913425': 'YV 913425', 'CC 832107': 'YV 832107', 'GV 905118': 'YV 905118', 'AD 771304': 'YV 771304',
    'LOT 0347  BAR': 'LOT 0347  BASS', 'ACHETEUR 112': 'BUYER 112', 'Bar de ligne': 'Sea bass', 'Lieu jaune': 'Pollack', 'Langoustines': 'Prawns', 'Maquereau': 'Mackerel', 'Saint-Pierre': 'John Dory',
    'FÊTE': 'FEAST', 'DE LA MER': 'OF THE SEA', 'Kervénec · 14 août': '14 August', 'PARDON': 'BLESSING', 'DES MARINS': 'OF THE BOATS', 'Bénédiction des bateaux': 'All welcome',
    'ACCÈS': 'NO', 'INTERDIT': 'ENTRY', 'AU PUBLIC': 'HARBOUR', 'ZONE PORTUAIRE': 'STAFF ONLY',
    'HORAIRES DES MARÉES': 'TIDES', 'PM': 'HW', 'BM': 'LW', 'COEF. 98 · GRANDE MARÉE': 'SPRING TIDE', 'BZH': 'YANTIS',
  },
  zones: { 'Base Alpha': 'South car park', 'Base Bravo': 'North car park', 'Estacade': 'Jetty', 'Chalutier': 'Trawler', 'Darse': 'Dock', 'Quai de débarquement': 'Landing quay',
    'Quais': 'Quays', 'Mezzanine': 'Mezzanine', 'Criée': 'Fish market', 'Esplanade': 'Market square', 'Mareyage': 'Fish traders', 'Fabrique de glace': 'Ice works',
    'Café de la Marine': 'Harbour café', 'Calvaire': 'Wayside cross', 'Venelle': 'Back lane', 'Ruelles': 'Alleys', 'Rue du Port': 'Harbour street' },
  roof: { mat: 'rooftiles', tint: [0.8, 0.46, 0.32], pitch: 0.42, dormers: false },
  // light: low gold sun over the city to the east, clear air, a thin haze left on the water
  atmo: { sunColor: 0xffd29a, sunI: 3.3, vmSun: 0xffd29a, fog: [0.86, 0.76, 0.6], fogD: 0.0055, fogH: [10, 0], fogSun: 2.2, // warm summer haze (Vincent 16 Dec: keep the old density, it softens the low poly)
    hemi: [0xc4d0dc, 0x8a7a64, 0.7], vmHemi: [0xc4d0dc, 0x8a7a64], envGround: 0x7a6e5e, bounce: [1.08, 0.98, 0.84], dust: [0.78, 0.72, 0.62],
    grade: { lo: [0.95, 0.98, 1.06], hi: [1.12, 1.03, 0.86], exp: 1.04, sat: 1.06 }, rays: [1.35, 1.1, 0.8], winLit: 0.1, lamps: 0.6 },
  water: { deep: [0.0, 0.035, 0.12], shallow: [0.0, 0.1, 0.17], scatter: [0.01, 0.08, 0.13], foam: [0.82, 0.86, 0.86], refl: 1.0, floor: [2.6, 9, 28], abs: [0.45, 0.12, 0.04], sand: [0.55, 0.56, 0.56], caus: 1, foamK: 0.4 },
};
/* Painted text in Yantov: the word table, accents dropped from anything else */
function efcYvWord(t) {
  const W = EFC_YV_HARBOUR.words, s = String(t);
  if (Object.prototype.hasOwnProperty.call(W, s)) return W[s];
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}
/* Run fn with every canvas text drawn in the Yantis script (same size and weight) and translated by efcYvWord */
function efcYvYantisText(fn) {
  if (typeof CanvasRenderingContext2D === 'undefined') return fn();
  const C = CanvasRenderingContext2D.prototype, F = { fillText: C.fillText, strokeText: C.strokeText, measureText: C.measureText };
  const wrap = (k) => function (t, ...a) {
    const font = this.font; this.font = font.replace(/(\d+(?:\.\d+)?px)\s+.*$/, '$1 "EFC Yantis", monospace');
    try { return F[k].call(this, efcYvWord(t), ...a); } finally { this.font = font; }
  };
  for (const k in F) C[k] = wrap(k);
  try { return fn(); } finally { Object.assign(C, F); }
}
/* Swap a palette table's entries for the time of fn (same tables the engine picks from, so the draws stay in step) */
function efcYvSwap(pairs, fn) {
  const saved = pairs.map(([obj, k, v]) => [obj, k, obj[k]]);
  for (const [obj, k, v] of pairs) obj[k] = v;
  try { return fn(); } finally { for (const [obj, k, v] of saved) obj[k] = v; }
}
/* 02u-embruns.js embrunsBackdrop asks: Yantov's skyline instead of the Breton coast and town (true: done) */
function efcYvHarbourBackdrop() {
  if (!EFC_YV_HARBOUR.on || MAPL.id !== 'embruns') return false;
  // the harbour is the city's origin; its own play area, perimeter houses and quays stand west of x = 40 inside |z| < 140
  efcYvSkyline({ origin: [0, 0], rot: 0, seed: 7701, clear: (x, z) => (x < 40 && Math.abs(z) < 140) || x < -36 });
  return true;
}
if (typeof MAP_DEFS !== 'undefined' && MAP_DEFS.embruns && EFC_YV_HARBOUR.on) {
  const D = MAP_DEFS.embruns, H = EFC_YV_HARBOUR, Y = EFC_YANTOV, build0 = D.build;
  D.kit = () => efcYvPortKit(); // 84a-efc-yantov-signs.js: these words, each line fitted to its board
  D.build = function () {
    efcYvSwap([[PAL_BZH, 'wash', Y.wash], [PAL_BZH, 'granite', Y.stone], [PAL_BZH, 'shutter', Y.shutter], [PAL_BZH, 'door', Y.door],
      [PORT_ROOF, 'mat', H.roof.mat], [PORT_ROOF, 'tint', H.roof.tint], [PORT_ROOF, 'pitch', H.roof.pitch], [PORT_ROOF, 'dormers', H.roof.dormers]], () => build0.call(this));
  };
  D.after = () => waterBuild(H.water); // the engine's harbour water, Aegean colours
  D.atmo = Object.assign({}, D.atmo, H.atmo, { sky: Object.assign({}, D.atmo.sky, { hor: [0.86, 0.78, 0.64], glow: [1.3, 1.05, 0.7] }) });
  D.skyPhoto = { key: 'kloofendal_48d', rot: 0.087, gain: 1.6 }; // Meltem's clear sky, turned onto this map's sun
  D.art = { cam: [-62, 12, 30], look: [40, 13, -14], fov: 52 }; // menu picture (tools/dev/illustrations.js): from the outer harbour, the quays under the city
  D.landmarks = [[-118, 17, -26, 'red harbour light'], [-118, 17, 26, 'green harbour light'], [Y.cathedral[0], 46, Y.cathedral[1], 'cathedral dome'], [Y.towers[0], 104, Y.towers[1], 'glass towers']];
  D.zones = D.zones.map(([n, ...r]) => [H.zones[n] || H.zones[Object.keys(H.zones).find((k) => _t(k) === n)] || n, ...r]);
  const m = (typeof MAPS !== 'undefined' && MAPS.find((q) => q.id === 'embruns')) || (typeof MAPS_DEPRECATED !== 'undefined' && MAPS_DEPRECATED.find((q) => q.id === 'embruns'));
  if (m) Object.assign(m, { name: H.name, tag: H.tag, desc: H.desc });
}
