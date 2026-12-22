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
/* Tips that fit the raid being loaded (W105): half of the time one of these, when any does. [what the raid has, words of the tip] */
const EFC_LOYA_TIP_FITS = [
  [(op) => op.patrol, /^The Orion patrol/], [(op) => op.intent === 'raid' && !op.scout, /^Their supply cache/], [(op, t) => t === 'dawn' || t === 'dusk', /^At dawn/],
  [(op, t, w) => w === 'rain', /^A clap of thunder/], [(op, t, w) => t === 'night' || w !== 'clear', /^They see less far/], [(op) => op.column, /^Stop the convoy/],
  [(op) => op.response > 0 && !op.quick && !op.defend, /^Red and white tape/],
];
function efcLoyaTipFit() {
  const op = EFC_LOYA_RAID.op; if (!op) return -1;
  const L = EFC_LOYA_TIP_FITS.filter(([has]) => has(op, EFC_NIGHT.time, EFC_WX.kind)).map(([, words]) => EFC_LOYA_TIPS.findIndex((t) => words.test(t))).filter((i) => i >= 0 && i !== efcLoyaTipLast);
  return L.length && Math.random() < 0.5 ? L[Math.floor(Math.random() * L.length)] : -1;
}
/* A tip picked at random, never the same one twice in a row. `raid`: for a map being loaded */
function efcLoyaTip(raid = false) {
  const n = EFC_LOYA_TIPS.length; if (!n) return '';
  let i = raid ? efcLoyaTipFit() : -1;
  if (i < 0) i = Math.floor(Math.random() * n);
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
  set('mlName', p.title); set('mlDesc', p.line); set('mlTip', efcLoyaTip(true));
  efcLoyaAirShow(m);
  return efcLoyaFontsReady();
});
/* The hour and the weather of the raid (W106): the same picture, graded by CSS alone, so nothing is fetched, decoded or waited for, and a
   line that says it (seven campaign maps have no picture). The hour is op.time as 96b wants it for this map, the weather op.weather as 96c
   does; the camp by the fire is always in the evening (98i, 98m3), and says so itself. By day in clear weather the screen is as it always was. */
const EFC_LOYA_AIR = {
  time: { dawn: 'At dawn', dusk: 'At dusk', night: 'At night' }, weather: { fog: 'in the fog', rain: 'in the rain' },
  rain: '', // the drops: one drawing, made the first time it rains
};
function efcLoyaAirOf(m) {
  if (!m) return { time: 'day', weather: 'clear' };
  return { time: efcHomeFor(m.id) ? 'dusk' : efcNightWant(m.id), weather: efcWxWant(m.id) };
}
function efcLoyaAirSays(a) {
  const t = [EFC_LOYA_AIR.time[a.time], EFC_LOYA_AIR.weather[a.weather]].filter(Boolean).join(', ');
  return t && `${t[0].toUpperCase()}${t.slice(1)}.`;
}
function efcLoyaAirRain() {
  if (EFC_LOYA_AIR.rain) return EFC_LOYA_AIR.rain;
  const r = efcRng(7), W = 900, H = 700; let d = '';
  for (let i = 0; i < 150; i++) { const l = 18 + r() * 44, x = r() * W, y = r() * (H - l); d += `M${x.toFixed(0)} ${y.toFixed(0)}l${(-l * 0.17).toFixed(1)} ${l.toFixed(0)}`; }
  return (EFC_LOYA_AIR.rain = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><path d="${d}" stroke="#dfe8f2" stroke-opacity=".3" stroke-width="1.1" fill="none"/></svg>`)}")`);
}
function efcLoyaAirShow(m) {
  const box = document.getElementById('matchload'), map = document.getElementById('mlMap'), desc = document.getElementById('mlDesc'); if (!box || !map || !desc) return;
  let air = document.getElementById('mlAir'), says = document.getElementById('mlWhen');
  if (!air) { air = document.createElement('div'); air.id = 'mlAir'; air.setAttribute('aria-hidden', 'true'); map.after(air); }
  if (!says) { says = document.createElement('p'); says.id = 'mlWhen'; says.className = 'ml-desc'; desc.after(says); }
  const a = efcLoyaAirOf(m); box.dataset.time = a.time; box.dataset.weather = a.weather;
  air.style.setProperty('--drops', a.weather === 'rain' ? efcLoyaAirRain() : 'none');
  says.textContent = efcHomeFor(m && m.id) ? '' : efcLoyaAirSays(a); says.hidden = !says.textContent;
}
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
  // W106: the picture's light (a filter) and the air before it (#mlAir: sky to ground). Not over a place without a picture
  st.textContent += `
#mlAir { position: absolute; inset: 0; background: var(--drops, none), var(--air, none); }
#mlMap.none + #mlAir { display: none; }
#mlWhen { margin-top: 4px; } #mlWhen[hidden] { display: none; }
#matchload:is([data-time="dawn"], [data-time="dusk"], [data-time="night"])[data-weather="clear"] #mlAir { mix-blend-mode: multiply; } /* coloured light; fog and rain lie over the picture instead */
#matchload[data-time="dawn"] { --air: linear-gradient(180deg, #8d9cd0 0%, #ffc3ae 42%, #a9a6c8 72%, #8286b0 100%); }
#matchload[data-time="dawn"] #mlMap { filter: saturate(.7) contrast(.9); }
#matchload[data-time="dusk"] { --air: linear-gradient(180deg, #54509a 0%, #ff8f55 44%, #a8607a 72%, #5d4672 100%); }
#matchload[data-time="dusk"] #mlMap { filter: saturate(.75); }
#matchload[data-time="night"] { --air: linear-gradient(180deg, #141c33 0%, #35436a 45%, #414e74 100%); }
#matchload[data-time="night"] #mlMap { filter: saturate(.45) contrast(1.05); }
#matchload[data-weather="fog"] { --air: linear-gradient(180deg, rgba(150,155,158,.92) 0%, rgba(150,155,158,.72) 45%, rgba(140,146,149,.3) 100%); }
#matchload[data-weather="fog"] #mlMap { filter: brightness(.85) saturate(.4) contrast(.85); }
#matchload[data-weather="rain"] { --air: linear-gradient(180deg, rgba(98,106,116,.86) 0%, rgba(92,100,110,.42) 45%, rgba(58,66,76,.2) 100%); }
#matchload[data-weather="rain"] #mlMap { filter: brightness(.72) saturate(.5); }
#matchload:is([data-time="dawn"], [data-time="dusk"])[data-weather="fog"] { --air: linear-gradient(180deg, rgba(88,90,114,.93) 0%, rgba(120,108,118,.72) 45%, rgba(78,78,96,.34) 100%); }
#matchload:is([data-time="dawn"], [data-time="dusk"])[data-weather="rain"] { --air: linear-gradient(180deg, rgba(58,62,84,.9) 0%, rgba(92,82,94,.48) 45%, rgba(40,42,60,.3) 100%); }
#matchload:is([data-time="dawn"], [data-time="dusk"]):is([data-weather="fog"], [data-weather="rain"]) #mlMap { filter: brightness(.6) saturate(.45); }
#matchload[data-time="night"][data-weather="fog"] { --air: linear-gradient(180deg, rgba(27,33,48,.94) 0%, rgba(36,43,60,.7) 45%, rgba(22,28,44,.4) 100%); }
#matchload[data-time="night"][data-weather="rain"] { --air: linear-gradient(180deg, rgba(12,16,27,.92) 0%, rgba(22,29,46,.48) 45%, rgba(12,17,32,.36) 100%); }
#matchload[data-time="night"]:is([data-weather="fog"], [data-weather="rain"]) #mlMap { filter: brightness(.45) saturate(.3); }`;
  document.head.appendChild(st);
})();

/* The start screen (#loading): shell.html's inline script picked its tip at first paint; this only fills it if that did not run */
(function efcLoyaBootTip() {
  const el = typeof document !== 'undefined' && document.getElementById('loadTip');
  if (!el) return;
  if (!el.textContent) el.textContent = efcLoyaTip(); else efcLoyaTipLast = EFC_LOYA_TIPS.indexOf(el.textContent); // the first map load shows another one
})();
