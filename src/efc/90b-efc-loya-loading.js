/* Liberation of Yantis loading screens (roadmap S16, Vincent 8-11 Dec): one screen per place, each with its title, one line and a
   gameplay tip; the start screen gets a tip too. The look is in shell.html (LoYa loading screens block); the map loading screen is
   filled by the engine's menuLoading (09e-menus.js), which then asks the 'load:screen' service here. The island page shows the same
   tips (island/shared/loading-screen.js keeps its copy of this list; tools/dev/efc/test-loya-loading.mjs checks that they match). */

/* Gemini's N14 tips (9 Dec), keys checked against the binds on 11 Dec (08a-binds.js, the raid prompts, the T, C and R rules). The list
   lives in shell.html's #loyaTips data block, so the start screen can show one before this script has even loaded. */
const EFC_LOYA_TIPS = (() => {
  try { const el = typeof document !== 'undefined' && document.getElementById('loyaTips'); const a = el && JSON.parse(el.textContent); return Array.isArray(a) ? a : []; } catch (e) { return []; }
})();

/* One screen per place: its title and line. A map not listed keeps its own name and description (Kastri, Lykos pass). */
const EFC_LOYA_PLACES = {
  range: { title: 'Tutorial & Firing Range', line: 'Learn LoYa’s mechanics, try out all guns in the firing range, and talk to the developer, Neuralfox!' },
  claudov: { title: 'Claudov', line: 'The original map.' },
};

let efcLoyaTipLast = -1;
/* A tip picked at random, never the same one twice in a row */
function efcLoyaTip() {
  const n = EFC_LOYA_TIPS.length; if (!n) return '';
  let i = Math.floor(Math.random() * n);
  if (n > 1 && i === efcLoyaTipLast) i = (i + 1) % n;
  efcLoyaTipLast = i;
  return EFC_LOYA_TIPS[i];
}
function efcLoyaPlace(m) {
  const p = m && EFC_LOYA_PLACES[m.id];
  return { title: (p && p.title) || (m && m.name) || '', line: p ? p.line : (m && m.desc) || '' };
}

/* The map loading screen (#matchload): the engine has written the map's name and description; the place's own title, line and a tip
   replace them. The fonts each line uses are waited for (preloaded by shell.html, so this is a few ms at most, capped) so the title
   never shows in a fallback font and then swaps. */
efcProvide('load:screen', (m) => {
  if (typeof document === 'undefined') return;
  const p = efcLoyaPlace(m), set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
  set('mlName', p.title); set('mlDesc', p.line); set('mlTip', efcLoyaTip());
  return efcLoyaFontsReady();
});
function efcLoyaFontsReady(ms = 600) {
  if (typeof document === 'undefined' || !document.fonts || !document.fonts.load) return Promise.resolve();
  const want = ['700 40px "Barlow Condensed"', '600 16px "Barlow Condensed"', '400 16px "Barlow Condensed"'];
  return Promise.race([Promise.all(want.map((f) => document.fonts.load(f).catch(() => null))), new Promise((r) => setTimeout(r, ms))]);
}

/* Reduced motion: the loading bars step to their value instead of sliding (shell.html's .bar) */
(function efcLoyaLoadingCss() {
  if (typeof document === 'undefined') return;
  const st = document.createElement('style');
  st.textContent = '@media (prefers-reduced-motion: reduce) { #loading .bar i, #matchload .bar i { transition: none; } }';
  document.head.appendChild(st);
})();

/* The start screen (#loading): shell.html's inline script picked its tip at first paint; this only fills it if that did not run */
(function efcLoyaBootTip() {
  const el = typeof document !== 'undefined' && document.getElementById('loadTip');
  if (!el) return;
  if (!el.textContent) el.textContent = efcLoyaTip(); else efcLoyaTipLast = EFC_LOYA_TIPS.indexOf(el.textContent); // the first map load shows another one
})();
