// LoYa W13 in the raid (src/efc/99c-efc-loya-standard.js): the free loadout is the band's standard gun (Mosin without one, or when picked),
// an operation's empty rifle slot is filled with it and nothing else changes, an own rifle is left alone, it is never banked nor hides a stolen one
// of the same model, and allies carry the band's model. Needs python3 build.py. node tools/dev/efc/test-loya-standard.mjs   SHOT=file.png: the operator screen
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';
const { browser, page, errors } = await openGame({ settings: { map: 'claudov', mode: 'raid' } });
try {
  const r = await page.evaluate(() => {
    const R = {}, save = (issue) => localStorage.setItem('loya-campaign-v1', JSON.stringify({ band: { fighters: {} }, arms: issue === undefined ? undefined : { issue } }));
    const all = (inv) => efcInvAll(inv).map((i) => i.id + (i.free ? '*' : '')), I = { gun: 'w_m4', guns: { ak74m: 'w_m4', rpk: 'w_rpkc', svd: 'w_svd' } };
    const allies = () => ['insurgent', 'machinegunner', 'marksman'].map((c, k) => efcAllyGun({ id: 'x', class: c }, k));
    save(); R.none = all(efcCall('raid:freeKit')); R.words0 = efcFreeKitWords(); R.allies0 = allies();
    save({ gun: null, guns: I.guns }); R.mosin = all(efcCall('raid:freeKit')); save({ gun: 'w_gone', guns: { ak74m: 'w_gone' } }); R.unknown = all(efcCall('raid:freeKit')); R.allies1 = allies();
    save({ gun: 'w_mp5', guns: { smg: 'w_mp5' } }); R.smg = efcCall('raid:freeKit').slots.sidearm.id;
    save(I); const f = efcCall('raid:freeKit').slots.primary; R.free = [f.id, f.mag, f.res, f.free]; R.words = efcFreeKitWords(); R.allies = allies();
    const st = efcStash(), kit = (op, loadout, free) => { EFC_LOYA_RAID.op = op; EFC_LOYA_RAID.result = null; st.freeKit = !!free; st.loadout = efcInvNew(); for (const id of loadout) efcInvAdd(st.loadout, { id, n: 1 }); EFC_LOYA_OP.op = op; EFC_LOYA_OP.freeInv = null; const shown = all(efcLoyaOpInv()), warm = efcStartWarmArms(), got = efcCall('raid:kit'); return { shown, got: all(got), warm: warm.map((w) => (w.def || w).id || w), left: all(st.loadout), inv: got }; };
    const op = { id: 'o1', op: 'depot', map: 'claudov' };
    R.empty = kit(op, ['armor_t1']); R.own = kit(op, ['w_ak47', 'armor_t1']); R.short = kit(op, ['w_mp5']); R.quick = kit({ ...op, quick: true, free: true }, ['armor_t1'], true);
    // home with the issued M4 and a stolen one: only the stolen one counts
    EFC_LOYA_RAID.op = op; EFC_LOYA_RAID.kit = efcLoyaKitSnap(R.empty.inv); const res = efcLoyaResultOf({ result: 'extracted', kills: 0, value: 0, items: [...efcInvAll(R.empty.inv), efcItemNorm({ id: 'w_m4', n: 1 })] }); R.items = res.items; R.spoils = res.spoils.map((s) => s.id);
    EFC_LOYA_RAID.op = null; for (const k of ['empty', 'own', 'short', 'quick']) delete R[k].inv; return R;
  });
  assert.deepEqual([r.none, r.mosin, r.unknown], [['w_mosin*'], ['w_mosin*'], ['w_mosin*']]); assert.equal(r.words0, 'Mosin-Nagant and 30 rounds'); assert.equal(r.smg, 'w_mp5'); assert.deepEqual(r.allies0, r.allies1);
  assert.deepEqual(r.free.slice(0, 2), ['w_m4', 30]); assert.ok(r.free[2] >= 30 && r.free[3] === true); assert.match(r.words, /^M4.* and \d+ rounds$/); assert.deepEqual(r.allies, ['w_m4', 'w_rpkc', 'w_svd']);
  assert.deepEqual(r.empty.got, ['w_m4*', 'armor_t1']); assert.deepEqual(r.empty.shown, r.empty.got); assert.deepEqual(r.empty.left, []);
  assert.deepEqual(r.own.got, ['w_ak47', 'armor_t1']); assert.deepEqual(r.short.got, ['w_m4*', 'w_mp5']); assert.deepEqual(r.quick.got, ['w_m4*']); assert.deepEqual(r.quick.left, ['armor_t1']);
  assert.deepEqual(r.items, ['w_m4']); assert.deepEqual(r.spoils, ['w_m4']); assert.deepEqual(errors, []);
  console.log('ok   standard gun: free loadout, empty slot, never banked, allies', JSON.stringify(r.free));
} finally { await browser.close(); }
