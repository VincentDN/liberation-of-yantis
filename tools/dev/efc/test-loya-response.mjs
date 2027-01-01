// The occupier's response sets how hard a raid starts (99b-efc-loya-response.js, W18): per tier the elite posts, shields, Marksman,
// specialists, reactions and aim, the number of Wardens unchanged, HQ's answer to the first lost post; no op.response, nothing changes.
// Headless and muted: node tools/dev/efc/test-loya-response.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, settings: { map: 'elatos', difficulty: 1 } });
try {
  const R = await page.evaluate(() => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; const heard = []; efcOn('radio:intercept', (d) => heard.push(d.text));
    const step = (s) => { for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) { PL.ent.health = 100; matchTick(1 / 30, false); } };
    const run = (response, early = null) => {
      efcSumHide(); EFC_LOYA_RAID.result = null; Math.random = efcRng(3); EFC_ESC.log = []; EFC_RTO.off = true;
      const op = { id: 'r' + response, region: 'x', op: 'checkpoint', map: 'elatos', night: false, seed: 5, rebel: { id: 'player', name: 'Ana', perks: {} }, response, early, force: 1.6 };
      efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; BOT_ARM.map = null; botArmForMap(); BOT_ARM.map = MAPL.id; startMatch({}); step(0.5);
      const W = entities.filter((b) => b.squad === 'w' && !b.off), posts = efcCall('warden:posts'), reg = W.find((b) => !b.efcElite && !b.efcMarksman), D = efcAiDiff(reg);
      const o = { tier: efcCall('raid:response'), n: W.length, elite: posts.filter((p) => p.elite).length, eliteMen: W.filter((b) => b.efcElite).length, target: posts[efcCall('raid:target')].elite, shields: W.filter((b) => b.efcShw).length, mk: W.filter((b) => b.efcMarksman).length,
        guns: W.map((b) => b.efcMkWas ? b.efcMkWas.key : b.weapon.key), gren: W.filter((b) => b.efcLauncher).length, mg: W.filter((b) => b.efcGunner).length, old: W.filter((b) => b.efcGrenadier).length, react: +D.react[0].toFixed(3), err: +D.err.toFixed(4), dmg: D.dmg, heat: EFC_ESC.heat, tier0: EFC_ESC.tier };
      heard.length = 0; for (const e of entities) if (!e.isPlayer) { e.nadeOn = false; } EFC.cfg.graceTime = 999; step(16); o.say = heard.filter((t) => EFC_RESP.say.includes(t)); o.quietTier = EFC_ESC.tier; o.heatLater = EFC_ESC.heat;
      EFC_ESC.log = []; efcEscHeat(1, 'wipe', posts[1]); o.after = { heat: EFC_ESC.heat, tier: EFC_ESC.tier, squads: EFC_ESC.squads };
      return o;
    };
    const out = [undefined, 0, 1, 2, 3].map((t) => run(t));
    // W38: six posts lost in a row on routine patrols, in the campaign's first raid, its second and after its easy start, and at tiers 1 and 3
    const lose = (response, early) => {
      run(response, early); efcEmit('raid:begin'); EFC_ESC.log = [];
      const P = efcCall('warden:posts'), r = {}; efcEscHeat(1, 'wipe', P[1]); r.once = EFC_ESC.heat; efcEscHeat(1, 'wipe', P[1]); r.twice = EFC_ESC.heat; for (let i = 10; i < 15; i++) efcEscHeat(1, 'wipe', { ...P[1], i }); r.soon = [EFC_ESC.tier, EFC_ESC.squads];
      step(61); if (response !== 1) efcEscHeat(1, 'wipe', { ...P[1], i: 15 }); r.later = [EFC_ESC.tier, EFC_ESC.squads]; if (response === 1) { step(60); r.last = EFC_ESC.tier; } return r;
    };
    out.push({ first: lose(0, 0), second: lose(0, 1), calm: lose(0, null), search: lose(1, null), full: lose(3, null) });
    return out;
  });
  R.forEach((r) => console.log(JSON.stringify(r)));
  const W = R.pop(), at = (w) => [w.soon, w.later]; console.log(JSON.stringify(W));
  for (const w of Object.values(W)) assert.equal(w.twice, w.once, 'a post goes silent once a raid (W42)');
  assert.deepEqual(at(W.first), [[0, 0], [0, 0]], 'the first raid: HQ sends nobody'); assert.deepEqual(at(W.second), [[1, 1], [1, 1]], 'the next two: one squad'); assert.deepEqual(at(W.calm), [[1, 2], [2, 2]], 'routine patrols: two squads, mortars after a minute');
  assert.equal(W.search.soon[0], 1); assert.equal(W.search.later[0], 2, 'an active search: a minute from level to level'); assert.equal(W.search.last, 3); assert.ok(W.full.soon[0] >= 3);
  const [N, A, B, C, D] = R;
  assert.equal(N.tier, null); assert.deepEqual([A, B, C, D].map((r) => r.tier), [0, 1, 2, 3]);
  assert.equal(new Set(R.map((r) => r.n)).size, 1, 'the response adds no men');
  assert.deepEqual([A.elite, B.elite, C.elite], [0, N.elite, N.elite + 1]); assert.ok(D.elite >= C.elite); assert.ok(C.target && D.target && !A.target);
  assert.equal(A.eliteMen, 0); assert.deepEqual([A.shields, A.mk], [0, 0]); assert.equal(B.shields, N.shields); assert.equal(D.shields, N.shields + 1); assert.equal(D.mk, N.mk);
  assert.deepEqual([A, B, C, D].map((r) => [r.gren > 0, r.mg > 0, r.old]), [[false, false, 0], [true, false, 0], [true, true, 0], [true, true, 0]], 'the specialists are the grenadier and the machine gunner of 96f'); 
  // what they carry rises with the response (Vincent, 1 Jan 2027, GUNS.md FG2): plain AKMS first, railed ones from containment on, three or four parts at suppression
  const share = (r, re) => r.guns.filter((k) => re.test(k)).length / r.guns.length, plain = /^ak47$/, railed = /ak_railhg|ak_15k/, heavy = /ak_rpk/;
  console.log('guns', JSON.stringify([A, B, C, D].map((r) => [plain, railed, heavy].map((re) => +share(r, re).toFixed(2)))));
  assert.ok(share(A, plain) > 0.5 && !share(A, railed) && share(B, plain) < share(A, plain) && !share(C, plain) && share(C, railed) > 0.4 && share(D, railed) > 0.4); assert.ok(share(C, heavy) && share(D, heavy));
  assert.ok(A.react > B.react && B.react > C.react && C.react > D.react && B.react === N.react); assert.ok(A.err > B.err && C.err > D.err && B.err === N.err); assert.equal(A.dmg, D.dmg);
  assert.deepEqual([N, A, B, C, D].map((r) => r.heat), [0, -1, 0, 1, 2]); assert.ok(R.every((r) => r.quietTier === 0), 'nothing is sent before something happens');
  assert.equal(A.after.squads, 0, 'the first silent post is not answered'); assert.equal(B.after.tier, 1); assert.equal(C.after.tier, 2); assert.ok(D.after.tier >= 2 && D.after.heat === 3);
  assert.equal(N.say.length, 0); for (const r of [A, B, C, D]) assert.equal(r.say.length, 1);
  assert.deepEqual(errors, []); console.log('PASS');
} catch (e) { console.error('FAIL', e.message, errors.slice(0, 3)); process.exitCode = 1; } finally { await browser.close(); }
