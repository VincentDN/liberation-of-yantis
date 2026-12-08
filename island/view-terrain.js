// Yantis's ground, ported from Partisan's map/terrain.js: the heightfield mesh painted by height and slope with five aerial
// textures at two scales, the regions' owner colours with a bright line on each border (Bannerlord's political view), cloud
// shadows, and (LoYa) a lift on the hovered and selected region. paint(owners) recolours the regions when ownership changes.
import * as T from 'three';
import {SNOWLINE, FACTIONS, REGIONS, regionAt} from './geo.js';

const TEX = name => new URL(`./assets/terrain/${name}.jpg`, import.meta.url).href;
const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [2, 0],
  [0, 2],
  [-2, 0],
  [0, -2],
];

/**
 * The territory textures: tTerritory rgb = owner's colour, a = border (1 on a frontier, 0.55 between regions of one side);
 * tRegion r = the region's index (for the highlight). paint({regionId: 'resistance'|'occupier'}) redraws the colours.
 */
function territory(field) {
  const W = 480,
    H = Math.round((W * field.d) / field.w);
  const owner = new Uint8Array(W * H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) owner[j * W + i] = REGIONS.indexOf(regionAt((i / (W - 1) - 0.5) * field.w, (j / (H - 1) - 0.5) * field.d));
  const data = new Uint8Array(W * H * 4),
    ids = new Uint8Array(W * H * 4);
  for (let k = 0; k < W * H; k++) ids[k * 4] = owner[k] * 16;
  const tex = new T.DataTexture(data, W, H, T.RGBAFormat);
  tex.colorSpace = T.SRGBColorSpace;
  tex.magFilter = tex.minFilter = T.LinearFilter;
  const idTex = new T.DataTexture(ids, W, H, T.RGBAFormat);
  idTex.magFilter = idTex.minFilter = T.NearestFilter;
  idTex.needsUpdate = true;
  const colours = Object.fromEntries(Object.entries(FACTIONS).map(([id, f]) => [id, new T.Color(f.color)]));
  function paint(owners) {
    const side = REGIONS.map(r => (owners[r.id] === 'resistance' ? 'resistance' : 'occupier'));
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const k = j * W + i,
          p = owner[k],
          c = colours[side[p]];
        data[k * 4] = c.r * 255;
        data[k * 4 + 1] = c.g * 255;
        data[k * 4 + 2] = c.b * 255;
        // a border wherever a neighbour within 2 texels belongs to another region (thicker between sides)
        let edge = 0;
        for (const [di, dj] of NEIGHBOURS) {
          const q = owner[Math.min(H - 1, Math.max(0, j + dj)) * W + Math.min(W - 1, Math.max(0, i + di))];
          if (q !== p) edge = Math.max(edge, side[q] !== side[p] ? 1 : Math.abs(di) + Math.abs(dj) === 1 ? 0.55 : 0);
        }
        data[k * 4 + 3] = edge * 255;
      }
    tex.needsUpdate = true;
  }
  paint({});
  return {tex, idTex, paint};
}

export function buildTerrain(field, {anisotropy = 4} = {}) {
  const geo = new T.PlaneGeometry(field.w, field.d, field.cols - 1, field.rows - 1);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let k = 0; k < pos.count; k++) pos.setY(k, field.h[k]);
  geo.computeVertexNormals();

  const terr = territory(field);
  const loader = new T.TextureLoader();
  const load = name => {
    const t = loader.load(TEX(name));
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = anisotropy;
    return t;
  };
  const uniforms = {
    tSand: {value: load('aerial_beach_01')},
    tGrass: {value: load('aerial_grass_rock')},
    tDry: {value: load('dry_ground_rocks')},
    tRock: {value: load('aerial_rocks_02')},
    tSnow: {value: load('snow_field_aerial')},
    tTerritory: {value: terr.tex},
    tRegion: {value: terr.idTex},
    uHover: {value: -1},
    uSelected: {value: -1},
    uSize: {value: new T.Vector2(field.w, field.d)},
    uSnow: {value: SNOWLINE},
    uTime: {value: 0},
    uPolitical: {value: 0.35}, // how strongly the provinces show (rises as the camera climbs)
    uWash: {value: 0}, // LoYa: extra owner colour over the land at the whole-island view, so ownership reads at a glance
  };
  const mat = new T.MeshStandardMaterial({roughness: 0.95, metalness: 0});
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorld; varying vec3 vWNormal;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvWorld = (modelMatrix * vec4(transformed, 1.0)).xyz; vWNormal = normalize(mat3(modelMatrix) * objectNormal);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform sampler2D tSand, tGrass, tDry, tRock, tSnow, tTerritory, tRegion; uniform vec2 uSize; uniform float uSnow, uTime, uPolitical, uWash, uHover, uSelected;
varying vec3 vWorld; varying vec3 vWNormal;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm2(vec2 p) { return vnoise(p) * 0.5 + vnoise(p * 2.1) * 0.25 + vnoise(p * 4.3) * 0.125; }
// one texture at two scales, so the repeats break up
vec3 tex2(sampler2D t, vec2 p) { return mix(texture2D(t, p / 26.0).rgb, texture2D(t, p / 97.0 + 0.37).rgb, 0.45); }`,
      )
      .replace(
        '#include <map_fragment>',
        `{
  vec2 p = vWorld.xz;
  float h = vWorld.y;
  float slope = 1.0 - clamp(vWNormal.y, 0.0, 1.0);
  float n = fbm2(p / 38.0), n2 = fbm2(p / 9.0 + 7.0);
  // LoYa: the warm Mediterranean palette of the v1 island (olive maquis, ochre dry grass, warm sand, sun-baked rock)
  vec3 sand = tex2(tSand, p) * vec3(1.12, 1.03, 0.84);
  vec3 grass = tex2(tGrass, p) * vec3(0.9, 0.98, 0.58); // olive, not spring green
  vec3 dry = tex2(tDry, p) * vec3(1.04, 0.95, 0.76); // ochre dry grass
  vec3 rock = tex2(tRock, p) * vec3(1.04, 0.95, 0.84);
  vec3 snow = tex2(tSnow, p) * 1.12;
  // lowland: green in the hollows, dry Mediterranean scrub on the knolls and in patches
  float dryness = smoothstep(0.5, 0.7, n + h * 0.005) * 0.85;
  vec3 c = mix(grass, dry, dryness);
  // beaches along the water line
  c = mix(c, sand, smoothstep(2.6, 0.8, h + n2 * 1.2));
  // rock on the steep and the high ground
  float rocky = max(smoothstep(0.28, 0.45, slope + n2 * 0.08), smoothstep(30.0, 44.0, h + n * 8.0));
  c = mix(c, rock, rocky);
  // snow above the snowline, sliding off the steepest faces
  float snowy = smoothstep(uSnow - 4.0, uSnow + 3.0, h + (n - 0.5) * 12.0) * (1.0 - smoothstep(0.55, 0.75, slope));
  c = mix(c, snow, snowy);
  // the provinces: a light tint of the owner's colour (the warm land still shows through) and a line on the borders, strong on the
  // frontier between the sides, faint between regions of one side
  vec4 terr = texture2D(tTerritory, vec2(p.x / uSize.x + 0.5, p.y / uSize.y + 0.5));
  float onLand = smoothstep(0.0, 1.5, h);
  c = mix(c, c * mix(vec3(1.0), terr.rgb * 2.2, 0.5), (0.03 + 0.05 * uPolitical + uWash) * onLand);
  float line = smoothstep(0.6, 1.0, terr.a) + smoothstep(0.3, 0.6, terr.a) * 0.3;
  c = mix(c, terr.rgb * 1.3 + 0.08, line * (0.45 + 0.4 * uPolitical) * onLand);
  // the region under the cursor lifts a little, the selected one more (LoYa)
  float idx = floor(texture2D(tRegion, vec2(p.x / uSize.x + 0.5, p.y / uSize.y + 0.5)).r * 255.0 / 16.0 + 0.5);
  float lift = (idx == uSelected ? 0.3 : 0.0) + (idx == uHover ? 0.16 : 0.0);
  c = mix(c, terr.rgb * 1.25 + 0.12, lift * onLand);
  // cloud shadows drifting west to east
  float cloud = smoothstep(0.55, 0.75, fbm2(p / 160.0 + vec2(uTime * 0.012, uTime * 0.004)));
  c *= 1.0 - cloud * 0.28;
  diffuseColor.rgb = c;
}`,
      );
  };
  const mesh = new T.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  mesh.name = 'terrain';
  return {mesh, uniforms, paint: terr.paint};
}
