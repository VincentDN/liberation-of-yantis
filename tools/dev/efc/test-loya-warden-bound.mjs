// W63 (40i-efc-warden-bound.js): a Warden squad that comes for the enemy advances in two halves, one running to its next spot while the other
// stays and fires. Guards who hold their post do not. Hurt men, broken men and Shield Wardens are not in it; one man left fights on alone.
// The attack waves of a town defence do it too. Headless, muted. node tools/dev/efc/test-loya-warden-bound.mjs [raid|defence]
import { openGame } from './harness.mjs';

const only = process.argv[2], fails = [], ok = (c, m, got) => { if (!c) fails.push(m + (got === undefined ? '' : ': ' + JSON.stringify(got))); };

async function raid() {
  const { browser, page, errors } = await openGame({ settings: { map: 'simoun' } });
  const r = await page.evaluate(async () => {
    EFC_RUN.off = EFC_RTO.off = true; LOCK.fallback = true; Math.random = efcRng(7); startMatch({});
    const me = PL.ent, out = {}, step = (n, each) => { for (let i = 0; i < n; i++) { me.health = 1e6; me.efcDowned = null; EFC_RAID.hold = 0; if (each && each(i) === false) return; matchTick(1 / 30, false); } };
    step(40); Object.assign(EFC.cfg, { wDodge: false, wardenRespawn: 1e6, graceTime: 0 }); EFC_ESC.off = true; EFC_DEV.health = true;
    const posts = efcCall('warden:posts'), all = efcWardenBots().filter((b) => b.squad === 'w' && !b.efcMarksman), home = posts.find((q) => efcPostNodes(q).length);
    // n reinforcements 35 to 42 m from where the player stands, who know where that is
    const scene = (preset, n, seed, esc = true) => {
      Math.random = efcRng(seed); Settings.difficulty = preset; Settings.efcAiPreset = String(preset); efcAiResolve(); efcBrkReset(); efcBndReset(); EFC_BND.log = [];
      for (const q of posts) q.members = []; for (const b of efcWardenBots()) { b.alive = false; b.off = true; b.respawnT = Infinity; b.model.root.visible = false; }
      const id = navNode(home.x, gy0(home.x, home.z), home.z), at = new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]); me.pos.copy(at); me.efcGrace = { on: false };
      let c = -1; for (let k = 0; k < 4000 && c < 0; k++) { const i = Math.floor(Math.random() * NAV.count); if (NAV.comp[i] === NAV.mainComp && Math.abs(hyp(NAV.nx[i] - at.x, NAV.nz[i] - at.z) - 38) < 4 && findPath(new V3(NAV.nx[i], NAV.ny[i], NAV.nz[i]), at)) c = i; }
      const near = []; for (let i = 0; i < NAV.count; i++) if (NAV.comp[i] === NAV.mainComp && hyp(NAV.nx[i] - NAV.nx[c], NAV.nz[i] - NAV.nz[c]) < 6 && Math.abs(NAV.ny[i] - NAV.ny[c]) < 1) near.push(i);
      const men = all.slice(0, n);
      men.forEach((b, k) => {
        b.efcShw = null; b.efcShwMade = false; b.off = false; b.efcOff = false; b.efcPost = home.i; home.members.push(b); for (let t = 0; t < 30 && (!t || b.weapon.ai.sniper); t++) spawnEntity(b); initTactics(b); b.efcEsc = esc; b.nades = 0;
        const q = near[Math.floor(k * near.length / n)]; b.pos.set(NAV.nx[q], NAV.ny[q], NAV.nz[q]); b.vel.set(0, 0, 0); b.path = null; b.lastKnown.copy(at); b.lastSeenT = MATCH.time; b.chaseE = me; b.contactT = MATCH.time; b.contactD = 40;
      });
      return { men, at };
    };
    const cnt = (k) => EFC_BND.log.filter((l) => l.k === k);
    const go = (preset, seed) => {
      const { men, at } = scene(preset, 4, seed), last = men.map((b) => b.arms.shots); let both = 0, moving = 0, cover = 0, own = 0;
      step(30 * 45, () => {
        if (cnt('end').length) return false; me.pos.copy(at); me.vel.set(0, 0, 0); const m = [0, 0];
        men.forEach((b, i) => { const B = b.efcBound; if (B) { if (hyp(b.vel.x, b.vel.z) > 2.5) m[B.side]++; if (b.arms.shots > last[i]) { if (B.side === B.g.moving && !b.atCover) own++; else cover++; } } last[i] = b.arms.shots; });
        if (m[0] || m[1]) moving++; if (m[0] && m[1]) both++;
      });
      return { sides: cnt('bound').map((l) => l.side).join(''), n: cnt('bound').map((l) => l.n), d: cnt('bound').map((l) => l.d), end: cnt('end').map((l) => l.why), secs: (cnt('end')[0] || {}).secs, moving, both, cover, own, left: men.filter((b) => b.efcBound).length };
    };
    out.casual = go(1, 3); out.sky = go(3, 3); out.easy = go(0, 3);
    // who takes part (from where they are put, 38 m away)
    EFC_BND.cold = 60;
    { const { men } = scene(1, 4, 3); step(20); out.in = men.filter((b) => b.efcBound).length; men[0].health = 30; men[1].efcShw = { hp: 100 }; step(10); out.out = [!!men[0].efcBound, !!men[1].efcBound, men.filter((b) => b.efcBound).length]; men[1].efcShw = null;
      applyDamage(men[2], 9999, me, 'test', false, new V3(0, 0, -1)); step(10); out.alone = [men[3].efcBound, cnt('end').map((l) => l.why).join()]; }
    { const { men } = scene(1, 4, 3); step(20); efcBrkGo([men[0]], me, MATCH.time, {}); step(40); out.fall = [!!men[0].efcFall, !!men[0].efcBound, men.filter((b) => b.efcBound).length, men[0].tactic]; }
    { const { men } = scene(1, 3, 3, false); for (const b of men) { b.tactic = 'fight'; b.decideT = 99; } step(20, () => { for (const b of men) { b.tactic = 'fight'; b.decideT = 99; } }); out.guards = cnt('form').length; }
    { const { men } = scene(1, 3, 3, false); for (const b of men) b.tactic = 'hunt'; step(10); out.chasing = cnt('form').length; EFC_BND.off = true; step(10); out.off = [men.some((b) => b.efcBound), EFC_BND.groups.length]; EFC_BND.off = false; }
    return out;
  });
  console.log('raid', JSON.stringify(r));
  for (const k of ['casual', 'sky', 'easy']) {
    const o = r[k];
    ok(o.sides.length >= 3 && /^(01)*0?$/.test(o.sides), k + ': the halves do not take turns', o.sides);
    ok(o.n.filter((n) => n > 0).length >= o.n.length - 1 && o.d[o.d.length - 1] < o.d[0] - 8, k + ': they do not get nearer', [o.n, o.d]);
    ok(o.both < o.moving * 0.12, k + ': both halves ran at once', [o.both, o.moving]);
    ok(o.end.join() === 'there' && !o.left, k + ': it did not end near the enemy', o.end);
  }
  ok(r.casual.cover + r.sky.cover + r.easy.cover > 20 && r.casual.own + r.sky.own + r.easy.own < (r.casual.cover + r.sky.cover + r.easy.cover) * 0.25, 'the half that stays does not fire for the other', [r.casual.cover, r.sky.cover, r.easy.cover, r.casual.own, r.sky.own, r.easy.own]);
  ok(r.in >= 3 && !r.out[0] && !r.out[1] && r.out[2] <= 2, 'a hurt man or a Shield Warden is in it', [r.in, r.out]);
  ok(r.fall[0] && !r.fall[1] && r.fall[2] >= 2 && r.fall[3] === 'roam', 'a man who breaks does not leave the advance and run', r.fall);
  ok(!r.alone[0] && r.alone[1] === 'alone', 'one man left still bounds', r.alone);
  ok(r.guards === 0 && r.chasing === 1, 'guards: only those who chase', [r.guards, r.chasing]);
  ok(!r.off[0] && !r.off[1], 'EFC_BND.off leaves men in it', r.off);
  fails.push(...errors.slice(0, 4)); await browser.close();
}

async function defence() {
  const { browser, page, errors } = await openGame({ noMap: true, settings: { map: 'roadblock', mode: 'raid', difficulty: 1 } });
  const r = await page.evaluate(async () => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; Math.random = efcRng(11);
    const run = async (off) => {
      EFC_BND.off = off; let S, w; const me = PL.ent;
      // gunners, marksmen and shields never bound: take the first attack whose second wave has two riflemen on one way
      for (let seed = 5; seed < 25; seed++) {
        efcSumHide(); if (MATCH.state !== 'menu') toMenu();
        const op = { id: 'op-def', region: 'agia-marina', op: 'ambush', level: 'hilltop', map: 'claudov', defend: 'Marezha', strength: 12, night: false, seed, rebel: { id: 'player', name: 'Ana', perks: {} }, allies: [] };
        efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; await mapEnsure(op.map); startMatch({});
        S = EFC_DEF; w = S.waves[1]; for (let i = 0; i < 3; i++) matchTick(1 / 30, false);
        const n = {}; if (w.men.some((b, k) => { const fit = !b.weapon.ai.sniper && !b.efcGunner && !efcBrkShield(b) && efcBrkMan(b); const way = w.sides[k % w.sides.length]; return fit && (n[way] = (n[way] || 0) + 1) > 1; })) break;
      }
      EFC_DEV.health = true; EFC_BND.log = []; S.waves[0].out = true; S.t0 = MATCH.time - w.at + 1; S.endAt = 1e9; const t0 = MATCH.time; let at = null, bound = 0;
      // until one of them is at the square and the pair has set off: a man of the other way in may be there first, a second after the pair has formed
      for (let i = 0; i < 30 * 70 && !(at && (off || EFC_BND.log.some((l) => l.k === 'bound'))); i++) {
        me.pos.copy(S.at0); me.vel.set(0, 0, 0); me.health = 1e6; me.efcDowned = null; matchTick(1 / 30, false); bound += w.men.filter((b) => b.efcBound).length > 1 ? 1 : 0;
        if (!at && w.out && w.men.some((b) => b.alive && b.pos.distanceTo(S.at0) < 12)) at = +(MATCH.time - t0).toFixed(1);
      }
      return { at, out: w.men.length, bound, forms: EFC_BND.log.filter((l) => l.k === 'form').map((l) => [l.def, l.who.length]), bounds: EFC_BND.log.filter((l) => l.k === 'bound').map((l) => l.side + ':' + l.n + '@' + l.d).join(' '), end: EFC_BND.log.filter((l) => l.k === 'end').map((l) => l.why + l.secs).join() };
    };
    return { on: await run(false), off: await run(true) };
  });
  console.log('defence', JSON.stringify(r));
  ok(r.on.forms.length && r.on.forms.every((f) => f[0] && f[1] > 1) && r.on.bounds, 'an attack wave does not advance in halves', r.on);
  ok(r.on.at && r.on.at < 60, 'the wave does not reach the square', r.on.at);
  ok(!r.off.forms.length, 'switched off, it still does', r.off.forms);
  fails.push(...errors.slice(0, 4)); await browser.close();
}
if (only !== 'defence') await raid();
if (only !== 'raid') await defence();
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-warden-bound ok');
