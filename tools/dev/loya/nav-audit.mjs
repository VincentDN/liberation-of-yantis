// LoYa: where soldiers get stuck. Plays a raid on a map headless, watches every soldier and says who wanted to walk and got nowhere, and where.
// node tools/dev/loya/nav-audit.mjs <map id,...|all> [walk|follow|fight|all] [seconds]   env SEED=1, OUT=file.json, AT=1 (list the places)
//   walk    every guard and ally is sent across the map again and again (the player is ignored): the network and the way they walk it
//   follow  the player runs from exit to exit with four allies behind him: how far they fall behind
//   fight   the raid as it is played, by the stand-in player of play-bot.js: tactics, cover, flanks, crowds
//   battle  one of the large battles of the developer menu, SIZE=heavy|large|huge (the map id is then the battle's), the player stands where he starts
// Numbers are per soldier-minute of wanting to move: `stuck` seconds without getting anywhere (under 0.4 m in 1.5 s), `loop` seconds of going to and
// fro (under 1.5 m from where he was 6 s ago after walking 6 m), `rub` seconds pushed against something (b.bump over a half),
// `standing inside another`: share of standing time with another standing man under half a metre away (U21), PAIRS=1 lists who;
// `idle` seconds standing with somewhere to go and no way there, `free` calls of botUnstick; `nopath` setPath calls that found no way.
import fs from 'node:fs';
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';
const ALL = ['claudov', 'floreal', 'givre', 'tephra', 'meltem', 'embruns', 'lotissement', 'sable', 'simoun', 'river', 'roadblock', 'village', 'elatos', 'forest', 'convoy', 'outpost'];
const maps = !process.argv[2] || process.argv[2] === 'all' ? ALL : process.argv[2].split(','), kinds = !process.argv[3] || process.argv[3] === 'all' ? ['walk', 'follow', 'fight'] : process.argv[3].split(','), secs = +(process.argv[4] || 120);
const bot = fs.readFileSync(new URL('./play-bot.js', import.meta.url), 'utf8'), res = [];
/* in the page */
async function audit([map, kind, secs, seed]) {
  LOCK.fallback = true; EFC.loya.test = true; EFC_LOYA_RAID.test = true;
  const ally = (id, c) => ({ id, name: id, class: c, level: 5 });
  const op = { ...efcLoyaQuickOp(map), id: 'op-nav', quick: false, seed: seed + 6, allies: [ally('mila', 'marksman'), ally('dragan', 'machinegunner'), ally('ivana', 'medic'), ally('petar', 'grenadier')] };
  if (kind === 'fight') BOT.hook(), BOT.tough = 0.05;
  Math.random = efcRng(seed);
  if (kind !== 'battle') { efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = map; await mapEnsure(map); startMatch({}); }
  EFC_DEV.aggro = kind === 'walk' || kind === 'follow'; EFC_DEV.health = kind !== 'fight'; if (kind === 'battle' && efcConvoyMap()) EFC_AMB.goAt = 0;
  const W = new Map(), at = {}, T = { want: 0, stuck: 0, loop: 0, free: 0, rub: 0, idle: 0, nopath: 0, paths: 0, worst: 0, legs: 0, done: 0, gap: [], ported: 0, slow: 0, stand: 0, shared: 0, eyes: 0, pairs: {} }, me = PL.ent; let on = true;
  const place = (b, k, n) => { const key = Math.round(b.pos.x / 2) * 2 + ',' + Math.round(b.pos.y) + ',' + Math.round(b.pos.z / 2) * 2, a = at[key] || (at[key] = { n: 0, k: {}, who: {}, t: {} }); a.n += k === 'rub' ? 0 : n; a.k[k] = (a.k[k] || 0) + n; a.who[b.name] = 1; a.t[b.tactic] = (a.t[b.tactic] || 0) + 1; };
  const u0 = botUnstick; botUnstick = function (b, now) { if (on) { T.free++; } return u0(b, now); };
  const s0 = setPath; setPath = function (b, t) { s0(b, t); if (on) { T.paths++; if (!b.path) { T.nopath++; const w = W.get(b); if (w) w.no = MATCH.time; place(b, 'nopath', 0.1); } } };
  const c0 = efcAllyLog; efcAllyLog = function (k, o) { if (k === 'catchUp') T.ported++; return c0(k, o); };
  const men = () => entities.filter((b) => !b.isPlayer && !b.isRemote && b.alive && !b.off && !b.efcMarksman);
  const still = (b) => hyp(b.vel.x, b.vel.z) < 0.35, kindOf = (b) => (b.isPlayer ? 'player' : (b.efcAlly ? 'ally ' + b.efcAlly.order.type : 'warden') + ' ' + b.tactic + (b.downed || b.efcDown ? ' down' : ''));
  const watch = (dt) => { const now = MATCH.time, L = men().filter(still); if (me.alive && still(me)) L.push(me);
    if (me.alive && men().some((b) => Math.abs(b.pos.y - me.pos.y) < 1 && hyp(b.pos.x - me.pos.x, b.pos.z - me.pos.z) < 0.4)) T.eyes += dt;
    for (const b of L) { if (b !== me) T.stand += dt; for (const o of L) if (o !== b && Math.abs(o.pos.y - b.pos.y) < 1 && hyp(o.pos.x - b.pos.x, o.pos.z - b.pos.z) < 0.5) { if (b !== me) T.shared += dt; const k = [kindOf(b), kindOf(o)].sort().join(' + '); T.pairs[k] = (T.pairs[k] || 0) + dt / 2; break; } }
    for (const b of men()) {
      let w = W.get(b); if (!w || w.life !== b.spawnAt) W.set(b, w = { life: b.spawnAt, h: [], walked: 0, s: 0, x: b.pos.x, z: b.pos.z });
      const wants = hyp(b.input.mx, b.input.mz) > 0.12 && b.tactic !== 'fight' && !(b.tactic === 'cover' && b.atCover) && now >= (b.blindT || 0);
      w.walked += hyp(b.pos.x - w.x, b.pos.z - w.z); w.x = b.pos.x; w.z = b.pos.z;
      if (b.bump > 0.5 && b.tactic !== 'fight') { T.rub += dt; place(b, 'rub', dt); }
      if (!wants && now - (w.no ?? -9) < 1.1 && b.tactic !== 'fight' && b.tactic !== 'cover') { T.idle += dt; place(b, 'idle', dt); }
      if (wants) { T.want += dt; w.w = (w.w || 0) + dt; } else { w.h = []; w.w = 0; w.s = 0; continue; }
      if (now - (w.t || 0) < 0.25) continue; w.t = now;
      w.h.push([now, b.pos.x, b.pos.z, w.walked]); while (w.h.length > 1 && now - w.h[1][0] >= 6) w.h.shift();
      const a = w.h.find((q) => now - q[0] <= 1.75), first = w.h[0];
      if (a && now - a[0] > 1.4 && hyp(a[1] - b.pos.x, a[2] - b.pos.z) < 0.4) { T.stuck += 0.25; w.s += 0.25; T.worst = Math.max(T.worst, w.s); place(b, 'stuck', 0.25); }
      else { w.s = 0; if (now - first[0] > 5.5 && w.walked - first[3] > 6 && hyp(first[1] - b.pos.x, first[2] - b.pos.z) < 1.5) { T.loop += 0.25; place(b, 'loop', 0.25); } }
    } };
  const dt = 1 / 30, live = () => MATCH.state === 'playing' && !EFC_LOYA_RAID.result, X = [];
  for (let i = 0; i < NAV.count; i += 37) if (NAV.comp[i] === NAV.mainComp) X.push(i);
  const node = (i) => new V3(NAV.nx[i], NAV.ny[i], NAV.nz[i]);
  for (let i = 0; i < 30; i++) matchTick(dt, false);
  let n = 0; const steps = secs * 30;
  if (kind === 'walk') {
    // everybody gets a place 15 to 70 m off, walks there, gets the next; late = more than twice the time the way takes
    const J = new Map(), goal0 = pickGoal;
    pickGoal = function (b, now) { const j = J.get(b); if (j && !j.end && now - j.t < j.max) { const g = j.to.clone(); return g; }
      if (j) { T.legs++; if (j.end) T.done++; else { place(b, 'late', 1); (T.late = T.late || []).push([Math.round(b.pos.x), +b.pos.y.toFixed(1), Math.round(b.pos.z), Math.round(j.to.x), +j.to.y.toFixed(1), Math.round(j.to.z)]); } }
      for (let k = 0; k < 30; k++) { const to = node(X[Math.floor(Math.random() * X.length)]), d = hyp(to.x - b.pos.x, to.z - b.pos.z); if (d < 15 || d > 70 || efcNavZoneAt(to.x, to.y, to.z, 1)) continue; const way = findPath(b.pos, to, botNearNode(b)); if (!way) { T.nopath++; continue; }
        let l = 0; for (let q = 1; q < way.length; q++) l += way[q].distanceTo(way[q - 1]); J.set(b, { t: now, to, l, max: 8 + l / 1.5, end: false }); return to.clone(); }
      return goal0(b, now); };
    for (; n < steps && live(); n++) { matchTick(dt, false); watch(dt); for (const [b, j] of J) { if (!b.alive) continue; if (b.efcAlly) { b.efcAlly.order.type = 'hold'; b.efcAlly.slot = j.to; } if (!j.end && b.pos.distanceTo(j.to) < 2) { j.end = true; b.goal = null; b.path = null; b.holdT = 0; } b.efcPatrol = null; } }
  } else if (kind === 'follow') {
    let to = null, bad = 0; const S = [];
    for (; n < steps && live(); n++) {
      if (!to || hyp(me.pos.x - to.x, me.pos.z - to.z) < 1.5 || bad > 60) { const c = X.map(node).filter((p) => { const d = hyp(p.x - me.pos.x, p.z - me.pos.z); return d > 25 && d < 80; }); to = c[Math.floor(Math.random() * c.length)] || node(X[0]); BOT.path = null; bad = 0; S.push(1); }
      if (!BOT.walk(to, dt, n % 900 < 450 ? 4.6 : 2.1)) bad++; // (with the 2.3 the game adds from me.vel: 6.9 m/s, a player's sprint, then 4.4, his walk)
      me.vel.set(-Math.sin(me.yaw) * 4, 0, -Math.cos(me.yaw) * 4);
      matchTick(dt, false); watch(dt);
      if (n % 30 === 0) for (const b of EFC_ALLY.on) if (b.alive) { const d = b.pos.distanceTo(me.pos); T.gap.push(d); if (d > 20) place(b, 'behind', 1); }
    }
    T.legs = S.length;
  } else if (kind === 'battle') { for (; n < steps && live(); n++) { matchTick(dt, false); watch(dt); }
  } else {
    const tick = matchTick, end = MATCH.time + secs; matchTick = function (d, r) { const o = tick(d, r); watch(d); n++; return o; };
    const base = BOT.live.bind(BOT); BOT.live = () => base() && MATCH.time < end && live();
    await BOT.objective(); while (BOT.live()) { const f = BOT.foes().sort((a, b) => a.pos.distanceTo(me.pos) - b.pos.distanceTo(me.pos))[0]; if (!f) break; BOT.path = null; await BOT.goTo(f.pos.clone(), 6, 20); await BOT.step(1); }
    matchTick = tick;
  }
  on = false; T.gap.sort((a, b) => a - b);
  return { map, kind, secs: Math.round(n / 30), men: men().length, T: { ...T, gap: undefined, gapMed: T.gap[T.gap.length >> 1], gap90: T.gap[Math.floor(T.gap.length * 0.9)] },
    at: Object.entries(at).sort((a, b) => b[1].n - a[1].n).slice(0, 14).map(([k, v]) => [k, +v.n.toFixed(1), v.k, Object.keys(v.who).length, v.t]) };
}
for (const map of maps) for (const kind of kinds) {
  const { browser, page, errors } = await openGame({ browser: await launchEfcBrowser(['--mute-audio']), noMap: true, w: 320, h: 180 });
  try {
    await page.evaluate(bot);
    if (kind === 'battle') { await page.evaluate(([id, size]) => { LOCK.fallback = true; efcBattleStart(id, size); }, [map, process.env.SIZE || 'large']); await page.waitForFunction(() => MATCH.state === 'playing', null, { timeout: 200000, polling: 300 }); }
    const r = await page.evaluate(audit, [map, kind, secs, +(process.env.SEED || 1)]), T = r.T, m = T.want / 60 || 1, f = (v) => (v / m).toFixed(2);
    r.per = { stuck: +f(T.stuck), loop: +f(T.loop), rub: +f(T.rub), idle: +f(T.idle), free: +f(T.free) }; r.errors = errors; res.push(r);
    console.log(`${map} ${kind}: ${r.secs} s, ${r.men} men, ${m.toFixed(0)} min walked | per min: stuck ${f(T.stuck)} s, to and fro ${f(T.loop)} s, rubbing ${f(T.rub)} s, idle ${f(T.idle)} s, freed ${f(T.free)} | longest ${T.worst.toFixed(1)} s | no path ${T.nopath}/${T.paths} | standing inside another ${((T.shared / (T.stand || 1)) * 100).toFixed(2)} % of ${(T.stand / 60).toFixed(0)} min, in the player's face ${T.eyes.toFixed(1)} s` +
      (kind === 'walk' ? ` | arrived ${T.done}/${T.legs}` : kind === 'follow' ? ` | gap ${T.gapMed.toFixed(1)} m, 90 % ${T.gap90.toFixed(1)} m, carried ${T.ported}` : ''));
    if (process.env.PAIRS) console.log('    ' + Object.entries(T.pairs).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + ' ' + v.toFixed(1) + ' s').join('\n    '));
    if (process.env.AT) for (const a of r.at) console.log('   ', JSON.stringify(a)); if (process.env.AT && T.late) console.log('    late', JSON.stringify(T.late));
    if (errors.length) console.log('    errors', errors.slice(0, 2));
  } catch (e) { console.log(map, kind, 'CRASH', e.message.split('\n').slice(0, 4).join(' | ')); process.exitCode = 1; }
  await browser.close();
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(res, null, 1));
}
