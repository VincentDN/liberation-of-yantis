// Seahorse flags over freed places and camp (G47): checks defending a freed town vs raiding it while occupied,
// walking the camp, plain green fallback with no console errors when yantis-flag.png fails to load,
// and renderer texture count across four consecutive defence map changes.
// Usage: python3 build.py; node tools/dev/efc/test-loya-seahorse.mjs   (run with EFC_SEED=1, 2, 3)
import assert from 'node:assert/strict';
import path from 'node:path';
import { serve } from './loya-screens-lib.mjs';
import { homeSave } from './loya-home-save.mjs';

let localSrv = null;
if (!process.env.EFC_TEST_URL) {
  localSrv = await serve(path.resolve('dist'));
  process.env.EFC_TEST_URL = localSrv.url + '/index.html';
}
const { openGame, launchEfcBrowser } = await import('./harness.mjs');

const runDef = async (page, map, defend, id) =>
  page.evaluate(
    async ({ map, defend, id }) => {
      efcSumHide();
      if (MATCH.state !== 'menu') toMenu();
      const op = {
        id,
        region: 'agia-marina',
        op: defend ? 'ambush' : 'checkpoint',
        level: 'hilltop',
        map,
        ...(defend ? { defend } : {}),
        strength: 10,
        night: false,
        seed: 5,
        rebel: { id: 'player', name: 'Ana', perks: {} },
        allies: [
          { id: 'mila', name: 'Mila', class: 'marksman', level: 2 },
          { id: 'dragan', name: 'Dragan', class: 'machinegunner', level: 2 },
        ],
      };
      efcEmit('loya:op', op);
      efcCall('loya:start', { op, rebel: op.rebel });
      Settings.map = op.map;
      await mapEnsure(op.map);
      startMatch({});
      for (let i = 0; i < 3; i++) matchTick(1 / 30, false);
      renderFrame(0);
    },
    { map, defend, id },
  );

const browser = await launchEfcBrowser(['--mute-audio']);
try {
  // 1, 2 & 5. Defending a freed town flies the seahorse flag; occupied raid does not; four defence map changes keep textures steady.
  {
    const { page, errors } = await openGame({ browser, noMap: true, w: 320, h: 180, settings: { map: 'roadblock', mode: 'raid', difficulty: 1 } });
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 0;
      EFC.loya.test = true;
      EFC_LOYA_RAID.test = true;
      LOCK.fallback = true;
    });

    await runDef(page, 'roadblock', 'Marezha', 'op-shf-def1');
    await page.waitForFunction(() => EFC_SHF.im && EFC_SHF.im.complete && EFC_SHF.im.naturalWidth > 0, null, { timeout: 30000 });
    const def1 = await page.evaluate(() => ({
      hasMat: !!MAT.efcSeahorse,
      hasTex: !!TEX.efcSeahorse?.map,
      toiles: TOILES.filter((t) => t.mesh.material.map === TEX.efcSeahorse?.map).length,
      texCount: renderer.info.memory.textures,
    }));
    assert.equal(def1.hasMat, true, 'defence creates efcSeahorse material');
    assert.equal(def1.hasTex, true, 'defence creates efcSeahorse texture');
    assert.ok(def1.toiles > 0, 'defended town flags use seahorse cloth');

    // Occupied raid on the same town (roadblock, no defend).
    await runDef(page, 'roadblock', null, 'op-shf-occ');
    const occ = await page.evaluate(() => ({
      hasMat: !!MAT.efcSeahorse,
      toiles: TOILES.filter((t) => t.mesh.material.map === TEX.efcSeahorse?.map).length,
    }));
    assert.equal(occ.hasMat, false, 'occupied raid does not use efcSeahorse material');
    assert.equal(occ.toiles, 0, 'occupied town flags do not use seahorse cloth');

    // Four defences total (roadblock #1 = def1.texCount, then village #1, roadblock #2, village #2).
    const counts = [def1.texCount];
    for (const [i, [m, town]] of [
      ['village', 'Lithia'],
      ['roadblock', 'Marezha'],
      ['village', 'Lithia'],
    ].entries()) {
      await runDef(page, m, town, `op-shf-loop-${i}`);
      counts.push(await page.evaluate(() => renderer.info.memory.textures));
    }
    console.log('seahorse tex counts (roadblock, village, roadblock, village):', JSON.stringify(counts));
    assert.ok(
      counts[2] <= counts[0] + 2 && counts[3] <= counts[1] + 2,
      `textures grew across repeated defences: ${JSON.stringify(counts)}`,
    );
    assert.deepEqual(errors, [], 'no errors in defence/occupied/loop checks');
    await page.close();
  }

  // 3. Walking the camp uses the seahorse cloth.
  {
    const save = homeSave();
    const { page, errors } = await openGame({
      browser,
      hash: '#camp=Oros%20Camp',
      noMap: true,
      w: 320,
      h: 180,
      settings: { map: 'simoun' },
      init: `if (!localStorage.getItem('loya-campaign-v1')) localStorage.setItem('loya-campaign-v1', ${JSON.stringify(JSON.stringify(save))});`,
    });
    await page.waitForFunction(() => MATCH.state === 'playing' && EFC_HOME.on && efcRaidLive(), null, { timeout: 300000, polling: 200 });
    await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
    await page.waitForFunction(() => EFC_SHF.im && EFC_SHF.im.complete && EFC_SHF.im.naturalWidth > 0, null, { timeout: 30000 });
    const camp = await page.evaluate(() => {
      let meshHits = 0;
      scene.traverse((o) => {
        if (!o.isMesh) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        if (mats.some((m) => m === MAT.efcSeahorse || (m && m.map && m.map === TEX.efcSeahorse?.map))) meshHits++;
      });
      return {
        hasMat: !!MAT.efcSeahorse,
        hasTex: !!TEX.efcSeahorse?.map,
        toiles: TOILES.filter((t) => t.mesh.material.map === TEX.efcSeahorse?.map).length,
        meshHits,
      };
    });
    assert.equal(camp.hasMat, true, 'camp uses efcSeahorse material');
    assert.equal(camp.hasTex, true, 'camp creates efcSeahorse texture');
    assert.ok(camp.toiles > 0 || camp.meshHits > 0, `camp flags/banners use seahorse cloth: ${JSON.stringify(camp)}`);
    assert.deepEqual(errors, [], 'no errors in camp check');
    await page.close();
  }

  // 4. Image fails to load -> plain green cloth, no console or page errors.
  {
    const noFlagBrowser = {
      newPage: async (opts) => {
        const p = await browser.newPage(opts);
        const origGoto = p.goto.bind(p);
        p.goto = async (url, options) => {
          // Register after harness.mjs's catch-all route so Playwright's LIFO matching aborts the flag image first.
          await p.route('**/yantis-flag.png', (r) => r.abort());
          return origGoto(url, options);
        };
        return p;
      },
      close: () => browser.close(),
    };
    const { page, errors } = await openGame({ browser: noFlagBrowser, noMap: true, w: 320, h: 180, settings: { map: 'roadblock', mode: 'raid', difficulty: 1 } });
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 0;
      EFC.loya.test = true;
      EFC_LOYA_RAID.test = true;
      LOCK.fallback = true;
    });
    await runDef(page, 'roadblock', 'Marezha', 'op-shf-fail');
    await page.waitForTimeout(500);
    const px = await page.evaluate(() => {
      const img = TEX.efcSeahorse?.map?.image;
      if (!img) return null;
      const g = img.getContext('2d');
      return Array.from(g.getImageData(10, 10, 1, 1).data);
    });
    assert.deepEqual(px, [14, 79, 71, 255], `expected plain EFC_SHF.green (#0e4f47), got ${JSON.stringify(px)}`);
    assert.deepEqual(errors, [], 'no errors when flag image fails to load');
    await page.close();
  }

  console.log('ok   loya-seahorse: defence, occupied, camp, missing-image plain green, texture count stable');
} finally {
  await browser.close();
  localSrv?.close();
}
