// LoYa (YANTIS.md hook 15): what a free place looks like on the map. Green seahorse flags on the church, the walls, the roofs and the
// roads in, green cloth over every door, a bell that swings, and one volunteer standing outside a house. It follows whoever holds the
// place now, both ways: retaken, all of it comes down and the occupier's flag is back.
// Everything repeated is instanced (five draw calls for the whole island) and waves in the vertex shader; places are laid out once from
// the settlements' own pieces (`spots`, map/props.js), and a change of hands only rewrites the instances.
import * as T from 'three';
import {tint, merge, flat} from 'pp/map/props.js';
import {SETTLEMENTS, sample} from 'pp/map/island.js';
import {CITY, DISTRICTS} from './districts.js';

const FLAG = new URL(import.meta.resolve('pp/assets/textures/yantis-flag.png')).href;
const GREEN = '#0e6a5c'; // the flag's green, a little lighter: a plain cloth in the shade reads darker than the flag
const POLE = 4.4,
  FLY = 2.6; // a flag's pole and the length of its cloth, before its own scale
const NEAR = 210; // the camera's distance up to which the volunteers are drawn: smaller than that they are a few pixels
const VOLUNTEER = 0.34; // of the size of the bands on the map, so they fit the houses

const HOUSE_DOOR = merge([
  tint(new T.BoxGeometry(0.5, 0.95, 0.06).translate(0, 0.47, 0.92), '#5a4430'),
  tint(new T.BoxGeometry(0.95, 0.3, 0.08).translate(0, 1.12, 0.95), GREEN), // over the lintel, and hanging on both sides of the door
  tint(new T.BoxGeometry(0.22, 0.85, 0.08).translate(-0.37, 0.75, 0.95), GREEN),
  tint(new T.BoxGeometry(0.22, 0.85, 0.08).translate(0.37, 0.75, 0.95), GREEN),
  tint(new T.BoxGeometry(0.7, 0.75, 0.08).translate(0, 0.85, -0.95), GREEN), // and one from the back window
]);
const BELFRY = merge([
  tint(new T.BoxGeometry(0.35, 4.4, 0.45).translate(-0.95, 2.2, 0), '#f5f2ea'),
  tint(new T.BoxGeometry(0.35, 4.4, 0.45).translate(0.95, 2.2, 0), '#f5f2ea'),
  tint(new T.BoxGeometry(2.5, 0.35, 0.6).translate(0, 4.5, 0), '#d8cba9'),
  tint(new T.ConeGeometry(1.1, 0.8, 4).rotateY(Math.PI / 4).scale(1.5, 1, 0.5).translate(0, 5.05, 0), '#b8553a'),
]);
const HANG = 4.25; // the height the bell hangs from
const BELL = merge([
  tint(new T.CylinderGeometry(0.28, 0.62, 1.05, 9).translate(0, -0.75, 0), '#c08a3a'),
  tint(new T.CylinderGeometry(0.7, 0.7, 0.14, 9).translate(0, -1.3, 0), '#9a6a28'),
  tint(new T.SphereGeometry(0.15, 6, 4).translate(0, -1.45, 0), '#4b4a45'),
]);

/** Everything a free place puts up: {flags: [[x, y, z, scale]], doors, bell, volunteer}. Pure, from its own pieces. */
function layout(s, spots, roads, field) {
  const own = spots.filter(p => p.id === s.id),
    homes = own.filter(p => p.kind === 'house' || p.kind === 'flatroof'),
    flags = [];
  const up = (p, h, sc) => flags.push([p.x, p.y + h, p.z, sc]);
  const church = own.find(p => p.kind === 'church');
  if (church) up(church, 6.4, 2);
  else flags.push([s.x + 4, sample(field, s.x + 4, s.z + 4), s.z + 4, 2.2]);
  for (const p of own) {
    if (p.kind === 'tower') up(p, 8, 1.3);
    if (p.kind === 'watch') up(p, 5.4, 1.5);
  }
  own.filter(p => p.kind === 'tent').forEach((p, i) => i % 3 === 0 && up(p, 2, 1));
  homes.forEach((p, i) => i % (s.kind === 'town' ? 4 : 3) === 1 && up(p, (p.kind === 'house' ? 2 : 1.3) * p.sc, 0.95));
  // along the roads in, on alternate sides
  const wall = s.kind === 'town' ? 29 : s.kind === 'base' ? 27 : 14;
  for (const r of roads) {
    if (r.from !== s.id && r.to !== s.id) continue;
    let next = wall,
      side = 1;
    for (const [i, p] of (r.from === s.id ? r.points : [...r.points].reverse()).entries()) {
      const d = Math.hypot(p.x - s.x, p.z - s.z);
      if (!i || d < next || next > wall + 22) continue;
      const q = (r.from === s.id ? r.points : [...r.points].reverse())[i - 1],
        l = Math.hypot(p.x - q.x, p.z - q.z) || 1,
        x = p.x - ((p.z - q.z) / l) * 2 * side,
        z = p.z + ((p.x - q.x) / l) * 2 * side;
      flags.push([x, Math.max(0.3, sample(field, x, z)) - 0.2, z, 1.1]);
      next += 7;
      side = -side;
    }
  }
  // the bell stands by the church, on the side with the most room
  let bell = null;
  if (church) {
    let room = -1;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2,
        x = s.x + Math.cos(a) * 5.4,
        z = s.z + Math.sin(a) * 5.4,
        free = Math.min(...homes.map(h => Math.hypot(h.x - x, h.z - z)));
      if (free > room) (room = free), (bell = {x, y: sample(field, x, z) - 0.2, z});
    }
  }
  // the volunteer outside the house whose door looks most to the south, where the camera usually is
  const door = homes.length ? homes.reduce((a, b) => (Math.cos(b.rot) * b.sc > Math.cos(a.rot) * a.sc ? b : a)) : null;
  const volunteer = door && {x: door.x + Math.sin(door.rot) * 1.7 * door.sc, z: door.z + Math.cos(door.rot) * 1.7 * door.sc, rot: door.rot};
  return {flags, doors: homes, bell, volunteer};
}

/** The highest point of each of Yantov's landmarks (district-props.js), for its flag. */
function landmarkPeaks(districts) {
  const pos = districts?.geometry.attributes.position;
  if (!pos) return [];
  return DISTRICTS.map(d => {
    const top = {x: d.x, y: -Infinity, z: d.z};
    for (let i = 0; i < pos.count; i++)
      if (pos.getY(i) > top.y && Math.hypot(pos.getX(i) - d.x, pos.getZ(i) - d.z) < 11) Object.assign(top, {x: pos.getX(i), y: pos.getY(i), z: pos.getZ(i)});
    top.y -= 0.3;
    return top;
  });
}

/**
 * props: buildProps' result; districts: Yantov's mesh; figure: the map's people (soldier-parties.js), may be null.
 * Returns {group, sync(ownerOf), update(t, camera, cam), free: Set of settlement ids}.
 */
export function mountFreedom({field, props, districts = null, figure = null}) {
  const peaks = landmarkPeaks(districts),
    places = SETTLEMENTS.map(s => ({s, ...layout(s, props.spots, props.roads, field)}));
  // W22: each district of Yantov flies its flag from the day it is free, before the city itself is (loya/yantov.js)
  DISTRICTS.forEach((d, i) => peaks[i] && places.push({s: {id: `${CITY}-${d.id}`, district: d.id, x: d.x, z: d.z}, flags: [[peaks[i].x, peaks[i].y, peaks[i].z, 1.5]], doors: [], bell: null, volunteer: null}));
  const count = pick => places.reduce((n, p) => n + pick(p), 0);
  const group = new T.Group();
  group.name = 'freedom';

  // the cloth waves and turns with the view: the wind always shows the seahorse the right way round
  const wind = {uTime: {value: 0}, uView: {value: 0}};
  const map = new T.TextureLoader().load(FLAG);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  // (a little light of its own: its dark green went black in the shade of the evening sun)
  const clothMat = new T.MeshStandardMaterial({map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.45, side: T.DoubleSide, flatShading: true, roughness: 0.85});
  clothMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, wind);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uView;').replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
float phase = instanceMatrix[3].x + instanceMatrix[3].z * 0.7, far = position.x / ${FLY.toFixed(1)};
transformed.z += sin(position.x * 2.2 - uTime * 5.0 + phase) * 0.2 * far * ${FLY.toFixed(1)};
transformed.y -= far * far * 0.18;
float turn = uView + 0.25 + sin(uTime * 0.6 + phase) * 0.12;
transformed.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * transformed.xz;`,
    );
  };
  const make = (geo, mat, n) => {
    const m = new T.InstancedMesh(geo, mat, Math.max(1, n));
    m.count = 0;
    m.castShadow = true;
    m.frustumCulled = false; // the instances span the island
    group.add(m);
    return m;
  };
  const nFlags = count(p => p.flags.length);
  const cloths = make(new T.PlaneGeometry(FLY, 1.6, 8, 2).translate(FLY / 2, POLE - 0.85, 0), clothMat, nFlags),
    poles = make(tint(new T.CylinderGeometry(0.06, 0.08, POLE, 5).translate(0, POLE / 2, 0), '#3a3a36'), flat, nFlags),
    doors = make(HOUSE_DOOR, flat, count(p => p.doors.length)),
    belfries = make(BELFRY, flat, count(p => (p.bell ? 1 : 0))),
    bells = make(BELL, flat, count(p => (p.bell ? 1 : 0)));

  const m = new T.Matrix4(),
    q = new T.Quaternion(),
    at = new T.Vector3(),
    size = new T.Vector3(),
    UP = new T.Vector3(0, 1, 0),
    SIDE = new T.Vector3(1, 0, 0);
  const put = (mesh, i, x, y, z, rot, sc) => mesh.setMatrixAt(i, m.compose(at.set(x, y, z), q.setFromAxisAngle(UP, rot), size.setScalar(sc)));

  const free = new Set();
  let key = null,
    ringing = [];
  function volunteerFor(p) {
    if (!p.volunteer || p.person || !figure) return;
    p.person = {}; // holds the place while the body loads
    figure({side: 'partisan', crowd: 1, from: p.s.id}).then(({root}) => {
      const {x, z, rot} = p.volunteer;
      root.scale.setScalar(VOLUNTEER);
      root.position.set(x, sample(field, x, z), z);
      root.rotation.y = rot;
      root.visible = false; // until update() finds the camera near
      group.add((p.person = root));
    });
  }
  function sync(ownerOf) {
    const now = places.filter(p => ownerOf(p.s) === 'resistance'),
      k = now.map(p => p.s.id).join();
    if (k === key) return false;
    key = k;
    free.clear();
    let f = 0,
      d = 0;
    ringing = [];
    for (const p of now) {
      if (!p.s.district) free.add(p.s.id);
      for (const [x, y, z, sc] of p.flags) {
        put(cloths, f, x, y, z, 0, sc);
        put(poles, f++, x, y, z, 0, sc);
      }
      for (const h of p.doors) put(doors, d++, h.x, h.y - 0.2, h.z, h.rot, h.sc);
      if (p.bell) {
        put(belfries, ringing.length, p.bell.x, p.bell.y, p.bell.z, 0, 1);
        ringing.push(p.bell);
      }
      volunteerFor(p);
    }
    cloths.count = poles.count = f;
    doors.count = d;
    belfries.count = bells.count = ringing.length;
    for (const mesh of [cloths, poles, doors, belfries, bells]) mesh.instanceMatrix.needsUpdate = true;
    for (const p of places) if (props.flags[p.s.id]) props.flags[p.s.id].visible = !free.has(p.s.id); // the seahorse flies there instead
    swing(0);
    return true;
  }
  function swing(t) {
    ringing.forEach((b, i) => {
      const a = Math.sin(t * 2.6 + i * 1.9) * 0.42;
      bells.setMatrixAt(i, m.compose(at.set(b.x, b.y + HANG, b.z), q.setFromAxisAngle(SIDE, a), size.setScalar(1)));
    });
    bells.instanceMatrix.needsUpdate = true;
  }
  return {
    group,
    free,
    sync,
    /** t: world seconds (0 with reduced motion: the flags and bells hang still); cam: the map camera {x, z, d, yaw}. */
    update(t, cam) {
      wind.uTime.value = t;
      wind.uView.value = cam.yaw;
      if (t && cam.d < NEAR) swing(t);
      for (const p of places) if (p.person) p.person.visible = free.has(p.s.id) && cam.d < NEAR && Math.hypot(cam.x - p.s.x, cam.z - p.s.z) < NEAR;
    },
    /** A free place with a bell close enough to hear, for the ambience. */
    bellNear: cam => cam.d < 160 && places.some(p => p.bell && free.has(p.s.id) && Math.hypot(cam.x - p.s.x, cam.z - p.s.z) < 60),
  };
}
