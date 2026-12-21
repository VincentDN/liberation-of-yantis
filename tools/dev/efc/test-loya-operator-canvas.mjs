// LoYa operator screen canvas, borders, and sounds (Card G31: B1, B2, S28):
// Read tools/dev/efc/test-loya-operator.mjs first; this test does NOT repeat look persistence,
// reduced-motion stillness, edge-stripe CSS, 5-size viewport bounds, or zoom/turn easing.
// Checks at 1280x720 and 1920x1080:
// (a) B1: canvas extends past both sides of .efc-lo-model with a soft gradient mask-image,
// (b) B1: projected rebel + rifle bounds (head to muzzle at zoom=0, head to boots + rifle at zoom=1)
//         stay inside NDC [-1, 1], canvas draws pixels, and left/right canvas edges (x=0, w-1) are transparent,
// (c) B2: canvas and .efc-lo-model have no border, outline, or box-shadow line (normal and keyboard-focused),
// (d) S28: real hover, look step, Done (back), Ready up (confirm), and Quick-op Back (back) each call sfxUi once,
// (e) no page errors.
import assert from 'node:assert/strict';
import { openGame, launchEfcBrowser } from './harness.mjs';

const OP = {
  id: 'op-canvas-1', region: 'north-coast', op: 'raid-depot', map: 'simoun', night: false, seed: 7,
  rebel: { id: 'r2', name: 'Mira Vos', level: 3, perks: {}, cosmetics: { bandana: 1, shirt: 1, pants: 1, hat: 1 } },
};
const SIZES = [[1280, 720], [1920, 1080]];

const browser = await launchEfcBrowser(['--mute-audio']);
const { page, errors } = await openGame({ browser, w: 1280, h: 720, noMap: true, reducedMotion: 'reduce',
  init: 'localStorage.removeItem("loya-rebel-look");' });
page.setDefaultTimeout(90000);
try {
  await page.evaluate((op) => efcEmit('loya:op', op), OP);
  await page.waitForFunction(() => UI.screen === 'loyaop' && EFC_LOYA_OP.drawn);

  for (const [w, h] of SIZES) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => {
      EFC_LOYA_OP.zoom = 0; EFC_LOYA_OP.zoomT = 0;
      EFC_LOYA_OP.drawn = '';
      efcLoyaOpDraw();
    });
    await page.waitForFunction(() => !!EFC_LOYA_OP.drawn && !EFC_LOYA_OP.frame, null, { timeout: 30000 });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

    // (a) B1: wide canvas overlapping both side columns + soft mask-image
    const geom = await page.evaluate(() => {
      const col = document.querySelector('#scr-loyaop .efc-lo-model');
      const cv = col.querySelector('canvas');
      const cr = col.getBoundingClientRect();
      const vr = cv.getBoundingClientRect();
      const cs = getComputedStyle(cv);
      const mask = cs.maskImage || cs.webkitMaskImage || '';
      return {
        colLeft: cr.left, colRight: cr.right, colW: cr.width,
        cvLeft: vr.left, cvRight: vr.right, cvW: vr.width,
        cvAttrW: cv.width, cvAttrH: cv.height,
        mask,
      };
    });
    assert.ok(geom.cvW > geom.colW + 20, `${w}x${h}: canvas wider than middle column (${geom.cvW} vs ${geom.colW})`);
    assert.ok(geom.cvLeft < geom.colLeft - 5, `${w}x${h}: canvas extends left of middle column (${geom.cvLeft} vs ${geom.colLeft})`);
    assert.ok(geom.cvRight > geom.colRight + 5, `${w}x${h}: canvas extends right of middle column (${geom.cvRight} vs ${geom.colRight})`);
    assert.match(geom.mask, /linear-gradient/i, `${w}x${h}: soft linear-gradient mask: ${geom.mask}`);
    assert.match(geom.mask, /transparent|rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/i, `${w}x${h}: mask fades to transparent: ${geom.mask}`);

    // (b) B1: projected bounding box at default angle (zoom=0 waist-up: X and top inside, bottom fades at waist; zoom=1 full rebel: X and Y inside)
    const proj = await page.evaluate(() => {
      const S = EFC_LOYA_OP;
      const cv = S.canvas;
      const col = cv.parentElement.getBoundingClientRect();
      const fit = Math.min(0.75, col.width / Math.max(1, col.height));
      const dw = cv.width, dh = cv.height;
      const skin = S.skin, key = efcLoyaOpGun();
      const scene = vwScene(), M = skinPvModel(skin);
      skinPvPlace(M, key);
      const gv = M.gun.visible;
      M.gun.visible = true;
      efcLoyaIdlePose(M, key, 0);
      layoutSoldier(M, true);
      skinSkel(M);
      M.root.updateMatrixWorld(true);
      const isVis = (o) => { let c = o; while (c) { if (!c.visible) return false; c = c.parent; } return true; };

      const measure = (zoom, includeLegs) => {
        scene.cam.aspect = dw / dh;
        scene.cam.updateProjectionMatrix();
        const [A, B] = EFC_LOYA_OP_CAM;
        const height = lerp(A.height, B.height, zoom);
        const d = (height / 2) / Math.tan(THREE.MathUtils.degToRad(VW_FOV) / 2) * Math.max(1, 0.7 / fit);
        vwCamPlace(scene.cam, S.angle + Math.PI / 2, lerp(A.pitch, B.pitch, zoom), d, new V3(0, lerp(A.y, B.y, zoom), 0));
        scene.cam.updateMatrixWorld(true);

        const v = new V3();
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        let pts = 0;
        const addPt = (wp) => {
          const p = wp.clone().project(scene.cam);
          if (p.x < minX) minX = p.x;
          if (p.x > maxX) maxX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.y > maxY) maxY = p.y;
          pts++;
        };
        const head = M.bones[SB.HEA].getWorldPosition(new V3());
        addPt(new V3(head.x, head.y + 0.22, head.z)); // top of head / hat crown
        M.gun.traverse((obj) => {
          if (!obj.isMesh || !obj.geometry?.attributes?.position || !isVis(obj)) return;
          const pos = obj.geometry.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
            addPt(v);
          }
        });
        if (includeLegs) {
          for (const b of M.bones) {
            if (!b) continue;
            addPt(b.getWorldPosition(new V3()));
          }
          addPt(new V3(0, 0, 0));
        }
        return { minX: +minX.toFixed(4), maxX: +maxX.toFixed(4), minY: +minY.toFixed(4), maxY: +maxY.toFixed(4), pts };
      };

      const z0 = measure(0, false);
      const z1 = measure(1, true);
      M.gun.visible = gv;

      // Pixel check on the rendered default zoom=0 canvas: vwDraw paints an opaque backdrop (CSS mask-image fades the edges),
      // so compare RGB against the top-left backdrop pixel to verify the rebel rendered and does not touch left/right/top edges.
      const ctx = cv.getContext('2d');
      const img = ctx.getImageData(0, 0, dw, dh).data;
      const br = img[0], bg = img[1], bb = img[2];
      const isFg = (idx) => Math.abs(img[idx] - br) + Math.abs(img[idx + 1] - bg) + Math.abs(img[idx + 2] - bb) > 12;
      let fgPixels = 0, leftClip = 0, rightClip = 0, topClip = 0;
      for (let y = 0; y < dh; y++) {
        if (isFg((y * dw + 0) * 4)) leftClip++;
        if (isFg((y * dw + (dw - 1)) * 4)) rightClip++;
      }
      for (let x = 0; x < dw; x++) {
        if (isFg(x * 4)) topClip++;
      }
      for (let i = 0; i < img.length; i += 4) if (isFg(i)) fgPixels++;
      return { angle: S.angle, z0, z1, fgPixels, leftClip, rightClip, topClip, dw, dh };
    });

    console.log(`${w}x${h} framing`, JSON.stringify({ angle: proj.angle, z0: proj.z0, z1: proj.z1, fgPixels: proj.fgPixels }));
    assert.ok(proj.z0.pts > 20, `${w}x${h}: projected head+gun vertices`);
    assert.ok(proj.z0.minX >= -1 && proj.z0.maxX <= 1 && proj.z0.maxY <= 1,
      `${w}x${h}: zoom=0 head+rifle clipped horizontally or at top outside NDC [-1,1]: ${JSON.stringify(proj.z0)}`);
    assert.ok(proj.z1.minX >= -1 && proj.z1.maxX <= 1 && proj.z1.minY >= -1 && proj.z1.maxY <= 1,
      `${w}x${h}: zoom=1 full rebel+rifle clipped outside NDC [-1,1]: ${JSON.stringify(proj.z1)}`);
    assert.ok(proj.fgPixels > 1000, `${w}x${h}: canvas has rendered rebel pixels (${proj.fgPixels})`);
    assert.equal(proj.leftClip, 0, `${w}x${h}: no foreground pixels clipped at left canvas edge`);
    assert.equal(proj.rightClip, 0, `${w}x${h}: no foreground pixels clipped at right canvas edge`);
    assert.equal(proj.topClip, 0, `${w}x${h}: no foreground pixels clipped at top canvas edge`);

    // (c) B2: no border, outline, or box-shadow line on canvas or .efc-lo-model (normal & focused)
    const checkNoLines = () => page.evaluate(() => {
      const col = document.querySelector('#scr-loyaop .efc-lo-model');
      const cv = col.querySelector('canvas');
      const read = (el) => {
        const s = getComputedStyle(el);
        return {
          borders: ['Top', 'Right', 'Bottom', 'Left'].map((k) => s['border' + k + 'Style'] === 'none' ? '0px' : s['border' + k + 'Width']),
          outline: s.outlineStyle === 'none' ? '0px' : s.outlineWidth,
          boxShadow: s.boxShadow,
        };
      };
      return { col: read(col), cv: read(cv), activeIsCv: document.activeElement === cv };
    });

    const linesNormal = await checkNoLines();
    for (const key of ['col', 'cv']) {
      assert.deepEqual(linesNormal[key].borders, ['0px', '0px', '0px', '0px'], `${w}x${h} normal ${key} borders`);
      assert.equal(linesNormal[key].outline, '0px', `${w}x${h} normal ${key} outline`);
      assert.equal(linesNormal[key].boxShadow, 'none', `${w}x${h} normal ${key} boxShadow`);
    }

    // Real keyboard Tab focus (:focus-visible). Note: arrow-key body.kbnav / body.padnav focus still inherits
    // shell.html:1194 box-shadow because 92c-efc-loya-operator-css.js:42 only clears outline on :focus-visible (logged for G23).
    await page.locator('#efcLoActs [data-lo="island"]').focus();
    await page.keyboard.press('Tab');
    const linesFocus = await checkNoLines();
    assert.equal(linesFocus.activeIsCv, true, `${w}x${h}: Tab moved focus onto canvas`);
    for (const key of ['col', 'cv']) {
      assert.deepEqual(linesFocus[key].borders, ['0px', '0px', '0px', '0px'], `${w}x${h} focus ${key} borders`);
      assert.equal(linesFocus[key].outline, '0px', `${w}x${h} focus ${key} outline`);
      assert.equal(linesFocus[key].boxShadow, 'none', `${w}x${h} focus ${key} boxShadow`);
    }
    await page.evaluate(() => { document.activeElement?.blur?.(); });
  }

  // (d) S28: UI sounds fire once per real action (hover, tick, back on Done, confirm on Ready up, back on Quick-op Back).
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => {
    window.__snd = [];
    const orig = sfxUi;
    window.sfxUi = (k) => { window.__snd.push(k); return orig(k); };
    efcProvide('loya:start', () => {});
  });

  await page.mouse.move(10, 10);
  await page.evaluate(() => { window.__snd.length = 0; });
  await page.hover('#efcLoActs [data-lo="loadout"]');
  const hoverCalls = await page.evaluate(() => window.__snd.splice(0));
  assert.equal(hoverCalls.filter((k) => k === 'hover').length, 1, `hover fired once: ${JSON.stringify(hoverCalls)}`);

  await page.click('#efcLoActs [data-lo="rebel"]');
  await page.waitForFunction(() => document.querySelectorAll('#efcLoActs .efc-lo-row').length > 0, null, { timeout: 10000 });
  await page.evaluate(() => { window.__snd.length = 0; });
  await page.click('#efcLoActs .efc-lo-step[data-lo="next"][data-slot="hat"]');
  const tickCalls = await page.evaluate(() => window.__snd.splice(0));
  assert.equal(tickCalls.filter((k) => k === 'tick').length, 1, `look step tick fired once: ${JSON.stringify(tickCalls)}`);

  await page.evaluate(() => { window.__snd.length = 0; });
  await page.click('#efcLoActs [data-lo="done"]');
  const doneCalls = await page.evaluate(() => window.__snd.splice(0));
  assert.equal(doneCalls.filter((k) => k === 'back').length, 1, `Done back fired once: ${JSON.stringify(doneCalls)}`);

  await page.evaluate(() => { window.__snd.length = 0; });
  await page.click('#efcLoActs [data-lo="ready"]');
  const readyCalls = await page.evaluate(() => window.__snd.splice(0));
  assert.equal(readyCalls.filter((k) => k === 'confirm').length, 1, `Ready up confirm fired once: ${JSON.stringify(readyCalls)}`);

  await page.evaluate(() => {
    efcEmit('loya:op', { id: 'quick-snd', op: 'raid', map: 'claudov', quick: true, rebel: { id: 'r1', name: 'Rebel', level: 1 } });
  });
  await page.waitForFunction(() => UI.screen === 'loyaop' && EFC_LOYA_OP.op.quick === true, null, { timeout: 10000 });
  await page.evaluate(() => { window.__snd.length = 0; });
  await page.click('#efcLoActs [data-lo="island"]');
  const backCalls = await page.evaluate(() => window.__snd.splice(0));
  assert.equal(backCalls.filter((k) => k === 'back').length, 1, `Quick-op Back fired once: ${JSON.stringify(backCalls)}`);

  // (e) No page errors.
  assert.deepEqual(errors, []);
  console.log('operator canvas ok', JSON.stringify({ sizes: SIZES.map(([w, h]) => `${w}x${h}`) }));
} finally {
  await browser.close();
}
