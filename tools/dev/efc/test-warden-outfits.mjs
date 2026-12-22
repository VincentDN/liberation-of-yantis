// Warden outfits test: the new outfits build (Sentry, Harbour Guard, S49 Imperial Trooper, and the sculpted ones of 93i), and a raid's normal Wardens wear the
// outfit rotation (81-efc-warden-outfits.js, 81d-efc-imperial-outfit.js).
// NODE_PATH=/opt/node22/lib/node_modules node tools/dev/efc/test-warden-outfits.mjs
import { openGame, startSolo, simRun } from './harness.mjs';
const { browser, page, errors } = await openGame({ settings: { map: 'claudov', mode: 'raid' } });
const fails = [], ok = (cond, msg, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg + (info !== undefined ? ' ' + JSON.stringify(info) : '')); if (!cond) fails.push(msg); };
const built = await page.evaluate(() => EFC_LOYA_OCC.ids.map((s) => { const hi = soldierGeometry(s, 'hi'), lo = soldierGeometry(s, 'lo'); return [s, hi.attributes.position.count, lo.attributes.position.count, !!hi.userData.efcBulk, skinId(s) === s]; }));
for (const [s, hi, lo, bulk, id] of built) ok(hi > 5000 && lo > 500 && lo < hi && bulk && id, `${s} builds (hi, lo, heavy build, valid network id)`, { hi, lo });
const occ = await page.evaluate(() => {
  const tris = (s, l) => soldierGeometry(s, l).index.count / 3, out = { state: EFC_LOYA_OCC.state, tris: {} };
  for (const s of EFC_LOYA_OCC.ids) out.tris[s] = [tris(s, 'hi'), tris(s, 'lo')];
  out.plain = EFC_LOYA_OCC.ids.every((id) => { const K = SKINS[id], P = K.parts; return (EFC_LOYA_OCC_HEAD.includes(id) || !K.model) && !K.tagHead && !P.helmet && !P.mask && !P.hood && !P.nvg && !P.ghillie; }); // (the Shield Warden keeps his older body, not its helmet)
  // without the file the ids still build (a guest's stand-in), nothing throws
  EFC_LOYA_OCC.ready = false; const keep = { ...SOLDIER_GEOS };
  out.bare = EFC_LOYA_OCC.ids.every((id) => { delete SOLDIER_GEOS[id + 'lo']; const n = soldierGeometry(id, 'lo').attributes.position.count; return n > 300; });
  Object.assign(SOLDIER_GEOS, keep); EFC_LOYA_OCC.ready = true;
  return out;
});
ok(occ.state === 'ready' && occ.bare, 'the sculpted occupiers are loaded, and build without their file too', occ);
// (the older, built Sentry had 24,846 triangles near and 7,402 far away)
ok(Object.keys(occ.tris).length === 14 && Object.values(occ.tris).every(([hi, lo]) => hi <= 24846 && lo <= 7402), 'all fourteen are no heavier than the older Sentry, near and far');
ok(occ.plain, 'none of them wears the older helmets, vests or gear on top (the Shield Warden: no older helmet)');
await startSolo(page);
await simRun(page, 3);
const r = await page.evaluate(() => entities.filter((e) => !e.isPlayer && e.squad === 'w' && !e.efcOff).map((e) => [e.name, e.skin, !!e.efcMarksman, e.model && e.model.lod && e.model.lod.skin]));
console.log(JSON.stringify(r));
const normal = r.filter((x) => !x[2] && x[1] !== 'sniper'), seen = new Set(normal.map((x) => x[1]));
// (Claudov fields 4 Wardens plus the Marksman since LoYa; those rolled as snipers keep the Ghillie, two of them now and then, so only
// one to four are in the rotation, and variety is judged from three up: they
// still take consecutive outfits; the Marksman is picked after the outfits are dealt and so can swallow one of them)
const four = await page.evaluate(() => EFC_WARDEN_OUTFITS.slice());
ok(four.join() === 'assault,sentry,smg,harbour,imperial,grenadier,jumper', 'the rotation has seven outfits', four);
ok(normal.length >= 1 && normal.every((x) => (four.includes(x[1]) || x[1] === 'runner' || ['operator', 'gunner', 'launcher', 'riot'].includes(x[1]))) && (normal.length < 3 || seen.size >= 2), 'the Warden rotation hands out different outfits', [...seen]); // (the Marksman, and since S49 the Imperial pick, come after the outfits are dealt and can leave a repeat)
ok(normal.every((x) => (four.includes(x[1]) || x[1] === 'runner' || ['operator', 'gunner', 'launcher', 'riot'].includes(x[1]))), 'normal Wardens only wear rotation outfits');
ok(r.every((x) => x[1] === x[3]), 'models show the outfit they were given');
const run = await page.evaluate(() => entities.filter((e) => e.efcRunner).map((e) => e.skin));
ok(run.length === 1 && run[0] === 'runner' && !r.some((x) => x[1] === 'shotgun'), 'one Runner in his own outfit, and nobody wears the scavengers\' poncho', run);
// the Marksman's cloak (82c) stays behind his back when he turns round, however fast: share of its back that ends up inside him
const cloak = await page.evaluate(() => {
  const e = entities.find((q) => !q.isPlayer && q.squad === 'w' && !q.efcRunner && q.alive), S = e.model, v = new V3(); e.skin = 'marksman'; soldierLook(S, 'marksman', skinRel(e));
  const inside = () => {
    const C = S.cloth, T = C.sim.T, m = C.mats[SB.PEL].clone().invert(), c = C.mats[SB.CHE].clone().invert(); let n = 0, k = 0;
    for (let i = 0; i < T.n; i++) {
      const y = T.rest[i * 3 + 1]; if (T.rest[i * 3 + 2] < 0.12 || Math.abs(T.rest[i * 3]) > 0.16 || y < 0.95 || y > 1.35) continue;
      n++; v.fromArray(C.sim.p, i * 3).applyMatrix4(y > 1.15 ? c : m); if (v.z < 0.1 && Math.abs(v.x) < 0.2) k++;
    }
    return n ? k / n : 1;
  };
  const out = {};
  for (const rate of [180, 360, 720]) {
    let yaw = 0, w = 0;
    for (let f = 0; f < 110; f++) {
      if (f > 20) yaw = Math.min(Math.PI, yaw + rate * Math.PI / 180 / 60);
      e.yaw = yaw; e.vel.set(0, 0, 0); e.target = null; animSoldier(e, 1 / 60); setSoldierLod(S, true); S.root.visible = true; camera.position.copy(e.pos).add(new V3(2, 1, 2)); clothUpdate(1 / 60); w = Math.max(w, inside());
    }
    out[rate] = +w.toFixed(2);
  }
  return out;
});
ok(Object.values(cloak).every((w) => w <= 0.15), "the Marksman's cloak does not swing through his back on a turn", cloak);
ok(!errors.length, 'no page errors', errors.slice(0, 3));
await browser.close();
process.exit(fails.length ? 1 : 0);
