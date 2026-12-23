/* Raids at dawn, at dusk and at night. The night first (roadmap section 4, deferred item 1; Vincent said yes on 21 Dec 2026). A port, nothing invented:
   - the look is the engine's own moonlit night (ATMO_GIVRE, 02t-givre.js: high moon, street lamps on, seven windows in ten lit), laid over
     any raid map's day while that map is loaded, with the night sky photo that map used. The moon stands on the side the map's own sun
     does, so one city keeps one moon. The day comes back when the map is unloaded: no map file knows about the night;
   - the rule is Partisan's (island/convoy/levels/variants.js, SIGHT.night = 0.6): eyes are 0.6 as good at night. The Marksman wears night
     vision (82c), so he sees as he does by day, as Partisan's 'Night eyes' do;
   - when: the island sends op.time ('dawn' | 'day' | 'dusk' | 'night') from its own clock (island/loya/bridge.js; an operation with only
     op.night is one or the other); a Quick raid reads Settings.efcRaidTime.
   Dusk and dawn (W67, 22 Dec 2026) go the same way, and are ports too: the dusk is the engine's (ATMO_SABLE, 02s-sable.js) with the softer light
   the camp by the fire gave it (98i), the dawn is Stratus's (ATMO_STRATUS, 02yj-stratus.js), each with its own sky photo. The sun is low: at
   dawn on the side of the map's own sun (the city's is a morning one), at dusk across the north and south line from it. Eyes are 0.8 as good
   (Partisan's SIGHT.dusk; he counts the dawn with it). */
Settings.efcRaidTime ??= Settings.efcRaidNight ? 'night' : 'day';
const EFC_NIGHT = {
  times: [['dawn', 'Dawn'], ['day', 'Day'], ['dusk', 'Dusk'], ['night', 'Night']],
  sight: { dawn: 0.8, day: 1, dusk: 0.8, night: 0.6 }, // Partisan's SIGHT
  lowY: { dawn: 0.26, dusk: 0.24 }, // height of the low sun (sine, before normalising)
  moonY: 0.62, // lowest moon (sine of its height, before normalising): the streets of a city get some of it
  lit: { dawn: 0.1, dusk: 0.22, night: 0.34 }, // share of the far skyline's windows with a light on
  sky: { dawn: { key: 'qwantani_dawn', gain: 0.62 }, dusk: { key: 'qwantani_dusk_2', gain: 0.7 }, night: { key: 'kloppenheim_02', gain: 0.14 } },
  win: [1.2, 0.74, 0.33], // their colour
  // what the night takes from the engine's snow night; the rest (dust, fog height, snow, ridges) stays the map's own
  take: ['sunColor', 'sunI', 'vmSun', 'fog', 'hemi', 'vmHemi', 'envGround', 'hdri', 'lit', 'lamps', 'winLit', 'bounce', 'motes', 'grade', 'rays', 'bloom', 'aoFloor', 'raysThr', 'raysCap', 'satExp'],
  light: { sunI: 0.95, hemi: 1.0, sat: 0.82, aoFloor: 0.62, interior: [1.3, 0.9, 0.9], lift: 0.1 }, // stronger than on the snow it was made for: dark paving gives little of it back, and a corner must stay readable; colours fade
  water: { dawn: 0.75, dusk: 0.55, night: 0.3 }, // the day's water body colours are drawn for a high sun
  dayLife: /^a_(bird|dove|gull|crow|cicadas|rooster|goats|donkey)$/, // asleep
  shade: { forest: 1.6, floreal: 1.2 }, // maps that stand under trees: their share more light from the sky at any time but the day (W77)
  map: null, time: 'day', // the raid asked for
  worn: null, // { D, time, atmo, skyPhoto, sound }: the loaded map's day, put back on unload
};
/* The night of a map whose day is A */
function efcNightAtmo(A) {
  const N = ATMO_GIVRE, o = Object.assign({}, A), [x, y, z] = A.sun, h = Math.hypot(x, z) || 1;
  for (const k of EFC_NIGHT.take) o[k] = N[k];
  o.sunI = EFC_NIGHT.light.sunI; o.hemi = [N.hemi[0], N.hemi[1], EFC_NIGHT.light.hemi];
  o.aoFloor = EFC_NIGHT.light.aoFloor; o.interior = EFC_NIGHT.light.interior;
  o.sun = [x / h, Math.max(y / h, EFC_NIGHT.moonY), z / h];
  o.sky = Object.assign({}, A.sky, N.sky, { ridge: A.sky.ridge, volc: A.sky.volc, sea: A.sky.sea });
  o.grade = Object.assign({}, N.grade, { sat: EFC_NIGHT.light.sat, lift: EFC_NIGHT.light.lift });
  o.fogSun = 0.3;
  o.impact = A.impact.map((v) => v * 0.45); // unlit dust puffs
  return o;
}
/* Its dawn or its dusk */
function efcNightLowAtmo(A, time) {
  const dusk = time === 'dusk', P = dusk ? ATMO_SABLE : ATMO_STRATUS, [x, , z] = A.sun, h = Math.hypot(x, z) || 1;
  return Object.assign({}, A, {
    sun: [(dusk ? -x : x) / h, EFC_NIGHT.lowY[time], z / h], fogD: Math.max(A.fogD, 0.0055), hdri: null, motes: null, lit: true,
    sky: Object.assign({}, A.sky, P.sky, { ridge: A.sky.ridge, volc: A.sky.volc, sea: A.sky.sea }), rays: P.rays, raysThr: P.raysThr, raysCap: 6,
    aoFloor: Math.max(A.aoFloor, 0.52), interior: [1.5, 0.85, 0.8], impact: A.impact.map((v) => v * 0.7),
  }, dusk ? {
    sunColor: 0xff9a54, sunI: 1.35, vmSun: 0xff9a54, fog: [0.3, 0.27, 0.37], fogSun: 0.7, hemi: [0x7888b8, 0x4a3c34, 0.74], vmHemi: [0x7888b8, 0x4a3c34],
    lamps: 1.2, winLit: 0.55, bounce: [0.4, 0.28, 0.2], envGround: 0x4a4048, grade: { lo: [0.94, 0.97, 1.1], hi: [1.1, 0.99, 0.88], exp: 1.05, sat: 0.95, con: 1.0, lift: 0.1 }, bloom: P.bloom,
  } : {
    sunColor: P.sunColor, sunI: 1.55, vmSun: P.vmSun, fog: [0.42, 0.37, 0.45], fogSun: 0.5, hemi: [P.hemi[0], P.hemi[1], 0.74], vmHemi: P.vmHemi,
    lamps: 0.6, winLit: 0.25, bounce: [0.6, 0.44, 0.42], envGround: 0x6a6066, grade: { lo: [0.94, 0.96, 1.08], hi: [1.07, 0.99, 0.93], exp: 0.97, sat: 0.95, con: 1.0, lift: 0.1 }, bloom: [0.35, 0.55, 0.95],
  });
}
/* Where the sun or moon stands in each sky photo, in turns from its left edge (measured on assets/sky; W77). Every map's photo is turned so
   that it stands over the map's light, by day too: a map names its photo and no turn. The shader reads the photo at azimuth + 0.5 + rot. */
const EFC_SKY_SUN = { kloofendal_48d: 0.5998, kloofendal_misty_morning: 0.5978, kloppenheim_02: 0.5996, quarry_01: 0.6017, qwantani_dawn: 0.6014, qwantani_dusk_2: 0.602, sunflowers: 0.6009, wasteland_feu: 0.6036 };
function efcSkyRot(key, sun) { return EFC_SKY_SUN[key] - 0.5 - Math.atan2(sun[2], sun[0]) / (Math.PI * 2); }
function efcSkyTurn(D) { const P = D && D.skyPhoto; if (P && P.key in EFC_SKY_SUN) P.rot = efcSkyRot(P.key, D.atmo.sun); }
for (const id in MAP_DEFS) efcSkyTurn(MAP_DEFS[id]); // (and again when a map is built: a file after this one may change its sun)
function efcNightSky(A, time) { const S = EFC_NIGHT.sky[time]; return { key: S.key, rot: efcSkyRot(S.key, A.sun), gain: S.gain }; }
/* The time of day of an operation, and the one this map is wanted at: only the raid's own map, and only solo (a lobby has no such choice) */
function efcNightTime(t) { return EFC_NIGHT.times.some((q) => q[0] === t) ? t : 'day'; }
function efcNightTimeOf(op) { return !op ? 'day' : op.time ? efcNightTime(op.time) : op.night ? 'night' : 'day'; }
function efcNightWant(id) { return !MATCH.online && EFC_NIGHT.map === mapById(id).id ? EFC_NIGHT.time : 'day'; }
function efcNightNow() { return EFC_NIGHT.worn ? EFC_NIGHT.worn.time : 'day'; }
function efcNightOn() { return efcNightNow() === 'night'; }
/* More light from the sky on a map under trees */
function efcNightShade(D, A) { const k = EFC_NIGHT.shade[Object.keys(EFC_NIGHT.shade).find((id) => MAP_DEFS[id] === D)] || 1; return k === 1 ? A : Object.assign({}, A, { hemi: [A.hemi[0], A.hemi[1], A.hemi[2] * k] }); }
function efcNightDress(D, time) {
  EFC_NIGHT.worn = { D, time, atmo: D.atmo, skyPhoto: D.skyPhoto, sound: D.sound };
  D.atmo = efcNightShade(D, time === 'night' ? efcNightAtmo(D.atmo) : efcNightLowAtmo(D.atmo, time)); D.skyPhoto = efcNightSky(D.atmo, time);
  if (time === 'night' && D.sound && D.sound.spots) D.sound = Object.assign({}, D.sound, { spots: D.sound.spots.filter((q) => !EFC_NIGHT.dayLife.test(q.id)) });
}
function efcNightUndress() {
  const w = EFC_NIGHT.worn; if (!w) return;
  EFC_NIGHT.worn = null;
  w.D.atmo = w.atmo; w.D.skyPhoto = w.skyPhoto; w.D.sound = w.sound;
}

/* The engine's map loading (09a-loading.js) keeps one map by its id: the same map at the other time of day is another map */
const efcNightReady0 = mapReady, efcNightEnsure0 = mapEnsure, efcNightBuild0 = mapBuild, efcNightUnload0 = mapUnload;
mapReady = function (id) { return efcNightReady0(id) && efcNightNow() === efcNightWant(id); };
mapEnsure = function (id) {
  const m = mapById(id).id, want = efcNightWant(m);
  if (MAPL.jobId === m && EFC_NIGHT.jobTime !== want) MAPL.jobId = null; // a new job, after the running one
  EFC_NIGHT.jobTime = want;
  return efcNightEnsure0(id);
};
mapBuild = function (id) {
  const time = efcNightWant(id), D = MAP_DEFS[id];
  efcSkyTurn(D);
  if (time !== 'day' && D) efcNightDress(D, time);
  return efcNightBuild0(id);
};
mapUnload = function () { efcNightUnload0(); efcNightUndress(); };

/* The same sea with its body colours put down, and no sunlight on the bottom */
const efcNightWater0 = waterBuild;
waterBuild = function (o) {
  if (!EFC_NIGHT.worn) return efcNightWater0(o);
  const k = EFC_NIGHT.water[efcNightNow()], dim = (c) => c.map((v) => v * k);
  return efcNightWater0(Object.assign({}, o, { deep: dim(o.deep), shallow: dim(o.shallow), scatter: dim(o.scatter), sand: o.sand ? dim(o.sand) : undefined, caus: 0 }));
};

/* Lights in the far city: some of the skyline's dark windows (84-efc-yantov.js) glow, with no draw from its random numbers, so every house
   stands where it does by day. The glass towers have no windows by day: at night they get the lit ones only. */
const efcNightMats0 = makeMaterials;
makeMaterials = function () {
  const r = efcNightMats0();
  if (EFC_NIGHT.worn) {
    MAT.efcNightWin = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...EFC_NIGHT.win), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); // over the glass, which has its own offset
    MAT.efcNightWin.userData.noShadow = true;
  }
  return r;
};
const efcNightWindows0 = efcYvWindows, efcNightTower0 = efcYvTower;
function efcNightWindows(M, a, litOnly) {
  const quad = M.quad, own = Object.prototype.hasOwnProperty.call(M, 'quad');
  M.quad = function (mat, ...q) {
    const s = Math.sin((EFC_NIGHT.n = (EFC_NIGHT.n || 0) + 1) * 12.9898) * 43758.5453, lit = mat === 'dark' && s - Math.floor(s) < EFC_NIGHT.lit[efcNightNow()];
    return lit || !litOnly ? quad.call(this, lit ? 'efcNightWin' : mat, ...q) : undefined;
  };
  try { return efcNightWindows0(M, ...a); } finally { if (own) M.quad = quad; else delete M.quad; }
}
efcYvWindows = function (M, ...a) { return EFC_NIGHT.worn ? efcNightWindows(M, a) : efcNightWindows0(M, ...a); };
efcYvTower = function (M, R, w, d, h, mast) {
  efcNightTower0(M, R, w, d, h, mast);
  if (EFC_NIGHT.worn) efcNightWindows(M, [w + 0.12, d + 0.12, 8.6, h, 3.6, 2.6, 0.5], true); // just outside the floor bands
};

/* Partisan's rule: the attention gauge of every hostile without night vision fills at 0.6 of its pace, at 0.8 at dusk and dawn */
const efcNightSee0 = efcAiSee;
efcAiSee = function (b, e) { return efcNightSee0(b, e) * (b.efcMarksman ? 1 : EFC_NIGHT.sight[efcNightNow()]); };

/* When: the operation says so; a Quick raid takes the player's choice */
efcOn('loya:raidStart', (e) => { EFC_NIGHT.time = efcNightTimeOf(e && e.op); EFC_NIGHT.map = e && e.map ? mapById(e.map).id : null; });
const efcNightQuick0 = efcLoyaQuickOp;
efcLoyaQuickOp = function (mapId, opt) {
  const time = opt && opt.free ? efcNightTime(Settings.efcRaidTime) : 'day';
  return Object.assign(efcNightQuick0(mapId, opt), { time, night: time === 'night' });
};
efcProvide('raid:night', efcNightOn); efcProvide('raid:time', efcNightNow);
const efcNightRaidPage0 = EFC_RAID_PAGES.raid;
EFC_RAID_PAGES.raid = () => {
  const P = efcNightRaidPage0(), i = P.rows.findIndex((r) => r.key === 'map');
  P.rows.splice(i + 1, 0, { k: 'seg', key: 'time', label: 'Time', items: EFC_NIGHT.times,
    get: () => efcNightTime(Settings.efcRaidTime), set: (v) => { Settings.efcRaidTime = efcNightTime(v); saveSettings(); } });
  return P;
};
