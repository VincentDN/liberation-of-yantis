// Village trade, talk, and recruiting (G42): verifies barter math and guards, shut/occupied/camp notices,
// persuasion rolls (both success and failure), and the band roster limit on the island page.
// Note: island/shared/campaign/dialogue.js hashes campaign seed + settlement:week:topic deterministically rather than
// calling Math.random(), so Check 4 selects one winning seed and one losing seed via persuasion() in Node and tests both on the page.
// Usage: python3 build.py; node tools/dev/island/test-village-services.mjs [dist]   Headless and muted.
import './pp.mjs';
import assert from 'node:assert/strict';
import path from 'node:path';
import {createRequire} from 'node:module';
import {KEY} from './island-saves.mjs';
import {serve} from '../efc/loya-screens-lib.mjs';

const {newCampaign} = await import('pp/shared/campaign/state.js');
const {SETTLEMENTS, byId} = await import('pp/map/island.js');
const {barterQuote, barter, recruit, villageStock, ROSTER_LIMIT} = await import('pp/shared/campaign/village.js');
const {persuasion} = await import('pp/shared/campaign/dialogue.js');
const {provisions} = await import('pp/shared/campaign/territory.js');
const {GEAR} = await import('pp/band/troops.js');

const lithia = byId('lithia');
const myrtia = byId('myrtia');
const camp = SETTLEMENTS.find(s => s.kind === 'camp');
const medLabel = GEAR.medkit.label;
const akLabel = GEAR.ak74m.label;

function makeAt(place, {seed = 5, stash = {}, fighters = null} = {}) {
  const c = newCampaign({id: `g42-${seed}`, seed});
  c.world.openingSeen = true;
  c.world.clock.speed = 0;
  c.world.party = {x: place.x, z: place.z, route: null};
  c.stash = {...stash};
  if (fighters !== null) {
    let i = 1;
    while (Object.keys(c.band.fighters).length < fighters) {
      const id = `extra-${i++}`;
      c.band.fighters[id] = {class: 'volunteer', xp: 0, wounded: false, healIn: 0, kit: null, home: 'lithia', joined: 1};
    }
  }
  return c;
}

// 1. Node below-zero, over-limit, non-integer, and empty-take guards leave stash and village stock unchanged.
{
  const c = makeAt(lithia, {stash: {ak74m: 1, vest: 1}});
  const stock = villageStock(c, lithia);
  const stashBefore = JSON.stringify(c.stash);
  const stockBefore = JSON.stringify(stock);
  const badSelections = [
    {offer: {vest: -1}, take: {medkit: 1}},
    {offer: {ak74m: 1}, take: {medkit: -1}},
    {offer: {vest: 2}, take: {medkit: 1}},
    {offer: {ak74m: 1}, take: {medkit: stock.medkit + 1}},
    {offer: {vest: 0.5}, take: {medkit: 1}},
    {offer: {ak74m: 1}, take: {}},
  ];
  for (const sel of badSelections) {
    assert.throws(() => barterQuote(c, lithia, sel), JSON.stringify(sel));
    assert.throws(() => barter(c, lithia, sel), JSON.stringify(sel));
  }
  assert.equal(JSON.stringify(c.stash), stashBefore, 'rejected barter leaves stash unchanged');
  assert.equal(JSON.stringify(stock), stockBefore, 'rejected barter leaves village stock unchanged');
}

// Find one winning seed and one losing seed for barter persuasion at lithia (free village: +3 modifier, target 12).
let winSeed = null,
  loseSeed = null;
for (let s = 1; s <= 500 && (winSeed === null || loseSeed === null); s++) {
  const r = persuasion(makeAt(lithia, {seed: s}), lithia, 'barter');
  if (r.success && winSeed === null) winSeed = s;
  if (!r.success && loseSeed === null) loseSeed = s;
}
assert.ok(winSeed !== null && loseSeed !== null, 'found both winning and losing deterministic persuasion seeds');

// Node check for roster limit error message.
{
  const full = makeAt(lithia, {fighters: ROSTER_LIMIT});
  Object.assign(provisions(full, lithia), {recruits: 3, food: 3});
  assert.throws(() => recruit(full, lithia), new RegExp(`${ROSTER_LIMIT} fighters`));
}

const {chromium} = createRequire(import.meta.url)('playwright');
const srv = await serve(path.resolve(process.argv[2] || 'dist'));
const browser = await chromium.launch({
  executablePath: process.env.EFC_CHROMIUM || undefined,
  args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const errs = [];

async function openSave(save) {
  const page = await browser.newPage({viewport: {width: 1280, height: 720}, reducedMotion: 'reduce'});
  page.setDefaultTimeout(90000);
  page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(
    ([k, v]) => {
      if (!sessionStorage.getItem('in')) {
        sessionStorage.setItem('in', '1');
        localStorage.setItem(k, v);
      }
    },
    [KEY, JSON.stringify(save)],
  );
  await page.goto(`${srv.url}/island.html`);
  await page.waitForFunction(() => window.PARP_MAP?.ready && document.querySelector('#loading').hidden, null, {timeout: 90000});
  return page;
}
const readSave = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);

try {
  // 2. Trade on the page: preview updates, button stays off until affordable or when invalid, stash and stock move by exact amounts.
  {
    const save = makeAt(lithia, {stash: {ak74m: 2, vest: 2, medkit: 1}});
    villageStock(save, lithia); // persist weekly stock so before-trade localStorage includes market.stock
    const page = await openSave(save);
    await page.keyboard.press('p');
    await page.waitForSelector('#village-services');
    assert.equal(await page.isDisabled('#village-barter'), true);
    assert.equal(await page.textContent('#barter-preview'), 'Choose supplies and items to offer.');

    const takeInput = page.locator(`input[aria-label="Receive ${medLabel}"]`);
    const offerInput = page.locator(`input[aria-label="Offer ${akLabel}"]`);
    await takeInput.fill('1');
    assert.match(await page.textContent('#barter-preview'), /Offer value 0; supplies value \d+\. Offer more items\./);
    assert.equal(await page.isDisabled('#village-barter'), true);

    await offerInput.fill('-1');
    assert.equal(await page.isDisabled('#village-barter'), true, 'negative offer cannot trade');
    await offerInput.fill('99');
    assert.equal(await page.isDisabled('#village-barter'), true, 'over-stash offer cannot trade');

    await offerInput.fill('1');
    assert.match(await page.textContent('#barter-preview'), /Offer value \d+; supplies value \d+\. \d+ excess value is donated/);
    assert.equal(await page.isDisabled('#village-barter'), false);

    const before = await readSave(page);
    await page.click('#village-barter');
    await page.waitForFunction(() => document.querySelector('#toast')?.textContent?.includes('Barter completed.'));
    const after = await readSave(page);
    assert.equal(after.stash.ak74m, before.stash.ak74m - 1);
    assert.equal(after.stash.medkit, (before.stash.medkit || 0) + 1);
    assert.equal(after.world.settlements.lithia.market.stock.medkit, before.world.settlements.lithia.market.stock.medkit - 1);
    await page.close();
  }

  // 3. Shut place, occupied place, and camp notices.
  {
    const shut = makeAt(lithia);
    shut.world.settlements.lithia = {
      ...(shut.world.settlements.lithia || {}),
      mood: {v: 5, at: shut.world.clock.day * 24 + shut.world.clock.hour},
    };
    const pShut = await openSave(shut);
    await pShut.keyboard.press('p');
    await pShut.waitForSelector('#village-shut');
    assert.match(await pShut.textContent('#village-shut'), /has shut its doors to you: no trade and nobody joins/);
    assert.equal(await pShut.locator('#village-barter').count(), 0);
    assert.equal(await pShut.locator('#village-talk').count(), 0);
    assert.equal(await pShut.locator('#village-recruit').count(), 0);
    await pShut.close();

    for (const place of [myrtia, camp]) {
      const p = await openSave(makeAt(place));
      if (await p.locator('.encounter:not([hidden])').count()) {
        await p.keyboard.press('Escape');
        await p.waitForSelector('.encounter[hidden]', {state: 'attached'});
      }
      await p.keyboard.press('p');
      await p.waitForSelector('.band-panel:not([hidden])');
      assert.equal(await p.locator('#village-barter').count(), 0, place.id);
      assert.equal(await p.locator('#village-talk').count(), 0, place.id);
      assert.equal(
        await p.locator('.band-panel p.note', {hasText: 'Trade at any free or independent place. There is no trader at camp.'}).count(),
        1,
        place.id,
      );
      await p.close();
    }
  }

  // 4. Talk persuasion: both success and failure show die + bonus = sum against target.
  for (const [label, seed, expect] of [
    ['success', winSeed, 'Success'],
    ['failure', loseSeed, 'Unsuccessful'],
  ]) {
    const page = await openSave(makeAt(lithia, {seed}));
    await page.keyboard.press('p');
    await page.waitForSelector('#village-talk');
    await page.click('#village-talk');
    await page.waitForSelector('.village-dialogue');
    await page.locator('.village-dialogue button').first().click();
    const text = await page.textContent('.dialogue-result');
    const m = text.match(/D20: (\d+) \+ (\d+) trust as a free \w+ = (\d+); target (\d+)\. (Success|Unsuccessful)\./);
    assert.ok(m, `${label}: unexpected dialogue text: ${text}`);
    const [, die, bonus, sum, target, status] = m;
    assert.equal(Number(die) + Number(bonus), Number(sum), `${label}: die + bonus equals sum`);
    assert.equal(Number(bonus), 3, `${label}: free village bonus is 3`);
    assert.equal(Number(target), 12, `${label}: barter target is 12`);
    assert.equal(Number(sum) >= Number(target), status === 'Success', `${label}: sum vs target matches outcome`);
    assert.equal(status, expect, `${label}: expected ${expect}`);
    await page.close();
  }

  // 5. Recruiting stops at ROSTER_LIMIT (18) and says why (both panel and talk).
  {
    const save = makeAt(lithia, {fighters: ROSTER_LIMIT - 1});
    Object.assign(provisions(save, lithia), {recruits: 3, food: 3});
    const page = await openSave(save);
    await page.keyboard.press('p');
    await page.waitForSelector('#village-recruit');
    assert.match(await page.textContent('#village-services'), new RegExp(`Band capacity: ${ROSTER_LIMIT - 1}/${ROSTER_LIMIT}`));
    assert.equal(await page.isDisabled('#village-recruit'), false);

    await page.click('#village-recruit');
    await page.waitForFunction(
      ([k, limit]) => Object.keys(JSON.parse(localStorage.getItem(k)).band.fighters).length === limit,
      [KEY, ROSTER_LIMIT],
    );
    assert.match(await page.textContent('#village-services'), new RegExp(`Band capacity: ${ROSTER_LIMIT}/${ROSTER_LIMIT}`));
    assert.equal(await page.isDisabled('#village-recruit'), true);

    await page.click('#village-talk');
    await page.waitForSelector('.village-dialogue');
    await page.locator('.village-dialogue button').nth(1).click();
    assert.match(await page.textContent('.dialogue-result'), /Your band is full\./);
    await page.close();
  }

  assert.deepEqual(errs, [], 'no page errors');
  console.log('ok   village-services: guards, trade preview/delta, shut/occupied/camp, talk win/loss, roster limit');
} finally {
  await browser.close();
  srv.close();
}
