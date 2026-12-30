// LoYa: the raid loads behind the kit screen (99zzb). The raid that comes out of it is the one the loading screen alone would have made: same boxes, routes, light,
// weather, flags and containers, whether Ready up comes late or in the middle of the building. Another operation, another light or a way out lets the map go,
// the operation is taken off again, item pictures are still drawn meanwhile, and nothing heavy runs while the player's hands are moving. Headless, muted.
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const browser = await launchEfcBrowser(['--mute-audio']);
const init = () => {
  const gl = renderer.getContext(); for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer', 'generateMipmap']) gl[n] = () => {};
  const T = (window.T = { K: EFC_KITLOAD, sleep: (ms) => new Promise((r) => setTimeout(r, ms)), slow: [] }); EFC.cfg.lootSeed = 5; EFC.loya.test = true;
  T.until = async (f, ms = 60000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) throw new Error('waited too long: ' + f); await T.sleep(20); } };
  T.open = (o) => { const op = { id: 't' + Math.random(), op: 'raid', seed: 5, quick: true, free: true, rebel: { id: 'quick', name: 'R', level: 1, perks: {}, cosmetics: {} }, ...o }; EFC.loya.op = op; efcEmit('loya:op', op); return op; };
  T.sum = (a) => { let h = 7; for (const v of a) h = (Math.imul(h, 31) + Math.round(v * 100)) | 0; return h; };
  T.play = async () => { document.querySelector('#efcLoActs [data-lo="ready"]').click(); await T.until(() => MATCH.state === 'playing', 120000); };
  T.raid = () => ({ map: MAPL.id, boxes: COL.length + '|' + T.sum(COL.flatMap((c) => [c.x0, c.y0, c.z0, c.x1, c.y1, c.z1])), nav: [NAV.count, NAV.adj.length, T.sum(NAV.ny), T.sum(NAV.adjCost), T.sum(NAV.adjKind)].join(), covers: COVERS.length, meshes: WORLD.meshes.length,
    tris: WORLD.meshes.reduce((a, m) => a + (m.geometry.index ? m.geometry.index.count : 0), 0), cells: T.sum([...EFC_CELLS.pre].map((p) => p.of.length)), grass: GRASS.blades, time: efcNightNow(), wx: efcWxNow(), ours: EFC_DEF.built, op: EFC_LOYA_RAID.op === EFC.loya.op,
    crates: [...EFC_W.map.values()].map((c) => c.kind + c.grid.entries.map((e) => (e.item || e).id)).join(';'), fog: scene.fog.density, mapState: MAPL.state });
};
const open = async () => { const g = await openGame({ noMap: true, browser, w: 480, h: 270, settings: { map: 'claudov', quality: 'medium', dynres: false } }); await g.page.evaluate(init); return g; };
/* One raid, the old way, ahead with Ready up late, and with Ready up while the place is being built */
async function raid(op, how) {
  const { page, errors } = await open(); const r = await page.evaluate(async ([op, how]) => {
    T.K.off = how === 'off'; T.open(op); await T.until(() => EFC_LAZY.ready);
    if (how === 'late') await T.until(() => T.K.held); else if (how === 'early') await T.until(() => T.K.on && MAPL.p >= 0.3); else await T.sleep(1500);
    const before = { on: T.K.on, held: T.K.held, screen: UI.screen }; await T.play(); return { before, raid: T.raid(), after: T.K.on };
  }, [op, how]);
  assert.deepEqual(errors, []); await page.close(); return r;
}
try {
  for (const op of [{ map: 'outpost', night: true, weather: 'rain' }, { map: 'simoun', quick: false, free: false, defend: 'Khorava', region: 'khorava', op: 'checkpoint' }]) {
    const [old, late] = await Promise.all([raid(op, 'off'), raid(op, 'late')]), early = await raid(op, 'early');
    console.log(JSON.stringify({ map: old.raid.map, nav: old.raid.nav, time: old.raid.time, wx: old.raid.wx, ours: old.raid.ours, late: late.before, early: early.before }));
    assert.equal(old.before.on, false); assert.ok(late.before.held && late.before.screen === 'loyaop'); assert.ok(early.before.on && !early.before.held);
    assert.deepEqual(late.raid, old.raid, 'Ready up late: the same raid'); assert.deepEqual(early.raid, old.raid, 'Ready up early: the same raid'); assert.ok(!late.after && !early.after);
  }
  const { page, errors } = await open(); const r = await page.evaluate(async () => {
    const out = {}, K = T.K; await T.sleep(100); const none = EFC_LOYA_RAID.op;
    T.open({ map: 'outpost' }); await T.until(() => K.on && MAPL.p >= 0.3); out.worn = EFC_LOYA_RAID.op === EFC.loya.op;
    uiGo('main'); out.off = EFC_LOYA_RAID.op === none; await T.until(() => !K.on); await T.sleep(50); out.gone = [MAPL.state, MAPL.id, MAPL.job, EFC_NIGHT.worn]; // half built, then the main menu
    T.open({ map: 'outpost' }); await T.until(() => K.held); const job = MAPL.job;
    uiGo('hideout'); await T.sleep(100); uiGo('loyaop'); await T.sleep(1500); out.kept = K.held && MAPL.job === job; // the loadout and back
    EFC_TH.url = {}; uiGo('hideout'); await T.sleep(1500); out.pictures = Object.keys(EFC_TH.url).length; uiGo('loyaop'); // item pictures while it stands ready
    uiGo('main'); await T.sleep(100); out.waits = K.held; T.open({ map: 'outpost' }); await T.sleep(1500); out.back = K.held && MAPL.job === job && EFC_LOYA_RAID.op === EFC.loya.op; // out and in again: the same map still stands
    T.open({ map: 'outpost', night: true }); await T.until(() => MAPL.job !== job && K.held); out.night = [efcNightNow(), MAPL.id]; // the same place at night: another map
    T.open({ map: 'simoun' }); await T.until(() => K.on && MAPL.id === 'simoun' && K.held); out.other = [efcNightNow(), MAPL.id];
    K.keep = 200; uiGo('main'); await T.until(() => !K.on); await T.sleep(50); out.left = [MAPL.state, MAPL.id]; K.keep = 60000; // away for longer: let go
    // hands that move: the long steps wait
    let built = 0; const D = MAP_DEFS.outpost, b = D.build; D.build = function () { built = performance.now(); return b.apply(this, arguments); };
    T.open({ map: 'outpost' }); let last = 0; const hand = setInterval(() => { dispatchEvent(new PointerEvent('pointermove')); last = performance.now(); }, 100);
    await T.until(() => K.on && MAPL.p >= 0.3); await T.sleep(2000); out.moving = built; out.filled = EFC_FILL.done; clearInterval(hand); await T.until(() => built); out.still = built - last > 500; await T.until(() => K.held);
    // the camp, or anything else that asks for a map, comes first
    const p = mapEnsure('claudov'); await p; out.asked = [MAPL.id, MAPL.state, K.on, MAPL.fail];
    // out and back in, and Ready up at once, while the map let go is still on its way out (its photos are coming down): the raid starts (it failed to load)
    let photos = 0; const tex = loadAssetTextures; loadAssetTextures = async (...a) => { await new Promise((r) => { photos = r; }); return tex(...a); };
    const again = T.open({ map: 'outpost' }); await T.until(() => photos); uiGo('main'); out.dropping = K.on && K.drop; loadAssetTextures = tex;
    EFC.loya.op = again; efcEmit('loya:op', again); await T.sleep(50); document.querySelector('#efcLoActs [data-lo="ready"]').click(); await T.until(() => UI.flow); await T.sleep(300); photos();
    await T.until(() => MATCH.state === 'playing' || !$('mlBack').classList.contains('hidden')); out.back2 = [MATCH.state, MAPL.id, MAPL.fail];
    return out;
  });
  console.log(JSON.stringify(r)); assert.deepEqual(errors, []);
  assert.ok(r.worn && r.off, 'the operation is put on, and off again'); assert.deepEqual(r.gone, ['none', null, null, null]); assert.ok(r.kept && r.waits && r.back); assert.ok(r.pictures > 0, 'item pictures are drawn meanwhile');
  assert.deepEqual(r.night, ['night', 'outpost']); assert.deepEqual(r.other, ['day', 'simoun']); assert.deepEqual(r.left, ['none', null]); assert.equal(r.moving, 0); assert.equal(r.filled, 0, 'no soldier or gun is made while the hands move'); assert.ok(r.dropping); assert.deepEqual(r.back2, ['playing', 'outpost', null]); assert.ok(r.still); assert.deepEqual(r.asked, ['claudov', 'ready', false, null]);
  console.log('loading behind the kit screen: OK');
} finally { await browser.close(); }
