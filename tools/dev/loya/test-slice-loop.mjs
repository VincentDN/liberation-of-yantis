// One slice raid from the title menu to the next one (?slice=1), headless and muted, on real clicks and the real raid logic: Quick raid on a
// map, ready up, the rebel walks the nav mesh at running speed to a crate, takes what is in it, walks on to an open extract and waits it
// out, then the summary, the level-up screen, the loot in the slice's stash, a perk bought, and a second raid that has it. The rebel
// cannot be hurt (the way through is under test, not the fight; test-loya-quick-maps.mjs shoots a Warden). MAP=simoun for another map, INSERT=2 for its
// third start,
// SHOT=dir for screenshots. Usage: python3 build.py && node tools/dev/loya/test-slice-loop.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from '../efc/harness.mjs';

const MAP_ID = process.env.MAP || 'embruns', SHOT = process.env.SHOT;
const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1280, h: 720, noMap: true, hash: '?slice=1', reducedMotion: 'reduce' });
page.setDefaultTimeout(200000);
const shot = async (n) => { if (SHOT) await page.screenshot({ path: `${SHOT}/loop-${MAP_ID}-${n}.png` }); };
const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('slice:loya-slice-v1')).band.fighters.rebel);
async function deploy() {
  await page.click('#efcMmRaid'); await page.waitForFunction(() => UI.screen === 'raid');
  await page.click('#scr-raid .lrow[data-key="map"]'); await page.click(`#scr-raid .lcard.mapcard[data-key="${MAP_ID}"]`);
  await page.click('#efcRaidGo'); await page.waitForFunction(() => UI.screen === 'loyaop');
  await page.click('#efcLoActs [data-lo="ready"]');
  await page.waitForFunction(() => MATCH.state === 'playing' && EFC_RAID.state === 'live', null, { polling: 300 });
}
try {
  await page.evaluate(() => efcOn('damage', (d, v) => (v === PL.ent ? 0 : undefined)));
  await page.evaluate((id) => { const m = MAPS.find((q) => q.id === id); if (m) { m.campaignOnly = false; m.yantov = true; } }, MAP_ID); // a campaign map (river, roadblock...) is put on the quick list for this run
  if (process.env.INSERT) await page.evaluate((n) => { EFC.cfg.insertForce = n; }, +process.env.INSERT);
  await deploy(); await shot('raid');
  const raid = await page.evaluate(() => {
    const me = PL.ent, dt = 1 / 30, at = (p) => new V3(p.x, groundHeight(p.x, p.z, (p.y ?? gy0(p.x, p.z)) + 0.5), p.z);
    const route = (p) => findPath(me.pos.clone(), at(p), navNode(me.pos.x, me.pos.y, me.pos.z));
    let walked = 0, secs = 0; const start = [+me.pos.x.toFixed(1), +me.pos.z.toFixed(1)];
    const step = () => { me.vel.set(0, 0, 0); matchTick(dt, false); secs += dt; };
    const walk = (path) => { // 5 m/s along the path, a tick of the raid per step
      for (const w of path) for (let last = 1e9;;) {
        if (w.jump && Math.hypot(w.x - me.pos.x, w.z - me.pos.z) < 4) { walked += Math.hypot(w.x - me.pos.x, w.z - me.pos.z); me.pos.copy(w); step(); break; } // a low wall or sill the player hops over
        const dx = w.x - me.pos.x, dz = w.z - me.pos.z, d = Math.hypot(dx, dz); if (d < 0.05 || (d < 0.4 && d > last - 0.02)) break; // on the waypoint, or as close as a wall beside it allows
        last = d;
        const s = Math.min(d, 5 * dt), x = me.pos.x + dx / d * s, z = me.pos.z + dz / d * s;
        me.pos.set(x, groundHeight(x, z, Math.max(me.pos.y, w.y) + 0.6), z); walked += s; step();
        if (Math.hypot(me.pos.x - x, me.pos.z - z) > 0.5 || EFC_RAID.state !== 'live') return false;
        if (secs > 600) return false;
      }
      return true;
    };
    const len = (p) => p.reduce((a, q, i) => a + (i ? Math.hypot(q.x - p[i - 1].x, q.z - p[i - 1].z) : 0), 0);
    LOCK.fallback = true;
    const crates = (efcCall('world:list') || []).filter((q) => q.items && q.items.length);
    const near = crates.sort((a, b) => Math.hypot(a.x - me.pos.x, a.z - me.pos.z) - Math.hypot(b.x - me.pos.x, b.z - me.pos.z)).slice(0, 6);
    const c = near.map((q) => ({ q, p: route(q) })).filter((o) => o.p && o.p.length).sort((a, b) => len(a.p) - len(b.p))[0];
    if (!c) return { fail: 'no crate with a path', crates: crates.length };
    if (!walk(c.p)) return { fail: 'walk to the crate', walked, state: EFC_RAID.state, start, at: me.pos.toArray().map((v) => +v.toFixed(2)), crate: [c.q.x, c.q.z], path: c.p.map((w) => [w.x, +w.y.toFixed(1), w.z, w.jump ? 1 : 0].join(' ')) };
    const id = c.q.items[0].id, took = efcCall('world:take', c.q.id, 0), has = (efcCall('inv:all', EFC.inv) || []).some((it) => it.id === id && !it.free);
    const x = efcRaidExtracts().filter((e) => e.open).map((e) => ({ e, p: route(e) })).filter((o) => o.p && o.p.length).sort((a, b) => len(a.p) - len(b.p))[0];
    if (!x) return { fail: 'no open extract with a path' };
    const arrived = walk(x.p);
    for (let i = 0; i < 40 * 30 && EFC_RAID.state === 'live'; i++) step();
    for (let i = 0; i < 300 && !EFC_RAID.overSent; i++) step();
    return { start, loot: id, took: !!took, has, extract: x.e.name, arrived, state: EFC_RAID.state, walked: Math.round(walked), secs: Math.round(secs) };
  });
  console.log(JSON.stringify(raid));
  assert.equal(raid.fail, undefined); assert.ok(raid.took && raid.has, 'the crate\'s item is in the bag'); assert.equal(raid.state, 'out');

  // summary -> level-up -> stash
  await page.waitForFunction(() => !$('efcSum').classList.contains('hidden'));
  assert.equal(await page.locator('#efcSumTitle').textContent(), 'Extracted'); await shot('summary');
  const xp = await page.evaluate(() => efcCall('loya:raidState').result.xp);
  assert.ok(xp >= 50);
  await page.click('#efcSumHide');
  await page.waitForFunction(() => !$('efcLvl').classList.contains('hidden')); await page.waitForTimeout(500); await shot('level-up');
  await page.click('#efcLvlGo'); if (await page.evaluate(() => EFC_LVL.open)) await page.click('#efcLvlGo');
  await page.waitForFunction(() => MATCH.state === 'menu' && !efcCall('loya:raidState').result);
  assert.equal((await save()).career, xp);
  assert.ok(await page.evaluate((id) => efcCall('stash:get').items.some((it) => it.id === id), raid.loot), 'the loot is in the stash');
  assert.ok(await page.evaluate(() => localStorage.getItem('loya-result') === null && localStorage.getItem('slice:loya-result') === null && !/island/.test(location.pathname)));

  // XP for level 2 from this raid and one more kill's worth if it fell short, then a perk and a second raid with it
  await page.evaluate(() => { const s = efcSliceSave(), f = s.band.fighters.rebel; f.career = Math.max(100, f.career); efcLoyaWrite(EFC_SLICE.save, s); uiGo('main'); });
  await page.click('#efcMmOperator'); await page.waitForFunction(() => UI.screen === 'loyaop');
  await page.click('[data-lo="perks"]'); await page.click('[data-perk="tough"]'); await page.click('[data-lo="done"]'); await page.click('[data-lo="island"]');
  assert.deepEqual((await save()).perks, ['tough']);
  await page.waitForFunction(() => UI.screen === 'main');
  await deploy();
  assert.equal(await page.evaluate(() => efcCall('loya:perks').tough), 1);
  assert.deepEqual(errors, []);
  console.log('slice loop: ok ' + MAP_ID);
} finally { await browser.close(); }
