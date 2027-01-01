/* The gloves on every gun with the parts a hand can touch (U11, Vincent 30 Dec 2026): each foregrip on each handguard and barrel, at both ends
   of its rail, each side part, each magazine, each pistol grip with each stock. Hip and aim: every fingertip and thumb lies on the gun and not in it, no thumb stands
   up, the palm is not in the gun, the wrist bends no further than a wrist does and does not twist the hand off its hold.
   Run after python3 build.py: node tools/dev/efc/test-loya-hands-parts.mjs [shard, 1/4] [gun,gun] [json: file for every measure] */
import fs from 'node:fs';
import { openGame, startSolo } from './harness.mjs';
const [shard, shards] = (process.argv[2] || '1/1').split('/').map(Number), only = process.argv[3] && process.argv[3].split(','), dump = process.argv[4];
const { browser, page, errors } = await openGame({ w: 160, h: 90, settings: { quality: 'low', efcLens: false, efcBodycam: false } });
const all = []; let bad = 0;
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await startSolo(page);
  await page.evaluate(() => { for (const e of entities) if (!e.isPlayer) e.off = true; EFC_FINGERS.next = 1e9; });
  await page.waitForFunction(() => EFC_LOYA_AK.state === 'ready' && EFC_MOSIN.parts && EFC_PKM.parts && EFC_STG44.parts && EFC_SAK.parts && EFC_RPKC_GLB.parts && !Object.values(EFC_GLBGUN.state).includes('loading'), null, { timeout: 90000, polling: 200 });
  const guns = await page.evaluate(() => EFC_LOYA_MOD_GUNS.filter((g) => WEAPONS[g]));
  for (const gun of guns.filter((g, i) => (only ? only.includes(g) : i % shards === shard - 1))) {
    const R = await page.evaluate((gun) => {
      const S = (k) => ATT[k].slot, item = { id: 'w_' + gun, n: 1 }, ids = efcCall('weaponmods:parts').filter((d) => efcCall('weaponmods:fit', item, d.id) && S(d.part.key) !== 'furniture').map((d) => d.part.key);
      const of = (s) => ids.filter((k) => S(k) === s), rest = ids.filter((k) => !['optic', 'muzzle', 'under', 'side', 'mag', 'stock', 'grip'].includes(S(k)));
      const builds = new Map(), add = (att, pos) => builds.set(att.join('.') + (pos ? JSON.stringify(pos) : ''), [att, pos]);
      add([]);
      for (const g of [null, ...rest]) for (const u of [null, ...of('under')]) add([g, u].filter(Boolean));
      for (const g of [null, ...of('grip')]) for (const s of [null, ...of('stock')]) add([g, s].filter(Boolean));
      for (const k of [...of('side'), ...of('mag')]) add([k]);
      if (Object.hasOwn(EFC_RAILS, gun)) for (const u of of('under')) { const w = efcRailTravel(gun, 'under', [u]); if (w) for (const mm of w) if (mm) add([u], { under: mm }); }
      const tick = (n) => { for (let i = 0; i < n; i++) { PL.ent.health = 100; matchTick(1 / 60, false); } }, out = [];
      for (const [name, [att, pos]] of builds) {
        const d = pos ? efcRailDef(weaponDef(gun, att), pos) : weaponDef(gun, att);
        PL.reload = null; VM.action = null; PL.adsWant = false; PL.ent.arms = makeArms([d]); vmEquip(curW().def);
        const o = { gun, name, m: {} };
        for (const ads of [false, true]) {
          PL.adsWant = ads; tick(ads ? 45 : 80); vmScene.updateMatrixWorld(true);
          const m = VM.cur, inv = m.group.matrixWorld.clone().invert(), G = gripShapes(m), at = (h, x, y, z) => h.localToWorld(new V3(x, y, z)).applyMatrix4(inv);
          for (const n of ['R', 'L']) {
            const arm = VM.arms[n], u = arm.hand.userData, f = G[n][G[n].length - 1].field, gap = (p) => efcGripFieldAt(f, p) * 1000, pistol = m.kind === 'pistol', q = {};
            q.f = u.fingers.map((g, i) => (n === 'R' && i === 0) || (n === 'L' && pistol) ? null : Math.round(gap(at(g.tip, 0, 0, -FINGERS[i].L[2] * 0.8))));
            const t = at(u.tt, 0, 0, -THUMB.L[2] * 0.7); q.t = Math.round(gap(t)); q.up = Math.round((t.y - u.tm.getWorldPosition(new V3()).applyMatrix4(inv).y) * 1000);
            const P = efcGripPalm(); let deep = 0; for (let i = 0; i < P.length; i += 3) deep = Math.min(deep, gap(at(arm.hand, P[i] * arm.side, P[i + 1], P[i + 2]))); q.palm = Math.round(deep);
            q.wrist = +arm.jt.r.toFixed(2); q.turn = +arm.jt.turn.toFixed(2); q.pistol = pistol;
            o.m[(ads ? 'aim ' : 'hip ') + n] = q;
          }
        }
        out.push(o);
      }
      return out;
    }, gun);
    for (const o of R) {
      // the Draco's short handguard leaves the thumb 2 mm higher beside a hand stop (looked at, 1 Jan 2027)
      // the PPSh's barrel jacket is all holes: the base of the thumb sinks into one
      const why = [], angled = /agrip/.test(o.name);
      for (const [k, q] of Object.entries(o.m)) {
        q.f.forEach((v, i) => { if (v != null && (v > (i === 3 && angled ? 30 : 20) || v < -1)) why.push(`${k} finger ${i} ${v} mm`); });
        if (q.t > (q.pistol ? 35 : angled ? 26 : 22) || q.t < -1) why.push(`${k} thumb ${q.t} mm`);
        if (q.up > (/ak_draco.*ak_handstop/.test(o.name) ? 45 : 42)) why.push(`${k} thumb stands ${q.up} mm up`);
        if (q.palm < (gun === 'ppsh41' ? -12 : -8)) why.push(`${k} palm ${q.palm} mm in the gun`);
        if (q.turn > 0.62) why.push(`${k} hand turned ${q.turn} rad off its hold`);
        if (q.wrist > 1.05) why.push(`${k} wrist bent ${q.wrist}`);
      }
      if (why.length) { bad++; console.log(`FAIL  ${o.gun}~${o.name || 'plain'}  ${why.join(', ')}`); }
    }
    all.push(...R);
  }
  if (errors.length) { bad++; console.log('FAIL  page errors ' + errors.slice(0, 3).join(' | ')); }
} finally { await browser.close(); }
if (dump) fs.writeFileSync(dump, JSON.stringify(all));
console.log(bad ? `${bad} of ${all.length} builds failed` : `test-loya-hands-parts ${shard}/${shards}: ${all.length} builds, both hands on every one`);
process.exit(bad ? 1 : 0);
