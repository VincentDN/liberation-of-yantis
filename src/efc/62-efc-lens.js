/* C22: bodycam lens, in raids only. One full-screen pass appended after the engine's finalPass works on the finished display
   image: barrel distortion with a fisheye feel, dark soft corners, a little chromatic fringing at the edges and light film
   grain. The barrel pass magnifies the centre by (1 + k), so the world and weapon cameras are zoomed out by the same factor
   (camera.zoom): the centre keeps its scale and stays on the crosshair, only the edges stretch. Aiming down sights eases the
   distortion to 30 % so iron sights read straight. Settings (Video): Bodycam lens on or off, and its strength. Reduced motion:
   the grain stops moving. Menus, the killcam and every other mode never see the pass. All values live in EFC_LENS.
   C22-6 (after the V4R drill): an hard circular mask with black corners and a thin blue rim (Video setting Bodycam
   lens mask, on by default since the owner's ask of 5 Dec), and a camera-turn motion blur along the screen direction of the turn (Bodycam motion blur, on
   by default, always off with reduced motion). */
const EFC_LENS = {
  k: 0.16, // barrel strength at full setting (plan: 0.12 to 0.2)
  adsKeep: 0.3, // share of the distortion kept at full aim
  vigRadius: 0.97, vigSoft: 0.22, vigStrength: 0.55, vigAds: 0.05, // vignette (owner 5 Dec: pushed out to the screen edges), and how much it tightens at full aim
  fringePx: 0.6, // chromatic fringing at the corners, in screen pixels
  grain: 0.035, grainPx: 1.7, grainFps: 24, // BUG-1205-2 film grain: amount, clump size in pixels at 1080p, new pattern per film frame
  maskR: 0.94, maskSoft: 0.025, rim: [0.25, 0.5, 1.0], rimA: 0.55, // C22-6 mask radius (corners = 1), edge and blue rim
  blurK: 0.0012, blurMax: 0.0025, blurMinRate: 4, // C22-6 blur length in screen units per rad/s of turn past blurMinRate, and its cap (owner 5 Dec: 10 %, very fast turns only)
  prev: null, blur: [0, 0],
  pass: null, zoomed: false, last: { k: 0, vig: 0 },
};
Settings.efcLens ??= true;
Settings.efcLensK ??= 1;
// owner, 5 Dec 2026: the round mask is on by default; a setting saved as off before that is turned on once
if (!Settings.efcLensMaskDefault2) { Settings.efcLensMask = true; Settings.efcLensMaskDefault2 = true; }
Settings.efcLensBlur ??= true;

const EFC_LENS_FRAG = `
  uniform sampler2D tDiffuse; uniform vec4 uRS; uniform vec2 uRes;
  uniform float uK, uVigR, uVigS, uVigA, uFringe, uGrain, uGrainPx, uGrainFps, uTime, uMask, uMaskR, uMaskS, uRimA, uSharp, uSup; uniform vec2 uDrops; uniform vec3 uRim; uniform vec2 uBlur;
  varying vec2 vUv;
  ${RS_GLSL}
  vec3 src(vec2 u){ return texture2D(tDiffuse, rsUv(u, uRS)).rgb; }
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
  // BUG-1205-2 film grain: soft clumps a little over a pixel wide, two sizes, a fresh pattern per film frame (not per display frame)
  float grain(vec2 px){ float fr = floor(uTime * uGrainFps); vec2 o = vec2(hash(vec2(fr, 1.7)), hash(vec2(fr, 9.1))) * 400.0;
    vec2 p = (px + o) / (uGrainPx * max(uRes.y / 1080.0, 0.5)); return (vnoise(p) * 0.62 + vnoise(p * 2.07 + 31.0) * 0.38 - 0.5) * 2.6; }
  // LoYa W68 rain on the glass: beads in two grids of cells, each bead soft (far too close to be in focus) and showing the scene upside down.
  // uDrops: how many (0 to 1) and their clock. None in the middle, where the sights are. Returns the shift in xy, the shade in z, how much bead in w.
  vec4 beads(vec2 q, vec2 asp){
    vec4 o = vec4(0.0);
    for (int i = 0; i < 2; i++) {
      float s = i == 0 ? 6.0 : 13.0; vec2 g = q * s + float(i) * 0.5, id = floor(g);
      float h = hash(id + float(i) * 17.0), ph = uDrops.y / (7.0 + 9.0 * h) + h * 7.0, a = fract(ph); vec2 k = id + floor(ph) * 3.7;
      vec2 c = vec2(0.34 + 0.32 * hash(k + 2.3), 0.36 + 0.3 * hash(k + 5.1) - 0.1 * a * a);
      float rim = length((id + c - float(i) * 0.5) / s) / length(0.5 * asp), n = hash(k + 8.9) / (i == 0 ? 0.55 : 0.3);
      float rad = (0.1 + 0.2 * hash(k + 3.3)) * smoothstep(0.0, 0.015, a) * (1.0 - smoothstep(0.8, 1.0, a)) * smoothstep(n, n + 0.15, uDrops.x) * smoothstep(0.3, 0.62, rim);
      if (rad < 0.01) continue;
      vec2 d = (g - id - c) / rad; d.y *= 0.84; float an = atan(d.y, d.x), l = dot(d, d) * (1.0 + 0.16 * sin(an * 2.0 + h * 40.0) + 0.1 * sin(an * 3.0 + h * 90.0)); if (l >= 1.0) continue;
      float m = smoothstep(1.0, 0.25, l);
      o += vec4(-d * 0.1 * m, m * (0.05 - 0.22 * d.y - 0.12 * l), m);
    }
    return o;
  }
  void main(){
    vec2 asp = vec2(uRes.x / uRes.y, 1.0), d = vUv - 0.5;
    float r2 = dot(d * asp, d * asp) / dot(0.5 * asp, 0.5 * asp); // 0 at the centre, 1 in the corners
    if (uMask > 0.5 && r2 >= (uMaskR + uMaskS * 0.6) * (uMaskR + uMaskS * 0.6)) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; } // C7: black past the mask, no taps
    vec2 uv = 0.5 + d * (1.0 + uK * r2) / (1.0 + uK); // barrel: corners stay put, the centre is magnified by (1 + k)
    vec4 wet = vec4(0.0);
    if (uDrops.x > 0.0) { wet = beads(d * asp, asp); uv = clamp(uv + wet.xy / asp, 0.002, 0.998); }
    vec2 ca = (uv - 0.5) * r2 * uFringe / (0.5 * uRes);
    vec3 col = vec3(src(uv - ca).r, src(uv).g, src(uv + ca).b);
    vec2 bl = uBlur + (uv - 0.5) * r2 * uSup; // V4: a near miss smears the edges outwards, the centre stays clear
    if (dot(bl, bl) > 2.5e-7) { // camera-turn blur: four more taps along the turn, centre weighted
      col = col * 0.36 + (src(uv + bl * 0.5) + src(uv - bl * 0.5)) * 0.2 + (src(uv + bl) + src(uv - bl)) * 0.12;
    } else if (uSharp > 0.0) { // V4: the hard sharpening of a small camera, on brightness only, capped so edges never glow
      vec2 px = max(uRes.y / 1080.0, 1.0) / uRes; const vec3 L = vec3(0.299, 0.587, 0.114);
      float n = dot(src(uv + vec2(px.x, 0.0)) + src(uv - vec2(px.x, 0.0)) + src(uv + vec2(0.0, px.y)) + src(uv - vec2(0.0, px.y)), L) * 0.25;
      col = max(col + clamp((dot(col, L) - n) * uSharp, -0.09, 0.09), 0.0);
    }
    if (wet.w > 0.0) {
      vec2 b = vec2(0.011, 0.011) / asp; // out of focus
      vec3 s = src(uv + b) + src(uv - b) + src(uv + vec2(b.x, -b.y)) + src(uv + vec2(-b.x, b.y)) + src(uv + vec2(b.x * 0.6, 0.0)) + src(uv - vec2(b.x * 0.6, 0.0)) + src(uv + vec2(0.0, b.y * 0.6)) + src(uv - vec2(0.0, b.y * 0.6));
      col = mix(col, s * 0.125, smoothstep(0.0, 0.35, wet.w)) * (1.0 + wet.z);
    }
    float r = sqrt(r2);
    col *= 1.0 - uVigA * smoothstep(uVigR - uVigS, uVigR + uVigS * 0.5, r);
    float lum = dot(col, vec3(0.299, 0.587, 0.114)); // grain sits in the mid-tones and shadows, fades in highlights, no colour noise
    col += grain(gl_FragCoord.xy) * uGrain * (0.35 + 2.6 * lum * (1.0 - lum)) * (1.0 - 0.6 * smoothstep(0.7, 1.0, lum));
    if (uMask > 0.5) { // hard circular lens edge: a thin blue rim, then black
      float e = smoothstep(uMaskR - uMaskS, uMaskR, r);
      col = mix(col, uRim * uRimA, e * (1.0 - smoothstep(uMaskR, uMaskR + uMaskS, r)));
      col *= 1.0 - smoothstep(uMaskR, uMaskR + uMaskS * 0.6, r);
    }
    gl_FragColor = vec4(col, 1.0);
  }`;

class EFCLensPass extends THREE.Pass {
  constructor() {
    super();
    this.needsSwap = false; // draws to the screen or the next target itself, like the art lab pass
    const f = (x) => ({ value: x });
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: f(null), uRS: RS.u, uRes: f(new THREE.Vector2(1, 1)), uK: f(0), uVigR: f(0.75), uVigS: f(0.45), uVigA: f(0), uFringe: f(0), uGrain: f(0), uSharp: f(0), uSup: f(0), uDrops: f(new THREE.Vector2(0, 0)), uGrainPx: f(EFC_LENS.grainPx), uGrainFps: f(EFC_LENS.grainFps), uTime: f(0), uMask: f(0), uMaskR: f(0.94), uMaskS: f(0.025), uRimA: f(0.5), uRim: f(new THREE.Vector3(0.25, 0.5, 1)), uBlur: f(new THREE.Vector2(0, 0)) },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: EFC_LENS_FRAG, depthTest: false, depthWrite: false,
    });
    this.mat.uniforms.uRS = RS.u;
    this.quad = new THREE.FullScreenQuad(this.mat);
  }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.mat.uniforms;
    u.tDiffuse.value = readBuffer.texture;
    renderer.getDrawingBufferSize(u.uRes.value);
    if (!efcLensMotionReduced()) u.uTime.value = (performance.now() / 1000) % 100;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }
}

/* C7: one media query list kept, not a new one twice a frame */
let efcLensMotionMq;
function efcLensMotionReduced() { if (efcLensMotionMq === undefined) efcLensMotionMq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null; return !!efcLensMotionMq && efcLensMotionMq.matches; }

/* Whether the lens applies this frame: raid, live, setting on, not looking through a magnified scope (its own overlay) */
function efcLensWanted() {
  return Settings.efcLens !== false && efcRaidLive() && !(typeof KC !== 'undefined' && KC.active)
    && !(FinalShader.uniforms.uScope && FinalShader.uniforms.uScope.value > 0.5);
}

/* Lens values for a strength setting (0..1) and an aim amount (0..1); pure */
function efcLensValues(strength, ads) {
  const s = clamp(strength, 0, 1), a = clamp(ads, 0, 1);
  return { k: efcBodycamLens('k', EFC_LENS.k) * s * lerp(1, EFC_LENS.adsKeep, a), vig: EFC_LENS.vigStrength * s, vigR: EFC_LENS.vigRadius - EFC_LENS.vigAds * a };
}

function efcLensZoom(k) {
  const z = 1 / (1 + k);
  for (const cam of [camera, vmCamera]) if (Math.abs(cam.zoom - z) > 1e-4) { cam.zoom = z; cam.updateProjectionMatrix(); }
  EFC_LENS.zoomed = k > 0;
}

function efcLensSync() {
  if (typeof composer === 'undefined' || !composer) return;
  const on = efcLensWanted();
  if (on && !EFC_LENS.pass) EFC_LENS.pass = new EFCLensPass();
  const P = EFC_LENS.pass; if (!P) return;
  const ps = composer.passes;
  if (on && ps[ps.length - 1] !== P && !(typeof EFC_ART !== 'undefined' && EFC_ART.active)) { if (ps.includes(P)) composer.removePass(P); composer.addPass(P); }
  P.enabled = on;
  if (!on) { if (EFC_LENS.zoomed) efcLensZoom(0); return; }
  const v = efcLensValues(Settings.efcLensK, typeof VM !== 'undefined' ? VM.ads : 0), u = P.mat.uniforms;
  u.uK.value = v.k; u.uVigA.value = v.vig; u.uVigR.value = v.vigR; u.uVigS.value = EFC_LENS.vigSoft;
  u.uFringe.value = EFC_LENS.fringePx * clamp(Settings.efcLensK, 0, 1); u.uGrain.value = efcBodycamLens('grain', EFC_LENS.grain) * clamp(Settings.efcLensK, 0, 1);
  u.uSharp.value = (RQ.tier === 'low' || RQ.tier === 'ultra' ? 0 : efcBodycamLens('sharp', 0)) * clamp(Settings.efcLensK, 0, 1); u.uSup.value = efcBodycamSup(PL.suppress, typeof VM !== 'undefined' ? VM.ads : 0);
  u.uMask.value = Settings.efcLensMask ? 1 : 0; u.uMaskR.value = EFC_LENS.maskR; u.uMaskS.value = EFC_LENS.maskSoft; u.uRimA.value = EFC_LENS.rimA;
  u.uRim.value.set(...EFC_LENS.rim);
  const w = efcLensDrops(); u.uDrops.value.set(w[0] * clamp(Settings.efcLensK, 0, 1), w[1]);
  const b = efcLensBlurStep(); u.uBlur.value.set(b[0], b[1]);
  EFC_LENS.last = v;
  efcLensZoom(v.k);
}

/* Rain on the glass: [how many beads, 0 to 1, their clock in s]. None here; 96c-efc-loya-weather.js answers in a rainy raid */
function efcLensDrops() { return [0, 0]; }

/* Blur vector (screen units) from the camera's turn rate since the last sync; zero with reduced motion or the setting off */
function efcLensBlurStep() {
  const now = performance.now() / 1000, yaw = typeof efcFreeLookYaw === 'function' ? efcFreeLookYaw() : PL.yaw, pitch = PL.pitch + (typeof EFC_FREE_LOOK !== 'undefined' && EFC_FREE_LOOK.active ? EFC_FREE_LOOK.pitch : 0), p = EFC_LENS.prev;
  EFC_LENS.prev = { now, yaw, pitch };
  if (!p || Settings.efcLensBlur === false || efcLensMotionReduced()) return (EFC_LENS.blur = [0, 0]);
  const dt = Math.max(now - p.now, 1 / 240);
  if (dt > 0.2) return (EFC_LENS.blur = [0, 0]);
  return (EFC_LENS.blur = efcLensBlurVec((yaw - p.yaw) / dt, (pitch - p.pitch) / dt));
}
/* Pure: turn rates (rad/s) to a blur vector; yaw left (positive) moves the image right */
function efcLensBlurVec(wYaw, wPitch) {
  const w = Math.hypot(wYaw, wPitch), over = w - EFC_LENS.blurMinRate; // only very rapid turns blur
  if (over <= 0) return [0, 0];
  const l = Math.min(EFC_LENS.blurMax, over * EFC_LENS.blurK), sc = l / w;
  return [-wYaw * sc || 0, wPitch * sc || 0];
}

efcOn('tick', efcLensSync);
efcOn('raid:begin', efcLensSync);
/* leaving the raid (summary, menus, death cam): a check four times a second turns the lens and the zoom back off */
setInterval(() => { if (EFC_LENS.pass && EFC_LENS.pass.enabled && !efcLensWanted()) efcLensSync(); }, 250);
