// LoYa: where a large battle's processor time goes (99z), headless: the game's own frames at a fixed 40 a second, nothing drawn (the graphics calls are empty), always the same dice.
// node battle-profile.mjs [battle] [size] [secs]   env: TOP=45  FROM=20 (s of battle before measuring)  PRE='code run in the page first'  NOPROF=1 (stage times only)  QUALITY=high  W=1920 H=1080  SEED=777  SAME=1 (the game's clocks stand under our control, so two builds fight nearly the same battle: still take several SEEDs; EFC_TEST_URL picks the build)  AB=EFC_BEHIND.off (old and new in turn inside the one battle, 25 pictures each; prints both)  TREE=matchTick MIN=0.25 (the call tree)  EVERY=1000 (microseconds between looks: fewer looks distort less)  UNDER=matchTick (the lists count only that part)
// Prints ms a frame per stage (the game's own recorder), then the functions that cost most: own time, and with everything they call. ms here are this machine's, not a PC's: compare runs.
import { openGame } from '../efc/harness.mjs';
const [id = 'suburbs', size = 'huge', secs = '20'] = process.argv.slice(2), E = process.env, TOP = +(E.TOP || 45);
const { browser, page, errors } = await openGame({ noMap: true, w: +(E.W || 1920), h: +(E.H || 1080), settings: { quality: E.QUALITY || 'high', dynres: false, fpsMax: '0' } });
await page.evaluate(([id, size, pre, same]) => {
  let s = 12345; window.SEED = (n) => { s = n; }; window.NOW = performance.now.bind(performance);
  if (same) { // nothing moves before we say so; from then on the game reads our clock
    const tick = matchTick; matchTick = (...a) => (window.GO ? tick(...a) : 0); window.CLOCK = () => { let at = 1e6; window.T = at; Object.defineProperty(performance, 'now', { value: () => window.T, configurable: true }); Date.now = () => 1.8e12 + window.T; };
  }
  Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  LOCK.fallback = true; EFC_BATTLE_FIGHT.wait = 5; if (pre) (0, eval)(pre); efcBattleStart(id, size);
}, [id, size, E.PRE || '', E.SAME]);
await page.waitForFunction(() => MATCH.state === 'playing', null, { timeout: 300000, polling: 300 });
await page.evaluate(([from, from2]) => {
  if (window.CLOCK) { CLOCK(); SEED(+from2); window.GO = true; }
  window.requestAnimationFrame = () => 1; const gl = renderer.getContext(); for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer', 'generateMipmap']) gl[n] = () => {};
  EFC_DEV.health = true; if (efcConvoyMap()) EFC_AMB.goAt = 0; const me = PL.ent;
  window.LOOK = () => { const foes = efcBattleFoes(), R = EFC_ALLY.on.filter((b) => b.alive && !b.off); if (!foes.length || !R.length) return; const near = (b) => Math.min(...foes.map((f) => f.pos.distanceTo(b.pos))), b = R.reduce((a, c) => (near(c) < near(a) ? c : a)); me.pos.copy(b.pos); me.vel.set(0, 0, 0); const f = foes.reduce((a, c) => (c.pos.distanceTo(me.pos) < a.pos.distanceTo(me.pos) ? c : a)); PL.yaw = me.yaw = Math.atan2(-(f.pos.x - me.pos.x), -(f.pos.z - me.pos.z)); PL.pitch = me.pitch = 0; };
  while (MATCH.time < from && MATCH.state === 'playing') { if (window.CLOCK) T += 1000 / 30; matchTick(1 / 30, false); }
  if (!window.CLOCK) window.T = performance.now(); LOOK(); for (let i = 0; i < 20; i++) frame(T += 25);
}, [+(E.FROM || 20), E.SEED || 777]);
const cdp = await page.context().newCDPSession(page); if (!E.NOPROF) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: +(E.EVERY || 250) }); await cdp.send('Profiler.start'); }
const r = await page.evaluate(([secs, ab]) => {
  const flip = ab ? new Function('v', ab.split(',').map((x) => `${x} = v;`).join(' ')) : null, two = [[], []], part = [{}, {}];
  const N = secs * 40, st = {}, ms = [], alive = []; const wrap = (o, n) => { const f = o[n]; }; void wrap;
  const tm = (name, f) => function (...a) { const t = NOW(); try { return f.apply(this, a); } finally { const d = NOW() - t; st[name] = (st[name] || 0) + d; if (flip) part[turn][name] = (part[turn][name] || 0) + d; } };
  matchTick = tm('logic', matchTick); updateShadows = tm('shadow choice', updateShadows); renderFrame = tm('render', renderFrame); updateSoldierLods = tm('lods', updateSoldierLods); clothUpdate = tm('cloth', clothUpdate); updateFx = tm('fx', updateFx); hudTick = typeof hudTick === 'function' ? tm('hud', hudTick) : undefined;
  let calls = 0, turn = 0; for (let i = 0; i < N && MATCH.state === 'playing'; i++) { if (i % 160 === 0) { LOOK(); alive.push(entities.filter((e) => e.alive && !e.off).length); } if (flip && i % 25 === 0) { turn = (i / 25) % 4 === 1 || (i / 25) % 4 === 2 ? 1 : 0; flip(!!turn); } const a = NOW(); frame(T += 25); const d = NOW() - a; ms.push(d); if (flip && i % 25 > 1) two[turn].push(d); calls += renderer.info.render.calls; }
  if (flip) flip(false); const mid = (l) => { l.sort((a, b) => a - b); return { pictures: l.length, mean: +(l.reduce((a, b) => a + b, 0) / l.length).toFixed(2), median: +l[l.length >> 1].toFixed(2) }; }, half = (o, i) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +(v / (two[i].length / 23 * 25)).toFixed(2)]));
  const ab2 = flip ? { new: { ...mid(two[0]), ...half(part[0], 0) }, old: { ...mid(two[1]), ...half(part[1], 1) } } : undefined, n = ms.length; ms.sort((a, b) => a - b); return { ab: ab2, frames: n, mean: ms.reduce((a, b) => a + b, 0) / n, p50: ms[n >> 1], p95: ms[Math.floor(n * 0.95)], calls: Math.round(calls / n), alive, fallen: EFC_BATTLE_FIGHT.fallen, stages: Object.fromEntries(Object.entries(st).map(([k, v]) => [k, +(v / n).toFixed(2)])) };
}, [+secs, E.AB || '']);
if (r.ab) { console.log('new', JSON.stringify(r.ab.new)); console.log('old', JSON.stringify(r.ab.old)); delete r.ab; }
console.log(id, size, JSON.stringify(r));
if (!E.NOPROF) {
  const { profile } = await cdp.send('Profiler.stop'), by = new Map(profile.nodes.map((n) => [n.id, n])), par = new Map(); for (const n of profile.nodes) for (const c of n.children || []) par.set(c, n.id);
  const own = new Map(); profile.samples.forEach((s, i) => own.set(s, (own.get(s) || 0) + (profile.timeDeltas[i] || 0)));
  const self = {}, all = {}, key = (n) => (n.callFrame.functionName || '(anon)') + ':' + (n.callFrame.lineNumber + 1);
  for (const [i, t] of own) { let n = by.get(i); if (E.UNDER) { let k = i; while (k && by.get(k).callFrame.functionName !== E.UNDER) k = par.get(k); if (!k) continue; } self[key(n)] = (self[key(n)] || 0) + t; const seen = new Set(); for (let k = i; k; k = par.get(k)) { n = by.get(k); const q = key(n); if (!seen.has(q)) { seen.add(q); all[q] = (all[q] || 0) + t; } } }
  if (E.TREE) { // everything under a function, down to MIN ms a frame, calls of one name joined: TREE=matchTick
    const kids = (L) => { const g = new Map(); for (const i of L) for (const c of by.get(i).children || []) { const k = key(by.get(c)); if (!g.has(k)) g.set(k, []); g.get(k).push(c); } return g; }, inc = new Map(), sum = (i) => { if (!inc.has(i)) inc.set(i, (own.get(i) || 0) + (by.get(i).children || []).reduce((a, c) => a + sum(c), 0)); return inc.get(i); };
    const show = (k, L, d) => { const v = L.reduce((a, i) => a + sum(i), 0) / 1000 / r.frames; if (v < +(E.MIN || 0.25) || d > 40) return; console.log(' '.repeat(d) + v.toFixed(2) + ' ' + k); for (const [n, C] of [...kids(L)].sort((a, b) => b[1].reduce((x, i) => x + sum(i), 0) - a[1].reduce((x, i) => x + sum(i), 0))) show(n, C, d + 1); };
    const top = profile.nodes.filter((n) => { if (n.callFrame.functionName !== E.TREE) return false; for (let k = par.get(n.id); k; k = par.get(k)) if (by.get(k).callFrame.functionName === E.TREE) return false; return true; }).map((n) => n.id); show(E.TREE, top, 0);
  }
  const list = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, TOP).map(([k, v]) => (v / 1000 / r.frames).toFixed(2).padStart(6) + ' ' + k);
  const A = list(self), B = list(all); console.log('ms a frame: own time'.padEnd(52) + 'with what they call'); for (let i = 0; i < A.length; i++) console.log((A[i] || '').padEnd(52) + (B[i] || ''));
}
if (errors.length) console.log(errors.slice(0, 3)); await browser.close();
