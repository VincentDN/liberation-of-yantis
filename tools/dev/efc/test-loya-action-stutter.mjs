// LoYa S50 part 3: the first shot, the first gun picked up, the first reload and the first loot panel of a raid cost no more than a
// normal frame. Frames are stepped by hand and draw calls are stubbed once the raid runs: the software GPU here would hide our own cost.
// Checked: every gun this raid can hand over is built and measured before deploy (89d), the loot predicted at loading is the raid's
// loot, no action compiles a shader program, and our code stays under a budget (wide: CI machines share their cores).
import assert from 'node:assert/strict';
import { openGame, startSolo, launchEfcBrowser } from './harness.mjs';

const BUDGET_MS = 60; // a first pickup cost up to 110 ms before, now 5 to 15 ms
const PANEL_MS = 150; // the first loot panel cost 310 ms before, now 40 to 85 ms (item pictures)
const { browser, page, errors } = await openGame({
  browser: await launchEfcBrowser(['--mute-audio']), w: 320, h: 180,
  settings: { map: 'simoun', quality: 'high', dynres: false, fpsMax: '0', efcAiPreset: '0' },
});
try {
  await page.evaluate(() => {
    window.QUEUE = []; window.requestAnimationFrame = (f) => { if (f !== frame) QUEUE.push(f); return 1; };
    initAudio(); window.CLOCK = performance.now();
    window.PREDICTED = efcWorldRollList(EFC_GUNWARM.seed).list.flatMap((c) => c.grid.entries.map((e) => e.item.id)).filter((id) => id.startsWith('w_')).sort();
    // steps n frames, act() inside the first one; returns the slowest frame and the programs added
    window.steps = async (n, act) => {
      const before = renderer.info.programs.length; let worst = 0;
      for (let i = 0; i < n; i++) {
        const queued = QUEUE.splice(0), t = performance.now();
        if (i === 0 && act) act();
        CLOCK += 16.7; frame(CLOCK); for (const f of queued) f(CLOCK);
        worst = Math.max(worst, performance.now() - t);
        await new Promise((r) => setTimeout(r, 0));
      }
      return { ms: Math.round(worst), programs: renderer.info.programs.length - before };
    };
    const gl = renderer.getContext();
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'readPixels', 'blitFramebuffer', 'generateMipmap']) gl[n] = () => {};
  });
  await page.evaluate(() => { const paint = gearAlbedo; window.PAINTED = []; gearAlbedo = (...a) => { PAINTED.push(a[0]); return paint(...a); }; });
  await startSolo(page);
  assert.deepEqual(await page.evaluate(() => PAINTED), [], 'no soldier outfit painted after deploy');
  await page.evaluate(() => { efcOn('damage', (d, v) => (v === PL.ent ? 0 : undefined)); window.botsTick = () => {}; });
  await page.evaluate(() => steps(90));
  await page.waitForTimeout(6000); // the late warm-up and the sound packs
  await page.evaluate(() => steps(60));

  const got = await page.evaluate(async () => {
    const out = {}, loot = [...EFC_W.map.values()].flatMap((c) => c.grid.entries.map((e) => e.item.id)).filter((id) => id.startsWith('w_')).sort();
    const guns = [...new Set([...loot, ...entities.filter((e) => !e.isPlayer).map((e) => 'w_' + e.weapon.id)])].filter((id) => efcItemDef(id));
    out.loot = loot; out.predicted = PREDICTED; out.warm = EFC_GUNWARM.last;
    out.cold = guns.filter((id) => !VM.models[WEAPONS[efcItemDef(id).weapon.wkey].key]);
    const shoot = () => {
      const n = PL.shots; PL.held = true; PL.queued = true; PL.ent.arms.fireCd = 0;
      const t = setInterval(() => { if (PL.shots > n) { PL.held = false; PL.queued = false; clearInterval(t); } }, 0);
    };
    out.kitPics = efcInvAll(EFC.inv).map((it) => EFC_TH.url[efcThumbKey(it.id, 'big')] || '').map((u) => u.slice(0, 5));
    const shots = PL.shots;
    out['first shot'] = await steps(20, shoot); out.fired = PL.shots > shots;
    out.reload = await steps(170, () => { curW().mag = 1; curW().reserve = 30; startReload(); }); out.loaded = curW().mag > 1;
    out.pickups = {};
    for (const id of guns.slice(0, 5)) {
      out.pickups[id] = await steps(20, () => {
        EFC.inv.slots.primary = null; EFC.inv.slots.sidearm = null; EFC_KIT.ref = [null, null];
        EFC.inv.slots[efcItemDef(id).weapon.slot] = efcItemNorm({ id, n: 1 }); efcEmit('inv:changed');
      });
      out.pickups[id].held = VM.curDef && VM.curDef.key === WEAPONS[efcItemDef(id).weapon.wkey].key;
    }
    // the loot panel with the operator beside it (his body, clothes and materials are drawn once at loading)
    const box = [...EFC_W.map.values()].find((c) => c.grid.entries.length); PL.ent.pos.set(box.x + 0.6, box.y, box.z);
    out.panel = await steps(20, () => efcUirOpen('loot', box.id)); efcUirClose();
    return out;
  });
  assert.ok(got.warm && got.warm.keys.length >= 5, 'guns warmed at loading: ' + JSON.stringify(got.warm));
  assert.equal(got.warm.late, 0, 'no gun left to build at raid start');
  assert.deepEqual(got.loot, got.predicted, 'the raid has the loot predicted at loading');
  assert.deepEqual(got.cold, [], 'every gun of the raid is built');
  // the kit comes first, 4 sizes an item, until the time for pictures (1.5 s) is up: a slow machine gets through only part of it
  assert.ok(got.warm.pics.drawn > 0 && got.kitPics.slice(0, Math.floor(got.warm.pics.drawn / 4)).every(Boolean), 'the kit has its pictures: ' + JSON.stringify(got.kitPics));
  assert.ok(got.fired, 'the shot was fired');
  assert.ok(got.loaded, 'the reload finished');
  console.log('loot panel', JSON.stringify(got.panel));
  assert.ok(got.panel.ms < PANEL_MS, 'loot panel: ' + got.panel.ms + ' ms');
  const rows = [['first shot', got['first shot']], ['reload', got.reload], ...Object.entries(got.pickups)];
  console.log(rows.map(([k, r]) => `${k} ${r.ms} ms +${r.programs}`).join(', '));
  for (const [k, r] of rows) {
    assert.equal(r.programs, 0, `${k} compiles no shader program`);
    assert.ok(r.ms < BUDGET_MS, `${k}: ${r.ms} ms`);
  }
  for (const [k, r] of Object.entries(got.pickups)) assert.ok(r.held, k + ' is in hand');
  assert.deepEqual(errors.filter((e) => !/favicon|AudioContext/.test(e)), []);
  console.log('test-loya-action-stutter: ok', JSON.stringify(got.warm));
} finally {
  await browser.close();
}
