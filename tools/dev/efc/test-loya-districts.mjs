// LoYa S56: an island operation in Yantov (loya-op with a district's map, island/loya/districts.js) starts a raid on that district, at the
// insert nearest the operation's target post, with its own brief; the result goes back as loya-result.
// node tools/dev/efc/test-loya-districts.mjs [map ids, default all seven]
import { openGame } from './harness.mjs';
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['embruns', 'meltem', 'floreal', 'givre', 'lotissement', 'tephra', 'sable'];
const fails = [];
for (const map of ids) {
  const { browser, page, errors } = await openGame({ settings: { map } });
  const r = await page.evaluate(async (map) => {
    const op = { id: 'op-' + map, region: 'kastro', op: 'depot', map, night: false, seed: 42, rebel: { id: 'r1', name: 'Mira', perks: {} } };
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; localStorage.removeItem('loya-result');
    const spec = EFC_LOYA_OPS[map], D = MAP_DEFS[map].efc, out = { raidMap: efcLoyaRaidMap(op), brief: efcLoyaBrief(op), name: mapById(map).name };
    out.posts = Object.values(spec).every((s) => s.post === 'elite' ? D.guards.some((g) => g.elite) : D.guards[s.post] && !D.guards[s.post].elite);
    out.started = efcCall('loya:start', { op, rebel: op.rebel });
    LOCK.fallback = true; startMatch({});
    for (let i = 0; i < 20; i++) matchTick(1 / 30, false);
    const md = efcCall('map:data'), p = PL.ent.pos, ins = md.inserts[efcLoyaInsertFor(map, 'depot', md)];
    out.playing = MATCH.state === 'playing' && MAPL.id === map && md === D;
    out.dist = +Math.hypot(ins.x - p.x, ins.z - p.z).toFixed(1);
    efcRaidExtract(md.extracts[0]);
    for (let i = 0; i < 150 && !EFC_LOYA_RAID.result; i++) matchTick(1 / 30, false);
    efcSumLeave('hideout'); await new Promise((q) => setTimeout(q, 50));
    out.result = JSON.parse(localStorage.getItem('loya-result') || 'null');
    return out;
  }, map);
  console.log(map, JSON.stringify(r));
  if (r.raidMap !== map || !r.started || !r.playing) fails.push(map + ': the raid is not on the district');
  if (!/^Yantov /.test(r.name) || !/^Take the /.test(r.brief) || !r.posts) fails.push(map + ': name, brief or posts');
  if (r.dist > 4) fails.push(`${map}: ${r.dist} m from the operation's insert`);
  if (!r.result || r.result.opId !== 'op-' + map || r.result.outcome !== 'extracted') fails.push(map + ': no loya-result');
  if (errors.length) fails.push(map + ': ' + errors.join(' | '));
  await browser.close();
}
console.log(fails.length ? 'FAILED\n' + fails.join('\n') : 'district operations: ok'); process.exit(fails.length ? 1 : 0);
