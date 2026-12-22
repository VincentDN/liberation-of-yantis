// Warden outfits test: the new outfits build (Sentry, Harbour Guard, S49 Imperial Trooper, and the eleven sculpted ones of 93i), and a raid's normal Wardens wear the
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
ok(occ.state === 'ready' && occ.bare, 'the eleven sculpted occupiers are loaded, and build without their file too', occ);
// (the older, built Sentry had 24,846 triangles near and 7,402 far away)
ok(Object.keys(occ.tris).length === 11 && Object.values(occ.tris).every(([hi, lo]) => hi <= 24846 && lo <= 7402), 'all eleven are no heavier than the older Sentry, near and far');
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
ok(normal.length >= 1 && normal.every((x) => (four.includes(x[1]) || x[1] === 'runner' || x[1] === 'riot')) && (normal.length < 3 || seen.size >= 2), 'the Warden rotation hands out different outfits', [...seen]); // (the Marksman, and since S49 the Imperial pick, come after the outfits are dealt and can leave a repeat)
ok(normal.every((x) => (four.includes(x[1]) || x[1] === 'runner' || x[1] === 'riot')), 'normal Wardens only wear rotation outfits');
ok(r.every((x) => x[1] === x[3]), 'models show the outfit they were given');
const run = await page.evaluate(() => entities.filter((e) => e.efcRunner).map((e) => e.skin));
ok(run.length === 1 && run[0] === 'runner' && !r.some((x) => x[1] === 'shotgun'), 'one Runner in his own outfit, and nobody wears the scavengers\' poncho', run);
ok(!errors.length, 'no page errors', errors.slice(0, 3));
await browser.close();
process.exit(fails.length ? 1 : 0);
