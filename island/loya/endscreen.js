// LoYa (cards S9, W24): the last group shot. The band stands on and around a captured Occupier vehicle above a freed Yantov, loosely after
// Vincent's Antistasi finale group shot: a low, wide camera, some aiming, some kneeling, one scanning the sky, some up on the vehicle.
// Everybody has a place in the picture, and the place of somebody who died for good stays empty: nobody else is moved into it. Where their
// gun came home (band.fallen `gun`), the gun stands there. Own three.js scene over the map (the map renderer pauses behind it). Bodies are the
// game's own rebels in their default looks (tools/dev/island/bake-soldiers.mjs --ending), the one nearest to what each fighter wears.
// This file only builds the picture: who is in it, the names, the song and the buttons are ending.js.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

const url = f => new URL(import.meta.resolve(`pp/assets/models/${f}`)).href;
const APC_FILE = 'vehicles/occupier-apc.glb', // the missions lane's APC (tools/dev/island/bake-apc.mjs)
 
  TRUCK_FILE = 'vehicles/occupier-truck.glb';
const GROUND = new URL(import.meta.resolve('pp/assets/textures/terrain/dry_ground_rocks.jpg')).href;

/**
 * The places in the picture (metres, the vehicle at the origin, its nose toward +x), facing (radians) and pose clip, in the order they are
 * given out: the Lead rebel and the seven founders always have the same eight, then whoever joined, first to last. So a loss leaves a hole.
 */
const PLACES = [
  {x: 0.0, z: 4.7, yaw: 0.08, pose: 'stand'}, // the Lead rebel, front and centre
  {x: -1.45, z: 3.9, yaw: 0.12, pose: 'stand'},
  {x: 1.45, z: 3.9, yaw: -0.1, pose: 'stand'},
  {x: -2.9, z: 4.5, yaw: 0.35, pose: 'kneel'},
  {x: 2.9, z: 4.5, yaw: -0.3, pose: 'kneel'},
  {x: -1.0, z: -0.1, yaw: 0.2, pose: 'stand', top: true}, // up on the rear deck
  {x: 0.6, z: -0.1, yaw: 0.5, pose: 'sky', top: true}, // on the turret, watching for fast movers
  {x: 4.3, z: 3.6, yaw: 0.95, pose: 'aim'}, // covering the flank
  {x: -4.3, z: 3.5, yaw: -0.95, pose: 'aim'},
  {x: 5.6, z: 4.4, yaw: 0.7, pose: 'kneelAim'},
  {x: -5.6, z: 4.4, yaw: -0.7, pose: 'kneelAim'},
  {x: -2.3, z: 0.0, yaw: -0.15, pose: 'stand', top: true},
  {x: 5.7, z: 2.2, yaw: -0.3, pose: 'stand'},
  {x: -5.6, z: 2.1, yaw: 0.25, pose: 'stand'},
  {x: 2.75, z: 0.75, yaw: -0.4, pose: 'kneel', top: true},
  {x: -0.75, z: 2.7, yaw: 0.0, pose: 'stand'},
  {x: 0.75, z: 2.7, yaw: 0.0, pose: 'stand'},
  {x: -2.25, z: 2.6, yaw: 0.2, pose: 'stand'},
  {x: 2.25, z: 2.5, yaw: -0.2, pose: 'stand'},
  {x: 7.0, z: 3.2, yaw: 1.0, pose: 'aim'},
  {x: -7.0, z: 3.1, yaw: -1.0, pose: 'aim'},
  {x: 8.9, z: 0.9, yaw: -0.3, pose: 'sky'},
  {x: -8.9, z: 0.7, yaw: 0.3, pose: 'stand'},
  {x: 9.3, z: 2.2, yaw: -0.4, pose: 'stand'},
  {x: -9.3, z: 2.1, yaw: 0.4, pose: 'stand'},
];
export const SHOT_PLACES = PLACES.length;
const WEIGHT = {hat: 4, shirt: 4, neck: 2, rig: 2, backpack: 2, pants: 1, bandana: 1};
const GREEN = new T.Color('#1a6b5e');

/**
 * Builds the picture into `root` for `people`: [{id, name, look, dead, gun}] in the order of PLACES (more than SHOT_PLACES are left out).
 * Returns {start, spots, dispose}: start() begins the slow push-in; spots() gives every person's feet on the screen, [{person, x, y}] in CSS pixels.
 */
export async function groupShot(root, people) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new T.WebGLRenderer({antialias: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  root.prepend(renderer.domElement);
  const scene = new T.Scene();
  const HAZE = new T.Color('#e9cfa6'); // a clear early morning
  scene.fog = new T.Fog(HAZE, 45, 330);
  scene.add(skyDome(HAZE), farShore());
  const camera = new T.PerspectiveCamera(38, 1, 0.1, 400);
  const sun = new T.DirectionalLight('#ffdcae', 3.6);
  sun.position.set(-16, 13, 17);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(2048);
  Object.assign(sun.shadow.camera, {left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 80});
  sun.shadow.bias = -0.0004;
  scene.add(sun, new T.HemisphereLight('#dbe6ee', '#8a7650', 1.9));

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
    p.setY(i, r < 12 ? 0 : (Math.sin(x * 0.07) + Math.cos(z * 0.05)) * 0.8 * Math.min(1, (r - 12) / 30) - (z > -9 ? 0 : (-z - 9) * 0.17));
  }
  g.computeVertexNormals();
  const ground = new T.Mesh(g, new T.MeshStandardMaterial({map: tex, color: '#fff0c8', roughness: 1}));
  ground.receiveShadow = true;
  scene.add(ground);
  scene.add(...meadow());

  const loader = new GLTFLoader();
  const load = f => loader.loadAsync(url(f));
  let apc = null;
  const [kit, vehicle] = await Promise.all([
    load('ending-band.glb'),
    (APC_FILE ? load(APC_FILE).then(g => (apc = g)) : Promise.reject()).catch(() => load(TRUCK_FILE)),
  ]);

  // the captured vehicle, 7.5 m long, nose to +x, a quarter turned toward the camera
  const v = vehicle.scene;
  v.traverse(o => o.isMesh && ((o.castShadow = o.receiveShadow = true), (o.material.flatShading = true)));
  // it is ours now: the occupier's red bands are painted over in the flag's green
  v.traverse(o => {
    const col = o.isMesh && vehicle === apc && o.geometry.attributes.color;
    if (!col) return;
    for (let i = 0; i < col.count; i++) if (col.getX(i) > 0.15 && col.getX(i) > col.getY(i) * 3) col.setXYZ(i, GREEN.r, GREEN.g, GREEN.b);
    col.needsUpdate = true;
  });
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

  // the band: each a clone of the baked rebels with one look shown, its pose clip playing (breathing)
  const proto = kit.scene,
    clips = Object.fromEntries(kit.animations.map(a => [a.name, a])),
    looks = [];
  proto.traverse(o => o.isSkinnedMesh && looks.push(o));
  const like = (a, b) => Object.keys(WEIGHT).reduce((n, k) => n + (a?.[k] === b?.[k] ? WEIGHT[k] : 0), 0),
    bodyFor = p => looks.reduce((best, o) => (like(o.userData.look, p.look) > like(best.userData.look, p.look) ? o : best), looks.find(o => o.name === p.base) || looks[0]).name;
  // the bands on their arms in the flag's green (the game's own are bright, to be told apart in a fight)
  for (const o of looks) {
    const col = o.geometry.attributes.color;
    for (let i = 0; i < col.count; i++) if (col.getY(i) > 0.35 && col.getY(i) > col.getX(i) * 1.6 && col.getY(i) > col.getZ(i) * 1.6) col.setXYZ(i, GREEN.r * 1.3, GREEN.g * 1.3, GREEN.b * 1.3);
  }
  const gun = rifleOf(looks[0]);
  const mixers = [],
    cast = [];
  people.slice(0, PLACES.length).forEach((person, i) => {
    const s = PLACES[i],
      at = new T.Vector3(s.x, 0, s.z);
    if (s.top) hold.localToWorld(at), at.setY(standOn(at) - 0.02);
    cast.push({person, at});
    if (person.dead) {
      if (person.gun) {
        const g = new T.Mesh(gun, looks[0].material); // stood in the ground by its muzzle
        g.position.copy(at);
        g.rotation.set(0, s.yaw + Math.PI / 2 - 0.35, 0.1 - (i % 3) * 0.1, 'ZYX'); // its side to the camera
        g.castShadow = true;
        scene.add(g);
      }
      return;
    }
    const body = clone(proto),
      show = bodyFor(person);
    body.traverse(o => {
      if (o.isSkinnedMesh) o.visible = o.name === show;
      if (o.isMesh) (o.castShadow = true), (o.receiveShadow = true), (o.frustumCulled = false);
    });
    body.rotation.y = Math.PI + s.yaw; // the engine's soldier faces -z; yaw 0 faces the camera (+z)
    body.position.copy(at);
    scene.add(body);
    const mixer = new T.AnimationMixer(body);
    const a = mixer.clipAction(clips[`pose-${s.pose}`]);
    a.play();
    a.time = (i * 0.37) % a.getClip().duration;
    mixer.update(0);
    mixers.push(mixer);
  });

  // camera: low and wide, like a group photo taken from the grass; a crowd needs a step back
  let near = 13.8; // where the push-in ends
  const aim = new T.Vector3(0, 1.05, 0.8);
  const resize = () => {
    const w = root.clientWidth || 1,
      h = root.clientHeight || 1;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = w / h < 1.5 ? 46 : 38;
    camera.updateProjectionMatrix();
    const half = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
    near = Math.max(13.8, ...cast.map(c => c.at.z + (Math.abs(c.at.x) + 1.1) / half));
  };
  const ro = new ResizeObserver(resize);
  ro.observe(root);
  resize();
  const clock = new T.Clock();
  let raf = 0,
    t = 0,
    from = Infinity; // when the push-in began
  const pose = k => {
    const e = 1 - (1 - k) ** 3; // a slow push-in over nine seconds
    camera.position.set(-1.0 + e * 0.7, 1.35, near + 2.6 * (1 - e));
    camera.lookAt(aim);
    camera.updateMatrixWorld();
  };
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.1);
    t += reduce ? 0 : dt;
    for (const m of mixers) m.update(reduce ? 0 : dt);
    wave(t);
    pose(reduce ? 1 : Math.min(1, Math.max(0, (t - from) / 9)));
    renderer.render(scene, camera);
  };
  pose(reduce ? 1 : 0);
  wave(0);
  renderer.render(scene, camera); // (every shader is ready before the picture is uncovered)

  const p3 = new T.Vector3();
  return {
    start: () => ((from = t), clock.getDelta(), raf || frame()),
    /** Where the feet are once the camera has settled. */
    spots: () => {
      const keep = camera.position.clone();
      pose(1);
      const out = cast.map(c => (p3.copy(c.at).project(camera), {person: c.person, x: ((p3.x + 1) / 2) * root.clientWidth, y: ((1 - p3.y) / 2) * root.clientHeight}));
      camera.position.copy(keep);
      camera.lookAt(aim);
      return out;
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.traverse(o => (o.geometry?.dispose(), [].concat(o.material || []).forEach(m => (m.map?.dispose(), m.dispose()))));
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

/** The rifle every baked body carries (the vertices of its last bone), stood on its muzzle with the ground at 0. */
function rifleOf(mesh) {
  const A = mesh.geometry.attributes,
    idx = mesh.geometry.index,
    bone = mesh.skeleton.bones.findIndex(b => b.name === 'rifle'),
    map = new Map(),
    P = [],
    C = [],
    I = [];
  for (let i = 0; i < idx.count; i++) {
    const v = idx.getX(i);
    if (A.skinIndex.getX(v) !== bone) continue;
    if (!map.has(v)) {
      map.set(v, P.length / 3);
      P.push(A.position.getX(v), A.position.getY(v), A.position.getZ(v));
      C.push(A.color.getX(v), A.color.getY(v), A.color.getZ(v));
    }
    I.push(map.get(v));
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.rotateX(-Math.PI / 2); // the barrel points along -z: down
  g.computeBoundingBox();
  const b = g.boundingBox;
  g.translate(-(b.min.x + b.max.x) / 2, -b.min.y - 0.07, -(b.min.z + b.max.z) / 2);
  g.computeVertexNormals();
  return g;
}

/** A clear morning: blue above, the haze's warm light along the horizon. */
function skyDome(haze) {
  const g = new T.SphereGeometry(380, 24, 16),
    p = g.attributes.position,
    col = new Float32Array(p.count * 3),
    high = new T.Color('#5d93b8'),
    c = new T.Color();
  for (let i = 0; i < p.count; i++) c.copy(haze).lerp(high, Math.min(1, Math.max(0, p.getY(i) / 170)) ** 0.7).toArray(col, i * 3);
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  return new T.Mesh(g, new T.MeshBasicMaterial({vertexColors: true, side: T.BackSide, fog: false, toneMapped: false}));
}

/** Behind the band, below the hill: the bay, the ridges, and Yantov on its own hill with its dome (docs/loya/YANTIS.md). Flat, hazy, low poly. */
function farShore() {
  const far = new T.Group(),
    flat = color => new T.MeshStandardMaterial({color, roughness: 1, flatShading: true});
  const sea = new T.Mesh(new T.PlaneGeometry(900, 500).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({color: '#5f93a6', roughness: 0.35}));
  sea.position.set(0, -9, -270);
  far.add(sea);
  const ridge = (x, z, w, h, color, seed) => {
    const g = new T.PlaneGeometry(w, h, 26, 3),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / w + 0.5,
        v = p.getY(i) / h + 0.5,
        top = Math.sin(u * Math.PI) ** 0.8 * (0.62 + 0.24 * Math.sin(u * 9 + seed) + 0.14 * Math.sin(u * 23 + seed * 3));
      p.setXYZ(i, p.getX(i) + Math.sin(i * 7.3) * 1.5, v * top * h, (1 - v) * h * 0.9 + Math.sin(i * 3.1 + seed) * h * 0.06);
    }
    const m = new T.Mesh(g, flat(color));
    m.position.set(x, -10, z);
    far.add(m);
  };
  ridge(120, -300, 330, 78, '#7d8a80', 1);
  ridge(-190, -290, 280, 60, '#7f8c86', 4);
  ridge(75, -215, 210, 34, '#7e8a5c', 2.2);
  ridge(-60, -190, 170, 30, '#8a8f60', 5.5); // the city's hill
  // the city: stone houses under tile roofs climbing the hill, a dome and a bell tower above them
  const walls = [],
    roofs = [];
  let r = 7;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) {
    const a = rnd() * 2 - 1,
      row = rnd(),
      x = -60 + a * 52 * (1 - row * 0.55),
      y = -9 + row * 19 * (1 - a * a * 0.7),
      z = -160 - row * 22,
      w = 2.6 + rnd() * 2.6,
      h = 2.4 + rnd() * 2.6;
    walls.push([x, y + h / 2, z, w, h, 3]);
    roofs.push([x, y + h + 0.55, z, w * 1.1, 1.1, 3.3]);
  }
  const many = (geo, mat, L) => {
    const m = new T.InstancedMesh(geo, mat, L.length),
      M = new T.Matrix4();
    L.forEach(([x, y, z, w, h, d], i) => m.setMatrixAt(i, M.makeScale(w, h, d).setPosition(x, y, z)));
    far.add(m);
  };
  many(new T.BoxGeometry(1, 1, 1), flat('#e8d8b4'), walls);
  many(new T.CylinderGeometry(0.02, 0.707, 1, 4).rotateY(Math.PI / 4), flat('#b5643c'), roofs);
  const put = (g, c, x, y, z) => {
    const m = new T.Mesh(g, flat(c));
    m.position.set(x, y, z);
    far.add(m);
  };
  put(new T.BoxGeometry(15, 9, 10), '#efe2c2', -58, 13, -180);
  put(new T.CylinderGeometry(4.6, 4.8, 4, 12), '#efe2c2', -58, 19, -180);
  put(new T.SphereGeometry(4.9, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#4f7f74', -58, 21, -180);
  put(new T.CylinderGeometry(0.25, 0.25, 3, 5), '#c9a24a', -58, 27, -180);
  put(new T.BoxGeometry(3.4, 20, 3.4), '#e8d8b4', -46, 17, -179);
  put(new T.ConeGeometry(2.8, 4.4, 4).rotateY(Math.PI / 4), '#b5643c', -46, 29.2, -179);
  return far;
}

/** Dry grass and poppies on the hillside, a few stones; none where the band stands. */
function meadow() {
  let r = 11;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const M = new T.Matrix4(),
    Q = new T.Quaternion(),
    E = new T.Euler(),
    scatter = (geo, color, n, size, y) => {
      const m = new T.InstancedMesh(geo, new T.MeshStandardMaterial({color, roughness: 1, flatShading: true}), n);
      for (let i = 0; i < n; i++) {
        let x, z;
        do (x = (rnd() * 2 - 1) * 17), (z = -9 + rnd() * 21);
        while (Math.abs(x) < 7.5 && z > -2.5 && z < 5.4 && rnd() < 0.93);
        const k = size * (0.6 + rnd() * 0.8);
        M.compose(new T.Vector3(x, y * k, z), Q.setFromEuler(E.set((rnd() - 0.5) * 0.5, rnd() * 6.3, (rnd() - 0.5) * 0.5)), new T.Vector3(k, k, k));
        m.setMatrixAt(i, M);
      }
      m.receiveShadow = true;
      return m;
    };
  const blade = new T.ConeGeometry(0.09, 1, 3);
  return [
    scatter(blade, '#b3a566', 4200, 0.17, 0.4),
    scatter(blade, '#87924f', 2600, 0.15, 0.4),
    scatter(new T.IcosahedronGeometry(0.16, 0).scale(1, 0.7, 1), '#c4412e', 420, 0.2, 1.05),
    scatter(new T.DodecahedronGeometry(1, 0).scale(1, 0.6, 0.8), '#a79a83', 26, 0.13, 0.2),
  ];
}
