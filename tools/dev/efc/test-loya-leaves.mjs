// W85: leaves stop a look on every map with trees, both ways and not shots; bare ground does not; and it costs a raid next to nothing.
// Usage: python3 build.py; node tools/dev/efc/test-loya-leaves.mjs [map ...]
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';
const maps = process.argv.slice(2).length ? process.argv.slice(2) : ['claudov', 'simoun', 'outpost', 'roadblock', 'village', 'convoy', 'river', 'embruns', 'meltem', 'floreal', 'givre', 'lotissement', 'tephra', 'sable', 'elatos', 'forest'];
const { browser, page, errors } = await openGame({ noMap: true, settings: { map: maps[0], mode: 'raid', quality: 'low' } }); let bad = 0;
for (const map of maps) {
  try {
    const r = await page.evaluate(async (map) => {
      if (MATCH.state !== 'menu') { endMatch(); toMenu('main'); } Settings.map = map; await mapEnsure(map); window.requestAnimationFrame = () => 0;
      const L = EFC_LEAF, R = rngOf(3), g = [], o = { on: !!L.d, skip: !!L.skip[map], cells: 0, clear: 0, hid: 0, oneWay: 0 }; if (L.d) for (const v of L.d) if (v) o.cells++;
      for (let i = 0; i < NAV.nx.length; i++) if (NAV.comp[i] === NAV.mainComp) g.push(new V3(NAV.nx[i], NAV.ny[i] + 1.6, NAV.nz[i]));
      const P = []; for (let i = 0; i < 60000 && P.length < 3000; i++) { const a = R.pick(g), b = R.pick(g), d = a.distanceTo(b); if (d > 6 && d < 70 && lineClear(a, b)) P.push([a, b]); }
      for (const [a, b] of P) { o.clear++; const h = smokeBlocks(a, b); if (h) o.hid++; if (h !== smokeBlocks(b, a)) o.oneWay++; }
      let t = performance.now(); for (let k = 0; k < 10; k++) for (const [a, b] of P) lineClear(a, b); const wall = performance.now() - t; t = performance.now(); if (L.d) for (let k = 0; k < 10; k++) for (const [a, b] of P) efcLeafDepth(a, b, L.stop); o.us = +((performance.now() - t) / P.length / 10 * 1000).toFixed(2); o.wallUs = +(wall / P.length / 10 * 1000).toFixed(2);
      if (L.d) o.kb = Math.round(L.d.length / 1024);
      return o;
    }, map);
    console.log(map, JSON.stringify(r)); assert.ok(r.clear > 300, 'looks to test');
    if (!r.skip && r.cells) { assert.ok(r.hid / r.clear < 0.35, 'a map does not go blind'); assert.ok(r.oneWay === 0, 'the same both ways'); assert.ok(r.us < 12, 'cheap: ' + r.us + ' us a look'); }
    if (['simoun', 'outpost', 'roadblock', 'village', 'floreal'].includes(map)) assert.ok(r.cells > 1000 && r.hid > 0, 'its trees hide somebody');
  } catch (e) { bad++; console.log('FAIL', map, String(e.message).slice(0, 300)); }
}
assert.deepEqual(errors, []); await browser.close(); console.log(bad ? `${bad} maps failed` : 'test-loya-leaves ok'); process.exit(bad ? 1 : 0);
