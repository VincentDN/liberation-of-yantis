// LoYa (card S9): the campaign's end screen. Victorious rebels stand on and around a captured Occupier vehicle on a dry hillside,
// loosely after Vincent's Antistasi finale group shot: a low, wide camera, some aiming, some kneeling, one scanning the sky,
// two up on the vehicle. Own three.js scene over the map (the map renderer pauses behind it). Bodies are Claudov's militia rebel baked
// with the end-screen pose clips (tools/dev/island/bake-soldiers.mjs, pose-*); the vehicle is the APC when the mission maps lane ships
// one (APC_FILE), else Claudov's army truck. The thank-you text is core's (S8 credits line); the buttons go to the menu or back to the map.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {rememberFocus} from 'pp/shared/modal.js';

const url = f => new URL(import.meta.resolve(`pp/assets/models/${f}`)).href;
const APC_FILE = 'vehicles/occupier-apc.glb', // the missions lane's APC (tools/dev/island/bake-apc.mjs)
 
  TRUCK_FILE = 'vehicles/occupier-truck.glb';
const GROUND = new URL(import.meta.resolve('pp/assets/textures/terrain/dry_ground_rocks.jpg')).href;

/** Where each rebel stands (metres, the vehicle at the origin, its nose toward +x), its facing (radians) and its pose clip. */
const CAST = [
  {x: -3.6, z: 3.6, yaw: 0.9, pose: 'kneelAim', look: 0}, // front left, kneeling, covering the flank
  {x: -1.9, z: 2.4, yaw: -0.35, pose: 'aim', look: 1},
  {x: 0.0, z: 4.4, yaw: 0.1, pose: 'stand', look: 2}, // front and centre
  {x: 1.6, z: 3.0, yaw: -0.2, pose: 'kneel', look: 0},
  {x: 3.4, z: 1.9, yaw: -1.1, pose: 'aim', look: 1},
  {x: 4.9, z: 3.3, yaw: -0.7, pose: 'kneelAim', look: 2},
  {x: 5.6, z: 0.4, yaw: -1.4, pose: 'sky', look: 0}, // scanning for fast movers
  {x: -2.2, z: 0.1, yaw: 0.2, pose: 'stand', look: 1, top: true}, // up on the rear deck
  {x: 0.5, z: -0.1, yaw: 0.6, pose: 'sky', look: 0, top: true}, // on the turret
];

let open = null;

export async function showEnd({onBack = () => {}} = {}) {
  if (open) return open;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const restore = rememberFocus(() => document.querySelector('#stage'));
  const root = document.createElement('section');
  root.className = 'loya-end';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'loya-end-title');
  root.innerHTML = `<div class="loya-end-copy"><h2 id="loya-end-title">Yantis is free</h2>
    <p>Thank you for playing Liberation of Yantis.</p>
    <p class="loya-end-support">Built on Escape From Claudov and Partisan Project.</p>
    <nav><button type="button" class="loya-end-map">Back to the island</button><a class="loya-end-menu" href="index.html">Main menu</a></nav></div>`;
  document.body.append(root);

  const renderer = new T.WebGLRenderer({antialias: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  root.prepend(renderer.domElement);
  const scene = new T.Scene();
  const SKY = new T.Color('#c4d2d6');
  scene.background = SKY;
  scene.fog = new T.Fog(SKY, 30, 140);
  const camera = new T.PerspectiveCamera(38, 1, 0.1, 400);
  const sun = new T.DirectionalLight('#ffe2b8', 3.2);
  sun.position.set(-14, 22, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(2048);
  Object.assign(sun.shadow.camera, {left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 80});
  sun.shadow.bias = -0.0004;
  scene.add(sun, new T.HemisphereLight('#d6dfe0', '#6b5a3e', 1.2));

  // the hillside: the island's dry ground, gently rolling, with low rock ridges behind
  const tex = new T.TextureLoader().load(GROUND);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(18, 18);
  tex.colorSpace = T.SRGBColorSpace;
  const g = new T.PlaneGeometry(240, 240, 80, 80);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      r = Math.hypot(x, z);
    p.setY(i, r < 12 ? 0 : (Math.sin(x * 0.07) + Math.cos(z * 0.05)) * 0.8 * Math.min(1, (r - 12) / 30) - (z > 0 ? 0 : -z * 0.06));
  }
  g.computeVertexNormals();
  const ground = new T.Mesh(g, new T.MeshStandardMaterial({map: tex, color: '#c9c2a2', roughness: 1}));
  ground.receiveShadow = true;
  scene.add(ground);
  const rockMat = new T.MeshStandardMaterial({color: '#9a8f80', roughness: 1, flatShading: true});
  for (let i = 0; i < 16; i++) {
    const r = new T.Mesh(new T.DodecahedronGeometry(2.2 + ((i * 7) % 4) * 0.6, 0), rockMat);
    r.position.set(-60 + i * 7.5, 0.6 + (i % 3) * 0.5, -48 - ((i * 13) % 11));
    r.scale.set(2.2, 0.7 + (i % 2) * 0.35, 1.4);
    r.rotation.y = i;
    r.castShadow = true;
    scene.add(r);
  }

  const loader = new GLTFLoader();
  const load = f => loader.loadAsync(url(f));
  let apc = null;
  const [kit, vehicle] = await Promise.all([
    load('rebel-militia.glb'),
    (APC_FILE ? load(APC_FILE).then(g => (apc = g)) : Promise.reject()).catch(() => load(TRUCK_FILE)),
  ]);

  // the captured vehicle, 7.5 m long, nose to +x, a quarter turned toward the camera
  const v = vehicle.scene;
  v.traverse(o => o.isMesh && ((o.castShadow = o.receiveShadow = true), (o.material.flatShading = true)));
  let box = new T.Box3().setFromObject(v);
  const size = box.getSize(new T.Vector3());
  // the truck carries its cab toward -z, the APC its nose toward +z: both end up nose to +x
  if (size.z > size.x) v.rotation.y = vehicle === apc ? Math.PI / 2 : -Math.PI / 2;
  v.updateMatrixWorld(true);
  box = new T.Box3().setFromObject(v);
  v.scale.multiplyScalar(7.5 / box.getSize(new T.Vector3()).x);
  v.updateMatrixWorld(true);
  box = new T.Box3().setFromObject(v);
  const c = box.getCenter(new T.Vector3());
  v.position.set(-c.x, -box.min.y, -c.z);
  const hold = new T.Group();
  hold.add(v);
  hold.rotation.y = -0.35;
  scene.add(hold);
  hold.updateMatrixWorld(true);
  // where the two on top stand: the vehicle's top surface under their spot
  const ray = new T.Raycaster(), down = new T.Vector3(0, -1, 0);
  const standOn = p => (ray.set(p.clone().setY(20), down), ray.intersectObject(hold, true)[0]?.point.y ?? 0);

  // the seahorse flag, planted on the vehicle (YANTIS.md hook 15)
  const cloth = new T.PlaneGeometry(2.5, 1.54, 14, 4).translate(1.25, 0, 0),
    still = cloth.attributes.position.array.slice(),
    clothMap = new T.TextureLoader().load(new URL(import.meta.resolve('pp/assets/textures/yantis-flag.png')).href);
  clothMap.colorSpace = T.SRGBColorSpace;
  const flag = new T.Mesh(cloth, new T.MeshStandardMaterial({map: clothMap, side: T.DoubleSide, flatShading: true, roughness: 0.85}));
  const pole = new T.Mesh(new T.CylinderGeometry(0.035, 0.045, 3.6, 6), new T.MeshStandardMaterial({color: '#3a3a36'}));
  const foot = hold.localToWorld(new T.Vector3(-3.1, 0, -0.8));
  foot.y = standOn(foot);
  pole.position.copy(foot).setY(foot.y + 1.7);
  flag.position.copy(foot).setY(foot.y + 2.7);
  flag.castShadow = pole.castShadow = true;
  scene.add(pole, flag);
  const wave = t => {
    const p = cloth.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(still[i * 3] * 2.4 - t * 4) * 0.09 * still[i * 3]);
    p.needsUpdate = true;
  };

  const bandTint = new T.Color('#245b51'); // dyed-cloth green in the #1a6b5e flag-green family
  kit.scene.traverse(o => {
    if (!o.isMesh) return;
    if (o.material) o.material.emissiveIntensity = 0;
    const col = o.geometry?.attributes?.color;
    if (!col) return;
    for (let i = 0; i < col.count; i++) {
      const r = col.getX(i), g = col.getY(i), b = col.getZ(i);
      if (g > 0.18 && g > r * 1.5 && g > b * 2.2) {
        const s = Math.min(1, g / 0.54);
        col.setXYZ(i, bandTint.r * s, bandTint.g * s, bandTint.b * s);
      }
    }
    col.needsUpdate = true;
  });
  // the rebels: each a clone of the baked body, one look shown, its pose clip playing (breathing)
  const proto = kit.scene,
    clips = Object.fromEntries(kit.animations.map(a => [a.name, a])),
    looks = proto.children[0].children.filter(o => o.isSkinnedMesh).map(o => o.name);
  const mixers = [];
  CAST.forEach((s, i) => {
    const body = clone(proto);
    body.traverse(o => {
      if (o.isSkinnedMesh) o.visible = o.name === looks[s.look % looks.length];
      if (o.isMesh) (o.castShadow = true), (o.frustumCulled = false);
    });
    body.rotation.y = Math.PI + s.yaw; // the engine's soldier faces -z; yaw 0 faces the camera (+z)
    body.position.set(s.x, 0, s.z);
    if (s.top) hold.localToWorld(body.position.set(s.x, 0, s.z)), body.position.setY(standOn(body.position) - 0.02);
    scene.add(body);
    const mixer = new T.AnimationMixer(body);
    const a = mixer.clipAction(clips[`pose-${s.pose}`] || clips.idle);
    a.play();
    a.time = (i * 0.37) % a.getClip().duration;
    mixer.update(0);
    mixers.push(mixer);
  });

  // camera: low and wide, a little left of centre, like a group photo taken from the grass
  const aim = new T.Vector3(0.6, 1.7, 0.8);
  const resize = () => {
    const w = root.clientWidth,
      h = root.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = w / h < 1.5 ? 46 : 38;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(root);
  resize();
  const clock = new T.Clock();
  let raf = 0,
    t = 0;
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.1);
    t += reduce ? 0 : dt;
    for (const m of mixers) m.update(reduce ? 0 : dt);
    wave(t);
    const k = reduce ? 1 : Math.min(1, t / 6); // a slow push-in over six seconds
    const e = 1 - (1 - k) ** 3;
    camera.position.set(-1.2 + e * 0.6, 1.1, 15.5 - e * 3.2);
    camera.lookAt(aim);
    renderer.render(scene, camera);
  };
  frame();

  const close = () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    renderer.dispose();
    root.remove();
    open = null;
    restore();
    onBack();
  };
  root.querySelector('.loya-end-map').onclick = close;
  root.addEventListener('keydown', e => e.key === 'Escape' && close());
  root.querySelector('.loya-end-map').focus();
  open = {close, root};
  return open;
}
