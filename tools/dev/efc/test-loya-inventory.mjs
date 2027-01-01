// LoYa inventory improvements (card S3): Stash loot (auto-sort), Equip basic loadout, Equip ammo (4 magazines), stash sort, the quick
// buttons and their tooltips, ammo highlight, right-click menu.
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
  // equip ammo, both weapons: nothing more to load (AK full, no sidearm)
  assert.equal(await page.evaluate(() => efcCall('loya:equipAmmoAll')), 0);
  // basic loadout: the cheapest armour owned (the worn work vest stays, the plate carrier is dearer), the bag topped up to two healing
  // items cheapest first; weapons, pack and the rest of the bag kept
  assert.deepEqual(await page.evaluate(() => efcCall('loya:basicLoadout')), { armor: null, meds: 2 });
  s = await st();
  assert.equal(s.loadout.slots.armor.id, 'armor_t1');
  assert.deepEqual(s.loadout.bag.map((it) => [it.id, it.n]), [['loot_keys', 1], ['ammo_smg', 30], ['med_bandage', 1], ['med_kit', 1]]);
  assert.equal(s.loadout.slots.primary.id, 'w_ak47');
  assert.equal(s.loadout.slots.pack.id, 'pack_s');
  assert.equal(await page.evaluate(() => efcCall('loya:basicLoadout')), null); // already basic: nothing to do
  // wearing the plate carrier, basic loadout swaps it for the cheaper vest and banks the carrier
  await page.evaluate(() => { const n = efcClone(efcStash()); const i = n.items.findIndex((it) => it.id === 'armor_t2');
    const t1 = n.loadout.slots.armor; n.loadout.slots.armor = n.items.splice(i, 1)[0]; n.items.push(t1); efcStashPublish(n); });
  assert.deepEqual(await page.evaluate(() => efcCall('loya:basicLoadout')), { armor: 'armor_t1', meds: 0 });
  s = await st();
  assert.equal(s.loadout.slots.armor.id, 'armor_t1');
  assert.ok(s.items.some((it) => it.id === 'armor_t2'), 'plate carrier banked');
  // stash loot: the bag to the stash, then the stash sorts itself
  assert.equal(await page.evaluate(() => efcCall('loya:stashLoot')), 4);
  s = await st();
  assert.deepEqual(s.loadout.bag, []);
  for (const id of ['loot_keys', 'ammo_smg', 'med_bandage', 'med_kit']) assert.ok(s.items.some((it) => it.id === id), id + ' banked');
  assert.equal(await page.evaluate((items) => efcItemDef(items[0].id).kind, s.items), 'ammo'); // auto-sorted
  assert.equal(await page.evaluate(() => efcCall('loya:stashLoot')), 0); // bag empty
  // sort: ammo first, then medical (none left), then small loot, then the rest; the grid places them from the top
  assert.ok(await page.evaluate(() => efcCall('loya:sortStash')));
  s = await st();
  const kinds = await page.evaluate((items) => items.map((it) => efcItemDef(it.id).kind), s.items);
  assert.deepEqual(kinds.slice(0, 2), ['ammo', 'ammo']);
  assert.deepEqual([...kinds].sort((a, b) => ['ammo', 'med', 'loot', 'pack', 'armor', 'weapon'].indexOf(a) - ['ammo', 'med', 'loot', 'pack', 'armor', 'weapon'].indexOf(b)), kinds);
  // hideout: buttons, ammo highlight, right-click menu
  await page.evaluate(() => uiOpen('hideout'));
  await page.locator('[data-lo-inv="basic"]').waitFor();
  assert.deepEqual(await page.locator('.efc-lo-invacts [data-lo-inv] b').allTextContents(), ['Sort stash', 'Workbench', 'Stash loot', 'Equip basic loadout', 'Equip ammo']);
  // tooltips: hidden until hover, then shown under the button
  const tip = page.locator('[data-lo-inv="ammo"] .efc-lo-tip');
  assert.ok((await tip.boundingBox()).width <= 1);
  await page.locator('[data-lo-inv="ammo"]').hover();
  assert.ok((await tip.boundingBox()).width > 100);
  if (process.env.SHOT_TIP) await page.screenshot({ path: process.env.SHOT_TIP });
  await page.locator('[data-lo-inv="basic"]').click();
  assert.match(await page.locator('#efcHoNote').textContent(), /healing items packed|Nothing to equip/);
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
  // U62: Workbench from the stash, by right-click, by the menu key and from the button that lists every gun taking parts; the parts land on that very gun
  const labels = () => page.locator('.efc-lo-ctx .efc-lo-btn b').allTextContents(), bench = () => page.evaluate(() => document.querySelector('.efc-bench[open], dialog[open]') && EFC_BENCH.session.where);
  const m9 = page.locator('#efcOpStash [data-efc-id="w_m9"]').first(), at = await page.evaluate(() => efcCall('stash:get').items.findIndex((it) => it.id === 'w_m9'));
  await page.locator('#efcOpStash [data-efc-id="ammo_pistol"]').first().click({ button: 'right' }); assert.deepEqual(await labels(), ['Inspect'], 'rounds have no workbench'); await page.keyboard.press('Escape');
  await m9.click({ button: 'right' }); assert.deepEqual(await labels(), ['Workbench', 'Inspect']);
  await page.locator('.efc-lo-ctx [data-ctx="bench"]').click(); assert.equal(await bench(), at);
  assert.ok(await page.evaluate((i) => { const S = EFC_BENCH.session; return S.save([], 'black', {}, '') !== false || S.expected === JSON.stringify(efcCall('stash:get').items[i]); }, at), 'the session is on the stash gun');
  await page.evaluate(() => document.querySelector('dialog[open]').close());
  await page.locator('#efcOpStash [data-efc-id="w_m9"]').first().focus(); await page.keyboard.press('Shift+F10'); assert.deepEqual(await labels(), ['Workbench', 'Inspect'], 'by keyboard'); await page.keyboard.press('Escape');
  await page.locator('[data-lo-inv="bench"]').click(); assert.deepEqual(await labels(), ['AKMS, carried', 'M9, in the stash']);
  await page.locator('.efc-lo-ctx [data-ctx="0"]').click(); assert.equal(await bench(), 'primary'); await page.evaluate(() => document.querySelector('dialog[open]').close());
  // U64: the operator holds the gun of the loadout with its parts on, not the class gun (Vincent, 30 Dec 2026: a SAK-21 shown as an M4)
  assert.deepEqual(await page.evaluate(() => {
    const keep = efcLoyaOpInv, out = [];
    for (const id of ['w_sak21', 'w_ak47', 'w_spas12']) {
      const gun = { id, n: 1, mag: 5, res: 0 }, part = efcCall('weaponmods:parts').find((p) => efcCall('weaponmods:fit', gun, p.id)), lo = { slots: { primary: efcModApply(gun, [part.id], 'stock', {}, '') }, bag: [] };
      efcLoyaOpInv = () => lo; out.push(gunSpec(efcLoyaOpGun()).model, gunSpec(efcLoyaOpGun()).att.length);
    }
    efcLoyaOpInv = keep; return out;
  }), ['sak21', 1, 'ak47', 1, 'spas12', 1]);
  // Quick raid screen: clicking the weapon or any slot of the Free loadout panel opens the loadout (Vincent 16 Dec); Back returns
  for (const n of [0, 2]) {
    await page.evaluate(() => uiGo('raid'));
    await page.locator('#efcRaidStage .efc-stage .efc-it').nth(n).click();
    assert.equal(await page.evaluate(() => UI.screen), 'hideout');
    await page.locator('#scr-hideout [data-back]').click();
    assert.equal(await page.evaluate(() => UI.screen), 'raid');
  }
  assert.deepEqual(errors, []);
  console.log('loya inventory: ok');
} finally { await browser.close(); }
