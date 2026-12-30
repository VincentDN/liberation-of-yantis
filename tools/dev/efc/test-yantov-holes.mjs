// Yantov Harbour, Old Town and Classical Centre: the faults found on the walk of 30 December 2026 (card U30) stay away.
// - Harbour: from inside the fish market and the fish traders' halls no ray that leaves by the roof or a gable reaches the sky (faces are drawn
//   from one side only, so a roof without an underside is a hole); the stone copings lie on their roofs, no strip of sky under them.
// - Old Town: no sky between the wall and the half dome of the church's apse.
// - Centre: the trees outside the garden have limbs up to their crowns and no cypress stands inside one; butterflies, petals and carp follow
//   the light, so they do not shine at night or in rain.
// - All three: nothing is drawn within 1.8 m over a marksman's perch, and a loot container stands on one level.
// Usage: python3 build.py && node tools/dev/efc/test-yantov-holes.mjs [map]
import { openGame, launchEfcBrowser } from './harness.mjs';
const only = process.argv[2], fails = [], browser = await launchEfcBrowser(['--mute-audio']);
for (const map of ['embruns', 'meltem', 'floreal'].filter((m) => !only || m === only)) {
  const { page, errors } = await openGame({ browser, noMap: true, settings: { map } });
  const r = await page.evaluate(async (map) => {
    const out = [], trees = [], kinds = new Map(), wrap = (k) => { const f = PF[k]; PF[k] = (...a) => { const p = f(...a); kinds.set(p, [k, ...a]); return p; }; };
    wrap('tree'); wrap('efcMedTree'); const C = DECOR.constructor.prototype, place0 = C.place;
    C.place = function (p, x, y, z, ...o) { const k = kinds.get(p); if (k) trees.push({ k, x, z }); return place0.call(this, p, x, y, z, ...o); };
    freeArray = () => {}; // (the faces stay readable after they went to the graphics card)
    await mapEnsure(map); C.place = place0; scene.updateMatrixWorld(true);
    // what a ray meets first among the drawn, solid faces that look at it
    const solid = []; scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.visible && o.geometry.attributes.position && o.material && !Array.isArray(o.material) && !o.material.transparent && o.material.side !== THREE.BackSide) solid.push(o); });
    const rc = new THREE.Raycaster(), hit = (p, d, far = 90, both = false) => {
      rc.set(new V3(...p), new V3(...d).normalize()); rc.near = 0.01; rc.far = far; const side = solid.map((o) => o.material.side);
      if (both) for (const o of solid) o.material.side = THREE.DoubleSide;
      const h = rc.intersectObjects(solid, false)[0]; if (both) solid.forEach((o, i) => { o.material.side = side[i]; }); return h;
    };
    // from the top of a small picture down: once something is met, no sky any more
    const sky = (what, eye, at, wide, tall, n = 12, m = 60) => {
      const f = new V3(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]).normalize(), s = new V3(-f.z, 0, f.x).normalize(), u = new V3().crossVectors(s, f); let holes = 0, met = 0;
      for (let i = 0; i < n; i++) for (let j = 0, on = false; j < m; j++) {
        const a = ((i + 0.5) / n - 0.5) * wide, b = (0.5 - (j + 0.5) / m) * tall, h = hit(eye, [f.x + s.x * a + u.x * b, f.y + s.y * a + u.y * b, f.z + s.z * a + u.z * b], 60);
        if (h) { on = true; met++; } else if (on) holes++;
      }
      if (!met || holes) out.push(`${what}: ${holes} rays through a gap, ${met} met something`);
    };
    if (map === 'embruns') {
      let up = 0, ends = 0; for (let x = -14; x <= 8; x += 1.1) for (let z = -14; z <= 14; z += 2.8) if (!hit([x, 6.6, z], [0, 1, 0])) up++;
      for (const s of [1, -1]) for (let x = -11; x <= 5; x += 1.3) for (const y of [7.2, 7.6]) if (!hit([x, y, 0], [0, 0, s])) ends++;
      if (up || ends) out.push(`fish market: ${up} rays through the roof, ${ends} through the gables`);
      let tr = 0; for (const s of [1, -1]) for (const d of [1, -1]) for (const z of [25, 26.5, 28]) if (!hit([-3.5, 5.3, s * z], [d, 0, 0])) tr++;
      if (tr) out.push(`fish traders: ${tr} rays through the gables`);
      sky('copings, harbour street', [15.5, 7.7, 47.5], [10.9, 7.6, 49.4], 0.6, 0.5, 4, 100);
    }
    if (map === 'meltem') sky('church apse', [9, 1.65, -7], [7.45, 3.8, -3], 0.4, 0.5, 4, 100);
    if (map === 'floreal') {
      const outside = trees.filter((t) => Math.abs(t.x) > 43 || Math.abs(t.z) > 53), big = outside.filter((t) => t.k[0] === 'tree'), cyp = outside.filter((t) => t.k[1] === 'cypress');
      if (big.length < 30 || cyp.length < 10) out.push(`outside trees: ${big.length} and ${cyp.length} cypresses`);
      const bare = big.filter((t) => (t.k[5] || {}).lod === 1).length, inside = cyp.filter((c) => big.some((t) => Math.hypot(t.x - c.x, t.z - c.z) < 4)).length;
      if (bare) out.push(`${bare} trees without limbs`); if (inside) out.push(`${inside} cypresses inside another tree`);
      const A = CURMAP.def.atmo, day = vieLight(), I = A.sunI, H = A.hemi; A.sunI = 0.95; A.hemi = [0x4a6cb0, 0, 1]; const night = vieLight(); A.sunI = 0.3; A.hemi = [0xd6dde6, 0, 1]; const rain = vieLight(); A.sunI = I; A.hemi = H;
      if (day < 0.95 || night > 0.3 || rain > 0.45) out.push(`butterflies: day ${day}, night ${night}, rain ${rain}`);
      const swarm = VIE.mats.filter((m) => m.fragmentShader.includes('uLit')); if (swarm.length !== 2 || swarm.some((m) => m.uniforms.uLit !== VIE.uLit)) out.push('swarms do not read the light');
    }
    let perches = 0; for (const f of efcMkRoofs()) for (const p of f.perches) { const q = p.pos || p; perches++; const h = hit([q.x, q.y + 0.6, q.z], [0, 1, 0], 1.2, true); if (h) out.push(`perch ${[q.x, q.y, q.z].map((v) => +v.toFixed(1))}: ${h.object.material.name || 'something'} ${(h.distance + 0.6).toFixed(2)} m over his feet`); }
    const flat = []; for (const c of MAP_DEFS[map].efc.containers) { const y = c.y !== undefined ? c.y : gy0(c.x, c.z), g = [[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].map(([a, b]) => groundHeight(c.x + a, c.z + b, y + 0.6)), d = Math.max(...g) - Math.min(...g); if (d > 0.2) flat.push(`${c.kind} at ${c.x}, ${c.z}: ${d.toFixed(2)}`); }
    if (flat.length) out.push('containers half on something: ' + flat.join('; '));
    return { out, perches, solid: solid.length, sample: efcMkRoofs().flatMap((f) => f.perches)[0] };
  }, map);
  console.log(map, JSON.stringify(r)); fails.push(...r.out.map((t) => `${map}: ${t}`), ...errors); await page.close();
}
await browser.close();
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-yantov-holes ok');
