// One shared island for the title, overworld and debrief screens, so it is built once per page.
import { buildIsland } from './island.js';

let world = null;
export const getIsland = () => (world ??= buildIsland());
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
