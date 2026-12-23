// W103, W121: things that stayed on the graphics card when a map goes. A gun that is let go (89l) takes its magazine's pieces with it, and the
// forest road and Elatos ridge give back their field of bent grass (a 576 x 576 texture a load), so the next map's plants do not read it.
// And every defence used to make its own flag pictures (98d). Headless and muted, about two minutes. node tools/dev/efc/test-loya-letgo-rest.mjs
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';
const { browser, page, errors } = await openGame({ settings: { map: 'forest', mode: 'raid' }, w: 320, h: 180, init: 'window.EFC_DEPRECATED_MAPS = true;' });
try {
  const to = async (m) => { await page.evaluate((m) => { Settings.map = m; return mapEnsure(m); }, m); await page.waitForFunction((m) => MAPL.id === m && MAPL.state === 'ready', m, { timeout: 300000 }); };
  await page.waitForFunction(() => MAPL.id === 'forest' && MAPL.state === 'ready', null, { timeout: 300000 });
  const before = await page.evaluate(async () => {
    await EFC_LAZY.promise;
    window.__gone = 0; window.__bend = BEND.tex; BEND.tex.addEventListener('dispose', () => (window.__bendGone = true));
    // a gun nobody holds, with a magazine of its own
    const raid = new Set((EFC_GUNWARM.last && EFC_GUNWARM.last.keys) || []);
    const key = Object.keys(WEAPONS).find((k) => !efcLetGoHeld().has(k) && !raid.has(k) && Object.values(worldGunGeometry(k).mag.hi).some(Boolean));
    const G = worldGunGeometry(key), mags = [...Object.values(G.mag.hi), ...Object.values(G.mag.lo)].filter(Boolean);
    for (const g of mags) g.addEventListener('dispose', () => window.__gone++);
    EFC_LETGO.guns = 0; const went = efcLetGoGuns().includes(key);
    return { key, went, gone: window.__gone, cached: !!WORLD_GUN_GEO[key], mags: mags.length, bend: BEND.on, tex: !!BEND.tex };
  });
  assert.ok(before.key && before.mags > 0, 'a gun with a magazine of its own was built');
  assert.ok(before.went && !before.cached, 'the gun was let go');
  assert.equal(before.gone, before.mags, 'and every piece of its magazine with it');
  assert.ok(before.bend && before.tex, 'the forest road has its field of bent grass');
  await to('village');
  const after = await page.evaluate((key) => ({ bendGone: !!window.__bendGone, on: BEND.on, neutral: LIVE_U.tLvB.value === BEND_NEUTRAL }), before.key);
  assert.ok(after.bendGone && !after.on && after.neutral, 'the bent grass of the forest road is given back, and the village does not read it');
  await to('elatos'); await page.evaluate(() => { window.__bendGone = false; BEND.tex.addEventListener('dispose', () => (window.__bendGone = true)); });
  await to('village');
  assert.ok(await page.evaluate(() => window.__bendGone && !BEND.on), 'Elatos ridge gives its field back too');
  // W121: the flag of a defence (98d) is one pair of pictures for every defence, not a new pair each time
  assert.ok(await page.evaluate(() => { const a = { flagMat: new THREE.MeshBasicMaterial() }, b = { flagMat: new THREE.MeshBasicMaterial() }; efcDefFlagMaps(a); efcDefFlagMaps(b); return a.maps.ours === b.maps.ours && a.maps.theirs === b.maps.theirs && a.flagMat.map === a.maps.ours; }), 'two defences share their flag pictures');
  assert.deepEqual(errors, []);
  console.log('test-loya-letgo-rest ok', before.key, before.mags, 'magazine pieces');
} finally { await browser.close(); }
