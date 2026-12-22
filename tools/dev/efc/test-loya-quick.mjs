// LoYa Quick raid (Vincent 11 Dec): the title line's tooltip, a free-loadout raid, and its result handed to the island as a quick result
// (docs/loya/BRIDGE.md): the Raid screen shows the free kit with no loadout choice, the operator screen wears the free kit with no Edit
// loadout, the raid takes the free kit and puts the stored choice back, and quick results add up in 'loya-result' without touching a
// campaign operation's result. Every Quick raid counts for the Lead rebel (22 Dec): wounded, dead without a kill, or "Raid again". Headless and muted: node tools/dev/efc/test-loya-quick.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';

const CAMPAIGN = { version: 1, id: 'c1', band: { fighters: {
  mila: { class: 'marksman', xp: 0, wounded: true, career: 900 },
  player: { class: 'insurgent', xp: 0, wounded: false, career: 120, perks: ['steady'] },
} } };
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1280, h: 720, noMap: true,
  init: `localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(CAMPAIGN))}); localStorage.removeItem('loya-result');` });
page.setDefaultTimeout(90000);
try {
  // the title line: Vincent's tooltip text with a clock icon
  const tip = await page.locator('#efcMmRaid span').first();
  assert.match(await tip.textContent(), /^\( 20min\) Play a quick solo raid with a free loadout\. Any items you extract will be given to your campaign faction stash and count towards your campaign progress$/);
  assert.equal(await page.locator('#efcMmRaid span svg').count(), 1);

  // the Raid screen: the free kit, no loadout choice
  await page.evaluate(() => efcCall('stash:setFreeKit', false));
  await page.click('#efcMmRaid');
  await page.waitForFunction(() => UI.screen === 'raid');
  assert.equal(await page.locator('#scr-raid h2').first().textContent(), 'Quick raid');
  const raidText = await page.locator('#scr-raid').textContent();
  assert.match(raidText, /Free loadout/);
  assert.match(raidText, /20 min solo raid with a free loadout/);
  assert.doesNotMatch(raidText, /Your loadout/);

  // Go: the operator screen on a free quick op, the campaign's first fit rebel
  await page.click('#efcRaidGo');
  await page.waitForFunction(() => UI.screen === 'loyaop');
  const op = await page.evaluate(() => EFC.loya.op);
  assert.equal(op.quick, true); assert.equal(op.free, true);
  assert.deepEqual([op.rebel.id, op.rebel.name, op.rebel.level, op.rebel.perks.steady], ['player', 'Lead rebel', 2, 1]);
  assert.match(await page.locator('#efcLoCard').textContent(), /Lead rebel, level 2.*Free: Mosin-Nagant and 30 rounds/);
  assert.deepEqual(await page.locator('#efcLoActs .efc-lo-btn b').allTextContents(), ['Ready up', 'Edit rebel', 'Back']);
  assert.equal(await page.locator('#scr-loyaop .efc-lo-right h3').textContent(), 'Free loadout');
  assert.match(await page.locator('#efcLoKit').textContent(), /Mosin-Nagant/);

  // Ready up (no real launch): this raid takes the free kit; once over, the stored choice is back and the quick result is written
  await page.evaluate(() => { EFC_LOYA_RAID.test = true; });
  await page.click('#efcLoActs [data-lo="ready"]');
  assert.equal(await page.evaluate(() => efcCall('stash:get').freeKit), true);
  const S = { result: 'extracted', kills: 2, value: 4000, items: [{ id: 'pack_s' }, { id: 'armor_t1' }] };
  await page.evaluate((S) => { efcEmit('raid:over', S); efcLoyaFinishNow(); }, S);
  assert.equal(await page.evaluate(() => efcCall('stash:get').freeKit), false);
  let r = await page.evaluate(() => JSON.parse(localStorage.getItem('loya-result')));
  assert.equal(r.quick, true); assert.equal(r.rebel, 'player'); assert.equal(r.raids, 1); assert.equal(r.extracted, 1);
  assert.equal(r.xp, 2 * 20 + 50 + 20); assert.equal(r.carriedValue, 4000); assert.deepEqual(r.items, ['pack_s', 'armor_t1']);
  assert.equal(await page.evaluate(() => location.pathname.endsWith('island.html')), false, 'a quick raid stays on the game page');

  // a second quick raid adds up
  await page.evaluate(() => { const op = efcLoyaOpenQuick(null, { free: true }); efcCall('loya:start', { op, rebel: op.rebel }); });
  await page.evaluate(() => { efcEmit('raid:over', { result: 'dead', kills: 1, value: 0, items: [] }); efcLoyaFinishNow(); });
  r = await page.evaluate(() => JSON.parse(localStorage.getItem('loya-result')));
  assert.deepEqual([r.raids, r.extracted, r.kills, r.xp, r.items.length, r.outcome], [2, 1, 3, 110 + 20, 2, 'killed']);
  assert.deepEqual(r.xpBy, { player: 130 });

  // quick raids by two different rebels keep each rebel's XP in xpBy
  await page.evaluate(() => {
    localStorage.removeItem('loya-result');
    const op1 = { id: 'quick-m', op: 'raid', map: 'claudov', quick: true, free: true, rebel: { id: 'mila', name: 'Mila', perks: {} } };
    EFC.loya.op = op1; efcCall('loya:start', { op: op1, rebel: op1.rebel });
    efcEmit('raid:over', { result: 'dead', kills: 1, value: 0, items: [] }); efcLoyaFinishNow(); // 20 XP -> mila
    const op2 = { id: 'quick-p', op: 'raid', map: 'claudov', quick: true, free: true, rebel: { id: 'player', name: 'Lead rebel', perks: {} } };
    EFC.loya.op = op2; efcCall('loya:start', { op: op2, rebel: op2.rebel });
    efcEmit('raid:over', { result: 'extracted', kills: 0, value: 0, items: [] }); efcLoyaFinishNow(); // 50 XP -> player
  });
  r = await page.evaluate(() => JSON.parse(localStorage.getItem('loya-result')));
  assert.deepEqual([r.raids, r.rebel, r.xp], [2, 'player', 50]);
  assert.deepEqual(r.xpBy, { mila: 20, player: 50 });

  // a campaign operation's result waiting for the island is never overwritten by a quick raid, and carries the quick raids' XP (S74)
  await page.evaluate(() => localStorage.setItem('loya-result', JSON.stringify({ opId: 'op-9', outcome: 'extracted', kills: 4, xp: 200, items: [] })));
  await page.evaluate(() => { const op = efcLoyaOpenQuick(null, { free: true }); efcCall('loya:start', { op, rebel: op.rebel }); });
  await page.evaluate(() => { efcEmit('raid:over', { result: 'extracted', kills: 0, value: 10, items: [] }); efcLoyaFinishNow(); });
  r = await page.evaluate(() => JSON.parse(localStorage.getItem('loya-result')));
  assert.deepEqual([r.opId, r.quick, r.kills, r.xp], ['op-9', undefined, 4, 200]);
  const firstXp = r.quickRaids.xp;
  assert.ok(firstXp >= 50); assert.deepEqual([r.quickRaids.quick, r.quickRaids.raids, r.quickRaids.xpBy], [true, 1, { player: firstXp }]);
  // a second one adds up inside it; the level-up screen counts what waits
  await page.evaluate(() => { const op = efcLoyaOpenQuick(null, { free: true }); efcCall('loya:start', { op, rebel: op.rebel }); });
  await page.evaluate(() => { efcEmit('raid:over', { result: 'dead', kills: 1, value: 0, items: [] }); });
  assert.equal(await page.evaluate(() => efcLvlPlan().before - (efcLoyaRead('loya-campaign-v1').band.fighters.player.career || 0)), firstXp);
  await page.evaluate(() => efcLoyaFinishNow());
  r = await page.evaluate(() => JSON.parse(localStorage.getItem('loya-result')));
  assert.deepEqual([r.opId, r.xp, r.quickRaids.raids, r.quickRaids.xpBy], ['op-9', 200, 2, { player: firstXp + 20 }]);
  // an operation that ends while quick raids wait takes them along
  r = await page.evaluate((q) => { localStorage.setItem('loya-result', JSON.stringify(q)); EFC.loya.test = true;
    EFC.loya.op = { id: 'op-11', op: 'depot', map: 'claudov', rebel: { id: 'player' } };
    EFC.loya.finish({ opId: 'op-11', outcome: 'extracted', kills: 1, xp: 70 }); return JSON.parse(localStorage.getItem('loya-result')); }, r.quickRaids);
  assert.deepEqual([r.opId, r.xp, r.quickRaids.raids, r.quickRaids.xpBy], ['op-11', 70, 2, { player: firstXp + 20 }]);

  // a campaign operation takes the player's own loadout (what its operator screen shows)
  await page.evaluate(() => { efcCall('stash:setFreeKit', true); EFC.loya.op = { id: 'op-10', op: 'depot', map: 'claudov', rebel: { id: 'player' } };
    efcCall('loya:start', { op: EFC.loya.op }); });
  assert.equal(await page.evaluate(() => efcCall('stash:get').freeKit), false);
  await page.evaluate(() => efcEmit('raid:over', { result: 'dead', kills: 0, value: 0, items: [] }));
  assert.equal(await page.evaluate(() => efcCall('stash:get').freeKit), true);

  // 22 Dec: it always counts. Lead rebel wounded, dead without a kill: 10 XP for him, the level-up screen shows, "Raid again" is a new Quick raid
  const again = await page.evaluate(() => {
    const K = 'loya-campaign-v1', c = JSON.parse(localStorage.getItem(K)); c.band.fighters.player.wounded = true; c.band.fighters.player.career = 95;
    localStorage.setItem(K, JSON.stringify(c)); localStorage.removeItem('loya-result'); EFC.loya.op = null;
    EFC_LVL.force = true; efcCall('stash:setFreeKit', false);
    const op = efcLoyaOpenQuick('simoun', { free: true }), out = { rebel: op.rebel.id, level: op.rebel.level };
    efcCall('loya:start', { op, rebel: op.rebel });
    efcEmit('raid:over', { result: 'dead', kills: 0, value: 0, items: [] });
    $('efcSumAgain').click();
    out.open = efcCall('loya:levelup').open; out.rows = efcCall('loya:levelup').plan.rows.map((w) => [w.label, w.xp]);
    efcLvlSkip(); $('efcLvlGo').click();
    out.result = JSON.parse(localStorage.getItem('loya-result'));
    const L = EFC_LOYA_RAID, o = L.op; out.next = o && { quick: o.quick, free: o.free, map: o.map, fresh: o.id !== op.id, rebel: o.rebel.id, level: o.rebel.level };
    out.kit = efcCall('stash:get').freeKit;
    efcEmit('raid:over', { result: 'mia', kills: 0, value: 0, items: [] }); $('efcSumHide').click(); efcLvlSkip(); $('efcLvlGo').click();
    out.two = JSON.parse(localStorage.getItem('loya-result')); out.kitAfter = efcCall('stash:get').freeKit;
    return out;
  });
  assert.deepEqual([again.rebel, again.level, again.open, again.rows], ['player', 1, true, [['Went in', 10]]]);
  assert.deepEqual([again.result.xp, again.result.xpBy], [10, { player: 10 }]);
  assert.deepEqual(again.next, { quick: true, free: true, map: 'simoun', fresh: true, rebel: 'player', level: 2 }, 'the XP the island has not booked yet counts in the level');
  assert.equal(again.kit, true); assert.equal(again.kitAfter, false);
  assert.deepEqual([again.two.raids, again.two.xpBy], [2, { player: 20 }]);
  // before any campaign the XP waits for its Lead rebel
  const first = await page.evaluate(() => {
    localStorage.removeItem('loya-campaign-v1'); localStorage.removeItem('loya-result');
    const op = efcLoyaOpenQuick('simoun', { free: true }); efcCall('loya:start', { op, rebel: op.rebel });
    efcEmit('raid:over', { result: 'extracted', kills: 1, value: 0, items: [] });
    const plan = efcLvlPlan(); efcLoyaFinishNow();
    return { who: op.rebel, before: plan.before, gain: plan.gain, by: JSON.parse(localStorage.getItem('loya-result')).xpBy };
  });
  assert.deepEqual([first.who.id, first.who.name, first.who.level, first.before, first.gain, first.by], ['player', 'Lead rebel', 1, 0, 70, { player: 70 }]);
  assert.deepEqual(errors, []);
  console.log('loya quick raid: ok');
} finally { await browser.close(); }
