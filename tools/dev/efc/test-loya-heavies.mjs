// W93 (96f-efc-loya-heavies.js): the grenadier with a launcher and the machine gunner. How many there are, who they are and how they look;
// the gunner keeps firing at where he last saw you, the grenadier sends a round there; when they must not; and what the presets change.
// Headless, muted. node tools/dev/efc/test-loya-heavies.mjs [map]
import { openGame } from './harness.mjs';

const fails = [], ok = (c, m, got) => { if (!c) fails.push(m + (got === undefined ? '' : ': ' + JSON.stringify(got))); };
const { browser, page, errors } = await openGame({ settings: { map: process.argv[2] || 'simoun' } });
try {
  const r = await page.evaluate(() => {
    LOCK.fallback = true; Math.random = efcRng(7); EFC_DEV.health = true; EFC_HVY.two = 5; startMatch({});
    const me = PL.ent, out = {}, step = (s, each) => { for (let i = 0; i < s * 30; i++) { me.health = 1e6; me.efcDowned = null; EFC_RAID.hold = 0; if (each && each(i) === false) return i / 30; matchTick(1 / 30, false); } return s; };
    // --- how many
    const tier0 = efcRespTier, op0 = EFC_LOYA_RAID.op, want = (t, n) => { window.efcRespTier = efcRespTier = () => t; const w = efcHvyWant(n); efcRespTier = tier0; return w.join(); };
    out.tiers = [0, 1, 2, 3].map((t) => want(t, 8)); EFC_HVY.two = 8; out.quick = [want(null, 4), want(null, 8)]; out.one = [...Array(20)].map(() => want(null, 6)); EFC_HVY.two = 5;
    out.not = [{ defend: 'x' }, { prepared: true }].map((o) => { EFC_LOYA_RAID.op = o; const w = want(3, 8); EFC_LOYA_RAID.op = op0; return w; });
    // --- who
    const men = () => entities.filter((e) => e.alive && efcBrkMan(e)), get = (k) => men().find((e) => e[k]);
    for (let i = 0; i < 12 && !(get('efcGunner') && get('efcLauncher')); i++) { efcSumHide(); toMenu(); startMatch({}); }
    const G = get('efcGunner'), L = get('efcLauncher'), R = men().find((e) => !e.efcHvyWas && !e.efcRto && !e.efcRunner);
    out.who = { all: men().map((e) => [e.name, e.weapon.key, e.skin]), g: [G.name, G.weapon.key, G.skin, G.model.lod.skin], l: [L.name, L.weapon.cat, L.skin, L.model.lod.skin, L.efcLauncher.rounds], guns: men().filter((e) => e.weapon === efcArmDef(EFC_HVY.gun)).length, both: men().some((e) => (e.efcGunner || e.efcLauncher) && (e.efcRunner || e.efcRto || e.efcShwMade)) };
    // --- alone in a street: a man at A, the place he last saw his enemy at B, D m apart and in the open
    step(1.5); Object.assign(EFC.cfg, { wDodge: false, wProneChance: 0, wardenRespawn: 1e6, graceTime: 0 }); EFC_ESC.off = EFC_RUN.off = EFC_BND.off = true; EFC_RTO.off = true;
    for (const e of entities) if (!e.isPlayer && ![G, L, R].includes(e)) { e.alive = false; e.off = true; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; }
    const node = (i) => new V3(NAV.nx[i], NAV.ny[i], NAV.nz[i]), open = (i) => NAV.comp[i] === NAV.mainComp && Math.abs(NAV.ny[i] - gy0(NAV.nx[i], NAV.nz[i])) < 0.1, up = (p, h) => new V3(p.x, p.y + h, p.z);
    const pair = (D) => { const rnd = efcRng(5); for (let k = 0; k < 60000; k++) { const i = Math.floor(rnd() * NAV.count), j = Math.floor(rnd() * NAV.count); if (!open(i) || !open(j)) continue; const a = node(i), b = node(j); if (Math.abs(a.distanceTo(b) - D) < 1 && Math.abs(a.y - b.y) < 1 && lineClear(up(a, 1.4), up(b, 0.8)) && lineClear(up(a, 1.4), up(a, 14)) && lineClear(up(b, 0.5), up(b, 14))) return [a, b]; } throw new Error('no open pair ' + D); };
    let away = null; // where the player waits: the open spot farthest from the scene
    const far = () => { me.pos.copy(away); me.vel.set(0, 0, 0); };
    const park = (b) => { b.off = true; b.alive = false; };
    const put = (b, D, age = 2) => {
      for (const e of [G, L, R]) if (e !== b) park(e); const [A, B] = pair(D); let d = 0; for (let i = 0; i < NAV.count; i += 5) if (open(i)) { const p = node(i), q = Math.min(p.distanceTo(A), p.distanceTo(B)); if (q > d) { d = q; away = p; } }
      Object.assign(b, { off: false, alive: true, health: 100, visible: false, target: me, chaseE: me, lastHitT: -99, efcHose: null, efcLob: null, efcHoseT: 0, burstLeft: 0, efcPinned: false, efcSupp: 0, efcFall: null, nades: 0, blindT: 0, tactic: 'hunt', path: null, atCover: false, efcBound: null });
      b.arms.reload = null; armsW(b).mag = b.weapon.mag; b.pos.copy(A); b.vel.set(0, 0, 0); b.lastKnown.copy(B); b.lastSeenT = MATCH.time - age; b.yaw = b.lookYaw = Math.atan2(-(B.x - A.x), -(B.z - A.z)); far(); return [A, B];
    };
    const preset = (n) => { Settings.difficulty = n; Settings.efcAiPreset = String(n); efcAiResolve(); };
    const lk = (b, B, age) => { b.visible = false; b.senseT = 9; b.target = me; b.lastKnown.copy(B); if (age !== undefined) b.lastSeenT = MATCH.time - age; };
    // the gunner: at once, from where he stands, at that place; then a pause that depends on the preset
    const shots0 = fireShotHook(); function fireShotHook() { const S = []; const f0 = window.efcNearMiss; efcNearMiss = function (s, o, d, t, h) { S.push([s, o.clone(), d.clone(), MATCH.time]); return f0(s, o, d, t, h); }; return S; }
    const hose = (n) => { preset(n); const [A, B] = put(G, 25); shots0.length = 0; let on = 0, t1 = null, from = null, starts = [], was = false; const n0 = G.arms.shots;
      step(14, () => { far(); lk(G, B, 2); const h = !!G.efcHose; if (h && !was) { starts.push(MATCH.time); from = G.pos.clone(); } was = h; if (h) on++; if (starts.length === 1 && h) t1 = G.pos.distanceTo(from); });
      const off = shots0.filter((s) => s[0] === G).map(([, o, d]) => { const v = B.clone().sub(o); v.y += 1.1; return v.clone().addScaledVector(d, -v.dot(d)).length(); });
      return { starts: starts.length, gap: starts.length > 1 ? +(starts[1] - starts[0]).toFixed(1) : 0, moved: +(t1 || 0).toFixed(2), shots: G.arms.shots - n0, off: off.length ? +(off.reduce((a, b) => a + b) / off.length).toFixed(2) : null, on: +(on / 30).toFixed(1) }; };
    out.hose = [0, 1, 3].map(hose);
    { preset(1); const quiet = (f) => { const [A, B] = put(G, 25); const all = () => { far(); lk(G, B, 2); f(A, B); }; step(0.4, all); const n0 = G.arms.shots; step(3, all); /* (the friend's body needs a moment to be there) */ return G.arms.shots - n0; };
      out.hoseNot = { stale: quiet((A, B) => lk(G, B, 30)), pinned: quiet(() => { G.efcPinned = true; }), hurt: quiet(() => { G.health = 20; }), friend: quiet((A, B) => { G.pos.x = A.x; G.pos.z = A.z; R.off = false; R.alive = true; R.pos.copy(A).lerp(B, 0.4); R.vel.set(0, 0, 0); R.tactic = 'roam'; R.decideT = 99; }) }; park(R); G.efcPinned = false; }
    { const m = (g) => { PL.suppress = 0; const o = me.pos.clone().add(new V3(0.5, 1.5, 20)); G.efcGunner = g; G.alive = true; efcNearMiss(G, o, new V3(0, 0, -1), 60, null); const s = PL.suppress; G.efcGunner = true; return +s.toFixed(3); }; far(); out.shake = [m(false), m(true)]; PL.suppress = 0; }
    // the grenadier
    const boom = [], burst0 = efcAbBurst; efcAbBurst = function (who, p, ...a) { boom.push([who, p.clone(), a[0]]); return burst0(who, p, ...a); };
    const lob = (n, D = 30) => { preset(n); const [A, B] = put(L, D); L.efcLauncher = { rounds: EFC_HVY.rounds, next: 0 }; boom.length = 0; const t0 = MATCH.time, at = []; let was = 4;
      step(n === 0 ? 70 : 45, () => { far(); lk(L, B, 2); L.pos.x = A.x; L.pos.z = A.z; if (L.efcLauncher.rounds < was) { was = L.efcLauncher.rounds; at.push(+(MATCH.time - t0).toFixed(1)); } });
      return { at, left: L.efcLauncher.rounds, off: boom.filter((b) => b[0] === L).map((b) => +hyp(b[1].x - B.x, b[1].z - B.z).toFixed(1)), kind: boom.map((b) => b[2]).filter((v, i, a) => a.indexOf(v) === i) }; };
    out.lob = [0, 1, 3].map((n) => lob(n)); out.far = lob(1, 48);
    { preset(1); const quiet = (f, D = 30) => { const [A, B] = put(L, D); L.efcLauncher = { rounds: 4, next: 0 }; step(5, () => { far(); lk(L, B, 2); L.pos.x = A.x; L.pos.z = A.z; f(A, B); }); return 4 - L.efcLauncher.rounds; };
      out.lobNot = { near: quiet(() => {}, 9), stale: quiet((A, B) => lk(L, B, 20)), pinned: quiet(() => { L.efcPinned = true; }), sees: quiet(() => { L.visible = true; L.tactic = 'fight'; }), own: quiet((A, B) => { R.off = false; R.alive = true; R.health = 100; R.pos.copy(B); R.pos.x += 2; R.vel.set(0, 0, 0); }) }; park(R); L.efcPinned = false; }
    // what it does to a man at the centre
    { put(L, 30); const p = L.lastKnown.clone(); me.pos.copy(p); me.vel.set(0, 0, 0); me.efcGrace = { on: false }; me.protT = 0; me.health = 100; const d0 = applyDamage; let hit = 0; applyDamage = function (v, d, ...a) { if (v === me) hit = Math.max(hit, d); return d0(v, d, ...a); }; efcAbBurst(L, up(p, 0.3), 'gpw', null, new V3(0, -1, 0)); applyDamage = d0; out.dmg = Math.round(hit); }
    // back again: an ordinary rifleman
    for (const b of [G, L]) { b.alive = false; b.off = false; spawnEntity(b); } out.back = [G, L].map((b) => [!!b.efcGunner, !!b.efcLauncher, b.skin, b.name.split(' ')[0], b.weapon.key]);
    return out;
  });
  console.log(JSON.stringify(r));
  ok(r.tiers.join(' ') === '0,0 2,0 1,1 1,1', 'the campaign response', r.tiers); ok(r.quick.join(' ') === '0,0 1,1', 'a Quick raid', r.quick);
  ok(r.one.every((w) => w === '1,0' || w === '0,1') && new Set(r.one).size === 2, 'a small garrison has one of the two', r.one); ok(r.not.every((w) => w === '0,0'), 'a defence or a prepared ambush has them', r.not);
  ok(r.who.g[0].startsWith('Gunner ') && /ak_rpk/.test(r.who.g[1]) && r.who.g[2] === 'gunner' && r.who.g[3] === 'gunner' && r.who.guns === 1, 'the machine gunner', r.who);
  ok(r.who.l[0].startsWith('Grenadier ') && r.who.l[1] === 'ar' && r.who.l[2] === 'launcher' && r.who.l[3] === 'launcher' && r.who.l[4] === 4 && !r.who.both, 'the grenadier', r.who);
  for (const h of r.hose) ok(h.starts >= 2 && h.shots > 15 && h.moved < 0.8 && h.off < 2, 'he does not keep firing at the place', h);
  ok(r.hose[0].gap > r.hose[2].gap + 2, 'the presets do not change his pause', r.hose.map((h) => h.gap));
  ok(Object.values(r.hoseNot).every((n) => n <= 1), 'he fires when he should not', r.hoseNot); ok(r.shake[1] > r.shake[0] * 1.4 && r.shake[0] > 0, 'his near misses shake no harder', r.shake);
  for (const l of [...r.lob, r.far]) ok(l.left <= 1 && l.off.length >= 3 && l.off.every((d) => d < 6), 'the grenades', l);
  const gap = (l) => l.at[1] - l.at[0]; ok(gap(r.lob[0]) >= 13.5 && gap(r.lob[2]) >= 6 && gap(r.lob[2]) < gap(r.lob[1]) && gap(r.lob[1]) < gap(r.lob[0]), 'the time between two rounds', r.lob.map(gap));
  ok(Object.values(r.lobNot).every((n) => !n), 'he fires when he should not', r.lobNot); ok(r.dmg >= 65 && r.dmg <= 95, 'the damage at the centre', r.dmg);
  ok(r.back.every((b) => !b[0] && !b[1] && !['gunner', 'launcher'].includes(b[2]) && b[3] === 'Warden' && !/ak_rpk/.test(b[4])), 'who comes back is not an ordinary rifleman', r.back);
  ok(!errors.length, 'page errors', errors.slice(0, 3));
} finally { await browser.close(); }
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('PASS the grenadier and the machine gunner');
