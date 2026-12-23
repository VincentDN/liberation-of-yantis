// The townsmen (93o): the file loads; the old, the heavy and the young man wear heads and clothes of their own, in full and reduced detail,
// inside a man's measure and with feet on the ground; without the file they are the reshaped militia again.
// Logic only, headless, muted.   node tools/dev/efc/test-loya-townsmen.mjs
import { openGame } from './harness.mjs';

const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const { browser, page, errors } = await openGame({ settings: { map: 'claudov', mode: 'raid', quality: 'low' } });
try {
  await page.waitForFunction(() => EFC_LOYA_PART.ready && EFC_LOYA_WARD.ready && EFC_TWOMEN.ready && ['ready', 'failed'].includes(EFC_TMEN.state), null, { timeout: 60000 });
  ok((await page.evaluate(() => EFC_TMEN.state)) === 'ready', 'file not loaded');
  const r = await page.evaluate(() => {
    const out = [];
    for (const look of EFC_TOWN.looks) {
      const W = EFC_PEOPLE[look.who]; if (!W || !EFC_TMEN.who[W.id]) continue;
      const s = efcPersonSkin(look, look.who), q = { id: W.id, own: efcTwomanOf(s) === W };
      for (const lv of ['hi', 'lo']) {
        const g = soldierGeometry(s, lv), P = g.attributes.position.array; let lo = 9, hi = -9, wide = 0, bad = false;
        for (let i = 0; i < P.length; i += 3) { lo = Math.min(lo, P[i + 1]); hi = Math.max(hi, P[i + 1]); wide = Math.max(wide, Math.abs(P[i])); if (!Number.isFinite(P[i] + P[i + 1] + P[i + 2])) bad = true; }
        q[lv] = { tris: g.index.count / 3, lo: +lo.toFixed(3), hi: +hi.toFixed(3), wide: +wide.toFixed(3), bad };
      }
      out.push(q);
    }
    const W = EFC_PEOPLE.find((p) => p && p.id === 'old-man'), k = 'head-' + W.head + '-hi', g = EFC_LOYA_PART.g[k], s = efcPersonSkin(EFC_TOWN.looks[1], EFC_PEOPLE.indexOf(W));
    delete EFC_LOYA_PART.g[k]; const without = efcTwomanOf(s) === null; EFC_LOYA_PART.g[k] = g;
    return { out, without };
  });
  console.log(JSON.stringify(r));
  ok(r.out.length === 3, `${r.out.length} of 3 men in the towns`); ok(r.without, 'a missing head is still worn');
  for (const q of r.out) {
    ok(q.own, `${q.id}: not in his own clothes`); ok(q.hi.tris > 5000 && q.hi.tris < 15000 && q.lo.tris < 4000, `${q.id}: ${q.hi.tris} and ${q.lo.tris} triangles`);
    for (const lv of ['hi', 'lo']) ok(!q[lv].bad && Math.abs(q[lv].lo) < 0.05 && q[lv].hi > 1.65 && q[lv].hi < 1.85 && q[lv].wide < 0.5, `${q.id} ${lv}: ${JSON.stringify(q[lv])}`);
  }
} catch (e) { fails.push(String(e).slice(0, 600)); } finally { await browser.close(); }
if (errors.length) fails.push('page errors: ' + errors.slice(0, 3).join(' | '));
if (fails.length) { console.error('FAIL\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('ok');
