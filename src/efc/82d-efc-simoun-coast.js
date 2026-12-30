/* Simoun on the coast (ROADMAP F6): west of the ring the far dunes give way to a beach and the Mediterranean, the low sun setting over it. */
/* Everything inside the play ring stays as it was (raid data, S46 rock collision, S47 wreck search): the coast starts past the ring's
   hard edge (80 m), so the ground only changes where nobody can walk. The sea reuses the engine's harbour water (02m-water.js) with
   Meltem's Aegean colours; smH (02yl-simoun.js) calls efcSmCoast last, so the relief grid, the horizon rings, the props and the sand
   veils all read the same shore.
   Shore: x = efcSmShoreX(z), a shallow bay (headlands to the north and south), the same on both halves of the mirrored map.
   Profile across it, d = metres inland from the waterline: underwater the sand slopes away (efcSmCoast.under per metre, at most
   EFC_SM_COAST.deep), the beach climbs efcSmCoast.beach per metre, and from d = blend[0] to blend[1] the desert dunes take over again. */
// var, not const: the map definition samples smH (POI heights) while the script is still loading, before this file runs
var EFC_SM_COAST = {
  y: 0, // sea level (the sand floor sits at 2.4 m, the salt flat at 2.0 m: a coastal sabkha just above the sea)
  x: -95, // waterline on the axis (the ring's hard edge is x = -80)
  bay: 14, // the shore runs this much further west at the headlands
  bayZ: [60, 220], // |z| where the headlands start and are full
  beach: 0.09, under: 0.07, deep: 6, lip: 0.08, // m per m on the beach, under water; deepest floor; sand height at the waterline
  blend: [12, 28], // dunes come back between these distances inland
};
function efcSmShoreX(z) {
  const C = EFC_SM_COAST, az = Math.abs(z);
  return C.x - C.bay * smoothstep(C.bayZ[0], C.bayZ[1], az) + Math.cos(az / 23) * 1.2 + Math.cos(az / 57 + 1) * 2.0;
}
/* Desert height h at (x, z) with the coast laid over it */
function efcSmCoast(x, z, h) {
  const C = EFC_SM_COAST; if (!C) return h;
  const d = x - efcSmShoreX(z);
  if (d >= C.blend[1]) return h;
  const shore = d >= 0 ? C.y + C.lip + d * C.beach : C.y + C.lip + Math.max(d * C.under, -C.deep);
  if (d <= C.blend[0]) return shore;
  return lerp(shore, Math.max(h, shore), smoothstep(C.blend[0], C.blend[1], d));
}
/* The sea: plane, foam line along the waterline, Aegean colours (Meltem's), sky reflection taken off the beach */
function efcSmSea() {
  const C = EFC_SM_COAST, east = C.x + 3;
  waterSetup({ y: C.y, box: [-2000, C.x - 1, -2000, 2000], open: [-160, -115], east });
  // the land as one obstacle (field covers x -144..-16, z -128..128): its west edge follows the waterline, foam breaks along it
  const poly = [];
  for (let z = -128; z <= 128; z += 4) poly.push([efcSmShoreX(z) - 1, z]);
  poly.push([-16, 128], [-16, -128]);
  waterObstacle(poly, 0.5, [0.78, 0.68, 0.54], 0.8);
}

/* ---------- Mediterranean re-dress (Vincent 16 Dec: "Full Mediterranean re-dress") ----------
   Ported from Meltem's Cycladic kit, already loaded by Simoun (cyfol atlas, drystone): olives for the acacias, maquis (rosemary,
   oleander) in the hollows, agaves and prickly pears by the camps, whitewash on the ruined pisé houses and the insert cover, and past the
   ring olive groves behind dry-stone terrace walls, cypress rows, stone pines on the backshore and small white hamlets on maquis hills.
   Inside the ring only low plants without collision are added and the olives take the acacias' places: the play layout does not move. */
const EFC_SM_WHITE = [[0.96, 0.94, 0.9], [0.93, 0.91, 0.86], [0.98, 0.96, 0.92]]; // limewash over the pisé, a little warm and dusty
// the pisé photo is brown, so the limewash tint goes over 1 to lift it to off-white
SM_MUD.splice(0, SM_MUD.length, [1.42, 1.38, 1.3], [1.36, 1.33, 1.26], [1.46, 1.42, 1.34]); // read when the ruins and the raid cover are built (map build, after script load)
PF.smAcacia = (h = 4.6, seed = 1) => PF.cyOlive(Math.round(h * 5) / 5, (seed % 6) + 1); // same height and spot, an olive instead
/* Is (x, z) clear for low plants inside the ring: off the pads, the oasis water, the salt flat and the inserts */
function efcSmPlantOk(x, z) {
  if (smPondQ(x, z) < 1.2 || hyp((x - SM_PAN[0]) / SM_PAN[1], z / SM_PAN[2]) < 1.05) return false;
  const az = Math.abs(z);
  if (SM_PADS.some((p) => hyp((x - p[0]) / (p[2] + 1.5), (az - p[1]) / (p[3] + 1.5)) < 1)) return false;
  return !EFC_SM_INSERTS.some((s) => hyp(x - s[0], z - s[1]) < 5) && !EFC_SM_COVER.some((c) => hyp(x - c[0] - c[2] / 2, az - c[1] - c[3] / 2) < 3);
}
/* Land past the ring, at least m metres inland from the waterline, and outside the map's square bounds (the S47 gunship wreck searches
   that square, corners past the ring included: the scenery stays clear of it) */
const efcSmInland = (x, z, m) => x - efcSmShoreX(z) > m && (Math.abs(x) > 86 || Math.abs(z) > 86);
function efcSmDress() {
  const M = DECOR, R = rngOf(6160), Y = (x, z) => (hyp(x, z) < 86 ? smY(x, z) : smH(x, z));
  const bush = (x, z, s, R) => M.place(PF.cyBush(Math.round(s * 20) / 20, R() < 0.6 ? 1 : 2), x, Y(x, z) - 0.04, z, R() * TAU, { cls: 2, nocol: true, tint: R.pick([[0.86, 0.94, 0.7], [0.78, 0.88, 0.62], [0.92, 0.96, 0.74]]) });
  // maquis in the ring: rosemary and oleander clumps, under 0.9 m, no collision
  for (let c = 0; c < 110; c++) {
    const a = R() * TAU, r = Math.sqrt(R()) * (SM_R + 8), cx = Math.cos(a) * r, cz = Math.sin(a) * r;
    if (!efcSmPlantOk(cx, cz)) continue;
    for (let k = 0, n = 3 + Math.floor(R() * 5); k < n; k++) {
      const b = R() * TAU, d = Math.sqrt(R()) * 2.8, x = cx + Math.cos(b) * d, z = cz + Math.sin(b) * d;
      if (efcSmPlantOk(x, z)) bush(x, z, R.range(0.6, 1.0), R);
    }
  }
  // agaves and prickly pears by the camps and the lookouts, no collision
  for (let i = 0; i < 40; i++) {
    const p = R.pick(SM_PADS), sz = R() < 0.5 ? 1 : -1, a = R() * TAU, q = R.range(1.15, 1.6), x = p[0] + Math.cos(a) * p[2] * q, z = sz * (p[1] + Math.sin(a) * p[3] * q);
    if (!efcSmPlantOk(x, z)) continue;
    M.place(R() < 0.55 ? PF.cyAgave(R() < 0.5 ? 0.8 : 1) : PF.cyOpuntia(R() < 0.5 ? 0.8 : 1), x, Y(x, z) - 0.05, z, R() * TAU, { cls: 1, nocol: true });
  }
  // past the ring: tamarisks on the backshore
  for (let i = 0; i < 26; i++) {
    const z = R.range(-200, 200), x = efcSmShoreX(z) + R.range(9, 22);
    if (!efcSmInland(x, z, 8)) continue;
    M.place(PF.efcMedTree('pine', R() < 0.5 ? 7 : 9, 1 + (i % 4)), x, Y(x, z) - 0.2, z, R() * TAU, { nocol: true }); // stone pines on the backshore
  }
  // olive groves on terraces: rows of olives, a dry-stone wall along the downhill edge
  const groves = [];
  for (let i = 0; i < 200 && groves.length < 16; i++) {
    const a = R() * TAU, r = R.range(92, 210), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!efcSmInland(x, z, 30) || groves.some((g) => hyp(g[0] - x, g[1] - z) < 34)) continue;
    groves.push([x, z]);
  }
  for (const [gx, gz] of groves) {
    const ry = R.range(-0.4, 0.4), c = Math.cos(ry), s = Math.sin(ry), nx = 3 + Math.floor(R() * 3), nz = 2 + Math.floor(R() * 3), sp = 6.5;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const u = (i - (nx - 1) / 2) * sp + R.range(-0.8, 0.8), v = (j - (nz - 1) / 2) * sp + R.range(-0.8, 0.8), x = gx + u * c + v * s, z = gz - u * s + v * c;
      if (!efcSmInland(x, z, 20)) continue;
      M.place(PF.efcMedTree('olive', R.pick([3.6, 4.2, 4.8]), 1 + Math.floor(R() * 6)), x, Y(x, z) - 0.15, z, R() * TAU, { nocol: true });
    }
    const half = (nx * sp) / 2, v = -((nz * sp) / 2);
    for (let u = -half; u < half; u += 2.2) if (efcSmInland(gx + (u + 1.1) * c + v * s, gz - (u + 1.1) * s + v * c, 12)) efcSmWall(gx + (u + 1.1) * c + v * s, gz - (u + 1.1) * s + v * c, ry, 2.3, R);
  }
  // cypress rows and white hamlets on the hills
  const hamlets = [];
  for (let i = 0; i < 200 && hamlets.length < 5; i++) {
    const a = R() * TAU, r = R.range(110, 240), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!efcSmInland(x, z, 35) || hamlets.some((g) => hyp(g[0] - x, g[1] - z) < 70) || groves.some((g) => hyp(g[0] - x, g[1] - z) < 22)) continue;
    hamlets.push([x, z]);
  }
  hamlets.forEach(([hx, hz], k) => {
    for (let i = 0, n = 2 + Math.floor(R() * 3); i < n; i++) {
      const a = R() * TAU, d = i ? R.range(8, 15) : 0;
      const x = hx + Math.cos(a) * d, z = hz + Math.sin(a) * d;
      if (efcSmInland(x, z, 25)) efcSmHouse(x, z, Math.round(R() * 4) * Math.PI / 2, R, k === 0 && i === 0);
    }
    const a = R() * TAU, ca = Math.cos(a), sa = Math.sin(a);
    for (let j = 0; j < 5; j++) { const x = hx + ca * (16 + j * 3.2), z = hz + sa * (16 + j * 3.2); if (efcSmInland(x, z, 10)) M.place(PF.efcMedTree('cypress', R.pick([7, 8.5, 10]), 1 + (j % 4)), x, Y(x, z) - 0.2, z, 0, { nocol: true }); }
  });
  // maquis over the near hills past the ring
  for (let c = 0; c < 320; c++) {
    const a = R() * TAU, r = R.range(80, 190), cx = Math.cos(a) * r, cz = Math.sin(a) * r;
    if (!efcSmInland(cx, cz, 12)) continue;
    for (let k = 0, n = 2 + Math.floor(R() * 4); k < n; k++) { const b = R() * TAU, d = R() * 3, x = cx + Math.cos(b) * d, z = cz + Math.sin(b) * d; if (efcSmInland(x, z, 10)) bush(x, z, R.range(1.0, 1.7), R); }
  }
}
/* Stone pine (Pinus pinea) for the oasis palms: a tall trunk, bare to two thirds, a slight lean, and a flat umbrella crown of card foliage
   (Meltem's atlas, cyfol, like the olives). The trunk keeps a palm's cover: collision boxes up its lower half, thickness from the palm's
   g (the same for both trees of a mirrored pair). */
PF.efcStonePine = (h = 9, g = 1, seed = 1) => prefab(`efcStonePine${h}_${g}_${seed}`, (M) => {
  const R = rngOf(seed * 29 + 7), a = R() * TAU, lean = R.range(0.2, 0.7), lx = Math.cos(a) * lean, lz = Math.sin(a) * lean, top = h * 0.78, path = [];
  for (let k = 0; k <= 8; k++) { const t = k / 8; path.push([lx * t * t + Math.sin(t * 5 + seed) * 0.06, t * top, lz * t * t + Math.cos(t * 4 + seed) * 0.06]); }
  M.color([0.46, 0.36, 0.3]).local(1); M.aoFn = (x, y) => lerp(0.7, 1, smoothstep(0, 1.5, y));
  M.sweep('wood', circleShape(1, 7), path, { scale: (t) => lerp(0.24, 0.12, t) * g, uAround: 0.6 });
  // three or four boughs fan out under the crown
  const n = 3 + (seed % 2), tips = [];
  for (let i = 0; i < n; i++) {
    const b = (i / n) * TAU + R() * 0.7, reach = h * R.range(0.2, 0.28), P2 = [];
    for (let k = 0; k <= 4; k++) { const t = k / 4; P2.push([lx + Math.cos(b) * reach * t, top - h * 0.1 + t * h * 0.2, lz + Math.sin(b) * reach * t]); }
    M.sweep('wood', circleShape(1, 6), P2, { scale: (t) => lerp(0.11, 0.05, t) * g, uAround: 0.6 });
    tips.push(P2[4]);
  }
  M.aoFn = null; M.swFn = swCrown(lx, lz, top - 0.5, h + 0.6, h * 0.5, 0.6);
  const greens = [[0.8, 0.92, 0.7], [0.74, 0.88, 0.66], [0.86, 0.96, 0.74]], r = h * 0.4;
  for (const t of tips) cyCanopy(M, t[0], t[1] + 0.15, t[2], r * 0.55, h * 0.07, r * 0.55, 20, 1.3, CYF.cypress, R, greens, { tilt: 0.25 });
  cyCanopy(M, lx, top + h * 0.1, lz, r, h * 0.08, r, Math.round(h * 6), 1.4, CYF.cypress, R, greens, { tilt: 0.2 });
  for (let k = 0; k < 4; k++) { const y0 = k * top / 4, y1 = (k + 1) * top / 4 * 0.98, t = (k + 0.5) / 8, cx = lx * t * t, cz = lz * t * t, w = 0.22 * g; if (y0 < h * 0.5) M.col(cx - w, cx + w, y0, y1, cz - w, cz + w, 'wood'); }
  M.occ(lx - r, lx + r, top - 0.3, h + 0.5, lz - r, lz + r, 0.45);
});
/* Palm swap while Simoun builds (Vincent 16 Dec, coast follow-up): the oasis palms become stone pines, the young ones (under 6 m) olives.
   Same spot, same random draws (smPalmV still runs), so nothing else on the map moves; the far palms east of the axis become low-poly pines */
function efcSmPalm(h, seed, o) {
  const g = (o && o.v && o.v.g) || 1;
  if (h < 6) return PF.cyOlive(Math.round(h * 0.9 * 5) / 5, (seed % 6) + 1);
  return PF.efcStonePine(Math.round(h * 10) / 10, Math.round(g * 20) / 20, (seed % 4) + 1);
}
const efcSmPalmFar = (h, seed) => PF.efcMedTree(h < 7 ? 'olive' : 'pine', h < 7 ? 4.2 : Math.round(h * 0.9), seed % 4 + 1);
/* Low-poly trees for the hills past the ring (the card-foliage olives thin out to bare sticks at that range): a faceted trunk and
   faceted crowns in plain vertex colour, material efcLeaf. kind: 'olive' (two or three grey-green lumps), 'pine' (stone pine: tall bare
   trunk, flat umbrella crown), 'cypress' (dark spindle) */
PF.efcMedTree = (kind, h = 5, seed = 1) => prefab(`efcMedTree_${kind}_${h}_${seed}`, (M) => {
  const R = rngOf(seed * 37 + 11), lump = (x, y, z, r, ry, c) => {
    M.save().move(x, y, z).color(c);
    M.lathe('efcLeaf', [[0, -0.55 * ry], [r * 0.85, -0.3 * ry], [r, 0.15 * ry], [r * 0.6, 0.7 * ry], [0, 0.85 * ry]], 6, { sharp: 0.2 });
    M.restore();
  };
  M.color([0.36, 0.3, 0.24]).local(1);
  if (kind === 'cypress') {
    M.cyl('efcLeaf', 0.14, 0.8, 5, { r1: 0.1 });
    M.save().move(0, 0.5, 0).color([0.16, 0.25, 0.14]);
    M.lathe('efcLeaf', [[0, 0], [0.6, 0.6], [0.75, h * 0.3], [0.5, h * 0.65], [0.12, h * 0.95], [0, h]], 6, { sharp: 0.3 });
    M.restore();
  } else if (kind === 'pine') {
    M.cyl('efcLeaf', 0.22, h * 0.78, 5, { r1: 0.14 });
    const r = h * 0.45;
    M.save().move(R.range(-0.2, 0.2), h * 0.72, R.range(-0.2, 0.2)).color([0.22, 0.32, 0.17]);
    M.lathe('efcLeaf', [[0, 0], [r * 0.9, 0.25], [r, 0.7], [r * 0.6, 1.25], [0, 1.4]], 7, { sharp: 0.2 });
    M.restore();
  } else {
    M.cyl('efcLeaf', 0.22, h * 0.4, 5, { r1: 0.15 });
    const n = 2 + (seed % 2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + R() * 0.8, d = R.range(0.5, 0.9);
      lump(Math.cos(a) * d, h * R.range(0.62, 0.72), Math.sin(a) * d, h * R.range(0.26, 0.32), h * 0.36, R.pick([[0.46, 0.5, 0.36], [0.42, 0.47, 0.34], [0.5, 0.53, 0.4]]));
    }
  }
});
/* Ground tint (linear, per vertex of the sand mesh): the sand a little paler and cooler than the desert's; inland past the ring the dunes
   turn to maquis hills, grey-green patches thickening with distance (efcSmTint is called by smH's sand mesh in 02yl-simoun.js) */
function efcSmTint(x, z, h, c) {
  const C = EFC_SM_COAST; if (!C) return c;
  const r = hyp(x, z), d = x - efcSmShoreX(z), n = smNz(x + 300, z, 9, 3);
  const hill = smoothstep(90, 170, r) * smoothstep(14, 40, d) * 0.35; // the far hills lose the dune red: dry earth and grass
  // coastal sand: paler and cooler than the erg's orange (Vincent 16 Dec: "paler, more Mediterranean"), a pale cream in the ring and on the beach
  const pale = [c[0] * (0.9 - hill * 0.26), c[1] * (1.2 - hill * 0.2), c[2] * (1.75 - hill * 0.45)];
  const scrub = smoothstep(82, 115, r) * smoothstep(14, 40, d) * smoothstep(0.4, 0.6, n + smoothstep(95, 260, r) * 0.4);
  const g = [0.13, 0.36, 0.24]; // times the orange sand texture (the red channel has to drop hard): maquis grey-green
  return [lerp(pale[0], g[0], scrub), lerp(pale[1], g[1], scrub), lerp(pale[2], g[2], scrub)];
}
/* Light: the same low western sun, with a cleaner sea haze (less orange) and a bluer sky light */
if (typeof ATMO_SIMOUN !== 'undefined') Object.assign(ATMO_SIMOUN, {
  fog: [0.8, 0.77, 0.74], hemi: [0xc2d2e8, 0x8a6a4c, 0.48], vmHemi: [0xbccfe8, 0x7a5a40],
  grade: Object.assign({}, ATMO_SIMOUN.grade, { lo: [0.94, 0.99, 1.07], hi: [1.03, 1.0, 0.95], sat: 0.84 }),
});
/* A dry-stone wall stretch (0.8 m, no collision: past the ring), centred at (x, z), turned ry, len long */
function efcSmWall(x, z, ry, len, R) {
  const y = smH(x, z);
  boxC('drystone', x, y - 0.4, z, len, 1.2 + R.range(-0.1, 0.1), 0.55, { rot: ry, collide: false, tint: R.pick([[0.86, 0.82, 0.74], [0.8, 0.77, 0.7]]) });
}
/* A small whitewashed house: flat roof with a parapet, blue door and shutters; chapel: a bell gable on top */
function efcSmHouse(x, z, ry, R, chapel) {
  const w = R.range(5, 7.5), d = R.range(4.5, 6.5), h = R.range(3.0, 3.6), y = smH(x, z) - 0.5, W = R.pick(EFC_SM_WHITE), B = [0.08, 0.3, 0.64];
  boxC('cabin', x, y, z, w, h + 0.5, d, { rot: ry, collide: false, tint: W }); // plain white, the colour from the vertices (low-poly, no texture)
  boxC('cabin', x, y + h + 0.5, z, w + 0.1, 0.3, d + 0.1, { rot: ry, collide: false, tint: W });
  const c = Math.cos(ry), s = Math.sin(ry), fx = x + s * (d / 2 + 0.02), fz = z + c * (d / 2 + 0.02);
  boxC('wood', fx, y + 0.5, fz, 1.1, 2.1, 0.06, { rot: ry, collide: false, tint: B });
  for (const u of [-w / 3, w / 3]) boxC('wood', fx + c * u, y + 1.9, fz - s * u, 0.9, 1.0, 0.06, { rot: ry, collide: false, tint: B });
  if (chapel) {
    boxC('cabin', x, y + h + 0.8, z, 1.6, 2.0, 0.5, { rot: ry, collide: false, tint: W });
    boxC('cabin', x, y + h + 2.8, z, 0.3, 0.6, 0.3, { rot: ry, collide: false, tint: B });
  }
}
if (typeof MAP_DEFS !== 'undefined' && MAP_DEFS.simoun) {
  const D = MAP_DEFS.simoun, build = D.build, after = D.after, ready = D.ready, mats = D.materials;
  D.materials = (M) => { mats(M); M('efcLeaf', { color: [1, 1, 1], rough: 0.92, env: 0.12, macro: 0.05 }); }; // plain, matte: the colour is in the vertices
  D.build = function () {
    const palm = PF.palm, far = PF.smPalmFar;
    PF.palm = efcSmPalm; PF.smPalmFar = efcSmPalmFar;
    try { build.call(this); } finally { PF.palm = palm; PF.smPalmFar = far; }
    efcSmSea(); efcSmDress();
  };
  D.after = function () {
    if (after) after.call(this);
    waterBuild({ deep: [0.0, 0.035, 0.12], shallow: [0.0, 0.12, 0.17], scatter: [0.01, 0.08, 0.13], foam: [0.86, 0.86, 0.82], refl: 1.0, floor: [0.4, 9, 40], abs: [0.45, 0.12, 0.04], sand: [0.62, 0.55, 0.42], caus: 1, foamK: 0.6 });
  };
  /* The sea heard (map ambience hook, 05c-ambiance.js): pack amb_simoun = Simoun's amb_sable (desert wind bed, gusts, doves, cloth) plus
     Meltem's surf, gulls and cicadas (same CC0 takes, copied: two ambience packs would share bank ids such as a_bed). Surf loops sit on the
     waterline every 40 m; past the ring's west edge (x -80) the surf is 15 m off and clear, from the oasis a far wash. Gulls wheel over the
     sea, cicadas sing in the olive groves inland. */
  D.sound = Object.assign({}, D.sound, {
    pack: 'amb_simoun',
    loops: () => [-100, -60, -20, 20, 60, 100].map((z) => ({ id: 'a_waves', p: [efcSmShoreX(z) - 1.5, EFC_SM_COAST.y - 0.3, z], gain: 0.5, ref: 7, roll: 1.1, max: 140 }))
      .concat([[150, 120], [150, -120], [-20, 160], [-20, -160]].map(([x, z]) => ({ id: 'a_cicadas', p: [x, 4, z], gain: 0.22, ref: 10, roll: 1.2, max: 150 }))),
    spots: D.sound.spots.concat([
      { id: 'a_gull', every: [9, 22], gain: 0.35, at: () => new V3(rand(-150, -100), rand(10, 24), clamp(camera.position.z + rand(-30, 30), -120, 120)), ref: 10 },
    ]),
  });
  D.ready = function () { if (ready) ready.call(this); waterReady({ from: [EFC_SM_COAST.x - 8, EFC_SM_COAST.y + 2.5, 0] }); };
}
