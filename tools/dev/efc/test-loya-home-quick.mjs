// The camp loads only what a camp has (98m4, GREATEST.md W112): no enemy guns, looks or item pictures, no raid sound packs, no shaders of raid
// things, and every shader it does need is built on the loading screen, not in the first picture; a raid on the same map afterwards gets it all.
// Headless, muted. python3 build.py; node tools/dev/efc/test-loya-home-quick.mjs [settlement]
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
import { homeSave } from './loya-home-save.mjs';
const at = process.argv[2] || 'oros', browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({
  browser, w: 320, h: 180, hash: `#camp=The%20camp&at=${at}`, noMap: true, settings: { map: 'simoun', quality: 'high', dynres: false },
  init: `localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(homeSave()))});`,
});
try {
  await page.waitForFunction(() => MATCH.state === 'playing' && EFC_HOME.on && efcRaidLive(), null, { timeout: 300000, polling: 200 });
  const r = await page.evaluate(() => {
    EFC.loya.test = true; window.requestAnimationFrame = () => 0; for (let i = 0; i < 10; i++) matchTick(1 / 30, false);
    const had = new Set(renderer.info.programs), fire = flashLights.filter((f) => f.light.visible).length; updateShadows(); renderer.shadowMap.needsUpdate = true; composer.render(0);
    return {
      late: renderer.info.programs.filter((p) => !had.has(p)).map((p) => p.name || p.type), programs: had.size, fire, lights: RQ.q.lights, warm: EFC_GUNWARM.last, packs: [...EFC_HOME_QUICK.quiet].filter((k) => SFX.state.has(k)),
      containers: EFC_WM.meshes.size, folk: EFC_FOLK.list.length, groups: scene.children.filter((o) => o.name === 'camp').length, unknown: [...EFC_HOME_QUICK.quiet].filter((k) => !SFX_PACKS[k]), flags: [EFC_HOME.on, EFC_HOME.built],
    };
  });
  console.log(JSON.stringify(r));
  assert.ok(r.late.length <= 1, `built in the first picture: ${r.late}`); assert.ok(r.programs < 110, `${r.programs} shaders for a camp (a raid has about 160)`);
  assert.equal(r.fire, r.lights, "the fire's light is on: the shaders built are the ones that are used");
  assert.equal(r.warm, null, 'no guns, looks or pictures of a raid'); assert.deepEqual(r.packs, [], 'no raid sounds'); assert.deepEqual(r.unknown, [], 'the packs left out exist'); assert.equal(r.containers, 0);
  assert.equal(r.folk, 11); assert.equal(r.groups, 1, 'the people are placed once');

  // home, then a raid on the same map: everything the camp left out is there
  await page.evaluate(() => efcCall('raid:leave')); await page.waitForFunction(() => EFC_HOME.went === 'island' && !EFC_HOME.on, null, { timeout: 60000 });
  const raid = await page.evaluate(async () => {
    const id = EFC_HOME.map; await mapEnsure(id);
    return { built: EFC_HOME.built, guns: EFC_GUNWARM.last && EFC_GUNWARM.last.keys.length, looks: EFC_GUNWARM.last && EFC_GUNWARM.last.looks.skins.length, asked: ['barks', 'realism_fire'].every((k) => !AU.ctx || SFX.state.has(k)), lit: flashLights.some((f) => f.light.visible), programs: renderer.info.programs.length };
  });
  console.log(JSON.stringify(raid));
  assert.equal(raid.built, false); // (the men the camp sent away stay away on this page until a raid places them, so only the two guns every raid builds; the game itself goes to the island's page in between)
  assert.ok(raid.guns >= 2 && raid.looks > 5, 'the raid builds its guns and its enemies'); assert.ok(raid.asked, 'and its sounds'); assert.equal(raid.lit, false); assert.ok(raid.programs > r.programs + 30);
  assert.deepEqual(errors, []); console.log('test-loya-home-quick ok');
} finally { await browser.close(); }
