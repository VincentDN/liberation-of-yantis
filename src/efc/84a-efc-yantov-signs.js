/* Painted text every map shares, in English (card G22): the shop signs, posters and stencils of the engine's common atlases
   (signAtlas, decalAtlas, src/02c-materials.js) are French, and the materials step paints them again for every map. They are drawn
   here with English words in the Yantis script, by the harbour's translator (84b-efc-yantov-harbour.js) with this table.
   Yantov Harbour, Claudov, Kastri and Lykos pass paint the port atlases with the harbour's own words: efcYvPortKit(). */
const EFC_YV_SIGN_WORDS = {
  'ÉPICERIE': 'GROCER', 'PHARMACIE': 'PHARMACY', 'CAFÉ DU SOUK': 'SOUK CAFE', 'BOULANGERIE': 'BAKERY', 'GARAGE': 'GARAGE', 'HÔTEL': 'HOTEL', 'TAILLEUR': 'TAILOR', 'TÉLÉPHONE': 'TELEPHONE',
  'GRAND': 'GRAND', 'CONCERT': 'CONCERT', 'ÉLECTIONS': 'ELECTIONS', 'FÊTE': 'VILLAGE', 'DU VILLAGE': 'FEAST', 'CIRQUE': 'CIRCUS',
  'DÉFENSE': 'POST', "D'AFFICHER": 'NO BILLS', 'STATIONNEMENT': 'NO', 'INTERDIT': 'PARKING',
};
/* fn with its painted text translated by words; the script runs wide, so a line longer than max px (a number, or a function of the
   font's size in px and the alignment) is drawn smaller to stay in its frame */
function efcYvPaintWords(words, max, fn) {
  if (typeof CanvasRenderingContext2D === 'undefined') return fn();
  const C = CanvasRenderingContext2D.prototype, F = { fillText: C.fillText, strokeText: C.strokeText }, measure = C.measureText;
  for (const k in F) C[k] = function (t, ...a) {
    const font = this.font, w = measure.call(this, t).width, m = typeof max === 'function' ? max(parseFloat(/([\d.]+)px/.exec(font)[1]), this.textAlign) : max;
    if (w > m) this.font = font.replace(/(\d+(?:\.\d+)?)px/, (q, n) => ((n * m) / w).toFixed(1) + 'px');
    try { return F[k].call(this, t, ...a); } finally { this.font = font; }
  };
  try { return efcYvSwap([[EFC_YV_HARBOUR, 'words', words]], () => efcYvYantisText(fn)); } finally { Object.assign(C, F); }
}
/* The port atlases (02l-port.js) with the harbour's words, for the harbour and the maps that borrow the port kit. Decal widths by text size: the price
   slate (24 px, a price on the same line), the tide table's columns (16 px, from the left), the graffito (66 px), the posters and the rest */
function efcYvPortKit() {
  const W = EFC_YV_HARBOUR.words, width = (px, align) => (px === 24 ? 96 : px === 16 && align === 'left' ? 62 : px === 66 ? 200 : 160);
  TEX.signs3 = efcYvPaintWords(W, 440, portSignAtlas); TEX.decals3 = efcYvPaintWords(W, width, portDecalAtlas);
}
/* eslint-disable no-func-assign, no-global-assign */
{
  const signs0 = signAtlas, decals0 = decalAtlas; // 512 px boards; posters 186 px wide, stencils 256
  signAtlas = () => efcYvPaintWords(EFC_YV_SIGN_WORDS, 440, signs0);
  decalAtlas = () => efcYvPaintWords(EFC_YV_SIGN_WORDS, 164, decals0);
}
/* eslint-enable no-func-assign, no-global-assign */
