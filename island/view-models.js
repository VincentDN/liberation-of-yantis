// Occupier vehicles on the island, ported from Partisan's map/vehicles.js and shared/model-cache.js: each GLB parsed once, cloned per use.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const VEHICLE_SCALE = 1.3;
// Claudov's own army truck, baked by tools/dev/island/bake-trucks.mjs: metres, wheels on y = 0, cab toward -z (the engine's convention).
// yaw turns the file's front to +x: a turn of -90 degrees about y takes -z to +x. Length: the token length along x (8 m at token scale, as
// the trucks it replaced); the wreck keeps the clean truck's scale so the two read as the same vehicle.
const VEHICLES = {
  truck: {file: 'occupier-truck.glb', yaw: -Math.PI / 2, length: 8},
  wreck: {file: 'occupier-truck-wreck.glb', yaw: -Math.PI / 2, like: 'truck'},
};
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const parsed = new Map(); // url -> Promise<scene template>

/** Parse a GLB once (later calls share the promise); the template itself is never shown. */
export function loadTemplate(url) {
  if (!parsed.has(url))
    parsed.set(
      url,
      loader.loadAsync(url).then(gltf => {
        gltf.scene.traverse(o => o.isMesh && (o.geometry.userData.shared = true));
        return gltf.scene;
      }),
    );
  const p = parsed.get(url);
  p.catch(() => parsed.delete(url)); // a failed fetch can be retried
  return p;
}
/** A fresh copy of the file's scene to place, pose or take apart. */
export const loadModel = async url => (await loadTemplate(url)).clone(true);

const fileUrl = id => new URL(`./assets/models/${VEHICLES[id].file}`, import.meta.url).href;
/** The scale that brings vehicle `id` (or the one it is `like`) to its token length. */
async function vehicleScale(id) {
  const v = VEHICLES[VEHICLES[id].like || id];
  const box = new T.Box3().setFromObject(await loadTemplate(fileUrl(VEHICLES[id].like || id)));
  return (v.length * VEHICLE_SCALE) / box.getSize(new T.Vector3()).z; // (the file's length runs along z)
}

/** A vehicle laid along +x (its front, the way it drives), wheels on y = 0, at token scale. */
export async function vehicle3d(id) {
  const v = VEHICLES[id];
  const [model, s] = await Promise.all([loadModel(fileUrl(id)), vehicleScale(id)]);
  const holder = new T.Group();
  holder.add(model);
  model.rotation.y = v.yaw; // the cab to +x
  model.scale.multiplyScalar(s);
  model.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(model);
  const c = box.getCenter(new T.Vector3());
  model.position.sub(new T.Vector3(c.x, box.min.y, c.z));
  // (the files carry no normals: GLTFLoader shades them flat, the island props' low-poly look)
  holder.traverse(o => o.isMesh && ((o.castShadow = true), (o.material.flatShading = true)));
  return holder;
}
