// Low-poly Yantis for the title and overworld: a faceted island mesh, sea, sun, and one marker per region coloured by owner.
import * as THREE from 'three';
import { REGIONS } from './campaign.js';

const OWNER = { resistance: 0x3f8f4a, occupier: 0xb23a2a };

function islandHeight(x, z) {
  const r = Math.hypot(x / 52, z / 40);
  const bumps = Math.sin(x * 0.17) * Math.cos(z * 0.21) * 2.2 + Math.sin(x * 0.05 + z * 0.08) * 3;
  return Math.max(-2, (1 - r) * 9 + bumps * (1 - r));
}

export function buildIsland() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fb4b8);
  scene.fog = new THREE.Fog(0x9fb4b8, 90, 220);
  const geo = new THREE.PlaneGeometry(130, 100, 64, 50).rotateX(-Math.PI / 2).toNonIndexed();
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, islandHeight(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x8a8a5c, flatShading: true }));
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x3d6670 }));
  sea.position.y = 0.2;
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
  sun.position.set(-40, 60, 30);
  scene.add(land, sea, sun, new THREE.HemisphereLight(0xcfe0e6, 0x4a4433, 1.1));

  const markers = {};
  for (const r of REGIONS) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r.capital ? 2.2 : 1.5, r.capital ? 2.2 : 1.5, 3, 6), new THREE.MeshLambertMaterial({ color: OWNER.occupier, flatShading: true }));
    m.position.set(r.x, islandHeight(r.x, r.z) + 1.5, r.z);
    m.userData.region = r.id;
    markers[r.id] = m;
    scene.add(m);
  }
  const band = new THREE.Mesh(new THREE.ConeGeometry(1.2, 3, 4), new THREE.MeshLambertMaterial({ color: 0xf1c75b, flatShading: true }));
  scene.add(band);

  /** Colours markers from the campaign and stands the band on its region. */
  function sync(c) {
    for (const [id, m] of Object.entries(markers)) m.material.color.setHex(OWNER[c.regions[id].owner]);
    const b = markers[c.band].position;
    band.position.set(b.x, b.y + 3.5, b.z);
  }
  return { scene, markers, band, sync };
}
