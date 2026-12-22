// LoYa: a camp that has moved is defended where it stands (98r, GREATEST.md W71): the beach, the cottage in the hills, the farm and the fort,
// with the camp's own things there, in the raid's own light; every way in joined to the fire, unseen and far enough; a prepared camp has its
// walls; left alone they walk in and take it. Afterwards the map is the Occupier's again.
// Headless, muted. node tools/dev/efc/test-loya-camp-sites.mjs [settlement ...]   one per process, so they can run side by side
import { openGame } from './harness.mjs';

const SITES = { myrtia: ['simoun', 'coast'], lithia: ['outpost', 'hills'], pelekas: ['roadblock', 'farm'], 'fort-orion': ['outpost', 'fort'] };
const list = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SITES), fails = [];
for (const at of list) {
  const want = (ok, what, got) => { if (!ok) fails.push(`${at}, ${what}: ${JSON.stringify(got)}`); };
  const { browser, page, errors } = await openGame({ noMap: true, settings: { map: 'elatos', mode: 'raid', difficulty: 1 } });
  const r = await page.evaluate(async (at) => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; LOCK.fallback = true; efcOn('damage', (d, v) => (v === PL.ent ? 0 : undefined));
    const step = (s, until) => { for (let i = 0; i < 30 * s && !(until && until()); i++) matchTick(1 / 30, false); }, foes = () => entities.filter((e) => e.alive && !e.off && e.squad === 'w');
    const op = { id: 'op-moved', region: at, op: 'ambush', level: 'hilltop', map: 'claudov', camp: at, defend: 'the camp at Home', strength: 12, prepared: true, night: false, seed: 5, rebel: { id: 'player', name: 'Ana', perks: {} }, allies: [{ id: 'mila', name: 'Mila', class: 'marksman', level: 2 }] };
    efcEmit('loya:op', op); efcCall('loya:start', { op, rebel: op.rebel }); Settings.map = op.map; await mapEnsure(op.map); startMatch({}); step(0.1);
    const S = EFC_DEF, F = EFC_FOLK.fire, K = EFC_YARD.rack, o = { map: [MAPL.id, S.built, EFC_HOME.built, EFC_LC_FLAG.color === EFC_LC_FLAG.ours], brief: efcLoyaBrief(op), boxes: EFC_W.map.size, sky: MAP_DEFS[MAPL.id].skyPhoto && MAP_DEFS[MAPL.id].skyPhoto.key === EFC_HOME_SKY.key };
    o.start = [foes().length, +PL.ent.pos.distanceTo(S.at0).toFixed(1), EFC_ALLY.on.length, +hyp(S.at0.x - F.x, S.at0.z - F.z).toFixed(1)];
    o.camp = [!botSpotFree(K.x, K.z, gy0(K.x, K.z), false), !botSpotFree(EFC_YARD.table.x, EFC_YARD.table.z, gy0(EFC_YARD.table.x, EFC_YARD.table.z), false)]; // the rack and the table are there, and solid
    o.ways = S.sides.map((w) => { const E = efcDefEntry(w), p = E[0]; return p ? { n: E.length, seen: p.seen, d: Math.round(p.far), path: !!findPath(p, S.at0, navNode(p.x, p.y, p.z)) } : null; });
    o.walls = EFC_PREP.walls.length; o.car = [S.car ? S.car.K.name : null, S.crate ? botSpotFree(S.crate.x + 1, S.crate.z, S.crate.y, false) || botSpotFree(S.crate.x, S.crate.z - 1, S.crate.y, false) : null];
    // twenty seconds by the fire: no map's own zone kills you there
    const live = () => { PL.ent.pos.copy(S.at0); PL.ent.vel.set(0, 0, 0); return false; }; step(20, live); o.safe = PL.ent.alive && EFC_RAID.state;
    // everybody gone: they come in from every side and take it
    for (const e of EFC_ALLY.on) { e.off = true; e.alive = false; } const hide = efcDefFloor(MAPL.id === 'simoun' ? 50 : at === 'pelekas' ? -50 : 50, -50), away = () => { PL.ent.pos.copy(hide); PL.ent.vel.set(0, 0, 0); return S.phase === 'fallen'; };
    EFC_DEV.aggro = true; for (const w of S.waves) w.at = 5; // a mine tells whom it hurts where its owner is: they would go after you, out here, instead of the camp
     S.t0 = MATCH.time; S.endAt = S.t0 + 400; step(150, away); o.phase = [S.phase, Math.round(MATCH.time - S.t0)]; step(30, () => { away(); return foes().every((e) => e.pos.distanceTo(S.at0) < 25); }); EFC_DEV.aggro = false; const men = S.waves.flatMap((w) => w.men); o.lost = men.filter((b) => !b.alive || b.efcRout || efcCall('break:out', b)).length; o.far = foes().map((e) => Math.round(e.pos.distanceTo(S.at0)));
    o.out = efcRaidExtracts().map((x) => x.open && !!findPath(S.at0, new V3(x.x, gy0(x.x, x.z), x.z))); efcRaidExtract(efcRaidExtracts()[0]); step(0.5); o.res = EFC_LOYA_RAID.result.defence; o.title = $('efcSumTitle').textContent;
    efcSumHide(); toMenu(); const m = MAPL.id, ready = mapReady(op.map); if (at === 'myrtia') await mapEnsure(op.map); o.after = [ready, at === 'myrtia' ? !MAP_DEFS.simoun.ring || MAP_DEFS.simoun.ring.r < 80 : true]; return o;
  }, at);
  console.log(at, JSON.stringify(r));
  want(r.map.join() === [...SITES[at], false, true].join() && !r.sky, 'the camp on its map, in its own light', [r.map, r.sky]);
  want(/^Defend the camp at Home: hold the camp/.test(r.brief) && r.boxes === 0, 'brief, nothing to search', [r.brief, r.boxes]);
  want(r.start[0] === 0 && r.start[1] < 2 && r.start[2] === 1 && r.start[3] < 6 && r.camp.every(Boolean), 'you start by the fire, the camp round you', [r.start, r.camp]);
  want(r.ways.length === 4 && r.ways.every((w) => w && !w.seen && w.d > 25 && w.path), 'ways in', r.ways);
  want(r.walls >= 3, 'walls of a prepared camp', r.walls); want(['pelekas', 'fort-orion'].includes(at) ? r.car[0] && r.car[1] : !r.car[0], 'a vehicle only where a road is', r.car);
  want(r.safe === 'live', 'safe by the fire', r.safe); want(r.phase[0] === 'fallen' && r.far.filter((d) => d < 26).length >= 4 && r.far.filter((d) => d < 26).length + r.lost >= 8, 'left alone they take it (the mines of 99i kill some and break others)', [r.phase, r.far, r.lost]);
  want(r.out.length > 0 && r.out.every(Boolean) && r.res === 'fallen' && r.title === 'The camp at Home has fallen', 'result and ways out', [r.out, r.res, r.title]);
  want(!r.after[0] && r.after[1], 'the map is the Occupier’s again', r.after);
  await browser.close(); fails.push(...errors.slice(0, 5).map((e) => `${at}: ${e}`));
}
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-camp-sites ok');
