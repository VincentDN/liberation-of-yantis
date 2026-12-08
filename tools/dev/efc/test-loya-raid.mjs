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
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 5));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-raid ok');
