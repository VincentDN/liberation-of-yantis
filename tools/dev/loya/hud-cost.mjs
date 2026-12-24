// LoYa: what the page around the 3D picture costs the browser per picture in a big fight (style, layout, paint): time outside our own code, which the
// game's recorder does not see. Headless, nothing drawn in 3D, the game's frames in the browser's own rhythm.
// node hud-cost.mjs [battle] [size] [secs]   env: W,H  QUALITY=low  RATE=3 (the processor slowed down by Chrome)  FN=1 (our own functions too)  PRE='code run in the page first'  WHY=1 (what made elements change; slows it down)  SEL=1 (time per CSS selector, too)
// battle 'raid': an ordinary raid (12 Occupiers, one ally) on the map in MAP=lotissement instead of a battle.
// Prints ms a picture per kind of work and which elements were made to change most. ms are this machine's: compare runs.
import { openGame } from '../efc/harness.mjs';
const [id = 'suburbs', size = 'heavy', secs = '10'] = process.argv.slice(2), E = process.env;
const { browser, page, errors } = await openGame({ noMap: true, w: +(E.W || 1280), h: +(E.H || 720), settings: { quality: E.QUALITY || 'low', dynres: false, fpsMax: '0' } });
await page.evaluate(([id, size, pre, map]) => { LOCK.fallback = true; EFC_BATTLE_FIGHT.wait = 5; if (pre) (0, eval)(pre); if (id !== 'raid') return void efcBattleStart(id, size);
  const ally = { id: 'mila', name: 'mila', class: 'marksman', level: 5 }, op = { id: 'op-hud', region: 'kastro', seed: 11, weather: 'clear', allies: [ally], rebel: { id: 'player', name: 'Lead', level: 5, perks: {} }, news: [], response: 0, op: 'depot', level: 'compound', map, volunteers: [], strength: 12, men: 12, force: 1 };
  EFC.loya.test = true; EFC_LOYA_RAID.test = true; efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = map; return mapEnsure(map).then(() => { efcOn('damage', () => 0); startMatch({}); }); }, [id, size, E.PRE || '', E.MAP || 'lotissement']);
await page.waitForFunction(() => MATCH.state === 'playing', null, { timeout: 300000, polling: 300 });
await page.evaluate(() => {
  const gl = renderer.getContext(); for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer', 'generateMipmap', 'clear']) gl[n] = () => {};
  EFC_DEV.health = true; const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 1; while (MATCH.time < 20 && MATCH.state === 'playing') matchTick(1 / 30, false); window.requestAnimationFrame = raf;
  window.PICS = 0; const f0 = frame; frame = function () { PICS++; PL.yaw = PL.ent.yaw += 0.01; return f0.apply(this, arguments); }; requestAnimationFrame(frame);
});
const cdp = await page.context().newCDPSession(page), ev = []; cdp.on('Tracing.dataCollected', (d) => ev.push(...d.value));
if (E.RATE) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +E.RATE });
await page.evaluate(() => { window.LAPS = new Array(7).fill(0); const f = pfrFrame; pfrFrame = function () { for (let i = 0; i < 7; i++) LAPS[i] += PFR.lap[i]; return f.apply(this, arguments); }; Settings.perf = true; pfrStart(); });
await page.waitForTimeout(1500); if (E.FN) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start'); }
await page.evaluate(() => LAPS.fill(0)); const n0 = await page.evaluate(() => PICS);
await cdp.send('Tracing.start', { transferMode: 'ReportEvents', categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline.stack', ...(E.WHY ? ['disabled-by-default-devtools.timeline.invalidationTracking'] : []), ...(E.SEL ? ['disabled-by-default-blink.debug'] : [])].join(',') });
await page.waitForTimeout(secs * 1000); const n = (await page.evaluate(() => PICS)) - n0, done = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await done;
const laps = await page.evaluate(() => PFR_STEPS.map((k, i) => [k, LAPS[i]])), prof = E.FN ? (await cdp.send('Profiler.stop')).profile : null;
const dom = await page.evaluate(() => ({ all: document.querySelectorAll('*').length, hud: $('hud').querySelectorAll('*').length, rules: [...document.styleSheets].reduce((a, s) => { try { return a + s.cssRules.length; } catch { return a; } }, 0) }));
const T = {}, why = {}, who = {}; let els = 0, passes = 0, lay = 0, objs = 0, sel = {};
for (const e of ev) {
  if (e.ph === 'X' && e.dur) { const k = e.name; (T[k] ||= [0, 0]); T[k][0]++; T[k][1] += e.dur / 1000; }
  if ((e.name === 'UpdateLayoutTree' || e.name === 'Layout') && e.ph === 'X') { const st = e.args.beginData?.stackTrace, k = st ? st.slice(0, 4).map((f) => (f.functionName || '(anon)') + ':' + f.lineNumber).join(' < ') : '(the browser itself, after our code)'; (who[k] ||= [0, 0]); who[k][0]++; who[k][1] += e.dur / 1000; }
  if (e.name === 'UpdateLayoutTree' && e.args.elementCount !== undefined) { els += e.args.elementCount; passes++; }
  if (e.name === 'Layout' && e.args.beginData) { lay++; objs += e.args.beginData.dirtyObjects; }
  if (/InvalidationTracking/.test(e.name)) { const d = e.args.data, k = e.name.replace('InvalidationTracking', '') + ' ' + (d.nodeName || '') + ' ' + (d.reason || '') + ' ' + (d.extraData || '') + ' ' + (d.changedClass || d.changedAttribute || d.changedId || ''); why[k] = (why[k] || 0) + 1; }
  if (e.name === 'SelectorStats') for (const s of e.args.selector_stats?.selector_timings || []) { const o = (sel[s.selector] ||= [0, 0]); o[0] += s['elapsed (us)']; o[1] += s.match_attempts; }
}
console.log(`${id} ${size}: ${n} pictures; page ${dom.all} elements (${dom.hud} in the HUD), ${dom.rules} rules; style passes ${(passes / n).toFixed(2)} a picture of ${(els / passes || 0).toFixed(0)} elements, layouts ${(lay / n).toFixed(2)} of ${(objs / lay || 0).toFixed(0)} pieces`);
console.log('our code by stage: ' + laps.map(([k, v]) => `${k} ${(v / n).toFixed(2)}`).join(' · '));
console.log('ms a picture: ' + Object.entries(T).sort((a, b) => b[1][1] - a[1][1]).slice(0, 16).map(([k, v]) => `${k} ${(v[1] / n).toFixed(2)}`).join(' · '));
console.log('style and layout, by who asked:\n' + Object.entries(who).sort((a, b) => b[1][1] - a[1][1]).slice(0, 14).map(([k, v]) => `  ${(v[1] / n).toFixed(2)} ms, ${(v[0] / n).toFixed(2)} times  ${k}`).join('\n'));
if (E.WHY) console.log(Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, +(E.TOP || 30)).map(([k, v]) => (v / n).toFixed(2).padStart(7) + ' ' + k).join('\n'));
if (E.SEL) console.log(Object.entries(sel).sort((a, b) => b[1][0] - a[1][0]).slice(0, 25).map(([k, v]) => (v[0] / 1000 / n).toFixed(3) + ' ms ' + (v[1] / n).toFixed(0) + ' tries ' + k.slice(0, 140)).join('\n'));
if (prof) { // what modeUpdate (every 'tick' listener) and the HUD cost, with everything they call
  const by = new Map(prof.nodes.map((x) => [x.id, x])), par = new Map(), all = {}, own = {}; for (const x of prof.nodes) for (const c of x.children || []) par.set(c, x.id);
  prof.samples.forEach((i, j) => { const t = (prof.timeDeltas[j] || 0) / 1000 / n, seen = new Set(), key = (x) => (x.callFrame.functionName || '(anon)') + ':' + (x.callFrame.lineNumber + 1); own[key(by.get(i))] = (own[key(by.get(i))] || 0) + t; for (let k = i; k; k = par.get(k)) { const q = key(by.get(k)); if (!seen.has(q)) { seen.add(q); all[q] = (all[q] || 0) + t; } } });
  const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, +(E.TOP || 40)).map(([k, v]) => v.toFixed(2).padStart(6) + ' ' + k), A = top(own), B = top(all); console.log('own time'.padEnd(46) + 'with what they call'); A.forEach((a, i) => console.log(a.padEnd(46) + (B[i] || '')));
}
if (errors.length) console.log(errors.slice(0, 3)); await browser.close();
