/* Gun model credits (docs/loya/RELEASE-OWN-NAME.md, N2 and N3): one ledger, assets/models-credits.json, written into NOTICE.md by
   tools/dev/loya/models-credits.py and joined to the page by build.py as EFC_MODEL_CREDITS. The Credits screen's "Gun models" card and the
   firing range credit signs (66-efc-range-credits.js) both read it here, so the notice, the screen and the signs cannot drift apart.
   A gun with no ledger row and not in the built-in-code list shows "credit missing" (and fails tools/dev/loya/test-models-credits.mjs). */
function efcModelCredits() {
  return typeof EFC_MODEL_CREDITS !== 'undefined' ? EFC_MODEL_CREDITS : { line: '', inCode: [], models: [] };
}
/* The source models a weapon key is built from (the AKMS has two, the Spear and its retro variant share one) */
function efcModelCreditsFor(wkey) { return efcModelCredits().models.filter((m) => (m.weapons || []).includes(wkey)); }
function efcModelCreditBuiltInCode(wkey) { return efcModelCredits().inCode.includes(wkey); }
/* "low-poly RPK 7.62" by D_U, CC BY 4.0 */
function efcModelCreditText(m) { return '"' + m.title + '" by ' + m.author + (m.licence ? ', ' + m.licence : ''); }

function efcModelCreditsScreen() {
  const ul = document.getElementById('efcCrGuns'), code = document.getElementById('efcCrGunsCode');
  if (!ul || ul.childElementCount) return;
  for (const m of efcModelCredits().models) {
    const li = document.createElement('li');
    li.dataset.model = m.id;
    li.textContent = efcModelCreditText(m) + ' (' + String(m.source || '').replace(/^https?:\/\//, '') + ')';
    ul.appendChild(li);
  }
  if (code) code.textContent = efcModelCredits().line;
}
efcOn('ui:init', efcModelCreditsScreen);
