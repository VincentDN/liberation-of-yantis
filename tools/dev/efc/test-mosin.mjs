// S24 Mosin-Nagant, the free loadout's rifle (src/efc/18i-efc-loya-mosin.js): a raid starts with it and nothing else, one shot per press
// with the bolt worked between shots, an empty rifle takes a five-round clip, a part-full one single rounds, a short reserve never goes
// negative; two body hits at 25 m; never loot, never a Warden's. A hit knocks a Warden down and shots at the bolt's pace keep him down. The model file bakes with a bolt that turns and slides (over HTTP only).
// Needs python3 build.py; serves dist/ itself. node tools/dev/efc/test-mosin.mjs
import assert from 'node:assert/strict';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { REPO } from './harness.mjs';

const PORT = 8000 + Math.floor(Math.random() * 900);
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(REPO, 'dist'), stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
process.env.EFC_TEST_URL = `http://127.0.0.1:${PORT}/index.html`;
const { openGame, startSolo } = await import('./harness.mjs');
const { browser, page, errors } = await openGame({ settings: { map: 'claudov', mode: 'raid' } });
const ok = (s) => console.log('ok   ' + s);
try {
  await page.waitForFunction(() => ['ready', 'failed'].includes(EFC_MOSIN.state), null, { timeout: 120000, polling: 300 });
  const m = await page.evaluate(() => {
    const i = buildGunModel('mosin'), slide = i.bolt.children.find((o) => !o.isMesh), up = (o) => { i.group.updateMatrixWorld(true); return new THREE.Vector3(0, 1, 0).transformDirection(o.matrixWorld); };
    const z0 = i.bolt.position.z; i.bolt.rotation.z = 1.2; i.bolt.position.z = z0 + 0.09; const b = up(i.bolt), s = up(slide), sz = slide.getWorldPosition(new V3()).z;
    const clip = new THREE.Box3().setFromObject(i.mag), d = WEAPONS.mosin, cal = EFC_SIGHT_CAL.mosin; let tris = 0;
    buildGunModel('mosin').group.traverse((o) => { if (o.isMesh) tris += o.geometry.attributes.position.count / 3; });
    return { state: EFC_MOSIN.state, boltTurns: b.y, slideStays: s.y, pulled: sz - z0, clip: clip.getSize(new V3()).toArray(), tris, level: Math.abs(cal.rear[1] - cal.post[1]),
      len: new THREE.Box3().setFromObject(i.group).getSize(new V3()).z, item: efcCall('item:def', 'w_mosin'), bots: BOT_WEAPONS.includes('mosin'), shots: Math.ceil(100 / propDamage(d, 25)), modes: efcFireModes(d) };
  });
  assert.equal(m.state, 'ready'); assert.ok(m.boltTurns < 0.5 && m.slideStays > 0.999 && Math.abs(m.pulled - 0.09) < 1e-6, 'the handle turns, the cocking piece only slides ' + JSON.stringify(m));
  assert.ok(m.len > 1.2 && m.len < 1.35 && m.clip[1] > 0.06 && m.clip[1] < 0.09, 'real size ' + JSON.stringify(m)); assert.ok(m.tris < 30000 && m.level < 1e-6);
  assert.ok(m.item.noLoot && m.item.value <= 1000 && !m.bots && m.shots === 2, 'only the Marksman carries one (1 Jan 2027) ' + JSON.stringify(m)); assert.deepEqual(m.modes, ['bolt']);
  ok('model baked: 1.23 m, bolt and clip separate, level sights; low value, never loot nor a Warden gun; two body hits at 25 m');

  await page.evaluate(() => { efcCall('stash:setFreeKit', true); efcOn('damage', (dmg, v) => (v && v.isPlayer ? 0 : dmg)); });
  await startSolo(page);
  const kit = await page.evaluate(() => { for (const e of entities) if (!e.isPlayer) e.off = true; const w = curW(); return { w: w.def.id, mag: w.mag, res: w.reserve, slots: PL.ent.arms.slots.length, inv: efcCall('inv:all', EFC.inv).map((i) => i.id + (i.free ? '*' : '')) }; });
  assert.deepEqual(kit, { w: 'mosin', mag: 5, res: 30, slots: 1, inv: ['w_mosin*'] });
  ok('a raid with the free loadout starts with the Mosin, 5 + 30, nothing else');

  const run = await page.evaluate(() => {
    const P = PL.ent, w = curW(), tick = () => { matchTick(1 / 30, false); P.health = 100; };
    const reload = (mag, res) => { P.arms.reload = null; P.arms.boltT = 0; P.arms.autoReload = 0; P.arms.switching = 0; w.mag = mag; w.reserve = res; ctlStartReload(P); const seq = [w.mag]; let t = 0; while ((P.arms.reload || t < 0.1) && t < 10) { tick(); t += 1 / 30; if (w.mag !== seq[seq.length - 1]) seq.push(w.mag); } return { seq, res: w.reserve, t: +t.toFixed(2) }; };
    for (let i = 0; i < 60; i++) tick();
    const times = []; let low = 0;
    PL.adsWant = true; for (let i = 0; i < 45; i++) tick();
    for (let i = 0; i < 240 && w.mag > 1; i++) { const m0 = w.mag; PL.queued = true; tick(); if (w.mag < m0) times.push(i / 30); if (P.arms.boltT > 0.5 && !P.adsActive) low++; }
    PL.queued = false; PL.adsWant = false; for (let i = 0; i < 45; i++) tick();
    return { times, low, clip: reload(0, 30), top: reload(3, 30), short: reload(0, 3) };
  });
  const gaps = run.times.slice(1).map((t, i) => t - run.times[i]);
  assert.ok(run.times.length === 4 && gaps.every((g) => g > 1.2 && g < 1.6), 'one shot per bolt cycle ' + JSON.stringify(run)); assert.ok(run.low > 10, 'the rifle comes down from the eye while the bolt is worked');
  assert.deepEqual(run.clip.seq, [0, 5]); assert.equal(run.clip.res, 25); assert.ok(run.clip.t > 2 && run.clip.t < 2.4);
  assert.deepEqual(run.top.seq, [3, 4, 5]); assert.equal(run.top.res, 28);
  assert.deepEqual(run.short.seq, [0, 1, 2, 3]); assert.equal(run.short.res, 0);
  ok('bolt between shots, clip when empty, single rounds when part full or short of a clip ' + JSON.stringify(run));

  // Knock-down (Vincent, 26 Dec 2026): a hit puts most Wardens on the ground, and shots at the bolt's own pace keep them there
  const kd = await page.evaluate(() => {
    const P = PL.ent, W = WEAPONS.mosin, b = efcWardenBots().find((e) => e.alive && !e.efcShwMade && !e.efcMarksman), dir = new V3(1, 0, 0), tick = () => { matchTick(1 / 30, false); P.health = 100; b.health = 100; };
    const clear = () => { b.efcTip = b.efcStg = b.efcStgS = b.efcProne = b.efcSpz = null; b.health = 100; };
    const hit = (who, name) => { b.lastForce = { dir: dir.clone(), mag: 3, lift: 0.5, part: 'body' }; applyDamage(b, 10, who, name, false, dir); }; // 10: far under the ordinary threshold
    b.off = false; b.pos.set(P.pos.x, P.pos.y, P.pos.z); for (let i = 0; i < 15; i++) tick();
    const share = (who, name, n = 300) => { let k = 0; for (let i = 0; i < n; i++) { clear(); hit(who, name); if (b.efcTip) k++; } clear(); return k / n; };
    const pal = entities.find((e) => !e.isPlayer && e !== b), t0 = pal.team; pal.team = P.team; pal.isRemote = false;
    const out = { mosin: share(P, W.name), ak: share(P, WEAPONS.ak47.name), pal: share(pal, W.name) }; pal.team = t0;
    b.efcShwMade = true; out.shield = share(P, W.name); b.efcShwMade = false;
    clear(); b.efcProne = { t0: MATCH.time, until: MATCH.time + 9, lost: 0 }; const kn = W.knock; W.knock = 1; hit(P, W.name); out.prone = !b.efcProne && !!b.efcTip; clear();
    // locked: a hit every bolt cycle for 12 s, then a hit while he is getting up, then left alone
    let up = 0, fired = 0, t = 0; hit(P, W.name); W.knock = kn;
    for (let i = 1; i <= 360; i++) { if (i % 41 === 0) hit(P, W.name); tick(); if (!b.efcTip) up++; if (b.input.fire || b.input.firePressed) fired++; }
    while (b.efcTip && b.efcTip.phase !== 'up' && t++ < 200) tick();
    out.rising = b.efcTip && b.efcTip.phase; hit(P, W.name); out.again = b.efcTip && b.efcTip.phase;
    for (t = 0; b.efcTip && t < 300; t++) tick();
    return { ...out, up, fired, alone: +(t / 30).toFixed(1) };
  });
  assert.ok(kd.mosin > 0.77 && kd.mosin < 0.93, 'most hits knock him down ' + JSON.stringify(kd)); assert.ok(kd.shield > 0.35 && kd.shield < 0.65, 'the Shield Warden less often ' + JSON.stringify(kd));
  assert.ok(kd.ak === 0 && kd.pal === 0, 'only the Mosin, only in the player\'s hands ' + JSON.stringify(kd)); assert.ok(kd.prone, 'a prone Warden too');
  assert.equal(kd.up, 0, 'never on his feet while hit at the bolt\'s pace'); assert.equal(kd.fired, 0); assert.deepEqual([kd.rising, kd.again], ['up', 'fall'], 'hit while getting up: down again');
  assert.ok(kd.alone > 1.4 && kd.alone < 4, 'left alone, he gets up ' + kd.alone);
  ok('knock-down: ' + JSON.stringify(kd));
  assert.deepEqual(errors, []); console.log('mosin ok');
} finally { await browser.close(); srv.kill(); }
