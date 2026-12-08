// Modular low-poly kit for raid levels: walls, houses, sandbags, crates, trucks, towers, trees; collision boxes and merged meshes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

/** Flat-shaded palette shared by every level (Yantis: dry stone, rust, olive, Occupier grey-blue). */
export const PAL = {
  ground: 0x6b6247, road: 0x4a4740, stone: 0x9a8f7a, plaster: 0xb9a98a, roof: 0x7a3f2c, wood: 0x6e5a3a, sand: 0xa8956a,
  occupier: 0x46525e, concrete: 0x8a8a84, rust: 0x7b4a2e, steel: 0x55595c, leaf: 0x4c5e34, trunk: 0x4a3a28, water: 0x2f4a56,
  white: 0xd8d4c8, red: 0x8c2f28, green: 0x3e6a3a, black: 0x222222,
};

const unitBox = new THREE.BoxGeometry(1, 1, 1);

/**
 * A kit bound to one level: every piece adds geometry (merged per colour by `finish`) and, when solid, a THREE.Box3 to `boxes`.
 * Coordinates: x east, z south, y up; `rot` is a yaw in radians (only 0, PI/2 multiples keep boxes exact).
 */
export function makeKit() {
  const parts = new Map(); // colour -> geometries
  const boxes = [];
  const props = new THREE.Group();
  const add = (geo, colour) => { if (!parts.has(colour)) parts.set(colour, []); parts.get(colour).push(geo); };

  /** A solid box from its centre on the ground (y = bottom) and its size; `solid: false` skips collision. */
  function box(x, y, z, w, h, d, colour, { rot = 0, solid = true } = {}) {
    const g = unitBox.clone().scale(w, h, d).rotateY(rot).translate(x, y + h / 2, z);
    add(g, colour);
    if (solid) {
      g.computeBoundingBox();
      boxes.push(g.boundingBox.clone());
    }
    return g;
  }

  /** Swap width and depth when a piece is turned a quarter. */
  const turned = (rot) => Math.abs(Math.sin(rot)) > 0.5;

  const kit = {
    boxes, props, box,
    ground(size, colour = PAL.ground) {
      add(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), colour);
    },
    road(x, z, w, d) { add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, 0.01, z), PAL.road); },
    wall(x, z, len, { h = 2.4, t = 0.3, rot = 0, colour = PAL.stone } = {}) {
      return turned(rot) ? box(x, 0, z, t, h, len, colour) : box(x, 0, z, len, h, t, colour);
    },
    /** A house with four walls, a door gap on `door` side ('n','s','e','w') and a flat or pitched roof. */
    house(x, z, w, d, { h = 3, door = 's', colour = PAL.plaster, roof = PAL.roof, pitched = true } = {}) {
      const t = 0.3, gap = 1.3;
      const side = (sx, sz, len, alongX, hasDoor) => {
        if (!hasDoor) return alongX ? box(sx, 0, sz, len, h, t, colour) : box(sx, 0, sz, t, h, len, colour);
        const part = (len - gap) / 2;
        const o = (len - part) / 2;
        if (alongX) { box(sx - o, 0, sz, part, h, t, colour); box(sx + o, 0, sz, part, h, t, colour); box(sx, 2.2, sz, gap, h - 2.2, t, colour, { solid: false }); }
        else { box(sx, 0, sz - o, t, h, part, colour); box(sx, 0, sz + o, t, h, part, colour); box(sx, 2.2, sz, t, h - 2.2, gap, colour, { solid: false }); }
      };
      side(x, z - d / 2, w, true, door === 'n');
      side(x, z + d / 2, w, true, door === 's');
      side(x - w / 2, z, d, false, door === 'w');
      side(x + w / 2, z, d, false, door === 'e');
      box(x, h, z, w + 0.4, 0.2, d + 0.4, roof, { solid: false });
      if (pitched) {
        const r = new THREE.CylinderGeometry(0.01, Math.SQRT1_2 * 1, 1, 4, 1).rotateY(Math.PI / 4).scale(w + 0.6, 1.4, d + 0.6).translate(x, h + 0.9, z);
        add(r, roof);
      }
      boxes.push(new THREE.Box3(new THREE.Vector3(x - w / 2, h, z - d / 2), new THREE.Vector3(x + w / 2, h + 2, z + d / 2)));
    },
    sandbags(x, z, len = 3, { rot = 0 } = {}) { return turned(rot) ? box(x, 0, z, 0.8, 1.05, len, PAL.sand) : box(x, 0, z, len, 1.05, 0.8, PAL.sand); },
    crate(x, z, s = 1.1, colour = PAL.wood) { return box(x, 0, z, s, s, s, colour); },
    barrel(x, z, colour = PAL.rust) {
      add(new THREE.CylinderGeometry(0.32, 0.32, 0.95, 8).translate(x, 0.475, z), colour);
      boxes.push(new THREE.Box3(new THREE.Vector3(x - 0.32, 0, z - 0.32), new THREE.Vector3(x + 0.32, 0.95, z + 0.32)));
    },
    /** A military truck: cab, bed with canvas, wheels; long side along x unless turned. */
    truck(x, z, { rot = 0, colour = PAL.occupier } = {}) {
      const q = turned(rot);
      const L = 6.4, W = 2.4;
      const at = (dx) => (q ? [x, z + dx] : [x + dx, z]);
      const dim = (l, w) => (q ? [w, l] : [l, w]);
      let [cx, cz] = at(2.3); let [a, b] = dim(1.8, W); box(cx, 0.5, cz, a, 1.9, b, colour);
      [cx, cz] = at(-0.9); [a, b] = dim(4.4, W); box(cx, 0.5, cz, a, 0.6, b, colour);
      box(cx, 1.1, cz, a, 1.7, b, PAL.leaf, { solid: false });
      boxes.push(new THREE.Box3(new THREE.Vector3(cx - a / 2, 1.1, cz - b / 2), new THREE.Vector3(cx + a / 2, 2.8, cz + b / 2)));
      box(x, 0, z, q ? W - 0.4 : L - 1, 0.5, q ? L - 1 : W - 0.4, PAL.black);
    },
    /** A shipping container, 6 x 2.4 x 2.6, closed. */
    container(x, z, { rot = 0, colour = PAL.rust, y = 0 } = {}) { return turned(rot) ? box(x, y, z, 2.4, 2.6, 6, colour) : box(x, y, z, 6, 2.6, 2.4, colour); },
    /** A guard tower: four legs, a platform with low walls, a roof. Walkable deck at 3.2 m is not reached by the player (no ladders). */
    tower(x, z) {
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(x + dx, 0, z + dz, 0.25, 3.2, 0.25, PAL.wood);
      box(x, 3.2, z, 2.6, 0.15, 2.6, PAL.wood);
      for (const [dx, dz, w, d] of [[0, -1.25, 2.6, 0.12], [0, 1.25, 2.6, 0.12], [-1.25, 0, 0.12, 2.6], [1.25, 0, 0.12, 2.6]]) box(x + dx, 3.35, z + dz, w, 0.9, d, PAL.wood);
      box(x, 5.2, z, 3, 0.15, 3, PAL.roof, { solid: false });
    },
    /** A barrier arm on two posts across a road (low, vaultable by sight, not by body). */
    barrier(x, z, len = 6, { rot = 0 } = {}) {
      const q = turned(rot);
      box(q ? x : x - len / 2, 0, q ? z - len / 2 : z, 0.3, 1.2, 0.3, PAL.white);
      box(x, 0.85, z, q ? 0.12 : len, 0.12, q ? len : 0.12, PAL.red, { solid: false });
      box(x, 0, z, q ? 0.4 : len, 0.4, q ? len : 0.4, PAL.concrete);
    },
    tree(x, z, s = 1) {
      add(new THREE.CylinderGeometry(0.15 * s, 0.22 * s, 2.2 * s, 5).translate(x, 1.1 * s, z), PAL.trunk);
      add(new THREE.ConeGeometry(1.4 * s, 3.2 * s, 6).translate(x, 3.6 * s, z), PAL.leaf);
      boxes.push(new THREE.Box3(new THREE.Vector3(x - 0.25 * s, 0, z - 0.25 * s), new THREE.Vector3(x + 0.25 * s, 2.2 * s, z + 0.25 * s)));
    },
    rock(x, z, s = 1) {
      add(new THREE.DodecahedronGeometry(s, 0).scale(1.3, 0.8, 1).translate(x, s * 0.5, z), PAL.stone);
      boxes.push(new THREE.Box3(new THREE.Vector3(x - s * 1.1, 0, z - s * 0.85), new THREE.Vector3(x + s * 1.1, s * 1.2, z + s * 0.85)));
    },
    /** Water plane (no collision; the level walls it off). */
    water(x, z, w, d) { add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, 0.02, z), PAL.water); },
    /** Collision only, nothing drawn (keeps the player on the quay or in the map). */
    blocker(x, z, w, d, h = 3) { boxes.push(new THREE.Box3(new THREE.Vector3(x - w / 2, 0, z - d / 2), new THREE.Vector3(x + w / 2, h, z + d / 2))); },
    /** A flag pole with the Occupier's banner. */
    flag(x, z) {
      box(x, 0, z, 0.1, 6, 0.1, PAL.steel, { solid: false });
      box(x + 0.7, 4.8, z, 1.3, 0.85, 0.03, PAL.occupier, { solid: false });
      boxes.push(new THREE.Box3(new THREE.Vector3(x - 0.1, 0, z - 0.1), new THREE.Vector3(x + 0.1, 6, z + 0.1)));
    },
    /** Map edge: a ring of tall rock walls so the player cannot leave (square of half-size `half`). */
    edge(half, colour = PAL.stone) {
      for (const [x, z, w, d] of [[0, -half, half * 2, 1], [0, half, half * 2, 1], [-half, 0, 1, half * 2], [half, 0, 1, half * 2]]) box(x, 0, z, w, 5, d, colour);
    },
    /** Merge every colour into one mesh (few draw calls) and return the level group. */
    finish() {
      const group = new THREE.Group();
      for (const [colour, geos] of parts) {
        const mesh = new THREE.Mesh(mergeGeometries(geos.map((g) => g.index ? g.toNonIndexed() : g)), new THREE.MeshLambertMaterial({ color: colour, flatShading: true }));
        mesh.receiveShadow = true;
        mesh.userData.level = true;
        group.add(mesh);
      }
      group.add(props);
      return group;
    },
  };
  return kit;
}
