/* Tutorial & Firing Range signs (card G06): swaps Riposte's French port signs (PORT_SIGNS, src/02l-port.js) and portDecalAtlas()
   words to plain English militia-hideout and range labels drawn in the Yantis script ("EFC Yantis"), ported from 84b-efc-yantov-harbour.js.
   PORT_SIGNS and CanvasRenderingContext2D are restored in finally so Claudov and Yantov Harbour build their own atlases unchanged. */
const EFC_RANGE_SIGNS = [
  ['#f2efe6', '#1d3a63', 'FIRING\nRANGE', 'Arial, sans-serif', 78, '#1d3a63'],
  ['#1d3a63', '#f3e9d2', 'ARMOURY', 'Georgia, serif', 62, '#e9c46a'],
  ['#2e6f8e', '#f4f4ee', 'AMMO\nSTORE', 'Arial, sans-serif', 76, '#f4f4ee'],
  ['#efe9da', '#8c2f22', 'LIVE FIRE\nZONE', 'Arial, sans-serif', 64, '#8c2f22'],
  ['#2f5b3f', '#f1ead6', 'TRAINING\nHALL', 'Georgia, serif', 64, '#f1ead6'],
  ['#f4f2ec', '#1d3a63', 'RANGE CONTROL', 'Arial, sans-serif', 64, '#b3261e'],
  ['#9a2b20', '#f6efdf', 'NO SMOKING', 'Georgia, serif', 68, '#f6efdf'],
  ['#f6d64a', '#1a1a1a', 'EXIT\nCLEAR WEAPON', 'Arial, sans-serif', 50, '#1a1a1a'],
];
const EFC_RANGE_WORDS = {
  'AR MOR': '', 'STEREDENN': '', 'BUGALE MOR': '', 'GWENOLA': '',
  'GV 913425': 'YV 913425', 'CC 832107': 'YV 832107', 'GV 905118': 'YV 905118', 'AD 771304': 'YV 771304',
  'LOT 0347  BAR': 'LANE 01  READY', '48 KG  EXTRA': 'SAFE ZONE', 'ACHETEUR 112': 'RANGE 01',
  'Bar de ligne': 'Targets', 'Lieu jaune': 'Plates', 'Sole': 'Paper', 'Langoustines': 'Drills', 'Maquereau': 'Reloads', 'Saint-Pierre': 'Zeroing',
  'FÊTE': 'RANGE', 'DE LA MER': 'RULES', 'Kervénec · 14 août': 'Keep muzzle downrange',
  'PARDON': 'SAFETY', 'DES MARINS': 'CHECK', 'Bénédiction des bateaux': 'Clear weapons here',
  'ACCÈS': 'NO', 'INTERDIT': 'ENTRY', 'AU PUBLIC': 'LIVE FIRE', 'ZONE PORTUAIRE': 'RANGE ONLY',
  'HORAIRES DES MARÉES': 'RANGE HOURS', 'PM': 'AM', 'BM': 'PM', 'COEF. 98 · GRANDE MARÉE': 'EYE & EAR PROTECTION',
  'BZH': 'YANTIS',
};
function efcRangeSignWord(t) {
  const s = String(t);
  if (Object.prototype.hasOwnProperty.call(EFC_RANGE_WORDS, s)) return EFC_RANGE_WORDS[s];
  if (typeof EFC_YV_HARBOUR !== 'undefined' && Object.prototype.hasOwnProperty.call(EFC_YV_HARBOUR.words, s)) return EFC_YV_HARBOUR.words[s];
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
function efcRangeYantisText(fn) {
  if (typeof CanvasRenderingContext2D === 'undefined') return fn();
  const C = CanvasRenderingContext2D.prototype, F = { fillText: C.fillText, strokeText: C.strokeText, measureText: C.measureText };
  const wrap = (k) => function (t, ...a) {
    const font = this.font; this.font = font.replace(/(\d+(?:\.\d+)?px)\s+.*$/, '$1 "EFC Yantis", monospace');
    try { return F[k].call(this, efcRangeSignWord(t), ...a); } finally { this.font = font; }
  };
  for (const k in F) C[k] = wrap(k);
  try { return fn(); } finally { Object.assign(C, F); }
}
/* Build portKit() with English range signs and decals in Yantis script, then restore PORT_SIGNS intact */
function efcRangePortKit() {
  if (typeof PORT_SIGNS === 'undefined') return portKit();
  const saved = PORT_SIGNS.map((row) => row.slice());
  for (let i = 0; i < PORT_SIGNS.length && i < EFC_RANGE_SIGNS.length; i++) PORT_SIGNS[i] = EFC_RANGE_SIGNS[i];
  try { return efcRangeYantisText(() => portKit()); } finally {
    for (let i = 0; i < saved.length; i++) PORT_SIGNS[i] = saved[i];
  }
}
