// Body recovery (BD-28): first solo death offers "Recovery raid"; it respawns far from the body with the free kit, timer floor 10 min,
// killed Wardens stay dead, two extra squads of three patrol the body, the body can be looted; a second death ends the raid.
import { openGame } from './harness.mjs';

const fails = [];
const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
const op = { id: 'op-rec', region: 'oros', op: 'ambush', map: 'claudov', night: false, seed: 7, rebel: { id: 'r1', name: 'Mira', perks: {} } };
const r = await page.evaluate(async (op) => {
  EFC.loya.test = true; EFC_LOYA_RAID.test = true;
  localStorage.removeItem('loya-result');
  efcCall('loya:start', { op, rebel: op.rebel });
  LOCK.fallback = true; startMatch({});
  for (let i = 0; i < 30; i++) matchTick(1 / 30, false);
  const out = {};
  const bots = efcWardenBots();
  out.offBots = bots.filter((b) => b.efcOff).length;
  // kill one Warden, then die with a carried weapon
  const victim = bots.find((b) => b.alive && !b.efcOff);
  victim.health = 0; victim.alive = false; victim.deaths = (victim.deaths || 0) + 1; efcEmit('died', victim, PL.ent);
  MATCH.timeLeft = 200;
  const carried = (efcCall('inv:all', EFC.inv) || []).map((it) => it.id);
  PL.ent.pos.x += 3; PL.ent.health = 0; PL.ent.alive = false; efcEmit('died', PL.ent, null);
  for (let i = 0; i < 150 && !EFC_RAID.overSent; i++) matchTick(1 / 30, false);
  out.label = $('efcSumAgain').textContent; out.tip = $('efcSumAgain').title;
  out.resultBefore = !!EFC_LOYA_RAID.result;
  const elapsed = efcRaidTime(), mark = () => { const m = $('efcBodyMark'); return m && m.style.display !== 'none' ? m.textContent : ''; };
  $('efcSumAgain').click();
  out.state = EFC_RAID.state; out.alive = PL.ent.alive; out.sumHidden = $('efcSum').classList.contains('hidden');
  out.resultAfter = EFC_LOYA_RAID.result; out.left = MATCH.timeLeft; out.elapsedKept = Math.abs(efcRaidTime() - elapsed) < 0.5;
  const rs = efcCall('recovery:state');
  out.dist = Math.hypot(PL.ent.pos.x - rs.body.x, PL.ent.pos.z - rs.body.z);
  out.kit = (efcCall('inv:all', EFC.inv) || []).map((it) => it.id);
  out.squads = rs.squads.map((q) => q.length);
  const sq = efcWardenBots().filter((b) => b.efcRecovery && b.alive);
  out.squadDist = sq.map((b) => Math.round(Math.hypot(b.pos.x - rs.body.x, b.pos.z - rs.body.z)));
  out.carried = carried;
  // victim stays dead through a long wait
  for (let i = 0; i < 30 * 40; i++) matchTick(1 / 30, false);
  out.victimAlive = victim.alive; out.mark = mark(); out.marks = [0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a) => { const el = document.createElement('div'), b = rs.body; // (the camera turns only with a picture: turned here) ahead, left, behind, right of the body
    camera.position.set(b.x, b.y + 1, b.z + 20); camera.rotation.set(0, a, 0, 'YXZ'); camera.updateMatrixWorld(true); efcEdgeMark(el, { x: b.x, y: b.y + 1, z: b.z }, 'B'); return el.textContent; });
  // the body is still there: walk to it and take the first item
  const body = efcCall('world:list').find((c) => c.kind === 'body' && Math.hypot(c.x - rs.body.x, c.z - rs.body.z) < 2);
  out.bodyItems = body ? body.items.map((it) => it.id) : null;
  if (body && PL.ent.alive) { PL.ent.pos.set(body.x + 0.5, body.y, body.z); const n0 = (efcCall('inv:all', EFC.inv) || []).length; out.took = efcCall('world:take', body.id, 0); for (let i = 0; i < 5; i++) matchTick(1 / 30, false); out.gained = (efcCall('inv:all', EFC.inv) || []).length - n0; }
  out.uirOn = EFC_UIR.on;
  // second death ends the raid
  if (PL.ent.alive) { PL.ent.health = 0; PL.ent.alive = false; efcEmit('died', PL.ent, null); }
  for (let i = 0; i < 150 && !EFC_LOYA_RAID.result; i++) matchTick(1 / 30, false);
  out.label2 = $('efcSumAgain').textContent; out.recoverable2 = efcCall('raid:recoverable');
  efcSumLeave('hideout');
  await new Promise((res) => setTimeout(res, 50));
  out.result = JSON.parse(localStorage.getItem('loya-result') || 'null');
  return out;
}, op);
console.log(JSON.stringify(r));
if (r.label !== 'Recovery raid' || !/loot your body/.test(r.tip)) fails.push('no recovery offer on the summary: ' + r.label);
if (r.state !== 'live' || !r.alive || !r.sumHidden) fails.push('recovery did not put the player back in');
if (r.resultAfter) fails.push('result kept after recovery');
if (r.left < 599 || !r.elapsedKept) fails.push('timer floor wrong: ' + r.left);
if (!/Your body \d+ m/.test(r.mark) || r.marks[0] !== 'B' || r.marks[1] !== 'B ›' || !/^‹ B$|^B ›$/.test(r.marks[2]) || r.marks[3] !== '‹ B') fails.push('the body has no mark all round: ' + [r.mark, ...r.marks]);
if (r.dist < 100) fails.push('respawned too close to the body: ' + r.dist.toFixed(0));
if (!r.kit.includes('w_mosin')) fails.push('no free kit: ' + r.kit);
if (r.squads.length !== 2 || r.squads.some((n) => n !== 3)) fails.push('recovery squads: ' + JSON.stringify(r.squads));
if (!r.bodyItems || !r.bodyItems.includes('w_ak47')) fails.push('body missing or empty: ' + JSON.stringify(r.bodyItems));
if (!r.took || !(r.gained > 0)) fails.push('could not loot the body: ' + JSON.stringify([r.took, r.gained]));
if (r.victimAlive) fails.push('a Warden killed before the death came back');
if (!r.uirOn) fails.push('loot prompts still off');
if (r.label2 === 'Recovery raid' || r.recoverable2) fails.push('second death offered another recovery');
if (!r.result || r.result.outcome !== 'killed') fails.push('second death did not end the operation: ' + JSON.stringify(r.result));
await browser.close();
if (errors.length) fails.push(...errors.slice(0, 5));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('test-loya-recovery ok');
