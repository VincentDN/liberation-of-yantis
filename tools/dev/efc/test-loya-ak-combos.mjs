// The AKMS in any combination of parts (Vincent, 30 Dec 2026; 18g, 18ga, 18gc, 18gd): every pair of parts, and some hundreds of full builds drawn at
// random. In each one every part is there, sits on its mount (muzzle devices on the bore, sights on the rail, grips against the handguard,
// clear of the magazine at both ends of the slider), the barrel you picked is the barrel you see, and the build survives a save.
// The Draco, AK-15K and Super Heavy barrels bring a receiver of their own: test-loya-gun-combos.mjs and test-loya-ak-platform.mjs have those.
// Run after python3 build.py, over http: EFC_TEST_URL=http://127.0.0.1:8000/index.html node tools/dev/efc/test-loya-ak-combos.mjs [full builds, 300]
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const full = +(process.argv[2] || 300);
const { browser, page, errors } = await openGame({ noMap: true });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; efcLazyStart('test'); });
  await page.waitForFunction(() => EFC_LAZY.ready && EFC_LOYA_AK.state === 'ready', null, { timeout: 90000, polling: 200 });
  await page.evaluate(() => {
    const X = EFC_LOYA_AK.zen.x, v = new THREE.Vector3(), slots = {};
    for (const d of efcCall('weaponmods:parts')) if (d.part.weapons.includes('ak47') && !EFC_AKP.body[d.part.key]) (slots[ATT[d.part.key].slot] ||= []).push(d.part.key);
    const boxOf = (objs, only) => { const b = new THREE.Box3(); for (const o of objs) o.traverse((m) => { if (!m.isMesh || (only && !only(m))) return; const p = m.geometry.attributes.position, ix = m.geometry.index; for (let i = 0, n = ix ? ix.count : p.count; i < n; i++) b.expandByPoint(v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m.matrixWorld)); }); return b; };
    /* what is wrong with one build */
    const faults = (att, pos) => {
      const bad = [], say = (ok, text) => { if (!ok) bad.push(att.join('.') + (pos ? ' ' + JSON.stringify(pos) : '') + ': ' + text); };
      const def = efcRailDef(weaponDef('ak47', att), pos), I = buildGunModel(def.key), A = I.spec.A; I.group.updateMatrixWorld(true);
      say(att.every((id) => def.att.includes(id)) && def.att.length === att.length, 'parts left out: ' + def.att);
      const wood = !efcLoyaAkRailed(A), node = { ak_long: 'handguard-long', ak_heavy: 'handguard-heavy' }[A.handguard] || 'handguard-wood', geos = new Set(), meshes = [];
      I.group.traverse((o) => { if (o.isMesh) { geos.add(o.geometry); meshes.push(o); } });
      const has = (slot) => efcPartisanGeometry(efcLoyaAkBarrelModel(A)).meshes.some((m) => m.slot === slot && geos.has(m.geometry));
      say(has('handguard') === !wood && geos.has(EFC_LOYA_AK.parts[node][0].geo) === wood, 'another handguard than the barrel picked');
      say(has('hinge') === (A.stock === 'ak_pt1'), 'folding hinge');
      say(meshes.every((o) => { const s = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); return Number.isFinite(s.radius); }), 'broken mesh');
      for (const slot of Object.keys(A)) if (slot !== 'mag') say(efcRailParts(I, slot).length > 0, 'nothing drawn for ' + slot);
      const shift = efcLoyaAkBarrelShift(A), end = I.mount.muzzle;
      const mz = boxOf(efcRailParts(I, 'muzzle')), mid = mz.getCenter(new THREE.Vector3());
      say(Math.abs(mid.x - X) < 0.0012, 'muzzle device beside the bore: ' + mid.x.toFixed(4)); // the slant brake and the DTK-1 are not symmetric in height
      say(Math.abs(mid.y - end.y) < (A.muzzle ? 0.0022 : 0.004), 'muzzle device off the bore: ' + (mid.y - end.y).toFixed(4));
      say(mz.max.z > -0.4 + shift && mz.max.z < -0.375 + shift, 'muzzle device off the barrel end: ' + mz.max.z.toFixed(4));
      say(I.muzzle.position.z < mz.min.z + 0.012 && Math.abs(I.muzzle.position.x - X) < 1e-3, 'flash not at the muzzle');
      if (A.optic) {
        const b = boxOf(efcRailParts(I, 'optic').filter((o) => !(I.efcParts.rail || []).includes(o))), rail = I.mount.optic.y;
        say(Math.abs(I.sightX - X) < 1e-4, 'aim beside the sight'); say(b.min.y < rail + 0.001 && b.min.y > rail - 0.02, 'sight off its rail: ' + (b.min.y - rail).toFixed(4));
        say(I.sightY > rail + 0.02 && b.min.x < X && b.max.x > X, 'sight line');
      }
      if (A.under) {
        const b = boxOf(efcRailParts(I, 'under')), z = (b.min.z + b.max.z) / 2, F = EFC_LOYA_AK_FIT;
        const low = efcLoyaAkTilted([X, F.railY - efcLoyaAkUnderDrop(A), z])[1], mag = I.mag ? boxOf([I.mag]) : null;
        say(Math.abs((b.min.x + b.max.x) / 2 - X) < 0.0015, 'grip beside the rail'); say(b.max.y > low && b.max.y < low + 0.012, 'grip off its rail: ' + (b.max.y - low).toFixed(4));
        if (mag && !mag.isEmpty()) { // the curved magazine reaches forward under the gun: how far beside this grip
          let z = 9; I.mag.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.y > b.min.y - 0.012) z = Math.min(z, v.z); } });
          say(b.max.z < z - 0.002, 'grip in the magazine: ' + ((b.max.z - z) * 1000).toFixed(1) + ' mm');
        }
        if (wood) say(b.max.z < F.rail.z[1] + 0.012, 'grip behind the end of its rail: ' + b.max.z.toFixed(4));
      }
      if (A.side) { const b = boxOf(efcRailParts(I, 'side')); say(b.min.x < 0.022 && b.max.x > 0.02 && b.max.x < 0.05, 'side part off the flank: ' + [b.min.x, b.max.x].map((n) => n.toFixed(4))); }
      const m = boxOf([I.mag]); say(m.max.y > 0.035 && m.max.y < 0.0725 && Math.abs((m.min.x + m.max.x) / 2 - X) < 0.003, 'magazine out of its well: ' + m.max.y.toFixed(4));
      const saved = efcItemNorm({ id: 'w_ak47', n: 1, mag: 30, res: 0, mods: { parts: att.map((id) => 'part_' + id), finish: 'stock', pos: pos || undefined } });
      say(!att.length || saved.mods && saved.mods.parts.length === att.length && efcModDef(saved).key === def.key, 'not the same gun after a save');
      return bad;
    };
    window.efcAkCombos = { slots, faults };
  });
  // what 18gd draws is closed: every edge of a face is met by a neighbour running the other way, near and far version alike
  const open = await page.evaluate(() => {
    const bad = [], check = (name, g) => {
      const p = g.attributes.position, at = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((n) => Math.round(n * 1e6)).join(), edges = new Map(); let volume = 0;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
      for (let i = 0; i < p.count; i += 3) {
        for (let k = 0; k < 3; k++) { const s = at(i + k), t = at(i + (k + 1) % 3); if (s === t) continue; const flip = s > t, e = flip ? t + '/' + s : s + '/' + t; edges.set(e, (edges.get(e) || 0) + (flip ? -1 : 1)); }
        volume += a.fromBufferAttribute(p, i).dot(b.fromBufferAttribute(p, i + 1).cross(c.fromBufferAttribute(p, i + 2)));
      }
      const n = [...edges.values()].filter(Boolean).length; if (n || !(volume > 0)) bad.push(name + ': ' + n + ' open edges, volume ' + volume);
    };
    const both = (name, g) => { check(name, g); if (g.userData.efcExtLow) check(name + ' far', g.userData.efcExtLow()); };
    for (const kind in EFC_AK_MAG) { const m = efcAkMagGeometry(kind); both(kind, m.body); both(kind + ' round', m.round); }
    for (const node of ['handguard-wood', 'handguard-long', 'handguard-heavy', 'stock-wood', 'mag-drum']) EFC_LOYA_AK.parts[node].forEach((q, i) => { if (!q.geo.index && !q.geo.parameters) both(node + ' ' + i, q.geo); });
    return bad;
  });
  assert.deepEqual(open, []); console.log('ok   magazines, drum, wooden handguards and stock are closed all round, near and far');
  const slots = await page.evaluate(() => efcAkCombos.slots), parts = Object.entries(slots).flatMap(([slot, ids]) => ids.map((id) => [slot, id]));
  assert.equal(Object.keys(slots).length, 9, 'nine slots: ' + Object.keys(slots));
  const pairs = parts.flatMap(([s, a], i) => [[a], ...parts.slice(i + 1).filter(([t]) => t !== s).map(([, b]) => [a, b])]);
  // full builds: a fixed row of numbers, so a fault comes back on the next run
  let seed = 7; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); };
  const builds = Array.from({ length: full }, () => Object.values(slots).map((ids) => ids[rnd(ids.length)]));
  const run = async (list, ends) => { const bad = []; for (let i = 0; i < list.length; i += 50) bad.push(...await page.evaluate(([l, ends]) => l.flatMap((att) => {
    if (!ends) return efcAkCombos.faults(att);
    const at = (k) => Object.fromEntries(['optic', 'under', 'side'].map((s) => [s, (efcRailTravel('ak47', s, att) || [0, 0])[k]]));
    return [...efcAkCombos.faults(att, efcRailNorm('ak47', att, at(0))), ...efcAkCombos.faults(att, efcRailNorm('ak47', att, at(1)))];
  }), [list.slice(i, i + 50), ends])); return bad; };
  const report = (bad) => bad.length + ' faults:\n' + bad.slice(0, 25).join('\n');
  let bad = await run([[], ...pairs]); assert.equal(bad.length, 0, report(bad));
  console.log(`ok   the plain AKMS, its ${parts.length} parts and all ${pairs.length - parts.length} pairs of parts`);
  bad = await run(builds); assert.equal(bad.length, 0, report(bad));
  console.log(`ok   ${full} builds with all nine slots filled`);
  bad = await run(builds.slice(0, Math.ceil(full / 3)), true); assert.equal(bad.length, 0, report(bad));
  console.log(`ok   ${Math.ceil(full / 3)} of them with the sliders at both ends`);
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
