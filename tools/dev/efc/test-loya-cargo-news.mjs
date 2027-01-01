// LoYa W11 and W12 in the raid: the weapons truck carries the operation's manifest, crates opened by the player are brought by the band
// when the convoy is beaten, a burnt truck loses half of what is closed; the island's messages go out on the enemy net, and one decoded
// and brought out is in the result. The island side: tools/dev/island/test-homecoming.mjs. Headless, muted.
// node tools/dev/efc/test-loya-cargo-news.mjs [convoy|forest]
import assert from 'node:assert/strict';
import '../island/pp.mjs';
import { openGame } from './harness.mjs';
const { MANIFESTS } = await import('pp/shared/campaign/cargo.js');
const SUPPLY = { ak74: 4, ak74m: 2, grenades: 3, medkit: 2, rig: 2, helmet: 2 }, ARMOUR = { pkm: 2, rpk: 2, rpg: 2, rockets: 4, plates: 2, nvg: 1 };
const MAP = process.argv[2] || 'convoy';
const { browser, page, errors } = await openGame({ settings: { map: MAP, mode: 'raid', difficulty: 2 } });
const news = [{ id: 'raiders', text: 'Actual: raiding party is searching near Vrisi.' }, { id: 'fuel-convoy', text: 'Actual: fuel convoy is on the road to Station Myrtia.' }];
await page.evaluate((news) => {
  EFC.loya.test = true; EFC_LOYA_RAID.test = true; EFC_ESC.off = true; let n = 0;
  window.T = {
    step(k, f) { for (let i = 0; i < k && MATCH.state === 'playing'; i++) { if (f) f(); PL.ent.health = 100; matchTick(1 / 30, false); } },
    begin(cargo, extra) {
      const op = { id: 'op-' + ++n, op: 'column', level: Settings.map === 'forest' ? 'forest-road' : 'convoy', map: Settings.map, seed: 7, cargo, news, rebel: { id: 'r1', name: 'Mira', perks: {} }, ...extra };
      efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({}); T.step(5); T.box = PL.ent.pos.clone();
      for (const e of entities) if (!e.isPlayer && !e.efcHeld) { e.off = true; e.alive = false; }
      return op;
    },
    // the column on its stops, crews out
    stop(burn) { const A = EFC_AMB; A.phase = 'drive'; A.driveT = MATCH.time; for (const V of Object.values(A.veh)) { V.root.visible = true; V.x = A.slots[V.role]; V.v = V.want = 0; efcVehPlace(V, true); }
      if (burn) efcVehHit(A.veh.guns, 9999, PL.ent, 'side'); efcAmbSpring(); T.step(70, () => PL.ent.pos.copy(T.box)); for (const e of entities) if (!e.isPlayer) { e.off = true; e.alive = false; } },
    win() { for (const k of ['apc', 'mrap']) if (EFC_AMB.veh[k].alive) efcVehHit(EFC_AMB.veh[k], 9999, PL.ent, 'side'); T.step(2); },
    open(i) { const c = EFC_CARGO.crates[i], w = efcCargoWorld(c); PL.ent.pos.set(w.x + 1, w.y, w.z); efcUirOpen('loot', c.id); T.step(1); efcUirClose(true); },
    world(i) { return efcCargoWorld(EFC_CARGO.crates[i]).items.map((x) => x.id); },
    end(result, items) { const r = efcLoyaResultOf({ result, kills: 0, items: items || [], value: 0 }); return r; },
    async leave() { efcRaidExtract(efcCall('map:data').extracts[0]); T.step(90); const s = $('efcSumStats').textContent; efcSumLeave('hideout'); await new Promise((q) => setTimeout(q, 50)); return s; },
  };
}, news);
const tally = (l) => l.reduce((o, i) => ((o[i] = (o[i] || 0) + 1), o), {});

const packs = await page.evaluate((Ms) => Ms.map((m) => ({ want: Object.values(m).reduce((a, b) => a + b, 0), crates: efcCargoPack(efcCargoList(m)).map((c) => c.items.map((i) => i.id)) })), Object.values(MANIFESTS));
console.log('packs', packs.map((p) => p.crates.map((c) => c.length)));
for (const p of packs) { assert.equal(p.crates.flat().length, p.want, 'the whole manifest fits'); assert.ok(p.crates.length <= 6); }

const a = await page.evaluate(async (m) => {
  const o = {}, base = PL.ent; T.begin(m); o.left = EFC_AMB.left.filter((c) => c.kind === 'crate' && c.x > -5 && c.x < 9).length; o.lines0 = efcAmbList().length;
  T.stop(); const S = efcCall('cargo:state'); o.down = S.down; o.n = S.crates.length; o.all = S.crates.flatMap((c, i) => T.world(i));
  o.clear = EFC_CARGO.crates.every((c) => { const w = efcCargoWorld(c); return !EFC_VEH.list.some((V) => Math.abs(w.x - V.x) < V.K.half[0] + 0.3 && Math.abs(w.z - V.z) < V.K.half[1] + 0.3); });
  T.open(0); o.found = efcCall('cargo:state').found; o.shut = T.end('out').cargo.length; // convoy not beaten yet
  T.win(); o.lines = efcAmbList().map((l) => l[0]); T.step(1, () => PL.ent.pos.copy(T.box)); o.mark = EFC_AMB.mark.style.display + EFC_AMB.mark.textContent;
  const c0 = T.world(0); PL.ent.pos.set(efcCargoWorld(EFC_CARGO.crates[0]).x + 1, 0, efcCargoWorld(EFC_CARGO.crates[0]).z);
  o.took = efcCall('world:take', EFC_CARGO.crates[0].id, 0); T.step(2); o.first = c0; o.after = T.world(0);
  const r = T.end('out'); o.cargo = r.cargo; o.dead = T.end('dead').cargo.length; o.sum = await T.leave(); o.gone = efcCall('cargo:state').on; return o;
}, SUPPLY);
console.log('cargo', JSON.stringify(a));
assert.equal(a.left, 0); assert.ok(a.down && a.clear); assert.equal(a.all.length, 15); assert.equal(tally(a.all).w_ak47, 6, 'four AKMS and two Railed AKMS, one gun item (20b)'); assert.equal(a.found, 1); assert.equal(a.shut, 0);
assert.equal(a.took, true); assert.equal(a.after.length, a.first.length - 1);
assert.deepEqual(a.cargo.map((x) => x.id).sort(), [...a.after].sort(), 'the band brings what is left in the open crate'); assert.equal(a.dead, 0);
assert.match(a.lines.join('|'), /crates \(1 of \d\)/); assert.match(a.mark, /Crate \d+ m/); assert.match(a.sum, /Convoy crates opened1 of/); assert.equal(a.gone, false);

const b = await page.evaluate(async ([m, m2]) => {
  const o = {}; T.begin(m); T.stop(true); o.burnt = EFC_CARGO.crates.flatMap((c, i) => T.world(i)); await T.leave();
  T.begin(m2); T.stop(); T.open(0); const keep = T.world(0), shut = EFC_CARGO.crates.slice(1).flatMap((c, i) => T.world(i + 1)); efcVehHit(EFC_AMB.veh.guns, 9999, PL.ent, 'side'); T.step(2);
  o.keep = [keep, T.world(0)]; o.shut = [shut, EFC_CARGO.crates.slice(1).flatMap((c, i) => T.world(i + 1))]; await T.leave();
  T.begin(null); o.plain = [efcCall('cargo:state').on, EFC_AMB.left.filter((c) => c.kind === 'crate' && c.x > -5 && c.x < 9).length, 'cargo' in T.end('out')]; await T.leave(); return o;
}, [SUPPLY, ARMOUR]);
console.log('burnt', JSON.stringify(b));
assert.deepEqual(tally(b.burnt), { w_ak47: 3, cargo_grenades: 1, med_kit: 1, pack_s: 1, cargo_helmet: 1 });
assert.deepEqual(b.keep[0], b.keep[1]); { const t = tally(b.shut[0]), k = tally(b.shut[1]); for (const id in t) assert.equal(k[id] || 0, Math.floor(t[id] / 2), id); }
assert.deepEqual(b.plain, [false, 3, false]);

const n = await page.evaluate(async () => {
  const o = {}, N = EFC_NEWS, still = () => PL.ent.pos.copy(T.box), said = []; efcOn('radio:intercept', (d) => said.push(d.text)); T.begin(null);
  EFC_AMB.goAt = Infinity; o.quiet = said.length; const until = (f, s) => { for (let i = 0; i < 30 * s && !f(); i++) T.step(1, still); };
  until(() => said.length > 0, 70); o.first = said[0]; T.step(30 * 9, still); o.none = N.heard.length; o.noneRes = 'heard' in T.end('out'); // on the net, nobody listened
  const press = () => { KEYS.Digit1 = true; efcListenKey(true); EFC_LISTEN.press.t = -1e9; }, release = () => { KEYS.Digit1 = false; efcListenKey(false); }; // held past EFC_LISTEN.hold (real time)
  N.next = MATCH.time; until(() => said.length > 1, 12); press(); T.step(30 * 3, still); release(); T.step(5, still);
  o.second = said[1]; o.heard = N.heard.slice(); o.res = [T.end('out').heard, T.end('dead').heard || null];
  N.next = MATCH.time; EFC_CUT.set = { x: 0, y: 0, z: 0 }; EFC_CUT.down = true; const k = said.length; o.setDown = efcCall('radio:set'); T.step(60, still); o.cut = said.length - k; EFC_CUT.set = null; EFC_CUT.down = false;
  o.sum = await T.leave();
  const op = T.begin(null, { quick: true }); o.quick = N.list.length; return o;
});
console.log('news', JSON.stringify(n));
assert.equal(n.quiet, 0); assert.equal(n.first, news[0].text); assert.equal(n.none, 0); assert.equal(n.noneRes, false); assert.equal(n.second, news[1].text);
assert.deepEqual(n.heard, ['fuel-convoy']); assert.deepEqual(n.res, [['fuel-convoy'], null]); assert.ok(n.setDown.down); assert.equal(n.cut, 0); assert.match(n.sum, /News for the band1/); assert.equal(n.quick, 0);
const tris = await page.evaluate(() => Object.keys(EFC_ITEMS).filter((k) => k.startsWith('cargo_')).map((k) => [k, efcThumbTris(efcThumbProp(EFC_ITEMS[k]))]));
console.log('thumbs', JSON.stringify(tris)); assert.ok(tris.length === 15 && tris.every((t) => t[1] >= 50 && t[1] <= 300));
assert.deepEqual(errors, []);
await browser.close(); console.log('test-loya-cargo-news ok');
