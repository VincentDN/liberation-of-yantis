// LoYa inventory improvements (card S3): basic loadout, Equip ammo (4 magazines), stash sort, ammo highlight, right-click menu.
// SHOT=file writes a hideout screenshot with the menu open. Headless and muted.
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';

const STASH = { v: 2, items: [{ id: 'loot_sextant', n: 1 }, { id: 'armor_t2', n: 1 }, { id: 'w_m9', n: 1 }, { id: 'ammo_rifle', n: 60 }, { id: 'ammo_rifle', n: 30 },
  { id: 'loot_tobacco', n: 2 }, { id: 'med_bandage', n: 1 }, { id: 'med_kit', n: 1 }, { id: 'ammo_pistol', n: 40 }],
  loadout: { slots: { primary: { id: 'w_ak47', n: 1, mag: 30, res: 0 }, sidearm: null, armor: { id: 'armor_t1', n: 1 }, pack: { id: 'pack_s', n: 1 } },
    bag: [{ id: 'loot_keys', n: 1 }, { id: 'ammo_smg', n: 30 }] } };
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1920, h: 1080, noMap: true, init: `localStorage.setItem('efc_stash_v1', ${JSON.stringify(JSON.stringify(STASH))})` });
page.setDefaultTimeout(90000);
try {
  const st = () => page.evaluate(() => efcCall('stash:get'));
  // Equip ammo: AK-47 30 + 0 -> 4 magazines (30 + 90), from the stash's rifle rounds
  assert.equal(await page.evaluate(() => efcCall('loya:equipAmmo', 'primary')), 90);
  let s = await st();
  assert.deepEqual([s.loadout.slots.primary.mag, s.loadout.slots.primary.res], [30, 90]);
  assert.equal(s.items.filter((it) => it.id === 'ammo_rifle').reduce((a, it) => a + it.n, 0), 0);
  assert.equal(await page.evaluate(() => efcCall('loya:equipAmmo', 'primary')), 0); // full now
  // basic loadout: bag to stash, best armour worn (old one banked), two medical items, weapons and pack kept
  assert.ok(await page.evaluate(() => efcCall('loya:basicLoadout')));
  s = await st();
  assert.equal(s.loadout.slots.armor.id, 'armor_t2');
  assert.deepEqual(s.loadout.bag.map((it) => [it.id, it.n]), [['med_bandage', 1], ['med_kit', 1]]);
  assert.equal(s.loadout.slots.primary.id, 'w_ak47');
  assert.equal(s.loadout.slots.pack.id, 'pack_s');
  for (const id of ['armor_t1', 'loot_keys', 'ammo_smg']) assert.ok(s.items.some((it) => it.id === id), id + ' banked');
  // sort: ammo first, then medical (none left), then small loot, then the rest; the grid places them from the top
  assert.ok(await page.evaluate(() => efcCall('loya:sortStash')));
  s = await st();
  const kinds = await page.evaluate((items) => items.map((it) => efcItemDef(it.id).kind), s.items);
  assert.deepEqual(kinds.slice(0, 2), ['ammo', 'ammo']);
  assert.deepEqual([...kinds].sort((a, b) => ['ammo', 'med', 'loot', 'pack', 'armor', 'weapon'].indexOf(a) - ['ammo', 'med', 'loot', 'pack', 'armor', 'weapon'].indexOf(b)), kinds);
  // hideout: buttons, ammo highlight, right-click menu
  await page.evaluate(() => uiOpen('hideout'));
  await page.locator('[data-lo-inv="basic"]').waitFor();
  assert.equal(await page.locator('[data-lo-inv="sort"]').count(), 1);
  const marks = () => page.evaluate(() => [...new Set([...document.querySelectorAll('.efc-lo-ammo')].map((e) => e.dataset.efcId))]);
  await page.locator('#efcOpStash [data-efc-id="w_m9"]').first().hover();
  assert.deepEqual(await marks(), ['ammo_pistol']); // the pistol's rounds
  await page.locator('#efcOpStash [data-efc-id="ammo_pistol"]').first().hover();
  assert.deepEqual(await marks(), ['w_m9']); // and back: the guns those rounds feed
  const weapon = page.locator('#efcOpHideoutGrids .efc-op-slot[data-op-key="primary"]');
  await weapon.click({ button: 'right' });
  assert.deepEqual(await page.locator('.efc-lo-ctx .efc-lo-btn b').allTextContents(), ['Equip ammo', 'Workbench', 'Inspect']);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.efc-lo-ctx').count(), 0);
  assert.deepEqual(errors, []);
  console.log('loya inventory: ok');
} finally { await browser.close(); }
