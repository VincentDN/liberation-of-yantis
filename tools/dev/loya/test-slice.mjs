// The public slice mode (src/efc/90d-efc-loya-slice.js): ?slice=1 on the normal build shows the slice's title, no Campaign, Yantov districts
// and Simoun only, and keeps one rebel in 'loya-slice-v1' without touching the campaign's keys; without the flag nothing changes.
// SHOT=dir also writes screenshots. Headless and muted: node tools/dev/loya/test-slice.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';

const CAMPAIGN = JSON.stringify({ version: 1, band: { fighters: { player: { career: 120, wounded: false, perks: [] } } } });
const RESULT = JSON.stringify({ opId: 'quick-x', quick: true, raids: 1, rebel: 'player', xp: 40, xpBy: { player: 40 }, items: [] });
const init = `if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.clear();
  localStorage.setItem('dc_settings', '{"quality":"low","sv":7,"dynres":false,"eco":false,"map":"claudov","mode":"raid","difficulty":1}');
  localStorage.setItem('loya-campaign-v1', ${JSON.stringify(CAMPAIGN)}); localStorage.setItem('loya-result', ${JSON.stringify(RESULT)}); }`;
const SHOT = process.env.SHOT, W = +(process.env.W || 1280), H = +(process.env.H || 720);
const browser = await launchEfcBrowser(['--mute-audio']);
const menu = (page) => page.locator('#scr-main .mbtn:not(.hidden) b').allTextContents();
const cards = (page) => page.evaluate(() => EFC_RAID_PAGES.map().rows.map((r) => r.key));
const save = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('slice:loya-slice-v1')));
const shot = async (page, name) => { if (SHOT) await page.screenshot({ path: `${SHOT}/${name}.png` }); };
try {
  // the normal game
  let g = await openGame({ browser, w: W, h: H, noMap: true, init });
  assert.equal(await g.page.evaluate(() => EFC_SLICE), null);
  assert.equal((await menu(g.page))[0], 'Campaign');
  assert.match(await g.page.title(), /^Liberation of Yantis/);
  const normal = await cards(g.page);
  for (const id of ['claudov', 'sable', 'simoun', 'embruns']) assert.ok(normal.includes(id), id + ' in the normal game');
  assert.deepEqual(await g.page.evaluate(() => Object.keys(localStorage).filter((k) => /slice/.test(k))), [], 'the normal game makes no slice save');
  const tips = await g.page.evaluate(() => EFC_LOYA_TIPS.length); assert.ok(tips >= 12, 'the loading tips');
  assert.deepEqual(g.errors, []);
  await g.page.close();

  // the slice
  g = await openGame({ browser, w: W, h: H, noMap: true, init, hash: '?slice=1' });
  const { page, errors } = g; page.setDefaultTimeout(60000);
  const title = await page.evaluate(() => EFC_SLICE.title);
  assert.equal(title, 'Liberation of Yantis'); // the final title (Vincent, 22 Dec 2026)
  assert.equal(await page.title(), title);
  assert.equal(await page.locator('#loading .ld-title').textContent(), title);
  assert.equal(await page.locator('#scr-main .logo').getAttribute('aria-label'), title);
  const lines = await menu(page);
  assert.equal(lines[0], 'Quick raid');
  for (const l of ['Tutorial & Firing Range', 'Operator', 'Hideout', 'Settings']) assert.ok(lines.includes(l), l);
  assert.ok(await page.locator('#efcCreditsBtn').isVisible());
  assert.doesNotMatch(await page.locator('#scr-main').innerText(), /campaign|loya|claudov/i);
  assert.doesNotMatch(await page.locator('#efcMmRaid').textContent(), /campaign/i);
  const left = await page.evaluate(() => EFC_LOYA_TIPS); assert.ok(left.length >= 9 && left.length < tips, 'some tips, without the campaign ones');
  assert.deepEqual(left.filter((t) => /convoy|region by region|villages|friend is down|next fighter|stays theirs/i.test(t)), []);
  assert.doesNotMatch(await page.evaluate(() => efcLoyaClHtml()), /campaign|island|convoy|volunteer|garrison|counter-attack|Marezha|Oros|Lykos|Kastri|Elatos/i);
  assert.ok(await page.evaluate(() => EFC_LOYA_CHANGELOG.flatMap((d) => d.items).length > 50), 'the game\'s own changes are still listed');
  // the handbook and the tips say how the one ally of a slice raid takes orders, and nothing of the campaign
  const book = await page.evaluate(() => efcHbList().flatMap(([g, l]) => l.map((h) => g + ' ' + h.title + ' ' + h.text)).join('\n'));
  assert.match(book, /Orders/); assert.doesNotMatch(book, /campaign|island|\bthe band\b|convoy|volunteer/i); assert.ok(left.some((t) => /orders/.test(t)));
  await page.waitForTimeout(1500); await shot(page, 'menu');

  // only the districts and Simoun, whatever was chosen before; the free kit without the campaign's words
  const maps = await cards(page);
  assert.ok(maps.includes('embruns') && maps.includes('simoun'));
  assert.deepEqual(maps.filter((id) => ['claudov', 'outpost', 'convoy', 'roadblock', 'elatos', 'river', 'forest', 'village', 'range'].includes(id)), []);
  assert.ok(await page.evaluate(() => EFC_RAID_PAGES.map().rows.every((r) => r.key === 'simoun' || /^Yantov\b/.test(r.label) || mapById(r.key).yantov)));
  assert.ok(await page.evaluate(() => { EFC_UI.map = 'claudov'; const id = efcUiRaidMap().id, op = efcLoyaQuickOp(); EFC_UI.map = null; return id !== 'claudov' && op.map === id; }));
  await page.click('#efcMmRaid');
  await page.waitForFunction(() => UI.screen === 'raid');
  assert.doesNotMatch(await page.locator('#scr-raid').textContent(), /campaign/i);
  await page.waitForTimeout(800); await shot(page, 'quick-raid');
  if (SHOT) { await page.locator('#efcRaidList .lm-row, #efcRaidList button').first().click(); await page.waitForTimeout(1000); await shot(page, 'maps'); await page.evaluate(() => lmPop(EFC_UI.raidL)); }
  await page.evaluate(() => { EFC_UI.map = 'embruns'; });

  // its own stash and settings: the settings start as the normal game's, then go their own way; the stash is a new one
  const own = await page.evaluate(() => { const n = localStorage.getItem('dc_settings'), st = localStorage.getItem('efc_stash_v1');
    Settings.sens = 7.77; saveSettings(); efcCall('stash:setFreeKit', true);
    return { same: n === localStorage.getItem('dc_settings'), quality: Settings.quality, slice: JSON.parse(localStorage.getItem('slice:dc_settings')).sens,
      stash: st === localStorage.getItem('efc_stash_v1'), sliceStash: !!localStorage.getItem('slice:efc_stash_v1') }; });
  assert.deepEqual(own, { same: true, quality: 'low', slice: 7.77, stash: true, sliceStash: true });
  await page.evaluate(() => efcCall('stash:setFreeKit', false));
  assert.ok(await page.evaluate(() => !/LoYa/.test(JSON.stringify(EFC_FOX_TALK.topics)) && MAPS.find((m) => m.id === 'simoun').tag !== 'Dune sea'));

  // the slice's rebel on the operator screen
  assert.deepEqual((await save(page)).band.fighters.rebel, { career: 0, perks: [], wounded: false });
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

  // a reload keeps the level
  await page.evaluate(() => { PAGE_LEAVE.ok = true; });
  const boot = () => page.waitForFunction(() => typeof MATCH !== 'undefined' && MATCH.state === 'menu', null, { timeout: 300000, polling: 300 });
  await page.reload(); await boot();
  assert.equal(await page.evaluate(() => efcLoyaRoster()[0].level), 2);

  // perks: 5 kills made level 2, one point; it buys Steady hands on the operator screen, and the next raid has it
  await page.evaluate(() => { efcLoyaOpenQuick(null, { free: true }); });
  await page.waitForFunction(() => UI.screen === 'loyaop');
  assert.match(await page.locator('#efcLoCard').textContent(), /level 2.*170 \/ 250 XP.*Perk points1/);
  await page.click('#efcLoActs [data-lo="perks"]');
  const states = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-perk]')].map((b) => [b.dataset.perk, b.getAttribute('aria-disabled') !== 'true'])));
  assert.deepEqual(await states(), { slowmo: false, steady: true, mule: true, tough: true });
  assert.match(await page.locator('[data-perk="slowmo"]').textContent(), /Rank 1 of 3, 2 points/);
  // what each rank does, in the raid's own numbers
  const says = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-perk]')].map((b) => [b.dataset.perk, b.querySelector('small').textContent])));
  for (const [p, re] of [['steady', /^33% less recoil, 15% less sway\.$/], ['mule', /^10 more squares/], ['tough', /^120 health .* 15 seconds more/]]) assert.match(says[p], re);
  await page.click('[data-perk="slowmo"]', { force: true }); // too dear: nothing happens
  assert.deepEqual((await save(page)).band.fighters.rebel.perks, []);
  await page.waitForTimeout(1500); await shot(page, 'perks');
  await page.click('[data-perk="steady"]');
  assert.deepEqual((await save(page)).band.fighters.rebel.perks, ['steady']);
  assert.deepEqual(await states(), { slowmo: false, steady: false, mule: false, tough: false });
  assert.match(await page.locator('#efcLoCard').textContent(), /Perk points0/);
  assert.equal(await page.evaluate(() => { EFC_LOYA_RAID.test = true; $('efcLoActs').querySelector('[data-lo="done"]').click(); $('efcLoActs').querySelector('[data-lo="ready"]').click(); efcLoyaPerksApply();
    const r = efcCall('loya:perks').steady; EFC_LOYA_RAID.test = false; EFC_LOYA_RAID.op = null; EFC.loya.op = null; return r; }), 1);
  // slow-mo's first purchase gives rank 2, the second rank 3, and there is no third
  assert.deepEqual(await page.evaluate(() => { const f = { career: 2700, perks: [] }, out = [EFC_PERKS.perkRank(f, 'slowmo')];
    while (EFC_PERKS.canTakePerk(f, 'slowmo')) { EFC_PERKS.choosePerk(f, 'slowmo'); out.push(EFC_PERKS.perkRank(f, 'slowmo')); } return out; }), [1, 2, 3]);

  // a damaged save starts over instead of breaking the menu
  await page.evaluate(() => { localStorage.setItem('slice:loya-slice-v1', '{"band":7}'); PAGE_LEAVE.ok = true; });
  await page.reload(); await boot();
  assert.equal(await page.evaluate(() => efcLoyaRoster()[0].level), 1);
  assert.deepEqual(errors, []);
  console.log('slice mode: ok');
} finally { await browser.close(); }
