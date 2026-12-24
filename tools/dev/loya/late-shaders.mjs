// LoYa: shader programs built after the loading screen while a whole raid is played (each is a freeze of 0.1 to 0.2 s on a PC): for what object, and what
// differs from the nearest ready one. Headless, muted. node late-shaders.mjs <repo> <map> [night|day] [rain|fog|clear], env SECS, QUALITY=low (high). Nothing listed = good
// OP='{"op":"column","prepared":true}' (JSON) changes the operation: another kind of raid. After the fight the rare things are made to happen (every
// throwable, a mine, a charge, a rocket shell, a burning vehicle, the marks over heads, the radio operator's call), and two pictures are drawn with everything in the
// scene, in sight or not, lit and unlit ("all"), then with what is hidden shown too ("hidden": may list things no raid ever shows)
import fs from 'node:fs'; const ROOT = process.argv[2], map = process.argv[3], night = process.argv[4] !== 'day', weather = process.argv[5] || 'rain'; const { openGame, launchEfcBrowser } = await import(ROOT + '/tools/dev/efc/harness.mjs');
const ally = (id, c) => ({ id, name: id, class: c, level: 5 }), op = { id: 'op-worst', region: 'kastro', seed: 11, night, weather, allies: [ally('mila', 'marksman'), ally('dragan', 'machinegunner'), ally('ivana', 'medic'), ally('petar', 'grenadier')], rebel: { id: 'player', name: 'Lead', level: 5, perks: { slowmo: 1 } }, news: [], response: 3, op: 'depot', level: 'compound', map, volunteers: ['Khorava', 'Velekha', 'Marezha', 'Myrtia', 'Ghoravi'].map((from, i) => ({ id: 'from-' + i, name: from, from, class: 'volunteer', level: 1 })), strength: 260, men: 260, force: 2.29, ...JSON.parse(process.env.OP || '{}') };
const { browser, page, errors } = await openGame({ browser: await launchEfcBrowser(['--mute-audio']), noMap: true, w: 320, h: 180, settings: { quality: process.env.QUALITY || 'high', difficulty: 1, dynres: false, fpsMax: '0' } });
await page.evaluate(fs.readFileSync(ROOT + '/tools/dev/loya/play-bot.js', 'utf8'));
const r = await page.evaluate(async ([op, secs]) => {
  EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; BOT.hook(); BOT.tough = 0;
  window.requestAnimationFrame = () => 1; const gl = renderer.getContext(); for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer', 'generateMipmap']) gl[n] = () => {};
  efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; await mapEnsure(op.map);
  const out = [], P = renderer.info.programs, loaded = P.length, old = P.map((p) => p.cacheKey), rb = renderer.renderBufferDirect; let n = loaded, game0 = 0, stage = '';
  const look = (obj, mat, sc, where) => { for (const p of P.slice(n)) { const a = p.cacheKey.split(','); let best = null, bd = 1e9; for (const k of old) { const b = k.split(','); if (b.length !== a.length) continue; const d = []; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d.push(i + ':' + b[i].slice(0, 40) + '>' + a[i].slice(0, 40)); if (d.length < bd) { bd = d.length; best = d; } }
    const path = []; for (let o = obj; o && o !== scene && path.length < 6; o = o.parent) path.push(o.name || o.type); out.push({ t: +(MATCH.time - game0).toFixed(1), where, mat: mat && (mat.name || mat.uuid) + ' ' + mat.type, obj: path.join(' < '), inst: !!(obj && obj.isInstancedMesh), skin: !!(obj && obj.isSkinnedMesh), attrs: obj && obj.geometry && Object.keys(obj.geometry.attributes).join(), name: p.name, uses: p.usedTimes, diff: (best || []).slice(0, 8), lights: flashLights.filter((f) => f.light.visible).length }); old.push(p.cacheKey); } n = P.length; };
  renderer.renderBufferDirect = function (c, sc, geo, mat, obj) { if (P.length !== n) look(null, null, null, 'before'); const x = rb.apply(this, arguments); if (P.length !== n) { if (P.length < n) n = P.length; else look(obj, mat, sc, (stage ? stage + ' ' : '') + (c === camera ? 'main' : c === vmCamera ? 'hands' : 'shadow/other')); } return x; };
  if (EFC_VEH_APCS.includes("halftrack")) EFC_VEH_APCS.splice(0, 9, "halftrack"); startMatch({}); if (P.length !== n) look(null, null, null, 'startMatch'); game0 = MATCH.time; let T = performance.now(), k = 0; const mt = matchTick;
  let inside = false; matchTick = function (...a) { const x = mt.apply(this, a); if (!inside && ++k % 5 === 0) { inside = true; try { updateSoldierLods(); updateFlashLights && 0; renderFrame(1 / 30); } finally { inside = false; } } return x; };
  // real frames for the first seconds, then the stand-in's raid, drawn every fifth step
  matchTick = mt; for (let i = 0; i < 40; i++) { BOT.shoot(); frame(T += 16.7); }
  BOT.step = async function (s, each) { for (let i = 0; i < s * 30 && this.live() && MATCH.time - game0 < secs; i++) { if (each && each(1 / 30) === true) return true; this.shoot(); frame(T += 33.4); } return false; };
  await BOT.objective(); while (BOT.live() && MATCH.time - game0 < secs) { const m = MATCH.time; await BOT.step(1); if (MATCH.time === m) break; }
  const over = MATCH.state, lived = +(MATCH.time - game0).toFixed(1), failed = [], me = PL.ent, go = (what, fn) => { stage = what; try { fn(); } catch (e) { failed.push(what + ': ' + e.message); } };
  if (BOT.live()) {
    const run = (k) => { for (let i = 0; i < k; i++) frame(T += 33.4); }, foe = BOT.foes().find((e) => e.model), at = me.pos.clone().add(new V3(1.5, 0.6, 1.5));
    for (const type of NADE_IDS) go('throw ' + type, () => { PL.nadeType = type; spawnNade(me, at.clone(), new V3(0, 2, 0), type === 'molotov' ? 9 : 0.5, type); run(24); });
    go('mine', () => { efcCall('mines:lay', { x: at.x, z: at.z, y: me.pos.y }); run(3); });
    go('marks', () => { if (foe) { efcWardenSpotMark(foe, 1); efcMkGlintSprite(foe).visible = true; foe.efcSus = 0.9; efcSctMark(foe); } });
    go('shell', () => { const m = efcAbShellMesh(); m.position.copy(at); scene.add(m); });
    go('radio call', () => { if (foe) { EFC_RTO.job = { t0: MATCH.time - 1, b: foe }; efcRtoHands(foe); EFC_RTO.job = null; } });
    go('vehicle on fire', () => { const V = EFC_VEH.list.find((v) => v.alive); if (V) { efcVehKill(V, me); run(20); } });
    const cull = [], hid = [], draw = () => { for (const lit of [true, false]) { setFlashLightsVisible(lit); renderer.shadowMap.needsUpdate = true; renderFrame(0); } };
    go('all', () => { scene.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; cull.push(o); } }); draw(); });
    go('hidden', () => { for (const root of [scene, vmScene]) root.traverse((o) => { if (!o.visible && !o.isLight) { o.visible = true; hid.push(o); } o.frustumCulled = false; }); draw(); });
  }
  return { failed, map: MAPL.id + " " + EFC_VEH.list.map((V) => V.kind + (V.ht ? "+ht" : "")), loaded, end: P.length, t: lived, state: over, out, freed: P.length - loaded - out.length };
}, [op, +(process.env.SECS || 120)]);
console.log(r.map, r.loaded, '->', r.end, 'time', r.t, r.state, 'freed', r.freed); for (const o of r.out) console.log(JSON.stringify(o)); if (r.failed.length) console.log('not tried', r.failed); console.log(errors.slice(0, 3)); await browser.close();
