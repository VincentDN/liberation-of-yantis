// C27-4 knock-down rate: Monte Carlo of hits on a Warden (real weapon damage, plates and armour through the 'damage' filter, the
// stagger stacking of 79-efc-stagger.js) until he dies. Prints tip-overs per 100 non-fatal hits and the share of fights with one,
// for ordinary Wardens and the Shield Warden. Env N (fights per weapon, default 400).
import { openGame } from './harness.mjs';

const N = +(process.env.N || 400), SET = process.env.SET ? JSON.parse(process.env.SET) : {}; // SET: EFC_STG / EFC_SHW overrides, e.g. {"stg":{"tipK":1.4}}
const { browser, page } = await openGame({ settings: { map: 'claudov' } });
const r = await page.evaluate(async ([N, SET]) => {
  Object.assign(EFC_STG, SET.stg || {}); Object.assign(EFC_SHW, SET.shw || {});
  LOCK.fallback = true; startMatch({});
  for (let i = 0; i < 10; i++) matchTick(1 / 30, false);
  const out = {}, bots = efcWardenBots().filter((b) => b.alive);
  const plain = bots.find((b) => !b.efcShwMade && !b.efcMarksman), shield = efcCall('shield:make', bots.find((b) => b !== plain && !b.efcMarksman));
  const S = EFC_STG, tipT = S.tipFall + S.tipLie + S.tipUp;
  function fight(b, w, shieldUp) {
    const W = WEAPONS[w]; let t = 1000, hp = 100, hits = 0, tips = 0;
    b.efcStg = null; b.efcTip = null; b.efcStgS = null; let tipAt = -99;
    for (let n = 0; n < 60; n++) {
      t += 60 / W.rpm * (Math.random() < 0.65 ? 1 : 2 + Math.floor(Math.random() * 3)); // misses between hits
      if (b.efcTip && t - tipAt > tipT) b.efcTip = null;
      const u = Math.random(), part = u < 0.08 ? 'head' : u < 0.28 ? 'legs' : 'body';
      let d = W.dmg[0] * (part === 'head' ? W.head : part === 'legs' ? W.legs : 1);
      MATCH.time = t; b.health = hp; b.alive = true;
      if (b.model) b.model.hitHead = part === 'head'; b.lastForce = { part };
      d = efcFilter('damage', d, b, PL.ent, W, part === 'head');
      if (!(d > 0)) continue;
      if (d >= hp) break;
      hp -= d; b.health = hp; hits++;
      const had = !!b.efcTip;
      efcStaggerHit(b, d, { x: 0, z: 1 });
      if (!had && b.efcTip) { tips++; tipAt = t; }
    }
    return { hits, tips };
  }
  for (const [name, b] of [['warden', plain], ['shield', shield]]) {
    if (!b) continue;
    for (const w of ['ak47', 'mp5', 'sks', 'm9']) {
      let H = 0, T = 0, F = 0;
      for (let i = 0; i < N; i++) { if (b.efcShw) b.efcShw.hp = 0; const f = fight(b, w); H += f.hits; T += f.tips; if (f.tips) F++; }
      out[name + ' ' + w] = { tipsPer100Hits: +(100 * T / Math.max(1, H)).toFixed(1), fightsWithTip: +(100 * F / N).toFixed(0) + '%', hitsPerFight: +(H / N).toFixed(2) };
    }
  }
  out.set = SET;
  return out;
}, [N, SET]);
console.log(JSON.stringify(r, null, 1));
await browser.close();
