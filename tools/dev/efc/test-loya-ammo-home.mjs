// Rounds gained in a raid come home as ammunition (Vincent, 30 Dec 2026), whatever gun they were loaded for: your own, an issued one that is
// handed back, a gun put down and picked up again. Fired rounds count against them, and dying brings nothing home. No round is made or lost.
// Headless and muted: python3 build.py; node tools/dev/efc/test-loya-ammo-home.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ settings: { map: 'claudov' } });
page.setDefaultTimeout(90000);
try {
  const raid = (o) => page.evaluate(async (o) => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; localStorage.removeItem('loya-result'); efcCall('stash:reset');
    localStorage.setItem(EFC_LOYA_KEYS.campaign, JSON.stringify({ arms: { issue: o.issue ? { gun: o.issue, guns: {} } : null } }));
    if (o.issue) { efcStash().loadout = efcInvNew(); efcStashSave(); efcStash().loadout.slots.sidearm = efcItemNorm({ id: 'w_m9', n: 1 }); }
    const rounds = (list, fam) => list.reduce((n, i) => { const d = efcItemDef(i.id); return n + (d.kind === 'ammo' && d.ammo.fam === fam ? i.n : d.weapon && d.weapon.fam === fam && !i.free ? i.mag + i.res : 0); }, 0);
    const st = efcStash(), before = rounds([...st.items, ...efcInvAll(st.loadout)], 'rifle');
    const op = { id: 'op-ammo', region: 'oros', op: 'checkpoint', map: 'claudov', night: false, seed: 42, rebel: { id: 'r1', name: 'Mira', perks: {} } };
    efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({});
    const tick = (s) => { for (let i = 0; i < s * 30 && MATCH.state === 'playing'; i++) matchTick(1 / 30, false); };
    efcOn('damage', (d, v) => (v === PL.ent ? 0 : undefined)); tick(0.3);
    const gun = EFC.inv.slots.primary, free = !!gun.free;
    efcCall('inv:add', EFC.inv, efcItemNorm({ id: 'ammo_rifle', n: 45 })); tick(3);
    if (o.fire) { PL.ent.arms.slots[0].reserve -= o.fire; tick(1.5); }
    if (o.swap) { EFC.inv.slots.primary = { ...EFC.inv.slots.primary }; efcEmit('inv:changed'); tick(1.5); }
    if (o.die) efcRaidEnd('dead', 0); else efcRaidExtract(efcCall('map:data').extracts[0]);
    for (let i = 0; i < 150 && !EFC_LOYA_RAID.result; i++) matchTick(1 / 30, false);
    efcSumLeave('hideout'); await new Promise((r) => setTimeout(r, 50));
    const s2 = efcStash(), all = [...s2.items, ...efcInvAll(s2.loadout)], loose = (all.filter((i) => i.id === 'ammo_rifle').reduce((n, i) => n + i.n, 0));
    return { free, before, after: rounds(all, 'rifle'), loose, rounds: JSON.parse(localStorage.getItem('loya-result')).rounds };
  }, o);

  let r = await raid({});
  assert.deepEqual([r.free, r.after - r.before, r.loose, r.rounds], [false, 45, 135, { ammo_rifle: 45 }], JSON.stringify(r)); // 30 in the stash, 60 taken in, 45 found
  r = await raid({ fire: 50 });
  assert.deepEqual([r.after - r.before, r.rounds], [-5, {}], JSON.stringify(r));
  r = await raid({ issue: 'w_ak74m' });
  assert.deepEqual([r.free, r.after - r.before, r.rounds], [true, 45, { ammo_rifle: 45 }], JSON.stringify(r));
  r = await raid({ issue: 'w_ak74m', fire: 20 });
  assert.deepEqual([r.after - r.before, r.rounds], [25, { ammo_rifle: 25 }], JSON.stringify(r));
  r = await raid({ issue: 'w_ak74m', swap: true });
  assert.equal(r.after - r.before, 45, JSON.stringify(r));
  r = await raid({ die: true });
  assert.ok(r.after < r.before && !Object.keys(r.rounds).length, JSON.stringify(r));
  assert.deepEqual(errors, []);
  console.log('test-loya-ammo-home ok');
} finally { await browser.close(); }
