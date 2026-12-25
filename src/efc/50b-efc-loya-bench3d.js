/* LoYa 3D workbench stage (Vincent 20 Dec: "the full workbench like Partisan's StG 44 page, Yantov GUI, nice lighting, 3D modding,
   foley when handling"). Ported from Partisan's gunsmith bench (showcase/workbench/stg44: stage.js, showroom.js, floor.js, bench.js):
   its warm key spot / cold rim / orange kick lighting with soft shadows on a dusty floor pool, ACES tone mapping, the hand-turned rifle
   with inertia and a slow idle drift, drag / arrow keys to turn, wheel / + - to zoom, and Partisan's handling foley while it turns
   (workbench:turn-foley, 45-efc-sounds.js). The gun on the bench is the game's own model for the draft build (buildGunModel), so every
   part shows as it will in the raid. The camera (snap to a part, turning, zoom, sliding parts by hand) is 50c-efc-loya-bench-cam.js. Studio reflections come from a
   procedural softbox room (three r147 here has no RGBE loader for Partisan's studio.hdr). Its own WebGL canvas, drawn only while open. */
const EFC_B3 = { r: null, scene: null, cam: null, pivot: null, gun: null, info: null, key: '', raf: 0, el: null, cap: null,
  smoke: null, rot: { yaw: -0.42, pitch: 0.14, vy: 0, vp: 0 }, dist: 2.1, drag: null, turned: 0, onPick: null, reduce: false,
  look: new THREE.Vector3(), centre: new THREE.Vector3(), slot: null, move: null, slides: [], last: 0 }; // look, centre: gun frame
const EFC_B3_CANT = 0.15; // the gun's roll towards the viewer

function efcB3Floor() { // Partisan floor.js: a pool of light fading to black, with grit
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d'), g = x.createRadialGradient(256, 256, 20, 256, 256, 256);
  g.addColorStop(0, '#3a3f45'); g.addColorStop(0.45, '#15181c'); g.addColorStop(1, '#06080b');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${Math.random() > 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.06})`; x.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2, 1); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  return t;
}
function efcB3Environment(r) { // a dim room with two softboxes and a warm strip: reflections on the metal like Partisan's studio.hdr
  const env = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1);
  const room = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: 0x0d1014, side: THREE.BackSide })); room.scale.set(12, 6, 12); env.add(room);
  const panel = (color, k, p, s) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) })); m.position.set(...p); m.scale.set(...s); env.add(m); };
  panel(0xffe2bd, 7, [-2.2, 2.6, 2.4], [2.4, 0.1, 1.6]); panel(0xcfe0ff, 4, [3.4, 1.4, -2.6], [0.1, 1.6, 3]); panel(0xff9a5c, 1.6, [-5.9, 0.2, 0], [0.1, 0.4, 6]);
  const pm = new THREE.PMREMGenerator(r), tex = pm.fromScene(env, 0.04).texture;
  pm.dispose(); box.dispose();
  return tex;
}
/* Low smoke on the bench floor (Vincent 20 Dec: hide the hard floor / horizon line, animated roiling subtle smoke): a band round the floor's far edge and a ring
   over the floor, both slow animated value noise, soft at the top and bottom; additive-free, so it greys the dark rather than glows */
const EFC_B3_SMOKE_VS = 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const EFC_B3_SMOKE_FS = `uniform float uT; uniform float uA; uniform vec3 uC; uniform float uBand; varying vec2 vUv; varying vec3 vW;
float h(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int k = 0; k < 5; k++) { s += a * n(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return s; }
void main(){
  vec3 p = vW * vec3(1.6, 2.4, 1.6);
  vec3 q = vec3(fbm(p + vec3(uT * 0.05, uT * 0.02, 0.0)), fbm(p + vec3(5.2, uT * 0.03, 1.3)), 0.0);
  float d = fbm(p + 2.2 * q + vec3(-uT * 0.04, uT * 0.025, uT * 0.03));
  float shape = uBand > 0.5 ? 1.0 - smoothstep(0.12, 0.9, vUv.y)
                            : smoothstep(0.38, 0.62, length(vUv - 0.5) * 2.0) * (1.0 - smoothstep(0.85, 1.0, length(vUv - 0.5) * 2.0));
  float a = smoothstep(0.26, 0.78, d) * shape * uA;
  gl_FragColor = vec4(uC * (0.75 + 0.5 * d), a);
}`;
function efcB3Smoke(scene) {
  const mat = (band, a) => new THREE.ShaderMaterial({ vertexShader: EFC_B3_SMOKE_VS, fragmentShader: EFC_B3_SMOKE_FS, transparent: true, depthWrite: false,
    side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uA: { value: a }, uC: { value: new THREE.Color(0x4a5462) }, uBand: { value: band } } });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 1.3, 64, 1, true), mat(1, 1)); band.position.y = -0.34 + 0.45;
  const layer = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), mat(0, 0.6)); layer.rotation.x = -Math.PI / 2; layer.position.y = -0.31;
  band.renderOrder = layer.renderOrder = 2;
  scene.add(band, layer);
  return [band.material, layer.material];
}
function efcB3Init() {
  if (EFC_B3.r) return EFC_B3;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  r.physicallyCorrectLights = true; // Partisan's light values are physical (three r169)
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.domElement.className = 'efc-b3-canvas';
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x06080b, 1.9, 3.9); // Partisan: 2.2 to 5.5; closer, so the floor is black where it meets the backdrop
  // the backdrop is the stage's CSS gradient behind this transparent canvas (50-efc-ui-workbench.js): dusk blue above, the fog's black at the floor line
  scene.environment = efcB3Environment(r);
  // the engine's patched shader chunks have no spot light shadows: the spot lights the pool, a directional from the same place casts
  const key = new THREE.SpotLight(0xffe2bd, 30, 6, 0.5, 0.6, 1.4); key.position.set(-0.7, 1.5, 1.5);
  const shade = new THREE.DirectionalLight(0xffe2bd, 1.4); shade.position.set(-0.7, 1.5, 1.5);
  shade.castShadow = true; shade.shadow.mapSize.set(2048, 2048); shade.shadow.bias = -0.0003; shade.shadow.radius = 4;
  Object.assign(shade.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2, near: 0.2, far: 5 });
  const rim = new THREE.DirectionalLight(0x7fb4ff, 2.6); rim.position.set(1.2, 0.9, -1.6);
  // rim lights from behind the gun (Vincent 20 Dec: the gun should pop): a bright cool edge along its top and back, a fainter one left
  const rimTop = new THREE.DirectionalLight(0xe4eeff, 8); rimTop.position.set(0.3, 1.6, -2.2);
  const rimLeft = new THREE.DirectionalLight(0xbcd4ff, 4); rimLeft.position.set(-1.8, 0.6, -1.4);
  const kick = new THREE.DirectionalLight(0xff9a5c, 0.7); kick.position.set(-1.5, -0.2, -0.6);
  scene.add(key, key.target, shade, shade.target, rim, rimTop, rimLeft, kick, new THREE.HemisphereLight(0x8fa6c4, 0x0a0806, 0.35));
  // the floor takes the key's pool only (rim lights from behind would flood it): the pool is lit by a spot-shaped glow in its own shader
  // colour, and the gun's shadow falls on a shadow-only layer just above it
  const floor = new THREE.Mesh(new THREE.CircleGeometry(4, 48), new THREE.MeshBasicMaterial({ map: efcB3Floor(), color: new THREE.Color(2.1, 2.15, 2.25) }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.34; scene.add(floor);
  const pc = document.createElement('canvas'); pc.width = pc.height = 256; // the key's warm pool of light round the gun
  const px = pc.getContext('2d'), pg = px.createRadialGradient(128, 128, 0, 128, 128, 128);
  pg.addColorStop(0, 'rgba(255,226,189,0.8)'); pg.addColorStop(0.45, 'rgba(255,214,170,0.3)'); pg.addColorStop(1, 'rgba(255,214,170,0)');
  px.fillStyle = pg; px.fillRect(0, 0, 256, 256);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.7, 48), new THREE.MeshBasicMaterial({ map: Object.assign(new THREE.CanvasTexture(pc), { encoding: THREE.sRGBEncoding }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(-0.1, -0.3395, 0.25); scene.add(pool);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(4, 48), new THREE.ShadowMaterial({ opacity: 0.55 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.339; shadow.receiveShadow = true; scene.add(shadow);
  EFC_B3.smoke = efcB3Smoke(scene);
  const pivot = new THREE.Group(); scene.add(pivot);
  Object.assign(EFC_B3, { r, scene, cam: new THREE.PerspectiveCamera(30, 1, 0.05, 20), pivot });
  efcB3Input(r.domElement); // 50c
  return EFC_B3;
}
/* The gun for a weapon key, a little canted like Partisan's bench rifle, seen from its right side; the old one is let go. The part in
   `slot` glides in, or along its rail when only its place changed (Partisan viewer.js applySlot). The gun hangs from the middle of the
   first build shown, so a longer muzzle does not push the rest of it aside. */
function efcB3Show(key, slot) {
  const S = efcB3Init();
  if (!key || key === S.key) return;
  let info;
  try { info = buildGunModel(key); } catch (e) { console.warn('[efc] workbench stage: ' + (e && e.message)); return; }
  const before = S.info, first = !S.gun;
  if (S.gun) S.pivot.remove(S.gun);
  const g = info.group;
  const box = new THREE.Box3().setFromObject(g), centre = box.getCenter(new THREE.Vector3()); // still in its own frame
  if (first) S.centre.copy(centre);
  g.rotation.set(0, -Math.PI / 2, 0); // muzzle to the right of the screen
  g.position.copy(S.centre).applyQuaternion(g.quaternion).negate();
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
  const holder = new THREE.Group(); holder.add(g); holder.rotation.x = EFC_B3_CANT;
  S.pivot.add(holder); S.gun = holder; S.info = info; S.key = key;
  S.hero = { look: centre, dist: clamp(box.getSize(new THREE.Vector3()).length() * 1.45, 0.9, 3.4) };
  S.slides = [];
  if (first) efcB3Hero(true);
  else efcB3Glide(before, slot);
}
function efcB3Frame(now) {
  const S = EFC_B3; if (!S.el) return;
  S.raf = requestAnimationFrame(efcB3Frame);
  const dt = Math.min(0.05, Math.max(0, (now - S.last) / 1000)); S.last = now;
  const w = S.el.clientWidth, h = S.el.clientHeight; if (!w || !h) return;
  const sz = S.r.getSize(new THREE.Vector2());
  const sharp = (S.sharp ||= efcSharp())(now); // a weak card: less sharp, never slower (89u)
  if (S.scale !== sharp) { S.scale = sharp; S.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * sharp); }
  if (sz.x !== w || sz.y !== h) { S.r.setSize(w, h, false); S.cam.aspect = w / h; S.cam.fov = w < h ? 46 : 30; S.cam.updateProjectionMatrix(); }
  const idle = S.reduce ? 0 : Math.sin(now / 1900) * 0.012 * Math.min(1, S.dist / 1.4); // calmer close up
  efcB3CamStep(dt, idle); // 50c
  S.pivot.position.y = S.reduce ? 0 : Math.sin(now / 2300) * 0.004;
  if (S.smoke) for (const m of S.smoke) m.uniforms.uT.value = S.reduce ? 0 : now / 1000;
  efcB3CamPlace();
  S.r.render(S.scene, S.cam);
}
/* Puts the stage in el (the dialog's .efc-bench-stage) and starts drawing. onPick: { slots() -> slot ids of this weapon, label(slot), pick(slot),
   travel(slot) -> [back, forward] mm or null, pos(slot) -> mm, slide(slot, mm) } */
function efcB3Mount(el, onPick) {
  const S = efcB3Init();
  S.el = el; S.onPick = onPick || null; S.key = ''; S.rot.vy = S.rot.vp = 0; S.last = performance.now();
  S.reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  S.cap = document.createElement('p'); S.cap.className = 'efc-b3-cap'; S.cap.setAttribute('aria-hidden', 'true');
  S.whole = document.createElement('button'); S.whole.type = 'button'; S.whole.className = 'btn efc-b3-whole'; S.whole.textContent = 'Whole gun'; S.whole.hidden = true;
  S.whole.addEventListener('click', () => { efcB3Hero(); S.el?.focus(); });
  el.tabIndex = 0; el.setAttribute('aria-label', 'Weapon on the bench. Click a part to look at it and pick its slot, drag or use the arrow keys to turn the gun, scroll or use plus and minus to zoom, Home for the whole gun.');
  el.onkeydown = efcB3Key;
  el.replaceChildren(S.r.domElement, S.cap, S.whole);
  cancelAnimationFrame(S.raf); S.raf = requestAnimationFrame(efcB3Frame);
  return true;
}
function efcB3Stop() {
  const S = EFC_B3; cancelAnimationFrame(S.raf); S.el = null; S.onPick = null; S.drag = null; S.move = null; S.slot = null; S.slides = [];
  if (S.gun) { S.pivot.remove(S.gun); S.gun = null; S.info = null; S.key = ''; }
}
efcProvide('bench3d:mount', efcB3Mount);
efcProvide('bench3d:show', efcB3Show);
efcProvide('bench3d:stop', efcB3Stop);
