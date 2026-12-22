// The Occupier's minefields (GREATEST.md W95, 97n-efc-loya-minefields.js): how many by the response, where they never are, the same place every
// time; nobody but you walks in or sets one off; the warnings come before the mine; standing, crouched, lifting, a grenade, a sapper.
// Headless, muted: node tools/dev/efc/test-loya-minefields.mjs [map ...] (default roadblock; other maps: placement and walking only)
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';

const browser = await launchEfcBrowser(['--mute-audio']), maps = process.argv.slice(2); if (!maps.length) maps.push('roadblock');
try {
  for (const map of maps) {
    const { page, errors } = await openGame({ browser, w: 320, h: 180, settings: { map } }), ev = (f, a) => page.evaluate(f, a);
    const r = await ev(async (map) => {
      window.requestAnimationFrame = () => 0; EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; Settings.map = map; await mapEnsure(map);
      window.TM = { ghost: true, trod: 0 }; efcOn('mine:blown', (m, on) => { if (on || !m.lit) TM.trod++; }); // (a grenade or a mortar round in the fight may set one off) efcOn('damage', (d, v) => (TM.ghost && v === PL.ent ? 0 : undefined));
      TM.start = (o) => {
        efcSumHide(); EFC_LOYA_RAID.result = null; const op = { id: 'w', region: 'x', op: 'checkpoint', map, night: false, seed: 42, rebel: { id: 'player', name: 'L', perks: {} }, allies: [], ...o };
        efcCall('loya:start', { op, rebel: op.rebel }); startMatch({}); TM.run(0.2); return efcCall('mines:fields');
      };
      TM.run = (s, f) => { for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) { if (f && f(i / 30)) return i / 30; matchTick(1 / 30, false); } return s; };
      TM.quiet = () => { for (const e of entities) if (!e.isPlayer && !e.efcAlly) { e.efcOff = e.off = true; e.alive = false; e.respawnT = Infinity; } };
      const out = {}, at = (L) => L.map((F) => [F.x, F.z].join());
      const L = TM.start({ response: 3, allies: [0, 1].map((i) => ({ id: 'a' + i, name: 'N' + i, class: 'insurgent', level: 2 })) }); out.fields = L; out.ms = EFC_MF.ms;
      const md = efcCall('map:data'); out.start = Math.min(99, ...L.map((F) => hyp(F.x - PL.ent.pos.x, F.z - PL.ent.pos.z)), ...L.flatMap((F) => md.extracts.map((q) => hyp(F.x - q.x, F.z - q.z) - q.r)));
      // every start still reaches every way out and every post
      out.cut = 0; const V = (q) => new V3(q.x, q.y === undefined ? gy0(q.x, q.z) : q.y, q.z), Z = EFC_NAV_ZONES.slice();
      for (const i of md.inserts) for (const g of md.guards.concat(md.extracts)) if (!findPath(V(i), V(g))) { efcNavZonesSet([]); if (findPath(V(i), V(g))) out.cut++; efcNavZonesSet(Z); }
      // a fight round the field: soldiers and allies go round it
      out.inside = 0; const F0 = L[0]; if (F0) TM.run(45, (t) => {
        PL.ent.pos.set(F0.x + Math.sin(t / 4) * 9, 0, F0.z + Math.cos(t / 4) * 9); PL.ent.pos.y = gy0(PL.ent.pos.x, PL.ent.pos.z);
        if (Math.round(t * 30) % 5 === 0) for (const e of entities) if (!e.isPlayer && e.alive && !e.off && efcNavZoneAt(e.pos.x, e.pos.y, e.pos.z, -0.4)) out.inside++;
      });
      out.trod = TM.trod;
      if (map !== 'roadblock') return out;
      out.again = at(TM.start({ response: 3 })).join() === at(L).join(); out.by = [0, 1, 2, 3].map((t) => TM.start({ response: t }).length);
      out.none = [{}, { response: 3, quick: true }, { response: 3, prepared: true }].map((o) => TM.start(o).length);
      return out;
    }, map);
    console.log(map, JSON.stringify(r));
    assert.ok(r.fields.every((F) => F.n >= 2 && F.n <= 5)); assert.ok(r.start > 5, 'away from the start and the ways out'); assert.equal(r.cut, 0, 'no way is closed');
    assert.equal(r.inside, 0, 'nobody walks in'); assert.equal(r.trod, 0, 'nobody set one off');
    if (map === 'roadblock') {
      assert.ok(r.again, 'the same places every time'); assert.deepEqual(r.by, [0, 1, 2, 3]); assert.deepEqual(r.none, [0, 0, 0]);
      const s = await ev(() => {
        const out = {}, me = PL.ent, msgs = [], m0 = hudMsg; hudMsg = (t, ...a) => { msgs.push(t); m0(t, ...a); };
        const key = (d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: 'KeyX', bubbles: true })), blown = []; efcOn('mine:blown', (m, on) => blown.push(on));
        const put = (m, d) => { const F = m.field, x = m.p.x + F.s * d, z = m.p.z + F.c * d; me.pos.set(x, groundHeight(x, z, m.p.y + 0.8, 0.1), z); me.vel.set(0, 0, 0); PL.yaw = me.yaw = Math.atan2(-(m.p.x - x), -(m.p.z - z)); };
        const fresh = (o = {}) => { TM.start({ response: 1, ...o }); TM.quiet(); me.health = 100; me.armor = 0; TM.ghost = false; msgs.length = blown.length = 0; const F = EFC_MF.fields[0]; return F.mines[F.mines.length - 1]; };
        // walking up: the line on the screen, the tick, the last warning, and only then the mine
        let m = fresh(); EFC_MF.ticks = 0; const seen = {}; for (let d = 16; d > 0.6 && !blown.length; d -= 0.1) { TM.run(0.07, () => { put(m, d); }); const n = (k, c) => { if (c && !(k in seen)) seen[k] = +d.toFixed(1); }; n('line', msgs.some((t) => /^Minefield/.test(t))); n('tick', EFC_MF.ticks > 0); n('warn', msgs.some((t) => /at your feet/.test(t))); n('blown', blown.length); }
        out.seen = seen; out.hp = me.health; out.alive = me.alive && !me.efcDowned;
        // crouched: up to it, lift it, and it is yours; let go early and nothing happens
        m = fresh(); const F = m.field, n0 = F.mines.length, bag = efcMineCount(); PL.crouchToggle = true; put(m, 5); TM.run(0.7); put(m, 1); TM.run(1); out.crouch = blown.length;
        key(true); TM.run(1); out.hold = efcCall('mines:state'); key(false); TM.run(0.1); out.early = [F.mines.length - n0, efcMineCount() - bag, m.mesh.visible];
        key(true); TM.run(3.2); key(false); out.lift = [F.mines.length - n0, efcMineCount() - bag, blown.length];
        TM.run(0.5); PL.crouchToggle = false; // a mine you lifted can be laid as yours
        // a grenade beside one clears that one; the posts hear it
        m = fresh(); me.pos.set(m.p.x + 25, gy0(m.p.x + 25, m.p.z), m.p.z); const k = m.field.mines.length; explode(m.p.clone(), me, 'Grenade', 6, 100, me.spawnAt); TM.run(0.5); out.grenade = [k - m.field.mines.length, blown.length];
        // an ally sent into the field: no sapper, he stops at the tape; a sapper lifts them all from there
        for (const [c, turn] of [['insurgent', 0], ['sapper', 0], ['sapper1', 1], ['sapper2', 2], ['sapper3', 3], ['sapper4', 4], ['sapper5', 5]]) { // (a sapper from every side)
          m = fresh({ allies: [{ id: 'a', name: 'Petros', class: c.replace(/\d/, ''), level: 3 }] }); TM.ghost = true; const b = EFC_ALLY.on[0], G = m.field, n = G.mines.length; put(m, 9); me.pos.x = G.x + Math.sin(turn) * 9; me.pos.z = G.z + Math.cos(turn) * 9; me.pos.y = groundHeight(me.pos.x, me.pos.z, G.y + 1.5, 0.1); b.pos.copy(me.pos); b.pos.x += 1; EFC_ALLY.hotUntil = -99; let in_ = 0;
          efcAllyOrder({ type: 'move', at: new V3(G.x, G.y, G.z) }, [b]); const t = TM.run(40, () => { if (G.mines.length && efcNavZoneAt(b.pos.x, b.pos.y, b.pos.z, -0.3)) in_++; return !G.mines.length; });
          out[c] = { st: MATCH.state, raid: EFC_RAID.state, task: b.efcAlly.ac && b.efcAlly.ac.task && b.efcAlly.ac.task.name, o: b.efcAlly.order.type, alive: b.alive, off: !!b.off, inS: EFC_ALLY.on.includes(b), n: EFC_ALLY.on.length, tm: +MATCH.time.toFixed(1), t: +t.toFixed(0), left: G.mines.length, of: n, in_, d: +hyp(b.pos.x - G.x, b.pos.z - G.z).toFixed(1), zones: EFC_NAV_ZONES.length, bag: efcMineCount(), msg: msgs.find((q) => /lifted/.test(q)) };
        }
        efcEmit('match:left'); let left = 0; scene.traverse((o) => { if (o.name === 'minefield' || (o.name === 'mine' && o.visible)) left++; }); out.after = [EFC_NAV_ZONES.length, left];
        return out;
      });
      console.log(JSON.stringify(s));
      assert.ok(s.seen.line >= 9 && s.seen.tick > 5 && s.seen.warn > 1.6 && s.seen.blown <= 1.3 && s.seen.blown > 0.9, 'warnings in order ' + JSON.stringify(s.seen));
      assert.ok(s.alive && s.hp < 50, 'badly wounded, not dead: ' + s.hp); assert.equal(s.crouch, 0); assert.ok(s.hold && s.hold.lift);
      assert.deepEqual(s.early, [0, 0, true]); assert.deepEqual(s.lift, [-1, 1, 0]); assert.deepEqual(s.grenade, [1, 1]);
      assert.equal(s.insurgent.left, s.insurgent.of); assert.equal(s.insurgent.in_, 0); assert.ok(s.insurgent.d < 9);
      for (const k in s) if (/^sapper/.test(k)) assert.equal(s[k].left, 0, k + ' ' + JSON.stringify(s[k]));
      assert.equal(s.sapper.left, 0); assert.equal(s.sapper.zones, 0); assert.ok(s.sapper.bag > 0 && s.sapper.msg); assert.deepEqual(s.after, [0, 0]);
    }
    assert.deepEqual(errors, []); await page.close();
  }
  console.log('test-loya-minefields ok');
} finally { await browser.close(); }
