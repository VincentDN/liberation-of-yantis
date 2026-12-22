// LoYa: the campaign map's people as Claudov's soldier bodies instead of Partisan's sprite cards (map/sprite-parties.js, whose
// RimWorld-style placeholder art must never ship). Same contract as createSpriteLayer: {makers: {figure}, update(camera, t), dress}.
// Bodies baked to GLB by tools/dev/island/bake-soldiers.mjs, as they are in the raids (W62): every default look of the militia, and four
// kinds of occupier with their red bands; without normals, so three.js shades every facet flat. They are animated with Claudov's motion: the engine's procedural idle and walk baked in the GLB, or, on a deploy that
// opened the sealed clips, the engine's clip-driven walk from soldier-motion.json. Carried over from the v1 island lane (view-soldiers.js).
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {bodyFor, common, lookBase, savedLooks} from './rebel-looks.js';

const PERSON = 8; // map units: a person's height on the map (token scale; Partisan's sprite cards were 9 high)
const SCALE = PERSON / 1.8; // the baked body is in metres
const MODELS = {partisan: 'rebel-militia.glb', army: 'occupier.glb'};
const MOTION_KIND = {partisan: 'rebel', army: 'occupier'};
const FADE = 0.25; // s, idle <-> walk
const loader = new GLTFLoader();
const url = f => new URL(import.meta.resolve(`pp/assets/models/${f}`)).href;

/** The clip-driven walk baked on deploy (soldier-motion.json), as an AnimationClip on the GLB's bone names; null when it is procedural. */
function walkFromMotion(m, names, name = 'walk') {
  if (!m?.frames?.length) return null;
  const n = m.frames.length,
    times = Float32Array.from(m.frames, (_, i) => (i === n - 1 ? m.end : i / m.fps));
  const tracks = [];
  names.forEach((name, b) => {
    const P = new Float32Array(n * 3),
      Q = new Float32Array(n * 4),
      S = new Float32Array(n * 3);
    let scaled = false;
    m.frames.forEach((f, i) => {
      const v = f[b];
      P.set(v.slice(0, 3), i * 3);
      Q.set(v.slice(3, 7), i * 4);
      S.fill(v[7], i * 3, i * 3 + 3);
      scaled ||= Math.abs(v[7] - 1) > 1e-3;
    });
    tracks.push(new T.VectorKeyframeTrack(`${name}.position`, times, P), new T.QuaternionKeyframeTrack(`${name}.quaternion`, times, Q));
    if (scaled) tracks.push(new T.VectorKeyframeTrack(`${name}.scale`, times, S));
  });
  return new T.AnimationClip(name, m.end, tracks);
}

/** Loads both soldiers and the motion file once; {partisan, army}: {scene, clips: {idle, walk}, bodies: [the skinned meshes, one per look]}. */
let kit = null;
function loadKit() {
  kit ||= (async () => {
    const motion = await fetch(url('soldier-motion.json'))
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null);
    const out = {};
    for (const side of Object.keys(MODELS)) {
      const gltf = await loader.loadAsync(url(MODELS[side]));
      const clips = Object.fromEntries(gltf.animations.map(a => [a.name, a]));
      const root = gltf.scene.children[0];
      const names = root.children.filter(o => o.isBone).map(o => o.name);
      const walk = motion?.source === 'clips' ? walkFromMotion(motion[MOTION_KIND[side]]?.walk, names) : null;
      if (walk) clips.walk = walk;
      const idle = motion?.source === 'clips' ? walkFromMotion(motion[MOTION_KIND[side]]?.idle, names, 'idle') : null;
      if (idle) clips.idle = idle; // the pack's idle, as the Wardens stand in raids (LoYa 9 Dec)
      const bandTint = new T.Color('#245b51'); // dyed-cloth green in the #1a6b5e flag-green family
      gltf.scene.traverse(o => {
        if (o.isMesh) {
          o.castShadow = true;
          o.frustumCulled = false; // skinned: the bind-pose bounds do not follow the bones
          if (side === 'partisan') {
            if (o.material) o.material.emissiveIntensity = 0;
            const c = o.geometry?.attributes?.color;
            if (c) {
              for (let i = 0; i < c.count; i++) {
                const r = c.getX(i), g = c.getY(i), b = c.getZ(i);
                if (g > 0.18 && g > r * 1.5 && g > b * 2.2) {
                  const s = Math.min(1, g / 0.54);
                  c.setXYZ(i, bandTint.r * s, bandTint.g * s, bandTint.b * s);
                }
              }
              c.needsUpdate = true;
            }
          }
        }
      });
      out[side] = {scene: gltf.scene, clips, bodies: root.children.filter(o => o.isSkinnedMesh), source: walk ? 'clips' : 'procedural'};
    }
    return out;
  })();
  return kit;
}

/**
 * ground(x, z): terrain height. Returns {makers: {figure}, update, dress, source}: figure({side, crowd, from}) -> {root} places `crowd` soldiers in a
 * loose wedge behind the first, facing the root's +z; update(dt) walks them while their root moves, idles them otherwise. `from`: the settlement a
 * rebel on their own is from: dressed as who comes from there, or as one of the founders.
 */
export async function createSpriteLayer({ground = null, reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches} = {}) {
  const K = await loadKit();
  const figures = []; // {root, members: [{holder, mixer, idle, walk}], last, moving}
  let n = 0,
    army = 0;

  async function figure({side = 'partisan', crowd = 1, from = null} = {}) {
    const k = K[side] || K.army;
    const root = new T.Group();
    const members = [];
    for (let i = 0; i < crowd; i++) {
      const id = n++;
      const body = clone(k.scene);
      const men = common(k.bodies);
      let look = men[(side === 'partisan' ? i : army++) % men.length].name; // a patrol's men differ
      if (from) look = bodyFor(k.bodies, {base: k.bodies.some(o => o.name === `from-${from}`) ? `from-${from}` : lookBase(from)});
      body.traverse(o => o.isSkinnedMesh && (o.visible = o.name === look));
      body.scale.setScalar(SCALE);
      body.rotation.y = Math.PI; // the engine's soldier faces -z; a party faces +z
      const holder = new T.Group();
      holder.position.set(i ? -3.2 * Math.ceil(i / 2) : 0, 0, i ? (i % 2 ? 4.2 : -4.2) : 0);
      holder.add(body);
      root.add(holder);
      const mixer = new T.AnimationMixer(body);
      const idle = mixer.clipAction(k.clips.idle),
        walk = mixer.clipAction(k.clips.walk);
      idle.play();
      walk.play();
      walk.setEffectiveWeight(0);
      // each one on its own beat
      idle.time = (id * 1.37) % k.clips.idle.duration;
      walk.time = (id * 0.29) % k.clips.walk.duration;
      mixer.update(0);
      members.push({holder, mixer, idle, walk, w: 0});
    }
    figures.push({root, members, last: null, moving: 0});
    return {root, update() {}}; // the layer's update() animates every figure
  }

  const at = new T.Vector3();
  let lastT = null;
  /** Every frame (camera, world seconds): walk or idle by how the root moves, step the clips, keep each soldier on its own patch of ground. */
  function update(camera, t) {
    const dt = lastT === null ? 0 : T.MathUtils.clamp(t - lastT, 0, 0.1);
    lastT = t;
    for (const f of figures) {
      if (!f.root.visible || !f.root.parent) continue;
      f.root.updateMatrixWorld();
      const pos = f.root.getWorldPosition(at);
      const moved = f.last ? Math.hypot(pos.x - f.last.x, pos.z - f.last.z) : 0;
      f.last = {x: pos.x, z: pos.z};
      const target = moved > 0.01 ? 1 : 0;
      for (const m of f.members) {
        m.w = reducedMotion ? target : T.MathUtils.clamp(m.w + Math.sign(target - m.w) * (dt / FADE), 0, 1);
        m.walk.setEffectiveWeight(m.w);
        m.idle.setEffectiveWeight(1 - m.w);
        m.mixer.update(reducedMotion ? 0 : dt);
        if (ground) {
          m.holder.position.y = 0;
          m.holder.getWorldPosition(at);
          m.holder.position.y = ground(at.x, at.z) - f.root.position.y;
        }
      }
    }
  }
  /** The band looks as its first fighters do in a raid: what the player dressed them in, or their own first clothes. people: [{id, look}] */
  function dress(root, people) {
    const f = figures.find(x => x.root === root);
    if (!f) return;
    const looks = savedLooks();
    f.members.forEach((m, i) => {
      const p = people[i];
      if (!p) return;
      const look = bodyFor(K.partisan.bodies, {id: String(p.id), base: lookBase(String(p.id)), look: looks[p.id] || p.look});
      m.holder.traverse(o => o.isSkinnedMesh && (o.visible = o.name === look));
    });
  }
  return {makers: {figure}, update, dress, source: K.partisan.source};
}
