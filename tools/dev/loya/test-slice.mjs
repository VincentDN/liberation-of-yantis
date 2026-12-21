// The public slice mode (src/efc/90d-efc-loya-slice.js): ?slice=1 on the normal build shows the slice's title, no Campaign, Yantov districts
// and Simoun only, and keeps one rebel in 'loya-slice-v1' without touching the campaign's keys; without the flag nothing changes.
// SHOT=dir also writes screenshots. Headless and muted: node tools/dev/loya/test-slice.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';

const CAMPAIGN = JSON.stringify({ version: 1, band: { fighters: { player: { career: 120, wounded: false, perks: [] } } } });
const RESULT = JSON.stringify({ opId: 'quick-x', quick: true, raids: 1, rebel: 'player', xp: 40, xpBy: { player: 40 }, items: [] });
const init = `if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.clear();
  localStorage.setItem('loya-campaign-v1', ${JSON.stringify(CAMPAIGN)}); localStorage.setItem('loya-result', ${JSON.stringify(RESULT)}); }`;
const SHOT = process.env.SHOT, W = +(process.env.W || 1280), H = +(process.env.H || 720);
const browser = await launchEfcBrowser(['--mute-audio']);
const menu = (page) => page.locator('#scr-main .mbtn:not(.hidden) b').allTextContents();
const cards = (page) => page.evaluate(() => EFC_RAID_PAGES.map().rows.map((r) => r.key));
const save = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('loya-slice-v1')));
const shot = async (page, name) => { if (SHOT) await page.screenshot({ path: `${SHOT}/${name}.png` }); };
try {
  // the normal game
  let g = await openGame({ browser, w: W, h: H, noMap: true, init });
  assert.equal(await g.page.evaluate(() => EFC_SLICE), null);
  assert.equal((await menu(g.page))[0], 'Campaign');
  assert.match(await g.page.title(), /^Liberation of Yantis/);
  const normal = await cards(g.page);
  for (const id of ['claudov', 'sable', 'simoun', 'embruns']) assert.ok(normal.includes(id), id + ' in the normal game');
  assert.equal(await g.page.evaluate(() => localStorage.getItem('loya-slice-v1')), null, 'the normal game makes no slice save');
  assert.equal(await g.page.evaluate(() => EFC_LOYA_TIPS.length), 12);
  assert.deepEqual(g.errors, []);
  await g.page.close();

  // the slice
  g = await openGame({ browser, w: W, h: H, noMap: true, init, hash: '?slice=1' });
  const { page, errors } = g; page.setDefaultTimeout(120000);
  const title = await page.evaluate(() => EFC_SLICE.title);
  assert.equal(await page.title(), title);
  assert.equal(await page.locator('#loading .ld-title').textContent(), title);
  assert.equal(await page.locator('#scr-main .logo').getAttribute('aria-label'), title);
  const lines = await menu(page);
  assert.equal(lines[0], 'Quick raid');
  for (const l of ['Tutorial & Firing Range', 'Operator', 'Hideout', 'Settings']) assert.ok(lines.includes(l), l);
  assert.ok(await page.locator('#efcCreditsBtn').isVisible());
  assert.doesNotMatch(await page.locator('#scr-main').innerText(), /campaign|liberation|loya/i);
  assert.doesNotMatch(await page.locator('#efcMmRaid').textContent(), /campaign/i);
  assert.ok(await page.evaluate(() => EFC_LOYA_TIPS.length === 9 && !EFC_LOYA_TIPS.some((t) => /convoys|region by region|villages/.test(t))));
  assert.doesNotMatch(await page.evaluate(() => efcLoyaClHtml()), /campaign|island/i);
  await page.waitForTimeout(1500); await shot(page, 'menu');

  // only the districts and Simoun, whatever was chosen before; the free kit without the campaign's words
  const maps = await cards(page);
  assert.ok(maps.includes('embruns') && maps.includes('simoun'));
  assert.deepEqual(maps.filter((id) => ['claudov', 'sable', 'outpost', 'convoy', 'range'].includes(id)), []);
  assert.ok(await page.evaluate(() => EFC_RAID_PAGES.map().rows.every((r) => r.key === 'simoun' || /^Yantov\b/.test(r.label) || mapById(r.key).yantov)));
  assert.ok(await page.evaluate(() => { EFC_UI.map = 'claudov'; const id = efcUiRaidMap().id, op = efcLoyaQuickOp(); EFC_UI.map = null; return id !== 'claudov' && op.map === id; }));
  await page.click('#efcMmRaid');
  await page.waitForFunction(() => UI.screen === 'raid');
  assert.doesNotMatch(await page.locator('#scr-raid').textContent(), /campaign/i);
  await page.waitForTimeout(800); await shot(page, 'quick-raid');
  if (SHOT) { await page.locator('#efcRaidList .lm-row, #efcRaidList button').first().click(); await page.waitForTimeout(1000); await shot(page, 'maps'); await page.evaluate(() => lmPop(EFC_UI.raidL)); }
  await page.evaluate(() => { EFC_UI.map = 'embruns'; });

  // the title screen's logo is the slice's title as text
  assert.match(await page.locator('#scr-main .logo svg').innerHTML(), /<text/);

  // the slice's rebel on the operator screen
  assert.deepEqual((await save(page)).band.fighters.rebel, { career: 0, perks: ['slowmo'], wounded: false });
  await page.evaluate(() => $('efcRaidGo').click());
  await page.waitForFunction(() => UI.screen === 'loyaop');
  assert.match(await page.locator('#efcLoCard').textContent(), /Quick raid.*Yantov Harbour.*Rebel, level 1/);
  await page.waitForTimeout(3000); await shot(page, 'operator');

  // Ready up: a real raid on the district
  await page.click('#efcLoActs [data-lo="ready"]');
  await page.waitForFunction(() => MATCH.state === 'playing', null, { timeout: 400000, polling: 500 });
  assert.deepEqual(await page.evaluate(() => [MAPL.id, MATCH.mode, efcCall('loya:perkRank', 'slowmo')]), ['embruns', 'raid', 1]);

  // out with 5 kills: the level-up screen, then the XP in the slice's save and nothing in the campaign's
  await page.evaluate(() => efcEmit('raid:over', { result: 'extracted', kills: 5, value: 4000, items: [{ id: 'pack_s' }] }));
  const plan = await page.evaluate(() => EFC_LVL.plan);
  assert.deepEqual([plan.before, plan.after], [0, 170]);
  await page.evaluate(() => { efcLoyaFinishNow(); });
  assert.equal((await save(page)).band.fighters.rebel.career, 170);
  assert.equal(await page.evaluate(() => efcLoyaRoster()[0].level), 2);
  assert.ok(await page.evaluate(() => { EFC_CARRY.at = -1e9; return efcCarryLevel() === 2 && efcCarrySquares() > 45; }));
  assert.equal(await page.evaluate(() => localStorage.getItem('loya-campaign-v1')), CAMPAIGN);
  assert.equal(await page.evaluate(() => localStorage.getItem('loya-result')), RESULT);
  await page.evaluate(() => EFC.loya.toIsland('')); await page.waitForTimeout(500);
  assert.doesNotMatch(page.url(), /island\.html/);

  // a reload keeps the level; a damaged save starts over instead of breaking the menu
  await page.evaluate(() => { PAGE_LEAVE.ok = true; });
  const boot = () => page.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'menu', null, { timeout: 300000, polling: 300 });
  await page.reload(); await boot();
  assert.equal(await page.evaluate(() => efcLoyaRoster()[0].level), 2);
  await page.evaluate(() => { localStorage.setItem('loya-slice-v1', '{"band":7}'); PAGE_LEAVE.ok = true; });
  await page.reload(); await boot();
  assert.equal(await page.evaluate(() => efcLoyaRoster()[0].level), 1);
  assert.deepEqual(errors, []);
  console.log('slice mode: ok');
} finally { await browser.close(); }
