// LoYa: does easing off (89n) keep pictures on time in a real large battle? Headless, nothing drawn, the game's own frames; the times are scaled so that the middle picture of the first two seconds
// takes `target` ms without easing, on a 60 pictures a second screen. Slices with and without easing take turns inside one fight.
// node ease-ab.mjs [battle] [size] [quality] [target]   env: SECS=50  SLICE=240 (pictures)
import { openGame } from '../efc/harness.mjs';
const [id = 'suburbs', size = 'huge', quality = 'medium', target = '16'] = process.argv.slice(2), E = process.env;
const { browser, page, errors } = await openGame({ noMap: true, w: 1920, h: 1080, settings: { quality, dynres: false, fpsMax: '0' } });
await page.evaluate(([id, size]) => {
  let s = 12345; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  LOCK.fallback = true; EFC_BATTLE_FIGHT.wait = 5; efcBattleStart(id, size);
}, [id, size]);
await page.waitForFunction(() => MATCH.state === 'playing', null, { timeout: 300000, polling: 300 });
const r = await page.evaluate(([target, secs, slice]) => {
  let k = 1;
  window.requestAnimationFrame = () => 1; const gl = renderer.getContext(); for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer', 'generateMipmap']) gl[n] = () => {};
  EFC_DEV.health = true; if (efcConvoyMap()) EFC_AMB.goAt = 0; const me = PL.ent, tick = efcEaseTick; let ms = 0, T = performance.now(); if (GPUT) GPUT.poll = () => 0;
  efcEaseTick = (now, iv, cpu) => tick(now, Math.max(16.667, ms), cpu * k); // eslint-disable-line no-func-assign
  const LOOK = () => { const F = efcBattleFoes(), R = EFC_ALLY.on.filter((b) => b.alive && !b.off); if (!F.length || !R.length) return; me.pos.copy(R[0].pos); me.vel.set(0, 0, 0); const f = F[0]; PL.yaw = me.yaw = Math.atan2(me.pos.x - f.pos.x, me.pos.z - f.pos.z); };
  while (MATCH.time < 18) matchTick(1 / 30, false);
  EFC_EASE.max = 3; EFC_EASE.off = true; const first = []; for (let i = 0; i < 120; i++) { if (i % 60 === 0) LOOK(); PL.yaw = me.yaw += 0.004; const a = performance.now(); frame(T += 16.667); first.push(performance.now() - a); } k = target / first.sort((a, b) => a - b)[60];
  const out = [[], []], steps = [0, 0, 0, 0], t0 = performance.now(); let held = 0, b = 0, moves = 0, n = 0;
  while (performance.now() - t0 < secs * 1000 && MATCH.state === 'playing') {
    const off = [0, 1, 1, 0][b++ % 4]; if (off && !EFC_EASE.off) held = EFC_EASE.step; EFC_EASE.off = !!off; if (off) efcEaseSet(0); else efcEaseSet(held); LOOK(); let was = EFC_EASE.step;
    for (let i = 0; i < slice; i++) { if (i % 60 === 0) LOOK(); PL.yaw = me.yaw += 0.004; const a = performance.now(); frame(T += Math.min(33, Math.max(16.667, ms))); ms = (performance.now() - a) * k; if (i < 30) continue; out[off].push(ms); if (!off) { steps[EFC_EASE.step]++; if (EFC_EASE.step !== was) moves++; n++; } was = EFC_EASE.step; }
  }
  const st = (l) => { l.sort((a, b) => a - b); const at = (q) => +l[Math.floor(l.length * q)].toFixed(1); return { pictures: l.length, middle: at(0.5), p90: at(0.9), latePct: +(100 * l.filter((x) => x > 16.667).length / l.length).toFixed(1) }; };
  return { easing: st(out[0]), without: st(out[1]), steps: steps.map((x) => Math.round(100 * x / n) + '%').join(' '), changesPerMinute: +(moves / (n / 3600)).toFixed(1) };
}, [+target, +(E.SECS || 50), +(E.SLICE || 180)]);
console.log(id, size, quality, 'target ' + target + ' ms', JSON.stringify(r)); if (errors.length) console.log(errors.slice(0, 3)); await browser.close();
