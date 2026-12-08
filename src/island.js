// Low-poly Yantis for the title and overworld: faceted island split into owner-tinted regions, props, markers, picking.
import * as THREE from 'three';
import { REGIONS } from './campaign.js';
import { regionAt, SPOTS, heightAt } from './campaign-island-terrain.js';
import { buildLand, buildRoads, buildSea } from './campaign-island-land.js';
import { buildProps } from './campaign-island-props.js';
import { buildMarkers, OWNER_HEX } from './campaign-island-markers.js';

const TINT = { resistance: new THREE.Color(0x45b052), occupier: new THREE.Color(0xc23a2c) };
const FALLBACK = { regions: Object.fromEntries(REGIONS.map((r) => [r.id, r.start === 'resistance' ? { owner: 'resistance', control: 0 } : { owner: 'occupier', control: 100 }])), band: 'doru' };

/** Builds the island scene. See the returned object for the API used by the title and overworld screens. */
export function buildIsland() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xb4cfd2);
  scene.fog = new THREE.Fog(0xb4cfd2, 170, 430);
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.3);
  sun.position.set(-50, 80, 40);
  scene.add(sun, new THREE.HemisphereLight(0xd6e8ec, 0x5c4f38, 1.25));

  const land = buildLand(), sea = buildSea(), props = buildProps();
  const fortTop = props.getObjectByName('fort')?.userData.top;
  const markers = buildMarkers(fortTop);
  scene.add(land.mesh, land.borders, buildRoads(), sea, props, markers.group);

  const colour = land.mesh.geometry.attributes.color, mix = REGIONS.map(() => new THREE.Color()), amount = new Float32Array(REGIONS.length);
  const bright = new Float32Array(REGIONS.length).fill(1);
  let state = FALLBACK, hover = null, selected = null, t = 0;

  function paint() {
    REGIONS.forEach((r, i) => {
      const s = state.regions?.[r.id] || FALLBACK.regions[r.id];
      mix[i].copy(TINT[s.owner] || TINT.occupier);
      amount[i] = s.owner === 'resistance' ? 0.34 : 0.1 + 0.23 * Math.min(1, Math.max(0, (s.control ?? 100) / 100));
      bright[i] = r.id === selected ? 1.28 : r.id === hover ? 1.15 : 1;
      markers.setOwner(i, OWNER_HEX[s.owner] || OWNER_HEX.occupier);
    });
    const b = land.base, out = colour.array, reg = land.region;
    for (let v = 0; v < reg.length; v++) {
      const i = reg[v], o = v * 3;
      if (i === 255) { out[o] = b[o]; out[o + 1] = b[o + 1]; out[o + 2] = b[o + 2]; continue; }
      const k = amount[i], m = mix[i], br = bright[i];
      out[o] = (b[o] + (m.r - b[o]) * k) * br; out[o + 1] = (b[o + 1] + (m.g - b[o + 1]) * k) * br; out[o + 2] = (b[o + 2] + (m.b - b[o + 2]) * k) * br;
    }
    colour.needsUpdate = true;
  }

  /** Mirrors a campaign: owner tint by control, band, camp, Occupier columns. */
  function sync(c) {
    state = c || FALLBACK;
    paint();
    markers.placeBand(state.band || 'doru');
    markers.placeCamp(state.camp || 'doru');
    markers.setColumns(state.columns || []);
  }

  const ray = new THREE.Raycaster();
  /** Region id under the pointer (ndc in -1..1), or null over the sea. */
  function pick(ndc, camera) {
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(land.mesh, false)[0];
    if (!hit || hit.point.y < 0.15) return null;
    return regionAt(hit.point.x, hit.point.z);
  }

  /** World point above a region node, where a DOM label goes. */
  function anchor(id) {
    const S = SPOTS[id];
    if (!S) return null;
    const r = REGIONS.find((q) => q.id === id), y = r.capital && fortTop ? fortTop.y + 2.2 : Math.max(heightAt(S.node[0], S.node[1]), 0.3) + 4.6;
    return new THREE.Vector3(S.node[0], y, S.node[1]);
  }

  function setHover(id) { if (id === hover) return; hover = id ?? null; markers.ring(markers.hoverRing, hover === selected ? null : hover); paint(); }
  function setSelected(id) { if (id === selected) return; selected = id ?? null; markers.ring(markers.selectRing, selected); markers.ring(markers.hoverRing, hover === selected ? null : hover); paint(); }

  /** Gentle animation: sea, flags, fire, ring pulse, marching arrows. Nothing moves when reducedMotion is true. */
  function update(dt, reducedMotion) {
    if (reducedMotion) return;
    t += dt;
    sea.userData.wave(t);
    markers.animate(t);
  }

  sync(FALLBACK);
  return { scene, sync, pick, setHover, setSelected, anchor, update, regions: REGIONS.map((r) => r.id) };
}
