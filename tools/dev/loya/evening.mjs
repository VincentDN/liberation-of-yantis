// An evening in one tab (GREATEST.md W52): raids and visits to the camp one after another in the same page, through the game's own screens
// (operator screen, loading, raid, summary, menu), with what the page still holds measured after each once its map is let go. A stand-in
// player (play-bot.js) fights every raid for a while. The same evening is played twice (or ROUNDS times): whatever the second round leaves
// more of than the first one is a leak, a cache filled in the first round is not. Headless and muted, about a minute and a half a raid.
// Usage: python3 build.py; node tools/dev/loya/evening.mjs [out.json] ; ROUNDS=2, RAIDS=claudov,convoy,... (cases below), SECS=game seconds of
// fight, STACKS=1 says where the things that stayed were made (slower), HEAP=1 writes a heap snapshot after each round
import fs from 'node:fs'; import path from 'node:path';
import { openGame, launchEfcBrowser, REPO } from '../efc/harness.mjs';
import { homeSave } from '../efc/loya-home-save.mjs';
const out = process.argv[2] || '/tmp/loya-evening.json', ROUNDS = +(process.env.ROUNDS || 2), SECS = +(process.env.SECS || 75), STACKS = !!process.env.STACKS;
const ally = (id, c) => ({ id, name: id[0].toUpperCase() + id.slice(1), class: c, level: 5 }), two = [ally('mila', 'marksman'), ally('dragan', 'machinegunner')];
const CASES = {
  claudov: { op: 'depot', map: 'claudov', quick: true, free: true },
  night: { op: 'depot', map: 'embruns', night: true, weather: 'rain', allies: two, response: 2, strength: 40 },
  convoy: { op: 'column', level: 'convoy', map: 'convoy', region: 'vrisi', allies: two, column: { vehicles: 3 }, cargo: { ak74m: 2, medkit: 1 }, strength: 18 },
  hold: { op: 'ambush', level: 'hilltop', map: 'roadblock', region: 'agia-marina', defend: 'Marezha', allies: two, strength: 24 },
  oldtown: { op: 'depot', map: 'meltem', allies: two, response: 3, strength: 90, intent: 'capture', target: 'Yantov' },
  camp: null,
};
const evening = (process.env.RAIDS || 'claudov,night,convoy,camp,hold,oldtown').split(',');
// what the page asks of the graphics card, counted at the calls themselves; WeakRefs: a texture the page forgot is freed by the browser
const count = `(() => { const P = WebGL2RenderingContext.prototype, S = window.GLX = { live: new Map(), n: 0, bound: new Map(), stage: '' };
  const wrap = (k, f) => { const o = P[k]; P[k] = function (...a) { const r = o.apply(this, a); f(r, a, this); return r; }; };
  for (const [mk, rm, kind] of [['createTexture', 'deleteTexture', 'tex'], ['createBuffer', 'deleteBuffer', 'buf'], ['createRenderbuffer', 'deleteRenderbuffer', 'rb'], ['createProgram', 'deleteProgram', 'prog'], ['createVertexArray', 'deleteVertexArray', 'vao'], ['createFramebuffer', 'deleteFramebuffer', 'fb']]) {
    wrap(mk, (r) => { if (r) { r.__k = ++S.n; S.live.set(r.__k, { ref: new WeakRef(r), kind, b: 0, at: S.stage }); } }); wrap(rm, (r, a) => { if (a[0]) S.live.delete(a[0].__k); }); }
  let unit = 0; wrap('activeTexture', (r, a) => { unit = a[0]; }); const T = (t) => (t >= 0x8515 && t <= 0x851a ? 0x8513 : t);
  wrap('bindTexture', (r, a) => S.bound.set(unit + ':' + a[0], a[1] && a[1].__k)); wrap('bindBuffer', (r, a) => S.bound.set('b' + a[0], a[1] && a[1].__k)); wrap('bindRenderbuffer', (r, a) => S.bound.set('r', a[1] && a[1].__k));
  const bpp = (f) => ({ 0x881A: 8, 0x8814: 16, 0x881B: 6, 0x8815: 12, 0x822E: 4, 0x822D: 2, 0x8229: 1, 0x822B: 2, 0x8227: 2, 0x822F: 4, 0x8230: 8, 0x8D62: 2, 0x81A5: 2, 0x81A6: 4, 0x88F0: 4, 0x8CAC: 4, 0x8C3A: 4 }[f] || 4);
  const add = (key, b, set) => { const e = S.live.get(S.bound.get(key)); if (e) e.b = set ? b : e.b + b; };
  wrap('texStorage2D', (r, a) => add(unit + ':' + a[0], a[3] * a[4] * bpp(a[2]) * (a[1] > 1 ? 4 / 3 : 1) * (a[0] === 0x8513 ? 6 : 1), true)); wrap('texStorage3D', (r, a) => add(unit + ':' + a[0], a[3] * a[4] * a[5] * bpp(a[2]) * (a[1] > 1 ? 4 / 3 : 1), true));
  wrap('texImage2D', (r, a) => { const im = a.length < 9 ? a[5] : null, w = im ? im.width || im.videoWidth : a[3], h = im ? im.height || im.videoHeight : a[4]; add(unit + ':' + T(a[0]), w * h * bpp(a[2]), a[1] === 0 && a[0] === 0xDE1); });
  wrap('generateMipmap', (r, a) => { const e = S.live.get(S.bound.get(unit + ':' + a[0])); if (e && !e.mip) { e.mip = 1; e.b *= 4 / 3; } });
  wrap('bufferData', (r, a) => add('b' + a[0], typeof a[1] === 'number' ? a[1] : a[1] ? a[1].byteLength : 0, true)); wrap('renderbufferStorage', (r, a) => add('r', a[2] * a[3] * bpp(a[1]), true)); wrap('renderbufferStorageMultisample', (r, a) => add('r', a[3] * a[4] * bpp(a[2]) * a[1], true));
  S.sum = () => { const o = {}; for (const [k, e] of S.live) { if (!e.ref.deref()) { S.live.delete(k); continue; } const q = o[e.kind] || (o[e.kind] = [0, 0]); q[0]++; q[1] += e.b; } for (const k in o) o[k][1] = Math.round(o[k][1] / 1e5) / 10; return o; };
  const A = AudioContext.prototype, d0 = BaseAudioContext.prototype.decodeAudioData, au = window.AUX = []; BaseAudioContext.prototype.decodeAudioData = function (b, ...r) { const p = d0.call(this, b, ...r); p.then((x) => au.push([new WeakRef(x), x.length * x.numberOfChannels * 4])).catch(() => {}); return p; };
  window.AUSUM = () => { let n = 0, b = 0; for (const [r, s] of au) if (r.deref()) { n++; b += s; } return [n, Math.round(b / 1e5) / 10]; };
  window.BORN = []; window.STAGE = ''; window.__born = (o, k) => { BORN.push({ r: new WeakRef(o), k, at: STAGE, s: ${STACKS} ? new Error().stack.split('\\n').slice(3, 9).map((l) => l.trim().replace(/^at /, '').replace(/\\(?file:.*\\/([\\w.]+js)/, '$1')).join(' < ') : '' }); };
  if (${STACKS}) Error.stackTraceLimit = 14; })();`;
const browser = await launchEfcBrowser(['--mute-audio', '--js-flags=--max-old-space-size=8192']);
const save = homeSave(), page0 = await browser.newPage(); await page0.close();
const three = fs.readdirSync(path.join(REPO, 'dist/tex')).find((f) => /^three\..*\.js$/.test(f));
// the engine's constructors tell when and where a texture, a shape or a material is made
const src = fs.readFileSync(path.join(REPO, 'dist/tex', three), 'utf8').replace('super(),this.isTexture=!0', 'super(),window.__born(this,"tex"),this.isTexture=!0').replace('super(),this.isBufferGeometry=!0', 'super(),window.__born(this,"geo"),this.isBufferGeometry=!0').replace('super(),this.isMaterial=!0', 'super(),window.__born(this,"mat"),this.isMaterial=!0');
const { page, errors } = await openGame({ browser: { newPage: async (o) => { const p = await browser.newPage(o); await p.route('**/' + three, (r) => r.fulfill({ contentType: 'text/javascript', body: src })); const r0 = p.route.bind(p); p.route = (u, f) => r0(u, (r) => (r.request().url().endsWith(three) ? r.fallback() : f(r))); return p; } }, noMap: true, w: 320, h: 180, settings: { map: 'claudov' }, init: count + ` if (!localStorage.getItem('loya-campaign-v1')) localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(save))});` });
page.setDefaultTimeout(600000);
const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable');
await page.evaluate(fs.readFileSync(new URL('./play-bot.js', import.meta.url), 'utf8'));
await page.evaluate(() => { EFC.loya.test = true; LOCK.fallback = true; BOT.hook(); BOT.tough = 0.02; });
async function measure() {
  for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(250); }
  const h = await cdp.send('Runtime.getHeapUsage'), m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const g = await page.evaluate(() => ({ gl: GLX.sum(), audio: AUSUM(), info: { ...renderer.info.memory, programs: renderer.info.programs.length }, scene: (() => { let n = 0; scene.traverse(() => n++); return n; })(), vm: (() => { let n = 0; vmScene.traverse(() => n++); return n; })(), dom: document.getElementsByTagName('*').length, ents: entities.length, hooks: Object.values(EFC.hooks).reduce((n, l) => n + l.length, 0) }));
  return { heapMB: +(h.usedSize / 1e6).toFixed(1), bytesMB: +((h.backingStorageSize || 0) / 1e6).toFixed(1), nodes: m.Nodes, listeners: m.JSEventListeners, ...g };
}
const rows = []; let k = 0;
for (let round = 0; round < ROUNDS; round++) for (const name of evening) {
  const id = `${round + 1}-${name}`, t0 = Date.now(); k++; await page.evaluate((s) => { STAGE = s; GLX.stage = s; }, id);
  const row = { id }; const C = CASES[name];
  if (name === 'camp') {
    await page.evaluate(async () => { if (!await efcHomeOpen()) throw new Error('the camp did not open'); }); row.loadMs = Date.now() - t0;
    await page.evaluate(() => { for (let i = 0; i < 240; i++) { matchTick(1 / 30, false); if (i % 120 === 0) frame(performance.now()); } }); row.during = await measure();
    await page.evaluate(() => efcCall('raid:leave'));
  } else {
    const op = { id: 'evening-' + k, region: 'kastro', seed: 11 + round * 0, night: false, weather: 'clear', force: 1, rebel: { id: 'player', name: 'Lead rebel', level: 5, perks: { slowmo: 1 }, cosmetics: {} }, ...C };
    await page.evaluate((op) => { EFC.loya.op = op; efcEmit('loya:op', op); }, op);
    await page.waitForFunction(() => UI.screen === 'loyaop', null, { polling: 100 }); await page.waitForTimeout(500);
    const t1 = Date.now(); await page.evaluate(() => { const s0 = startMatch; if (!startMatch.timed) { startMatch = function (...a) { const t = performance.now(); const r = s0(...a); window.STARTMS = Math.round(performance.now() - t); return r; }; startMatch.timed = true; } document.querySelector('#efcLoActs [data-lo="ready"]').click(); });
    await page.waitForFunction(() => MATCH.state === 'playing' && EFC_RAID.state === 'live', null, { polling: 100 }); row.loadMs = Date.now() - t1; row.startMs = await page.evaluate(() => STARTMS); row.mapMs = await page.evaluate(() => Math.round(MAPL.ms));
    await page.evaluate(async (S) => { BOT.path = null; BOT.goal = null; const t = MATCH.time, live = Object.getPrototypeOf(BOT).live || BOT.live0 || BOT.live; BOT.live0 = live; let n = 0; BOT.live = function () { if (++n % 300 === 0) frame(performance.now()); return live.call(BOT) && MATCH.time - t < S; }; await BOT.objective(); if (BOT.live()) await BOT.loot(40, 4); while (BOT.live()) await BOT.step(2); BOT.live = live; }, SECS);
    await page.evaluate(() => { efcEmit('ui:panel', true, 'inventory'); efcEmit('ui:panel', false, 'inventory'); }).catch(() => {});
    row.secs = await page.evaluate(() => Math.round(MATCH.time)); row.during = await measure();
    await page.evaluate(() => { if (EFC_RAID.state === 'live') efcRaidExtract(efcRaidExtracts()[0] || { name: 'test' }); for (let i = 0; i < 300 && !EFC_RAID.overSent; i++) matchTick(1 / 30, false); }); await page.waitForTimeout(600);
    await page.evaluate(() => efcSumLeave('hideout')); for (let i = 0; i < 40 && await page.evaluate(() => MATCH.state !== 'menu'); i++) { await page.evaluate(() => { if (efcCall('loya:levelup')?.open) $('efcLvlGo')?.click(); }); await page.waitForTimeout(300); }
  }
  if (await page.evaluate(() => MATCH.state !== 'menu')) throw new Error(id + ': never came back to the menu');
  await page.evaluate(() => { uiOpen('main', []); mapRelease(); }); await page.waitForTimeout(1500);
  row.after = await measure(); row.tookS = Math.round((Date.now() - t0) / 1000); rows.push(row);
  const a = row.after, first = rows.find((r) => r !== row && r.id.split('-')[1] === name && r.after), d = (x, y) => (first ? ` (${x - y >= 0 ? '+' : ''}${+(x - y).toFixed(1)})` : ''), f = first && first.after;
  console.log(`${id}: load ${row.loadMs} ms, map ${row.mapMs || '-'} ms, start ${row.startMs || '-'} ms | in it: heap ${row.during.heapMB}, arrays ${row.during.bytesMB}, textures ${row.during.gl.tex}, buffers ${row.during.gl.buf} | after: heap ${a.heapMB}${d(a.heapMB, f?.heapMB)}, arrays ${a.bytesMB}${d(a.bytesMB, f?.bytesMB)}, textures ${a.gl.tex}${d(a.gl.tex[1], f?.gl.tex[1])}, buffers ${a.gl.buf}${d(a.gl.buf[1], f?.gl.buf[1])}, targets ${a.gl.rb}, programs ${a.gl.prog}${d(a.gl.prog[0], f?.gl.prog[0])}, sound ${a.audio}, info ${a.info.geometries}/${a.info.textures}/${a.info.programs}, scene ${a.scene}/${a.vm}, nodes ${a.nodes}${d(a.nodes, f?.nodes)}, listeners ${a.listeners}${d(a.listeners, f?.listeners)}, took ${row.tookS} s`);
  if (process.env.HEAP && name === evening.at(-1)) { const fd = fs.openSync(`${out}.${round + 1}.heapsnapshot`, 'w'); const h = (e) => fs.writeSync(fd, e.chunk); cdp.on('HeapProfiler.addHeapSnapshotChunk', h); await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false }); cdp.off('HeapProfiler.addHeapSnapshotChunk', h); fs.closeSync(fd); }
  fs.writeFileSync(out, JSON.stringify({ rows, errors }, null, 1));
}
// what was made in the last round and is still held, by where it was made
const stay = await page.evaluate((R) => { const o = {}; for (const b of BORN) { const x = b.r.deref(); if (!x || !b.at.startsWith(R + '-')) continue; const k = `${b.k} ${b.at} ${x.name || x.type || ''} ${b.s}`; o[k] = (o[k] || 0) + 1; } return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 200); }, ROUNDS);
fs.writeFileSync(out, JSON.stringify({ rows, stay, errors }, null, 1));
// every texture still held, largest first: where it was made and in which raid
const tex = await page.evaluate(() => BORN.filter((b) => b.k === 'tex').map((b) => [b.r.deref(), b]).filter(([x]) => x && x.image && x.image.width > 1).map(([x, b]) => [Math.round(x.image.width * x.image.height * 4 / 1e5) / 10, b.at || 'start', `${x.image.width}x${x.image.height} ${x.name} ${b.s}`]).sort((a, b) => b[0] - a[0]));
fs.writeFileSync(out, JSON.stringify({ rows, stay, tex, errors }, null, 1));
console.log('textures held, MB by the raid they were made in:', JSON.stringify(tex.reduce((o, [mb, at]) => { o[at] = +((o[at] || 0) + mb).toFixed(1); return o; }, {})));
console.log('still held from the last round:', stay.slice(0, +(process.env.TOP || 25)).map(([k, n]) => `\n  ${n} x ${k}`).join('')); console.log('errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
