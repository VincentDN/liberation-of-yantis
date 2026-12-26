// The large battles of the campaign (SC7: island/loya/large.js, src/efc/99ze-efc-loya-large.js), the whole way round: the island's own code makes the
// operation, the game fights it, the island settles the result. Both sides stand as promised, the dead are the right people and are gone, those who
// come after them are the next on the list, the garrison loses its share, and a slow computer has fewer at once and the same totals.
// node tools/dev/efc/test-loya-large.mjs [city fort hold column weak off: only these]   SECS=60 of fighting each; SHOT=dir writes JPEGs
import { openGame } from './harness.mjs';
import { FIGHTS, LARGE, byId, disk, largeFight, ownerOf, readResults, reload, sendOff, settle, toPartisan, writeResult } from './large-ops.mjs';
let bad = 0; const ok = (c, t, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + t, c ? '' : typeof x === 'string' ? x : JSON.stringify(x)); if (!c) bad++; };
const only = process.argv.slice(2), SECS = +(process.env.SECS || 60);
const { browser, page, errors } = await openGame({ noMap: true, w: 960, h: 540 });
await page.evaluate(() => {
  EFC.loya.test = true; LOCK.fallback = true; EFC_LOYA_RAID.result = null;
  window.RUN = (s, f) => { for (let i = 0; i < s * 30 && MATCH.state === 'playing' && !EFC_LOYA_RAID.result; i++) { matchTick(1 / 30, false); if (f) f(i); } };
  window.KILL = (b) => { b.protT = 0; applyDamage(b, 99999, b.squad === 'w' ? PL.ent : efcBattleFoes()[0] || null, 'test'); };
  window.START = (op, core2, weak) => { if (MATCH.state !== 'menu') toMenu('main'); EFC_LARGE.core2 = () => core2; window.efcLargeWeak = () => weak; efcLargeWeak = window.efcLargeWeak; EFC_DEV.health = false; op.map = efcLoyaMissionMap(op) || op.map; efcCall('loya:start', { op, rebel: op.rebel }); }; // eslint-disable-line no-undef
});
const sizes = await page.evaluate(() => Object.fromEntries(Object.entries(efcLargeSizes()).map(([k, S]) => [k, { more: S.more, foes: S.foes, men: S.men }])));
for (const [k, S] of Object.entries(LARGE.sizes)) ok(JSON.stringify(sizes[k]) === JSON.stringify(S), `size ${k}: the island and the game have the same numbers`, [sizes[k], S]);
const play = async (op, core2 = true, weak = false) => {
  await page.evaluate(([op, core2, weak]) => START(op, core2, weak), [op, core2, weak]);
  await page.waitForFunction((id) => MATCH.state === 'playing' && EFC_LOYA_RAID.op.id === id && !EFC_LOYA_RAID.result, op.id, { timeout: 600000, polling: 300 });
};
const look = () => page.evaluate(() => ({ map: MAPL.id, foes: efcBattleFoes().length + EFC_AMB.held.length, rebels: EFC_ALLY.on.filter((b) => b.alive && !b.off).length, ids: EFC_ALLY.on.map((b) => b.efcAlly.id), fresh: EFC_BATTLE_FIGHT.fresh,
  size: efcBattleSize(), def: EFC_DEF.on ? EFC_DEF.men : 0, rule: EFC_OBJ.rule, guard: EFC_BATTLE.on, hud: [$('efcObj') && $('efcObj').innerText, EFC_AMB.el && EFC_AMB.el.innerText].join(' | '), apart: !EFC_ALLY.on.some((b, i) => EFC_ALLY.on.some((o, j) => j > i && o.pos.distanceTo(b.pos) < 0.4)) }));
const shot = async (n) => { if (!process.env.SHOT) return; await page.evaluate(() => { window.__raf = 1; for (let i = 0; i < 2; i++) { updateShadows(); updatePostFx(); renderFrame(0); } }); await page.screenshot({ path: `${process.env.SHOT}/${n}.jpg`, type: 'jpeg', quality: 85, timeout: 300000 }); };

for (const name of Object.keys(FIGHTS).filter((n) => !only.length || only.includes(n))) {
  const { c, L, op, id } = sendOff(name), size = { ...LARGE.sizes[LARGE.fights[name]], ...(LARGE.total[name] && { men: LARGE.total[name].men }) }, own = op.allies.length;
  ok(L && L.kind === name && op.large.size === LARGE.fights[name] && op.men === size.men && op.volunteers.length === L.people.length, `${name}: a large battle on the island`, [L, op.large, op.men]);
  await play(op); const s = await look(); console.log(name, JSON.stringify({ ...s, ids: s.ids.length }));
  ok(s.rebels === own + Math.min(size.more, L.people.length) && s.apart && s.fresh === Math.max(0, L.people.length - size.more), `${name}: ${s.rebels} rebels beside you, ${s.fresh} to come`, s);
  ok(name === 'hold' ? s.def === size.men : Math.abs(s.foes - size.foes) <= 1, `${name}: ${size.foes} Occupiers at once, ${size.men} in all`, s);
  ok(!s.guard && s.rule === { city: 'battle', fort: 'battle', hold: '', column: 'convoy' }[name], `${name}: it counts, and is won by its own rule`, s); await shot(`${name}-start`);
  const f = await page.evaluate((secs) => {
    EFC_DEV.health = true; const all = new Set(EFC_ALLY.on.map((b) => b.efcAlly.id)), ms = []; let peak = 0; if (efcConvoyMap()) EFC_AMB.goAt = 0;
    RUN(secs, (i) => { if (i % 15) return; peak = Math.max(peak, efcBattleFoes().length); for (const b of EFC_ALLY.on) all.add(b.efcAlly.id); });
    // the first squad falls: the next people on the list take their place
    const q = EFC_BATTLE_FIGHT.squads[0], was = q.men.map((b) => b.efcAlly.id), next = EFC_LARGE.next.slice(0, 5).map((a) => a.id); for (const b of q.men) if (b.alive) KILL(b);
    RUN(75, (i) => { if (i % 15) return; peak = Math.max(peak, efcBattleFoes().length); for (const b of EFC_ALLY.on) all.add(b.efcAlly.id); });
    return { t: MATCH.time | 0, peak, fallen: EFC_BATTLE_FIGHT.fallen, was, next, all: [...all], men: EFC_LOSS.men.map((m) => m.id), left: EFC_BATTLE_FIGHT.fresh, marks: EFC_LOSS.marks.filter((m) => m.style.display === 'block').length, losses: EFC_OBJ.losses, phase: EFC_DEF.phase };
  }, SECS);
  console.log(name, 'fight', JSON.stringify({ ...f, all: f.all.length, men: f.men.length })); await shot(`${name}-fight`);
  ok(f.peak <= size.foes && f.fallen > 0, `${name}: the squads fight, and never more than ${size.foes} of them at once`, f);
  ok(f.was.every((i) => f.men.includes(i)) && new Set(f.men).size === f.men.length, `${name}: who falls is gone, once`, f);
  if (s.fresh) ok(f.next.some((i) => f.all.includes(i)), `${name}: the next on the list come`, f);
  // to the end: everybody of theirs falls, and you get out
  const w = await page.evaluate(() => {
    const kill = () => { for (const b of efcBattleFoes()) KILL(b); for (const V of EFC_VEH.list.slice()) if (V.alive && V.role !== 'lead' && V.root.visible) efcVehHit(V, 9999, PL.ent, 'rpg', 'side'); };
    let i = 0; for (; i < 500 && !EFC_LOYA_RAID.result && !(EFC_OBJ.on ? EFC_OBJ.done && !(efcConvoyMap() && EFC_AMB.held.length) : EFC_DEF.phase === 'held'); i++) { kill(); RUN(1); }
    const hud = [$('efcObj') && $('efcObj').innerText, EFC_AMB.el && EFC_AMB.el.innerText].join(' | '), live = !EFC_LOYA_RAID.result;
    efcRaidExtract({ name: 'test' }); RUN(3); const r = EFC_LOYA_RAID.result;
    return { i, live, hud, r, lost: $('efcSumLost').textContent, title: $('efcSumTitle').textContent, op: $('efcSumStats').innerText.replace(/\s+/g, ' '), again: $('efcSumAgain').textContent };
  });
  console.log(name, 'end', JSON.stringify({ ...w, r: { ...w.r, fallen: w.r && w.r.fallen && w.r.fallen.length, spoils: 0 } }));
  ok(w.live && w.r && w.r.outcome === 'extracted' && (name === 'hold' ? w.r.defence === 'held' : w.r.objective.done), `${name}: won, and you leave yourself`, w);
  if (name === 'city' || name === 'fort') ok(w.r.losses === size.men, `${name}: all ${size.men} of them counted`, w.r.losses);
  const dead = w.r.fallen.filter((x) => x.how === 'battle');
  ok(dead.length >= 5 && dead.every((x) => op.volunteers.some((v) => v.id === x.id && v.name === x.name)) && /volunteers fell/.test(w.lost), `${name}: ${dead.length} volunteers dead, each somebody who came`, w.lost);
  const before = c.band.fallen?.length || 0, pool = largeFight(c, c.deployment).people.length;
  writeResult(c, c.deployment.id, toPartisan(c.deployment, w.r)); settle(c, w.r.opId); const lines = readResults(c), c2 = reload(c);
  ok(c2.band.fallen.length - before === w.r.fallen.length && c2.band.fallen.filter((x) => x.how === 'battle').every((x) => byId(x.home)), `${name}: the save has every one of them, with their home`, c2.band.fallen.length);
  const fell = Object.values(c2.world.settlements).reduce((n, x) => n + (x.fell ? x.fell.n : 0), 0); ok(fell === dead.length, `${name}: their places have that many fewer to send`, [fell, dead.length, pool]);
  if (name === 'city' || name === 'fort') ok(ownerOf(c2, byId(id)) === 'resistance', `${name}: the place is free`, lines); console.log(lines.join(' '));
}
if (!only.length || only.includes('weak')) {
  const { L, op } = sendOff('city'); await play({ ...op, id: 'weak' }, false, true); const s = await look();
  ok(s.foes <= 12 && s.rebels === op.allies.length + 10 && s.fresh === L.people.length - 10 && s.size.men === op.men, 'a slow computer: 15 against 12 at once, the same totals', s);
  await play({ ...op, id: 'alone' }, false, false); const a = await look(); ok(Math.abs(a.foes - 22) <= 1 && a.rebels === op.allies.length + 15 && a.fresh === L.people.length - 15, 'without the second core: at most Large', a);
  const h = sendOff('hold'); await play({ ...h.op, id: 'weakhold' }, false, true);
  const d = await page.evaluate(() => { EFC_DEV.health = true; let peak = 0, out = 0; RUN(200, (i) => { if (i % 15) return; peak = Math.max(peak, efcBattleFoes().length); out = Math.max(out, EFC_DEF.waves.filter((w) => w.out).length); if (i % 60 === 0) for (const b of efcBattleFoes().slice(0, 3)) KILL(b); }); return { peak, out, left: efcDefLeft(), fallen: EFC_BATTLE_FIGHT.fallen, men: EFC_DEF.men, phase: EFC_DEF.phase }; });
  ok(d.peak <= 12 && d.out === 3 && d.men === 68 && d.fallen > 24, 'a slow computer in a defence: at most 12 at once, all of them in the end', d);
}
if (!only.length || only.includes('weak')) { // what hits you does half in the war's battles, and only there
  const hit = () => page.evaluate(() => { const me = PL.ent, foe = efcBattleFoes()[0]; return [efcFilter('damage', 10, me, foe, WEAPONS.ak74m, false), EFC_LARGE.hurt]; });
  const { op } = sendOff('fort'); await play({ ...op, id: 'hurt' }); const [large] = await hit(); await play({ ...op, id: 'hurt2', large: undefined, volunteers: [] }); const [plain] = await hit();
  ok(large > 0 && Math.abs(large / plain - 0.5) < 0.01, 'you take half the damage in a large battle', [large, plain]);
}
if (!only.length || only.includes('off')) {
  disk['loya-large'] = 'off'; const { L, op } = sendOff('fort'); ok(!L && !op.large && op.men === 40 && !op.volunteers.length, 'switched off: the fort is an ordinary raid', op.large);
  await play({ ...op, id: 'off' }); const s = await page.evaluate(() => ({ foes: efcBattleFoes().length, rule: EFC_OBJ.rule, bots: entities.length, battle: !!efcBattleOp(), vol: EFC_ALLY.on.length })); ok(s.foes <= 24 && s.rule === 'post' && !s.battle && s.vol === op.allies.length && s.bots < 60, 'and the added soldiers have left the page', s);
}
ok(!errors.length, 'no errors', errors.slice(0, 4).join('\n')); console.log(bad ? bad + ' FAILED' : 'large ok'); await browser.close(); process.exit(bad ? 1 : 0);
