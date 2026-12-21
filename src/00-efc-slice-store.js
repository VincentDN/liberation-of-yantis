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
