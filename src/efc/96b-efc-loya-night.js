/* Night raids (roadmap section 4, deferred item 1; Vincent said yes on 21 Dec 2026). A port, nothing invented:
   - the look is the engine's own moonlit night (ATMO_GIVRE, 02t-givre.js: high moon, street lamps on, seven windows in ten lit), laid over
     any raid map's day while that map is loaded, with the night sky photo that map used. The moon stands on the side the map's own sun
     does, so one city keeps one moon. The day comes back when the map is unloaded: no map file knows about the night;
   - the rule is Partisan's (island/convoy/levels/variants.js, SIGHT.night = 0.6): eyes are 0.6 as good at night. The Marksman wears night
     vision (82c), so he sees as he does by day, as Partisan's 'Night eyes' do;
   - when: the island already sends op.night from its own clock (island/loya/bridge.js); a Quick raid reads Settings.efcRaidNight. */
Settings.efcRaidNight ??= false;
const EFC_NIGHT = {
  sight: 0.6, // Partisan's SIGHT.night
  moonY: 0.62, // lowest moon (sine of its height, before normalising): the streets of a city get some of it
  lit: 0.34, // share of the far skyline's windows with a light on
  sky: { key: 'kloppenheim_02', turn: 0.4448, gain: 0.14 }, // turn: brings the photo's moon onto azimuth 0
  win: [1.2, 0.74, 0.33], // their colour
  // what the night takes from the engine's snow night; the rest (dust, fog height, snow, ridges) stays the map's own
  take: ['sunColor', 'sunI', 'vmSun', 'fog', 'hemi', 'vmHemi', 'envGround', 'hdri', 'lit', 'lamps', 'winLit', 'bounce', 'motes', 'grade', 'rays', 'bloom', 'aoFloor', 'raysThr', 'raysCap', 'satExp'],
  light: { sunI: 0.95, hemi: 1.0, sat: 0.82, aoFloor: 0.62, interior: [1.3, 0.9, 0.9], lift: 0.1 }, // stronger than on the snow it was made for: dark paving gives little of it back, and a corner must stay readable; colours fade
  water: { k: 0.3, caus: 0 }, // the day's water body colours are drawn for a high sun
  dayLife: /^a_(bird|dove|gull|crow|cicadas|rooster|goats|donkey)$/, // asleep
  map: null, on: false, // the raid asked for
  worn: null, // { D, atmo, skyPhoto, sound }: the loaded night map's day, put back on unload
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
function efcNightSky(A) {
  const S = EFC_NIGHT.sky;
  return { key: S.key, rot: Math.atan2(A.sun[2], A.sun[0]) / (Math.PI * 2) + S.turn, gain: S.gain };
}
/* Is this map wanted at night? Only the raid's own map, and only solo (a lobby has no such choice) */
function efcNightWant(id) { return EFC_NIGHT.on && !MATCH.online && EFC_NIGHT.map === mapById(id).id; }
function efcNightOn() { return !!EFC_NIGHT.worn; }
function efcNightDress(D) {
  EFC_NIGHT.worn = { D, atmo: D.atmo, skyPhoto: D.skyPhoto, sound: D.sound };
  D.skyPhoto = efcNightSky(D.atmo); D.atmo = efcNightAtmo(D.atmo);
  if (D.sound && D.sound.spots) D.sound = Object.assign({}, D.sound, { spots: D.sound.spots.filter((q) => !EFC_NIGHT.dayLife.test(q.id)) });
}
function efcNightUndress() {
  const w = EFC_NIGHT.worn; if (!w) return;
  EFC_NIGHT.worn = null;
  w.D.atmo = w.atmo; w.D.skyPhoto = w.skyPhoto; w.D.sound = w.sound;
}

/* The engine's map loading (09a-loading.js) keeps one map by its id: the same map at the other time of day is another map */
const efcNightReady0 = mapReady, efcNightEnsure0 = mapEnsure, efcNightBuild0 = mapBuild, efcNightUnload0 = mapUnload;
mapReady = function (id) { return efcNightReady0(id) && efcNightOn() === efcNightWant(id); };
mapEnsure = function (id) {
  const m = mapById(id).id, want = efcNightWant(m);
  if (MAPL.jobId === m && EFC_NIGHT.jobNight !== want) MAPL.jobId = null; // a new job, after the running one
  EFC_NIGHT.jobNight = want;
  return efcNightEnsure0(id);
};
mapBuild = function (id) {
  if (efcNightWant(id) && MAP_DEFS[id]) efcNightDress(MAP_DEFS[id]);
  return efcNightBuild0(id);
};
mapUnload = function () { efcNightUnload0(); efcNightUndress(); };

/* Night water: the same sea with its body colours and caustics put down */
const efcNightWater0 = waterBuild;
waterBuild = function (o) {
  if (!efcNightOn()) return efcNightWater0(o);
  const W = EFC_NIGHT.water, dim = (c) => c.map((v) => v * W.k);
  return efcNightWater0(Object.assign({}, o, { deep: dim(o.deep), shallow: dim(o.shallow), scatter: dim(o.scatter), sand: o.sand ? dim(o.sand) : undefined, caus: W.caus }));
};

/* Lights in the far city: some of the skyline's dark windows (84-efc-yantov.js) glow, with no draw from its random numbers, so every house
   stands where it does by day. The glass towers have no windows by day: at night they get the lit ones only. */
const efcNightMats0 = makeMaterials;
makeMaterials = function () {
  const r = efcNightMats0();
  if (efcNightOn()) {
    MAT.efcNightWin = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...EFC_NIGHT.win), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); // over the glass, which has its own offset
    MAT.efcNightWin.userData.noShadow = true;
  }
  return r;
};
const efcNightWindows0 = efcYvWindows, efcNightTower0 = efcYvTower;
function efcNightWindows(M, a, litOnly) {
  const quad = M.quad, own = Object.prototype.hasOwnProperty.call(M, 'quad');
  M.quad = function (mat, ...q) {
    const s = Math.sin((EFC_NIGHT.n = (EFC_NIGHT.n || 0) + 1) * 12.9898) * 43758.5453, lit = mat === 'dark' && s - Math.floor(s) < EFC_NIGHT.lit;
    return lit || !litOnly ? quad.call(this, lit ? 'efcNightWin' : mat, ...q) : undefined;
  };
  try { return efcNightWindows0(M, ...a); } finally { if (own) M.quad = quad; else delete M.quad; }
}
efcYvWindows = function (M, ...a) { return efcNightOn() ? efcNightWindows(M, a) : efcNightWindows0(M, ...a); };
efcYvTower = function (M, R, w, d, h, mast) {
  efcNightTower0(M, R, w, d, h, mast);
  if (efcNightOn()) efcNightWindows(M, [w + 0.12, d + 0.12, 8.6, h, 3.6, 2.6, 0.5], true); // just outside the floor bands
};

/* Partisan's rule: the attention gauge of every hostile without night vision fills at 0.6 of its pace */
const efcNightSee0 = efcAiSee;
efcAiSee = function (b, e) { return efcNightSee0(b, e) * (efcNightOn() && !b.efcMarksman ? EFC_NIGHT.sight : 1); };

/* When: the operation says so; a Quick raid takes the player's choice */
efcOn('loya:raidStart', (e) => { EFC_NIGHT.on = !!(e && e.op && e.op.night); EFC_NIGHT.map = e && e.map ? mapById(e.map).id : null; });
const efcNightQuick0 = efcLoyaQuickOp;
efcLoyaQuickOp = function (mapId, opt) { return Object.assign(efcNightQuick0(mapId, opt), { night: !!(opt && opt.free && Settings.efcRaidNight) }); };
efcProvide('raid:night', efcNightOn);
const efcNightRaidPage0 = EFC_RAID_PAGES.raid;
EFC_RAID_PAGES.raid = () => {
  const P = efcNightRaidPage0(), i = P.rows.findIndex((r) => r.key === 'map');
  P.rows.splice(i + 1, 0, { k: 'seg', key: 'time', label: 'Time', items: [['day', 'Day'], ['night', 'Night']],
    get: () => (Settings.efcRaidNight ? 'night' : 'day'), set: (v) => { Settings.efcRaidNight = v === 'night'; saveSettings(); } });
  return P;
};
