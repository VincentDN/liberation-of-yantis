/* Liberation of Yantis loading screens (roadmap S16, Vincent 8-11 Dec): one screen per place, each with its title, one line and a
   gameplay tip; the start screen gets a tip too. The look is in shell.html (LoYa loading screens block); the map loading screen is
   filled by the engine's menuLoading (09e-menus.js), which then asks the 'load:screen' service here. The island page shows the same
   tips (island/shared/loading-screen.js keeps its copy of this list; tools/dev/efc/test-loya-loading.mjs checks that they match). */

/* Gemini's N14 tips (9 Dec), keys checked against the binds on 11 Dec (08a-binds.js, the raid prompts, the T, C and R rules). The list
   lives in shell.html's #loyaTips data block, so the start screen can show one before this script has even loaded. */
const EFC_LOYA_TIPS = (() => {
  try { const el = typeof document !== 'undefined' && document.getElementById('loyaTips'); const a = el && JSON.parse(el.textContent); return Array.isArray(a) ? a : []; } catch (e) { return []; }
})();

/* One screen per place: its title and line. The line is something a person from Yantis would tell a friend: what the place was to us, then
   what the Occupier made of it, no names or lore (docs/loya/YANTIS.md section 6; Claudov's and the Outskirts' (Khamsin's) lines are from there). A map not
   listed keeps its own name and description, so a new map works before it has a line. */
const EFC_LOYA_PLACES = {
  range: { title: 'Tutorial & Firing Range', line: 'Learn LoYa’s mechanics, try out all guns in the firing range, and talk to the developer, Kaiser Cat!' },
  claudov: { title: 'Claudov', line: 'The harbour where our fathers mended nets. They put a fence around it.' },
  sable: { line: 'The dry country. Our grandparents walked it to the sea every spring.' },
  simoun: { line: 'We learned to swim here. Now their camps sit on our wells.' },
  embruns: { line: 'The whole city bought its fish here at dawn. Now they decide which boats go out.' },
  meltem: { line: 'We danced in the church square every summer. Now they stand on the corners.' },
  lotissement: { line: 'Supper was still on the table when they came. Now they sleep in our beds.' },
  givre: { line: 'We used to wave the night train off from here. No train has left since they came.' },
  floreal: { line: 'Sundays were for the glasshouse and the flowers. They walk on the flower beds.' },
  tephra: { line: 'Our grandfathers cut Yantov out of this hill, stone by stone. It is not theirs to dig.' },
  outpost: { line: 'There was a hamlet here. They put a wall around it and sleep in the houses.' },
  roadblock: { line: 'You could drive to the chapel once without showing papers.' },
  village: { line: 'We picked these vines together every autumn. Now they keep their guns in our school.' },
  river: { line: 'Our fathers built this bridge by hand. Now you queue to cross it.' },
  elatos: { line: 'We cut wood here and swam in the mill pond. Now they count us from the ridge.' },
  convoy: { line: 'We took this road to market. Now only their columns pass.' },
  forest: { line: 'We cut and carted pine here every autumn. Now their trucks use the road.' },
};

/* Simoun is a coast (82d-efc-simoun-coast.js), no longer the engine's sea of dunes: its entry on the map lists says so */
Object.assign(MAPS.find((m) => m.id === 'simoun') || {}, { tag: 'Pine coast', desc: 'A hot coast of pines, olives and pale sand. The Occupier holds the wells and the camps.' });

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

/* The place's line breaks evenly, never one word alone on the second row. Reduced motion: the loading bars step to their value instead of
   sliding (shell.html's .bar) */
(function efcLoyaLoadingCss() {
  if (typeof document === 'undefined') return;
  const st = document.createElement('style');
  st.textContent = '.ml-desc { text-wrap: balance; } @media (prefers-reduced-motion: reduce) { #loading .bar i, #matchload .bar i { transition: none; } }';
  document.head.appendChild(st);
})();

/* The start screen (#loading): shell.html's inline script picked its tip at first paint; this only fills it if that did not run */
(function efcLoyaBootTip() {
  const el = typeof document !== 'undefined' && document.getElementById('loadTip');
  if (!el) return;
  if (!el.textContent) el.textContent = efcLoyaTip(); else efcLoyaTipLast = EFC_LOYA_TIPS.indexOf(el.textContent); // the first map load shows another one
})();
