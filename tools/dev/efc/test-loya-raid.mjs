// LoYa raid lane: an island operation starts Claudov's raid on its map at the operation's insert, and the result goes back as loya-result.
import { openGame, startSolo, simRun } from './harness.mjs';

const fails = [];
const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
const op = { id: 'op-test', region: 'oros', op: 'checkpoint', map: 'claudov', night: false, seed: 42, rebel: { id: 'r1', name: 'Mira', perks: { slowmo: 0 } } };

async function run(outcome) {
  return page.evaluate(async ([op, outcome]) => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true;
    localStorage.removeItem('loya-result');
    const started = efcCall('loya:start', { op, rebel: op.rebel });
    LOCK.fallback = true; startMatch({});
    for (let i = 0; i < 30 && MATCH.state === 'playing'; i++) matchTick(1 / 30, false);
    const md = efcCall('map:data'), p = PL.ent.pos, ins = md.inserts.map((q, i) => [i, Math.hypot(q.x - p.x, q.z - p.z)]).sort((a, b) => a[1] - b[1])[0];
    const g = md.guards[4], want = md.inserts.map((q, i) => [i, Math.hypot(q.x - g.x, q.z - g.z)]).sort((a, b) => a[1] - b[1])[0][0];
    if (outcome === 'extracted') { efcRaidExtract(md.extracts[0]); } else { PL.ent.health = 0; efcEmit('died', PL.ent, null); }
    for (let i = 0; i < 150 && !EFC_LOYA_RAID.result; i++) matchTick(1 / 30, false);
    const state = efcCall('loya:raidState');
    const label = $('efcSumAgain').textContent;
    efcSumLeave('hideout');
    await new Promise((r) => setTimeout(r, 50));
    return { started, insert: ins[0], insertDist: +ins[1].toFixed(1), want, state: !!state.result, label, result: JSON.parse(localStorage.getItem('loya-result') || 'null') };
  }, [op, outcome]);
}

const a = await run('extracted');
console.log('extract', JSON.stringify(a));
if (!a.started) fails.push('loya:start did not start');
if (a.insert !== a.want || a.insertDist > 4) fails.push(`player not at the checkpoint operation's insert (${a.insert}, want ${a.want}, ${a.insertDist} m)`);
if (a.label !== 'Back to the island') fails.push('summary button not relabelled: ' + a.label);
if (!a.result || a.result.opId !== 'op-test' || a.result.outcome !== 'extracted' || !(a.result.xp >= 50)) fails.push('no extracted loya-result: ' + JSON.stringify(a.result));
const b = await run('killed');
console.log('killed', JSON.stringify(b));
if (!b.result || b.result.outcome !== 'killed' || b.result.items.length || b.result.carriedValue) fails.push('no killed loya-result: ' + JSON.stringify(b.result));
// rebel perks steady, mule, tough (rank 1): recoil down a third (as the perk's text says), sway down 15 %, 10 more backpack squares, 120 health and 45 s of bleed-out; a raid without an operation resets them
const c = await page.evaluate(async (op) => {
  // what one shot really climbs, hip fire, over every gun category (random spread fixed at its middle)
  const climb = () => Object.fromEntries(Object.keys(RECOIL.cat).map((cat) => {
    const rnd = Math.random; Math.random = () => 0.5;
    try { return [cat, recoilShot({ crouch: false, onGround: true }, { cat, recoil: { v: 0.02, h: 0.01 }, pattern: 'climb' }, 3, 0, 0)]; } finally { Math.random = rnd; }
  }));
  const ratio = (a, b) => Object.keys(b).flatMap((k) => [a[k].kv / b[k].kv, a[k].kh / b[k].kh]);
  const climb0 = climb();
  const base = { rec: RECOIL.cat.ar.mul, gain: EFC_VM_SWAY.look.gain, squares: efcCarrySquares(1) };
  localStorage.removeItem('loya-result');
  EFC.loya.op = { ...op, id: 'op-perks', rebel: { ...op.rebel, perks: { mule: 1 } } }; // as the bridge holds it: the backpack reads the rebel there
  efcCall('loya:start', { op: { ...op, id: 'op-perks', rebel: { ...op.rebel, perks: { slowmo: 0, steady: 1, mule: 1, tough: 1 } } }, rebel: { ...op.rebel, perks: { slowmo: 0, steady: 1, mule: 1, tough: 1 } } });
  LOCK.fallback = true; startMatch({});
  for (let i = 0; i < 10; i++) matchTick(1 / 30, false);
  const on = { perks: efcCall('loya:perks'), climb: ratio(climb(), climb0), rec: RECOIL.cat.ar.mul / base.rec, gain: EFC_VM_SWAY.look.gain / base.gain, bag: (EFC_CARRY.at = -1e9, efcCarrySquares()) - base.squares, kg: efcInvCap(efcInvNew()), hp: PL.ent.health, max: efcHealthMax(), bleed: efcCall('downed:state').bleed };
  // hurt and patched up: back to 120, not 100; the health bar hides again only when full
  PL.ent.health = 110; updateHud(0.016); on.hud = [$('hp').style.opacity, $('hpFill').style.transform]; PL.ent.health = PL.ent.maxHealth;
  efcRaidExtract(efcCall('map:data').extracts[0]);
  for (let i = 0; i < 60; i++) matchTick(1 / 30, false);
  efcSumLeave('hideout'); await new Promise((r) => setTimeout(r, 50));
  LOCK.fallback = true; startMatch({}); // a plain raid, no operation
  for (let i = 0; i < 10; i++) matchTick(1 / 30, false);
  const off = { climb: ratio(climb(), climb0), rec: RECOIL.cat.ar.mul / base.rec, bag: (EFC_CARRY.at = -1e9, efcCarrySquares()) - base.squares, hp: PL.ent.health, max: efcHealthMax(), bleed: efcCall('downed:state').bleed, perks: efcCall('loya:perks') };
  return { on, off };
}, op);
console.log('perks', JSON.stringify(c));
const near = (a, b) => Math.abs(a - b) < 0.01;
if (!near(c.on.rec, 2 / 3) || c.on.climb.length !== 10 || !c.on.climb.every((r) => near(r, 2 / 3))) fails.push('steady: recoil not cut by a third: ' + JSON.stringify(c.on));
if (!near(c.on.gain, 0.85)) fails.push('steady: sway not cut 15 %');
if (c.on.bag !== 10 || c.on.kg < 55) fails.push(`mule: not 10 more squares (${c.on.bag}, ${c.on.kg} kg)`);
if (c.on.hp !== 120 || c.on.max !== 120 || c.on.bleed !== 45) fails.push('tough: not 120 health and 45 s: ' + JSON.stringify(c.on));
if (c.on.hud[0] !== '1' || !c.on.hud[1].startsWith('scaleX(0.91')) fails.push('tough: health bar wrong at 110 of 120: ' + c.on.hud);
if (!near(c.off.rec, 1) || !c.off.climb.every((r) => near(r, 1)) || c.off.bag || c.off.hp !== 100 || c.off.max !== 100 || c.off.bleed !== 30 || c.off.perks.steady) fails.push('perks not reset in a plain raid: ' + JSON.stringify(c.off));
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 5));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-raid ok');
