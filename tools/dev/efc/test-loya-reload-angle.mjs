/* S13 (Vincent, 11 Dec 2026): reloading does not change the gun's angle. Every gun, both reloads, played through the controller: one second
   after the reload ends (it eases back over about half a second) the gun is at the angle and place it had before, at the hip and then in
   full aim. -v prints the numbers.
   Usage: node tools/dev/efc/test-loya-reload-angle.mjs [part/parts | gun,gun] [-v] */
import { openGame, startSolo } from './harness.mjs';
const arg = process.argv.slice(2).find((a) => a[0] !== '-') || '', verbose = process.argv.includes('-v');
const [part, parts] = (/^\d+\/\d+$/.test(arg) ? arg : '1/1').split('/').map(Number), only = /^[a-z]/.test(arg) ? arg.split(',') : null;
const DEG = 0.02, MM = 0.2; // back within this
const { browser, page, errors } = await openGame({ w: 320, h: 180, settings: { quality: 'low', efcLens: false } });
let bad = 0;
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const all = await page.evaluate(() => Object.keys(WEAPONS).filter((k) => WEAPONS[k].model && GUN_MODELS[WEAPONS[k].model]));
  for (const id of all.filter((id, i) => (only ? only.includes(id) : i % parts === part - 1))) {
    const runs = await page.evaluate((id) => {
      for (const e of entities) if (!e.isPlayer) e.off = true;
      Settings.efcBodycam = false; EFC_VM_SWAY.idle.amp = 0; // breathing off: only the reload may move the gun
      const tick = (n = 1) => { for (let i = 0; i < n; i++) { PL.ent.health = 100; matchTick(1 / 60, false); } };
      const rot = () => VM.holder.quaternion.clone(), pos = () => VM.holder.position.clone(), deg = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b)))) * 180 / Math.PI;
      const out = [];
      for (const kind of ['tactical', 'empty']) {
        PL.adsWant = false; PL.reload = null; PL.ent.arms = makeArms([id]); VM.action = null; vmEquip(curW().def); tick(90);
        const w = curW(), hip = [rot(), pos()]; PL.adsWant = true; tick(90); const aim = [rot(), pos()], ads = VM.ads; PL.adsWant = false; tick(90);
        w.reserve = 200; w.mag = kind === 'empty' ? 0 : Math.max(0, w.def.mag - 1); startReload();
        let n = 0, far = 0, p = hip[0]; const started = !!VM.action;
        do { tick(); n++; p = rot(); far = Math.max(far, deg(hip[0], p)); } while ((VM.action || PL.reload || PL.ent.arms.reload) && n < 900);
        const end = deg(hip[0], p); tick(60);
        const o = { kind, started, n, far, end, hip: deg(hip[0], rot()), hipMm: pos().distanceTo(hip[1]) * 1000, mag: w.mag, want: w.def.mag, ads };
        PL.adsWant = true; tick(90); o.aim = deg(aim[0], rot()); o.aimMm = pos().distanceTo(aim[1]) * 1000; PL.adsWant = false;
        out.push(o);
      }
      return out;
    }, id);
    const why = [];
    for (const o of runs) {
      if (!o.started || o.n >= 900 || o.mag < o.want) why.push(`${o.kind}: the reload did not run to the end`);
      if (o.far < 1) why.push(`${o.kind}: the reload did not move the gun`);
      if (o.ads < 0.99) why.push('never reached full aim');
      if (!(o.hip <= DEG)) why.push(`${o.kind}: ${o.hip.toFixed(2)} degrees off at the hip`); if (!(o.hipMm <= MM)) why.push(`${o.kind}: ${o.hipMm.toFixed(1)} mm off at the hip`);
      if (!(o.aim <= DEG)) why.push(`${o.kind}: ${o.aim.toFixed(2)} degrees off in aim`); if (!(o.aimMm <= MM)) why.push(`${o.kind}: ${o.aimMm.toFixed(1)} mm off in aim`);
    }
    if (why.length) bad++;
    console.log(`${why.length ? 'FAIL' : 'ok  '} ${id.padEnd(11)} ${why.join('; ')}${verbose ? ' ' + runs.map((o) => `${o.kind}: tilts ${o.far.toFixed(0)}, at end ${o.end.toFixed(2)}, hip ${o.hip.toFixed(3)} deg ${o.hipMm.toFixed(2)} mm, aim ${o.aim.toFixed(3)} deg ${o.aimMm.toFixed(2)} mm`).join(' | ') : ''}`);
  }
  if (errors.length) { bad++; console.log('FAIL page errors ' + errors.slice(0, 3).join(' | ')); }
} finally { await browser.close(); }
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
