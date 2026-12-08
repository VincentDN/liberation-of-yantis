// Live markers on the campaign map: owner flags, the band's banner, the rebel camp, Occupier columns with dashed arrows, rings.
import * as THREE from 'three';
import { REGIONS } from './campaign.js';
import { heightAt, SPOTS } from './campaign-island-terrain.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
export const OWNER_HEX = { resistance: 0x3f9a4c, occupier: 0xc0392b };
const at = (mesh, x, y, z) => { mesh.position.set(x, y, z); return mesh; };
const ground = ([x, z]) => new THREE.Vector3(x, Math.max(heightAt(x, z), 0.3), z);
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();

/** A cloth plane hanging from x = 0, with a flutter(t, amp) that waves its free end. */
function cloth(w, h, segs = 6) {
  const geo = new THREE.PlaneGeometry(w, h, segs, 2).translate(w / 2, 0, 0);
  const rest = Float32Array.from(geo.attributes.position.array);
  geo.userData.flutter = (t, amp) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = rest[i * 3]; p.array[i * 3 + 2] = Math.sin(x * 2.2 - t * 5) * amp * (x / w); }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return geo;
}

export function buildMarkers(fortTop) {
  const group = new THREE.Group();
  group.name = 'markers';
  // Region flags: one pole and one owner-coloured flag per region (instanced, coloured in sync()).
  const flagGeo = cloth(1.5, 0.95), flagMat = lam(0xffffff, { side: THREE.DoubleSide });
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 3.2, 5), lam(0x4a3b2a), REGIONS.length);
  const flags = new THREE.InstancedMesh(flagGeo, flagMat, REGIONS.length);
  const foot = {};
  REGIONS.forEach((r, i) => {
    const base = r.capital && fortTop ? fortTop.clone() : ground(SPOTS[r.id].node);
    foot[r.id] = base;
    poles.setMatrixAt(i, m4.compose(v.copy(base).add(sc.set(0, 1.6, 0)), q.identity(), sc.set(1, 1, 1)));
    flags.setMatrixAt(i, m4.compose(v.copy(base).add(sc.set(0, 2.7, 0)), q.identity(), sc.set(1, 1, 1)));
    flags.setColorAt(i, col.set(OWNER_HEX.occupier));
  });
  poles.name = 'region-poles'; flags.name = 'region-flags';

  // The band: a tall yellow banner with a gold finial on a ring, clearly the player's piece.
  const band = new THREE.Group();
  band.name = 'band';
  const bannerGeo = cloth(2.6, 1.7, 8);
  const banner = new THREE.Mesh(bannerGeo, lam(0xf5c531, { side: THREE.DoubleSide, emissive: 0x3a2a00 }));
  banner.position.set(0.1, 4.3, 0);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), lam(0x2b2b2b));
  star.position.set(1.4, 4.3, 0.05); star.scale.set(1, 1, 0.25);
  band.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 5.4, 6).translate(0, 2.7, 0), lam(0x3b2c1c)), banner, star,
    at(new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), lam(0xffe08a, { emissive: 0x6a5000 })), 0, 5.55, 0),
    at(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 0.3, 10), lam(0xf5c531)), 0, 0.1, 0));

  // The camp: three tents round a fire.
  const camp = new THREE.Group();
  camp.name = 'camp';
  const tents = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1.3, 4), lam(0x6d6a3c), 3);
  [[-1.4, 0.4, 0.3], [1.2, 0.8, 1.1], [0.1, -1.4, 0.7]].forEach(([x, z, r], i) => tents.setMatrixAt(i, m4.compose(v.set(x, 0.6, z), q.setFromAxisAngle(up, r), sc.set(0.9, 1, 1.2))));
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 5), new THREE.MeshBasicMaterial({ color: 0xff8a2a }));
  fire.position.y = 0.45;
  const logs = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.15, 6), lam(0x4a3426));
  logs.position.y = 0.08;
  camp.add(tents, fire, logs);
  camp.scale.setScalar(1.4);
  band.scale.setScalar(1.35);

  // Occupier columns: dark red trucks (one per strength), dashed arrows to their target.
  const MAX = 24, trucks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lam(0x6e1c16), MAX);
  const cabs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lam(0x3a1210), MAX);
  const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.14, 0.38), new THREE.MeshBasicMaterial({ color: 0xd8301f }), 320);
  const heads = new THREE.InstancedMesh(new THREE.ConeGeometry(0.85, 1.7, 3).rotateX(Math.PI / 2).scale(1, 0.15, 1), new THREE.MeshBasicMaterial({ color: 0xd8301f }), 12);
  for (const m of [trucks, cabs, dashes, heads]) m.count = 0;
  dashes.renderOrder = 3; heads.renderOrder = 3;

  // Hover and selection rings, drawn on top of the terrain.
  const ring = (color, opacity, r0, r1) => Object.assign(new THREE.Mesh(new THREE.RingGeometry(r0, r1, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false })), { renderOrder: 5, visible: false });
  const hoverRing = ring(0xffffff, 0.55, 4.6, 5.1), selectRing = ring(0xffd54a, 0.95, 4.4, 5.3);
  group.add(poles, flags, band, camp, trucks, cabs, dashes, heads, hoverRing, selectRing);

  let paths = [];
  /** Places columns and their arrows from the campaign. */
  function setColumns(columns) {
    let t = 0;
    paths = [];
    const perRegion = {};
    columns.forEach((c, ci) => {
      if (!SPOTS[c.at]) return;
      const k = (perRegion[c.at] = (perRegion[c.at] ?? -1) + 1);
      const [sx, sz] = SPOTS[c.at].column, at = new THREE.Vector3(sx + k * 0.4, 0, sz + k * 2.4);
      const aim = c.to && SPOTS[c.to] ? new THREE.Vector3(...[SPOTS[c.to].node[0], 0, SPOTS[c.to].node[1]]) : at.clone().add(v.set(1, 0, 0));
      const dir = aim.clone().sub(at).setY(0).normalize(), yaw = Math.atan2(dir.x, dir.z);
      for (let i = 0; i < Math.min(3, Math.max(1, c.strength | 0)) && t < MAX; i++, t++) {
        const p = at.clone().addScaledVector(dir, -i * 2.3), y = Math.max(heightAt(p.x, p.z), 0.3);
        q.setFromAxisAngle(up, yaw);
        trucks.setMatrixAt(t, m4.compose(v.set(p.x, y + 0.6, p.z).addScaledVector(dir, -0.25), q, sc.set(1.05, 1.0, 1.5)));
        cabs.setMatrixAt(t, m4.compose(v.set(p.x, y + 0.45, p.z).addScaledVector(dir, 0.85), q, sc.set(0.95, 0.7, 0.6)));
      }
      if (c.to && SPOTS[c.to] && c.to !== c.at) {
        const a = at.clone().addScaledVector(dir, 1.6), b = aim.clone().addScaledVector(dir, -5);
        if (b.clone().sub(a).dot(dir) > 1) paths.push({ a, b, dir, yaw, ci });
      }
    });
    trucks.count = cabs.count = t;
    trucks.instanceMatrix.needsUpdate = cabs.instanceMatrix.needsUpdate = true;
    layDashes(0);
  }
  /** Lays the dashes along every path, shifted by phase (0..1) so they march toward the target. */
  function layDashes(phase) {
    let d = 0;
    paths.forEach((p, h) => {
      const len = p.b.distanceTo(p.a), n = Math.floor(len / 1.6);
      q.setFromAxisAngle(up, p.yaw - Math.PI / 2);
      for (let i = 0; i < n && d < 320; i++) {
        const s = Math.min(len, (i + phase) * 1.6), x = p.a.x + p.dir.x * s, z = p.a.z + p.dir.z * s;
        dashes.setMatrixAt(d++, m4.compose(v.set(x, Math.max(heightAt(x, z), 0.1) + 0.35, z), q, sc.set(0.9, 1, 1)));
      }
      q.setFromAxisAngle(up, p.yaw);
      if (h < 12) heads.setMatrixAt(h, m4.compose(v.set(p.b.x, Math.max(heightAt(p.b.x, p.b.z), 0.1) + 0.45, p.b.z), q, sc.set(1, 1, 1)));
    });
    dashes.count = d; heads.count = Math.min(12, paths.length);
    dashes.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
  }

  const set = (obj, spot) => obj.position.copy(ground(spot));
  return {
    group, flags, foot, band, camp, hoverRing, selectRing, setColumns,
    setOwner(i, hex) { flags.setColorAt(i, col.set(hex)); flags.instanceColor.needsUpdate = true; },
    placeBand(id) { band.visible = !!SPOTS[id]; if (SPOTS[id]) set(band, SPOTS[id].band); },
    placeCamp(id) { camp.visible = !!SPOTS[id]; if (SPOTS[id]) set(camp, SPOTS[id].camp); },
    ring(r, id) { r.visible = !!SPOTS[id]; if (SPOTS[id]) r.position.copy(ground(SPOTS[id].node)).add(v.set(0, 0.3, 0)); },
    animate(t) {
      flagGeo.userData.flutter(t, 0.18);
      bannerGeo.userData.flutter(t * 1.1, 0.28);
      fire.scale.set(1 + Math.sin(t * 17) * 0.12, 1 + Math.sin(t * 13 + 1) * 0.22, 1);
      const p = 1 + Math.sin(t * 3) * 0.05;
      selectRing.scale.set(p, 1, p);
      if (paths.length) layDashes((t * 0.6) % 1);
    },
  };
}
