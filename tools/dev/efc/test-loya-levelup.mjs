// LoYa extract result and level-up (ROADMAP S30): a campaign operation's summary shows the raid's stats, leaving it opens the level-up
// screen (rows, then the level bar from the XP before the raid, a level crossed), Escape skips the fill, Continue goes on and the result
// is written as before. A Quick raid counts the island's not-yet-booked quick XP. SHOT=dir writes mid-fill and end screenshots.
// Headless and muted: node tools/dev/efc/test-loya-levelup.mjs
import assert from 'node:assert/strict';
import path from 'node:path';
import { openGame, launchEfcBrowser } from './harness.mjs';

const CAMPAIGN = { version: 1, id: 'c1', world: { clock: { day: 10 } }, band: { fighters: { mila: { class: 'marksman', xp: 0, wounded: false, career: 90, homeName: 'Vrisi', joined: 1 } } } };
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1280, h: 720, noMap: true,
  init: `localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(CAMPAIGN))}); localStorage.removeItem('loya-result');` });
page.setDefaultTimeout(90000);
const shot = process.env.SHOT;
try {
  // a campaign operation, extracted with 3 kills and 4000 of loot: 60 + 50 + 20 = 130 XP, 90 -> 220 = level 1 -> 2
  await page.evaluate(() => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; EFC_LVL.force = true;
    const op = { id: 'op-lvl', op: 'depot', map: 'claudov', seed: 7, rebel: { id: 'mila', name: 'Mila', level: 1, perks: {}, home: 'Vrisi', days: 271 } };
    EFC.loya.op = op; efcCall('loya:start', { op, rebel: op.rebel });
    PL.shots = 20; PL.hits = 9; PL.hsKills = 2;
    efcEmit('raid:over', { result: 'extracted', kills: 3, time: 600, extract: 'North gate', value: 4000, items: [{ id: 'pack_s' }] });
  });
  const stats = await page.locator('#efcSumStats').textContent();
  for (const s of ['Enemies killed3', 'Headshots2', 'Accuracy45 %', 'XP earned+130']) assert.ok(stats.includes(s), 'summary stat ' + s + ' in ' + stats);
  // hook 3: who went, from the operation's home and days
  assert.equal(await page.locator('#efcSumWho').textContent(), 'Mila, of Vrisi. Three seasons with the band.');
  // hook 11: what was taken back, without the kit he went in with
  assert.equal(await page.locator('#efcSumTaken').textContent(), '1 pack taken back for the band.');
  const taken = await page.evaluate(() => {
    const keep = EFC_LOYA_RAID.result, S = { items: [{ id: 'x' }] };
    const say = (items, outcome = 'extracted') => { EFC_LOYA_RAID.result = { ...keep, outcome, items }; return efcLvlTakenLine(S); };
    const out = [say(['w_ak47', 'w_ak47', 'w_ak47']), say(['w_ak47', 'w_mp5', 'armor_t1', 'ammo_rifle', 'med_kit', 'loot_coil', 'loot_board']), say(['loot_coil']), say([]), say([], 'killed')];
    EFC_LOYA_RAID.result = keep; return out;
  });
  assert.deepEqual(taken, ['3 rifles taken back for the band.', '2 guns, 1 armour vest, ammunition, medicine and 2 other things taken back for the band.',
    '1 thing taken back for the band.', 'Nothing taken back this time.', '']);
  if (shot) await page.screenshot({ path: path.join(shot, 'summary.png') });

  await page.click('#efcSumAgain');
  assert.equal(await page.evaluate(() => efcCall('loya:levelup').open), true, 'level-up screen open');
  assert.equal(await page.locator('#efcSum').isHidden(), true);
  assert.equal(await page.locator('#efcLvlName').textContent(), 'Mila');
  assert.deepEqual(await page.locator('.efc-lvl-row span').allTextContents(), ['Enemies killed', 'Extracted', 'Taken back']);
  assert.equal(await page.evaluate(() => localStorage.getItem('loya-result')), null, 'no result before Continue');
  await page.waitForTimeout(1400);
  if (shot) await page.screenshot({ path: path.join(shot, 'levelup-mid.png') });
  await page.waitForFunction(() => !efcCall('loya:levelup').busy, null, { timeout: 10000 });
  assert.equal(await page.locator('#efcLvlBadge').textContent(), '2');
  assert.equal(await page.locator('#efcLvlUp').textContent(), 'Level 2');
  assert.equal(await page.locator('#efcLvlNext').textContent(), '120 / 150 XP to level 3');
  assert.equal(await page.locator('#efcLvlGain').textContent(), '+130 XP');
  assert.deepEqual(await page.locator('.efc-lvl-row b').allTextContents(), ['+60', '+50', '+20']);
  if (shot) await page.screenshot({ path: path.join(shot, 'levelup-end.png') });
  await page.click('#efcLvlGo');
  assert.equal(await page.locator('#efcLvl').isHidden(), true);
  const r = await page.evaluate(() => JSON.parse(localStorage.getItem('loya-result')));
  assert.equal(r.opId, 'op-lvl'); assert.equal(r.xp, 130); assert.equal(r.outcome, 'extracted');

  // a Quick raid with 40 quick XP still waiting for the island: before = 90 + 40; Escape skips the fill, a second Escape goes on
  await page.evaluate(() => {
    localStorage.setItem('loya-result', JSON.stringify({ opId: 'quick-a', quick: true, raids: 1, extracted: 0, rebel: 'mila', kills: 2, xp: 40, items: [] }));
    const op = { id: 'quick-b', op: 'raid', map: 'claudov', quick: true, free: true, seed: 1, rebel: { id: 'mila', name: 'Mila', level: 1, perks: {} } };
    EFC.loya.op = op; efcCall('loya:start', { op, rebel: op.rebel });
    efcEmit('raid:over', { result: 'dead', kills: 1, time: 100, value: 0, items: [] });
  });
  assert.equal(await page.locator('#efcSumWho').textContent(), 'Mila, of Vrisi. Nine days with the band.', 'a Quick raid reads the save');
  await page.keyboard.press('Escape');
  const q = await page.evaluate(() => efcCall('loya:levelup'));
  assert.equal(q.open, true); assert.equal(q.plan.before, 130); assert.equal(q.plan.gain, 20);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => efcCall('loya:levelup').busy), false, 'Escape skips the fill');
  assert.equal(await page.locator('#efcLvlNext').textContent(), '50 / 150 XP to level 3');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => efcCall('loya:levelup').open), false);
  const r2 = await page.evaluate(() => JSON.parse(localStorage.getItem('loya-result')));
  assert.deepEqual([r2.raids, r2.xp], [2, 60]);

  // no campaign fighter: no level-up screen, the summary leaves at once
  await page.evaluate(() => {
    const op = { id: 'quick-c', op: 'raid', map: 'claudov', quick: true, seed: 1, rebel: { id: 'quick', name: 'Rebel', level: 1, perks: {} } };
    EFC.loya.op = op; efcCall('loya:start', { op, rebel: op.rebel });
    efcEmit('raid:over', { result: 'extracted', kills: 0, time: 100, value: 0, items: [] });
  });
  assert.equal(await page.locator('#efcSumWho').isHidden(), true, 'nobody from the campaign: no line');
  await page.click('#efcSumHide');
  assert.equal(await page.evaluate(() => efcCall('loya:levelup').open), false);
  assert.equal(await page.locator('#efcSum').isHidden(), true);
  assert.deepEqual(errors, []);
  console.log('loya level-up: ok');
} finally { await browser.close(); }
