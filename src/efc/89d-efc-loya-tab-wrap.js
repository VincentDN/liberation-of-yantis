/* LoYa G23: Tab and Shift+Tab stay inside an open dialog of the game page, wrapping at both ends. The rule of the island's trapTab
   (island/shared/modal.js), called by each dialog's own key handler. The focus is always moved here, never left to the browser: during a
   match the engine takes Tab for the scoreboard and the inventory. */
const EFC_LOYA_TABBABLE = 'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea, [tabindex]';
function efcLoyaTabWrap(root, e) {
  e.preventDefault();
  if (e.type !== 'keydown') return;
  const all = [...root.querySelectorAll(EFC_LOYA_TABBABLE)].filter((el) => el.tabIndex >= 0 && el.getClientRects().length);
  if (!all.length) return;
  const i = all.indexOf(document.activeElement), n = all.length;
  all[i < 0 ? (e.shiftKey ? n - 1 : 0) : (i + (e.shiftKey ? n - 1 : 1)) % n].focus();
}
