// Bodycam plates: plays a staged firefight in the real game on a clock we hold, and writes the same shot as several matching videos:
// beauty (game picture with the bodycam lens and camera feel, no HUD, no round mask, no grain), depth (near white: metres = 4 / v - 4),
// clown (one flat colour per soldier, gun and set material, colours listed in legend.json) clay (grey, no textures) and
// guide (clay, with each soldier and gun tinted in its clown colour, so a prompt can say "the purple figure is ...", plus the gunfire:
// flashes, sparks and tracers in yellow, smoke in white) and fx (that gunfire alone, on black).
// 1080p landscape and 1080x1920 vertical come from the same moments. Muted. Needs python3 build.py first, and ffmpeg.
// node tools/dev/loya/capture-plates.mjs <out-dir> [--seconds 5] [--fps 24] [--map embruns] [--seed 7] [--formats wide,tall]
//   [--at x,z]  start here instead of at the spawn (the start is in legend.json), to film the same street again
//   [--passes depth,clown,clay,guide,fx] [--quality high] [--stills n]   --stills n: only n frames spread over the shot, as images, to check a shot
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';
const { capPatch, capSetup } = createRequire(import.meta.url)('./capture-page.js');

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(process.argv[2] || 'capture'), FPS = +arg('fps', 24), SECS = +arg('seconds', 5), STILLS = +arg('stills', 0);
const FORMATS = { wide: { name: 'wide', w: 1920, h: 1080 }, tall: { name: 'tall', w: 1080, h: 1920, fov: 92, vmFov: 78 } };
const fmts = arg('formats', 'wide,tall').split(',').map((f) => FORMATS[f]), passes = arg('passes', 'depth,clown,clay,guide,fx').split(',').filter(Boolean);
const seed = +arg('seed', 7), N = Math.round(FPS * SECS);

/* Seeded random numbers, set again before every step, so a seed gives nearly the same take each run: same street, same
   cast, small timing differences. Not exact, so every format and pass of a take must come from one run */
const seeded = `(() => { let s = 0; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.plateSeed = (n) => { s = Math.imul(${seed} * 1009 + n, 2654435761) | 0; }; plateSeed(0); })();`;
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1920, h: 1080, init: `(${capPatch})();${seeded}`,
  settings: { map: arg('map', 'embruns'), minutes: 60, quality: arg('quality', 'high'), dynres: false, efcLensMask: false, efcLensMaskDefault2: true, efcLens: true, efcLensK: 1, efcBodycam: true } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await page.evaluate(`(${capSetup})(); plateSeed(0); LOCK.fallback = true; startMatch({});`); // in one go: nothing else may draw a random number
  const info = await page.evaluate((at) => {
    EFC_LENS.grain = 0; EFC_BODYCAM.lens.grain = 0;
    for (let i = 0; i < 15; i++) { plateSeed(-1 - i); PLATES.step(1000 / 30); }
    plateSeed(-99); const me = PL.ent; if (at) me.pos.set(at[0], groundHeight(at[0], at[1], 3), at[1]);
    const foes = entities.filter((e) => !e.isPlayer && e.alive);
    /* longest clear street from the start: walk that way, soldiers across it */
    let best = null;
    for (let a = 0; a < 72; a++) {
      const yaw = a * Math.PI / 36, dx = -Math.sin(yaw), dz = -Math.cos(yaw); let r = 2;
      for (; r < 34; r += 1) { const x = me.pos.x + dx * r, z = me.pos.z + dz * r, y = groundHeight(x, z, me.pos.y + 1.5); if (Math.abs(y - me.pos.y) > 0.7 || !lineClear(new V3(me.pos.x, me.pos.y + 1, me.pos.z), new V3(x, y + 1, z))) break; }
      if (!best || r > best.r) best = { r, yaw, dx, dz };
    }
    const cast = foes.slice(0, 4), sx = Math.cos(best.yaw), sz = -Math.sin(best.yaw);
    foes.slice(4).forEach((e) => { e.pos.set(9999, 0, 9999); });
    cast.forEach((e, i) => { const r = Math.min(best.r - 2, 11 + i * 4.5); let s = [-1.6, 1.8, -0.6, 2.6][i];
      let x, z, y; for (;; s *= 0.6) { x = me.pos.x + best.dx * r + sx * s; z = me.pos.z + best.dz * r + sz * s; y = groundHeight(x, z, me.pos.y + 1.5); if (Math.abs(s) < 0.1 || lineClear(new V3(me.pos.x, me.pos.y + 1.4, me.pos.z), new V3(x, y + 1.2, z))) break; }
      e.pos.set(x, y, z); e.vel.set(0, 0, 0); });
    PL.yaw = me.yaw = best.yaw + 0.5; PL.pitch = 0;
    window.PLATE_DIR = { cast, t: 0, cool: 0, dead: 0, me, far: foes.slice(4) };
    return { map: MAPL.id, start: me.pos.toArray(), yaw: best.yaw, clear: best.r, cast: cast.length, gun: armsW(me).def ? armsW(me).def.name : '' };
  }, arg('at', '') ? arg('at').split(',').map(Number) : null);
  console.log(JSON.stringify(info));
  /* The cameraman: walks up the street, finds the nearest soldier, brings the gun over, fires bursts */
  const direct = () => page.evaluate((dt) => {
    const D = PLATE_DIR, me = D.me; D.t += dt; plateSeed(D.n = (D.n || 0) + 1); me.health = 100; me.protT = 0;
    for (const e of D.far) e.pos.set(9999, 0, 9999);
    KEYS.KeyW = D.t < 1.3 || (D.t > 2.6 && D.t < 3.6); KEYS.KeyD = D.t > 1.3 && D.t < 1.9;
    const live = D.cast.filter((e) => e.alive).sort((a, b) => a.pos.distanceTo(me.pos) - b.pos.distanceTo(me.pos)), foe = live[0];
    if (foe !== D.foe) { D.foe = foe; D.cool = 0.35; PL.held = false; }
    D.cool -= dt;
    if (foe) {
      efcWardenAlert(foe, me, MATCH.time);
      const dx = foe.pos.x - me.pos.x, dz = foe.pos.z - me.pos.z, d = Math.hypot(dx, dz), y = Math.atan2(-dx, -dz), p = Math.atan2(foe.pos.y + 1.15 - camera.position.y, d);
      const ey = angDiff(PL.yaw, y), k = 1 - Math.exp(-dt * 7);
      PL.yaw += ey * k + Math.sin(D.t * 3.1) * 0.0015; PL.pitch += (p - PL.pitch) * k;
      PL.adsWant = D.t > 2.7 && D.t < 3.9; const burst = (D.t % 0.75) < 0.45;
      const on = Math.abs(ey) < 0.06 && D.cool < 0 && D.t > 0.8 && burst; if (on && !PL.held) PL.queued = true; PL.held = on;
    } else { PL.held = false; PL.adsWant = false; }
    PLATES.step(dt * 1000);
    return { t: +D.t.toFixed(2), left: live.length, state: entities.reduce((h, e) => h + e.pos.x + e.pos.z * 3 + e.health, 0).toFixed(3) + ' ' + PL.yaw.toFixed(4) };
  }, 1 / FPS);
  fs.mkdirSync(OUT, { recursive: true });
  const want = new Set(STILLS ? Array.from({ length: STILLS }, (_, i) => Math.round((i + 0.5) * N / STILLS)) : Array.from({ length: N }, (_, i) => i));
  const dir = (f, p) => { const d = path.join(OUT, 'frames', f + '-' + p); fs.mkdirSync(d, { recursive: true }); return d; };
  let n = 0; const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const s = await direct(); if (process.env.PLATE_LOG) console.log(i, JSON.stringify(s)); if (!want.has(i)) continue;
    const shot = await page.evaluate(([f, p]) => PLATES.shoot(f, p), [fmts, passes]);
    for (const f in shot) for (const p in shot[f]) fs.writeFileSync(path.join(dir(f, p), String(n).padStart(4, '0') + (p === 'beauty' ? '.jpg' : '.png')), Buffer.from(shot[f][p].split(',')[1], 'base64'));
    n++; if (n % 8 === 1) console.log('frame', i, JSON.stringify(s), Math.round((Date.now() - t0) / 1000) + ' s');
  }
  fs.writeFileSync(path.join(OUT, 'legend.json'), JSON.stringify({ ...info, fps: FPS, frames: n, seed, depth: 'metres = 4 / v - 4, v = grey 0..1, black = sky', clown: await page.evaluate(() => PLATES.legend()) }, null, 1));
  if (!STILLS) for (const f of fmts) for (const p of ['beauty', ...passes])
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir(f.name, p), '%04d.' + (p === 'beauty' ? 'jpg' : 'png')),
      '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-movflags', '+faststart', path.join(OUT, `${f.name}-${p}.mp4`)]);
  if (errors.length) console.log(errors.slice(0, 5));
  console.log('done', OUT, n, 'frames', Math.round((Date.now() - t0) / 1000) + ' s');
} finally { await browser.close(); }
