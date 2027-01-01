// Random gun builds really work in the hand (U51): a moddable gun with random parts and finish goes into the bag's gun place, is held, fires, runs
// dry, reloads and fires again. N=150 builds, SEED=1. Headless, muted: node tools/dev/efc/test-loya-random-builds.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser, startSolo } from './harness.mjs';
const browser = await launchEfcBrowser(['--mute-audio']);
try {
  const { page, errors } = await openGame({ browser, w: 320, h: 180, settings: { map: 'simoun', mode: 'raid' } });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; }); await startSolo(page);
  const r = await page.evaluate(([N, seed]) => {
    EFC.loya.test = true; LOCK.fallback = true; for (const e of entities) if (!e.isPlayer) e.off = true;
    let s = seed * 7919; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), any = (L) => L[Math.floor(rnd() * L.length)], P = PL.ent, I = P.input, bad = [], guns = {}, all = efcCall('weaponmods:parts');
    const tick = (secs, each) => { for (let t = 0; t < secs; t += 1 / 60) { if (each) each(t); ctlWeapon(P, 1 / 60, (tick.now += 1 / 60)); } }; tick.now = 1e4;
    for (let n = 0; n < N; n++) {
      const gun = any(EFC_LOYA_MOD_GUNS), item = { id: 'w_' + gun, n: 1 }, by = {};
      for (const d of all) { const slot = efcCall('weaponmods:fit', item, d.id); if (slot) (by[slot] ||= []).push(d.id); }
      const it = efcItemNorm({ ...item, mag: 5, res: 60, mods: { parts: Object.values(by).filter(() => rnd() < 0.7).map(any), finish: any(Object.keys(efcCall('weaponmods:finishOptions'))) } }), def = efcCall('weaponmods:definition', it);
      I.fire = I.firePressed = I.reload = I.ads = false; EFC.inv.slots.primary = it; efcEmit('inv:changed'); guns[gun] = (guns[gun] || 0) + 1;
      const w = P.arms.slots.find((q) => q && q.def.key === def.key); if (!w) { bad.push([def.key, 'not in the hands']); continue; }
      P.arms.cur = P.arms.slots.indexOf(w); P.arms.switching = 0; P.arms.reload = null; P.busy = null; w.mag = 2; w.reserve = 60; P.arms.fireCd = 0; tick(0.5);
      const shoot = (t) => { I.fire = true; I.firePressed = Math.floor(t * 60) % 30 === 0; }, before = w.mag; tick(4, shoot); const fired = before - w.mag;
      I.fire = I.firePressed = false; P.arms.reload = null; w.mag = 0; w.reserve = 60; ctlStartReload(P); tick(14); const got = w.mag; tick(3, shoot); const again = got - w.mag;
      if (fired <= 0 && !(w.reserve < 60)) bad.push([def.key, 'does not fire', before, w.mag]); if (got <= 0) bad.push([def.key, 'does not reload']); else if (again <= 0 && w.reserve >= 60 - got) bad.push([def.key, 'does not fire after the reload']);
    }
    return { bad, guns };
  }, [+(process.env.N || 150), +(process.env.SEED || 1)]);
  console.log(Object.entries(r.guns).map(([g, n]) => g + ' ' + n).join(', ')); assert.deepEqual(r.bad, []); assert.deepEqual(errors, []); console.log('test-loya-random-builds ok');
} finally { await browser.close(); }
