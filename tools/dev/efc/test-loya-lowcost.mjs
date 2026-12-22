// LoYa W97: Low and Medium cost less than High (89m-efc-loya-lowcost.js). The far shadow maps take turns while you walk, the ground casts no
// shadow, small things stay out of the farthest map also when it is drawn alone (89g), the near map takes thinned shapes and outfits are half
// size at Low; High is as it was; a change of quality in mid-raid builds no shader. Headless, muted.
// Usage: python3 build.py; node tools/dev/efc/test-loya-lowcost.mjs
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';
const { browser, page, errors } = await openGame({ noMap: true, browser: await launchEfcBrowser(['--mute-audio']), w: 320, h: 180, settings: { map: 'roadblock', mode: 'raid', quality: 'low', dynres: false } });
try {
  const r = await page.evaluate(async () => {
    LOCK.fallback = true; window.requestAnimationFrame = () => 1; await mapEnsure('roadblock'); startMatch({}); for (let i = 0; i < 20; i++) matchTick(1 / 30, false);
    const rb = renderer.renderBufferDirect, tri = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3, p = PL.ent.pos;
    // a walk that turns, 12 pictures; which maps were drawn, what was in each, how many triangles
    const walk = (due) => {
      const cams = csm.lights.map((l) => l.shadow.camera), out = { maps: [], tris: 0, ground: 0, small: [0, 0, 0] };
      for (let k = 0; k < 13; k++) {
        camera.position.set(p.x + k * 0.1, p.y + 1.65, p.z); camera.rotation.set(0, k * 0.06, 0, 'YXZ'); camera.updateMatrixWorld(); updateSoldierLods(); updateShadows(); updatePostFx();
        if (due) csm.lights.forEach((l, i) => { l.shadow.needsUpdate = due.includes(i); });
        if (k) out.maps.push(csm.lights.map((l) => +l.shadow.needsUpdate).join(''));
        renderer.renderBufferDirect = function (cam, sc, geo, mat, o) { const i = cams.indexOf(cam); if (k) { out.tris += tri(geo) * (o.isInstancedMesh ? o.count : 1); if (i >= 0) { if (/^map:ground/.test(o.name)) out.ground++; if (o.layers.mask === 1 << LAYER_NEAR) out.small[i]++; } } return rb.apply(this, arguments); };
        renderFrame(0); renderer.renderBufferDirect = rb;
      }
      return out;
    };
    const set = (q, off) => { EFC_LOW.off = !!off; Settings.quality = q; qualityReset(); return { turn: +(2 * Math.acos(SHADOW_STAGGER.maxTurn)).toFixed(3), px: EFC_LITE.farPx, lights: RQ.q.lights }; };
    const out = { skins: Object.entries(GEAR.maps).filter(([k]) => k.endsWith('tp')).map(([, T]) => T.map.image.width), arms: Object.entries(GEAR.maps).filter(([k]) => k.endsWith('fp')).map(([, T]) => T.map.image.width), steps: {}, walk: {} };
    for (const q of ['low', 'medium', 'high']) { out.steps[q] = set(q); out.walk[q] = walk(); }
    out.steps.off = set('low', true); out.walk.off = walk();
    set('low'); out.alone = [walk([1]).small, walk([2]).small]; set('high'); out.aloneHigh = [walk([1]).small, walk([2]).small];
    // auto quality on its way down in a raid: lit and unlit pictures of every profile build nothing new
    const lit = () => { for (const on of [true, false]) { setFlashLightsVisible(on); updateShadows(); updatePostFx(); renderFrame(0); } }, P = () => renderer.info.programs.length;
    set('low'); lit(); const n = P(); for (const q of ['medium', 'medium2', 'high', 'low']) { set(q); lit(); } out.programs = [n, P()];
    set('medium', true); lit(); out.programsOff = P();
    return out;
  });
  console.log(JSON.stringify(r));
  assert.ok(r.skins.length > 3 && r.skins.every((n) => n === 512), 'outfits at half size'); assert.ok(r.arms.every((n) => n === 1024), 'your own sleeves are not');
  assert.deepEqual([r.steps.low.turn, r.steps.medium.turn, r.steps.high.turn, r.steps.high.px, r.steps.off.turn, r.steps.off.px], [0.12, 0.08, 0.026, 55, 0.026, 55]);
  const all = (q) => r.walk[q].maps.filter((m) => m === '111').length;
  assert.ok(all('low') <= 3 && all('medium') <= 3 && all('high') >= 10, 'the far maps take turns at Low and Medium in a brisk turn'); assert.ok(r.walk.low.maps.every((m) => m[0] === '1'), 'the near one is always new');
  assert.equal(r.walk.low.ground + r.walk.medium.ground, 0, 'no ground in the shadows'); assert.ok(r.walk.high.ground > 0 && r.walk.off.ground > 0, 'High as before');
  assert.ok(r.walk.low.tris < r.walk.off.tris * 0.92 && r.walk.medium.tris < r.walk.high.tris * 0.92, 'fewer triangles');
  assert.equal(r.alone[0][1] + r.alone[1][2], 0, 'Low: small things only in the near map'); assert.ok(r.aloneHigh[0][1] > 0); assert.equal(r.aloneHigh[1][2], 0, 'High: never in the farthest');
  assert.equal(r.programs[1], r.programs[0], 'a change of quality builds nothing'); assert.ok(r.programsOff > r.programs[1], '(and would have)');
  assert.deepEqual(errors, []); console.log('test-loya-lowcost ok');
} finally { await browser.close(); }
