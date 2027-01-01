// LoYa W92 (98s-efc-loya-ally-cache.js): an ally carries the supply cache. Told to move to it he takes it out of its crate and follows again; you go
// down with it and one takes it while another picks you up, or the only one does both; he falls and it lies there; out with him is a won raid,
// killed or without him it is not.
// Headless and muted: node tools/dev/efc/test-loya-ally-cache.mjs [order down alone result: only these]; SEED=n; MAP=<id>
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';

const browser = await launchEfcBrowser(['--mute-audio']), map = process.env.MAP || 'claudov';
const { page, errors } = await openGame({ browser, w: 320, h: 180, settings: { map } });
const ev = (f, a) => page.evaluate(f, a), only = process.argv.slice(2), want = (n) => !only.length || only.includes(n);
try {
  await ev(async ({ seed, map }) => {
    window.requestAnimationFrame = () => 0; EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; Settings.map = map; await mapEnsure(map);
    efcOn('damage', (d, v) => (v === PL.ent || v.efcAlly ? 0 : undefined));
    window.TCC = {
      n: 0, clear() { for (const e of entities) if (!e.off && e.alive && !allied(e, PL.ent)) { e.off = true; e.alive = false; e.respawnT = Infinity; if (e.model) e.model.root.visible = false; } },
      run(s, f) { let i = 0; for (; i < s * 30 && MATCH.state === 'playing'; i++) { TCC.clear(); if (f && f()) break; matchTick(1 / 30, false); } return +(i / 30).toFixed(1); },
      start(k) {
        if (MATCH.state !== 'menu') toMenu(); Math.random = efcRng(seed); efcSumHide(); EFC_LOYA_RAID.result = null; localStorage.removeItem('loya-result'); EFC_ALLY.log = [];
        const op = { id: 'w' + TCC.n++, region: 'marezha', op: 'depot', intent: 'raid', target: 'Marezha', men: 40, force: 1, map, night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies: ['fighter', 'insurgent', 'fighter'].slice(0, k).map((c, i) => ({ id: 'a' + i, name: 'N' + i, class: c, level: 2 })) };
        efcCall('loya:start', { op, rebel: op.rebel }); startMatch({}); TCC.run(1); EFC.inv.bag.length = 0;
        // everybody beside the cache, a few steps away
        const w = efcCacheWorld(), taken = []; for (const e of [PL.ent, ...EFC_ALLY.on]) { let p = null; for (const r of [5, 6, 7, 8]) { for (let a = 0; a < 12 && !p; a++) { const x = w.x + Math.sin(a / 12 * TAU) * r, z = w.z + Math.cos(a / 12 * TAU) * r, id = navNode(x, w.y, z); if (id < 0 || NAV.comp[id] !== NAV.mainComp || Math.abs(NAV.ny[id] - w.y) > 0.6) continue; const q = new V3(NAV.nx[id], NAV.ny[id], NAV.nz[id]); if (!taken.some((o) => o.distanceTo(q) < 1.5)) p = q; } if (p) break; } if (!p) throw new Error('no room'); taken.push(p); e.pos.copy(p); e.vel.set(0, 0, 0); e.path = e.goal = null; }
        EFC_ALLY.trail = [{ x: PL.ent.pos.x, y: PL.ent.pos.y, z: PL.ent.pos.z }]; EFC_ALLY.head = null; return EFC_ALLY.on;
      },
      mine() { const w = efcCacheWorld(), i = w.items.findIndex((x) => x.id === EFC_CACHE.item), it = w.items[i]; efcWorldSendGrid(w, efcCall('grid:take', w.grid, i).grid); if (!efcInvAdd(EFC.inv, it)) throw new Error('no room in the pack'); efcEmit('inv:changed'); },
      see() { const s = efcCall('cache:state'); return { by: s.by, had: s.had, at: s.at && s.at.kind, won: efcCall('loya:objective').done, hud: $('efcObj').textContent }; },
      out(how) { if (how === 'killed') { PL.ent.health = 0; efcEmit('died', PL.ent, null); TCC.run(4); return { outcome: 'killed', r: EFC_LOYA_RAID.result }; } efcRaidExtract(efcCall('map:data').extracts[0]); for (let i = 0; i < 180 && !EFC_LOYA_RAID.result; i++) matchTick(1 / 30, false); return { stats: $('efcSumStats').textContent, r: EFC_LOYA_RAID.result }; },
    };
  }, { seed: +(process.env.SEED || 7), map });

  if (want('order')) {
    const r = await ev(() => {
      const [a, b] = TCC.start(2), out = {}; out.before = TCC.see(); const w = efcCacheWorld();
      EFC_ORD.ctx || (efcOrdOpen(), 0); EFC_ORD.ctx.at = new V3(w.x + 0.5, w.y, w.z); EFC_ORD.ctx.one = null; efcOrdPick(1); out.menu = $('efcOrdersTo').textContent; efcOrdPick(4); out.other = $('efcOrdersTo').textContent; efcOrdClose();
      efcAllyOrder({ type: 'move', at: new V3(w.x + 0.5, w.y, w.z) }, [b]); out.t = TCC.run(30, () => TCC.see().by); out.after = TCC.see(); TCC.run(0.2); out.order = [a.efcAlly.order.type, b.efcAlly.order.type]; out.left = w.items.some((i) => i.id === EFC_CACHE.item);
      // he falls: it lies beside him; the other is told, then told something else half way
      killEnt(b, PL.ent, WEAPONS.ak47, false, new V3(0, 0, 1)); TCC.run(0.2); const d = efcCacheWorld(); out.fell = { ...TCC.see(), d: hyp(d.x - b.pos.x, d.z - b.pos.z) };
      efcAllyOrder({ type: 'move', at: new V3(d.x, d.y, d.z) }); TCC.run(0.2); const going = !!EFC_CC.job; efcAllyOrder({ type: 'hold' }); TCC.run(6); out.called = [going, !!EFC_CC.job, a.efcAlly.order.type, TCC.see().by]; return out;
    });
    console.log('order', JSON.stringify(r));
    assert.deepEqual([r.before.by, r.before.won, r.before.at], [null, false, 'crate']); assert.match(r.menu, /Takes the supply cache/); assert.doesNotMatch(r.other, /cache/);
    assert.ok(r.t >= 2 && r.t < 12); assert.equal(r.after.by, 'N1'); assert.ok(r.after.won && r.after.at === null && !r.left); assert.match(r.after.hud, /Get out with N1/); assert.deepEqual(r.order, ['follow', 'follow']);
    assert.ok(r.fell.by === null && r.fell.at === 'drop' && r.fell.d < 1.5 && !r.fell.won); assert.match(r.fell.hud, /^Take their supply cache(?!Get)/); assert.equal(r.after.hud.replace(/Get out with N1, who carries it/, ''), r.before.hud, 'the optional lines stay'); assert.deepEqual(r.called, [true, false, 'hold', null]);
  }

  if (want('down')) {
    const r = await ev(() => {
      const [a, b] = TCC.start(2), out = {}; TCC.mine(); out.had = TCC.see(); efcAllyOrder({ type: 'hold' }, [a, b]); efcDownedStart(PL.ent, null); TCC.run(0.1); out.fell = TCC.see();
      let who = null; out.t = TCC.run(30, () => { who = who || EFC_ALLY.rescuer; return TCC.see().by && !PL.ent.efcDowned; }); out.end = TCC.see(); out.two = who && who.name !== TCC.see().by; out.orders = [a, b].map((x) => x.efcAlly.order.type); return out;
    });
    console.log('down', JSON.stringify(r));
    assert.ok(r.had.had && r.had.won); assert.ok(r.fell.at === 'drop' && !r.fell.won); assert.ok(r.t < 20 && r.end.by && r.end.won && r.two); assert.deepEqual(r.orders, ['hold', 'hold']);
  }

  if (want('alone')) {
    const r = await ev(() => {
      TCC.start(1); const out = {}; TCC.mine(); efcDownedStart(PL.ent, null); out.up = TCC.run(30, () => !PL.ent.efcDowned); out.not = TCC.see().by; out.t = TCC.run(20, () => TCC.see().by); out.end = TCC.see().by;
      // back on your feet and quicker than he is: it is yours
      TCC.start(1); TCC.mine(); efcDownedStart(PL.ent, null); TCC.run(30, () => !PL.ent.efcDowned); TCC.mine(); TCC.run(5); out.yours = [TCC.see().had, TCC.see().by, !!EFC_CC.job];
      // put down on purpose, nobody takes it
      const i = EFC.inv.bag.findIndex((x) => x.id === EFC_CACHE.item); efcCall('world:put', null, efcCall('inv:remove', EFC.inv, i)); efcEmit('inv:changed'); TCC.run(8); out.put = [TCC.see().by, TCC.see().at]; return out;
    });
    console.log('alone', JSON.stringify(r));
    assert.ok(r.up < 20 && r.not === null && r.t < 12 && r.end === 'N0'); assert.deepEqual(r.yours, [true, null, false]); assert.deepEqual(r.put, [null, 'drop']);
  }

  if (want('result')) {
    const r = await ev(() => {
      const go = () => { TCC.start(1); const w = efcCacheWorld(); efcAllyOrder({ type: 'move', at: new V3(w.x, w.y, w.z) }); TCC.run(30, () => TCC.see().by); }, pick = (o) => ({ done: o.r.objective.done, spoils: o.r.spoils.map((s) => s.id), items: o.r.items, stats: o.stats });
      const out = {}; go(); out.won = pick(TCC.out()); go(); out.killed = pick(TCC.out('killed')); go(); killEnt(EFC_ALLY.on[0], PL.ent, WEAPONS.ak47, false, new V3(0, 0, 1)); TCC.run(0.2); out.fell = pick(TCC.out()); return out;
    });
    console.log('result', JSON.stringify(r));
    assert.ok(r.won.done && r.won.spoils.length === 4 && r.won.spoils.includes('cargo_helmet') && r.won.items.includes('cache_supplies')); assert.match(r.won.stats, /(Operation|Raid)Won/); assert.doesNotMatch(r.won.stats, /Left behind/);
    assert.ok(!r.killed.done && !r.killed.spoils.length); assert.ok(!r.fell.done && !r.fell.spoils.length); assert.match(r.fell.stats, /Left behind/);
  }
  assert.deepEqual(errors, []);
  console.log('test-loya-ally-cache ok');
} finally { await browser.close(); }
