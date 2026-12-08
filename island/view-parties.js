// The parties on the island, after Partisan's map/parties.js: the band as militia soldiers, Occupier pickets at held seats and a
// Resistance picket at free ones, and Occupier columns as convoys of trucks (crew standing by the lead truck while parked) on a road
// with a dashed red route to where they head. Moves animate; every vehicle faces the way it drives.
import * as T from 'three';
import {FACTIONS, REGIONS, region, sample, roadPath, measure, reach} from './geo.js';
import {vehicle3d} from './view-models.js';

const GAP = 10; // map units between a column's vehicles (Partisan's CONVOY_GAP)
const MOVE_S = 1.5; // seconds a move takes
const ROUTE = new T.MeshBasicMaterial({color: FACTIONS.occupier.color, depthTest: false, transparent: true, opacity: 0.95});
const DASH = new T.BoxGeometry(4.5, 0.3, 2.2);
const ARROW = new T.MeshBasicMaterial({color: FACTIONS.occupier.color});

/** A DOM nameplate (Partisan's plate-party): emblem, name, count. */
function plate(layer, side, kind, name) {
  const el = document.createElement('div');
  el.className = `isl-plate ${kind} ${side}`;
  el.innerHTML = `<span class="isl-shield"></span><span class="isl-name"></span><span class="isl-count"></span>`;
  el.querySelector('.isl-shield').textContent = FACTIONS[side].emblem;
  el.querySelector('.isl-shield').style.setProperty('--c', FACTIONS[side].banner);
  el.querySelector('.isl-name').textContent = name;
  layer.append(el);
  return el;
}

export function createParties({scene, field, soldiers, labelsEl, reducedMotion}) {
  const group = new T.Group();
  group.name = 'parties';
  scene.add(group);
  const ground = (x, z) => Math.max(0, sample(field, x, z));
  const tweens = new Set();
  const plates = []; // {el, at: Vector3, on: () => bool}
  /** Where a party stands by seat `id`: on the road toward `via` (a neighbour), just outside the settlement, nudged sideways by `side`. */
  function spot(id, via, out = 6, side = 0) {
    const r = region(id),
      m = measure(roadPath(id, via || r.links[0]));
    const p = m.at(Math.min(m.total * 0.45, reach(r) + out));
    return {x: p.x - p.dz * side, z: p.z + p.dx * side, dx: p.dx, dz: p.dz};
  }

  // ---------- the band ----------
  let band = null,
    bandAt = null,
    bandVia = null; // the road the band came in by
  const bandPlate = {el: plate(labelsEl, 'resistance', 'band', 'Band'), at: new T.Vector3(), on: () => !!band?.root.visible, head: 11};
  plates.push(bandPlate);
  async function ensureBand() {
    if (!band) {
      band = await soldiers.figure({side: 'partisan', crowd: 3});
      group.add(band.root);
    }
    return band;
  }
  const standBand = (x, z, dx, dz) => {
    band.root.position.set(x, ground(x, z), z);
    band.root.rotation.y = Math.atan2(dx, dz);
    bandPlate.at.copy(band.root.position);
  };
  async function placeBand(id, via = null) {
    await ensureBand();
    if (!id) return void (band.root.visible = false);
    band.root.visible = true;
    const r = region(id);
    via ||= id === bandAt ? bandVia : null;
    via = via && r.links.includes(via) ? via : r.links.at(-1);
    const p = spot(id, via, 4, 5);
    standBand(p.x, p.z, -p.dx, -p.dz); // looking back into the seat
    bandAt = id;
  }

  // ---------- pickets: Occupier soldiers at held seats, the Resistance at free ones ----------
  const pickets = new Map(); // `${side}:${id}` -> figure
  async function placePickets(owners) {
    for (const r of REGIONS) {
      const owner = owners[r.id] === 'resistance' ? 'partisan' : 'army';
      for (const side of ['army', 'partisan']) {
        const key = `${side}:${r.id}`;
        if (side === owner && !pickets.has(key)) {
          const f = await soldiers.figure({side, crowd: 2});
          const p = spot(r.id, r.links[0], -2, -7);
          f.root.position.set(p.x, ground(p.x, p.z), p.z);
          f.root.rotation.y = Math.atan2(p.dx, p.dz); // looking out along the road
          group.add(f.root);
          pickets.set(key, f);
        }
        if (pickets.has(key)) pickets.get(key).root.visible = side === owner;
      }
    }
  }

  // ---------- columns ----------
  const columns = new Map(); // id -> {cars, n, route, arrow, plate, at, to}
  // a vehicle's front is its +x (vehicle3d); turned so +x runs along the road's heading (dx, dz), the way the column drives
  const placeCar = (car, p) => {
    car.position.set(p.x, ground(p.x, p.z), p.z);
    car.rotation.y = Math.atan2(-p.dz, p.dx);
  };
  /** The crew stands on the verge beside the lead truck, facing its way; they ride (hidden) while it drives. */
  function placeCrew(col, p) {
    if (!col.crew) return;
    const x = p.x + p.dz * 6.5,
      z = p.z - p.dx * 6.5;
    col.crew.root.position.set(x, ground(x, z), z);
    col.crew.root.rotation.y = Math.atan2(p.dx, p.dz);
  }
  function routeLine(col, at, to) {
    if (col.route) {
      group.remove(col.route, col.arrow);
      col.route = col.arrow = null;
    }
    if (!to) return;
    const m = measure(roadPath(at, to));
    const n = col.cars.length;
    // the route starts just ahead of the parked lead vehicle (it used to be drawn over the trucks)
    const a = Math.min(m.total * 0.5, reach(region(at)) + 6 + GAP * (n - 1)) + 7,
      b = m.total - reach(region(to)) - 16; // the arrow stops short of the seat, clear of a party standing there
    // the route: short dashes laid flat on the ground along the road (thick enough to read from the whole-island view)
    const dashes = [];
    for (let s = a; s + 4 <= b - 6; s += 8) dashes.push(m.at(s + 2));
    if (!dashes.length) return;
    col.route = new T.InstancedMesh(DASH, ROUTE, dashes.length);
    const q = new T.Quaternion(),
      up = new T.Vector3(0, 1, 0),
      one = new T.Vector3(1, 1, 1);
    dashes.forEach((p, i) =>
      col.route.setMatrixAt(i, new T.Matrix4().compose(new T.Vector3(p.x, ground(p.x, p.z) + 1.2, p.z), q.setFromAxisAngle(up, Math.atan2(-p.dz, p.dx)), one)),
    );
    col.route.renderOrder = 4;
    const end = m.at(b);
    col.arrow = new T.Mesh(new T.ConeGeometry(4.5, 9, 4).rotateZ(-Math.PI / 2), ARROW);
    col.arrow.position.set(end.x, ground(end.x, end.z) + 2, end.z);
    col.arrow.rotation.y = Math.atan2(-end.dz, end.dx);
    col.arrow.renderOrder = 4;
    group.add(col.route, col.arrow);
  }
  function parkColumn(col, at, to, slot) {
    const r = region(at);
    const via = to || r.links[slot % r.links.length];
    const m = measure(roadPath(at, via));
    const lead = Math.min(m.total * 0.5, reach(r) + 6 + GAP * (col.cars.length - 1));
    col.cars.forEach((car, i) => placeCar(car, m.at(lead - i * GAP)));
    placeCrew(col, m.at(lead - 3));
    if (col.crew) col.crew.root.visible = true;
    col.at = at;
    col.to = to;
    routeLine(col, at, to);
  }
  async function syncColumns(list = []) {
    const seen = new Set();
    for (const [slot, c] of list.entries()) {
      seen.add(c.id);
      const n = Math.max(1, Math.min(3, c.strength | 0 || 1));
      let col = columns.get(c.id);
      if (col && col.cars.length !== n) {
        for (const car of col.cars) group.remove(car);
        col.cars = [];
      }
      if (!col) {
        col = {cars: [], route: null, arrow: null, plate: {el: plate(labelsEl, 'occupier', 'column', 'Column'), at: new T.Vector3(), on: () => true, head: 7}};
        columns.set(c.id, col);
        plates.push(col.plate);
      }
      if (!col.cars.length) col.cars = await Promise.all(Array.from({length: n}, () => vehicle3d('truck').then(v => (group.add(v), v))));
      if (!col.crew) {
        col.crew = await soldiers.figure({side: 'army', crowd: 2});
        group.add(col.crew.root);
      }
      col.plate.el.querySelector('.isl-count').textContent = String(n);
      parkColumn(col, c.at, c.to || null, slot + 1);
      col.plate.at.copy(col.cars[0].position);
    }
    for (const [id, col] of columns)
      if (!seen.has(id)) {
        for (const car of col.cars) group.remove(car);
        if (col.crew) group.remove(col.crew.root);
        routeLine(col, null, null);
        col.plate.el.remove();
        plates.splice(plates.indexOf(col.plate), 1);
        columns.delete(id);
      }
  }

  /** Run step(k) for k from 0 to 1 over MOVE_S seconds (at once under reduced motion); resolves when done. */
  function tween(step) {
    if (reducedMotion) {
      step(1);
      return Promise.resolve();
    }
    return new Promise(resolve => tweens.add({t: 0, step, resolve}));
  }
  /** The band walks from `from` to `to` along the road. */
  async function moveBand(from, to) {
    await ensureBand();
    band.root.visible = true;
    const a = spot(from, to, 4, 0),
      b = spot(to, from, 4, 5);
    const road = roadPath(from, to).filter(p => Math.hypot(p.x - a.x, p.z - a.z) > 1 && Math.hypot(p.x - region(from).x, p.z - region(from).z) > reach(region(from)) + 4 && Math.hypot(p.x - region(to).x, p.z - region(to).z) > reach(region(to)) + 4);
    const m = measure([a, ...road, b]);
    await tween(k => {
      const p = m.at(k * m.total);
      standBand(p.x, p.z, p.dx, p.dz);
    });
    bandAt = to;
    bandVia = from;
  }
  /** Columns drive: moves = [{id, from, to}]. */
  async function moveColumns(moves = []) {
    await Promise.all(
      moves.map(({id, from, to}) => {
        const col = columns.get(id);
        if (!col || !from || !to) return null;
        routeLine(col, null, null);
        if (col.crew) col.crew.root.visible = false; // aboard
        const m = measure(roadPath(from, to)),
          n = col.cars.length;
        const s0 = reach(region(from)) + 6 + GAP * (n - 1),
          s1 = Math.max(s0, m.total - reach(region(to)) - 6);
        return tween(k => {
          const lead = s0 + (s1 - s0) * (k * k * (3 - 2 * k));
          col.cars.forEach((car, i) => placeCar(car, m.at(lead - i * GAP)));
          col.plate.at.copy(col.cars[0].position);
        }).then(() => {
          col.at = to;
          col.to = null;
          // parked where it stopped: the crew gets down beside the lead truck
          if (col.crew) {
            const lead = s1;
            placeCrew(col, m.at(lead - 3));
            col.crew.root.visible = true;
          }
        });
      }),
    );
  }
  function update(dt) {
    for (const tw of tweens) {
      tw.t = Math.min(1, tw.t + dt / MOVE_S);
      tw.step(tw.t);
      if (tw.t >= 1) {
        tweens.delete(tw);
        tw.resolve();
      }
    }
  }
  return {
    group,
    plates,
    placeBand,
    placePickets,
    syncColumns,
    moveBand,
    moveColumns,
    update,
    /** Where the band ('band') or a column's lead vehicle (its id) stands, for tests and close-ups. */
    where(id) {
      const o = id === 'band' ? band?.root : columns.get(id)?.cars[0];
      return o ? o.position.clone() : null;
    },
    get bandAt() {
      return bandAt;
    },
    get moving() {
      return tweens.size > 0;
    },
  };
}
