// Island terrain maths for the campaign map: noise, coastline, heights, region partition and per-region spots (no three.js).
import { REGIONS } from './campaign.js';

/** Look of each region: terrain kind, typical height above the sea and how far its land reaches. */
export const LOOK = {
  doru: { kind: 'village', h: 2.4, R: 15 },
  ilyra: { kind: 'forest', h: 5, R: 17 },
  kervo: { kind: 'hills', h: 7, R: 15 },
  oros: { kind: 'mountain', h: 12, R: 17 },
  vaela: { kind: 'coast', h: 2.6, R: 15 },
  khamsin: { kind: 'plain', h: 1.8, R: 17 },
  simoun: { kind: 'salt', h: 1.1, R: 16 },
  claudov: { kind: 'city', h: 3.2, R: 16 },
};
const ROUGH = { village: 0.5, forest: 0.45, hills: 0.6, mountain: 0.75, coast: 0.4, plain: 0.12, salt: 0.04, city: 0.15 };
export const look = (id) => LOOK[id] || { kind: 'hills', h: 4, R: 15 };

function hash(i, j) {
  let h = (i * 374761393 + j * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth value noise in 0..1. */
export function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x, z) => (noise(x, z) * 0.5 + noise(x * 2.1 + 5.3, z * 2.1 + 3.1) * 0.3 + noise(x * 4.3 + 11, z * 4.3 + 7) * 0.2);

/** Deterministic random numbers in 0..1. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

const CX = REGIONS.reduce((a, r) => a + r.x, 0) / REGIONS.length, CZ = REGIONS.reduce((a, r) => a + r.z, 0) / REGIONS.length;

/** Land mass field: above 0.5 is land. Blobs around each region plus a noisy coastline. */
export function landField(x, z) {
  let s = 0.55 * Math.exp(-((((x - CX) / 40) ** 2 + ((z - CZ) / 24) ** 2) ** 2));
  for (const r of REGIONS) { const R = look(r.id).R; s += Math.exp(-((x - r.x) ** 2 + (z - r.z) ** 2) / (R * R)); }
  return s + (fbm(x * 0.07 + 40, z * 0.07 + 40) - 0.5) * 0.55;
}

function rawHeight(x, z) {
  const f = landField(x, z);
  if (f < 0.5) return Math.max(-5, (f - 0.5) * 14);
  let wsum = 0, h = 0, rough = 0, ridge = 0;
  for (const r of REGIONS) {
    const L = look(r.id), d2 = (x - r.x) ** 2 + (z - r.z) ** 2, w = Math.exp(-d2 / 90) + 1e-6;
    const pass = L.kind === 'mountain' ? 0.45 + 0.75 * smooth(9, 100, Math.abs(x - r.x) ** 2 + (z - r.z) ** 2 * 0.3) : 1;
    wsum += w; h += w * L.h * pass; rough += w * ROUGH[L.kind]; ridge += L.kind === 'mountain' ? w * pass : 0;
  }
  h /= wsum; rough /= wsum; ridge /= wsum;
  const n = fbm(x * 0.12, z * 0.12) - 0.45;
  const rg = 1 - Math.abs(noise(x * 0.09 + 3, z * 0.09 + 9) * 2 - 1);
  const top = h * (1 + n * rough * 1.6) + ridge * rg * 9;
  return 0.35 + smooth(0.5, 0.9, f) * Math.max(0.2, top);
}

/** Region centres with their node, band, column and camp spots (world x/z). */
export const SPOTS = {};
{
  const cx = REGIONS.reduce((s, r) => s + r.x, 0) / REGIONS.length, cz = REGIONS.reduce((s, r) => s + r.z, 0) / REGIONS.length;
  for (const r of REGIONS) {
    const k = r.capital ? 1.7 : 1, dx = cx - r.x, dz = cz - r.z, d = Math.hypot(dx, dz) || 1;
    SPOTS[r.id] = {
      node: [r.x, r.z], band: [r.x - 3.2 * k, r.z + 2.6 * k], column: [r.x + 3.6 * k, r.z + 1.2 * k],
      camp: [r.x + (dx / d) * 6.5 * k, r.z + (dz / d) * 6.5 * k - 1.5], flatH: rawHeight(r.x, r.z),
    };
  }
}

/** Terrain height, flattened around each region node so villages and the fort sit level. */
export function heightAt(x, z) {
  const raw = rawHeight(x, z);
  for (const r of REGIONS) {
    const d = Math.hypot(x - r.x, z - r.z), rad = r.capital ? 7.5 : 4.5;
    if (d < rad) return raw + (Math.max(0.8, SPOTS[r.id].flatH) - raw) * smooth(rad, rad * 0.45, d);
  }
  return raw;
}

/** Distance from a point (domain-warped for organic borders) to every region centre. */
export function regionDistances(x, z, out = new Float32Array(REGIONS.length)) {
  const wx = x + (noise(x * 0.07, z * 0.07) - 0.5) * 9, wz = z + (noise(x * 0.07 + 17, z * 0.07 + 23) - 0.5) * 9;
  for (let i = 0; i < REGIONS.length; i++) out[i] = Math.hypot(wx - REGIONS[i].x, wz - REGIONS[i].z);
  return out;
}

const scratch = new Float32Array(REGIONS.length);
/** Index into REGIONS of the region owning a point (nearest warped centre). */
export function regionIndexAt(x, z) {
  regionDistances(x, z, scratch);
  let best = 0;
  for (let i = 1; i < scratch.length; i++) if (scratch[i] < scratch[best]) best = i;
  return best;
}

/** Region id at a world point, or null over the sea. */
export function regionAt(x, z) {
  return heightAt(x, z) < 0.15 ? null : REGIONS[regionIndexAt(x, z)].id;
}

/** World bounds of the land grid. */
export function bounds() {
  const xs = REGIONS.map((r) => r.x), zs = REGIONS.map((r) => r.z);
  return { x0: Math.min(...xs) - 30, x1: Math.max(...xs) + 30, z0: Math.min(...zs) - 28, z1: Math.max(...zs) + 28 };
}
