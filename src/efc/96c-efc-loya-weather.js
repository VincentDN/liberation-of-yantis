/* Fog and rain in raids (roadmap W5, 22 Dec 2026). A port, laid over a raid map while it is loaded, through the seam night raids use (96b):
   - the rule is Partisan's (island/convoy/levels/variants.js, WEATHER_SIGHT): eyes are 0.6 as good in fog, 0.8 in rain, on top of the
     night's 0.6. The engine's own rule that haze hides (botSense) already takes some of that at a distance, so the two never add up: the
     stronger one counts. Past the distance where the player can no longer make out a soldier, nobody else can either (smokeBlocks).
     Night vision does not see through fog: the Marksman gets no exception here;
   - rain hides steps (W34): footsteps carry EFC_WX.hear of the usual way, on top of the quiet phase's EFC.cfg.aiQuietHear (40-efc-wardens.js).
     Not between two people under a roof. Shots carry as far as ever, and so do steps in fog;
   - thunder covers a shot or a run (W68): for EFC_WX.thunder.cover seconds from a clap, shots and steps carry EFC_WX.thunder.drown of their
     way, on top of the rain. Not a gun fired in the same building, and a muzzle flash is seen as well as ever. The clap is the only signal
     (no lightning: the screen never flashes), so it is captioned too;
   - rain leaves beads on the bodycam's glass (W68), drawn by the lens pass (62-efc-lens.js): they gather in the open and dry under a roof,
     never in the middle of the picture; still with reduced motion;
   - the look: an overcast sky in the engine's own procedural sky, thicker haze, little sun; rain is one mesh moved by the graphics card,
     wet ground and roofs are a few lines in the map materials, compiled on the loading screen. Clear raids run none of it;
   - the sound: one loop and thunder far off now and then, muffled under a roof (pack amb_rain, tools/sfx/amb_rain.py), loaded with a rainy
     map only;
   - when: the island sends op.weather ('clear' | 'fog' | 'rain', rolled by island/shared/campaign/contacts.js); a Quick raid reads
     Settings.efcRaidWeather. */
Settings.efcRaidWeather ??= 'clear';
const EFC_WX = {
  sight: { clear: 1, fog: 0.6, rain: 0.8 }, // Partisan's WEATHER_SIGHT
  hear: { clear: 1, fog: 1, rain: 0.6 }, // how far steps carry: a runner's 11 m become 6.6, or 3.3 before the player's first shot
  says: { fog: 'Nobody sees far', rain: 'Hides your steps, and thunder covers a shot' }, // to the player, where the weather is shown
  blind: 0.04, // share of a soldier's colour left by the haze under which nobody sees them (fog: about 63 m)
  day: {
    fog: { fog: [0.56, 0.58, 0.59], fogD: 0.022, fogH: [400, 0], sunI: 0.35, hemi: 0.95, zen: 1.12, exp: 0.95, sat: 0.72, wind: 0.6 },
    rain: { fog: [0.4, 0.43, 0.46], fogD: 0.0095, fogH: [400, 0], sunI: 0.3, hemi: 1.0, zen: 0.8, exp: 1.02, sat: 0.78, wind: 1.3 },
  },
  night: {
    fog: { fog: [0.085, 0.1, 0.14], fogD: 0.022, fogH: [400, 0], sunI: 0.35, hemi: 1.1, zen: 0.6, wind: 0.6 },
    rain: { fog: [0.06, 0.075, 0.11], fogD: 0.011, fogH: [400, 0], sunI: 0.4, hemi: 1.05, zen: 0.5, wind: 1.3 },
  },
  low: { // dusk and dawn: what is left of the light is grey
    fog: { fog: [0.3, 0.32, 0.37], fogD: 0.022, fogH: [400, 0], sunI: 0.35, hemi: 0.68, zen: 0.95, exp: 1.12, sat: 0.72, wind: 0.6 },
    rain: { fog: [0.2, 0.225, 0.28], fogD: 0.01, fogH: [400, 0], sunI: 0.3, hemi: 0.72, zen: 0.7, exp: 1.15, sat: 0.76, wind: 1.3 },
  },
  rain: { n: 5200, lean: 2400, box: [26, 14, 26], low: 5, len: 0.42, wide: 0.003, vel: [1.6, -9.5, 0.9], a: 0.26, splash: 72, life: 0.22, reach: 11 },
  wet: { dark: 0.7, rough: 0.3, pool: 0.05, shine: 1.8 },
  snd: { out: 0.6, roof: 0.3 },
  thunder: { first: [12, 40], every: [40, 100], gain: [0.45, 0.9], // s to the first and between two; gain within the rain's own
    cover: 3.5, drown: 0.5 }, // s a clap covers, and how far a shot or a step still carries then: a rifle's 60 m become 30
  glass: { wet: 25, dry: 35 }, // s for the beads on the lens to gather, and to dry
  unlit: { dawn: 0.6, day: 1, dusk: 0.5, night: 0.16, fog: 0.8, rain: 0.65 }, // light left on what the map's light does not reach: falling water, fish, blown sand (W77)
  map: null, kind: 'clear', // the raid asked for
  worn: null, // { D, kind, atmo, skyPhoto, sound, clearD }: what the loaded map wore before, put back on unload
  mesh: null, spl: null, voice: null, boom: 0, boomT: -99, beads: 0, beadT: 0, jobKind: 'clear',
};
function efcWxKind(w) { return w === 'fog' || w === 'rain' ? w : 'clear'; }
/* The weather this map is wanted in: only the raid's own map, and only solo */
function efcWxWant(id) { return !MATCH.online && EFC_WX.map === mapById(id).id ? EFC_WX.kind : 'clear'; }
function efcWxNow() { return EFC_WX.worn ? EFC_WX.worn.kind : 'clear'; }

/* ---------- the look ---------- */
function efcWxAtmo(A, kind, time) {
  const night = time === 'night', W = EFC_WX[night || time === 'day' ? time : 'low'][kind], f = W.fog, k = (v) => f.map((c) => c * v);
  const o = Object.assign({}, A, {
    fog: f, fogD: W.fogD, fogH: W.fogH, fogSun: 0.05, sunI: night ? A.sunI * W.sunI : W.sunI,
    hemi: [A.hemi[0], A.hemi[1], (night ? A.hemi[2] : 1) * W.hemi], hdri: null, // the map's light comes from this grey sky, not from a sunny photo
    bounce: A.bounce.map((v) => v * 0.25), motes: null, raysThr: 1e3, raysCap: 0, volOpen: true, // (land past the baked light is open: else the haze over far hills takes the shade of the map's edge, W77)
    wind: [A.wind[0], A.wind[1] * W.wind],
    sky: Object.assign({}, ATMO_DEFAULT.sky, A.sky, { zen: k(W.zen), mid: k((1 + W.zen) / 2), hor: f, gnd: k(0.6), glow: [0, 0, 0], halo: [0, 0, 0], disk: [0, 0, 0],
      cloudLo: k(0.86), cloudHi: k(1.1), cloud: kind === 'rain' ? [0.35, 0.8, 0.8] : [0.52, 0.86, 0], ridge: [0, 0, 0] }),
  });
  if (!night) {
    o.sunColor = o.vmSun = 0xdde4ec; o.hemi = [0xd6dde6, 0x6f6c66, W.hemi]; o.vmHemi = [0xd6dde6, 0x5c5a56]; o.envGround = 0x55534f;
    o.grade = Object.assign({}, A.grade, { lo: [0.96, 1, 1.05], hi: [0.99, 1, 1.01], exp: W.exp, sat: W.sat });
    o.winLit = Math.max(A.winLit || 0, 0.3); // people put a lamp on
  }
  if (kind === 'rain') { o.impact = A.impact.map((v) => v * 0.55); o.dust = A.dust.map((v) => v * 0.6); }
  return o;
}
function efcWxDress(D, kind) {
  EFC_WX.worn = { D, kind, atmo: D.atmo, skyPhoto: D.skyPhoto, sound: D.sound, clearD: D.atmo.fogD * (D.atmo.fogH && D.atmo.fogH[0] > 0 ? 1.3 : 1) };
  D.atmo = efcWxAtmo(D.atmo, kind, efcNightNow()); if (efcNightNow() !== 'day' && !efcNightOn()) D.atmo = efcNightShade(D, D.atmo); // (the night keeps its own)
  D.skyPhoto = null; // clouds hide it
  if (kind === 'rain' && D.sound && D.sound.spots) D.sound = Object.assign({}, D.sound, { spots: D.sound.spots.filter((q) => !EFC_NIGHT.dayLife.test(q.id)) });
}
function efcWxUndress() {
  const w = EFC_WX.worn; if (!w) return;
  efcWxSoundStop(); if (w.kind === 'rain') sfxUnload('amb_rain');
  EFC_WX.worn = EFC_WX.mesh = EFC_WX.spl = null; // the meshes go with the map's root
  w.D.atmo = w.atmo; w.D.skyPhoto = w.skyPhoto; w.D.sound = w.sound;
}
/* Loading: the same map in other weather is another map (as 96b does for the time of day). The night is put on before mapSetup and taken off
   after the unload, so the weather goes on over it and comes off first. */
const efcWxReady0 = mapReady, efcWxEnsure0 = mapEnsure, efcWxSetup0 = mapSetup, efcWxUnload0 = mapUnload, efcWxDressing0 = mapDressing;
mapReady = function (id) { return efcWxReady0(id) && efcWxNow() === efcWxWant(id); };
mapEnsure = function (id) {
  const m = mapById(id).id, want = efcWxWant(m);
  if (MAPL.jobId === m && EFC_WX.jobKind !== want) MAPL.jobId = null; // a new job, after the running one
  EFC_WX.jobKind = want;
  return efcWxEnsure0(id);
};
mapSetup = function (id) {
  const m = mapById(id).id, kind = efcWxWant(m);
  if (kind !== 'clear' && MAP_DEFS[m]) efcWxDress(MAP_DEFS[m], kind);
  efcWxSetup0(id);
  if (kind === 'rain' && AU.ctx) sfxLoad('amb_rain'); // with the map's own ambience, not after deploy
};
mapUnload = function () { efcWxUndress(); efcWxUnload0(); };
mapDressing = function () { efcWxDressing0(); efcWxUnlit(); if (efcWxNow() === 'rain') efcWxRain(); };
/* What is drawn at its own colours takes the time of day and the weather: water falling in the glasshouse, its fish, sand in the wind (none when
   wet), and the shafts of sun through a roof (none without a sun). By day in clear weather nothing changes. */
function efcWxUnlit() {
  const time = efcNightNow(), kind = efcWxNow(), k = EFC_WX.unlit[time] * (EFC_WX.unlit[kind] ?? 1);
  efcFallLit = k; if (k === 1) return;
  for (const w of WFALLS) w.m.uniforms.uTint.value.multiplyScalar(k);
  if (KOI.mat) KOI.mat.color.setScalar(k);
  for (const m of BEAMS) m.uniforms.uI.value *= kind !== 'clear' ? 0 : time === 'night' ? 0.2 : 0.8;
  if (CURMAP.id === 'simoun') MAPL.root.traverse((o) => { const m = o.material; if (m && m.isMeshBasicMaterial && m.map && m.transparent && m.fog && m.opacity < 0.45) { m.color.multiplyScalar(k); if (kind === 'rain') m.visible = false; } });
}
/* Simoun's sandstorm code writes that map's sunny day into the light on its first frame; a raid has no storm (73), so it stays out of the
   way of a map that wears another light, night included */
const efcWxStorm0 = smStorm;
smStorm = function (t) { if (!EFC_WX.worn && !EFC_NIGHT.worn) efcWxStorm0(t); };
/* Water under a grey sky: no sunlight dancing on the bottom, duller colours */
const efcWxWater0 = waterBuild;
waterBuild = function (o) {
  if (!EFC_WX.worn) return efcWxWater0(o);
  const dim = (c) => c.map((v) => v * 0.6);
  return efcWxWater0(Object.assign({}, o, { deep: dim(o.deep), shallow: dim(o.shallow), scatter: dim(o.scatter), sand: o.sand ? dim(o.sand) : undefined, caus: 0 }));
};

/* Glass roofs: light comes through them, so the baked sky takes them for open air, but no rain does. Per map id: [x0, x1, z0, z1, top] */
const EFC_WX_GLASS = { floreal: () => [[...FL.serre, FL.apex]] };
function efcWxGlass() { const f = CURMAP && EFC_WX_GLASS[CURMAP.id]; return f ? f() : []; }
function efcWxUnderGlass(x, y, z) { return efcWxGlass().some((b) => x > b[0] && x < b[1] && z > b[2] && z < b[3] && y < b[4]); }
/* The same for a shader: 1 in the open, 0 under glass, at world point `p` */
function efcWxOpenGlsl(p) {
  const n = (v) => v.toFixed(2);
  return efcWxGlass().map((b) => `(1.0 - step(${n(b[0])}, ${p}.x) * step(${p}.x, ${n(b[1])}) * step(${n(b[2])}, ${p}.z) * step(${p}.z, ${n(b[3])}) * step(${p}.y, ${n(b[4])}))`).join(' * ') || '1.0';
}

/* Wet surfaces: what sees the sky straight up (baked light, as the engine's snow reads it) turns darker and smoother, with pools on flat
   ground. Lawn, moss and leaf mould only darken: smooth, their crumpled relief throws the moonlight back white and reads as frost. Added to the map materials' own shader before the shadows are set on them; a clear raid's materials are untouched. */
const efcWxWetGlsl = () => `
float wmWet = 0.0, wmPool = 0.0, wmHard = 1.0;
{
#ifdef WM_SPLAT
  wmHard = 1.0 - clamp(dot(vec4(max(0.0, 1.0 - wmSp.r - wmSp.g - wmSp.b), wmSp.rgb), EFC_WET), 0.0, 1.0);
#else
  wmHard = 1.0 - EFC_WET.x;
#endif
  float inW = step(0.0, min(wmVq.x, wmVq.z)) * step(max(wmVq.x, wmVq.z), 1.0) * step(wmVq.y, 1.0);
  wmWet = mix(1.0, smoothstep(0.3, 0.55, wmVol.b), inW) * smoothstep(-0.2, 0.75, vWNor.y) * ${efcWxOpenGlsl('vWPos')};
  wmPool = wmWet * smoothstep(0.97, 0.995, vWNor.y) * smoothstep(0.55, 0.68, texture2D(tMacro, vWPos.xz * 0.045).r * 0.7 + texture2D(tMacro, vWPos.xz * 0.21).g * 0.3) * wmHard;
  diffuseColor.rgb *= mix(1.0, ${EFC_WX.wet.dark.toFixed(2)}, wmWet) * mix(1.0, 0.8, wmPool);
}`;
/* How little the material's surfaces shine when wet (plants not at all, loose gravel barely): the base and, for a blended ground, its three layers (groundMat, 02c-materials.js) */
function efcWxSoft(m) {
  const U = m.userData.wmU, soft = new Map(Object.entries({ lawn: 1, moss: 1, humus: 1, pathgravel: 0.7 }).map(([k, v]) => [TEX[k] && TEX[k].map, v]));
  return `vec4(${[m.map, ...['tL1', 'tL2', 'tL3'].map((k) => U[k] && U[k].value)].map((t) => ((t && soft.get(t)) || 0).toFixed(1)).join(', ')})`;
}
function efcWxWetPatch(m) {
  const p0 = m.userData.patch, key = p0.toString(), wet = efcWxWetGlsl(), open = efcWxOpenGlsl('p');
  const p = function (s, r) {
    p0(s, r);
    s.fragmentShader = s.fragmentShader.replace(WM_COLOR, () => WM_COLOR + wet)
      .replace('reflectedLight.indirectSpecular *= computeSpecularOcclusion( dNV, sky, material.roughness );', (q) => `${q}\n  reflectedLight.indirectSpecular *= 1.0 + ${EFC_WX.wet.shine.toFixed(1)} * wmWet * wmHard;`)
      .replace('roughnessFactor = mix(roughnessFactor, 0.7, wmSnow);', (q) => `${q}\nroughnessFactor = mix(roughnessFactor, min(roughnessFactor, ${EFC_WX.wet.rough.toFixed(2)}), wmWet * wmHard * 0.8); roughnessFactor = mix(roughnessFactor, ${EFC_WX.wet.pool.toFixed(2)}, wmPool);`)
      .replace('normal = normalize(mix(normal, geometryNormal, wmSnow * 0.85));', (q) => `${q}\nnormal = normalize(mix(normal, geometryNormal, wmPool * 0.9));`);
  };
  p.toString = () => key + '|efcWet' + open; // the program cache tells materials apart by this text (csmSetup, 01-core.js)
  m.userData.patch = m.onBeforeCompile = p; m.defines.EFC_WET = efcWxSoft(m);
}
const efcWxShade0 = shadeMaterials;
shadeMaterials = function () {
  // (leaves and hedges stay dry: a shine on their crumpled faces reads as frost)
  if (efcWxNow() === 'rain') for (const [k, m] of Object.entries(MAT)) if (k !== 'hedge' && !m.alphaTest && m.userData.wmU && m.userData.patch && !m.userData.csm && !('EFC_WET' in m.defines)) efcWxWetPatch(m);
  efcWxShade0();
};

/* ---------- the rain ---------- */
/* Streaks in a box that follows the camera, wrapped in the shader (nothing is sent to the graphics card per frame but a clock), none under a
   roof (sky seen straight up, from the baked light, as the engine's snowfall does); and drops that burst on the ground around the player. */
function efcWxRain() {
  const R = EFC_WX.rain, n = RQ.q.lean ? R.lean : R.n, seed = new Float32Array(n * 12), cor = new Float32Array(n * 8), idx = new Uint16Array(n * 6);
  for (let i = 0; i < n; i++) {
    const s = [Math.random(), Math.random(), Math.random()];
    for (let k = 0; k < 4; k++) { seed.set(s, (i * 4 + k) * 3); cor[(i * 4 + k) * 2] = k & 1 ? 1 : -1; cor[(i * 4 + k) * 2 + 1] = k >> 1; }
    idx.set([0, 1, 2, 2, 1, 3].map((k) => i * 4 + k), i * 6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(seed, 3)); g.setAttribute('aC', new THREE.BufferAttribute(cor, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const f = CURMAP.def.atmo.fog, col = new THREE.Color().setRGB(f[0] * 1.5, f[1] * 1.5, f[2] * 1.55), vol = { tVol: WMU.tVol, uVolMin: WMU.uVolMin, uVolInv: WMU.uVolInv, uVolL: WMU.uVolL };
  const head = `uniform highp sampler3D tVol; uniform vec3 uVolMin, uVolInv; uniform vec4 uVolL;
    ${VOL_Q}
    float skyAt(vec3 p) { vec3 q = (p - uVolMin) * uVolInv; float inV = step(0.0, min(q.x, q.z)) * step(max(q.x, q.z), 1.0) * step(q.y, 1.0);
      return mix(1.0, smoothstep(0.55, 0.8, texture(tVol, VOL_Q(clamp(q, 0.0, 1.0))).b), inV) * ${efcWxOpenGlsl('p')}; }`;
  const m = new THREE.ShaderMaterial({
    uniforms: Object.assign({ uOff: { value: new V3() }, uBox: { value: new V3(...R.box) }, uVel: { value: new V3(...R.vel) }, uScale: { value: 540 }, uNear: { value: 0.6 }, uCol: { value: col } }, vol),
    vertexShader: `uniform vec3 uOff, uBox, uVel; uniform float uScale, uNear; ${head}
      attribute vec2 aC; varying float vA; varying float vX;
      void main() {
        vec3 lo = cameraPosition - vec3(uBox.x * 0.5, ${R.low.toFixed(1)}, uBox.z * 0.5);
        vec3 p = lo + mod(position * uBox + uOff - lo, uBox);
        vec3 dir = normalize(uVel), to = p - cameraPosition; float d = length(to);
        float w = ${R.wide}, px = d / uScale; // one pixel at that distance
        vA = skyAt(p) * smoothstep(uNear, uNear * 1.6 + 0.6, d) * (1.0 - smoothstep(uBox.x * 0.34, uBox.x * 0.5, d)) * min(1.0, 0.35 + w / px);
        vX = aC.x; w = max(w, px * 0.75);
        p += dir * ${R.len} * aC.y + normalize(cross(dir, to) + vec3(1e-5)) * w * aC.x;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform vec3 uCol; varying float vA; varying float vX; void main() { float a = vA * (1.0 - vX * vX * 0.6) * ${R.a}; if (a < 0.01) discard; gl_FragColor = vec4(uCol, a); }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; o.userData.weather = o.userData.noAO = true; o.castShadow = o.receiveShadow = false;
  EFC_WX.mesh = mapAdd(o);
  const sg = new THREE.BufferGeometry(), sp = new Float32Array(R.splash * 3).fill(-999), sa = new Float32Array(R.splash);
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aT', new THREE.BufferAttribute(sa, 1));
  const sm = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 540 }, uCol: { value: col } },
    vertexShader: `uniform float uScale; attribute float aT; varying float vT;
      void main() { vT = aT; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp((0.03 + 0.07 * aT) * uScale / max(-mv.z, 0.1), 1.0, 24.0); gl_Position = projectionMatrix * mv; }`,
    // a low crown: the upper half of a flat ring, and a few drops thrown up
    fragmentShader: `uniform vec3 uCol; varying float vT; void main() { vec2 q = (gl_PointCoord - vec2(0.5, 0.62)) * vec2(2.0, 5.0); float r = length(q);
      float a = smoothstep(0.35, 0.0, abs(r - 0.75)) * (1.0 - vT) * 0.5; if (a < 0.01) discard; gl_FragColor = vec4(uCol, a); }`,
    transparent: true, depthWrite: false,
  });
  const s = new THREE.Points(sg, sm); s.frustumCulled = false; s.renderOrder = 4; s.userData.weather = s.userData.noAO = true;
  EFC_WX.spl = mapAdd(s); EFC_WX.next = 0;
}
function efcWxRainUpdate(t, dt) {
  const o = EFC_WX.mesh, s = EFC_WX.spl; if (!o || !s) return;
  const R = EFC_WX.rain, U = o.material.uniforms, sc = pointScale(), c = camera.position;
  // under a roof the baked sky is too coarse for a small room: no drop within 3 m of the eyes
  const roof = ceilingAbove(c.x, c.z, c.y, 0.1) < c.y + 12, G = EFC_WX.glass;
  EFC_WX.beads = clamp(EFC_WX.beads + (roof || efcWxUnderGlass(c.x, c.y, c.z) ? -dt / G.dry : dt / G.wet), 0, 1);
  if (!efcLensMotionReduced()) EFC_WX.beadT = (EFC_WX.beadT + dt) % 600;
  U.uNear.value += ((roof ? 3 : 0.6) - U.uNear.value) * Math.min(1, dt * 5);
  U.uScale.value = s.material.uniforms.uScale.value = sc;
  U.uOff.value.set(...R.vel.map((v, i) => (v * t) % R.box[i])); // wrapped here: a long raid keeps its precision
  const T = s.geometry.attributes.aT.array, P = s.geometry.attributes.position.array;
  let room = 8; // at most 8 new ones per frame, each one ground look-up
  for (let i = 0; i < R.splash; i++) {
    if ((T[i] += dt / R.life) < 1) continue;
    T[i] = 1; if (room-- <= 0) continue;
    const a = rand(0, TAU), r = 1 + Math.sqrt(Math.random()) * (R.reach - 1), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, y = groundHeight(x, z, c.y + 0.4);
    if (!(y > c.y - 8) || ceilingAbove(x, z, y + 0.2, 0.1) < y + 40 || efcWxUnderGlass(x, y, z)) { P[i * 3 + 1] = -999; continue; }
    P[i * 3] = x; P[i * 3 + 1] = y + 0.03; P[i * 3 + 2] = z; T[i] = Math.random() * 0.2;
  }
  s.geometry.attributes.position.needsUpdate = s.geometry.attributes.aT.needsUpdate = true;
}
const efcWxUpdate0 = mapUpdate;
mapUpdate = function (t, dt) { efcWxUpdate0(t, dt); efcWxRainUpdate(t, dt); };

const efcWxDrops0 = efcLensDrops;
efcLensDrops = function () { return EFC_WX.mesh ? [EFC_WX.beads, EFC_WX.beadT] : efcWxDrops0(); };

/* ---------- its sound ---------- */
function efcWxSoundStart() {
  if (EFC_WX.voice || efcWxNow() !== 'rain' || !AU.ready || !AU.ambience || !sfxReady('amb_rain')) return;
  const t = AU.ctx.currentTime, lp = AU.ctx.createBiquadFilter(), out = AU.ctx.createGain();
  lp.type = 'lowpass'; lp.frequency.value = 16000; out.gain.value = 0.0001; lp.connect(out); out.connect(AU.bus);
  const v = sfxPlay('lx_rain', lp, t, { loop: true, off: rand(0, 10) });
  if (!v) { out.disconnect(); return; }
  EFC_WX.voice = { v, lp, out }; EFC_WX.boom = rand(...EFC_WX.thunder.first);
}
/* Thunder somewhere over the island: through the rain's own filter, so a roof muffles it too. It alerts nobody and lights nothing; it covers other sounds (efcWxDrown) */
function efcWxThunder() {
  const V = EFC_WX.voice, T = EFC_WX.thunder, p = AU.ctx.createStereoPanner(); p.pan.value = rand(-0.7, 0.7); p.connect(V.lp);
  const v = sfxPlay('lx_thunder', p, AU.ctx.currentTime, { rate: rand(0.8, 1.02), gain: rand(...T.gain) });
  if (v) v.s.onended = () => p.disconnect(); else p.disconnect();
  if (v) { EFC_WX.boomT = MATCH.time; efcEmit('raid:thunder', { secs: T.cover }); }
  return !!v;
}
function efcWxSoundStop() {
  const V = EFC_WX.voice; if (!V) return; EFC_WX.voice = null;
  const t = AU.ctx.currentTime;
  V.out.gain.cancelScheduledValues(t); V.out.gain.setTargetAtTime(0.0001, t, 0.1);
  try { V.v.s.stop(t + 0.8); } catch (e) { /* already stopped */ }
  setTimeout(() => V.out.disconnect(), 1000);
}
const efcWxAmbience0 = setAmbience, efcWxAmbTick0 = ambTick;
setAmbience = function (on) {
  efcWxAmbience0(on);
  if (!on) efcWxSoundStop();
  else if (efcWxNow() === 'rain' && AU.ctx) sfxLoad('amb_rain').then((ok) => { if (ok) efcWxSoundStart(); });
};
ambTick = function (dt) {
  efcWxAmbTick0(dt);
  const V = EFC_WX.voice; if (!V) return;
  const t = AU.ctx.currentTime, ins = AU.inside || 0, S = EFC_WX.snd;
  if ((EFC_WX.boom -= dt) <= 0) { EFC_WX.boom = rand(...EFC_WX.thunder.every); efcWxThunder(); }
  V.lp.frequency.setTargetAtTime(lerp(16000, 900, ins), t, 0.25); V.out.gain.setTargetAtTime(lerp(S.out, S.roof, ins), t, 0.3);
};

/* ---------- the rule ---------- */
/* How much of a figure d metres away the engine lets a soldier make out in haze of that density (botSense) */
function efcWxHaze(rho, d) { return clamp(0.2 + Math.exp(-Math.pow(rho * d, 2)), 0.2, 1); }
const efcWxRoofed = (e) => ceilingAbove(e.pos.x, e.pos.z, e.pos.y + 1.5, 0.1) < e.pos.y + 12;
/* What a clap of thunder leaves of a sound made at time t */
function efcWxDrown(t) { const d = t - EFC_WX.boomT; return efcWxNow() === 'rain' && d >= 0 && d < EFC_WX.thunder.cover ? EFC_WX.thunder.drown : 1; }
const efcWxFoe0 = soundFoe;
soundFoe = function (s, b) { // a shot reaches as far as botSense lets it, times this
  if (!efcWxFoe0(s, b)) return false;
  const k = efcWxDrown(s.t); if (k === 1) return true;
  return s.pos.distanceTo(b.pos) < (s.quiet ? 9 : s.loud ? 60 : 34) * k || (s.pos.distanceTo(b.pos) < 25 && efcWxRoofed(s) && efcWxRoofed(b));
};
const efcWxHear0 = efcAiHear;
efcAiHear = function (b, e) {
  const k = efcWxHear0(b, e), w = EFC_WX.worn ? EFC_WX.hear[EFC_WX.worn.kind] * efcWxDrown(MATCH.time) : 1;
  if (w === 1 || hyp(e.pos.x - b.pos.x, e.pos.z - b.pos.z) > 12) return k * w; // (past the longest range of a step: no roof to look up)
  return efcWxRoofed(b) && efcWxRoofed(e) ? k : k * w;
};
const efcWxSee0 = efcAiSee, efcWxSmoke0 = smokeBlocks;
efcAiSee = function (b, e) {
  const k = efcWxSee0(b, e), w = EFC_WX.worn; if (!w) return k;
  const d = b.pos && e.pos ? hyp(e.pos.x - b.pos.x, e.pos.z - b.pos.z) : 0, own = efcWxHaze(scene.fog.density, d) / efcWxHaze(w.clearD, d);
  return k * Math.min(1, EFC_WX.sight[w.kind] / own);
};
smokeBlocks = function (a, b) {
  if (EFC_WX.worn) { const x = scene.fog.density * a.distanceTo(b); if (Math.exp(-x * x) < EFC_WX.blind) return true; }
  return efcWxSmoke0(a, b);
};

/* ---------- when ---------- */
efcOn('raid:begin', () => { EFC_WX.boomT = -99; EFC_WX.beads = EFC_WX.beadT = 0; });
efcOn('loya:raidStart', (e) => { EFC_WX.kind = efcWxKind(e && e.op && e.op.weather); EFC_WX.map = e && e.map ? mapById(e.map).id : null; });
const efcWxQuick0 = efcLoyaQuickOp;
efcLoyaQuickOp = function (mapId, opt) { return Object.assign(efcWxQuick0(mapId, opt), { weather: opt && opt.free ? efcWxKind(Settings.efcRaidWeather) : 'clear' }); };
efcProvide('raid:weather', efcWxNow);
const efcWxRaidPage0 = EFC_RAID_PAGES.raid;
EFC_RAID_PAGES.raid = () => {
  const P = efcWxRaidPage0(), i = P.rows.findIndex((r) => r.key === 'time');
  P.rows.splice(i + 1, 0, { k: 'seg', key: 'weather', label: 'Weather', sub: EFC_WX.says[efcWxKind(Settings.efcRaidWeather)], items: [['clear', 'Clear'], ['fog', 'Fog'], ['rain', 'Rain']],
    get: () => efcWxKind(Settings.efcRaidWeather), set: (v) => { Settings.efcRaidWeather = efcWxKind(v); saveSettings(); } });
  return P;
};
/* The operation card says it, under the time of day */
const efcWxCard0 = efcLoyaOpCardHtml;
efcLoyaOpCardHtml = function () {
  const h = efcWxCard0(), op = EFC_LOYA_OP.op, w = efcWxKind(op && op.weather);
  return w === 'clear' ? h : h.replace(/<dt>Time<\/dt><dd>[^<]*<\/dd>/, (q) => `${q}<dt>Weather</dt><dd>${w === 'fog' ? 'Fog' : 'Rain'}. ${EFC_WX.says[w]}</dd>`);
};
