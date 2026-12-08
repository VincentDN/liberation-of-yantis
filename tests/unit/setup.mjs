// Lets Node resolve the browser import map's bare 'three' to the vendored build, so game modules load in unit tests.
import { register } from 'node:module';

register('data:text/javascript,' + encodeURIComponent(`
const url = new URL('../../vendor/three/three.module.js', ${JSON.stringify(import.meta.url)}).href;
const addons = new URL('../../vendor/three/addons/', ${JSON.stringify(import.meta.url)}).href;
export async function resolve(spec, ctx, next) {
  if (spec === 'three') return { url, shortCircuit: true };
  if (spec.startsWith('three/addons/')) return { url: addons + spec.slice(13), shortCircuit: true };
  return next(spec, ctx);
}
`));
