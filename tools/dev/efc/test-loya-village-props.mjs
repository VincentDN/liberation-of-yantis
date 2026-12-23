// The tractor, pickup, statue and farm animals on the maps (94j): the file loads; every map of the table gets its things, on the ground,
// clear of starts, exits, crates and posts; solid ones have a collision box; the model stays whole when one map follows another (a map
// frees its own geometries when it goes); without the file a map has none.
// Logic only, headless, muted.   node tools/dev/efc/test-loya-village-props.mjs [map ...]
import { openGame } from './harness.mjs';

const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const { browser, page, errors } = await openGame({ noMap: true, settings: { map: 'village', mode: 'raid', quality: 'low' } });
try {
  await page.waitForFunction(() => ['ready', 'failed'].includes(EFC_VPROP.state), null, { timeout: 30000 });
  ok((await page.evaluate(() => EFC_VPROP.state)) === 'ready', 'model not loaded');
  const ids = process.argv.length > 2 ? process.argv.slice(2) : await page.evaluate(() => Object.keys(EFC_VPROP_AT));
  for (const id of ids) {
    const r = await page.evaluate(async (id) => {
      EFC.loya.test = true; EFC_LOYA_RAID.test = true;
      if (MATCH.state !== 'menu') toMenu();
      await mapEnsure(id); startMatch({}); matchTick(1 / 30, false);
      const P = EFC_VPROP, md = efcCall('map:data'), out = { bad: [], tris: 0 }, meshes = [];
      MAPL.root.traverse((o) => { if (/^village /.test(o.name)) meshes.push(o); });
      out.n = P.built ? P.built.length : 0; out.want = EFC_VPROP_AT[id].length; out.drawn = meshes.reduce((n, m) => n + m.count, 0);
      out.shared = meshes.some((m) => Object.values(P.parts).includes(m.geometry)); // a shared one is freed with the map and never draws again
      for (const m of meshes) out.tris += m.count * m.geometry.index.count / 3;
      const pts = [['start', md.inserts], ['exit', md.extracts], ['crate', md.containers], ['post', md.guards || []]];
      for (const b of P.built || []) {
        const r = { tractor: 1.9, pickup: 2.3, statue: 1 }[b.kind] || 0.5;
        if (Math.abs(b.y - gy0(b.x, b.z)) > 0.02) out.bad.push(b.kind + ' off the ground');
        for (const [what, list] of pts) for (const p of list) if (Math.hypot(p.x - b.x, p.z - b.z) < r + 0.4) out.bad.push(`${b.kind} on a ${what} at ${b.x},${b.z}`);
        const solid = queryBoxes(b.x - 0.1, b.z - 0.1, b.x + 0.1, b.z + 0.1).some((c) => c.y1 > b.y + 0.4 && c.y0 < b.y + 1.2);
        if (EFC_VPROP_KINDS[b.kind].cols.length && !solid) out.bad.push(b.kind + ' is not solid');
      }
      return out;
    }, id);
    console.log(id, JSON.stringify(r));
    ok(r.n === r.want && r.drawn === r.want, `${id}: ${r.drawn} of ${r.want} things`); ok(!r.shared, `${id}: draws the library's own geometry`);
    ok(r.tris < 30000, `${id}: ${r.tris} triangles`); for (const b of r.bad) fails.push(`${id}: ${b}`);
  }
  const none = await page.evaluate(() => { const was = EFC_VPROP.state; EFC_VPROP.state = 'failed'; const n = COL.length; efcVpropPlace('village'); EFC_VPROP.state = was; return EFC_VPROP.built === null && COL.length === n; });
  ok(none, 'things placed without the file');
} catch (e) { fails.push(String(e).slice(0, 600)); } finally { await browser.close(); }
if (errors.length) fails.push('page errors: ' + errors.slice(0, 3).join(' | '));
if (fails.length) { console.error('FAIL\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('ok');
