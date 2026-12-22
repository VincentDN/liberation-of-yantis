// What a heavy raid asks of a weaker computer: triangles and draw calls per picture at Low, Medium and High on every map, split by the thing
// drawn, plus texture and geometry memory as loaded. The raid has what the evening of 22 Dec added: rain, night, four allies, five volunteers,
// the highest response; the camera walks and turns as a player does at 40 pictures a second, so the shadow maps come due as they do in play.
// Counts come from the renderer, so they are the same on any machine (software graphics here, no frame rates).
// Usage: python3 build.py; node tools/dev/loya/low-cost.mjs <map[,map...]> [out.json]   env: LOAD=low the setting the map is loaded at,
// TIERS=low,medium (add high to compare)   TOP=12 lines per list   TURN=0.026 radians a picture (a brisk turn: 0.06)   TEX=1 the largest textures too   A setting with a minus (low-) is
// counted with the savings of 89m off
import { writeFileSync } from 'node:fs';
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';
const maps = process.argv[2].split(','), load = process.env.LOAD || 'low', tiers = (process.env.TIERS || 'low,medium').split(','), top = +(process.env.TOP || 12), all = {};
for (const map of maps) {
  const browser = await launchEfcBrowser(['--mute-audio']);
  try {
    const { page, errors } = await openGame({ browser, noMap: true, w: 320, h: 180, settings: { map, mode: 'raid', quality: load, dynres: false, eco: false } });
    const R = await page.evaluate(async ([map, tiers, TURN]) => {
      window.requestAnimationFrame = () => 1; Math.random = efcRng(12345); EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true;
      const ally = (n, c) => ({ id: n, name: n, class: c, level: 5 }), convoy = /^(convoy|forest)$/.test(map);
      const op = { id: 'low', region: 'kastro', seed: 11, night: true, weather: 'rain', response: 3, op: convoy ? 'column' : 'depot', level: 'compound', map, column: convoy ? { vehicles: 5, armour: true } : undefined, strength: 260, men: 260, force: 2.29, news: [],
        rebel: { id: 'player', name: 'Lead', level: 5, perks: {} }, allies: [ally('mila', 'marksman'), ally('dragan', 'machinegunner'), ally('ivana', 'medic'), ally('petar', 'grenadier')],
        volunteers: ['Khorava', 'Velekha', 'Marezha', 'Myrtia', 'Ghoravi'].map((from, i) => ({ id: 'from-' + i, name: from, from, class: 'volunteer', level: 1 })) };
      efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = map; const t0 = performance.now(); await mapEnsure(map); const ms = performance.now() - t0;
      efcOn('damage', () => 0); startMatch({}); for (let i = 0; i < 90; i++) matchTick(1 / 30, false);
      const cache = new Map(), kind = (o) => { let k = cache.get(o); if (k === undefined) cache.set(o, (k = kind0(o))); return k; }, kind0 = (o) => { // the thing a piece belongs to
        for (let p = o; p; p = p.parent) {
          const e = entities.find((x) => x.model && x.model.root === p); if (e) return e.efcAlly ? 'allies' : e.isPlayer ? 'you' : 'soldiers';
          if (p.userData.weather) return 'weather'; if (EFC_VEH.list.some((v) => v.root === p)) return 'vehicles'; if (p === vmScene) return 'your gun';
        }
        const path = []; for (let p = o; p && p !== scene; p = p.parent) if (p.name) path.unshift(p.name); return (path[path.length - 1] || path[0] || o.type).replace(/[:_-]?\d+(\.\d+)?/g, '').split(':').slice(0, 3).join(':') + (o.isInstancedMesh ? '*' : '');
      };
      const me = PL.ent, b = MAPL.def ? MAPL.def.bounds : MAP_DEFS[map].bounds, spots = [me.pos.toArray()];
      for (const [u, v] of [[0.3, 0.3], [0.7, 0.3], [0.5, 0.5], [0.3, 0.7], [0.7, 0.7]]) { const id = navNode(lerp(b.x0, b.x1, u), 0, lerp(b.z0, b.z1, v)); if (id >= 0) spots.push([NAV.nx[id], NAV.ny[id], NAV.nz[id]]); }
      const out = { men: entities.filter((e) => e.alive && !e.off).length, load: Math.round(ms), tiers: {} }, rb = renderer.renderBufferDirect, cams = () => csm.lights.map((l) => l.shadow.camera);
      for (const t of tiers) {
        EFC_LOW.off = t.endsWith('-'); Settings.quality = t.replace('-', ''); qualityReset(); const K = {}; let views = 0, calls = 0, tris = 0, max = 0; const by = { shadow: [0, 0], pre: [0, 0], screen: [0, 0] };
        for (const s of spots) for (let k = 0; k < 8; k++) { // two directions, four pictures each
          if (!(k % 4)) matchTick(1 / 30, false); cache.clear();
          const yaw = (k < 4 ? 0 : 2.2) + (k % 4) * TURN; camera.position.set(s[0] + (k % 4) * 0.1, s[1] + 1.65, s[2]); camera.rotation.set(0, yaw, 0, 'YXZ'); camera.updateMatrixWorld();
          updateMapDetail(); updateSoldierLods(); updateShadows(); updatePostFx();
          let vt = 0; const C = cams(), count = k % 4 > 0; // (the first picture after a jump draws every map)
          renderer.renderBufferDirect = function (cam, sc, geo, mat, o) {
            if (!count) return rb.apply(this, arguments);
            const n = geo.index ? geo.index.count : geo.attributes.position.count, r = geo.drawRange, tr = o.isPoints ? 0 : (Math.min(n, r.count) / 3) * (o.isInstancedMesh ? o.count : geo.isInstancedBufferGeometry ? geo.instanceCount : 1);
            const P = C.includes(cam) ? 'shadow' : scene.overrideMaterial && sc === scene ? 'pre' : 'screen', q = kind(o); by[P][0]++; by[P][1] += tr; (K[q] ||= [0, 0])[0]++; K[q][1] += tr; calls++; vt += tr; return rb.apply(this, arguments);
          };
          renderFrame(0); renderer.renderBufferDirect = rb; if (count) { views++; tris += vt; max = Math.max(max, vt); }
        }
        const f = (v) => Math.round(v / views); for (const L of [K, by]) for (const k in L) L[k] = L[k].map(f); out.tiers[t] = { calls: f(calls), tris: f(tris), max: Math.round(max), by, K };
      }
      let tex = 0; const list = [], seen = new Set(), P = renderer.properties, add = (x, who) => { if (!x || !x.isTexture || seen.has(x) || !P.get(x).__webglTexture) return; seen.add(x); const t0 = tex, im = x.image || x.source.data, w = (im && (im.width || (im[0] && im[0].width))) || 0, h = (im && (im.height || (im[0] && im[0].height))) || 0; tex += w * h * 4 * (x.isCubeTexture ? 6 : 1) * (x.generateMipmaps || x.mipmaps.length > 1 ? 4 / 3 : 1); list.push([Math.round((tex - t0) / 1e5) / 10, w, h, x.name || who, x.uuid.slice(0, 4)]); };
      let geo = 0; const gs = new Set(), roots = [scene, vmScene];
      for (const r of roots) r.traverse((o) => { for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) add(v, m.name || o.name || kind0(o)); for (const u of Object.values(m.uniforms || {})) add(u.value, m.name || o.name); } const g = o.geometry; if (g && !gs.has(g)) { gs.add(g); for (const a of [...Object.values(g.attributes), g.index]) if (a && a.array) geo += a.array.byteLength || a.count * a.itemSize * 4; } });
      return { ...out, outfits: Object.keys(GEAR.maps).filter((k) => k.endsWith('tp') && GEAR.maps[k].map.image.width < ATLAS_N).length, texMB: Math.round(tex / 1e6), geoMB: Math.round(geo / 1e6), mem: { ...renderer.info.memory }, programs: renderer.info.programs.length, list: list.sort((a, b) => b[0] - a[0]).slice(0, 40) };
    }, [map, tiers, +(process.env.TURN || 0.026)]);
    all[map] = R; console.log(`\n${map}: ${R.men} alive, textures ${R.texMB} MB (${R.mem.textures}; ${R.outfits} outfits at half size save ${Math.round(R.outfits * 4.2)}), shapes ${R.geoMB} MB (${R.mem.geometries}), loaded at ${load}`);
    for (const [t, T] of Object.entries(R.tiers)) console.log(` ${t.padEnd(7)} ${T.calls} calls, ${(T.tris / 1e3).toFixed(0)}k triangles (most ${(T.max / 1e3).toFixed(0)}k)  ` + Object.entries(T.by).map(([k, v]) => `${k} ${v[0]}/${(v[1] / 1e3).toFixed(0)}k`).join('  ') + '\n    ' + Object.entries(T.K).sort((a, b) => b[1][1] - a[1][1]).slice(0, top).map(([k, v]) => `${k} ${v[0]}/${(v[1] / 1e3).toFixed(1)}k`).join(', '));
    if (process.env.TEX) console.log('    ' + R.list.map((l) => `${l[3]} ${l[1]}x${l[2]} ${l[0]}`).join(', '));
    if (errors.length) console.log(errors.slice(0, 3));
  } catch (e) { console.log(map, 'FAILED', e.message.slice(0, 400)); } finally { await browser.close(); }
}
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(all));
