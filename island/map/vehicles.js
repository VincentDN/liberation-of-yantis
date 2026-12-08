// Shared 3-D convoy models for both campaign map styles; no operator rig or weapon dependencies.
import * as T from 'three';
import {loadModel} from 'pp/shared/model-cache.js';
const VEHICLE_SCALE = 1.3;

// ---------- vehicles ----------
// LoYa: every Occupier vehicle is Claudov's own army truck (armyTruckBuild), baked by tools/dev/island/bake-trucks.mjs with its cab
// toward -z; yaw turns that front to +x so a truck faces the way it drives (Partisan's quarter turn put the cab at the back).
// wreck: the same truck burnt, for the aftermath of an ambush.
const TRUCK = {file: 'occupier-truck.glb', yaw: -Math.PI / 2, length: 8};
const VEHICLES = {
  matv: {...TRUCK, length: 7},
  truck: TRUCK,
  humvee: {...TRUCK, length: 6.5},
  wreck: {...TRUCK, file: 'occupier-truck-wreck.glb'},
};
/** A vehicle laid along +x (its front), wheels on y = 0, at token scale. */
export async function vehicle3d(id) {
  const v = VEHICLES[id];
  const model = await loadModel(new URL(import.meta.resolve(`pp/assets/models/vehicles/${v.file}`)).href);
  const holder = new T.Group();
  holder.add(model);
  model.updateMatrixWorld(true);
  let box = new T.Box3().setFromObject(model);
  const size = box.getSize(new T.Vector3());
  if (v.yaw !== undefined) model.rotation.y = v.yaw; // LoYa: the cab to +x
  else if (size.z > size.x) model.rotation.y = Math.PI / 2; // the long side along x
  model.updateMatrixWorld(true);
  box = new T.Box3().setFromObject(model);
  const s = (v.length * VEHICLE_SCALE) / box.getSize(new T.Vector3()).x;
  model.scale.multiplyScalar(s);
  model.updateMatrixWorld(true);
  box = new T.Box3().setFromObject(model);
  const c = box.getCenter(new T.Vector3());
  model.position.sub(new T.Vector3(c.x, box.min.y, c.z));
  holder.traverse(o => o.isMesh && (o.castShadow = true));
  return holder;
}
