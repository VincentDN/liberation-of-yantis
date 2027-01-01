// One-off soldier models let go of what the graphics card holds for them (89k-efc-loya-soldier-drop.js): three scouting walks through the
// same town, each with its townspeople (99e), leave the same number of textures behind. Before the fix every walk left one bone texture
// per townsperson. Headless and muted.
// node tools/dev/efc/test-loya-soldier-drop.mjs [map]
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';
const map = process.argv[2] || 'meltem';
const { browser, page, errors } = await openGame({ settings: { map } });
try {
  const r = await page.evaluate(async (map) => {
    EFC.loya.test = true; EFC_LOYA_RAID.test = true; window.requestAnimationFrame = () => 0;
    const walk = async (k) => {
      efcSumHide(); EFC_LOYA_RAID.result = null; Math.random = efcRng(3 + k);
      const op = { id: 'drop' + k, region: 'vrisi', op: 'raid', map, night: false, seed: 5, scout: true, free: true, allies: [], volunteers: [], rebel: { id: 'player', name: 'Ana', level: 1, perks: {}, cosmetics: {} } };
      efcCall('loya:start', { op, rebel: op.rebel }); LOCK.fallback = true; startMatch({});
      const people = EFC_TOWN.on.length;
      for (let i = 0; i < 90 && MATCH.state === 'playing'; i++) { PL.ent.health = 100; matchTick(1 / 30, false); if (i % 30 === 0) frame(performance.now()); }
      toMenu(); frame(performance.now()); await new Promise((r) => setTimeout(r, 100));
      return { people, textures: renderer.info.memory.textures, left: EFC_TOWN.on.length, inScene: scene.children.filter((o) => o.name === 'townsperson').length };
    };
    const W = [await walk(0), await walk(1), await walk(2)];
    if (W[2].textures !== W[1].textures) W.push(await walk(3)); // (one late picture may arrive once; a leak grows with every walk)
    return W;
  }, map);
  console.log(JSON.stringify(r));
  assert.ok(r.every((w) => w.people >= 4), 'each walk has its townspeople: ' + r.map((w) => w.people));
  assert.ok(r.every((w) => w.left === 0 && w.inScene === 0), 'nobody is left in the world after a walk');
  assert.ok(r.at(-1).textures <= r.at(-2).textures, `another walk leaves no more textures than the one before (${r.map((w) => w.textures)})`);
  assert.deepEqual(errors, [], 'no page errors');
  console.log('test-loya-soldier-drop ok');
} finally { await browser.close(); }
