// The island view: Partisan's HD-2D campaign map renderer (map/map-runtime.js) ported for LoYa, driven by the campaign through sync().
import * as T from 'three';
import {bakeHeights, sample, REGIONS, region, regionAt, reach} from './geo.js';
import {buildTerrain} from './view-terrain.js';
import {buildWater} from './view-water.js';
import {buildProps} from './view-props.js';
import {createHD2D} from './view-hd2d.js';
import {createDaylight} from './view-daylight.js';
import {createRenderBudget} from './view-render-budget.js';
import {pickGround} from './view-picking.js';
import {createSightRings} from './view-sight-rings.js';
import {createSpriteLayer} from './view-sprites.js';
import {createParties} from './view-parties.js';
import {createAftermath} from './view-aftermath.js';
import {campaignAmbience} from './view-ambience.js';
import {createCampaignCamera} from './view-camera.js';
import {createLabels} from './view-labels.js';

const SPRITE_LIGHT = new T.Color(0xf4e6cf);
const KIND = {ambush: 'wreck', raid: 'raid', freed: 'freed'};

/** Mount the island in stageEl (canvas) and labelsEl (DOM labels). Options: {reducedMotion, ambience = true}. */
export async function mountIslandView(stageEl, labelsEl, {reducedMotion = false, ambience: withAmbience = true} = {}) {
  // ---------- renderer, scene, light (Partisan's HD-2D settings) ----------
  const renderer = new T.WebGLRenderer({antialias: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  stageEl.prepend(renderer.domElement);
  const scene = new T.Scene();
  const HAZE = new T.Color('#b9cfe2');
  scene.background = HAZE.clone();
  scene.fog = new T.Fog(HAZE, 300, 1400);
  const camera = new T.PerspectiveCamera(28, 1, 1, 4000); // HD-2D: a longer lens, flatter, more diorama
  const sunDir = new T.Vector3(0.55, 0.75, 0.35).normalize();
  const sun = new T.DirectionalLight('#ffe0b0', 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(1024);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.4;
  const hemi = new T.HemisphereLight('#bcd6f0', '#6b5a3e', 1.1);
  scene.add(sun, sun.target, hemi);
  const daylightAt = createDaylight({scene, sun, hemi, renderer});

  // ---------- the world ----------
  const field = bakeHeights();
  const terrain = buildTerrain(field, {anisotropy: renderer.capabilities.getMaxAnisotropy()});
  const water = buildWater(field, sunDir);
  const props = buildProps(field);
  scene.add(terrain.mesh, water.mesh, props.group);
  const rings = createSightRings({scene, field});
  const labels = createLabels({labelsEl, field});
  const sprites = await createSpriteLayer({ground: (x, z) => sample(field, x, z)});
  const parties = createParties({scene, field, sprites, labelsEl, reducedMotion});
  const aftermath = createAftermath({scene, field, reduceMotion: reducedMotion});
  const hd2d = createHD2D(renderer);
  const ambience = withAmbience ? campaignAmbience() : null;

  let renderDirty = true;
  const dirty = () => (renderDirty = true);
  const rig = createCampaignCamera({camera, field, stageEl, reducedMotion, onChange: dirty});
  const {cam} = rig;
  cam.d = cam.td *= Math.max(1, 16 / 9 / (stageEl.clientWidth / Math.max(1, stageEl.clientHeight))); // the whole island in narrower windows too

  // ---------- light and shadow follow the view ----------
  let shadowSpan = 0;
  function placeShadow() {
    const gy = Math.max(0, sample(field, cam.x, cam.z));
    const span = Math.min(260, cam.d * 1.3);
    sun.target.position.set(cam.x, gy, cam.z);
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 400);
    if (Math.abs(span - shadowSpan) > 0.01) {
      Object.assign(sun.shadow.camera, {left: -span, right: span, top: span, bottom: -span, near: 100, far: 800});
      sun.shadow.camera.updateProjectionMatrix();
      shadowSpan = span;
    }
  }

  const resize = () => {
    renderDirty = true;
    const w = stageEl.clientWidth,
      h = stageEl.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25, Math.sqrt(1200000 / (w * h))));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(stageEl);
  resize();

  // ---------- loop (with Partisan's render budget) ----------
  const clock = new T.Clock();
  const needsFrame = createRenderBudget();
  let worldT = 0,
    shadowAt = 0;
  renderer.setAnimationLoop(() => {
    const elapsed = clock.getDelta();
    if (document.hidden) return void ambience?.update(0, {active: false});
    const frameStart = performance.now();
    const real = Math.min(elapsed, 0.1);
    worldT += real;
    rig.keyPan(real);
    parties.update(real);
    ambience?.update(real, {moving: parties.moving});
    const animating = !reducedMotion; // flags, smoke, water and clouds move unless motion is reduced
    if (!needsFrame(frameStart, {active: parties.moving || animating, cameraMoving: rig.moving(), dirty: renderDirty})) return;
    renderDirty = false;
    rig.place(real);
    camera.updateMatrixWorld();
    // haze and the political colours deepen as the camera climbs (a floor keeps ownership readable up close)
    scene.fog.near = cam.d * 1.6;
    scene.fog.far = cam.d * 6 + 500;
    terrain.uniforms.uPolitical.value = Math.max(0.55, T.MathUtils.smoothstep(cam.d, 90, 380));
    terrain.uniforms.uWash.value = 0.04 + 0.12 * T.MathUtils.smoothstep(cam.d, 200, 700);
    const t = reducedMotion ? 0 : worldT;
    terrain.uniforms.uTime.value = t;
    water.uniforms.uTime.value = t;
    props.update(reducedMotion ? 0 : real, t, camera);
    aftermath.update(t);
    sprites.update(camera, t);
    labels.place(camera, stageEl.clientWidth, stageEl.clientHeight, parties.plates);
    if (frameStart - shadowAt >= 100) {
      placeShadow();
      renderer.shadowMap.needsUpdate = true;
      shadowAt = frameStart;
    }
    hd2d.render(scene, camera, t);
  });

  // ---------- the API ----------
  const state = {owners: {}, control: {}, op: {}, hover: null, selected: null, marks: [], extra: []};
  const index = id => (id ? REGIONS.findIndex(r => r.id === id) : -1);
  function highlight() {
    terrain.uniforms.uHover.value = index(state.hover);
    terrain.uniforms.uSelected.value = index(state.selected);
    for (const [ring, id, color] of [
      ['hover', state.hover, '#fff6dc'],
      ['selected', state.selected, '#f3c64a'],
    ]) {
      if (!id || (ring === 'hover' && id === state.selected)) rings.hide(ring);
      else rings.show(ring, region(id).x, region(id).z, reach(region(id)) + 12, color);
    }
    labels.sync(state);
    renderDirty = true;
  }
  function syncMarks() {
    const all = [...state.marks, ...state.extra];
    const seen = new Map();
    const list = [];
    for (const m of all) {
      const r = region(m.region);
      const kind = KIND[m.kind];
      if (!r || !kind) continue;
      const n = seen.get(m.region) || 0;
      seen.set(m.region, n + 1);
      // wrecks lie out on a road, a raid's scorch by the seat, a freed seat smokes over its centre
      const link = region(r.links[n % r.links.length]);
      const out = kind === 'wreck' ? reach(r) + 22 : kind === 'raid' ? reach(r) * 0.6 : 0;
      const d = Math.hypot(link.x - r.x, link.z - r.z) || 1;
      list.push({key: `${m.region}:${m.kind}:${n}`, kind, x: r.x + ((link.x - r.x) / d) * out, z: r.z + ((link.z - r.z) / d) * out});
    }
    aftermath.sync(list);
    renderDirty = true;
  }
  let queue = Promise.resolve();
  const view = {
    /** Recolour ownership, place the band, the columns and the aftermath from the campaign object. */
    sync(c) {
      queue = queue.then(async () => {
        state.owners = {};
        state.control = {};
        state.op = {};
        for (const r of REGIONS) {
          const s = c.regions?.[r.id] || {};
          state.owners[r.id] = s.owner === 'resistance' ? 'resistance' : 'occupier';
          state.control[r.id] = s.control ?? (state.owners[r.id] === 'resistance' ? 100 : 0);
          props.setOwner(r.id, state.owners[r.id]);
        }
        // an operation can be launched against an Occupier region on a road from a free one (or as c.regions[id].op says)
        for (const r of REGIONS) {
          const own = c.regions?.[r.id]?.op;
          state.op[r.id] = typeof own === 'boolean' ? own : state.owners[r.id] === 'occupier' && r.ops.length > 0 && r.links.some(l => state.owners[l] === 'resistance');
        }
        terrain.paint(state.owners);
        labels.sync(state);
        state.marks = c.marks || [];
        syncMarks();
        await parties.placePickets(state.owners);
        if (!parties.moving) await parties.placeBand(c.band || null);
        await parties.syncColumns(c.columns || []);
        renderDirty = true;
      });
      return queue;
    },
    /** The region under a screen point, or null over the sea. */
    pick(clientX, clientY) {
      const r = renderer.domElement.getBoundingClientRect();
      const ray = new T.Raycaster();
      ray.setFromCamera(new T.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1), camera);
      const hit = pickGround(field, ray.ray);
      if (!hit || hit.point.y < 0.2) return null;
      return regionAt(hit.point.x, hit.point.z)?.id ?? null;
    },
    setHover(id) {
      if (state.hover === id) return;
      state.hover = id || null;
      highlight();
    },
    setSelected(id) {
      state.selected = id || null;
      highlight();
    },
    /** Fly the camera to a region (instant: jump). */
    focus(id, instant = false) {
      const r = region(id);
      if (r) rig.focus(r.x, r.z + 10, cam.td > 300 ? 230 : null, instant);
    },
    moveBand: (fromId, toId) => parties.moveBand(fromId, toId).then(dirty),
    moveColumns: moves => parties.moveColumns(moves).then(dirty),
    /** Leave a mark on a region: 'ambush' (wrecks), 'raid' (scorch and smoke) or 'freed' (smoke). */
    mark(regionId, kind) {
      state.extra.push({region: regionId, kind});
      syncMarks();
    },
    /** Night (the Partisan daylight at 00:00) or noon. */
    setNight(on) {
      daylightAt(on ? 0 : 12);
      const k = on ? 0.5 : 1;
      for (const c of sprites.cards) for (const m of c.members) m.mesh.material.color.copy(SPRITE_LIGHT).multiplyScalar(k);
      renderDirty = true;
    },
    ambience,
    debug: {scene, camera, cam, renderer, field},
    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      rig.dispose();
      ambience?.dispose();
      labels.dispose();
      labelsEl.querySelectorAll('.isl-plate').forEach(el => el.remove());
      scene.traverse(o => {
        o.geometry?.dispose();
        for (const m of [o.material].flat()) m?.dispose?.();
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
  highlight();
  return view;
}
