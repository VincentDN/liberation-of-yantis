// LoYa S50 part 2 (#3 #4 #6): checks the match-start and in-raid stutter fixes.
// Nav: the pocket test (03-nav.js efcNavPocket) never changes whether findPath finds a path, and a goal walled in by runtime boxes
// fails at once. Sound: only the first take of each bank is decoded when a pack loads; the rest decode on first use (sfxWake) and a
// ready take plays meanwhile. Start: efcStartWarm builds the raid guns' first-person models and hand frames before deploy.
import assert from 'node:assert/strict';
import { openGame, startSolo } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 320, h: 180, settings: { quality: 'low', map: 'claudov' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; initAudio(); });
  const warm = await page.evaluate(() => efcStartWarm());
  await startSolo(page);
  const nav = await page.evaluate(() => {
    for (let i = 0; i < 5; i++) matchTick(1 / 30, false);
    // 1. same answer with and without the pocket test, on random pairs of main-component nodes
    const ids = []; for (let i = 0; i < NAV.count; i++) if (NAV.comp[i] === NAV.mainComp) ids.push(i);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const at = (id) => new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]);
    let same = 0, diff = [];
    for (let k = 0; k < 120; k++) {
      const a = ids[(rnd() * ids.length) | 0], b = ids[(rnd() * ids.length) | 0];
      const max = EFC_NAV_POCKET.max; EFC_NAV_POCKET.max = 0; EFC_NAV_POCKET.memo.clear();
      const ref = !!findPath(at(a), at(b), a);
      EFC_NAV_POCKET.max = max; EFC_NAV_POCKET.memo.clear();
      const got = !!findPath(at(a), at(b), a);
      if (ref === got) same++; else diff.push([a, b, ref, got]);
    }
    // 2. a goal boxed in by four runtime walls: no path, found out without a full-map search
    const far = ids.reduce((best, id) => (NAV.nx[id] - NAV.nx[ids[0]]) ** 2 + (NAV.nz[id] - NAV.nz[ids[0]]) ** 2 > (NAV.nx[best] - NAV.nx[ids[0]]) ** 2 + (NAV.nz[best] - NAV.nz[ids[0]]) ** 2 ? id : best, ids[0]);
    const g = at(far), y0 = g.y - 0.5, y1 = g.y + 3, r = 2.2, w = 0.3;
    efcRuntimeBoxAdd('s50-n', { x0: g.x - r, x1: g.x + r, z0: g.z - r - w, z1: g.z - r, y0, y1 });
    efcRuntimeBoxAdd('s50-s', { x0: g.x - r, x1: g.x + r, z0: g.z + r, z1: g.z + r + w, y0, y1 });
    efcRuntimeBoxAdd('s50-w', { x0: g.x - r - w, x1: g.x - r, z0: g.z - r, z1: g.z + r, y0, y1 });
    efcRuntimeBoxAdd('s50-e', { x0: g.x + r, x1: g.x + r + w, z0: g.z - r, z1: g.z + r, y0, y1 });
    const t0 = performance.now(), walled = findPath(at(ids[0]), g, ids[0]), ms = performance.now() - t0;
    const pocket = EFC_NAV_POCKET.memo.get(navNode(g.x, g.y, g.z));
    for (const k of ['n', 's', 'w', 'e']) efcRuntimeBoxRemove('s50-' + k);
    const open = !!findPath(at(ids[0]), g, ids[0]);
    return { same, diff, walled: walled === null, pocket: pocket ? pocket.size : null, ms: +ms.toFixed(1), open };
  });
  assert.deepEqual(nav.diff, [], 'the pocket test changed a findPath answer: ' + JSON.stringify(nav.diff));
  assert.ok(nav.walled && nav.pocket > 0 && nav.open, JSON.stringify(nav));

  const snd = await page.evaluate(async () => {
    const ok = await sfxLoad('pain'); if (!ok) return { skipped: true };
    for (const k of Object.keys(SFX_PACKS)) if (/^pain_more/.test(k)) await sfxLoad(k); // W96: the takes kept for later
    const banks = [...SFX.of.get('pain')].map((g) => SFX.bank.get(g));
    const ready = banks.every((a) => a.some((e) => e.b)), lazy = banks.flat().filter((e) => !e.b).length;
    const multi = banks.find((a) => a.length > 2 && a.filter((e) => e.b).length === 1), id = [...SFX.of.get('pain')].find((g) => SFX.bank.get(g) === multi);
    const cold = multi.find((e) => !e.b), v = sfxPlay(id, AU.ctx.destination, AU.ctx.currentTime, { e: cold, gain: 0 });
    const stood = !!(v && v.e.b && v.e !== cold);
    await sfxWake(cold);
    const v2 = sfxPlay(id, AU.ctx.destination, AU.ctx.currentTime, { e: cold, gain: 0 });
    await sfxWakeAll('pain'); for (const k of Object.keys(SFX_PACKS)) if (/^pain_more/.test(k)) await sfxWakeAll(k);
    return { ready, lazy, stood, woke: !!cold.b && v2 && v2.e === cold, all: banks.flat().every((e) => e.b) };
  });
  if (!snd.skipped) assert.deepEqual(snd, { ready: true, lazy: snd.lazy, stood: true, woke: true, all: true });
  assert.ok(snd.skipped || snd.lazy > 50, 'most pain takes wait for first use: ' + JSON.stringify(snd));

  const vm = await page.evaluate(() => ({ cur: VM.curDef && VM.curDef.key, cached: Object.keys(L_FRAMES) }));
  assert.ok(warm && warm.keys.length && warm.keys.includes(vm.cur), JSON.stringify({ warm, vm }));
  assert.ok(vm.cached.some((k) => k.startsWith(vm.cur)), JSON.stringify(vm));
  assert.deepEqual(errors.filter((e) => !/favicon|AudioContext/.test(e)), []);
  console.log('test-loya-s50-stutter: ok', JSON.stringify({ nav, snd, warm }));
} finally {
  await browser.close();
}
