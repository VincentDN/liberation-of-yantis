// The island's roads, sky and sea life, ported from Partisan's map/props.js: dirt roads laid along roadLine over the ground,
// drifting clouds, gulls, fishing boats and chimney smoke. Shared helpers (tint, merge, flat, rnd) live here too.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ROADS, byId, sample, roadLine} from './geo.js';

export const tint = (geo, hex) => {
  const c = new T.Color(hex),
    n = geo.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new T.BufferAttribute(a, 3));
  return geo;
};
export const merge = list => mergeGeometries(list.map(g => (g.index ? g.toNonIndexed() : g)));
export const flat = new T.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 0.9});
// seeded random for placement
let seed = 12345;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- roads ----------
export function buildRoads(field) {
  const roads = [];
  const mat = new T.MeshStandardMaterial({
    color: '#b39a72',
    roughness: 1,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const group = new T.Group();
  group.name = 'roads';
  for (const [a, b] of ROADS) {
    // the same wandering line the band and the columns follow (geo.js roadLine), laid on the ground
    const points = roadLine(a, b).map(p => new T.Vector3(p.x, Math.max(0.3, sample(field, p.x, p.z)) + 0.12, p.z));
    const len = Math.hypot(byId(b).x - byId(a).x, byId(b).z - byId(a).z);
    // a ribbon laid on the ground
    const pos = [],
      idx = [];
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        q = points[Math.min(points.length - 1, i + 1)],
        o = points[Math.max(0, i - 1)];
      const d = new T.Vector3().subVectors(q, o).setY(0).normalize();
      const side = new T.Vector3(-d.z, 0, d.x).multiplyScalar(0.9);
      for (const sgn of [-1, 1]) {
        const x = p.x + side.x * sgn,
          z = p.z + side.z * sgn;
        pos.push(x, Math.max(0.3, sample(field, x, z)) + 0.12, z);
      }
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, mat);
    mesh.receiveShadow = true;
    group.add(mesh);
    roads.push({from: a, to: b, points, length: len});
  }
  return {group, roads};
}

// ---------- sky and sea life ----------
function cloudTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  for (let i = 0; i < 14; i++) {
    const x = 30 + rnd() * 68,
      y = 40 + rnd() * 48,
      r = 18 + rnd() * 26;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
export function buildClouds() {
  const tex = cloudTexture();
  const group = new T.Group();
  group.name = 'clouds';
  for (let i = 0; i < 16; i++) {
    const s = new T.Sprite(new T.SpriteMaterial({map: tex, transparent: true, depthWrite: false, opacity: 0.8, fog: false}));
    s.scale.set(120 + rnd() * 120, 60 + rnd() * 50, 1);
    s.position.set((rnd() - 0.5) * 1400, 120 + rnd() * 40, (rnd() - 0.5) * 1000);
    group.add(s);
  }
  return group;
}
export function buildGulls() {
  const wing = new T.BufferGeometry();
  wing.setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 0, 0, -0.9, 0.25, -0.35, 0, 0, -0.25, 0, 0, 0, 0.9, 0.25, -0.35, 0, 0, -0.25], 3),
  );
  wing.computeVertexNormals();
  const mat = new T.MeshBasicMaterial({color: '#f4f4f0', side: T.DoubleSide});
  const flocks = [];
  for (let f = 0; f < 4; f++) {
    const g = new T.Group();
    const birds = [];
    for (let i = 0; i < 6; i++) {
      const b = new T.Mesh(wing, mat);
      b.position.set((rnd() - 0.5) * 8, rnd() * 2, (rnd() - 0.5) * 8);
      b.userData.phase = rnd() * 6;
      g.add(b);
      birds.push(b);
    }
    const a = (f / 4) * Math.PI * 2;
    g.userData = {cx: Math.cos(a) * 380, cz: Math.sin(a) * 280, r: 40 + rnd() * 40, speed: 0.15 + rnd() * 0.1, birds, h: 22 + rnd() * 10};
    flocks.push(g);
  }
  return flocks;
}
export function buildBoats() {
  const boats = [];
  const hull = merge([
    tint(new T.BoxGeometry(3, 0.7, 1.1).translate(0, 0.35, 0), '#f0ece2'),
    tint(new T.BoxGeometry(3.05, 0.2, 1.15).translate(0, 0.05, 0), '#2f6fb3'),
    tint(new T.BoxGeometry(0.9, 0.7, 0.8).translate(-0.3, 1, 0), '#e4ddd0'),
  ]);
  for (let i = 0; i < 5; i++) {
    const b = new T.Mesh(hull, flat);
    const a = rnd() * Math.PI * 2;
    b.userData = {a, r: 450 + rnd() * 120, speed: (0.004 + rnd() * 0.004) * (rnd() < 0.5 ? 1 : -1)};
    b.castShadow = true;
    boats.push(b);
  }
  return boats;
}

// smoke from chimneys and the camp fire: soft puffs that rise, drift and fade
export function smokeSystem(sources) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'),
    grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(235,235,230,0.8)');
  grad.addColorStop(1, 'rgba(235,235,230,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new T.CanvasTexture(c);
  const group = new T.Group();
  const puffs = [];
  for (const src of sources)
    for (let i = 0; i < 6; i++) {
      const s = new T.Sprite(new T.SpriteMaterial({map: tex, transparent: true, depthWrite: false}));
      s.userData = {src, life: i / 6};
      group.add(s);
      puffs.push(s);
    }
  return {
    group,
    update(dt) {
      for (const s of puffs) {
        const u = s.userData;
        u.life = (u.life + dt * 0.18) % 1;
        s.position.set(u.src.x + u.life * 3, u.src.y + u.life * 7, u.src.z - u.life * 1.5);
        const k = 0.6 + u.life * 2.4;
        s.scale.set(k, k, 1);
        s.material.opacity = Math.sin(u.life * Math.PI) * 0.55;
      }
    },
  };
}

