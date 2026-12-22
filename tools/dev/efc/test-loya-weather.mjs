// Fog and rain in raids (96c-efc-loya-weather.js). The Weather row of a Quick raid and an island operation's op.weather load the map in that
// weather, day or night; eyes follow Partisan's rule (fog 0.6, rain 0.8, times the night's 0.6) and nobody sees through thick fog; the clear
// map comes back untouched; rain covers steps but not indoors (W34), and thunders; rain is compiled and its sound loaded before the raid starts; then a rainy night raid runs with no page error.
// node tools/dev/efc/test-loya-weather.mjs [seconds=20]
import { openGame, startSolo, simRun } from './harness.mjs';
const secs = +(process.argv[2] || 20);
const { browser, page, errors } = await openGame({ noMap: true, settings: { map: 'simoun', mode: 'raid' } });
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
await page.evaluate(() => {
  EFC_LOYA_RAID.test = true; // no launch: the map is built here
  window.wxSnap = () => { const D = MAP_DEFS.simoun; return JSON.stringify([D.atmo, D.skyPhoto, D.sound.spots.map((s) => s.id)]); };
  EFC.loya.test = true; // leaving the operation stays on this page
  window.wxOp = (o) => efcCall('loya:start', { op: Object.assign({ id: 'op-wx', region: 'oros', op: 'depot', map: 'simoun', night: false, seed: 3, rebel: { id: 'r1', name: 'Mira', perks: {} } }, o) });
  window.wxClear = wxSnap();
  // two soldiers at a distance on the x axis, and what the weather leaves of a look (the engine's haze included, as botSense has it)
  window.wxLook = (d, mk) => {
    const b = { squad: 'w', efcMarksman: !!mk, pos: new V3(0, 0, 0) }, e = { pos: new V3(d, 0, 0) };
    return (efcAiSee(b, e) / efcNightSee0(b, e)) * efcWxHaze(scene.fog.density, d) / efcWxHaze(EFC_WX.worn ? EFC_WX.worn.clearD : scene.fog.density, d);
  };
});

const ui = await page.evaluate(() => {
  const row = () => EFC_RAID_PAGES.raid().rows.find((r) => r.key === 'weather'), out = { first: row().get(), said: row().sub, dry: efcLoyaQuickOp('simoun', { free: true }).weather };
  row().set('fog'); out.fog = efcLoyaQuickOp('simoun', { free: true }).weather; out.operator = efcLoyaQuickOp('simoun').weather;
  row().set('rain'); out.rain = row().sub; row().set('nonsense'); out.bad = row().get();
  return out;
});
ok(ui.first === 'clear' && ui.dry === 'clear' && ui.fog === 'fog' && ui.operator === 'clear' && ui.bad === 'clear' && !ui.said && /steps/.test(ui.rain), 'the Weather row ' + JSON.stringify(ui));

const fog = await page.evaluate(async () => {
  wxOp({ weather: 'fog' }); const other = efcWxWant('embruns'); await mapEnsure('simoun');
  mapUpdate(1, 0.02); // Simoun's storm code must not bring the sun back
  const a = new V3(0, 1.6, 0);
  return { now: efcCall('raid:weather'), other, ready: mapReady('simoun'), sun: csm ? csm.lights[0].intensity : CURMAP.def.atmo.sunI, dens: scene.fog.density, near: wxLook(5), mid: wxLook(25), far: wxLook(50), mk: wxLook(5, true),
    s40: smokeBlocks(a, new V3(40, 1.6, 0)), s70: smokeBlocks(a, new V3(70, 1.6, 0)), rain: !!EFC_WX.mesh, card: efcWxKind('fog') };
});
ok(fog.now === 'fog' && fog.ready && fog.other === 'clear' && !fog.rain, 'the fog map ' + JSON.stringify(fog));
ok(fog.sun < 0.5 && fog.dens > 0.02, 'the sun shines in the fog ' + JSON.stringify(fog));
ok(Math.abs(fog.near - 0.6) < 1e-3 && fog.mid <= 0.601 && fog.far < 0.5 && Math.abs(fog.mk - 0.6) < 1e-3, 'fog sight ' + JSON.stringify(fog));
ok(!fog.s40 && fog.s70, 'sight in fog does not end between 40 and 70 m');

const rain = await page.evaluate(async () => {
  initAudio(); wxOp({ weather: 'rain', night: true }); const stale = mapReady('simoun'); await mapEnsure('simoun'); await sfxLoad('amb_rain');
  mapUpdate(1, 0.02);
  const b = { squad: 'w', pos: new V3(0, 0, 0) }, e = { pos: new V3(5, 0, 0) };
  return { stale, now: efcCall('raid:weather'), night: efcCall('raid:night'), sun: csm ? csm.lights[0].intensity : 0, look: wxLook(5), both: efcAiSee(b, e) / efcNightSee0(b, e), snd: sfxHas('lx_rain'),
    wet: MAT.ground.defines.EFC_WET === 'vec4(0.0, 0.0, 0.0, 0.0)', lawn: (() => { const t = TEX.lawn, map = {}; TEX.lawn = { map }; const r = efcWxSoft({ map: 1, userData: { wmU: { tL3: { value: map } } } }); if (t) TEX.lawn = t; else delete TEX.lawn; return r; })(), mesh: !!EFC_WX.mesh && EFC_WX.mesh.parent === MAPL.root, birds: CURMAP.def.sound.spots.filter((s) => EFC_NIGHT.dayLife.test(s.id)).length };
});
ok(!rain.stale && rain.now === 'rain' && rain.night && rain.sun < 0.5 && rain.mesh && rain.wet && rain.lawn === 'vec4(0.0, 0.0, 0.0, 1.0)' && rain.snd && !rain.birds, 'the rainy night ' + JSON.stringify(rain));
ok(await page.evaluate(() => !SKYP.P && !MAP_DEFS.simoun.skyPhoto && WMU.uVolOpen.value === 1), 'the photo sky shows through the rain clouds');
const hear = await page.evaluate(() => {
  // out in the open (as in the wild around the map) and under the first roof found; quiet = before the player's first shot
  const mk = (x, z, y = 40) => ({ squad: 'w', pos: new V3(x, y, z) }), b = mk(0, 0), run = (d) => { const e = mk(d, 0); e.vel = new V3(5, 0, 0); return botEars(Object.assign(b, { stepHeardT: 1e9 }), e, d, 0, 0.1, 1, { see: 1 }) > 0; };
  let roof = null;
  for (let x = -40; x <= 40 && !roof; x += 2) for (let z = -40; z <= 40; z += 2) { const y = groundHeight(x, z, 1.5); if (ceilingAbove(x, z, y + 1.5, 0.1) < y + 5 && ceilingAbove(x + 0.5, z, y + 1.5, 0.1) < y + 5) { roof = [x, z, y]; break; } }
  const worn = EFC_WX.worn.kind, out = { open: efcAiHear(b, mk(5, 0)), far: efcAiHear(b, mk(30, 0)), at6: run(6), at8: run(8), roof, inside: roof && efcAiHear(mk(...roof), mk(roof[0] + 0.5, roof[1], roof[2])), through: roof && efcAiHear(mk(...roof), mk(roof[0], roof[1], 40)) };
  EFC_WX.worn.kind = 'fog'; out.fog = efcAiHear(b, mk(5, 0)); EFC_WX.worn.kind = worn;
  const q0 = efcAiQuiet; efcAiQuiet = () => true; out.quiet = efcAiHear(b, mk(5, 0)); efcAiQuiet = q0;
  return out;
});
ok(hear.open === 0.6 && hear.far === 0.6 && hear.at6 && !hear.at8 && hear.fog === 1 && Math.abs(hear.quiet - 0.3) < 1e-9, 'steps in the rain ' + JSON.stringify(hear));
ok(hear.roof && hear.inside === 1 && hear.through === 0.6, 'steps under a roof ' + JSON.stringify(hear));
// efcNightSee0 is below the night's own rule: 0.8 x 0.6
ok(Math.abs(rain.both - 0.48) < 1e-3, 'rain and night sight ' + rain.both);
await startSolo(page);
const progs = await page.evaluate(() => { renderFrame(0.016); const n = renderer.info.programs.length; for (let i = 0; i < 3; i++) { matchTick(1 / 30, false); mapUpdate(2 + i, 0.05); renderFrame(0.016); } return [n, renderer.info.programs.length, renderer.info.programs.filter((p) => p.diagnostics && !p.diagnostics.runnable).length, !!EFC_WX.voice]; });
ok(progs[2] === 0, 'a program of the rainy map does not compile'); ok(progs[1] === progs[0], 'something is still compiled in the raid ' + progs);
ok(progs[3], 'the rain is not heard');
const boom = await page.evaluate(() => {
  let n = 0; const p0 = sfxPlay; sfxPlay = function (id, ...a) { const v = p0(id, ...a); if (id === 'lx_thunder' && v) n++; return v; };
  for (let i = 0; i < 60; i++) ambTick(1); const first = n; for (let i = 0; i < 540; i++) ambTick(1); sfxPlay = p0;
  return { first, all: n };
});
ok(boom.first >= 1 && boom.first <= 2 && boom.all >= 5 && boom.all <= 16, 'the thunder ' + JSON.stringify(boom));
// W68: a clap covers a shot and a run for a few seconds, never a shot in the same building; it is captioned; beads gather on the lens and dry
const clap = await page.evaluate(() => {
  const foe = { squad: 'w', team: 1, pos: new V3(0, 40, 0) }, was = efcWxFoe0(({ pos: new V3(45, 40, 0), team: 0, t: 0, loud: true }), foe);
  const shot = (d, after, o) => { EFC_WX.boomT = MATCH.time; const s = { pos: new V3(d, 40, 0), team: 0, t: MATCH.time + after, loud: true, ...o }; return s.pos.distanceTo(foe.pos) < (s.quiet ? 9 : s.loud ? 60 : 34) && soundFoe(s, foe); };
  const out = { was, far: shot(45, 1), near: shot(25, 1), late: shot(45, 4), before: shot(45, -1), soft: shot(6, 1, { loud: false, quiet: true }) };
  EFC_WX.boomT = MATCH.time; out.step = efcAiHear(foe, { pos: new V3(5, 40, 0) }); EFC_WX.boomT = -99; out.stepAfter = efcAiHear(foe, { pos: new V3(5, 40, 0) });
  efcWxThunder(); out.caption = [...document.querySelectorAll('.efc-talk')].some((e) => e.textContent === '[Thunder]'); out.on = EFC_WX.boomT === MATCH.time;
  const at = camera.position.clone(), go = (s) => { for (let i = 0; i < s * 10; i++) efcWxRainUpdate(1, 0.1); return +EFC_WX.beads.toFixed(2); };
  EFC_WX.beads = 0; camera.position.set(300, 40, 300); out.wet = go(30); efcLensSync(); out.uni = EFC_LENS.pass.mat.uniforms.uDrops.value.x;
  const roof = ceilingAbove; ceilingAbove = () => camera.position.y + 2; out.dry = go(40); ceilingAbove = roof; camera.position.copy(at);
  return out;
});
ok(clap.was && !clap.far && clap.near && clap.late && clap.before && !clap.soft && Math.abs(clap.step - 0.3) < 1e-9 && clap.stepAfter === 0.6, 'thunder over a shot ' + JSON.stringify(clap));
ok(clap.caption && clap.on && clap.wet === 1 && clap.uni > 0.9 && clap.dry === 0, 'the caption and the beads ' + JSON.stringify(clap));
const ran = await simRun(page, secs, 'PL.ent.health = 100;');
ok(ran >= Math.min(secs, 5), 'the rainy raid did not run: ' + ran);

// the Classical Centre's glasshouse: its glass lets the baked sky through, so the rain is kept out by hand (EFC_WX_GLASS)
const glass = await page.evaluate(() => { const c = CURMAP.id; try { CURMAP.id = 'floreal'; const b = efcWxGlass()[0], x = (b[0] + b[1]) / 2, z = (b[2] + b[3]) / 2;
  return { in: efcWxUnderGlass(x, 2, z), beside: efcWxUnderGlass(b[1] + 1, 2, z), above: efcWxUnderGlass(x, b[4] + 1, z), glsl: efcWxOpenGlsl('p') !== '1.0' }; } finally { CURMAP.id = c; } });
ok(glass.in && !glass.beside && !glass.above && glass.glsl, 'rain in the glasshouse ' + JSON.stringify(glass));

const back = await page.evaluate(async () => {
  EFC.loya.test = true; // leaving an operation opens the island: not here
  toMenu(); wxOp({}); const stale = mapReady('simoun'); await mapEnsure('simoun');
  const e = { pos: new V3(50, 0, 0) }, b = { squad: 'w', pos: new V3(0, 0, 0) };
  return { stale, same: wxSnap() === wxClear, now: efcCall('raid:weather'), see: efcAiSee(b, e) / efcNightSee0(b, e), s70: smokeBlocks(new V3(0, 90, 0), new V3(70, 90, 0)), wet: Object.values(MAT).some((m) => m.defines && 'EFC_WET' in m.defines), mesh: !!EFC_WX.mesh, voice: !!EFC_WX.voice, snd: sfxHas('lx_rain') };
});
ok(!back.stale && back.same && back.now === 'clear' && back.see === 1 && !back.s70 && !back.wet && !back.mesh && !back.voice && !back.snd, 'the clear map is not back ' + JSON.stringify(back));
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 8));
console.log(JSON.stringify({ ui, fog, rain, hear, boom, progs, ran, back }));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-weather ok');
