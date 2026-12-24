/* The public slice (90d-efc-loya-slice.js) keeps its own browser storage: build.py puts EFC_SLICE_STORE in front of every key the game reads
   or writes, '' in the normal game (keys unchanged), 'slice:' in slice mode, so slice raids never touch the normal game's stash, settings or
   looks on the same address. First file of the build: the settings and the language are read right after. */
const EFC_SLICE_STORE = typeof document !== 'undefined' && document.documentElement && document.documentElement.classList.contains('efc-slice') ? 'slice:' : '';
/* First visit: start from the normal game's settings when there are any (volume, keys, graphics), and take over the save that the slice kept
   without a prefix on its first day (21 Dec 2026). L: raw storage, past the prefix build.py adds. */
(function efcSliceStoreSeed() {
  if (!EFC_SLICE_STORE) return;
  try {
    const L = localStorage, base = EFC_BETA_PAGES ? 'claudov-' + EFC_PAGES_CHANNEL + ':' : '';
    for (const k of ['dc_settings', 'loya-slice-v1']) {
      const old = L.getItem(base + k);
      if (old !== null && L.getItem(base + EFC_SLICE_STORE + k) === null) L.setItem(base + EFC_SLICE_STORE + k, old);
    }
    L.removeItem(base + 'loya-slice-v1');
  } catch (e) { /* storage unavailable: defaults, nothing kept */ }
})();
/* Pre-release channels on Pages (build.py with EFC_BETA_PAGES: /beta/, /unstable/) keep their keys apart from the live game's, which sits on the
   same address: there build.py sends every storage call of this page through efcPagesStore. The island page is copied into dist/ as it is and
   knows no channel, so the keys the two pages hand to each other (docs/loya/BRIDGE.md) keep their own names. With a prefix on this side only,
   an operation launched on the island never reached the game on /beta/, and the game never saw the campaign's rebels (found 22 Dec 2026).
   The slice has no island: its 'slice:' keys are not in the list, so they stay apart as before. */
const EFC_PAGES_SHARED = ['loya-campaign-v1', 'loya-op', 'loya-result', 'loya-op-began', 'loya-left', 'loya-rebel-look', 'loya-camp-war', 'loya-women', 'loya-large', 'loya-music', 'loya-volume', 'loya-missing-voice'];
function efcPagesKey(k) { return EFC_BETA_PAGES && !EFC_PAGES_SHARED.includes(k) ? 'claudov-' + EFC_PAGES_CHANNEL + ':' + k : k; }
function efcPagesStore(S) {
  return { getItem: (k) => S.getItem(efcPagesKey(k)), setItem: (k, v) => S.setItem(efcPagesKey(k), v), removeItem: (k) => S.removeItem(efcPagesKey(k)) };
}
