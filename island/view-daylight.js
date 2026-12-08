// Day and night on the island, ported from Partisan's map/daylight.js and shared/campaign/daylight.js: sun, sky and haze dim and turn blue at night.
import * as T from 'three';

const NIGHT_SKY = new T.Color('#1c2740'),
  NIGHT_SUN = new T.Color('#9fb4e0');

const smooth = t => t * t * (3 - 2 * t);

/** 1 in full day, 0 in full night, eased through dawn (05-07) and dusk (18-21). */
export function daylight(hour) {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 7 && h < 18) return 1;
  if (h >= 21 || h < 5) return 0;
  return smooth(h < 12 ? (h - 5) / 2 : 1 - (h - 18) / 3);
}

/** lights: {scene, sun, hemi, renderer}. Returns apply(hour) -> true when the light changed enough to redraw. */
export function createDaylight({scene, sun, hemi, renderer}) {
  const sky = scene.background.clone(),
    sunColor = sun.color.clone(),
    base = {sun: sun.intensity, hemi: hemi.intensity, exposure: renderer.toneMappingExposure};
  let last = -1;
  return function apply(hour) {
    const d = daylight(hour);
    if (Math.abs(d - last) < 0.01) return false;
    last = d;
    scene.background.copy(NIGHT_SKY).lerp(sky, d);
    scene.fog.color.copy(scene.background);
    sun.color.copy(NIGHT_SUN).lerp(sunColor, d);
    sun.intensity = base.sun * (0.2 + 0.8 * d);
    hemi.intensity = base.hemi * (0.5 + 0.5 * d);
    renderer.toneMappingExposure = base.exposure * (0.75 + 0.25 * d);
    return true;
  };
}
