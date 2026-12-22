// W115 (EFC_QUICK, 91e-efc-loya-objective.js): a Quick raid has enough enemies. On every map it offers no post is empty once the Marksman
// has gone to his roof, small maps have at least five men besides him, and nobody starts too close to you. The campaign's garrison is untouched.
// Headless, muted. node tools/dev/efc/test-loya-quick-men.mjs [map ...]; QUICK_MAPS=i/n: every n-th map from the i-th
import { openGame, launchEfcBrowser } from './harness.mjs';

const fails = [], ok = (c, m, got) => { if (!c) fails.push(m + (got === undefined ? '' : ': ' + JSON.stringify(got))); };
const browser = await launchEfcBrowser(['--mute-audio']), { page, errors } = await openGame({ browser, noMap: true, w: 320, h: 180 });
try {
  const [part, of] = (process.env.QUICK_MAPS || '0/1').split('/').map(Number);
  const maps = process.argv.length > 2 ? process.argv.slice(2) : (await page.evaluate(() => MAPS.filter((m) => efcUiRaidable(m.id)).map((m) => m.id))).filter((_, i) => i % of === part);
  await page.evaluate(() => { EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; });
  for (const m of maps) {
    const r = await page.evaluate(async (m) => {
      if (MATCH.state !== 'menu') toMenu(); Settings.map = m; await mapEnsure(m); const out = { base: efcWardenNumber(1) };
      // the number for n men in a campaign raid, and in none
      const L = EFC_LOYA_RAID; L.result = null; L.op = { id: 'c', op: 'checkpoint', map: m, force: 1, allies: [] }; out.war = efcCall('raid:garrison', 6); L.op = null; out.none = efcCall('raid:garrison', 3);
      const run = (allies) => {
        efcSumHide(); if (MATCH.state !== 'menu') toMenu(); L.result = null; const op = efcLoyaQuickOp(m); op.allies = [...Array(allies)].map((_, i) => ({ ...op.allies[0], id: 'a' + i }));
        efcCall('loya:start', { op, rebel: op.rebel }); startMatch({});
        const W = entities.filter((b) => b.squad === 'w' && b.alive && !b.off), P = efcCall('warden:posts'), U = EFC.wd.used;
        const near = U.length ? Math.min(...W.map((b) => Math.min(...U.map((u) => hyp(u.x - b.pos.x, u.z - b.pos.z))))) : 999;
        return { posts: P.map((p) => p.members.filter((b) => b.alive && !b.off).length), men: W.length, apart: W.filter((b) => b.efcMarksman).length, near: Math.round(near), spare: efcEscPool().length };
      };
      out.alone = run(0); out.one = run(1); out.four = run(4); out.startR = EFC.cfg.wardenStartR; return out;
    }, m);
    console.log(m, JSON.stringify(r));
    for (const k of ['alone', 'one', 'four']) {
      const o = r[k]; ok(o.posts.every((n) => n > 0), `${m}, ${k}: an empty post`, o.posts); ok(o.men - o.apart >= 5, `${m}, ${k}: too few men`, o); ok(o.spare >= 2, `${m}, ${k}: no reinforcement squad left`, o.spare);
      ok(o.near >= r.startR - 1, `${m}, ${k}: somebody starts beside you`, o.near);
    }
    ok(r.war === 6 && r.none === 3, m + ': the campaign or a plain raid changed', [r.war, r.none]);
  }
  ok(!errors.length, 'page errors', errors.slice(0, 3));
} finally { await browser.close(); }
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('PASS Quick raids have enough enemies');
