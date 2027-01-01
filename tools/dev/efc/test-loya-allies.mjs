// LoYa allied militia (98-efc-loya-allies.js, 98b orders, 98c banter): how many come and who, they spawn beside you on your side and with
// their own guns, more enemies to match, they follow, hold their fire while you sneak and fight once it starts, obey each order, open and
// steer the order menu with F and the mouse, talk as in Partisan, pick you up when you go down, and the result names who went down.
// Headless and muted: node tools/dev/efc/test-loya-allies.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';

const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, settings: { map: 'claudov' } });
await page.evaluate(() => {
  const NAMES = [['mila', 'Mila', 'marksman'], ['dragan', 'Dragan', 'machinegunner'], ['ivana', 'Ivana', 'insurgent'], ['petar', 'Petar', 'insurgent']];
  EFC.loya.test = true; EFC_LOYA_RAID.test = true; window.TA = { quiet: true };
  efcOn('damage', (d, v) => (TA.safe && (v === PL.ent || v.efcAlly) ? 0 : undefined));
  TA.run = (s, f) => { for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) { if (TA.empty) TA.clear(); const q = f && f(1 / 30); matchTick(1 / 30, false); if (q) PL.ent.pos.copy(q); } };
  TA.start = (n) => { TA.empty = false; efcSumHide(); // (the last raid's summary)
   
    EFC_LOYA_RAID.result = null; EFC_ALLY.log = []; EFC_BANTER.log = [];
    const op = { id: 't' + n, region: 'oros', op: 'checkpoint', map: 'claudov', night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} },
      allies: NAMES.slice(0, n).map(([id, name, c]) => ({ id, name, class: c, level: 2 })) };
    efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({});
  };
  TA.foes = () => entities.filter((e) => !e.off && e.alive && !allied(e, PL.ent));
  // Wardens out of the way: the follow and order checks are not about the fight
  TA.clear = () => { for (const e of TA.foes()) { e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; } };
  TA.key = (type, code) => document.body.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
});
const ev = (f, a) => page.evaluate(f, a);
try {
  // how many enemies, and the allies' places, sides and guns, for 0, 1 and 4 allies
  const S = [];
  for (const n of [0, 1, 4]) S.push(await ev((n) => { TA.start(n); TA.run(0.2); const foes = TA.foes(); return { foes: foes.length, wardens: efcWardenBots().filter((e) => !e.off).length,
    allies: EFC_ALLY.on.map((b) => ({ id: b.efcAlly.id, name: b.name, d: b.pos.distanceTo(PL.ent.pos), up: b.alive, mine: allied(b, PL.ent), gun: b.weapon.key, skin: b.skin, floor: Math.abs(b.pos.y - PL.ent.pos.y) })) }; }, n));
  console.log('spawn', JSON.stringify(S));
  assert.deepEqual(S.map((s) => s.allies.length), [0, 1, 4]);
  assert.equal(S[1].foes - S[0].foes, 2, 'one ally: two more Wardens'); assert.equal(S[2].foes - S[0].foes, 6, 'four allies: six more');
  for (const a of S[2].allies) assert.ok(a.up && a.mine && a.d < 7.5 && a.floor < 1.2, 'beside you and on your side: ' + JSON.stringify(a));
  assert.deepEqual(S[2].allies.map((a) => a.name), ['Mila', 'Dragan', 'Ivana', 'Petar']);
  assert.deepEqual(S[2].allies.slice(0, 2).map((a) => a.gun), ['mosin', 'ak47~rpk_waffle.ak_rpk']);
  assert.equal(new Set(S[2].allies.map((a) => a.skin)).size, 4, 'four different looks');

  // banter: two of them talk within the first ten seconds and a half, one line after the other
  const talk = await ev(() => { TA.empty = true; TA.run(24); return EFC_BANTER.log.filter((l) => l.key === 'chat'); });
  console.log('talk', JSON.stringify(talk));
  assert.ok(talk.length >= 2 && talk[0].t >= 4 && talk[0].t < 10.6, 'the conversation starts 4 to 10 s in');
  assert.notEqual(talk[0].who, talk[1].who); assert.ok(talk[1].t - talk[0].t >= 3, 'time to read');

  // following: the leader walks a long way at his pace, they are with him on the way and at the end
  const walk = await ev(() => {
    const md = efcCall('map:data'), road = md.guards.concat(md.extracts).map((g) => findPath(PL.ent.pos, new V3(g.x, g.y || 0, g.z))).filter(Boolean).sort((a, b) => b.length - a.length)[0];
    let i = 0, worst = 0, T = 0;
    TA.run(35, (dt) => {
      T += dt; if (T > 3) worst = Math.max(worst, ...EFC_ALLY.on.map((b) => b.pos.distanceTo(PL.ent.pos)));
      if (i >= road.length) return null;
      const q = road[i], p = PL.ent.pos, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), s = 4.75 * dt; if (d < s + 0.1) { i++; return null; }
      PL.ent.vel.x = dx / d * 4.75; PL.ent.vel.z = dz / d * 4.75; PL.yaw = PL.ent.yaw = Math.atan2(-dx, -dz);
      p.x += dx / d * s; p.z += dz / d * s; p.y = groundHeight(p.x, p.z, p.y + 0.6); return p.clone();
    });
    return { arrived: i >= road.length, worst: +worst.toFixed(1), end: EFC_ALLY.on.map((b) => +b.pos.distanceTo(PL.ent.pos).toFixed(1)) };
  });
  console.log('walk', JSON.stringify(walk));
  assert.ok(walk.arrived && walk.worst < 26 && walk.end.every((d) => d < 10), 'they keep up');

  // orders: hold stays, move goes there, cover watches a side, follow comes back; attack is over when its ground is reached
  const ord = await ev(() => {
    const A = EFC_ALLY.on, out = {}, me = PL.ent, far = (p) => A.map((b) => +hyp(b.pos.x - p.x, b.pos.z - p.z).toFixed(1));
    const road = findPath(me.pos, new V3(...(() => { const g = efcCall('map:data').guards[0]; return [g.x, g.y || 0, g.z]; })())), pt = road.find((q) => hyp(q.x - me.pos.x, q.z - me.pos.z) > 9) || road[road.length - 1];
    const to = new V3(pt.x, pt.y, pt.z);
    efcAllyOrder({ type: 'move', at: to }); TA.run(14); out.move = far(to);
    efcAllyOrder({ type: 'cover', yaw: 1 }); const was = A.map((b) => b.pos.clone()); TA.run(5);
    out.cover = A.map((b) => +Math.abs(angDiff(b.yaw, 1)).toFixed(2)); out.stay = A.map((b, i) => +b.pos.distanceTo(was[i]).toFixed(1));
    efcAllyOrder({ type: 'follow' }); TA.run(12); out.follow = far(me.pos);
    efcAllyOrder({ type: 'attack', at: to }, [A[0]]); out.others = A.slice(1).map((b) => b.efcAlly.order.type); TA.run(12); out.attackOver = A[0].efcAlly.order.type;
    out.acks = EFC_BANTER.log.filter((l) => l.key === 'ack').map((l) => l.text);
    return out;
  });
  console.log('orders', JSON.stringify(ord));
  assert.ok(ord.move.every((d) => d < 7), 'move'); assert.ok(ord.stay.every((d) => d < 2), 'cover stays'); assert.ok(ord.cover.every((a) => a < 0.6), 'cover looks');
  assert.ok(ord.follow.every((d) => d < 9), 'follow'); assert.deepEqual(ord.others, ['follow', 'follow', 'follow']); assert.equal(ord.attackOver, 'follow');
  for (const t of ['Moving.', 'Watching that sector.', 'On you.', 'Engaging.']) assert.ok(ord.acks.includes(t), t);

  // the menu: hold F opens it, the mouse picks and does not turn the head, letting go orders; a tap is still the knife
  const menu = await ev(() => {
    TA.start(4); TA.empty = true; TA.run(1);
    const out = {}, mouse = (x, y) => document.body.dispatchEvent(new MouseEvent('mousemove', { movementX: x, movementY: y, bubbles: true }));
    let knife = 0; const k0 = knifeButton; knifeButton = (d) => { if (d) knife++; };
    TA.key('keydown', 'KeyF'); TA.run(0.1); TA.key('keyup', 'KeyF'); out.tap = [knife, EFC_ORD.open];
    PL.pitch = -1.2; TA.key('keydown', 'KeyF'); TA.run(0.4); out.open = EFC_ORD.open; out.shown = getComputedStyle($('efcOrders')).display + getComputedStyle($('efcOrders')).visibility;
    out.labels = [...document.querySelectorAll('#efcOrders [data-order] span')].map((e) => e.textContent);
    const yaw = PL.yaw; mouse(0, -60); out.top = EFC_ORD.pick; mouse(-60, 0); mouse(-60, 10); out.left = EFC_ORD.items[EFC_ORD.pick].dataset.order; out.turned = PL.yaw !== yaw;
    TA.key('keyup', 'KeyF'); out.after = [EFC_ORD.open, EFC_ALLY.on.map((b) => b.efcAlly.order.type)]; out.knife = knife;
    TA.key('keydown', 'KeyF'); TA.run(0.4); mouse(0, -60); document.body.dispatchEvent(new MouseEvent('mousedown', { button: 2, bubbles: true, cancelable: true })); out.cancel = [EFC_ORD.open, EFC_ALLY.on[0].efcAlly.order.type]; TA.key('keyup', 'KeyF');
    TA.key('keydown', 'KeyF'); TA.run(0.4); TA.key('keydown', 'Digit1'); TA.key('keyup', 'KeyF'); out.digit = [...new Set(EFC_ALLY.on.map((b) => b.efcAlly.order.type))];
    knifeButton = k0; PL.pitch = 0; return out;
  });
  console.log('menu', JSON.stringify(menu));
  assert.deepEqual(menu.tap, [1, false]); assert.equal(menu.open, true); assert.equal(menu.shown, 'blockvisible');
  assert.deepEqual(menu.labels, ['Follow me', 'Move there', 'Attack', 'Cover that way', 'Hold here']);
  assert.equal(menu.top, 0); assert.equal(menu.left, 'hold'); assert.equal(menu.turned, false); assert.equal(menu.knife, 1);
  assert.equal(menu.after[0], false); assert.ok(menu.after[1].every((t) => t === 'hold')); assert.deepEqual(menu.cancel, [false, 'hold']); assert.deepEqual(menu.digit, ['follow']);

  // sneaking: a Warden who has not noticed them, in plain sight, is not shot at; an attack order or a loud shot frees their fire
  const quiet = await ev(() => {
    TA.start(4); TA.safe = true; TA.run(0.5); const me = PL.ent, F = TA.foes(), foe = F[0]; for (const e of F.slice(1)) { e.off = true; e.alive = false; e.respawnT = Infinity; }
    const sees = (q) => EFC_ALLY.on.filter((b) => lineClear(entEye(b, new V3()), new V3(q.x, q.y + 1.2, q.z))).length;
    const spots = []; for (let r = 6; r < 16; r += 2) for (let k = 0; k < 24; k++) { const x = me.pos.x + Math.sin(k / 24 * TAU) * r, z = me.pos.z + Math.cos(k / 24 * TAU) * r, id = navNode(x, me.pos.y, z); if (id >= 0) spots.push({ x: NAV.nx[id], y: NAV.ny[id], z: NAV.nz[id] }); }
    const spot = spots.sort((a, b) => sees(b) - sees(a))[0], hold = () => { foe.pos.set(spot.x, spot.y, spot.z); foe.vel.set(0, 0, 0); foe.visible = false; foe.target = null; foe.aw.clear(); foe.input.fire = false; foe.health = 100; };
    const shots = () => EFC_ALLY.on.reduce((n, b) => n + b.arms.shots, 0), out = {}; let vis = 0;
    TA.run(10, () => { hold(); vis = Math.max(vis, ...EFC_ALLY.on.map((b) => +b.visible)); }); out.seen = vis; out.sneak = shots();
    me.lastShotT = MATCH.time; TA.run(5, hold); out.after = shots(); TA.safe = false; return out;
  });
  console.log('quiet', JSON.stringify(quiet));
  assert.equal(quiet.seen, 1, 'they see him'); assert.equal(quiet.sneak, 0, 'and hold their fire'); assert.ok(quiet.after > 0, 'they fire once you do');

  // downed: the nearest one picks you up; the result says who went down
  const down = await ev(() => {
    TA.start(2); TA.run(0.5); TA.empty = true; // (their reinforcements too)
    const me = PL.ent;
    applyDamage(me, 500, TA.f = EFC_ALLY.on[0], me.weapon || WEAPONS.ak47, false, new V3(0, 0, 1)); const was = !!me.efcDowned; let t = 0;
    TA.run(16, (dt) => { if (me.efcDowned) t += dt; });
    const out = { was, up: me.alive && !me.efcDowned, t: +t.toFixed(1), log: EFC_ALLY.log.filter((l) => /resc|reviv/.test(l.k)).map((l) => l.k), said: EFC_BANTER.log.some((l) => l.key === 'bark-mateDown') };
    const b = EFC_ALLY.on[1]; killEnt(b, me, WEAPONS.ak47, false, new V3(0, 0, 1)); TA.run(12); out.dead = !b.alive;
    out.result = efcLoyaResultOf({ result: 'extracted', kills: 0, items: [] }).allies; return out;
  });
  console.log('down', JSON.stringify(down));
  assert.ok(down.was && down.up, 'picked up'); assert.deepEqual(down.log, ['rescue', 'revived']); assert.ok(down.said); assert.ok(down.dead, 'an ally does not respawn');
  assert.deepEqual(down.result, { mila: { down: false, kills: 0 }, dragan: { down: true, kills: 0 } });

  // a Quick raid: as many as the campaign save says, the fit ones after the lead; no save: one founder; the slot of a raid without an operation stays empty
  const quick = await ev(() => {
    const put = (c) => (c ? localStorage.setItem(EFC_LOYA_KEYS.campaign, JSON.stringify(c)) : localStorage.removeItem(EFC_LOYA_KEYS.campaign)), out = {};
    put(null); out.none = efcAllyRoster('quick').map((a) => a.name);
    const F = { player: { class: 'insurgent' }, mila: { class: 'marksman', wounded: true }, dragan: { class: 'machinegunner' }, ivana: { class: 'insurgent' }, petar: { class: 'insurgent' } };
    put({ version: 1, id: 'c', band: { fighters: F }, allies: 2 }); out.two = efcAllyRoster('player').map((a) => a.id);
    put({ version: 1, id: 'c', band: { fighters: { player: {}, mila: { wounded: true } } }, allies: 3 }); out.hurt = efcAllyRoster('player').map((a) => a.name);
    put(null); EFC_LOYA_RAID.op = null; startMatch({}); out.plain = EFC_ALLY.on.length + entities.filter((e) => e.efcAlly && !e.off).length; return out;
  });
  console.log('quick', JSON.stringify(quick));
  assert.deepEqual(quick, { none: ['Mila'], two: ['dragan', 'ivana'], hurt: ['Volunteer'], plain: 0 });
  assert.deepEqual(errors, []);
  console.log('test-loya-allies ok');
} finally { await browser.close(); }
