// Room for the garrison (W129): no enemy starts within EFC.cfg.wardenStartR of the start in use or in sight of it, so a start too close to the target clears the
// posts around it and packs their men at the ones left (W126, docs/loya/WAYS-IN-2026-12-23.md: two and three posts of four were empty). On every map with
// operations, for each operation the island can send there: the target keeps room for its men, and at most one post, the one beside the start, stands empty.
// Usage: python3 build.py; node tools/dev/loya/test-post-room.mjs [map ids]
import assert from 'node:assert/strict';
import { openGame } from '../efc/harness.mjs';
const SPOTS = 3; // fewer free spots than this: the post stands empty
// The roadblock on Elatos ridge is empty when it is itself the target. The island sends no operation to that map yet (bridge.js): move start 2 before it does.
const KNOWN = ['elatos checkpoint', 'elatos column'];
const only = process.argv.slice(2);
const bad = [], JOBS = 3; // browsers side by side: building a map is most of the work
const open = () => openGame({ settings: { map: 'claudov', mode: 'raid' }, w: 320, h: 180 });

async function checkMap(page, map) {
  const rows = await page.evaluate(async (map) => {
    GPUX.halt = true; Settings.map = map; await mapEnsure(map);
    const md = efcCall('map:data'), was = EFC.wd.used, city = !!EFC_LOYA_DISTRICT_OPS[map], out = [];
    const posts = md.guards.map((q, i) => ({ i, x: q.x, z: q.z, r: q.r, y: q.y !== undefined ? q.y : gy0(q.x, q.z), nodes: null }));
    for (const op of Object.keys(EFC_LOYA_OPS[map])) {
      if (city && op !== 'depot') continue; // the island sends only this one into Yantov (island/loya/bridge.js, opOf)
      const start = efcLoyaInsertFor(map, op, md), target = efcLoyaPostFor(map, op, md), p = md.inserts[start];
      EFC.wd.used = [{ x: p.x, z: p.z, y: p.y !== undefined ? p.y : gy0(p.x, p.z) }];
      const room = posts.map((q) => { const N = efcPostNodes(q); return [N.filter((c) => efcStartOk(NAV.nx[c], NAV.ny[c], NAV.nz[c])).length, N.length]; });
      out.push({ op, start, target, away: Math.round(Math.hypot(p.x - posts[target].x, p.z - posts[target].z)), room });
    }
    EFC.wd.used = was; return out;
  }, map);
  for (const r of rows) {
    const line = `${map} ${r.op}: start ${r.start}, ${r.away} m from post ${r.target}, spots ${r.room.map((q) => q.join('/')).join(' ')}`;
    console.log(line);
    const empty = r.room.flatMap(([ok], i) => (ok < SPOTS ? [i] : []));
    const known = KNOWN.includes(`${map} ${r.op}`), tight = empty.length > 1 || empty.includes(r.target);
    if (tight && !known) bad.push(`posts ${empty.join(', ')} stand empty. ${line}`);
    if (known && !tight) bad.push(`${map} ${r.op} is fine now: take it off the list of known ones`);
  }
}

const first = await open(), all = await first.page.evaluate(() => Object.keys(EFC_LOYA_OPS).filter((id) => efcCall('map:raidable', id)));
assert.ok(all.length >= 12, 'maps with operations: ' + all);
const todo = only.length ? all.filter((m) => only.includes(m)) : all;
assert.ok(todo.length, 'no such map: ' + only);
await Promise.all(Array.from({ length: Math.min(JOBS, todo.length) }, async (_, k) => {
  const { browser, page, errors } = k ? await open() : first;
  try { while (todo.length) await checkMap(page, todo.shift()); assert.deepEqual(errors, []); } finally { await browser.close(); }
}));
assert.deepEqual(bad, [], 'starts too close:\n' + bad.join('\n'));
console.log('test-post-room ok');
