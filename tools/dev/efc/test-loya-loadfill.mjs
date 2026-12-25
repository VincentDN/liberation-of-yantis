// LoYa: the loading screen works while it waits (89y). The jobs run during a raid's loading, none of them moves the raid's chance (no Math.random but the one
// loot seed), and a raid loaded with them has the same guns, men and containers as one loaded without (EFC_FILL.off). MAP chooses another map.
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';

const browser = await launchEfcBrowser(['--mute-audio']), map = process.env.MAP || 'outpost';
async function load(off) {
  const { page, errors } = await openGame({ noMap: true, browser, w: 320, h: 180, settings: { map, quality: 'high', dynres: false, fpsMax: '60', efcAiPreset: '0' } });
  const r = await page.evaluate(async (off) => {
    const gl = renderer.getContext(); for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer', 'generateMipmap']) gl[n] = () => {};
    EFC_FILL.off = off; EFC.cfg.lootSeed = 5; // the guns in the containers are drawn from this one
    const failed = [], warn = console.warn; console.warn = (...a) => { if (a[0] === 'efcFill') failed.push(String(a[1])); warn(...a); };
    // the draws made inside the jobs: each job is wrapped as it is queued. Three.js names every geometry and material with four of them, whenever it is made:
    // those come from elsewhere here, so that work done earlier or later does not move the row
    const uuid = THREE.MathUtils.generateUUID.name, draws = {}, random = Math.random; let inside = false, row = efcRng(3);
    Math.random = () => { const who = (new Error().stack.split('\n')[2] || '').trim().split(' ')[1]; if (who === uuid) return random(); if (inside) draws[who] = (draws[who] || 0) + 1; return row(); };
    const push = EFC_FILL.jobs.push; EFC_FILL.jobs.push = function (...J) { return push.apply(this, J.map((j) => () => { inside = true; try { j(); } finally { inside = false; } })); };
    await mapEnsure(Settings.map);
    const jobs = EFC_FILL.done, left = EFC_FILL.jobs.length;
    row = efcRng(7); // both raids from the same point
    LOCK.fallback = true; startMatch({});
    return { jobs, left, failed, draws, state: MATCH.state, men: entities.filter((e) => !e.isPlayer).map((e) => `${e.name}|${e.skin || ''}|${e.weapon ? e.weapon.id || e.weapon.name : ''}`), containers: EFC_WM.meshes.size };
  }, off);
  assert.deepEqual(errors, []); await page.close();
  return r;
}
try {
  const [a, b] = await Promise.all([load(false), load(true)]);
  console.log(JSON.stringify({ map, jobs: a.jobs, draws: a.draws, men: a.men.length, containers: a.containers }));
  assert.ok(a.jobs > 20, `work was done during the waits (${a.jobs} jobs)`); assert.equal(b.jobs, 0, 'switched off: none');
  assert.equal(a.left, 0, 'no job outlives the loading'); assert.deepEqual(a.failed, [], 'no job failed');
  const own = Object.entries(a.draws);
  assert.ok(own.reduce((n, [, k]) => n + k, 0) <= 1, `the jobs drew random numbers: only the loot seed may (${JSON.stringify(own)})`);
  assert.equal(a.state, 'playing'); assert.equal(b.state, 'playing');
  assert.ok(a.men.length > 0 && a.containers > 0); assert.deepEqual(a.men, b.men, 'the same men and guns'); assert.equal(a.containers, b.containers, 'the same containers');
  console.log('loading fill: OK');
} finally { await browser.close(); }
