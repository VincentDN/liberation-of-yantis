// Auto-resolve ammunition counting and expenditure (G38): verifies equipmentPlan and spentKits in island/shared/campaign/auto-equipment.js.
// Usage: node tools/dev/island/test-auto-supplies.mjs
import './pp.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const {equipmentPlan, spentKits} = await import('pp/shared/campaign/auto-equipment.js');
const {ARMS} = await import('pp/shared/inventory/arms.js');
const {AMMO_INDEX} = await import('pp/shared/campaign/ammo-index.js');
const {newCampaign} = await import('pp/shared/campaign/state.js');

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

const makeCampaign = () => newCampaign({id: 'g38', seed: 1});
const makeKit = () => ({
  primary: {
    slug: ARMS.ak74m.weapon,
    chamber: '545x39mm-ps-gs',
    mag: {
      uid: 'm-pri',
      slug: 'ak-74-545x39-6l23-30-round-magazine',
      rounds: [
        ['545x39mm-ps-gs', 5],
        ['762x39mm-ps-gzh', 3],
      ],
    },
  },
  secondary: {slug: ARMS.ak74m.weapon, chamber: '545x39mm-ps-gs'},
  rig: {
    grids: [
      {
        items: [
          {item: {uid: 'r-ammo', slug: '545x39mm-ps-gs', count: 4}},
          {item: {uid: 'r-wrong', slug: '762x39mm-ps-gzh', count: 10}},
          {
            item: {
              uid: 'm-rig',
              slug: 'ak-74-545x39-6l20-30-round-magazine',
              rounds: [['545x39mm-ps-gs', 6]],
            },
          },
          {
            item: {
              uid: 'm-wrong',
              slug: 'ak-762x39-30-round-magazine-issued-55-or-later',
              rounds: [['762x39mm-ps-gzh', 20]],
            },
          },
        ],
      },
    ],
  },
  pockets: {
    grids: [
      {
        items: [{item: {uid: 'p-ammo', slug: '545x39mm-ps-gs', count: 3}}],
      },
    ],
  },
  backpack: {
    grids: [
      {
        items: [
          {item: {uid: 'b-ammo', slug: '545x39mm-ps-gs', count: 7}},
          {
            item: {
              uid: 'm-pack',
              slug: 'ak-74-545x39-6l20-30-round-magazine',
              rounds: [['545x39mm-ps-gs', 2]],
            },
          },
        ],
      },
    ],
  },
});

// 1. Counting from chamber, magazine, rig, pockets, and backpack; other calibres, secondary weapon, and stash are ignored.
{
  const c = makeCampaign();
  c.stash['545x39mm-ps-gs'] = 100;
  c.band.fighters.mila.kit = makeKit();
  const [p] = equipmentPlan(c, {fighters: ['mila'], enemy: {strength: 4}});
  assert.equal(p.weapon, 'ak', 'ARMS.ak precedes ARMS.ak74m and shares the AK-74M weapon slug');
  assert.equal(p.rounds, 28, '1 chamber + 5 pri mag + 4 rig + 6 rig mag + 3 pockets + 7 pack + 2 pack mag');
  assert.equal(p.required, 12);
  assert.equal(p.ready, true);
  assert.ok(p.strength > 0);
}

// 2. Duplicate magazine uid is never counted twice.
{
  const c = makeCampaign();
  const dupMag = {
    uid: 'dup-mag',
    slug: 'ak-74-545x39-6l23-30-round-magazine',
    rounds: [['545x39mm-ps-gs', 10]],
  };
  c.band.fighters.mila.kit = {
    primary: {slug: ARMS.ak74m.weapon, chamber: null, mag: dupMag},
    rig: {grids: [{items: [{item: structuredClone(dupMag)}]}]},
    pockets: {grids: []},
    backpack: {grids: [{items: [{item: structuredClone(dupMag)}]}]},
  };
  const [p1] = equipmentPlan(c, {fighters: ['mila'], enemy: {strength: 2}});
  assert.equal(p1.rounds, 10, 'same uid in primary, rig, and backpack counts once');

  c.band.fighters.mila.kit.primary.mag = null;
  const [p2] = equipmentPlan(c, {fighters: ['mila'], enemy: {strength: 2}});
  assert.equal(p2.rounds, 10, 'same uid in rig and backpack counts once');
}

// 3. spentKits takes exactly required rounds, leaves input campaign unchanged, and throws when somebody is not ready.
{
  const c = makeCampaign();
  c.band.fighters.mila.kit = makeKit();
  const before = JSON.stringify(c);
  const plan = equipmentPlan(c, {fighters: ['mila'], enemy: {strength: 4}});
  assert.equal(plan[0].required, 12);
  assert.equal(plan[0].rounds, 28);
  const kits = spentKits(c, plan);
  assert.equal(JSON.stringify(c), before, 'input campaign is not mutated');

  const after = structuredClone(c);
  after.band.fighters.mila.kit = kits.mila;
  const [rem] = equipmentPlan(after, {fighters: ['mila'], enemy: {strength: 4}});
  assert.equal(rem.rounds, 16, '28 - 12 = 16 remaining rounds');

  // Exact total spend removes chamber round, empty mag stacks, and depleted loose stacks.
  const exact = makeCampaign();
  exact.band.fighters.mila.kit = {
    primary: {
      slug: ARMS.ak74m.weapon,
      chamber: '545x39mm-ps-gs',
      mag: {uid: 'e-pri', slug: 'ak-74-545x39-6l23-30-round-magazine', rounds: [['545x39mm-ps-gs', 2]]},
    },
    rig: {grids: [{items: [{item: {uid: 'e-loose', slug: '545x39mm-ps-gs', count: 3}}]}]},
    pockets: {grids: []},
    backpack: {grids: []},
  };
  const exactPlan = equipmentPlan(exact, {fighters: ['mila'], enemy: {strength: 2}});
  assert.equal(exactPlan[0].rounds, 6);
  assert.equal(exactPlan[0].required, 6);
  const exactKits = spentKits(exact, exactPlan);
  assert.equal(exactKits.mila.primary.chamber, null);
  assert.deepEqual(exactKits.mila.primary.mag.rounds, []);
  assert.deepEqual(exactKits.mila.rig.grids[0].items, []);
  const exactAfter = structuredClone(exact);
  exactAfter.band.fighters.mila.kit = exactKits.mila;
  assert.equal(equipmentPlan(exactAfter, {fighters: ['mila'], enemy: {strength: 2}})[0].rounds, 0);

  // One ready fighter + one unready fighter: throws and mutates nothing.
  const mixed = makeCampaign();
  mixed.band.fighters.mila.kit = makeKit();
  mixed.band.fighters.dragan.kit = {
    primary: {slug: ARMS.ak74m.weapon, chamber: '545x39mm-ps-gs', mag: null},
    rig: {grids: []},
    pockets: {grids: []},
    backpack: {grids: []},
  };
  const mixedBefore = JSON.stringify(mixed);
  const mixedPlan = equipmentPlan(mixed, {fighters: ['mila', 'dragan'], enemy: {strength: 4}});
  assert.equal(mixedPlan[0].ready, true);
  assert.equal(mixedPlan[1].ready, false);
  assert.throws(() => spentKits(mixed, mixedPlan));
  assert.equal(JSON.stringify(mixed), mixedBefore, 'failed spentKits does not mutate input campaign');
}

// 4. Fighter without a gun is not ready, nothing throws.
{
  const c = makeCampaign();
  for (const [label, kit] of [
    ['null primary', {primary: null, rig: {grids: []}, pockets: {grids: []}, backpack: {grids: []}}],
    ['null kit', null],
    ['undefined kit', undefined],
  ]) {
    c.band.fighters.mila.kit = kit;
    const plan = equipmentPlan(c, {fighters: ['mila'], enemy: {strength: 2}});
    assert.equal(plan[0].weapon, null, label);
    assert.equal(plan[0].rounds, 0, label);
    assert.equal(plan[0].ready, false, label);
    assert.equal(plan[0].strength, 0, label);
    assert.throws(() => spentKits(c, plan), label);
  }
}

// 5. Every weapon in PROFILE exists in ARMS and has a calibre in AMMO_INDEX.
{
  const src = fs.readFileSync(path.join(REPO, 'island/shared/campaign/auto-equipment.js'), 'utf8');
  const m = src.match(/const PROFILE\s*=\s*\{([\s\S]*?)\};/);
  assert.ok(m, 'PROFILE block found in auto-equipment.js');
  const weapons = [...m[1].matchAll(/^\s*([a-zA-Z0-9_]+)\s*:\s*\[/gm)].map(x => x[1]);
  assert.ok(weapons.length >= 10, `expected at least 10 PROFILE entries, got ${weapons.length}`);
  for (const w of weapons) {
    assert.ok(ARMS[w], `ARMS.${w} exists`);
    assert.ok(ARMS[w].weapon, `ARMS.${w}.weapon exists`);
    assert.ok(ARMS[w].round, `ARMS.${w}.round exists`);
    const idx = AMMO_INDEX[ARMS[w].round];
    assert.equal(idx?.[0], 'ammo', `AMMO_INDEX[${ARMS[w].round}] is ammo`);
    assert.ok(idx?.[1], `AMMO_INDEX[${ARMS[w].round}] has calibre`);
  }
}

console.log('ok   auto-supplies: counting, dedupe, exact spend, immutability, no-gun, PROFILE/ARMS/AMMO_INDEX');
