/* Names on the beam (docs/loya/YANTIS.md hook 13, 16 Dec 2026): a wooden beam on the range's back wall, between the two arena doors,
   carries the names of the save's campaign fighters who went down in a raid, painted pale on dark timber in the Yantis script like the range walls and
   decoding to English while the player looks at it (efcWallText, 66-efc-range-script.js). A name is carved once, the first time that
   fighter falls; quick-raid and nameless rebels (the same rule as the execution line, efcExhRememberLines) are not.
   Saved on the game page in localStorage 'loya-fallen' as [{ name, map, at }] (oldest first, EFC_FALLEN.max kept).
   The beam and its names are built with the range level, so a new name shows from the next visit to the range. */
const EFC_FALLEN = { key: 'loya-fallen', max: 24, perLine: 3, x: [-2.4, 2.4], y: [2.0, 2.52], depth: 0.16, tint: [0.42, 0.33, 0.24] };

function efcFallenList() {
  try { const a = JSON.parse(localStorage.getItem(EFC_FALLEN.key) || '[]'); return Array.isArray(a) ? a.filter((f) => f && typeof f.name === 'string') : []; } catch (e) { return []; }
}
/* The rebel of this raid, when it is a named campaign fighter: its name in capitals, else '' */
function efcFallenRebelName() {
  const lines = typeof efcExhRememberLines === 'function' ? efcExhRememberLines() : [];
  return lines.length > 1 ? lines[0].replace(/\.$/, '') : '';
}
function efcFallenAdd(name, map) {
  if (!name) return false;
  const list = efcFallenList();
  if (list.some((f) => f.name === name)) return false;
  list.push({ name, map: map || '', at: Date.now() });
  try { localStorage.setItem(EFC_FALLEN.key, JSON.stringify(list.slice(-EFC_FALLEN.max))); } catch (e) { return false; }
  return true;
}
efcOn('died', (v) => {
  if (typeof PL === 'undefined' || v !== PL.ent || !efcRaidMode()) return;
  const map = typeof MAPL !== 'undefined' ? MAPL.id : '';
  if (map === 'range' || (typeof EFC_LOYA_RAID !== 'undefined' && EFC_LOYA_RAID.test)) return;
  efcFallenAdd(efcFallenRebelName(), map);
});

/* ---------- On the range ---------- */
/* The beam itself: plain timber against the back wall's middle section (built from efcRoomsLevel); only once someone has fallen */
function efcFallenBeam() {
  if (!efcFallenList().length) return;
  const F = EFC_FALLEN, z = EFC_ROOMS.z1 + 0.5;
  box('timber', F.x[0], F.x[1], F.y[0], F.y[1], z, z + F.depth, { m: 'wood', tint: F.tint }); // dark, so the pale names read
}
/* The names on the beam's face, a few per line, as a painted wall text (from efcRoomsTexts) */
function efcFallenTexts() {
  const names = efcFallenList().map((f) => f.name.toUpperCase());
  if (!names.length) return [];
  const F = EFC_FALLEN, lines = [];
  for (let i = 0; i < names.length; i += F.perLine) lines.push(names.slice(i, i + F.perLine).join('   '));
  const rows = Math.min(lines.length, 2), shown = lines.slice(-rows); // the newest names when the beam is full
  const w = (F.x[1] - F.x[0]) - 0.2, h = F.y[1] - F.y[0];
  const T = efcWallText({ lines: shown, s: 12, style: 'painted', color: 'rgb(226,214,190)', w, pos: [0, (F.y[0] + F.y[1]) / 2, EFC_ROOMS.z1 + 0.5 + F.depth + 0.02], rotY: 0 });
  const k = Math.min(1, (h - 0.08) / T.mesh.geometry.parameters.height); // fit the beam's height
  T.mesh.scale.setScalar(k);
  return [T];
}
