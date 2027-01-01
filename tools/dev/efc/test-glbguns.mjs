// Low-poly test rifles (src/efc/18d-efc-glbguns.js), retired on 1 Jan 2027: every file still loads and bakes for whoever needs the model, and none
// can be had any more; the G3's optic is split off.
// Needs python3 build.py; serves dist/ itself. node tools/dev/efc/test-glbguns.mjs [sides.png]:
// a side view of every gun with its anchors (magenta: grips, magazine, muzzle, sight line).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { REPO } from './harness.mjs';

const PORT = 8000 + Math.floor(Math.random() * 900);
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.join(REPO, 'dist'), stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
process.env.EFC_TEST_URL = `http://127.0.0.1:${PORT}/index.html`;
const { openGame } = await import('./harness.mjs');
const W = 960, H = 540, [sides] = process.argv.slice(2);
const { browser, page, errors } = await openGame({ hash: '#range', noMap: true, w: W, h: H, keepCsp: true, settings: { map: 'claudov', mode: 'raid', quality: 'medium', efcLens: false } });
const ok = (s) => console.log('ok   ' + s);
try {
  await page.waitForFunction(() => typeof EFC_RANGE !== 'undefined' && EFC_RANGE.active && MATCH.state === 'playing'
    && Object.keys(EFC_GLBGUNS).every((id) => ['ready', 'failed'].includes(EFC_GLBGUN.state[id])), null, { timeout: 400000, polling: 500 });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; Settings.efcLens = false; for (let k = 0; k < 30; k++) matchTick(1 / 30, false); });
  const ids = await page.evaluate(() => Object.keys(EFC_GLBGUNS));
  console.log(JSON.stringify(await page.evaluate(() => EFC_GLBGUN.state)), errors.join('\n'));
  const lay = await page.evaluate(() => {
    const top = EFC_RANGE.cab.h, C = EFC_TESTGUNS;
    const test = EFC_RANGE.guns.filter((g) => g.test).map((g) => {
      const b = new THREE.Box3().setFromObject(g.obj.children[0].children[0], true);
      return { wkey: g.wkey, on: b.min.y > top - 0.01 && b.min.y < top + 0.05 && b.min.x > C.x1 - 0.15 && b.max.x < C.x0 + 0.15 };
    });
    const ids = Object.keys(EFC_GLBGUNS);
    return { state: ids.map((id) => EFC_GLBGUN.state[id]), test, main: efcRangeWeaponKeys().filter((k) => WEAPONS[k].efcTest), loot: ids.map((id) => efcCall('item:def', 'w_' + id)?.noLoot),
      tris: Object.fromEntries(ids.map((id) => [id, EFC_GLBGUN.parts[id].body.concat(EFC_GLBGUN.parts[id].mag).reduce((a, p) => a + p.geo.attributes.position.count / 3, 0)])),
      optic: (() => { const o = efcGlbGunAttachment('g3optic'); let n = 0; o && o.traverse((m) => { if (m.isMesh) n += m.geometry.attributes.position.count / 3; }); return n; })() };
  });
  console.log(JSON.stringify(lay));
  assert.ok(lay.state.every((s) => s === 'ready'), 'every file baked');
  assert.deepEqual([lay.test, lay.main], [[], []], 'they lie on no table any more (Vincent, 1 Jan 2027)'); assert.ok(ids.every((id) => !lay.loot[ids.indexOf(id)]), 'and are no items');
  assert.ok(lay.optic > 500, 'the G3 optic is kept apart');
  ok('every file bakes, the seven guns are on no table and no item; G3 optic split off');

  const sheetPng = async (tiles, cols, tw, th) => page.evaluate(async ([tiles, cols, tw, th]) => {
    const L = 22, cv = document.createElement('canvas'); cv.width = tw * cols; cv.height = (th + L) * Math.ceil(tiles.length / cols);
    const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
    for (const [i, [label, url]] of tiles.entries()) {
      const im = new Image(); im.src = url; await im.decode(); const x = (i % cols) * tw, y = Math.floor(i / cols) * (th + L);
      g.drawImage(im, x, y + L, tw, th); g.fillStyle = '#e5e9e8'; g.font = '14px system-ui, sans-serif'; g.fillText(label, x + 6, y + 16);
    }
    return cv.toDataURL('image/png');
  }, [tiles, cols, tw, th]);
  if (sides) {
    const st = [];
    for (const id of ids) {
      st.push([id, await page.evaluate((id) => { // the gun from its right side with its anchors, on a 5 cm grid
        const info = buildGunModel(id), sc = new THREE.Scene(), g = info.group;
        sc.add(new THREE.HemisphereLight(0xdfe6ee, 0x4a4640, 1.1)); const sun = new THREE.DirectionalLight(0xfff4e6, 2.2); sun.position.set(2, 3, 1.2); sc.add(sun);
        sc.add(g); g.updateMatrixWorld(true);
        const dot = (p, c = 0xff00ff) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.005), new THREE.MeshBasicMaterial({ color: c, depthTest: false })); s.position.copy(p); s.renderOrder = 9; sc.add(s); };
        for (const p of [info.gripR, info.gripL, info.magHome, info.muzzle.position, info.eject.position]) dot(p);
        const line = (a, b, c) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color: c, depthTest: false })); l.renderOrder = 9; sc.add(l); };
        line(new V3(0.1, info.sightY, 0.6), new V3(0.1, info.sightY, -0.7), 0x00ffff); dot(new V3(0, info.sightY, info.adsZ), 0x00ffff);
        for (let z = -0.7; z <= 0.6; z += 0.05) line(new V3(-0.2, -0.3, z), new V3(-0.2, 0.3, z), 0x777777);
        for (let y = -0.3; y <= 0.3; y += 0.05) line(new V3(-0.2, y, -0.7), new V3(-0.2, y, 0.6), 0x777777);
        const half = 0.2, aspect = 2.6, cam = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 0.01, 10);
        cam.position.set(2, -0.03, -0.1); cam.lookAt(0, -0.03, -0.1); cam.updateMatrixWorld();
        const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(1040, 400); r.setClearColor(0x8c9094, 1);
        r.toneMapping = THREE.ACESFilmicToneMapping; r.outputEncoding = THREE.sRGBEncoding; r.render(sc, cam);
        const u = r.domElement.toDataURL('image/png'); r.dispose(); return u;
      }, id)]);
    }
    fs.writeFileSync(sides, Buffer.from((await sheetPng(st, 2, 1040, 400)).split(',')[1], 'base64'));
  }
  assert.deepEqual(errors.filter((e) => !/WebGL|GPU stall/.test(e)), []);
  console.log('glbguns ok');
} finally { await browser.close(); srv.kill(); }
