// Static low-poly props for the campaign map: instanced trees, houses, rocks, salt pans, harbours, the capital's fort.
import * as THREE from 'three';
import { REGIONS } from './campaign.js';
import { look, heightAt, regionAt, rng, SPOTS } from './campaign-island-terrain.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();

/** An InstancedMesh from a list of { x, y, z, sx, sy, sz, ry, rx, color }. */
export function instanced(geo, mat, list, name) {
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
  list.forEach((it, i) => {
    m4.compose(v.set(it.x, it.y, it.z), q.setFromEuler(e.set(it.rx || 0, it.ry || 0, 0)), s.set(it.sx ?? 1, it.sy ?? it.sx ?? 1, it.sz ?? it.sx ?? 1));
    mesh.setMatrixAt(i, m4);
    mesh.setColorAt(i, col.set(it.color ?? 0xffffff));
  });
  mesh.count = list.length;
  mesh.name = name;
  return mesh;
}

/** Is the spot clear of every region's reserved node, band, column and camp spots? */
function clear(x, z) {
  for (const r of REGIONS) {
    const S = SPOTS[r.id], k = r.capital ? 1.6 : 1;
    if (Math.hypot(x - S.node[0], z - S.node[1]) < 3.2 * k) return false;
    for (const key of ['band', 'column', 'camp']) if (Math.hypot(x - S[key][0], z - S[key][1]) < 2.6) return false;
  }
  return true;
}

/** Nearest sea point from (x, z): the direction and distance where the coast starts. */
function coastFrom(x, z) {
  let best = null;
  for (let a = 0; a < 32; a++) {
    const ang = (a / 32) * Math.PI * 2, dx = Math.cos(ang), dz = Math.sin(ang);
    for (let d = 2; d < 22; d += 0.5) if (heightAt(x + dx * d, z + dz * d) < 0) { if (!best || d < best.d) best = { d, dx, dz }; break; }
  }
  return best;
}

const COUNTS = {
  village: { pine: 4, olive: 26, house: 10, rock: 2 }, forest: { pine: 110, olive: 12, house: 3, rock: 2 },
  hills: { pine: 14, olive: 40, house: 6, rock: 8 }, mountain: { pine: 30, olive: 4, house: 1, rock: 30 },
  coast: { pine: 4, olive: 22, house: 12, rock: 3 }, plain: { pine: 0, olive: 14, house: 6, rock: 6 },
  salt: { pine: 0, olive: 5, house: 4, rock: 4 }, city: { pine: 0, olive: 12, house: 34, rock: 0 },
};
const HARBOUR = new Set(['village', 'coast', 'city', 'salt']);

export function buildProps() {
  const group = new THREE.Group();
  group.name = 'props';
  const L = { pine: [], olive: [], house: [], roof: [], rock: [], pan: [], pier: [], boat: [] };
  const rand = rng(1944);
  for (const r of REGIONS) {
    const kind = look(r.id).kind, n = COUNTS[kind], R = look(r.id).R;
    const place = (count, near, fn) => {
      for (let tries = 0, made = 0; made < count && tries < count * 30; tries++) {
        const a = rand() * Math.PI * 2, d = (near ? 3 + rand() * near : rand() ** 0.7 * R);
        const x = r.x + Math.cos(a) * d, z = r.z + Math.sin(a) * d, y = heightAt(x, z);
        if (regionAt(x, z) !== r.id || y < 0.9 || !clear(x, z)) continue;
        const slope = Math.abs(heightAt(x + 0.8, z) - y) + Math.abs(heightAt(x, z + 0.8) - y);
        if (slope > (fn === 'rock' ? 3 : 1.2)) continue;
        made++;
        const t = rand();
        if (fn === 'pine') L.pine.push({ x, y: y + 0.9, z, sx: 0.7 + t * 0.5, sy: 0.8 + t * 0.7, ry: t * 6, color: t < 0.5 ? 0x3f5a2c : 0x4b6a31 });
        if (fn === 'olive') L.olive.push({ x, y: y + 0.55, z, sx: 0.55 + t * 0.4, sy: 0.45 + t * 0.3, ry: t * 6, color: t < 0.5 ? 0x7a8a46 : 0x657a3b });
        if (fn === 'rock') L.rock.push({ x, y: y + 0.1, z, sx: 0.5 + t * 0.9, sy: 0.4 + t * 0.6, ry: t * 6, color: t < 0.5 ? 0x9a8d7b : 0x857a6a });
        if (fn === 'house') {
          const big = kind === 'city' ? 1.25 : 1, ry = Math.round(t * 4) * (Math.PI / 2) + (rand() - 0.5) * 0.4, w = (0.9 + rand() * 0.6) * big, hh = (0.7 + rand() * 0.5) * big;
          L.house.push({ x, y: y + hh / 2 - 0.1, z, sx: w, sy: hh, sz: w * 0.8, ry, color: rand() < 0.75 ? 0xefe6d2 : 0xd9c39a });
          L.roof.push({ x, y: y + hh - 0.1 + 0.28 * big, z, sx: w * 0.78, sy: big, sz: w * 0.62, ry: ry + Math.PI / 4, color: rand() < 0.8 ? 0xb4553a : 0x9c4a34 });
        }
      }
    };
    place(n.house, kind === 'city' ? 7 : 5, 'house');
    place(n.pine, 0, 'pine');
    place(n.olive, 0, 'olive');
    place(n.rock, 0, 'rock');
    if (kind === 'salt') {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        const x = r.x - 9 + i * 2.6 + (j % 2) * 0.6, z = r.z - 6 + j * 2.2, y = heightAt(x, z);
        if (y > 0.4 && y < 2.5 && clear(x, z)) L.pan.push({ x, y: y + 0.05, z, sx: 2.2, sy: 0.12, sz: 1.8, color: (i + j) % 3 ? 0xf4f1ea : 0xe3c9c2 });
      }
    }
    if (HARBOUR.has(kind)) {
      const c = coastFrom(r.x, r.z);
      if (c && c.d < 16) {
        const ry = Math.atan2(c.dx, c.dz), bx = r.x + c.dx * (c.d - 1.2), bz = r.z + c.dz * (c.d - 1.2);
        L.pier.push({ x: bx + c.dx * 2, y: 0.35, z: bz + c.dz * 2, sx: 0.9, sy: 0.3, sz: 5, ry, color: 0x7a5a3a });
        for (let k = 0; k < 3; k++) {
          const side = k % 2 ? 1 : -1, off = 1.4 + k * 1.3;
          L.boat.push({ x: bx + c.dx * off - c.dz * side * 1.3, y: 0.25, z: bz + c.dz * off + c.dx * side * 1.3, sx: 0.6, sy: 0.4, sz: 1.5, ry, color: [0xe8e2d0, 0x2f6c9a, 0xc8733c][k] });
        }
      }
    }
  }
  group.add(
    instanced(new THREE.ConeGeometry(0.75, 2.2, 6), lam(0xffffff), L.pine, 'pines'),
    instanced(new THREE.IcosahedronGeometry(1, 0), lam(0xffffff), L.olive, 'olives'),
    instanced(new THREE.BoxGeometry(1, 1, 1), lam(0xffffff), L.house, 'houses'),
    instanced(new THREE.ConeGeometry(1, 0.6, 4), lam(0xffffff), L.roof, 'roofs'),
    instanced(new THREE.DodecahedronGeometry(0.7, 0), lam(0xffffff), L.rock, 'rocks'),
    instanced(new THREE.BoxGeometry(1, 1, 1), lam(0xffffff), [...L.pan, ...L.pier], 'pans-piers'),
    instanced(new THREE.ConeGeometry(1, 1, 4).rotateX(Math.PI / 2).scale(1, 0.6, 1), lam(0xffffff), L.boat, 'boats'),
    buildFort(),
  );
  return group;
}

/** The capital: a walled square with corner towers and a tall keep. Sits on Claudov's node. */
function buildFort() {
  const cap = REGIONS.find((r) => r.capital) || REGIONS[0], { x, z } = cap, y = Math.max(0.8, SPOTS[cap.id].flatH);
  const g = new THREE.Group();
  g.name = 'fort';
  const W = 4.2, stone = 0xcbbd9f;
  const walls = [[0, -W, 2 * W, 0.6], [0, W, 2 * W, 0.6], [-W, 0, 0.6, 2 * W], [W, 0, 0.6, 2 * W]]
    .map(([dx, dz, sx, sz]) => ({ x: x + dx, y: y + 0.8, z: z + dz, sx, sy: 1.6, sz, color: stone }));
  const towers = [[-W, -W], [W, -W], [-W, W], [W, W]].map(([dx, dz]) => ({ x: x + dx, y: y + 1.2, z: z + dz, sx: 0.9, sy: 2.4, color: 0xbcae90 }));
  towers.push({ x: x + 1, y: y + 2.8, z: z - 1, sx: 1.3, sy: 5.6, color: 0xd4c7aa });
  const caps = [[-W, -W, 0.8], [W, -W, 0.8], [-W, W, 0.8], [W, W, 0.8], [1, -1, 1.15]].map(([dx, dz, r], i) => ({ x: x + dx, y: y + (i === 4 ? 6.2 : 2.9), z: z + dz, sx: r * 1.2, sy: 1.1, color: 0x8f3b2c }));
  g.add(instanced(new THREE.BoxGeometry(1, 1, 1), lam(0xffffff), walls, 'fort-walls'),
    instanced(new THREE.CylinderGeometry(1, 1, 1, 8), lam(0xffffff), towers, 'fort-towers'),
    instanced(new THREE.ConeGeometry(1, 1, 8), lam(0xffffff), caps, 'fort-roofs'));
  g.userData.top = new THREE.Vector3(x + 1, y + 6.8, z - 1);
  return g;
}
