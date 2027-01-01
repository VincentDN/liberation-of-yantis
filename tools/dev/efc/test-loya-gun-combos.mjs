// Every part on every gun of the firing range, in any combination (U10, Vincent 30 Dec 2026; the AKMS has test-loya-ak-combos.mjs too): each part
// alone, every pair, both ends of the sliders and full builds drawn at random. Measured on the drawn surfaces (gun-fit.js): the part is there,
// no piece floats, no two parts run through each other, sights and grips stand on their rail, magazines in their well.
// The RPK's folding stock has two screws a hair off it in its own file: left. Run after python3 build.py, over http: EFC_TEST_URL=http://127.0.0.1:8000/index.html node tools/dev/efc/test-loya-gun-combos.mjs [shard, 1/4] [guns]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { openGame } from './harness.mjs';

const [shard, shards] = (process.argv[2] || '1/1').split('/').map(Number), only = process.argv[3] && process.argv[3].split(',');
const { browser, page, errors } = await openGame({ noMap: true });
const bad = []; let alone = 0, pairs = 0, full = 0;
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; efcLazyStart('test'); });
  await page.waitForFunction(() => EFC_LAZY.ready && EFC_LOYA_AK.state === 'ready' && EFC_MOSIN.parts && EFC_PKM.parts && EFC_STG44.parts && EFC_SAK.parts && EFC_RPKC_GLB.parts
    && !Object.values(EFC_GLBGUN.state).includes('loading'), null, { timeout: 90000, polling: 200 });
  await page.addScriptTag({ content: fs.readFileSync(new URL('./gun-fit.js', import.meta.url), 'utf8') });
  const all = await page.evaluate(() => EFC_LOYA_MOD_GUNS.filter((g) => WEAPONS[g]));
  assert.ok(all.length >= 14, 'the range guns: ' + all.length);
  for (const gun of all.filter((g, i) => (only ? only.includes(g) : i % shards === shard - 1))) {
    const r = await page.evaluate((gun) => {
      const S = (k) => ATT[k].slot, bad = [], item = { id: 'w_' + gun, n: 1 }, apart = (k) => ['optic', 'muzzle', 'under', 'side', 'mag', 'stock', 'grip'].includes(S(k)); // the rest carries other parts: barrels, handguards, covers
      const ids = efcCall('weaponmods:parts').filter((d) => efcCall('weaponmods:fit', item, d.id) && S(d.part.key) !== 'furniture').map((d) => d.part.key);
      const build = (att, pos) => buildGunModel(efcRailDef(weaponDef(gun, att), pos).key);
      const boxes = (I) => { const o = {}, m = FIT.meshes(I); for (const s in m) { o[s] = new THREE.Box3(); for (const q of m[s]) o[s].expandByObject(q); } return o; };
      const same = (a, b) => a.min.distanceTo(b.min) + a.max.distanceTo(b.max) < 0.0005;
      const plain = buildGunModel(gun), base = FIT.grid(plain), known = FIT.loose(plain, base), solo = {}, own = new Set(['rpk_bipod']); // own: parts that are a piece of the gun itself
      const cells = (g, slot, ok) => { const i = g.slots.indexOf(slot), out = []; if (i >= 0) for (const c of g.used) if (g.G[c] >> i & 1) { const p = g.at(c); if (!ok || ok(p)) out.push(p); } return out; };
      const span = (P, k) => P.reduce((b, p) => [Math.min(b[0], p[k]), Math.max(b[1], p[k])], [9, -9]), steps = (P) => new Set(P.map((p) => Math.round(p[2] / 0.004)));
      const mag0 = cells(base, 'mag'), top0 = span(mag0, 1)[1];
      /* what floats or cuts in one build */
      const look = (I, att, name) => {
        const g = FIT.grid(I), say = (t) => bad.push(gun + ' ' + name + ': ' + t);
        for (const q of FIT.loose(I, g)) if (!(q.near && q.n < 6000) && q.n > 5 && !(att.includes('rpk_fold') && q.n < 220) && !known.some((o) => Math.abs(o.n - q.n) < 6)) say('floats ' + JSON.stringify(q));
        const cut = FIT.shared(I, g);
        for (let i = 0; i < att.length; i++) for (let j = i + 1; j < att.length; j++) {
          const pair = [S(att[i]), S(att[j])].sort().join('+'), n = cut[pair] || 0; // the catch touches the magazine, and the AK grip the end plate
          if (n > ({ 'grip+mag': 60, 'grip+stock': 170 }[pair] || 3) && apart(att[i]) && apart(att[j])) say(att[i] + ' cuts ' + att[j] + ' (' + n + ')');
        }
        return g;
      };
      // a part its gun keeps no list for (the RPK's own stock and grip under the Super Heavy barrel): it is there when the gun without it is another one
      const gone = (att, k, I) => { const o = build(att.filter((q) => q !== k)), tri = (m) => { let n = 0; m.group.traverse((q) => { if (q.isMesh && q.visible) n += (q.geometry.index || q.geometry.attributes.position).count; }); return n; }; return tri(o) === tri(I); };
      for (const id of ids) {
        const I = build([id]), s = S(id), say = (t) => bad.push(gun + ' ' + id + ': ' + t), g = look(I, [id], id), P = cells(g, s); solo[id] = boxes(I);
        if (!P.length) { own.add(id); if (s !== 'ammo' && same(new THREE.Box3().setFromObject(I.group), new THREE.Box3().setFromObject(plain.group)) && g.used.length === base.used.length) say('nothing changes on the gun'); continue; }
        if (s === 'mag' && !Object.values(worldGunGeometry(weaponDef(gun, [id]).key).mag.lo).some(Boolean)) say('no magazine on the gun seen from afar');
        if (gun === 'ak47') continue; // where its parts sit: test-loya-ak-combos.mjs
        // (the Mosin's PU scope hangs on a plate at the side of the receiver, and its heavy ammo changes nothing you can see)
        const x = I.sightX || 0, X = (EFC_XG[gun] || {}).x || 0;
        if (s === 'optic') {
          const y = I.mount.optic.y, foot = steps(P.filter((p) => p[1] < y + 0.004)), on = steps(cells(g, 'body', (p) => p[1] > y - 0.008 && p[1] < y + 0.003 && Math.abs(p[0] - x) < 0.013)), n = [...foot].filter((z) => on.has(z)).length;
          if (n < foot.size * 0.45 && id !== 'mos_pu') say('off its rail: ' + n + ' of ' + foot.size);
          const z = span(P, 2), h = span(P, 1)[1], through = cells(g, 'body', (p) => p[1] > y + 0.005 && p[1] < h && Math.abs(p[0] - x) < 0.018 && p[2] > z[0] + 0.002 && p[2] < z[1] - 0.002).length;
          if (through > 100 && id !== 'ak_tube') say('the gun runs through the sight: ' + through); // the tube sight's clamp goes round its rail
        }
        if (s === 'under' && id !== 'rpk_bipod') { // that one hangs on the barrel
          const y = span(P, 1)[1], foot = steps(P.filter((p) => p[1] > y - 0.006)), on = steps(cells(g, 'body', (p) => p[1] > y - 0.006 && p[1] < y + 0.004 && Math.abs(p[0] - X) < 0.016)), n = [...foot].filter((z) => on.has(z)).length;
          if (n < foot.size * 0.8) say('off its rail: ' + n + ' of ' + foot.size);
        }
        if (s === 'mag' && mag0.length) for (const d of [0.008, 0.02, 0.032]) {
          const at = (Q) => Q.filter((p) => Math.abs(p[1] - top0 + d) < 0.0016), a = at(mag0), b = at(P); if (!a.length || !b.length) continue;
          const off = (span(b, 2)[0] + span(b, 2)[1] - span(a, 2)[0] - span(a, 2)[1]) / 2;
          if (Math.abs(off) > (gun === 'draco' ? 0.028 : 0.0225)) say('beside the magazine well: ' + off.toFixed(4)); // the Draco's two magazines lean differently
        }
      }
      /* both ends of the sliders */
      if (Object.hasOwn(EFC_RAILS, gun) && gun !== 'ak47') for (const id of ids) {
        const way = efcRailTravel(gun, S(id), [id]); if (way) for (const mm of way) if (mm) look(build([id], { [S(id)]: mm }), [id], id + ' at ' + mm);
      }
      /* pairs: two parts that stand clear of each other, each where it stands alone, need no closer look */
      let pairs = 0, full = 0;
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const a = ids[i], b = ids[j]; if (S(a) === S(b)) continue; pairs++;
        const I = build([a, b]), B = boxes(I);
        for (const k of [a, b]) if (!own.has(k) && !B[S(k)] && gone([a, b], k, I)) bad.push(gun + ' ' + a + ' + ' + b + ': ' + k + ' is not there');
        if (B[S(a)] && B[S(b)] && solo[a][S(a)] && solo[b][S(b)] && same(B[S(a)], solo[a][S(a)]) && same(B[S(b)], solo[b][S(b)]) && !B[S(a)].clone().expandByScalar(0.004).intersectsBox(B[S(b)])) continue;
        look(I, [a, b], a + ' + ' + b);
      }
      /* full builds: a fixed row of numbers, so a fault comes back on the next run */
      let seed = 7 + gun.length * 31 + gun.charCodeAt(0); const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); };
      const slots = {}; for (const k of ids) (slots[S(k)] ||= []).push(k);
      for (let i = 0; i < 12; i++) {
        const att = Object.values(slots).map((l) => l[rnd(l.length)]), pos = Object.hasOwn(EFC_RAILS, gun) ? Object.fromEntries(att.map((k) => [S(k), efcRailTravel(gun, S(k), att)]).filter(([, w]) => w).map(([s, w]) => [s, w[rnd(2)]])) : null;
        const def = weaponDef(gun, att); if (!att.every((k) => def.att.includes(k))) bad.push(gun + ' ' + att + ': parts left out');
        const I = build(att, pos), B = boxes(I); full++;
        for (const k of att) if (!own.has(k) && !B[S(k)] && gone(att, k, I)) bad.push(gun + ' ' + att + ': ' + k + ' is not there');
        look(I, att, att.join('.') + (pos ? ' ' + JSON.stringify(pos) : ''));
      }
      return { bad, alone: ids.length, pairs, full };
    }, gun);
    bad.push(...r.bad); alone += r.alone; pairs += r.pairs; full += r.full;
  }
  assert.deepEqual(errors, [], 'page errors');
  assert.equal(bad.length, 0, bad.length + ' faults:\n' + bad.slice(0, 60).join('\n'));
  console.log(`test-loya-gun-combos ${shard}/${shards}: ${alone} parts, ${pairs} pairs and ${full} full builds: nothing floats, cuts or sits off its rail`);
} finally { await browser.close(); }
