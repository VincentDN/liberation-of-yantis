// S47 gunship prop (Vincent 11 Dec): every raid map gets a burnt-out gunship wreck as set dressing on open ground, away from inserts,
// extracts, loot and guard posts, with collision boxes; a forced fly-over crosses the map at altitude and leaves cleanly; it never
// shoots and is not an engine killstreak helicopter. Headless and muted: node tools/dev/efc/test-loya-gunship.mjs [map ...]
import assert from 'node:assert/strict';
import { openGame, startSolo, simRun, launchEfcBrowser } from './harness.mjs';

const maps = process.argv.slice(2).length ? process.argv.slice(2) : ['claudov', 'sable', 'simoun', 'meltem', 'givre', 'lotissement', 'floreal'];
const browser = await launchEfcBrowser(['--mute-audio']);
try {
  for (const map of maps) {
    const { page, errors } = await openGame({ browser, settings: { map } });
    page.setDefaultTimeout(120000);
    await page.evaluate(() => { EFC_GUNSHIP.force = 'now'; });
    await startSolo(page);
    const s0 = await page.evaluate(() => efcCall('gunship:state'));
    assert.ok(s0.wreck, map + ': a wreck is placed');
    assert.ok(s0.wreck.boxes >= 4, map + ': the wreck has collision boxes');
    const near = await page.evaluate(() => {
      const md = efcCall('map:data'), w = EFC_GUNSHIP.wreckObj.spot;
      return [...(md.inserts || []), ...(md.extracts || [])].map((q) => Math.hypot(q.x - w.x, q.z - w.z)).reduce((a, b) => Math.min(a, b), 1e9);
    });
    assert.ok(near >= 9, map + ': the wreck keeps away from inserts and extracts (' + near.toFixed(1) + ' m)');
    // a body walking into the hull is stopped
    const blocked = await page.evaluate(() => {
      const b = EFC_GUNSHIP.wreckObj.boxes[1], p = new V3((b.x0 + b.x1) / 2, b.y0 + 0.2, (b.z0 + b.z1) / 2), q = p.clone();
      collideCircle(p, 0.36, 1.75); return p.distanceTo(q) > 0.1 || groundHeight(q.x, q.z, b.y1) >= b.y1 - 0.01;
    });
    assert.ok(blocked, map + ': the hull blocks or carries a body');
    await simRun(page, 1);
    const s1 = await page.evaluate(() => efcCall('gunship:state'));
    assert.ok(s1.flying, map + ': the forced fly-over starts');
    assert.equal(await page.evaluate(() => KS.helis.length), 0, map + ': no killstreak helicopter (no combat)');
    await simRun(page, 13);
    const s2 = await page.evaluate(() => efcCall('gunship:state'));
    assert.ok(!s2.flying, map + ': the fly-over has left after its pass');
    assert.equal(await page.evaluate(() => scene.children.filter((o) => o.name === 'gunship fly-over').length), 0, map + ': its mesh is gone');
    await page.evaluate(() => toMenu());
    assert.equal(await page.evaluate(() => scene.children.filter((o) => o.name === 'gunship wreck').length), 0, map + ': the wreck leaves with the raid');
    assert.equal(await page.evaluate(() => [...EFC_RUNTIME_BOXES.keys()].filter((k) => k.startsWith('gunship')).length), 0, map + ': its boxes too');
    assert.deepEqual(errors, []);
    console.log(map, 'ok', s0.wreck);
    await page.close();
  }
  console.log('Gunship passed');
} finally {
  await browser.close();
}
