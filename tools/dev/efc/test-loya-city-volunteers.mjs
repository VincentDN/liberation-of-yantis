// LoYa W23: the fighters of the freed places in a raid on Yantov (98-efc-loya-allies.js): they come on top of the band's own, start beside
// you with room for all, say where they are from, bring no extra enemies, keep up on a walk, obey orders, and are no part of the result.
// Headless and muted: node tools/dev/efc/test-loya-city-volunteers.mjs ; SHOT=file.png takes a picture of them.
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const shot = process.env.SHOT || '', browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, ...(shot ? { w: 1600, h: 900 } : {}), settings: { map: 'meltem', ...(shot ? { quality: 'medium' } : {}) } });
await page.evaluate(() => {
  EFC.loya.test = true; EFC_LOYA_RAID.test = true; window.TV = {};
  const NAMES = [['mila', 'Mila', 'marksman'], ['dragan', 'Dragan', 'machinegunner'], ['ivana', 'Ivana', 'insurgent'], ['petar', 'Petar', 'insurgent']];
  const FROM = [['korfos', 'Ana', 'Khorava'], ['pelekas', 'Marko', 'Velekha'], ['agia-marina', 'Vesna', 'Marezha'], ['myrtia', 'Luka', 'Myrtia'], ['fort-orion', 'Tamar', 'Ghoravi']];
  TV.start = (n, v, more) => {
    efcSumHide(); EFC_LOYA_RAID.result = null; EFC_ALLY.log = []; EFC_BANTER.log = [];
    const op = { id: 'v' + n + v, region: 'kastro', op: 'depot', map: 'meltem', night: false, seed: 42, force: 2.4, men: 260, intent: 'capture', target: 'Yantov', rebel: { id: 'player', name: 'Lead rebel', perks: {} },
      allies: NAMES.slice(0, n).map(([id, name, c]) => ({ id, name, class: c, level: 2 })), volunteers: FROM.slice(0, v).map(([id, name, from]) => ({ id: 'from-' + id, name, from, class: 'volunteer', level: 1 })), ...more };
    efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({});
  };
  TV.foes = () => entities.filter((e) => !e.off && e.alive && !allied(e, PL.ent));
  TV.clear = () => { for (const e of TV.foes()) { e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; } };
  TV.run = (s, f) => { for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) { TV.clear(); const q = f && f(1 / 30); matchTick(1 / 30, false); if (q) PL.ent.pos.copy(q); } };
});
const ev = (f, a) => page.evaluate(f, a);
try {
  const S = [];
  for (const [n, v] of [[4, 0], [4, 5], [1, 2]]) S.push(await ev(([n, v]) => {
    TV.start(n, v); matchTick(1 / 30, false); const me = PL.ent, A = EFC_ALLY.on; let gap = 99;
    for (const a of [me, ...A]) for (const b of A) if (a !== b) gap = Math.min(gap, a.pos.distanceTo(b.pos));
    return { names: A.map(efcAllyFull), up: A.every((b) => b.alive && allied(b, me)), far: Math.max(...A.map((b) => b.pos.distanceTo(me.pos))), gap, guns: A.map((b) => b.weapon.key), looks: new Set(A.map((b) => b.skin)).size,
      foes: TV.foes().length, bots: efcWardenBots().length, squad: efcEscD().squad };
  }, [n, v]));
  console.log('start', JSON.stringify(S));
  assert.deepEqual(S.map((s) => s.names.length), [4, 9, 3]);
  assert.deepEqual(S[1].names, ['Mila', 'Dragan', 'Ivana', 'Petar', 'Ana from Khorava', 'Marko from Velekha', 'Vesna from Marezha', 'Luka from Myrtia', 'Tamar from Ghoravi']);
  for (const s of S) assert.ok(s.up && s.far < 12 && s.gap > 0.8, 'beside you, nobody inside anybody: ' + JSON.stringify(s));
  assert.ok(S[1].bots <= 24, 'never more than 24 enemies made'); assert.deepEqual([S[1].foes, S[1].bots, S[1].squad], [S[0].foes, S[0].bots, S[0].squad], 'they bring no extra enemies');
  assert.ok(S[1].guns.slice(4).every((g) => g === 'mosin'), 'the hunting rifle of their class (W76)'); assert.equal(S[1].looks, 9, 'nine different looks');

  // the walk: nine people keep up with you through the lanes; you are told where they are from once the brief is over
  const walk = await ev(() => {
    TV.start(4, 5); const msgs = [], h0 = hudMsg; hudMsg = (t, ...a) => { msgs.push(t); h0(t, ...a); };
    TV.run(1); const md = efcCall('map:data'), road = md.guards.concat(md.extracts).map((g) => findPath(PL.ent.pos, new V3(g.x, g.y || 0, g.z))).filter(Boolean).sort((a, b) => b.length - a.length)[0];
    let i = 0, worst = 0, T = 0;
    TV.run(40, (dt) => {
      T += dt; if (T > 3) worst = Math.max(worst, ...EFC_ALLY.on.map((b) => b.pos.distanceTo(PL.ent.pos)));
      if (i >= road.length) return null;
      const q = road[i], p = PL.ent.pos, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), s = 4.75 * dt; if (d < s + 0.1) { i++; return null; }
      PL.ent.vel.x = dx / d * 4.75; PL.ent.vel.z = dz / d * 4.75; PL.yaw = PL.ent.yaw = Math.atan2(-dx, -dz);
      p.x += dx / d * s; p.z += dz / d * s; p.y = groundHeight(p.x, p.z, p.y + 0.6); return p.clone();
    });
    hudMsg = h0; return { arrived: i >= road.length, worst: +worst.toFixed(1), end: EFC_ALLY.on.map((b) => +b.pos.distanceTo(PL.ent.pos).toFixed(1)), off: Math.max(...EFC_ALLY.on.map((b) => +efcAllyGap(b).toFixed(1))), told: msgs.filter((t) => /fighters from/.test(t)) };
  });
  const seen = await ev(() => { const b = EFC_ALLY.on[5], me = PL.ent; PL.yaw = me.yaw = Math.atan2(-(b.pos.x - me.pos.x), -(b.pos.z - me.pos.z)); efcAllyNameTick(); return EFC_ALLY.on.filter((e) => / from /.test(e.name)).length + ' ' + EFC_ALLY.on.slice(4).map((e) => e.name.split(' ')[0]).join(); });
  assert.equal(seen, '1 Ana,Marko,Vesna,Luka,Tamar', 'over the head, the place shows for the one you look at');
  console.log('walk', JSON.stringify(walk));
  assert.ok(walk.arrived && walk.worst < 34 && walk.off < 2 && walk.end.every((d) => d < 18), 'they keep up, each in his place: in a lane nine people in file, 1.4 m and more apart, reach back some 15 m');
  assert.deepEqual(walk.told, ['With you: fighters from Khorava, Velekha, Marezha, Myrtia and Ghoravi']);

  // orders reach all of them; a volunteer who goes down is called by his first name and is no part of the band's result
  const end = await ev(() => {
    const out = { ordered: efcAllyOrder({ type: 'hold' }) }; EFC_BANTER.said.clear();
    const b = EFC_ALLY.on[4]; killEnt(b, PL.ent, WEAPONS.ak47, false, new V3(0, 0, 1)); out.called = EFC_BANTER.log.filter((l) => l.key === 'bark-mateDown').map((l) => l.text);
    out.result = Object.keys(efcLoyaResultOf({ result: 'extracted', kills: 0, items: [] }).allies);
    TV.start(2, 5, { defend: 'Yantov', volunteers: undefined }); matchTick(1 / 30, false); out.without = EFC_ALLY.on.map((b) => b.name); return out;
  });
  console.log('end', JSON.stringify(end));
  assert.equal(end.ordered, 9); assert.equal(end.called.length, 1); assert.doesNotMatch(end.called[0], /Khorava/);
  assert.deepEqual(end.result, ['mila', 'dragan', 'ivana', 'petar']); assert.deepEqual(end.without, ['Mila', 'Dragan']);

  if (shot) {
    await ev(() => {
      TV.start(4, 5); TV.run(13); const me = PL.ent; let best = null;
      for (let k = 0; k < 32; k++) { const a = k / 32 * TAU, w = rayWorld(me.pos.x, me.pos.y + 1.5, me.pos.z, -Math.sin(a), 0, -Math.cos(a), 25, 1), d = w ? w.t : 25; if (!best || d > best.d) best = { a, d }; }
      PL.yaw = me.yaw = best.a; PL.pitch = -0.04; const f = [-Math.sin(best.a), -Math.cos(best.a)], r = [Math.cos(best.a), -Math.sin(best.a)];
      const at = [[9, -3.2], [10.5, 3.6], [12, -1.4], [12.5, 1.6], [6.6, -1.9], [7, -0.6], [6.4, 0.8], [7.2, 2.1], [8.4, 0.2]];
      EFC_ALLY.on.forEach((b, i) => { const [d, s] = at[i]; b.pos.set(me.pos.x + f[0] * d + r[0] * s, me.pos.y, me.pos.z + f[1] * d + r[1] * s); b.pos.y = groundHeight(b.pos.x, b.pos.z, me.pos.y + 0.8); b.yaw = b.lookYaw = best.a + [0.4, -0.5, 0.2, -0.2, 2.6, 3.5, 2.9, 3.6, 0.3][i]; b.efcAlly.order = { type: 'hold', at: b.pos.clone() }; b.efcAlly.slot = b.pos.clone(); });
      for (let i = 0; i < 4; i++) { TV.clear(); matchTick(1 / 30, true); }
      for (let i = 0; i < 2; i++) { updateShadows(); for (const l of csm.lights) l.shadow.needsUpdate = true; updatePostFx(); renderer.info.reset(); efcAllyNameTick(); allyMarksUpdate(); renderFrame(0); }
    });
    await page.screenshot({ path: shot, timeout: 300000 });
  }
  assert.deepEqual(errors, []);
  console.log('test-loya-city-volunteers ok');
} finally { await browser.close(); }
