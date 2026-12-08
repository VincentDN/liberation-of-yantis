// Occupier vehicles on the island, ported from Partisan's map/vehicles.js and shared/model-cache.js: each GLB parsed once, cloned per use.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const VEHICLE_SCALE = 1.3;
// back: the file's cab ends up at -x once its long side is laid along x, so it is turned round (Partisan's convoy bug: trucks drove
// backwards; checked on the island close-ups against the column's route arrow)
const VEHICLES = {
  matv: {file: 'matv.glb', length: 6.3},
  truck: {file: 'army-truck.glb', length: 8, back: true},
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

/** A vehicle laid along +x (its front), wheels on y = 0, at token scale. */
export async function vehicle3d(id) {
  const v = VEHICLES[id];
  const model = await loadModel(new URL(`./assets/models/${v.file}`, import.meta.url).href);
  const holder = new T.Group();
  holder.add(model);
  model.updateMatrixWorld(true);
  let box = new T.Box3().setFromObject(model);
  const size = box.getSize(new T.Vector3());
  if (size.z > size.x) model.rotation.y = Math.PI / 2; // the long side along x
  if (v.back) model.rotation.y += Math.PI; // the cab to +x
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
