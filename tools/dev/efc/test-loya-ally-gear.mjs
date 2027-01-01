// LoYa W100 and W101 in a raid (src/efc/98r-efc-loya-ally-gear.js, 98): an ally carries the gun they were given and not their class's or the
// band's standard gun, with the parts on its model; a suppressed shot is heard from less far, a scope and a bipod steady with Partisan's
// numbers, a bipod's rounds pin harder, a vest and a helmet take their share of a hit; a Quick raid reads the same from the save.
// Needs python3 build.py. Headless and muted: node tools/dev/efc/test-loya-ally-gear.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';
const { browser, page, errors } = await openGame({ settings: { map: 'claudov', mode: 'raid' } });
try {
  const r = await page.evaluate(() => {
    const R = {}, near = (x) => +x.toFixed(3); EFC.loya.test = true; EFC_LOYA_RAID.test = true;
    localStorage.setItem('loya-campaign-v1', JSON.stringify({ allies: 2, band: { fighters: { player: { class: 'insurgent' }, mila: { class: 'marksman' }, dragan: { class: 'machinegunner' } } }, gear: { mila: { gun: 'ak74m', model: 'w_m4', parts: ['suppressor'] } }, arms: { issue: { gun: null, guns: { ak15k: 'w_ak15k' } } } }));
    R.quick = efcAllyRoster('player').map((a) => [a.id, a.gun || null, a.parts || null, efcAllyGun(a, 0)]);
    const mk = (id, c, o = {}) => ({ id, name: id, class: c, level: 3, ...o });
    const allies = [mk('a', 'medic', { gun: 'ak74m', model: 'w_m4', parts: ['scope', 'suppressor', 'bipod'], wear: ['plates', 'helmet'] }), mk('b', 'medic'), mk('c', 'insurgent', { parts: ['suppressor', 'reddot'], wear: ['vest'] }), mk('d', 'marksman', { gun: 'pkm', parts: ['suppressor'] })];
    const op = { id: 's', region: 'oros', op: 'checkpoint', map: 'claudov', night: false, seed: 42, rebel: { id: 'player', name: 'Lead rebel', perks: {} }, allies };
    efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({}); for (let i = 0; i < 20; i++) matchTick(1 / 30, false);
    const A = EFC_ALLY.on, foe = entities.find((e) => !e.isPlayer && !e.efcAlly && e.team === 1);
    R.guns = A.map((b) => [b.efcAlly.kind, b.weapon.id, (b.weapon.att || []).join(), !!b.weapon.silent, b.model.gunKey === b.weapon.key, armsW(b).def === b.weapon]);
    R.err = A.map((b) => near(efcApOf(b).spread / efcApMods(b.efcAlly.cls).spread)); efcApOf(A[0]); R.again = near(efcApOf(A[0]).spread / efcApMods('medic').spread);
    R.aim = near(efcAiDiff(A[0]).err / efcAiDiff(A[1]).err); R.supp = A.map((b) => near(efcAcOf(b).supp / efcAcKit(b.efcAlly.cls).supp)); R.mg = A.map(efcAllyMg);
    const heard = (b, s = {}) => { let far = 0; for (let d = 1; d < 70; d++) if (soundFoe({ pos: foe.pos.clone().add(new V3(d, 0, 0)), team: b.team, squad: b.squad, who: b, t: MATCH.time, loud: !!b.weapon.loud, quiet: !!b.weapon.silent, ...s }, foe)) far = d; return far; };
    R.heard = A.map((b) => heard(b)); R.cut = A.map((b) => [near(efcAgCut(b.efcAlly, false)), near(efcAgCut(b.efcAlly, true))]);
    const hurt = (b) => efcFilter('damage', 10, b, foe, foe.weapon, false); R.hurt = near(hurt(A[0]) / hurt(A[1])); // the same class, one in plates
    // the shot an ally fires is a quiet one for whoever listens (7 of the engine: 9 m instead of 34)
    R.quiet = [A[0], A[1]].map((b) => { soundEvents.length = 0; ctlShoot(b, MATCH.time); return soundEvents[0].quiet; });
    return R;
  });
  console.log(JSON.stringify(r));
  assert.deepEqual(r.quick, [['mila', 'ak74m', ['suppressor'], 'w_m4'], ['dragan', null, null, 'w_rpk']]);
  assert.deepEqual(r.guns.map((g) => g[0]), ['ak74m', 'smg', 'ak74', 'pkm']); assert.deepEqual([r.guns[0][1], r.guns[2][1], r.guns[3][1]], ['m4', 'ak47', 'pkm'], 'given, standard for a class gun, given');
  assert.deepEqual(r.guns.map((g) => g[2].split(',').sort().join()), ['acog,bipod,sil', '', 'ak_15k,ak_polymer,drc_grip,drc_stock,red,sil', '']); assert.deepEqual(r.guns.map((g) => g[3]), [true, false, true, false]);
  assert.ok(r.guns.every((g) => g[4] && g[5]), 'the model and the hands hold the same gun');
  assert.deepEqual(r.err, [0.675, 1, 0.88, 1]); assert.equal(r.again, 0.675, 'once'); assert.equal(r.aim, 0.675); assert.deepEqual(r.supp, [1.15, 1, 1, 1]); assert.deepEqual(r.mg, [false, false, false, true]);
  assert.ok(r.heard[3] > 9 && r.heard[3] < 28, 'no place for it on the model: Partisan\'s share'); assert.deepEqual(r.quiet, [true, false], 'the shot itself');
  assert.deepEqual(r.cut, [[0.65, 0.8], [1, 1], [0.8, 1], [1, 1]]); assert.equal(r.hurt, 0.65); assert.deepEqual(errors, []);
  console.log('ok   allies carry what they were given, and it works');
} finally { await browser.close(); }
