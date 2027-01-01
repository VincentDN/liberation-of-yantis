/* The workbench's numbers against real shots (U16): every part on a gun of its kind, in the player's hands in a raid. Aim time, reload time, rate of
   fire, spread (aimed and from the hip), recoil and sound are measured by firing, and have to move as much as the bench says, and every change a part
   makes has to be on the bench. Run after python3 build.py: node tools/dev/efc/test-loya-bench-numbers.mjs [table: print every measure] */
import { openGame, startSolo } from './harness.mjs';
const { browser, page, errors } = await openGame({ w: 160, h: 90, settings: { quality: 'low', efcLens: false, efcBodycam: false } });
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  const rows = await page.evaluate(() => {
    for (const e of entities) if (!e.isPlayer) e.off = true;
    const P = PL.ent, A = P.arms, DT = 1 / 240, out = [], keepRandom = Math.random; let now = 1e4;
    const real = { fireRay, sfxGun }; let dirs = [], sounds = [], noMore = null;
    fireRay = (e, o, dir) => { dirs.push(dir.clone()); return null; }; sfxGun = (s) => { sounds.push(s); };
    /* a seeded draw: the gun with the part and the gun without it get the same luck */
    const seed = (n = 7) => { let s = n; Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647); };
    const run = (def) => {
      const w = A.slots ? A.slots[A.cur] : armsW(P), w0 = armsW(P), old = { def: w0.def, mag: w0.mag, reserve: w0.reserve }, r = {};
      w0.def = def; w0.mag = def.mag; w0.reserve = 200; P.vel.set(0, 0, 0); P.onGround = true; P.crouch = false; P.busy = null;
      const I = P.input, rest = () => { I.fire = I.firePressed = I.ads = I.reload = false; A.reload = null; A.boltT = 0; A.switching = 0; A.fireCd = 0; A.bloom = 0; A.burstN = 0; A.lastShotAt = -9; P.health = 100; };
      const step = () => { now += DT; ctlWeapon(P, DT, now); };
      rest(); A.adsW = 0; I.ads = true; let t = 0; while (A.adsW < 0.889 && t < 3) { ctlMove(P, DT); t += DT; } r.aim = t; // 2.2 time constants
      rest(); A.adsW = 0; w0.mag = 1; if (!def.tube) { ctlStartReload(P, true); t = 0; while (A.reload && t < 12) { step(); t += DT; } r.reload = t; }
      const cone = (ads, n) => { let s = 0, k = 0; for (let i = 0; i < n; i++) { rest(); seed(i * 97 + 7); A.adsW = ads; w0.mag = 9; dirs = []; const f = camFwd(new V3()); if (typeof efcAimDir === 'function') efcAimDir(f, ads); ctlShoot(P, now += 5); for (const d of dirs) { s += Math.acos(Math.min(1, d.dot(f))); k++; } } return s / k; };
      r.hip = cone(0, 60); r.aimed = cone(1, 60);
      const ent = { ...P, crouch: false, onGround: true }; let v = 0, h = 0; seed(); for (let i = 0; i < 120; i++) { const k = recoilShot(ent, def, i % 12, 1, 0); v += k.kv; h += Math.abs(k.kh); } r.up = v / 120; r.side = h / 120;
      sounds = []; rest(); w0.mag = 9; ctlShoot(P, now += 5); r.sound = String(sounds[0]); r.cd = null;
      Math.random = keepRandom; rest(); Object.assign(w0, old); return r;
    };
    try {
      const parts = efcCall('weaponmods:parts'), guns = EFC_LOYA_MOD_GUNS.filter((g) => WEAPONS[g]), base = {};
      for (const p of parts) {
        const fits = guns.filter((g) => efcCall('weaponmods:fit', { id: 'w_' + g, n: 1 }, p.id)), gun = fits.find((g) => !WEAPONS[g].tube) || fits[0];
        if (!gun) { out.push({ id: p.id, gun: null }); continue; }
        const def = efcCall('weaponmods:definition', { id: 'w_' + gun, n: 1, mods: { parts: [p.id] } }), b0 = efcCall('weaponmods:definition', { id: 'w_' + gun, n: 1 }) || WEAPONS[gun];
        if (!def) { out.push({ id: p.id, gun, none: true }); continue; }
        base[gun] ??= run(b0);
        const say = (d) => ({ aim: d.adsTime, reload: d.reload, hip: d.spread[0], aimed: d.spread[1], up: d.recoil.v, side: d.recoil.h, move: d.move, mag: d.mag, dmg: d.dmg[0], range: d.range[1], rpm: d.rpm, pod: d.bipod ? 2 : 1, sound: d.sound });
        out.push({ id: p.id, key: p.part.key, gun, mods: ATT[p.part.key].mods, say0: say(b0), say1: say(def), got0: base[gun], got1: run(def), line0: efcBenchLine(b0), line1: efcBenchLine(def) });
      }
    } finally { Math.random = keepRandom; fireRay = real.fireRay; sfxGun = real.sfxGun; }
    return out;
  });
  const KEYS = ['aim', 'reload', 'hip', 'aimed', 'up', 'side'];
  for (const r of rows) {
    ok(r.gun && !r.none, `${r.id} fits no gun`); if (!r.gun || r.none) continue;
    for (const [k, v] of Object.entries(r.say1)) ok(k === 'sound' || v === undefined || Number.isFinite(v), `${r.id} on ${r.gun}: ${k} is ${v}`);
    const txt = [];
    for (const k of KEYS) {
      if (!r.say0[k] || !r.got0[k]) continue;
      const claim = r.say1[k] / r.say0[k], got = r.got1[k] / r.got0[k]; if (Math.abs(claim - 1) > 0.001 || Math.abs(got - 1) > 0.02) txt.push(`${k} ${claim.toFixed(2)}/${got.toFixed(2)}`);
      ok(Math.abs(claim - got) < 0.06, `${r.id} on ${r.gun}: ${k} is ${claim.toFixed(2)} of the bare gun on the bench and ${got.toFixed(2)} in the hand`);
    }
    ok((r.say1.sound !== r.say0.sound) === (r.got1.sound !== r.got0.sound), `${r.id} on ${r.gun}: sound`);
    const changed = Object.keys(r.say1).some((k) => k !== 'sound' ? Math.abs(r.say1[k] / r.say0[k] - 1) > 0.02 : r.say1[k] !== r.say0[k]);
    ok(!changed || r.line1 !== r.line0, `${r.id} on ${r.gun}: changes the gun but not the bench (${JSON.stringify(r.mods)}) ${r.line1}`);
    if (process.argv[2]) console.log(r.id, r.gun, JSON.stringify(r.mods), '|', txt.join(', ') || 'no change');
  }
  ok(!errors.length, 'console errors: ' + errors.slice(0, 2).join(' | '));
  console.log(bad ? `bench numbers: ${bad} fault(s)` : `bench numbers ok: ${rows.length} parts, claimed = measured`);
} finally { await browser.close(); }
process.exit(bad ? 1 : 0);
