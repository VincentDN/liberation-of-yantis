// LoYa W1 to W3, game side: an operation is won by clearing its target post, leaving early is only a raid, a supply raid needs loot, the
// garrison scales with the enemy met on the island and a settlement runs out of men, and the result carries losses and spoils.
// Usage: python3 build.py; node tools/dev/efc/test-loya-objective.mjs ; SHOT=dir writes the HUD (slow).
import path from 'node:path';
import { openGame } from './harness.mjs';

const fails = [], ok = (n, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${n}${d === undefined ? '' : ': ' + JSON.stringify(d)}`); if (!c) fails.push(n); };
const { browser, page, errors } = await openGame({ settings: { map: 'claudov' }, ...(process.env.SHOT ? { w: 1280, height: 720, h: 720 } : {}) });
const rebel = { id: 'r1', name: 'Mira', perks: {} }, base = { region: 'oros', op: 'checkpoint', map: 'claudov', night: false, seed: 42, rebel };

await page.evaluate(() => {
  EFC.loya.test = true; EFC_LOYA_RAID.test = true;
  efcOn('damage', (d, v) => (v === PL.ent ? 0 : undefined)); // the rules are under test, not the fight
  window.T = {
    ticks(s) { for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) matchTick(1 / 30, false); },
    start(op) { localStorage.removeItem('loya-result'); efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({}); T.ticks(1); return T.see(); },
    see() { return { ...efcCall('loya:objective'), wardens: efcWardenBots().filter((b) => !b.efcOff && b.squad === 'w').length, hud: $('efcObj') ? $('efcObj').textContent : '' }; },
    kill(b) { if (!b.alive) { b.efcStarted = true; spawnEntity(b); } killEnt(b, PL.ent, WEAPONS.ak47, false, new V3(0, 0, 1)); },
    async out(give = []) {
      for (const id of give) efcCall('inv:add', EFC.inv, efcItemNorm({ id, n: 1 }));
      efcRaidExtract(efcCall('map:data').extracts[0]); T.ticks(1);
      for (let i = 0; i < 150 && !EFC_LOYA_RAID.result; i++) matchTick(1 / 30, false);
      const stats = $('efcSumStats').textContent; efcSumLeave('hideout'); await new Promise((r) => setTimeout(r, 50));
      return { stats, r: JSON.parse(localStorage.getItem('loya-result')) };
    },
  };
});
const start = (o) => page.evaluate((op) => T.start(op), { ...base, ...o });

// walking in and out again is a raid; what was carried comes along
let a = await start({ id: 'op-1' });
ok('the target post is set and manned', a.on && a.rule === 'post' && a.post === 4 && a.of >= 2 && /left\)/.test(a.hud), a);
let e = await page.evaluate(() => T.out(['w_ak74m', 'med_kit']));
ok('left early: not done, loot kept', e.r.outcome === 'extracted' && e.r.objective.done === false && e.r.spoils.length === 2 && /Raid only/.test(e.stats), e);

// the post cleared man by man
a = await start({ id: 'op-2', intent: 'capture', target: 'Marezha', men: 60, force: 1 });
if (process.env.SHOT) { await page.waitForTimeout(4000); await page.screenshot({ path: path.join(process.env.SHOT, 'objective.png') }); }
let b = await page.evaluate(() => { for (const f of EFC_OBJ.foes.slice()) T.kill(f); T.ticks(1); return T.see(); });
ok('every man of the post down: cleared', b.done && b.losses === b.of && /to free Marezha/.test(b.hud), b);
e = await page.evaluate(() => T.out());
ok('cleared and out: won, losses sent', e.r.objective.done && e.r.losses >= b.losses && /Won/.test(e.stats), e);

// half of them down and the rest gone: holding the post does it
a = await start({ id: 'op-3' });
b = await page.evaluate(() => {
  const P = EFC_OBJ.post, F = EFC_OBJ.foes; for (const f of F.slice(0, EFC_OBJ.half)) T.kill(f);
  const far = EFC.wd.posts.slice().sort((x, y) => hyp(y.x - P.x, y.z - P.z) - hyp(x.x - P.x, x.z - P.z))[0], id = navNode(P.x, P.y, P.z);
  let t = 0; for (; t < 20 * 30 && !EFC_OBJ.done; t++) {
    for (const w of efcWardenBots()) if (w.alive) { w.pos.set(far.x, far.y, far.z); w.vel.set(0, 0, 0); }
    PL.ent.pos.set(NAV.nx[id], NAV.ny[id], NAV.nz[id]); matchTick(1 / 30, false);
  }
  return { ...T.see(), secs: t / 30 };
});
ok('half down, the rest gone: held for ten seconds', b.done && b.down < b.of && b.secs >= 9 && b.secs < 13, b);
await page.evaluate(() => T.out());

// the whole post breaks and runs (40h): nobody dead, the place is taken by holding it, and the living are not counted as losses
a = await start({ id: 'op-3b' });
b = await page.evaluate(() => {
  const P = EFC_OBJ.post, far = EFC.wd.posts.slice().sort((x, y) => hyp(y.x - P.x, y.z - P.z) - hyp(x.x - P.x, x.z - P.z))[0], id = navNode(P.x, P.y, P.z);
  for (const f of EFC_OBJ.foes) { P.members = P.members.filter((o) => o !== f); far.members.push(f); f.efcPost = far.i; }
  let t = 0, said = ''; for (; t < 20 * 30 && !EFC_OBJ.done; t++) {
    for (const w of efcWardenBots()) if (w.alive) { w.pos.set(far.x, far.y, far.z); w.vel.set(0, 0, 0); }
    PL.ent.pos.set(NAV.nx[id], NAV.ny[id], NAV.nz[id]); matchTick(1 / 30, false); if (t === 60) said = $('efcObj').textContent;
  }
  return { ...T.see(), secs: t / 30, said };
});
ok('the post ran: held for ten seconds, no losses', b.done && b.losses === 0 && b.secs >= 9 && b.secs < 13 && /they ran/.test(b.said), b);
await page.evaluate(() => T.out());

// killed after clearing: the target is down, the fight is not won
await start({ id: 'op-4' });
e = await page.evaluate(async () => { for (const f of EFC_OBJ.foes.slice()) T.kill(f); PL.ent.health = 0; efcEmit('died', PL.ent, null); T.ticks(4); const s = $('efcSumStats').textContent; efcSumLeave('hideout'); await new Promise((r) => setTimeout(r, 50)); return { s, r: JSON.parse(localStorage.getItem('loya-result')) }; });
ok('cleared but killed', e.r.outcome === 'killed' && !e.r.spoils.length && /Target cleared/.test(e.s), e);

// a supply raid is won by carrying out the cache (91f), nothing else
const raid = (id, o = {}) => start({ id, op: 'depot', intent: 'raid', target: 'Marezha', men: 40, ...o });
a = await raid('op-5a');
let c = await page.evaluate(() => ({ ...efcCall('cache:state'), P: (({ x, z, members }) => ({ x, z, men: members.length }))(EFC_OBJ.post), here: efcCall('world:list').find((w) => w.name === 'Supply cache').items.map((i) => i.id) }));
ok('and that is what the briefing says, not that you free the place', /supplies and get out/.test(await page.evaluate(() => efcLoyaBrief(EFC_LOYA_RAID.op))));
ok('supply raid: the cache lies at the guarded post', a.rule === 'supplies' && !a.done && a.post === 0 && c.on && c.at.kind === 'crate' && c.here[0] === 'cache_supplies' && Math.hypot(c.at.x - c.P.x, c.at.z - c.P.z) <= 40 && c.P.men >= 2 && /^Take their supply cache(?!Carry)/.test(a.hud), { a, c });
e = await page.evaluate(() => T.out(['loot_ledger']));
ok('out with other loot only: a raid', e.r.objective.done === false && e.r.spoils.length === 1 && /Left behind/.test(e.stats) && /Raid only/.test(e.stats), e);

await raid('op-5b');
const take = () => page.evaluate(() => { const at = efcCall('cache:state').at; PL.ent.pos.set(at.x, at.y, at.z); const w = efcCall('world:list').find((q) => q.id === at.id); efcCall('world:take', at.id, w.items.findIndex((i) => i.id === 'cache_supplies')); T.ticks(0.1); return { ...T.see(), had: efcCall('cache:state').had }; });
b = await take();
ok('taken from its crate: carry it out', b.had && b.done && /Carry it out alive/.test(b.hud), b);
b = await page.evaluate(() => { const bag = () => EFC.inv.bag.filter((i) => i.id === 'cache_supplies').length; efcDownedStart(PL.ent, null); T.ticks(0.1); const o = { ...T.see(), bag: bag(), at: efcCall('cache:state').at, p: PL.ent.pos }; PL.ent.efcDowned = null; efcCall('inv:changed'); return { ...o, d: Math.hypot(o.at.x - o.p.x, o.at.z - o.p.z) }; });
ok('he goes down: it falls beside him, and the raid is open again', b.bag === 0 && !b.done && b.at.kind === 'drop' && b.d < 1.5 && /^Take their supply cache(?!Carry)/.test(b.hud), b);
b = await take();
const before = await page.evaluate(() => JSON.stringify(efcCall('stash:get').items).split('cache_supplies').length);
e = await page.evaluate(() => T.out());
const after = await page.evaluate(() => JSON.stringify(efcCall('stash:get').items).split('cache_supplies').length);
ok('picked up again and out: won, its contents for the band, not in the stash', b.had && e.r.objective.done && e.r.spoils.length === 4 && e.r.spoils.some((s) => s.id === 'cargo_helmet') && !e.r.spoils.some((s) => s.id === 'cache_supplies') && before === 1 && after === 1 && /(Operation|Raid)Won/.test(e.stats), e);

await raid('op-5c'); await take();
e = await page.evaluate(async () => { PL.ent.health = 0; efcEmit('died', PL.ent, null); T.ticks(4); efcSumLeave('hideout'); await new Promise((r) => setTimeout(r, 50)); return JSON.parse(localStorage.getItem('loya-result')); });
ok('killed with it: not won, nothing home', e.outcome === 'killed' && !e.objective.done && !e.spoils.length, e);

// the garrison: scaled by the enemy met, never past the bots there are, and a settlement runs dry
const n = {};
for (const [k, o] of Object.entries({ weak: { force: 0.6 }, usual: { force: 1 }, strong: { force: 1.6 }, city: { force: 2.2, men: 260 }, fort: { force: 2.4, men: 340 }, again: { force: 1.6 }, last: { force: 1.6, men: 4 } })) n[k] = (await start({ id: 'op-6' + k, ...o })).wardens, k !== 'last' && (await page.evaluate(() => T.out()));
ok('garrison scales', n.weak < n.usual && n.usual < n.strong && n.last <= 4, n);
ok('a big garrison fields more, and the next small place as few as before', n.strong < n.city && n.city < n.fort && n.again === n.strong, n);
const allies = ['mila', 'dragan', 'ivana', 'petar'].map((id) => ({ id, name: id, class: 'insurgent', level: 1 })), m = {};
for (const force of [1.6, 2.4]) { m[force] = (await start({ id: 'op-6a' + force, force, allies })).wardens; m.bots = await page.evaluate(() => efcWardenBots().length); await page.evaluate(() => T.out()); }
ok('with four allies too, within the bots a raid may have', m[2.4] > m[1.6] && m.bots <= 24, m);
await start({ id: 'op-6z', force: 1.6, men: 4 });
b = await page.evaluate(() => {
  for (const w of efcWardenBots()) if (w.alive && w.squad === 'w') { T.kill(w); w.respawnT = 0; w.efcWaitAt = 0; }
  while (EFC_OBJ.losses < 4) EFC_OBJ.losses++;
  const can = efcWardenBots().some((w) => w.squad === 'w' && !w.efcOff && efcWardenCanRespawn(w, MATCH.time)); T.ticks(8);
  return { can, alive: efcWardenBots().filter((w) => w.squad === 'w' && w.alive).length, pool: efcEscPool().length };
});
ok('no men left: nobody comes back', !b.can && b.alive === 0 && b.pool === 0, b);
await page.evaluate(() => T.out());

// a defence and a Quick raid are left alone
a = await start({ id: 'op-7', op: 'ambush', defend: 'Marezha', strength: 12 });
e = await page.evaluate(() => T.out(['w_m4']));
ok('a defence has no target here, only spoils', !a.on && !a.hud && !e.r.objective && e.r.spoils.length === 1, e.r);
await browser.close();
ok('no page errors', !errors.length, errors.slice(0, 4));
if (fails.length) { console.error('FAIL ' + fails.join('; ')); process.exit(1); }
console.log('test-loya-objective ok');
