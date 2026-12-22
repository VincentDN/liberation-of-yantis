// Measures the island map's frame cost at several points of a war (W75): what the page's own code costs per frame, what is drawn, and
// which functions are hot. Headless numbers say what our code costs, not what frame rate a PC gets: compare cases inside one run.
//   python3 build.py; node tools/dev/island/map-perf.mjs [out.json]
// The window is small (480x270) because the software renderer is slow; the code's cost does not depend on it. W= and H= change it.
// DIST=folder measures another build. CASES=first,late,yantov,sim8,sim13,long26 (sim: a simulated war to that day; long26: a hard one of 26 days, 55 raids)  VIEWS=band,island,city  PROFILE=1 adds the hottest functions of each case. Headless, muted.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {KEY, first, late, yantov} from './island-saves.mjs';
import {simulate} from './campaign-sim.mjs';
import {serve} from '../efc/loya-screens-lib.mjs';
const {chromium} = createRequire(import.meta.url)('playwright');

// a simulated war: the intro is over, and when it was won the ending has been seen (the map of a free island, wrecks and all)
const sim = (days, skill = 1) => () => { const c = simulate({seed: 3, player: 'thorough', skill, clear: 0.8, days}).state; c.world.openingSeen = true; c.ending ||= {day: c.world.clock.day, hour: c.world.clock.hour, seen: true}; c.ending.seen = true; return c; };
const SAVES = {first, late, yantov, sim8: sim(8), sim13: sim(13), long26: sim(60, 0.6)};
const VIEWS = {band: null, island: [0, 0, 700], city: [212, 158, 95]};
const CASES = (process.env.CASES || 'first,late,sim8,sim13,long26').split(','), LOOK = (process.env.VIEWS || 'band,island').split(',');
const FRAMES = Number(process.env.FRAMES || 60), W = Number(process.env.W || 480), H = Number(process.env.H || 270);

const srv = await serve(path.resolve(process.env.DIST || 'dist')), rows = [];
const browser = await chromium.launch({args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
for (const name of CASES) {
  const save = SAVES[name]();
  save.world.clock.speed = 0;
  const ctx = await browser.newContext({viewport: {width: W, height: H}, reducedMotion: 'no-preference'});
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(([k, v]) => { localStorage.setItem(k, v); sessionStorage.setItem('loya-perf', '1'); }, [KEY, JSON.stringify(save)]);
  await page.goto(`${srv.url}/island.html`);
  await page.waitForFunction(() => window.PARP_MAP?.ready, null, {timeout: 180000});
  await page.keyboard.press('Escape');
  for (const view of LOOK) for (const speed of [0, 1]) {
    const cdp = await ctx.newCDPSession(page);
    if (process.env.PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', {interval: 500}); }
    const r = await page.evaluate(async ([at, speed, frames]) => {
      const M = PARP_MAP, {cam, renderer} = M;
      window.dispatchEvent(new KeyboardEvent('keydown', {key: 'd'})); window.dispatchEvent(new KeyboardEvent('keyup', {key: 'd'}));
      if (at) Object.assign(cam, {tx: at[0], tz: at[1], td: at[2], x: at[0], z: at[1], d: at[2]});
      M.setSpeed(speed);
      if (M.hd2d && !M.hd2d.counted) { const draw = M.hd2d.render; renderer.info.autoReset = false; M.hd2d.counted = true; M.hd2d.render = (...a) => { renderer.info.reset(); return draw(...a); }; } // count every pass of a frame
      const wait = n => new Promise(ok => { const f0 = M.performance.frames, t = setInterval(() => { if (M.performance.frames - f0 >= n) { clearInterval(t); ok(); } }, 50); });
      // a still map draws twice a second: nudge the camera so every frame is drawn, as when the player pans
      const nudge = setInterval(() => (cam.tyaw += 0.004), 16);
      await wait(20);
      M.performance.recent.length = 0;
      const t0 = performance.now(), f0 = M.performance.frames;
      await wait(frames);
      clearInterval(nudge);
      const ms = [...M.performance.recent].sort((a, b) => a - b), q = p => +ms[Math.min(ms.length - 1, Math.floor(ms.length * p))].toFixed(2);
      let objects = 0, visible = 0, meshes = 0;
      M.scene.traverse(o => { objects++; if (o.isMesh || o.isSprite || o.isPoints || o.isLine) meshes++; });
      M.scene.traverseVisible(() => visible++);
      const c = M.travel.campaign;
      return {
        median: q(0.5), p95: q(0.95), wall: +((performance.now() - t0) / (M.performance.frames - f0)).toFixed(1),
        calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures,
        programs: renderer.info.programs.length, objects, visible, meshes, dom: document.querySelectorAll('*').length, labels: document.querySelectorAll('#labels *').length,
        parties: c.world.parties.length, alive: c.world.parties.filter(p => p.state !== 'destroyed').length, day: c.world.clock.day, save: JSON.stringify(c).length,
      };
    }, [VIEWS[view], speed, FRAMES]);
    let hot;
    if (process.env.PROFILE) {
      await cdp.send('Profiler.start');
      await page.evaluate(n => new Promise(ok => { const M = PARP_MAP, f0 = M.performance.frames, nudge = setInterval(() => (M.cam.tyaw += 0.004), 16), t = setInterval(() => { if (M.performance.frames - f0 >= n) { clearInterval(t); clearInterval(nudge); ok(); } }, 50); }), FRAMES);
      const {profile} = await cdp.send('Profiler.stop'), self = new Map(), dts = profile.timeDeltas, byId = new Map(profile.nodes.map(n => [n.id, n]));
      profile.samples.forEach((id, i) => { const n = byId.get(id), f = n.callFrame, k = `${f.functionName || '(anon)'} ${f.url.split('/').slice(-2).join('/')}:${f.lineNumber + 1}`; self.set(k, (self.get(k) || 0) + (dts[i] || 0) / 1000); });
      const total = [...self.values()].reduce((a, b) => a + b, 0);
      hot = [...self].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${(v / total * 100).toFixed(1)}% ${k}`);
    }
    await page.evaluate(() => PARP_MAP.setSpeed(0));
    rows.push({case: name, view, speed, ...r, errors: errors.length, hot});
    console.log(`${name.padEnd(7)} ${view.padEnd(7)} speed ${speed}  code ${String(r.median).padStart(6)} ms (95 %: ${r.p95})  frame ${r.wall} ms  ${r.calls} draws  ${(r.tris / 1000).toFixed(0)}k tris  ${r.visible}/${r.objects} objects  ${r.dom} dom  day ${r.day}  ${r.alive}/${r.parties} parties${errors.length ? '  ERRORS ' + errors[0] : ''}`);
    if (hot) console.log('   ' + hot.join('\n   '));
  }
  await ctx.close();
}
await browser.close(); srv.close();
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(rows, null, 1));
