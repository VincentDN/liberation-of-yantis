// LoYa (S56): Yantov's seven districts as low-poly landmarks round the capital, and their names on the map (data: districts.js).
// Every piece is merged into one mesh in the map's flat vertex-coloured material, so the whole city costs one more draw call.
import * as T from 'three';
import {tint, merge, flat} from 'pp/map/props.js';
import {sample} from 'pp/map/island.js';
import {DISTRICTS, districtById} from './districts.js';

const C = {lime: '#f3efe6', stone: '#d8cba9', roof: '#b8553a', concrete: '#a9a69c', dark: '#4b4a45', wood: '#7a5a3a', glass: '#9cc4c0', copper: '#5f9c86', leaf: '#4c6b35', water: '#3f7f8c', rail: '#6a625a', cut: '#e6dcc0'};
const box = (w, h, d, x, y, z, color, rot = 0) => tint(new T.BoxGeometry(w, h, d).rotateY(rot).translate(x, y + h / 2, z), color);
const roof = (w, h, d, x, y, z, color = C.roof) =>
  tint(new T.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).scale(w, h, d).translate(x, y + h / 2, z), color);
const tree = (x, y, z, s = 1) => tint(new T.ConeGeometry(0.5 * s, 2.6 * s, 6).translate(x, y + 1.3 * s, z), C.leaf);
const FOOT = 1.5; // walls go this far into the ground, so nothing floats on a slope

/** Each builder gets add(piece) and g(x, z): the ground height there, all in the district's own frame. */
const BUILD = {
  // quays and jetties out over the water, the fish market's long roof, a crane, boats
  harbour(add, g) {
    const y = 0.7;
    add(box(17, 2.4, 3.4, 0, y - 2.2, -1, C.stone));
    for (const x of [-6, 0, 6]) {
      add(box(1.1, 0.25, 9, x, y - 0.1, 5, C.wood));
      for (const z of [3, 6, 9]) add(box(0.25, 3, 0.25, x + 0.5, y - 2.9, z, C.dark));
    }
    for (const [x, z, r] of [[-3.6, 4.5, 0], [2.6, 6.2, 0.1], [8.2, 4, -0.1]]) {
      add(box(1.1, 0.7, 3, x, 0, z, C.lime, r), box(0.8, 0.7, 0.9, x, 0.7, z - 0.4, C.stone, r));
    }
    const m = Math.max(y, g(-2, -5));
    add(box(9, 2 + FOOT, 3.4, -2, m - FOOT, -5, C.lime), roof(10, 1.5, 4.4, -2, m + 2, -5));
    add(box(0.5, 6, 0.5, 7, y, -1, C.dark), box(0.4, 0.4, 6, 7, y + 5.6, 1, C.dark)); // the crane
  },
  // white cubes stepping up to a church square, the citadel's keep behind
  oldtown(add, g) {
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        r = 3.6 + Math.sqrt(i / 26) * 7.4,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        h = 1.3 + ((i * 7) % 5) * 0.35,
        y = g(x, z);
      if (y < 0.6) continue;
      add(box(1.7, h + FOOT, 1.6, x, y - FOOT, z, C.lime, Math.round(a) * 0.5));
      if (i % 3 === 0) add(roof(2.1, 0.7, 2, x, y + h, z));
    }
    const y = g(0, 0);
    add(box(2, 2 + FOOT, 2.6, 0, y - FOOT, 0, C.lime), box(0.9, 4 + FOOT, 0.9, 1.7, y - FOOT, 0.8, C.lime));
    add(tint(new T.SphereGeometry(1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, y + 2, 0), '#2f6fb3'));
    const k = g(-5, -9);
    add(box(4, 4 + FOOT, 4, -5, k - FOOT, -9, C.stone), box(1.4, 5.4 + FOOT, 1.4, -6.6, k - FOOT, -10.6, C.stone));
  },
  // the glasshouse in its garden, the colonnade, the copper dome
  centre(add, g) {
    const y = g(0, 0);
    add(box(11, 0.3 + FOOT, 8, 0, y - FOOT, 0, '#7c8b55'), box(3, 0.1, 2, -3.4, y + 0.3, 2.2, C.water));
    add(tint(new T.CylinderGeometry(1.7, 1.7, 6.4, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0.6, y + 1.05, -0.6), C.glass));
    add(box(6.4, 0.8, 3.4, 0.6, y + 0.3, -0.6, C.lime));
    for (const x of [-4.8, 4.8]) for (const z of [-3, 0, 3]) add(tree(x, y + 0.3, z, 0.8));
    const d = g(1, -7);
    add(box(5, 2.6 + FOOT, 3.6, 1, d - FOOT, -7, C.stone));
    for (let i = 0; i < 6; i++) add(box(0.3, 2.6, 0.3, -1.4 + i * 0.96, d, -5, C.lime));
    add(tint(new T.CylinderGeometry(1.5, 1.5, 1, 10).translate(1, d + 3.1, -7), C.stone));
    add(tint(new T.SphereGeometry(1.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(1, d + 3.6, -7), C.copper));
  },
  // the train shed, its clock tower, the tracks and a standing train
  station(add, g) {
    const y = g(0, 0);
    add(box(9, 0.4 + FOOT, 14, 0, y - FOOT, 0, '#9a9080'));
    for (const x of [-2.6, -0.6, 1.4]) add(box(0.9, 0.12, 14, x, y + 0.4, 0, C.rail));
    add(tint(new T.CylinderGeometry(3.4, 3.4, 6.6, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).scale(1, 0.8, 1).translate(-0.6, y + 1.4, -2.6), C.concrete));
    add(box(0.3, 1.2, 6.6, -3.9, y + 0.4, -2.6, C.stone), box(0.3, 1.2, 6.6, 2.7, y + 0.4, -2.6, C.stone));
    add(box(2.2, 3, 5, 4, y + 0.4, -2.6, C.lime), roof(2.8, 1.1, 5.8, 4, y + 3.4, -2.6));
    add(box(1.2, 6.2, 1.2, 4, y + 0.4, 1, C.stone), roof(1.6, 1.1, 1.6, 4, y + 6.6, 1));
    for (const z of [2.6, 5]) add(box(0.9, 1, 2.2, -0.6, y + 0.5, z, '#3d6b5c'));
  },
  // villas with walled gardens on the slope, two post-war blocks
  suburbs(add, g) {
    for (const [x, z] of [[-7, -6], [0, -7], [7, -5], [-8, 2], [7.5, 3], [-3.5, 8], [4, 8.5]]) {
      const y = g(x, z);
      add(box(4.4, 0.7 + FOOT, 0.2, x, y - FOOT, z + 2.2, C.stone), box(0.2, 0.7 + FOOT, 4.4, x - 2.2, y - FOOT, z, C.stone));
      add(box(2.4, 1.5 + FOOT, 2, x, y - FOOT, z, C.lime), roof(3, 0.8, 2.6, x, y + 1.5, z), tree(x + 1.7, g(x + 1.7, z + 1.2), z + 1.2, 0.75));
    }
    for (const x of [-2, 2.2]) {
      const y = g(x, 0);
      add(box(2.4, 5 + FOOT, 4.4, x, y - FOOT, 0, C.concrete));
      for (let f = 0; f < 4; f++) add(box(2.5, 0.35, 4.5, x, y + 0.9 + f * 1.15, 0, '#6d7d80'));
    }
  },
  // three limestone benches cut into the hill, the mill hall, the silos, a conveyor
  quarry(add, g) {
    const base = g(0, 2);
    for (let i = 0; i < 3; i++) add(box(15 - i * 2.4, 2 + FOOT * 2, 3.2, 0, base + i * 1.7 - FOOT * 2, -3.4 - i * 2.6, i % 2 ? C.cut : '#d9cda9'));
    for (const [x, z] of [[-5, -1.2], [-3.6, -0.8], [2.4, -1]]) add(box(1, 0.9 + FOOT, 1, x, g(x, z) - FOOT, z, C.cut, 0.3));
    const y = g(5, 4);
    add(box(5, 2.8 + FOOT, 3.6, 5, y - FOOT, 4, C.concrete), roof(5.6, 1, 4.2, 5, y + 2.8, 4, '#77726a'));
    for (const x of [-1, -3.2]) {
      const s = g(x, 5);
      add(tint(new T.CylinderGeometry(0.95, 0.95, 4.2 + FOOT, 9).translate(x, s + (4.2 - FOOT) / 2, 5), C.concrete), tint(new T.ConeGeometry(1.1, 0.8, 9).translate(x, s + 4.6, 5), C.dark));
    }
    add(tint(new T.BoxGeometry(0.6, 0.3, 7).rotateX(0.45).translate(1.2, base + 2.4, 1.6), C.dark));
  },
  // tiled hill houses either side of a street, the bell tower at one end and the water tower at the other, olive terraces above
  outskirts(add, g) {
    for (let i = 0; i < 14; i++) {
      const x = (i % 2 ? 1 : -1) * (2.1 + (i % 3 === 0 ? 2.9 : 0)),
        z = -5.4 + (i >> 1) * 1.9,
        h = 1.4 + ((i * 5) % 4) * 0.3,
        y = g(x, z);
      add(box(2, h + FOOT, 1.6, x, y - FOOT, z, i % 4 === 1 ? C.stone : C.lime), roof(2.5, 0.8, 2.1, x, y + h, z));
    }
    const b = g(0, 8.4);
    add(box(1.1, 4.6 + FOOT, 1.1, 0, b - FOOT, 8.4, C.stone), roof(1.5, 1, 1.5, 0, b + 4.6, 8.4));
    const w = g(0, -8);
    for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) add(box(0.25, 3.4 + FOOT, 0.25, x, w - FOOT, -8 + z, C.concrete));
    add(tint(new T.CylinderGeometry(1.3, 1, 1.7, 10).translate(0, w + 4.2, -8), C.lime), tint(new T.ConeGeometry(1.4, 0.6, 10).translate(0, w + 5.35, -8), C.roof));
    for (let k = 0; k < 3; k++) {
      const x = -7.6 - k * 2.1;
      for (let z = -6; z <= 6; z += 3) {
        const y = g(x, z);
        add(box(0.3, 0.6 + FOOT, 3, x + 0.8, y - FOOT, z, C.stone));
        add(tint(new T.IcosahedronGeometry(0.7, 0).translate(x, y + 1.3, z + (k % 2)), '#7d8a5c'), box(0.2, 1, 0.2, x, y, z + (k % 2), C.wood));
      }
    }
  },
};
/** Which way each district is turned (radians): the quays face the sea, the rest follow the slope. */
const TURN = {harbour: 0.35, oldtown: 0.3, centre: 0.25, station: 0.5, suburbs: -0.25, quarry: -0.5, outskirts: 0.3};

export function buildDistricts(field) {
  const parts = [];
  for (const d of DISTRICTS) {
    const rot = TURN[d.id] || 0,
      c = Math.cos(rot),
      s = Math.sin(rot),
      own = [];
    const g = (x, z) => sample(field, d.x + x * c + z * s, d.z - x * s + z * c);
    BUILD[d.id]((...p) => own.push(...p), g);
    for (const p of own) parts.push(p.rotateY(rot).translate(d.x, 0, d.z));
  }
  const mesh = new T.Mesh(merge(parts), flat);
  mesh.name = 'districts';
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

const NEAR = 240; // the camera's distance up to which the districts are named: further off, the city has only its own banner
export function mountDistrictLabels(root, field) {
  const list = DISTRICTS.map(d => {
    const el = document.createElement('div');
    el.className = 'plate-district';
    el.textContent = d.name;
    el.style.display = 'none';
    root.prepend(el); // under the towns' and parties' banners
    return {el, d, p: new T.Vector3(d.x, Math.max(0.5, sample(field, d.x, d.z)) + 7, d.z)};
  });
  const v = new T.Vector3(),
    city = districtById('centre');
  return {
    /** W22: a free district's name is green. owner: as for freedom-props.js, asked with {district: id}. */
    sync(owner) {
      for (const l of list) l.el.classList.toggle('free', owner({district: l.d.id}) === 'resistance');
    },
    place(camera, cam, w, h) {
      const near = cam.d < NEAR && Math.hypot(cam.x - city.x, cam.z - city.z) < 170;
      for (const l of list) {
        if (near) v.copy(l.p).project(camera);
        const on = near && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
        l.el.style.display = on ? '' : 'none';
        if (on) l.el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -100%)`;
      }
    },
  };
}
