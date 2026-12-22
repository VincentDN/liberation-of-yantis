/* LoYa: the moved camp differs by the kind of place it is at (98m holds the lodge, the farm and the fort; GREATEST.md W16, W31):
   - the beach (Simoun's shore): Marezha and Myrtia, on the sea. A boat shed, two boats drawn up, the wounded under a sail by the rock;
   - the cottage (the terraces over Kastri): Lithia and Vrisi, in the hills. The shepherd's house, the worst wounded in his bedroom.
   Every other town or village keeps the farm at the crossroads. Which is which follows the island's own relief (test-loya-home-sites.mjs). */
Object.assign(EFC_HOME_SITES, {
  coast: {
    map: 'simoun', ring: { r: 90, hard: 88 }, // the map's own zone (70 m, ten seconds outside it kill) ends short of the beach
    start: { x: -66.4, z: 15.6, yaw: -0.55 }, fire: { x: -72.5, z: 25.6 }, y: 2.1, glow: 0.22, // y: the yard's height, a step above the beach
    air: { sunI: 1.15, hemi: [0x6c7cb0, 0x40342e, 0.42], lamps: 0.7, grade: { lo: [0.92, 0.96, 1.12], hi: [1.1, 0.98, 0.86], exp: 0.98, sat: 0.95, con: 1.06 } }, // white sand: less light, or the evening looks like noon
    seats: [...EFC_HOME_RING(-72.5, 25.6), { x: -79.6, z: 26.2, yaw: -1.6, pose: 'watch' }, // looking out to sea
      { x: -66.6, z: 29.6, yaw: 0.4, pose: 'cross' }, { x: -75.4, z: 30.4, yaw: 2.6, pose: 'stand' }, { x: -68.2, z: 21.4, yaw: -0.8, pose: 'cross' }, { x: -76.9, z: 21.2, yaw: -1.9, pose: 'stand' }, { x: -66.0, z: 26.2, yaw: 1.4, pose: 'stand' }],
    beds: [25.4, 24.25, 26.55, 23.1, 27.7, 21.95, 28.85].map((z) => [-64.5, z, 1, 0.42]),
    beam: { x: -69, w: 7.6, h: 0.5, deep: 0.2, y: 2.56, z: 31.5 }, // over the shed's door
    hang: [-70.7, 2.32, 31.2], rack: { x: -70.7, z: 31.0 }, table: { x: -76.0, z: 28.4, yaw: 1.35 }, line: { a: [-78.2, 31.6, 3.5], b: [-78.6, 21.4, 3.5], own: true },
  },
  hills: {
    map: 'outpost', start: { x: -14.6, z: 36.8, yaw: -1.63 }, fire: { x: -30.6, z: 35.5 },
    seats: [...EFC_HOME_RING(-30.6, 35.5), { x: -18.8, z: 31.2, yaw: 2.9, pose: 'watch' }, // at the end of the field wall, over the valley
      { x: -24.8, z: 38.3, yaw: -2.2, pose: 'cross' }, { x: -34.8, z: 34.2, yaw: 1.3, pose: 'stand' }, { x: -26.6, z: 33.5, yaw: -0.6, pose: 'cross' }, { x: -35.0, z: 37.4, yaw: 1.9, pose: 'stand' }, { x: -23.2, z: 33.6, yaw: 0.2, pose: 'stand' }],
    beds: [], // efcHomeCottage: they follow the house
    beam: { x: -28, w: 8.6, h: 0.5, deep: 0.2, y: 2.4, z: 38.7 }, // hung before the eave, on two posts
    hang: [-31.0, 2.3, 38.95], rack: { x: -31.0, z: 39.1, lit: 0.12 }, table: { x: -25.6, z: 35.6, yaw: 0.15 }, line: { a: [-20.6, 32.9, 3.6], b: [-19.4, 42.4, 3.6], own: true },
  },
});
const EFC_HOME_KINDS = { 'agia-marina': 'coast', myrtia: 'coast', lithia: 'hills', vrisi: 'hills' };
const efcHomeSiteFor0 = efcHomeSiteFor;
efcHomeSiteFor = function (at) { const id = efcHomeSiteFor0(at); return (id === 'farm' && EFC_HOME_KINDS[at]) || id; };
const efcHomeAt = (id) => EFC_HOME.built && EFC_HOME.site === id;

/* ---------- The beach ---------- */
function efcHomeCoast() {
  const M = DECOR, y = reliefFlat(-71.8, 26.6, 8.2, 7, 0, { y: EFC_HOME_SITES.coast.y, margin: 0.3, fade: 3 }), R = rngOf(9821); efcHomeCamp(y);
  // the boat shed, its front to the yard, the dune at its back
  smShack(-69, smFlat(-69, 33.4, 4, 1.8, 0, 1.2), 33.4, Math.PI, 8, 3.5, 2.95, R, { win: 0, door: -3.1 });
  M.place(PF.netPile(2, 2.0, 1.5, 0.7), -71.2, y, 33.4, 0.3); M.lamp(-68, y + 2.1, 33.2, [1, 0.74, 0.45], 0.7, 4);
  // two boats drawn up, their bows to the sea, and what the sea needs
  for (const [x, z, a] of [[-78.4, 18.6, -1.45], [-74.9, 17.2, -1.8]]) { const by = smFlat(x, z, 1.9, 0.9, 0, 1.2); M.place(PF.barque(), x, by, z, a); M.col(x - 1.4, x + 1.4, by, by + 0.6, z - 0.6, z + 0.6, 'wood'); }
  M.place(PF.netPile(5, 2.2, 1.6, 0.75), -71.6, smY(-71.6, 18.8, 1), 18.8, 0.4); M.place(PF.lobsterPots(3, 2, 1, 4), -64.6, y, 31.4, 0.1);
  // the wounded under a sail, their heads to the rock
  for (const [x, z] of EFC_FOLK.beds) M.place(PF.efcLcCot(), x, y, z, 0);
  smTarp(-64.5, y, 25.4, Math.PI / 2, 8.6, 3.2, 2.1, 2.6, [0.74, 0.69, 0.58]); M.lamp(-64.9, y + 1.9, 25.4, [1, 0.74, 0.45], 0.8, 5);
}
const EFC_HOME_SAND = [0.36, 0.4, 0.52], efcHomeSmTint0 = efcSmTint; // the noon-white sand in the evening's shade: the eye adapts to a darker picture, so the light alone cannot do it
efcSmTint = function (...a) { const c = efcHomeSmTint0(...a); return efcHomeAt('coast') ? c.map((v, i) => v * EFC_HOME_SAND[i]) : c; };
const efcHomeSmDress0 = smDress, efcHomePlantOk0 = efcSmPlantOk;
smDress = function (R) { // before the sand is meshed, so the yard is level to the eye too; no grass on it
  if (!efcHomeAt('coast')) return efcHomeSmDress0(R);
  efcHomeCoast(); SM_PADS.push([-71.8, 25, 10, 10, 3, EFC_HOME_SITES.coast.y]); try { efcHomeSmDress0(R); } finally { SM_PADS.pop(); }
};
efcSmPlantOk = function (x, z) { return !(efcHomeAt('coast') && hyp(x + 71.8, z - 24) < 13) && efcHomePlantOk0(x, z); };

/* ---------- The shepherd's cottage ---------- */
/* Only a vine by the door: the rack, the beam and its lamp take the front */
function efcHomeFront(M, S, z) { M.place(PF.cyClimber('vine', 1.8, 2.8), -3.6, 0, z + 0.02, 0, { nocol: true, tint: [0.72, 0.72, 0.68] }); }
const efcHomeCottage0 = efcLcCottage, efcHomeCountry0 = efcOpCountry;
function efcHomeCottage(x, z, turn, o) {
  const front = efcLcFront; efcLcFront = efcHomeFront; let r; try { r = efcHomeCottage0(x, z, turn, { ...o, kit: 'billet' }); } finally { efcLcFront = front; }
  const M = DECOR, [cx, cz] = efcLcSnap(x, z, turn, 0.4, 1.35), y = reliefFlat(cx, cz - 7, 8.6, 3.2, 0, { margin: 0.2, fade: 2 });
  efcLcKeep(-27.4, 36.2, 9.4, 4.2); efcLcKeep(cx + 5.8, cz + 0.4, 1.8, 2.6); efcHomeCamp(y);
  for (const x of [-32.2, -23.8]) efcElPost(x, 38.7, y - 0.3, y + 2.2, 0.08);
  // four in his bedroom (two bunks, two cots), three under a tarpaulin against the gable, their heads to the wall
  const bx = cx + 3.0, gx = cx + 5.6, B = EFC_HOME_SITES.hills.beds; B.length = 0;
  B.push([bx, cz + 2.2, 1], [bx, cz - 2.0, 1], [bx + 0.05, cz + 0.8, 1, 0.42], [bx + 0.05, cz - 0.6, 1, 0.42], [gx, cz + 0.4, -1, 0.42], [gx, cz - 0.75, -1, 0.42], [gx, cz + 1.55, -1, 0.42]);
  for (const [a, b, h, up] of B) if (up) M.place(PF.efcLcCot(), a, y, b, h > 0 ? 0 : Math.PI);
  smTarp(gx + 0.1, y, cz + 0.4, -Math.PI / 2, 4.2, 2.9, 2.1, 2.6, [0.4, 0.42, 0.32]); M.lamp(gx + 0.3, y + 1.9, cz + 0.4, [1, 0.74, 0.45], 0.8, 5);
  return r;
}
efcOpCountry = function () { if (!efcHomeAt('hills')) return efcHomeCountry0(); efcLcCottage = efcHomeCottage; try { efcHomeCountry0(); } finally { efcLcCottage = efcHomeCottage0; } };
